import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createServer } from "node:http";
import { mkdtemp, mkdir, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { apply } from "../lib/api/index.js";
import { executeRequest } from "../lib/api/request.js";

function mount(gate) {
  let handler = null;
  const ctx = {
    inject(names, cb) {
      cb({
        effect(fn) { fn(); },
        webServer: { register(route) { handler = route.handler; return () => {}; } },
      });
    },
  };
  apply(ctx, gate);
  return (path, body, extraHeaders) => new Promise((resolve) => {
    const req = Readable.from([Buffer.from(JSON.stringify(body || {}))]);
    req.method = "POST";
    req.url = "/plugins/dsh-api" + path;
    req.headers = {
      "content-type": "application/json",
      host: "127.0.0.1:3000",
      origin: "http://127.0.0.1:3000",
      "sec-fetch-site": "same-origin",
      ...(extraHeaders || {}),
    };
    const chunks = [];
    const res = {
      writableEnded: false,
      writeHead(status) { this.status = status; },
      end(buf) {
        this.writableEnded = true;
        chunks.push(Buffer.from(buf || ""));
        resolve({ status: this.status, body: JSON.parse(Buffer.concat(chunks).toString() || "{}") });
      },
    };
    handler(req, res);
  });
}

async function startEchoServer() {
  const server = createServer((req, res) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const url = new URL(req.url, "http://127.0.0.1");
      if (url.pathname === "/slow") return;
      if (url.pathname === "/redirect") {
        res.writeHead(302, { Location: "/echo" });
        res.end();
        return;
      }
      if (url.pathname === "/large") {
        res.writeHead(200, { "content-type": "text/plain" });
        res.end(Buffer.alloc(4 * 1024 * 1024 + 100, 97));
        return;
      }
      if (url.pathname === "/binary") {
        res.writeHead(200, { "content-type": "application/octet-stream" });
        res.end(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff]));
        return;
      }
      const body = Buffer.concat(chunks).toString("utf8");
      res.writeHead(200, {
        "Content-Type": "application/json",
        "X-Echo": "1",
        "Set-Cookie": "sid=abc; Path=/",
      });
      res.end(JSON.stringify({ method: req.method, url: req.url, headers: req.headers, body }));
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  return { server, baseUrl: "http://127.0.0.1:" + port };
}

