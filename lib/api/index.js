import { json, parseJson as parseJsonBody, safeMessage } from "../http.js";
import { applyTrustDecision } from "../request-trust.js";
import {
  COLLECTION_REL,
  ENVIRONMENTS_REL,
  ENVIRONMENTS_LOCAL_REL,
  emptyCollection,
  findEnvironment,
  newEntityId,
  readCollection,
  readEnvironmentsRaw,
  readEnvironmentsLocalRaw,
  saveCollectionWithRevision,
  saveEnvironmentsWithRevision,
  saveEnvironmentsLocalWithRevision,
  sanitizeCollection,
} from "./store.js";
import { detectWorkspaceEndpoints, diffEndpoints } from "./detect.js";
import { publicEnvironments, resolveEnvironment, substitute } from "./env.js";
import { parseImportText } from "./import.js";
import { executeRequest, parseFormEntries } from "./request.js";

export const PREFIX = "/plugins/dsh-api";
const MAX_BODY = 16 * 1024 * 1024;

const STATUS_BY_CODE = {
  "cwd-required": 400,
  "bad-path": 400,
  "bad-config": 400,
  "bad-text": 400,
  "bad-name": 400,
  "name-required": 400,
  "bad-id": 400,
  "bad-method": 400,
  "bad-url": 400,
  "bad-header": 400,
  "bad-body": 400,
  "bad-request": 400,
  "invalid-config": 400,
  "missing-variable": 400,
  "invalid-variable": 400,
  "duplicate-variable": 400,
  "environment-not-found": 404,
  "not-found": 404,
  "cwd-not-workspace": 403,
  "outside": 403,
  "secret-path": 403,
  "request-not-trusted": 403,
  "duplicate-id": 409,
  "conflict": 409,
  "too-large": 413,
  "too-many-items": 422,
  "empty-import": 400,
  "unsupported-format": 400,
  "timeout": 504,
  "aborted": 499,
  "request-failed": 502,
};

function errorCode(error) {
  const text = error && error.message ? String(error.message) : String(error);
  return STATUS_BY_CODE[text] ? text : "";
}

async function parseJson(ctx, req, res, peer) {
  return parseJsonBody(req, res, {
    limit: MAX_BODY,
    fence: (r, w) => applyTrustDecision(r, w, ctx, json, peer),
  });
}

async function cwdAllowed(gate, cwd, res) {
  const verdict = gate === undefined ? { ok: true } : await gate.check(cwd);
  if (!verdict.ok) {
    json(res, verdict.error === "cwd-required" ? 400 : 403, { error: verdict.error });
    return false;
  }
  return true;
}

function bodyCwd(body) {
  return typeof body.cwd === "string" ? body.cwd : "";
}

function rowsOf(raw) {
  return Array.isArray(raw) ? raw : [];
}

function paramMeta(item) {
  const out = { required: item.required === false ? false : true };
  const type = String(item.type || "").trim();
  if (type !== "") out.type = type.slice(0, 100);
  const description = String(item.description || "").trim();
  if (description !== "") out.description = description.slice(0, 500);
  return out;
}

function mergeParamRows(existing, incoming, valueOf) {
  const list = Array.isArray(existing) ? existing.map((row) => ({ ...row })) : [];
  const byKey = new Map(list.map((row) => [String(row.key || ""), row]));
  let added = 0;
  let changed = false;
  for (const item of incoming || []) {
    if (!item || typeof item !== "object") continue;
    const key = String(item.name || "").trim();
    if (key === "") continue;
    const meta = paramMeta(item);
    const value = valueOf(item);
    const hit = byKey.get(key);
    if (hit) {
      for (const [field, nextValue] of Object.entries(meta)) {
        if (hit[field] !== nextValue) { hit[field] = nextValue; changed = true; }
      }
      if ((hit.value === undefined || hit.value === "") && value !== "") {
        hit.value = value;
        changed = true;
      }
      continue;
    }
    const row = { key, value, enabled: true, ...meta };
    list.push(row);
    byKey.set(key, row);
    added += 1;
    changed = true;
  }
  return { list, added, changed };
}

