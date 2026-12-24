import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { detectWorkspaceEndpoints, diffEndpoints } from "../lib/api/detect.js";

async function workspace() {
  return mkdtemp(join(tmpdir(), "dsh-api-detect-"));
}

const CONTROLLER = `package com.example.shop.controller;

import org.springframework.web.bind.annotation.*;

/**
 * 用户接口
 */
@RestController
@RequestMapping("/api/users")
public class UserController {
    private static final String BASE = "/v1";

    @Operation(summary = "查询用户")
    @GetMapping
    public ResponseEntity<User> list(
        @RequestParam(value = "page", required = false, defaultValue = "1") Integer page,
        @RequestParam("size") Integer size,
        @RequestHeader(value = "X-Tenant", required = false) String tenant) {
        return null;
    }

    @GetMapping(BASE + "/{id}")
    public User get(@PathVariable("id") Long id) {
        return null;
    }

    @PostMapping(value = "/")
    public ResponseEntity<User> create(@RequestBody UserDTO dto) {
        return null;
    }

    @RequestMapping(path = {"/a", "/b"}, method = {RequestMethod.GET, RequestMethod.POST})
    public void multi() {}

    /**
     * 删除用户
     */
    @DeleteMapping("/{id}")
    public void remove(@PathVariable Long id) {}
}
`;

test("detects Spring controllers, constants, params and base URL hints", async () => {
  const cwd = await workspace();
  await mkdir(join(cwd, "src/main/java/com/example/shop/controller"), { recursive: true });
  await mkdir(join(cwd, "src/main/resources"), { recursive: true });
  await writeFile(join(cwd, "src/main/java/com/example/shop/controller/UserController.java"), CONTROLLER);
  await writeFile(join(cwd, "src/main/resources/application.yml"), [
    "server:",
    "  port: 8081",
    "  servlet:",
    "    context-path: /shop",
  ].join("\n"));
  // Files under skipped directories must not be scanned.
  await mkdir(join(cwd, "target"), { recursive: true });
  await writeFile(join(cwd, "target/GhostController.java"), '\n@RestController\npublic class GhostController { @GetMapping("/ghost") public void ghost() {} }\n');
  await mkdir(join(cwd, "src/test/java"), { recursive: true });
  await writeFile(join(cwd, "src/test/java/TestController.java"), '@RestController\npublic class TestController { @GetMapping("/test-only") public void t() {} }\n');

  const result = await detectWorkspaceEndpoints(cwd);
  const list = result.endpoints;
  assert.equal(list.some((item) => item.path === "/ghost"), false);
  assert.equal(list.some((item) => item.path === "/test-only"), false);

  const byKey = new Map(list.map((item) => [item.method + " " + item.path, item]));
  const listEndpoint = byKey.get("GET /api/users");
  assert.ok(listEndpoint, "GET /api/users detected");
  assert.equal(listEndpoint.name, "查询用户");
  assert.equal(listEndpoint.controller, "UserController");
  assert.equal(listEndpoint.controllerComment, "用户接口");
  assert.equal(listEndpoint.folderHint, "UserController");
  assert.equal(listEndpoint.source.file.endsWith("UserController.java"), true);
  assert.ok(listEndpoint.source.line > 0);
  assert.deepEqual(listEndpoint.params.query.map((p) => p.name), ["page", "size"]);
  assert.equal(listEndpoint.params.query[0].required, false);
  assert.equal(listEndpoint.params.query[0].defaultValue, "1");
  assert.deepEqual(listEndpoint.params.headers.map((p) => p.name), ["X-Tenant"]);

  const getOne = byKey.get("GET /api/users/v1/{id}");
  assert.ok(getOne, "path constant resolved");
  assert.deepEqual(getOne.params.path.map((p) => p.name), ["id"]);
  assert.equal(getOne.params.path[0].type, "Long");

  const create = byKey.get("POST /api/users");
  assert.ok(create, "trailing slash normalized to class path");
  assert.equal(create.params.bodyType, "UserDTO");

  assert.ok(byKey.get("GET /api/users/a"));
  assert.ok(byKey.get("POST /api/users/a"));
  assert.ok(byKey.get("GET /api/users/b"));
  assert.ok(byKey.get("POST /api/users/b"));

  const remove = byKey.get("DELETE /api/users/{id}");
  assert.ok(remove);
  assert.equal(remove.name, "删除用户", "Javadoc fallback name");
  assert.deepEqual(remove.params.path.map((p) => p.name), ["id"]);

  assert.equal(result.baseUrlHint.port, 8081);
  assert.equal(result.baseUrlHint.contextPath, "/shop");
  assert.equal(result.baseUrlHint.baseUrl, "http://127.0.0.1:8081/shop");
});

test("diffEndpoints classifies new, existing and changed endpoints", async () => {
  const cwd = await workspace();
  await mkdir(join(cwd, "src"), { recursive: true });
  await writeFile(join(cwd, "src/OrderController.java"), `package demo;
@RestController
@RequestMapping("/orders")
public class OrderController {
    @PostMapping
    public void create(@RequestBody Order order) {}
}
`);
  const detected = await detectWorkspaceEndpoints(cwd);
  assert.equal(detected.endpoints.length, 1);
  assert.equal(detected.baseUrlHint.baseUrl, "http://127.0.0.1:8080");

  const fresh = diffEndpoints(detected.endpoints, { interfaces: [] });
  assert.equal(fresh[0].status, "new");
  assert.equal(fresh[0].existingId, "");

  const existing = diffEndpoints(detected.endpoints, {
    interfaces: [{
      id: "if_1", method: "POST", path: "/orders",
      pathParams: [], query: [], headers: [],
      body: { mode: "json", content: "{}" },
    }],
  });
  assert.equal(existing[0].status, "existing");
  assert.equal(existing[0].existingId, "if_1");

  const changed = diffEndpoints(detected.endpoints, {
    interfaces: [{
      id: "if_1", method: "POST", path: "/orders",
      pathParams: [], query: [{ key: "force", value: "1" }], headers: [],
      body: { mode: "json", content: "{}" },
    }],
  });
  assert.equal(changed[0].status, "changed");
  assert.equal(changed[0].existingId, "if_1");
});