test("config, detect, merge and environments routes", async () => {
  const cwd = await mkdtemp(join(tmpdir(), "dsh-api-routes-"));
  await mkdir(join(cwd, "src/main/java/demo"), { recursive: true });
  await mkdir(join(cwd, "src/main/resources"), { recursive: true });
  await writeFile(join(cwd, "src/main/java/demo/UserController.java"), `package demo;
/**
 * 用户接口
 */
@RestController
@RequestMapping("/api/users")
public class UserController {
    /**
     * 查询用户列表
     * @param page 页码
     */
    @GetMapping
    public R<UserVO> list(@RequestParam(value = "page", required = false, defaultValue = "1") Integer page) { return null; }

    /** 更新用户 */
    @PostMapping("/{id}")
    public R<UserVO> update(@PathVariable("id") Long id, @RequestBody UserDTO dto) { return null; }
}
`);
  await writeFile(join(cwd, "src/main/java/demo/UserDTO.java"), `package demo;
public class UserDTO {
    private String username;
    private Integer age;
}
`);
  await writeFile(join(cwd, "src/main/java/demo/UserVO.java"), `package demo;
public class UserVO {
    private Long id;
    private String username;
}
`);
  await writeFile(join(cwd, "src/main/resources/application.yml"), "server:\n  port: 8099\n  servlet:\n    context-path: /shop\n");
  await writeFile(join(cwd, "pom.xml"), "<project><artifactId>shop-service</artifactId></project>\n");
  const call = mount({
    check: async (value) => (value === cwd || String(value).startsWith(cwd)
      ? { ok: true }
      : { ok: false, error: "cwd-not-workspace" }),
  });

  let reply = await call("/config", { cwd });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.exists, false);
  assert.equal(reply.body.needsInit, true);
  assert.equal(reply.body.collectionPath, "api/collection.json");
  assert.equal(reply.body.environmentsPath, "api/environments.json");
  assert.equal(reply.body.detected, undefined, "opening must not scan automatically");

  reply = await call("/detect", { cwd });
  assert.equal(reply.status, 200);
  const detected = reply.body.detected;
  assert.equal(detected.length, 2);
  assert.deepEqual(detected.map((item) => item.status), ["new", "new"]);
  assert.equal(reply.body.baseUrlHint.baseUrl, "http://127.0.0.1:8099/shop");
  assert.equal(reply.body.stats.controllers, 1);
  assert.equal(reply.body.stats.modules, 1);
  assert.equal(reply.body.stats.total, 2);
  assert.deepEqual([...new Set(detected.map((item) => item.module))], ["shop-service"]);

  reply = await call("/collection/merge", { cwd, candidates: detected });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.added, 2);
  assert.equal(reply.body.updated, 0);
  const saved = reply.body.collection;
  assert.equal(saved.interfaces.length, 2);
  assert.equal(saved.folders.length, 0);
  const getEndpoint = saved.interfaces.find((item) => item.method === "GET");
  assert.equal(getEndpoint.path, "/api/users");
  assert.equal(getEndpoint.controller, "UserController");
  assert.equal(getEndpoint.controllerComment, "用户接口");
  assert.equal(getEndpoint.module, "shop-service");
  assert.deepEqual(getEndpoint.query.map((row) => row.key), ["page"]);
  const pageRow = getEndpoint.query[0];
  assert.equal(pageRow.value, "1");
  assert.equal(pageRow.type, "Integer");
  assert.equal(pageRow.required, false);
  assert.equal(pageRow.description, "页码");
  assert.equal(getEndpoint.source.file, "src/main/java/demo/UserController.java");
  assert.equal(getEndpoint.responses[0].schema, "R<UserVO>");
  assert.deepEqual(JSON.parse(getEndpoint.responses[0].example), { id: 0, username: "" });
  const postEndpoint = saved.interfaces.find((item) => item.method === "POST");
  assert.equal(postEndpoint.body.mode, "json");
  assert.equal(postEndpoint.body.schema, "UserDTO");
  assert.deepEqual(JSON.parse(postEndpoint.body.content), { username: "", age: 0 });
  assert.deepEqual(postEndpoint.pathParams.map((row) => row.key), ["id"]);
  assert.equal(postEndpoint.pathParams[0].type, "Long");
  assert.equal(postEndpoint.pathParams[0].required, true);

  reply = await call("/detect", { cwd });
  assert.deepEqual(reply.body.detected.map((item) => item.status), ["existing", "existing"]);

  reply = await call("/collection/merge", { cwd, candidates: detected });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.added, 0);
  assert.equal(reply.body.updated, 0);
  assert.equal(reply.body.collection.interfaces.length, 2);

  // Visibility toggling hides without deleting; merge keeps the hidden flag.
  const hideId = saved.interfaces[0].id;
  reply = await call("/visibility", { cwd, updates: { [hideId]: false } });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.collection.interfaces.find((item) => item.id === hideId).hidden, true);
  reply = await call("/detect", { cwd });
  assert.equal(reply.body.detected.find((item) => item.existingId === hideId).existingHidden, true);
  reply = await call("/collection/merge", { cwd, candidates: detected });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.collection.interfaces.find((item) => item.id === hideId).hidden, true);
  reply = await call("/visibility", { cwd, updates: { [hideId]: true } });
  assert.equal(reply.status, 200);
  assert.equal("hidden" in reply.body.collection.interfaces.find((item) => item.id === hideId), false);
  reply = await call("/visibility", { cwd, updates: null });
  assert.equal(reply.status, 400);
  assert.equal(reply.body.error, "bad-config");

  // Manual edits survive a re-scan and merge.
  saved.interfaces[0].name = "我的用户列表";
  saved.interfaces[0].description = "手工维护";
  reply = await call("/collection/save", { cwd, collection: saved });
  assert.equal(reply.status, 200);
  reply = await call("/collection/merge", { cwd, candidates: detected });
  assert.equal(reply.status, 200);
  const nameAfter = reply.body.collection.interfaces.find((item) => item.id === saved.interfaces[0].id).name;
  assert.equal(nameAfter, "我的用户列表");

  reply = await call("/environments/save", {
    cwd,
    environments: [{
      id: "env_dev",
      name: "dev",
      baseUrl: "http://127.0.0.1:8099/shop",
      headers: [
        { key: "X-Env", value: "dev" },
        { key: "X-Disabled", value: "1", enabled: false },
      ],
      variables: [
        { key: "username", value: "admin" },
      ],
    }],
  });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.environments[0].variables[0].value, "admin");
  assert.equal(reply.body.environments[0].headers[1].enabled, false);
  assert.ok(reply.body.revision);

  // Stale expectedRevision returns 409 conflict.
  reply = await call("/collection/save", { cwd, collection: saved, expectedRevision: "stale" });
  assert.equal(reply.status, 409);
  assert.equal(reply.body.error, "conflict");

  reply = await call("/environments", { cwd });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.exists, true);
  assert.equal(reply.body.environments[0].variables[0].value, "admin");
  assert.equal(reply.body.environments[0].headers[1].enabled, false);

  reply = await call("/collection", { cwd });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.exists, true);
  assert.equal(reply.body.collection.interfaces.length, 2);

  reply = await call("/config", { cwd: "/etc" });
  assert.equal(reply.status, 403);
  assert.equal(reply.body.error, "cwd-not-workspace");

  reply = await call("/config", { cwd }, { origin: "https://evil.example", "sec-fetch-site": "cross-site" });
  assert.equal(reply.status, 403);
  assert.equal(reply.body.error, "request-not-trusted");
});