function rowsFromParams(list, valueOf) {
  return rowsOf(list).map((item) => ({
    key: String(item.name || "").trim(),
    value: valueOf(item),
    enabled: true,
    ...paramMeta(item),
  })).filter((row) => row.key !== "");
}

function mergeCandidates(collection, candidates) {
  const next = sanitizeCollection(collection);
  const folders = next.folders.map((row) => ({ ...row }));
  const interfaces = next.interfaces.map((row) => ({ ...row }));
  let added = 0;
  let updated = 0;
  for (const raw of candidates) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const method = String(raw.method || "").toUpperCase();
    const path = typeof raw.path === "string" ? raw.path.trim() : "";
    if (method === "" || path === "" || !path.startsWith("/")) continue;
    const existingId = typeof raw.existingId === "string" ? raw.existingId : "";
    const rawModule = String(raw.module || "").trim().slice(0, 200);
    let target = existingId ? interfaces.find((row) => row.id === existingId) : undefined;
    if (!target) {
      target = interfaces.find((row) => (
        row.method === method && row.path === path && String(row.module || "") === rawModule
      )) || (rawModule === "" ? undefined : interfaces.find((row) => row.method === method && row.path === path && !row.module));
    }
    const params = raw.params && typeof raw.params === "object" ? raw.params : {};
    const source = raw.source && typeof raw.source === "object"
      ? { file: String(raw.source.file || ""), line: Number(raw.source.line) || 0, ...(raw.source.controller ? { controller: String(raw.source.controller) } : {}) }
      : undefined;
    if (source && source.file === "") continue;
    const meta = {
      controller: String(raw.controller || "").trim().slice(0, 200),
      controllerComment: String(raw.controllerComment || "").trim().slice(0, 300),
      module: String(raw.module || "").trim().slice(0, 200),
      modulePath: String(raw.modulePath || "").trim().slice(0, 500),
    };
    const responseType = String(raw.responseType || "").trim().slice(0, 200);
    const responseExample = typeof raw.responseExample === "string" ? raw.responseExample.slice(0, 64 * 1024) : "";
    const bodyType = String(params.bodyType || "").trim().slice(0, 200);
    const bodyExample = typeof params.bodyExample === "string" ? params.bodyExample : "";
    const rawBodyMode = String(params.bodyMode || "").trim().toLowerCase();
    const resolvedBodyMode = ["none", "json", "raw", "urlencoded", "form"].includes(rawBodyMode)
      ? rawBodyMode
      : (bodyType !== "" ? "json" : "none");
    const defaultValOf = (item) => (typeof item.defaultValue === "string" ? item.defaultValue : "");
    if (target) {
      let changed = false;
      if (source && JSON.stringify(target.source || null) !== JSON.stringify(source)) {
        target.source = source;
        changed = true;
      }
      for (const [field, value] of Object.entries(meta)) {
        if (value !== "" && target[field] !== value) { target[field] = value; changed = true; }
      }
      const mergedPath = mergeParamRows(target.pathParams, params.path, defaultValOf);
      if (mergedPath.changed) { target.pathParams = mergedPath.list; changed = true; }
      const mergedQuery = mergeParamRows(target.query, params.query, defaultValOf);
      if (mergedQuery.changed) { target.query = mergedQuery.list; changed = true; }
      const mergedHeaders = mergeParamRows(target.headers, params.headers, defaultValOf);
      if (mergedHeaders.changed) { target.headers = mergedHeaders.list; changed = true; }
      if (resolvedBodyMode !== "none" || bodyType !== "") {
        const body = target.body && typeof target.body === "object" ? { ...target.body } : { mode: "none", content: "" };
        let bodyChanged = false;
        if (body.mode === "none" && resolvedBodyMode !== "none") { body.mode = resolvedBodyMode; bodyChanged = true; }
        if (bodyExample !== "" && (body.content === undefined || body.content === "" || body.content.trim() === "{}") && body.content !== bodyExample) {
          body.content = bodyExample;
          bodyChanged = true;
        }
        if (bodyType !== "" && body.schema !== bodyType) { body.schema = bodyType; bodyChanged = true; }
        if (bodyChanged) { target.body = body; changed = true; }
      }
      if (!Array.isArray(target.responses) || target.responses.length === 0) {
        target.responses = [{
          status: 200,
          description: "",
          ...(responseType ? { schema: responseType } : {}),
          ...(responseExample ? { example: responseExample } : {}),
        }];
        changed = true;
      } else {
        const first = { ...target.responses[0] };
        let resChanged = false;
        if (responseType !== "" && !first.schema) { first.schema = responseType; resChanged = true; }
        if (responseExample !== "" && !first.example) { first.example = responseExample; resChanged = true; }
        if (resChanged) { target.responses = [first, ...target.responses.slice(1)]; changed = true; }
      }
      if (changed) updated += 1;
      continue;
    }
    const name = String(raw.name || raw.handler || raw.controller || (method + " " + path)).trim().slice(0, 200) || (method + " " + path);
    const row = {
      id: newEntityId("api"),
      folderId: "",
      name,
      method,
      path,
      description: typeof raw.description === "string" ? raw.description : "",
      headers: rowsFromParams(params.headers, defaultValOf),
      query: rowsFromParams(params.query, defaultValOf),
      pathParams: rowsFromParams(params.path, defaultValOf),
      body: resolvedBodyMode !== "none"
        ? {
            mode: resolvedBodyMode,
            content: bodyExample !== "" ? bodyExample : (resolvedBodyMode === "json" ? "{}" : ""),
            ...(bodyType ? { schema: bodyType } : {}),
          }
        : { mode: "none", content: "" },
      responses: [{
        status: 200,
        description: "",
        ...(responseType ? { schema: responseType } : {}),
        ...(responseExample ? { example: responseExample } : {}),
      }],
      ...(meta.controller ? { controller: meta.controller } : {}),
      ...(meta.controllerComment ? { controllerComment: meta.controllerComment } : {}),
      ...(meta.module ? { module: meta.module } : {}),
      ...(meta.modulePath ? { modulePath: meta.modulePath } : {}),
      ...(source ? { source } : {}),
    };
    interfaces.push(row);
    added += 1;
  }
  return { collection: { version: 1, folders, interfaces, cases: next.cases }, added, updated };
}

