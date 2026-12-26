import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  COLLECTION_REL,
  ENVIRONMENTS_LOCAL_REL,
  ENVIRONMENTS_REL,
  emptyCollection,
  findEnvironment,
  readCollection,
  readEnvironmentsRaw,
  sanitizeCollection,
  sanitizeEnvironment,
  saveCollection,
  saveCollectionWithRevision,
  saveEnvironments,
} from "../lib/api/store.js";
import {
  publicEnvironment,
  publicEnvironments,
  resolveEnvironment,
  substitute,
} from "../lib/api/env.js";

async function workspace() {
  return mkdtemp(join(tmpdir(), "dsh-api-store-"));
}

function sampleCollection() {
  return {
    version: 1,
    folders: [{ id: "folder_1", name: "用户", parentId: "" }],
    interfaces: [{
      id: "api_1",
      folderId: "folder_1",
      name: "查询用户",
      method: "get",
      path: "/api/users/{id}",
      description: "按 id 查询",
      headers: [{ key: "X-Tenant", value: "t1" }],
      query: [{ key: "page", value: "1" }],
      pathParams: [{ key: "id", value: "{{userId}}" }],
      body: { mode: "none", content: "ignored" },
      responses: [{ status: 200, description: "ok" }],
      source: { file: "src/UserController.java", line: 12, controller: "UserController" },
      unknownField: "dropped",
    }],
    cases: [{
      id: "case_1",
      interfaceId: "api_1",
      name: "正常查询",
      environmentId: "env_dev",
      overrides: {
        headers: [{ key: "X-Trace", value: "1" }],
        query: [{ key: "page", value: "2" }],
        body: { mode: "none", content: "" },
      },
      assertions: [
        { type: "status", op: "eq", value: 200 },
        { type: "jsonPath", op: "eq", path: "$.code", value: 0 },
        { type: "header", op: "exists", path: "content-type" },
        { type: "responseTime", op: "lt", value: 800 },
      ],
      extract: [{ name: "token", path: "$.data.token" }],
    }],
  };
}

test("sanitizes collection shapes and rejects invalid references", () => {
  const collection = sanitizeCollection(sampleCollection());
  assert.equal(collection.interfaces[0].method, "GET");
  assert.equal(collection.interfaces[0].unknownField, undefined);
  assert.equal(collection.interfaces[0].body.content, "");
  assert.equal(collection.cases[0].assertions.length, 4);
  assert.equal(collection.cases[0].assertions[3].op, "lt");
  assert.equal(collection.interfaces[0].hidden, undefined);
  const metaCollection = sanitizeCollection({
    folders: [],
    interfaces: [{
      ...sampleCollection().interfaces[0],
      folderId: "",
      controller: "UserController",
      controllerComment: "用户接口",
      module: "shop-service",
      modulePath: "services/shop",
      headers: [{ key: "X-Token", value: "", type: "String", required: false, description: "令牌" }],
      query: [{ key: "page", value: "1", type: "Integer", required: false, description: "页码" }],
      body: { mode: "json", content: "{}", schema: "UserDTO" },
      responses: [{ status: 200, schema: "R<UserVO>", example: "{}" }],
    }],
    cases: [],
  });
  const meta = metaCollection.interfaces[0];
  assert.equal(meta.controller, "UserController");
  assert.equal(meta.controllerComment, "用户接口");
  assert.equal(meta.module, "shop-service");
  assert.equal(meta.headers[0].required, false);
  assert.equal(meta.headers[0].type, "String");
  assert.equal(meta.headers[0].description, "令牌");
  assert.equal(meta.query[0].type, "Integer");
  assert.equal(meta.body.schema, "UserDTO");
  assert.equal(meta.responses[0].schema, "R<UserVO>");
  assert.equal(meta.responses[0].example, "{}");
  const hiddenCollection = sanitizeCollection({
    ...sampleCollection(),
    interfaces: [{ ...sampleCollection().interfaces[0], hidden: true }],
  });
  assert.equal(hiddenCollection.interfaces[0].hidden, true);
  const visibleCollection = sanitizeCollection({
    ...sampleCollection(),
    interfaces: [{ ...sampleCollection().interfaces[0], hidden: false }],
  });
  assert.equal("hidden" in visibleCollection.interfaces[0], false);

  assert.throws(() => sanitizeCollection({ folders: [], interfaces: [{ ...sampleCollection().interfaces[0], method: "TRACE" }], cases: [] }), /bad-method/);
  assert.throws(() => sanitizeCollection({ folders: [], interfaces: [{ ...sampleCollection().interfaces[0], path: "api/no-slash" }], cases: [] }), /bad-path/);
  assert.throws(() => sanitizeCollection({ folders: [], interfaces: [{ ...sampleCollection().interfaces[0], folderId: "", id: "dup" }, { ...sampleCollection().interfaces[0], folderId: "", id: "dup", path: "/x" }], cases: [] }), /duplicate-id/);
  assert.throws(() => sanitizeCollection({ folders: [], interfaces: [{ ...sampleCollection().interfaces[0], folderId: "missing" }], cases: [] }), /bad-config/);
  assert.throws(() => sanitizeCollection({ folders: [], interfaces: [sampleCollection().interfaces[0]], cases: [{ ...sampleCollection().cases[0], interfaceId: "missing" }] }), /bad-config/);
  assert.throws(() => sanitizeCollection([]), /bad-config/);
});