test("request proxy resolves variables, sends headers/body and enforces limits", async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), "dsh-api-request-"));
  const echo = await startEchoServer();
  t.after(() => {
    try { echo.server.closeAllConnections?.(); } catch {}
    echo.server.close();
  });
  const call = mount({
    check: async (value) => (value === cwd || String(value).startsWith(cwd)
      ? { ok: true }
      : { ok: false, error: "cwd-not-workspace" }),
  });

  let reply = await call("/environments/save", {
    cwd,
    environments: [{
      id: "env_dev",
      name: "dev",
      baseUrl: echo.baseUrl,
      headers: [
        { key: "X-Env", value: "{{username}}" },
        { key: "X-Disabled", value: "skip", enabled: false },
      ],
      variables: [
        { key: "password", value: "secret123" },
        { key: "username", value: "admin" },
        { key: "bad", value: "line1\nline2" },
      ],
    }],
  });
  assert.equal(reply.status, 200);

  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "POST",
    path: "/echo/{{username}}",
    headers: [{ key: "X-Pass", value: "{{password}}" }],
    query: [{ key: "q", value: "{{username}}" }],
    body: { mode: "json", content: '{"password":"{{password}}"}' },
  });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.status, 200);
  assert.equal(typeof reply.body.durationMs, "number");
  assert.equal(typeof reply.body.body, "string");
  const headerNames = reply.body.headers.map(([name]) => name.toLowerCase());
  assert.ok(headerNames.includes("x-echo"));
  assert.ok(reply.body.headers.some(([name, value]) => name.toLowerCase() === "set-cookie" && value === "sid=abc; Path=/"));
  const echoed = JSON.parse(reply.body.body);
  assert.equal(echoed.method, "POST");
  assert.equal(echoed.url, "/echo/admin?q=admin");
  assert.equal(echoed.headers["x-pass"], "secret123");
  assert.equal(echoed.headers["x-env"], "admin");
  assert.equal(echoed.headers["x-disabled"], undefined);
  assert.equal(echoed.headers["content-type"], "application/json");
  assert.equal(echoed.body, '{"password":"secret123"}');

  // Form mode sends multipart/form-data instead of application/x-www-form-urlencoded.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "POST",
    path: "/echo",
    body: { mode: "form", content: "name=alice\nrole=dev" },
  });
  assert.equal(reply.status, 200);
  const formEcho = JSON.parse(reply.body.body);
  assert.match(formEcho.headers["content-type"], /^multipart\/form-data; boundary=/);
  assert.ok(formEcho.body.includes('name="name"'));
  assert.ok(formEcho.body.includes("alice"));

  // Binary responses return bodyBase64 without decoding garbled UTF-8 text.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "GET",
    path: "/binary",
  });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.body, "");
  assert.equal(reply.body.bodyBase64, Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff]).toString("base64"));

  // Variable containing CR/LF returns invalid-variable instead of missing-variable.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "GET",
    path: "/echo/{{bad}}",
  });
  assert.equal(reply.status, 400);
  assert.equal(reply.body.error, "invalid-variable");
  assert.equal(reply.body.variable, "bad");

  // Path params are URL-encoded.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "GET",
    path: "/users/{id}",
    pathParams: [{ key: "id", value: "a b" }],
  });
  assert.equal(reply.status, 200);
  assert.equal(JSON.parse(reply.body.body).url, "/users/a%20b");

  // Absolute URLs bypass the environment baseUrl.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "GET",
    url: echo.baseUrl + "/echo/abs",
  });
  assert.equal(reply.status, 200);
  assert.equal(JSON.parse(reply.body.body).url, "/echo/abs");

  // Manual redirect mode returns the 302 instead of following it.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "GET",
    path: "/redirect",
    followRedirects: false,
  });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.status, 302);
  assert.ok(reply.body.headers.some(([name, value]) => name.toLowerCase() === "location" && value === "/echo"));

  // Oversized responses are truncated at 4MB.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "GET",
    path: "/large",
  });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.truncated, true);
  assert.equal(reply.body.size, 4 * 1024 * 1024);
  assert.equal(reply.body.body.length, 4 * 1024 * 1024);

  // Missing variable is a 400 naming the variable, never a partial request.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "GET",
    path: "/echo/{{nope}}",
  });
  assert.equal(reply.status, 400);
  assert.equal(reply.body.error, "missing-variable");
  assert.equal(reply.body.variable, "nope");

  // GET with body is refused.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "GET",
    path: "/echo",
    body: { mode: "json", content: "{}" },
  });
  assert.equal(reply.status, 400);
  assert.equal(reply.body.error, "bad-body");

  // Unknown environment.
  reply = await call("/request", { cwd, environmentId: "missing", method: "GET", path: "/echo" });
  assert.equal(reply.status, 404);
  assert.equal(reply.body.error, "environment-not-found");

  // Timeout is enforced and carries target/detail metadata.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "GET",
    path: "/slow",
    timeoutMs: 500,
  });
  assert.equal(reply.status, 504);
  assert.equal(reply.body.error, "timeout");
  assert.match(reply.body.detail, /500ms/);
  assert.match(reply.body.target, /^GET http:\/\/127\.0\.0\.1:\d+\/slow$/);

  // Connection refused returns structured causeCode, detail and target.
  const closedServer = createServer();
  await new Promise((resolve) => closedServer.listen(0, "127.0.0.1", resolve));
  const closedPort = closedServer.address().port;
  await new Promise((resolve) => closedServer.close(resolve));
  reply = await call("/request", {
    cwd,
    method: "GET",
    url: `http://127.0.0.1:${closedPort}/unreachable`,
  });
  assert.equal(reply.status, 502);
  assert.equal(reply.body.error, "request-failed");
  assert.equal(reply.body.causeCode, "ECONNREFUSED");
  assert.ok(typeof reply.body.detail === "string" && reply.body.detail.length > 0);
  assert.equal(reply.body.target, `GET http://127.0.0.1:${closedPort}/unreachable`);

  // Non-HTTP URL scheme is refused.
  reply = await call("/request", { cwd, method: "GET", url: "file:///etc/passwd" });
  assert.equal(reply.status, 400);
  assert.equal(reply.body.error, "bad-url");

  // Import parse route + merge preserves bodyMode and header default values.
  reply = await call("/import/parse", {
    cwd,
    content: "curl -X POST 'https://api.example.com/submit' -H 'X-Key: val1' -F 'name=bob'",
  });
  assert.equal(reply.status, 200);
  assert.equal(reply.body.format, "curl");
  assert.equal(reply.body.baseUrlHint.baseUrl, "https://api.example.com");
  assert.equal(reply.body.detected.length, 1);
  assert.equal(reply.body.detected[0].status, "new");

  reply = await call("/collection/merge", { cwd, candidates: reply.body.detected });
  assert.equal(reply.status, 200);
  const imported = reply.body.collection.interfaces[0];
  assert.equal(imported.body.mode, "form");
  assert.equal(imported.body.content, "name=bob");
  assert.equal(imported.headers[0].key, "X-Key");
  assert.equal(imported.headers[0].value, "val1");

  reply = await call("/import/parse", { cwd, content: "bad" });
  assert.equal(reply.status, 400);
  assert.equal(reply.body.error, "unsupported-format");

  // External AbortSignal cancels slow upstream request with "aborted" (not "timeout").
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 50);
  try {
    await assert.rejects(
      () => executeRequest({ url: echo.baseUrl + "/slow", method: "GET", timeoutMs: 5000, signal: ac.signal }),
      /aborted/,
    );
  } finally {
    clearTimeout(timer);
  }

  // Multiline variables are allowed in request bodies while still blocked in URLs/headers.
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "POST",
    path: "/echo",
    body: { mode: "raw", content: "payload={{bad}}" },
  });
  assert.equal(reply.status, 200);
  assert.equal(JSON.parse(reply.body.body).body, "payload=line1\nline2");

  // Local environment overlay overrides secrets without modifying shared environments.json.
  reply = await call("/environments/local/save", {
    cwd,
    environments: [{
      id: "env_dev",
      name: "dev",
      baseUrl: "",
      headers: [{ key: "X-Local-Auth", value: "Bearer {{localToken}}" }],
      variables: [
        { key: "password", value: "local-override" },
        { key: "localToken", value: "tok_abc" },
      ],
    }],
  });
  assert.equal(reply.status, 200);
  reply = await call("/environments", { cwd });
  assert.equal(reply.body.localExists, true);
  assert.equal(reply.body.environments[0].variables.find((v) => v.key === "password").value, "secret123");

  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "POST",
    path: "/echo",
    headers: [{ key: "X-Pass", value: "{{password}}" }],
    body: { mode: "json", content: '{"p":"{{password}}"}' },
  });
  assert.equal(reply.status, 200);
  const localEcho = JSON.parse(reply.body.body);
  assert.equal(localEcho.headers["x-pass"], "local-override");
  assert.equal(localEcho.headers["x-local-auth"], "Bearer tok_abc");

  // Multipart form upload with @relative/path reads workspace files and blocks escapes.
  await mkdir(join(cwd, "fixtures"), { recursive: true });
  await writeFile(join(cwd, "fixtures/hello.txt"), "hello-upload");
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "POST",
    path: "/echo",
    body: { mode: "form", content: "note=ok\nfile=@fixtures/hello.txt" },
  });
  assert.equal(reply.status, 200);
  const uploadEcho = JSON.parse(reply.body.body);
  assert.match(uploadEcho.headers["content-type"], /^multipart\/form-data; boundary=/);
  assert.ok(uploadEcho.body.includes('filename="hello.txt"'));
  assert.ok(uploadEcho.body.includes("hello-upload"));

  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "POST",
    path: "/echo",
    body: { mode: "form", content: "file=@../../etc/passwd" },
  });
  assert.equal(reply.status, 403);
  assert.equal(reply.body.error, "outside");

  const outsideDir = await mkdtemp(join(tmpdir(), "dsh-api-outside-"));
  await writeFile(join(outsideDir, "secret.txt"), "top-secret");
  await symlink(join(outsideDir, "secret.txt"), join(cwd, "fixtures/escape.txt"));
  reply = await call("/request", {
    cwd,
    environmentId: "env_dev",
    method: "POST",
    path: "/echo",
    body: { mode: "form", content: "file=@fixtures/escape.txt" },
  });
  assert.equal(reply.status, 403);
  assert.equal(reply.body.error, "outside");
});