test("detects deeply nested controllers and mappings without a leading slash", async () => {
  const cwd = await workspace();
  const deep = join(cwd, "project/gp_services/gp_workflow/src/main/java/com/epf/gp_workflow/controller");
  await mkdir(deep, { recursive: true });
  await writeFile(join(deep, "WfFlowController.java"), `package com.epf.gp_workflow.controller;
@RestController
@RequestMapping("wfFlow")
public class WfFlowController {
    /** 通过主键查询单条数据 */
    @GetMapping("{id}")
    public R selectOne(@PathVariable String id) { return null; }

    @PostMapping
    public R insert(@RequestBody WfFlow flow) { return null; }
}
`);
  const result = await detectWorkspaceEndpoints(cwd);
  const keys = result.endpoints.map((item) => item.method + " " + item.path).sort();
  assert.deepEqual(keys, ["GET /wfFlow/{id}", "POST /wfFlow"]);
  assert.equal(result.stats.controllers, 1);
  assert.equal(result.stats.total, 2);
  assert.equal(result.stats.truncated, false);
  const one = result.endpoints.find((item) => item.method === "GET");
  assert.equal(one.name, "通过主键查询单条数据");
  assert.deepEqual(one.params.path.map((item) => item.name), ["id"]);
  const insert = result.endpoints.find((item) => item.method === "POST");
  assert.equal(insert.params.bodyType, "WfFlow");
});

test("attributes endpoints to the nearest Maven module", async () => {
  const cwd = await workspace();
  await writeFile(join(cwd, "pom.xml"), `<project>
  <modelVersion>4.0.0</modelVersion>
  <parent><groupId>com.acme</groupId><artifactId>parent-app</artifactId><version>1.0</version></parent>
  <artifactId>root-app</artifactId>
  <modules><module>services/order</module></modules>
</project>
`);
  await mkdir(join(cwd, "services/order"), { recursive: true });
  await writeFile(join(cwd, "services/order/pom.xml"), `<project>
  <parent><groupId>com.acme</groupId><artifactId>root-app</artifactId><version>1.0</version></parent>
  <artifactId>order-service</artifactId>
</project>
`);
  await mkdir(join(cwd, "services/order/src/main/java/com/acme/order/web"), { recursive: true });
  await writeFile(join(cwd, "services/order/src/main/java/com/acme/order/web/OrderController.java"), `package com.acme.order.web;
@RestController
@RequestMapping("/orders")
public class OrderController {
    @GetMapping("/{id}")
    public R get(@PathVariable("id") Long id) { return null; }
}
`);
  await mkdir(join(cwd, "src/main/java/com/acme/root"), { recursive: true });
  await writeFile(join(cwd, "src/main/java/com/acme/root/HealthController.java"), `package com.acme.root;
@RestController
public class HealthController {
    @GetMapping("/health")
    public String health() { return "ok"; }
}
`);
  const result = await detectWorkspaceEndpoints(cwd);
  assert.equal(result.stats.modules, 2);
  const order = result.endpoints.find((item) => item.path === "/orders/{id}");
  assert.equal(order.module, "order-service");
  assert.equal(order.modulePath, "services/order");
  assert.equal(order.folderHint, "order-service");
  const health = result.endpoints.find((item) => item.path === "/health");
  assert.equal(health.module, "root-app");
  assert.equal(health.modulePath, "");
  assert.equal(health.folderHint, "root-app");
});

test("keeps identical paths across different Maven modules", async () => {
  const cwd = await workspace();
  await mkdir(join(cwd, "svc-a/src/main/java"), { recursive: true });
  await mkdir(join(cwd, "svc-b/src/main/java"), { recursive: true });
  await writeFile(join(cwd, "svc-a/pom.xml"), "<project><artifactId>svc-a</artifactId></project>\n");
  await writeFile(join(cwd, "svc-b/pom.xml"), "<project><artifactId>svc-b</artifactId></project>\n");
  const ctrl = `@RestController\npublic class HealthController {\n  @GetMapping("/health")\n  public String health() { return "ok"; }\n}\n`;
  await writeFile(join(cwd, "svc-a/src/main/java/HealthController.java"), ctrl);
  await writeFile(join(cwd, "svc-b/src/main/java/HealthController.java"), ctrl);

  const result = await detectWorkspaceEndpoints(cwd);
  assert.equal(result.endpoints.length, 2);
  assert.deepEqual(result.endpoints.map((e) => e.module).sort(), ["svc-a", "svc-b"]);
  const diff = diffEndpoints(result.endpoints, {
    interfaces: [{ id: "api_a", module: "svc-a", method: "GET", path: "/health", pathParams: [], query: [], headers: [], body: { mode: "none", content: "" } }],
  });
  assert.equal(diff.find((e) => e.module === "svc-a").status, "existing");
  assert.equal(diff.find((e) => e.module === "svc-b").status, "new");
});