test("saves and reads workspace collection atomically with 0600 permissions", async () => {
  const cwd = await workspace();
  const before = await readCollection(cwd);
  assert.equal(before.exists, false);
  assert.deepEqual(before.collection, emptyCollection());

  const saved = await saveCollection(cwd, sampleCollection());
  assert.equal(saved.interfaces.length, 1);
  const file = await stat(join(cwd, COLLECTION_REL));
  assert.equal(file.mode & 0o777, 0o600);
  const raw = JSON.parse(await readFile(join(cwd, COLLECTION_REL), "utf8"));
  assert.equal(raw.version, 1);
  assert.match(await readFile(join(cwd, COLLECTION_REL), "utf8"), /\n$/);

  const after = await readCollection(cwd);
  assert.equal(after.exists, true);
  assert.equal(after.collection.interfaces[0].path, "/api/users/{id}");
  assert.equal(after.collection.cases[0].extract[0].name, "token");
  assert.ok(typeof after.revision === "string" && after.revision.length > 0);

  // Optimistic concurrency rejects stale revisions without overwriting external edits.
  await assert.rejects(() => saveCollection(cwd, sampleCollection(), "stale-rev"), /conflict/);
  const updated = await saveCollection(cwd, sampleCollection(), after.revision);
  assert.equal(updated.interfaces.length, 1);

  // Corrupt JSON is reported, not silently overwritten.
  await writeFile(join(cwd, COLLECTION_REL), "{not json");
  await assert.rejects(() => readCollection(cwd), /invalid-config/);

  // Symlinks escaping the workspace are refused.
  const outside = await workspace();
  await writeFile(join(outside, "outside.json"), JSON.stringify(emptyCollection()));
  const cwd2 = await workspace();
  await mkdir(join(cwd2, "api"), { recursive: true });
  await symlink(join(outside, "outside.json"), join(cwd2, COLLECTION_REL));
  await assert.rejects(() => readCollection(cwd2), /outside/);
  await writeFile(join(outside, "outside.json"), JSON.stringify(emptyCollection()));
  await assert.rejects(() => saveCollection(cwd2, sampleCollection()), /outside/);
});

test("resolves plain environment variables and preserves header enabled flag", async () => {
  const envRow = sanitizeEnvironment({
    id: "env_dev",
    name: "dev",
    baseUrl: "http://127.0.0.1:8080/",
    headers: [
      { key: "X-Active", value: "1" },
      { key: "X-Disabled", value: "0", enabled: false },
    ],
    variables: [
      { key: "username", value: "admin" },
      { key: "multiline", value: "a\nb" },
    ],
  });
  assert.equal(envRow.baseUrl, "http://127.0.0.1:8080");
  assert.equal(envRow.headers[0].enabled, undefined);
  assert.equal(envRow.headers[1].enabled, false);
  const resolved = await resolveEnvironment("/unused", envRow);
  assert.equal(resolved.variables.get("username"), "admin");
  assert.deepEqual(resolved.missing, []);

  const pub = await publicEnvironment("/unused", envRow);
  assert.equal(pub.headers[1].enabled, false);
  assert.deepEqual(pub.variables[0], { key: "username", value: "admin" });

  const substituted = substitute("{{username}}/{{nope}}/{{multiline}}", resolved.variables);
  assert.equal(substituted.text, "admin/{{nope}}/{{multiline}}");
  assert.deepEqual(substituted.missing, ["nope"]);
  assert.deepEqual(substituted.invalid, ["multiline"]);

  // Invalid URLs and duplicate variable keys are refused.
  assert.throws(() => sanitizeEnvironment({ id: "e", name: "x", baseUrl: "ftp://host" }), /bad-url/);
  assert.throws(() => sanitizeEnvironment({ id: "e", name: "x", variables: [{ key: "a", value: "1" }, { key: "A", value: "2" }] }), /duplicate-variable/);
});

