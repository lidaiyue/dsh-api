import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { connectionVerdict, requestTrustDecision } from "../lib/request-trust.js";
import { createWorkspaceGate } from "../lib/trust.js";
import { connectionFence, json, parseJson, safeMessage } from "../lib/http.js";

test("request-trust fails closed on invalid admit() return values and throwing connection", () => {
  const loopbackReq = {
    headers: {
      host: "127.0.0.1:3000",
      origin: "http://127.0.0.1:3000",
      "sec-fetch-site": "same-origin",
    },
    socket: { remoteAddress: "127.0.0.1" },
  };

  assert.deepEqual(connectionVerdict({ admit: () => null }, loopbackReq), { status: 403 });
  assert.deepEqual(connectionVerdict({ admit: () => undefined }, loopbackReq), { status: 403 });
  assert.deepEqual(connectionVerdict({ admit: () => "ok" }, loopbackReq), { status: 403 });
  assert.deepEqual(connectionVerdict({ admit: () => Promise.resolve({ peer: "x" }) }, loopbackReq), { status: 403 });
  assert.deepEqual(connectionVerdict({ admit: () => ({ rejection: 401 }) }, loopbackReq), { status: 401 });
  assert.equal(connectionVerdict({ admit: () => ({ peer: "local" }) }, loopbackReq), true);

  // When a mounted connection throws, requestTrustDecision must fail closed (403) instead of falling back to loopback.
  const throwingCtx = {
    get(name) {
      if (name === "connection") return { admit() { throw new Error("boom"); } };
      return undefined;
    },
  };
  assert.deepEqual(requestTrustDecision(loopbackReq, throwingCtx), { status: 403 });
  assert.equal(connectionFence({ get() { throw new Error("boom"); } }, loopbackReq), false);
});

test("trust.js reads DSH_API_EXTRA_ROOTS and ignores DSH_DATABASE_EXTRA_ROOTS", async () => {
  const ws = await mkdtemp(join(tmpdir(), "dsh-api-trust-"));
  const prevApi = process.env.DSH_API_EXTRA_ROOTS;
  const prevDb = process.env.DSH_DATABASE_EXTRA_ROOTS;
  const prevIdea = process.env.DSH_IDEA_EXTRA_ROOTS;
  const prevOpen = process.env.DSH_IDEA_OPEN_CWD;
  try {
    delete process.env.DSH_API_EXTRA_ROOTS;
    delete process.env.DSH_IDEA_EXTRA_ROOTS;
    process.env.DSH_IDEA_OPEN_CWD = "1";
    process.env.DSH_DATABASE_EXTRA_ROOTS = ws;

    const gate1 = createWorkspaceGate({});
    assert.deepEqual(await gate1.check(ws), { ok: false, error: "cwd-not-workspace" });

    // Even without DSH_DATABASE_EXTRA_ROOTS, DSH_IDEA_OPEN_CWD must remain fail-closed.
    delete process.env.DSH_DATABASE_EXTRA_ROOTS;
    const gateClosed = createWorkspaceGate({});
    assert.deepEqual(await gateClosed.check(ws), { ok: false, error: "cwd-not-workspace" });

    process.env.DSH_API_EXTRA_ROOTS = ws;
    const gate2 = createWorkspaceGate({});
    assert.deepEqual(await gate2.check(ws), { ok: true });
  } finally {
    if (prevApi === undefined) delete process.env.DSH_API_EXTRA_ROOTS; else process.env.DSH_API_EXTRA_ROOTS = prevApi;
    if (prevDb === undefined) delete process.env.DSH_DATABASE_EXTRA_ROOTS; else process.env.DSH_DATABASE_EXTRA_ROOTS = prevDb;
    if (prevIdea === undefined) delete process.env.DSH_IDEA_EXTRA_ROOTS; else process.env.DSH_IDEA_EXTRA_ROOTS = prevIdea;
    if (prevOpen === undefined) delete process.env.DSH_IDEA_OPEN_CWD; else process.env.DSH_IDEA_OPEN_CWD = prevOpen;
  }
});

test("http.js redacts prefixed secret keys and sets X-Content-Type-Options: nosniff", async () => {
  const redacted = safeMessage("db_password=s3cr3t my_api_key:ak_999 access_token=tok123 user.secret=shh");
  assert.equal(redacted.includes("s3cr3t"), false);
  assert.equal(redacted.includes("ak_999"), false);
  assert.equal(redacted.includes("tok123"), false);
  assert.equal(redacted.includes("shh"), false);
  assert.match(redacted, /db_password=\[redacted\]/);
  assert.match(redacted, /my_api_key=\[redacted\]/);

  let headers = {};
  let status = 0;
  json({
    writeHead(s, h) { status = s; headers = h; },
    end() {},
  }, 200, { ok: true });
  assert.equal(status, 200);
  assert.equal(headers["X-Content-Type-Options"], "nosniff");

  // 413 response also sets X-Content-Type-Options: nosniff.
  const req = Readable.from([Buffer.alloc(256, 65)]);
  req.method = "POST";
  req.headers = { "content-type": "application/json" };
  req.destroy = () => {};
  let res413Status = 0;
  let res413Headers = {};
  const res413 = {
    writableEnded: false,
    writeHead(s, h) { res413Status = s; res413Headers = h; },
    end(_body, cb) { this.writableEnded = true; if (cb) cb(); },
  };
  const parsed = await parseJson(req, res413, { limit: 32 });
  assert.equal(parsed, null);
  assert.equal(res413Status, 413);
  assert.equal(res413Headers["X-Content-Type-Options"], "nosniff");
});