function pathParamMap(raw) {
  const out = new Map();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== "object") continue;
      if (item.enabled === false) continue;
      const key = String(item.key == null ? "" : item.key).trim();
      if (key === "") continue;
      out.set(key, item.value == null ? "" : String(item.value));
    }
  } else if (raw && typeof raw === "object") {
    for (const [key, value] of Object.entries(raw)) {
      if (String(key).trim() !== "" && value !== undefined && value !== null) out.set(String(key).trim(), String(value));
    }
  }
  return out;
}

async function handleRequest(ctx, req, body, res, gate) {
  const cwd = bodyCwd(body);
  if (!(await cwdAllowed(gate, cwd, res))) return;
  const environmentId = typeof body.environmentId === "string" ? body.environmentId.trim() : "";
  let envRow;
  if (environmentId !== "") {
    envRow = await findEnvironment(cwd, environmentId);
    if (!envRow) {
      json(res, 404, { error: "environment-not-found" });
      return;
    }
  }
  const vars = new Map();
  if (envRow) {
    const resolved = await resolveEnvironment(cwd, envRow);
    for (const [key, value] of resolved.variables) vars.set(key, value);
  }
  if (body.variables && typeof body.variables === "object" && !Array.isArray(body.variables)) {
    for (const [key, value] of Object.entries(body.variables)) {
      if (/^[A-Za-z_][A-Za-z0-9_.-]{0,99}$/.test(key) && (typeof value === "string" || typeof value === "number")) {
        vars.set(key, String(value));
      }
    }
  }
  const missing = new Set();
  const invalid = new Set();
  const sub = (input, options) => {
    const result = substitute(input, vars, options);
    for (const name of result.missing) missing.add(name);
    for (const name of result.invalid || []) invalid.add(name);
    return result.text;
  };
  const method = String(body.method || "GET").toUpperCase();
  if (!["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"].includes(method)) {
    json(res, 400, { error: "bad-method" });
    return;
  }
  const rawTarget = typeof body.url === "string" && body.url.trim() !== ""
    ? body.url.trim()
    : (typeof body.path === "string" ? body.path.trim() : "");
  if (rawTarget === "") {
    json(res, 400, { error: "bad-url" });
    return;
  }
  let targetPath = sub(rawTarget);
  const params = pathParamMap(body.pathParams);
  for (const [key, value] of params) {
    const token = "{" + key + "}";
    if (!targetPath.includes(token)) continue;
    targetPath = targetPath.split(token).join(encodeURIComponent(sub(value)));
  }
  const baseUrl = envRow && envRow.baseUrl ? sub(envRow.baseUrl) : "";
  let target = targetPath;
  if (!/^https?:\/\//i.test(target)) {
    if (baseUrl === "") {
      json(res, 400, { error: "bad-url" });
      return;
    }
    target = baseUrl.replace(/\/+$/, "") + "/" + target.replace(/^\/+/, "");
  }
  let url;
  try {
    url = new URL(target);
  } catch {
    json(res, 400, { error: "bad-url" });
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    json(res, 400, { error: "bad-url" });
    return;
  }
  for (const item of rowsOf(body.query)) {
    if (!item || typeof item !== "object" || item.enabled === false) continue;
    const key = sub(String(item.key == null ? "" : item.key)).trim();
    if (key === "") continue;
    url.searchParams.append(key, sub(item.value == null ? "" : String(item.value)));
  }
  const headerMap = new Map();
  const addHeader = (item) => {
    if (!item || typeof item !== "object" || item.enabled === false) return;
    const key = sub(String(item.key == null ? "" : item.key)).trim();
    if (key === "") return;
    const value = sub(item.value == null ? "" : String(item.value));
    headerMap.set(key.toLowerCase(), { key, value });
  };
  if (envRow) for (const item of envRow.headers || []) addHeader(item);
  for (const item of rowsOf(body.headers)) addHeader(item);
  let requestBody;
  let formEntries;
  let bodyMode = "none";
  const bodySpec = body.body && typeof body.body === "object" && !Array.isArray(body.body) ? body.body : null;
  if (bodySpec && bodySpec.mode && bodySpec.mode !== "none" && typeof bodySpec.content === "string" && bodySpec.content !== "") {
    if (method === "GET" || method === "HEAD") {
      json(res, 400, { error: "bad-body" });
      return;
    }
    bodyMode = String(bodySpec.mode).toLowerCase();
    if (bodyMode === "form") {
      const parsedEntries = parseFormEntries(bodySpec.content);
      if (parsedEntries !== null) {
        formEntries = parsedEntries.map((entry) => {
          const key = sub(entry.key).trim();
          if (entry.isFile) {
            return { key, value: entry.value, isFile: true };
          }
          return { key, value: sub(entry.value, { allowMultiline: true }), isFile: false };
        }).filter((entry) => entry.key !== "");
      } else {
        requestBody = sub(bodySpec.content, { allowMultiline: true });
        bodyMode = "raw";
      }
    } else {
      requestBody = sub(bodySpec.content, { allowMultiline: true });
    }
    if (!headerMap.has("content-type")) {
      if (bodyMode === "json") headerMap.set("content-type", { key: "Content-Type", value: "application/json" });
      else if (bodyMode === "urlencoded") {
        headerMap.set("content-type", { key: "Content-Type", value: "application/x-www-form-urlencoded" });
      }
    }
  }
  if (invalid.size > 0) {
    json(res, 400, { error: "invalid-variable", variable: [...invalid][0] });
    return;
  }
  if (missing.size > 0) {
    json(res, 400, { error: "missing-variable", variable: [...missing][0] });
    return;
  }
  const disconnect = new AbortController();
  const onClose = () => {
    if (!res.writableEnded) disconnect.abort();
  };
  if (typeof res.on === "function") res.on("close", onClose);
  const selfHost = req && req.headers ? (req.headers.host || req.headers.Host || "") : "";
  let result;
  try {
    result = await executeRequest({
      cwd,
      url: url.href,
      method,
      headers: [...headerMap.values()],
      body: requestBody,
      formEntries,
      bodyMode,
      selfHost,
      timeoutMs: body.timeoutMs,
      followRedirects: body.followRedirects !== false,
      signal: disconnect.signal,
    });
  } finally {
    if (typeof res.off === "function") res.off("close", onClose);
    else if (typeof res.removeListener === "function") res.removeListener("close", onClose);
  }
  if (!res.writableEnded) json(res, 200, result);
}