test("saves and lists environments with revision check", async () => {
  const cwd = await workspace();
  assert.equal((await readEnvironmentsRaw(cwd)).exists, false);

  const saved = await saveEnvironments(cwd, {
    version: 1,
    environments: [{
      id: "env_dev",
      name: "dev",
      baseUrl: "http://127.0.0.1:8080",
      headers: [
        { key: "X-Env", value: "dev" },
        { key: "X-Off", value: "1", enabled: false },
      ],
      variables: [
        { key: "username", value: "admin" },
      ],
    }],
  });
  assert.equal(saved.length, 1);
  const mode = (await stat(join(cwd, ENVIRONMENTS_REL))).mode & 0o777;
  assert.equal(mode, 0o600);
  const raw = JSON.parse(await readFile(join(cwd, ENVIRONMENTS_REL), "utf8"));
  assert.equal(raw.environments[0].variables[0].value, "admin");
  assert.equal(raw.environments[0].headers[1].enabled, false);

  const parsed = await readEnvironmentsRaw(cwd);
  assert.ok(parsed.revision.length > 0);
  await assert.rejects(() => saveEnvironments(cwd, { version: 1, environments: [] }, "wrong"), /conflict/);
  const list = await publicEnvironments(cwd, parsed.environments);
  assert.equal(list[0].variables[0].value, "admin");
  assert.equal(list[0].headers[1].enabled, false);
});

test("serializes concurrent saves with per-path mutex, uses 0700 api dir and guards non-file targets", async () => {
  const cwd = await workspace();
  const initial = await saveCollectionWithRevision(cwd, sampleCollection());
  const dirMode = (await stat(join(cwd, "api"))).mode & 0o777;
  assert.equal(dirMode, 0o700);

  const editA = sampleCollection();
  editA.interfaces[0].name = "edit-A";
  const editB = sampleCollection();
  editB.interfaces[0].name = "edit-B";

  const results = await Promise.allSettled([
    saveCollectionWithRevision(cwd, editA, initial.revision),
    saveCollectionWithRevision(cwd, editB, initial.revision),
  ]);
  const fulfilled = results.filter((r) => r.status === "fulfilled");
  const rejected = results.filter((r) => r.status === "rejected");
  assert.equal(fulfilled.length, 1, "exactly one concurrent save with same revision succeeds");
  assert.equal(rejected.length, 1, "second concurrent save rejects with conflict");
  assert.match(String(rejected[0].reason), /conflict/);

  // Non-file target (directory at api/collection.json) is rejected in readRevision too.
  const cwdDir = await workspace();
  await mkdir(join(cwdDir, COLLECTION_REL), { recursive: true });
  await assert.rejects(() => saveCollectionWithRevision(cwdDir, sampleCollection(), "abc"), /invalid-config/);

  // Corrupt environments.local.json rejects in findEnvironment instead of silently falling back.
  await mkdir(join(cwd, "api"), { recursive: true });
  await writeFile(join(cwd, ENVIRONMENTS_REL), JSON.stringify({
    version: 1,
    environments: [{ id: "env_dev", name: "dev", baseUrl: "http://127.0.0.1:8080", headers: [], variables: [] }],
  }));
  await writeFile(join(cwd, ENVIRONMENTS_LOCAL_REL), "{not valid json");
  await assert.rejects(() => findEnvironment(cwd, "env_dev"), /invalid-config/);
});