async function dispatch(ctx, req, res, gate, peer) {
  try {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = url.pathname;
    if (pathname !== PREFIX && !pathname.startsWith(PREFIX + "/")) {
      json(res, 404, { error: "not-found" });
      return;
    }
    const route = pathname.slice(PREFIX.length).replace(/\/+$/, "") || "/";
    const body = await parseJson(ctx, req, res, peer);
    if (body === null) return;
    const cwd = bodyCwd(body);

    if (route === "/config") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      let collection;
      let environments;
      try {
        collection = await readCollection(cwd);
        environments = await readEnvironmentsRaw(cwd);
      } catch (error) {
        const code = errorCode(error) || "invalid-config";
        json(res, 200, {
          exists: true,
          collectionPath: COLLECTION_REL,
          environmentsPath: ENVIRONMENTS_REL,
          error: code,
        });
        return;
      }
      json(res, 200, {
        exists: collection.exists,
        collectionPath: COLLECTION_REL,
        environmentsPath: ENVIRONMENTS_REL,
        environmentsExist: environments.exists,
        needsInit: !collection.exists,
      });
      return;
    }
    if (route === "/collection") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const collection = await readCollection(cwd);
      json(res, 200, { exists: collection.exists, collectionPath: COLLECTION_REL, collection: collection.collection, revision: collection.revision });
      return;
    }
    if (route === "/collection/save") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const expected = typeof body.expectedRevision === "string" ? body.expectedRevision : undefined;
      const saved = await saveCollectionWithRevision(cwd, body.collection, expected);
      json(res, 200, { ok: true, collectionPath: COLLECTION_REL, collection: saved.collection, revision: saved.revision });
      return;
    }
    if (route === "/collection/merge") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const candidates = rowsOf(body.candidates);
      if (candidates.length > 5000) {
        json(res, 422, { error: "too-many-items" });
        return;
      }
      const current = await readCollection(cwd);
      const expected = typeof body.expectedRevision === "string" ? body.expectedRevision : current.revision;
      const merged = mergeCandidates(current.exists ? current.collection : emptyCollection(), candidates);
      const saved = await saveCollectionWithRevision(cwd, merged.collection, expected);
      json(res, 200, {
        ok: true,
        collectionPath: COLLECTION_REL,
        collection: saved.collection,
        revision: saved.revision,
        added: merged.added,
        updated: merged.updated,
      });
      return;
    }
    if (route === "/visibility") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const updates = body.updates && typeof body.updates === "object" && !Array.isArray(body.updates) ? body.updates : null;
      if (!updates) {
        json(res, 400, { error: "bad-config" });
        return;
      }
      const entries = Object.entries(updates);
      if (entries.length > 5000) {
        json(res, 422, { error: "too-many-items" });
        return;
      }
      const current = await readCollection(cwd);
      const expected = typeof body.expectedRevision === "string" ? body.expectedRevision : current.revision;
      const base = current.exists ? current.collection : emptyCollection();
      const interfaces = base.interfaces.map((item) => {
        if (!Object.prototype.hasOwnProperty.call(updates, item.id)) return item;
        const visible = updates[item.id];
        if (typeof visible !== "boolean") return item;
        const next = { ...item };
        if (visible) delete next.hidden;
        else next.hidden = true;
        return next;
      });
      const saved = await saveCollectionWithRevision(cwd, { ...base, interfaces }, expected);
      json(res, 200, { ok: true, collectionPath: COLLECTION_REL, collection: saved.collection, revision: saved.revision });
      return;
    }
    if (route === "/environments") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const parsed = await readEnvironmentsRaw(cwd);
      const localParsed = await readEnvironmentsLocalRaw(cwd);
      json(res, 200, {
        exists: parsed.exists,
        environmentsPath: ENVIRONMENTS_REL,
        localEnvironmentsPath: ENVIRONMENTS_LOCAL_REL,
        localExists: localParsed.exists,
        environments: await publicEnvironments(cwd, parsed.environments),
        revision: parsed.revision,
      });
      return;
    }
    if (route === "/environments/local") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const parsed = await readEnvironmentsLocalRaw(cwd);
      json(res, 200, {
        exists: parsed.exists,
        environmentsPath: ENVIRONMENTS_LOCAL_REL,
        environments: await publicEnvironments(cwd, parsed.environments),
        revision: parsed.revision,
      });
      return;
    }
    if (route === "/environments/local/save") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const list = Array.isArray(body.environments) ? body.environments : null;
      if (list === null) {
        json(res, 400, { error: "bad-config" });
        return;
      }
      const expected = typeof body.expectedRevision === "string" ? body.expectedRevision : undefined;
      const saved = await saveEnvironmentsLocalWithRevision(cwd, { version: 1, environments: list }, expected);
      json(res, 200, {
        ok: true,
        environmentsPath: ENVIRONMENTS_LOCAL_REL,
        environments: await publicEnvironments(cwd, saved.environments),
        revision: saved.revision,
      });
      return;
    }
    if (route === "/environments/save") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const list = Array.isArray(body.environments) ? body.environments : null;
      if (list === null) {
        json(res, 400, { error: "bad-config" });
        return;
      }
      const expected = typeof body.expectedRevision === "string" ? body.expectedRevision : undefined;
      const saved = await saveEnvironmentsWithRevision(cwd, { version: 1, environments: list }, expected);
      json(res, 200, {
        ok: true,
        environmentsPath: ENVIRONMENTS_REL,
        environments: await publicEnvironments(cwd, saved.environments),
        revision: saved.revision,
      });
      return;
    }
    if (route === "/detect") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const detected = await detectWorkspaceEndpoints(cwd);
      let collection = emptyCollection();
      try {
        const current = await readCollection(cwd);
        if (current.exists) collection = current.collection;
      } catch {}
      json(res, 200, {
        detected: diffEndpoints(detected.endpoints, collection),
        baseUrlHint: detected.baseUrlHint,
        stats: detected.stats,
      });
      return;
    }
    if (route === "/import/parse") {
      if (!(await cwdAllowed(gate, cwd, res))) return;
      const content = typeof body.content === "string" ? body.content : "";
      const parsed = parseImportText(content);
      let collection = emptyCollection();
      try {
        const current = await readCollection(cwd);
        if (current.exists) collection = current.collection;
      } catch {}
      json(res, 200, {
        format: parsed.format,
        detected: diffEndpoints(parsed.endpoints, collection),
        baseUrlHint: parsed.baseUrlHint,
        warnings: parsed.warnings || [],
      });
      return;
    }
    if (route === "/request") {
      await handleRequest(ctx, req, body, res, gate);
      return;
    }
    json(res, 404, { error: "not-found" });
  } catch (error) {
    if (res.writableEnded) return;
    const code = errorCode(error);
    if (code) {
      const payload = { error: code };
      if ((code === "missing-variable" || code === "invalid-variable") && error && error.variable) payload.variable = error.variable;
      if (error && typeof error.detail === "string" && error.detail !== "") payload.detail = error.detail;
      if (error && typeof error.causeCode === "string" && error.causeCode !== "") payload.causeCode = error.causeCode;
      if (error && typeof error.target === "string" && error.target !== "") payload.target = error.target;
      json(res, STATUS_BY_CODE[code], payload);
      return;
    }
    json(res, 500, { error: safeMessage(error) });
  }
}

function apply(ctx, gate) {
  ctx.inject(["webServer"], (webCtx) => {
    webCtx.effect(() => {
      const handler = (req, res, peer) => dispatch(ctx, req, res, gate, peer);
      const dispose = webCtx.webServer.register({
        kind: "prefix",
        path: PREFIX,
        handler,
      });
      return () => {
        try { dispose(); } catch {}
      };
    }, "dsh-api: api routes");
  });
}

export { apply, STATUS_BY_CODE };
