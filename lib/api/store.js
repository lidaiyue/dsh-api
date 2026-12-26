import { createHash, randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

export const API_DIR = "api";
export const COLLECTION_REL = "api/collection.json";
export const ENVIRONMENTS_REL = "api/environments.json";
export const ENVIRONMENTS_LOCAL_REL = "api/environments.local.json";
export const CONFIG_VERSION = 1;

const MAX_FOLDERS = 500;
const MAX_INTERFACES = 5000;
const MAX_CASES = 5000;
const MAX_ENVIRONMENTS = 50;
const MAX_HEADERS = 100;
const MAX_QUERY = 100;
const MAX_PATH_PARAMS = 100;
const MAX_VARIABLES = 200;
const MAX_ASSERTIONS = 100;
const MAX_EXTRACT = 50;
const MAX_RESPONSES = 20;
const MAX_TEXT = 4096;
const MAX_NAME = 200;
const MAX_BODY = 512 * 1024;
const MAX_SCHEMA = 64 * 1024;
const MAX_WORKSPACE_FILE_BYTES = 16 * 1024 * 1024;

const fileLocks = new Map();

async function withPathLock(lockKey, fn) {
  const prev = fileLocks.get(lockKey) || Promise.resolve();
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const chained = prev.then(() => gate);
  fileLocks.set(lockKey, chained);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (fileLocks.get(lockKey) === chained) fileLocks.delete(lockKey);
  }
}

export const METHODS = new Set(["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"]);
export const BODY_MODES = new Set(["none", "json", "raw", "urlencoded", "form"]);
export const ASSERTION_TYPES = new Set(["status", "jsonPath", "header", "responseTime"]);
export const ASSERTION_OPS = new Set(["eq", "contains", "exists", "lt"]);

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;
const VAR_KEY_RE = /^[A-Za-z_][A-Za-z0-9_.-]{0,99}$/;

function textOf(value, max = MAX_TEXT) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function newId(prefix) {
  return prefix + "_" + randomBytes(6).toString("hex");
}

function inside(root, target) {
  const back = relative(root, target);
  return back === "" || (!back.startsWith(".." + sep) && back !== ".." && !isAbsolute(back));
}

async function realWorkspace(cwd) {
  if (typeof cwd !== "string" || cwd === "") throw new Error("cwd-required");
  try {
    return await realpath(cwd);
  } catch {
    throw new Error("cwd-required");
  }
}

function rowsOf(raw, max) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new Error("bad-config");
  if (raw.length > max) throw new Error("too-many-items");
  return raw;
}

function inputRows(raw, max) {
  return rowsOf(raw, max).map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("bad-config");
    const key = textOf(item.key, 500);
    const value = typeof item.value === "string" ? item.value.slice(0, MAX_TEXT) : "";
    const enabled = item.enabled === false ? false : true;
    const row = { key, value, enabled };
    const type = textOf(item.type, 100);
    if (type !== "") row.type = type;
    if (typeof item.required === "boolean") row.required = item.required;
    const description = textOf(item.description, 500);
    if (description !== "") row.description = description;
    return row;
  }).filter((item) => item.key !== "");
}

function bodyOf(raw) {
  if (raw === null || raw === undefined) return { mode: "none", content: "" };
  if (typeof raw !== "object" || Array.isArray(raw)) throw new Error("bad-config");
  const mode = textOf(raw.mode, 32).toLowerCase() || "none";
  if (!BODY_MODES.has(mode)) throw new Error("bad-config");
  const content = typeof raw.content === "string" ? raw.content.slice(0, MAX_BODY) : "";
  const schema = textOf(raw.schema, 200);
  return {
    mode,
    content: mode === "none" ? "" : content,
    ...(mode !== "none" && schema !== "" ? { schema } : {}),
  };
}

function rowsOut(rows) {
  return rows.map((item) => ({ key: item.key, value: item.value, ...(item.enabled === false ? { enabled: false } : {}) }));
}

export function sanitizeFolder(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bad-config");
  const id = textOf(raw.id, 64);
  if (!ID_RE.test(id)) throw new Error("bad-id");
  const name = textOf(raw.name, MAX_NAME);
  if (name === "") throw new Error("name-required");
  if (/[\r\n\t]/.test(String(raw.name || ""))) throw new Error("bad-name");
  const parentId = textOf(raw.parentId, 64);
  if (parentId !== "" && !ID_RE.test(parentId)) throw new Error("bad-id");
  return { id, name, parentId };
}

function sanitizeSource(raw) {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const file = textOf(raw.file, 1024);
  if (file === "") return undefined;
  const line = Number.isInteger(raw.line) && raw.line > 0 ? raw.line : 0;
  const controller = textOf(raw.controller, 200);
  return { file, line, ...(controller ? { controller } : {}) };
}

function sanitizeResponses(raw) {
  return rowsOf(raw, MAX_RESPONSES).map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("bad-config");
    const status = Number(item.status);
    if (!Number.isInteger(status) || status < 100 || status > 599) throw new Error("bad-config");
    return {
      status,
      description: textOf(item.description, MAX_TEXT),
      ...(typeof item.schema === "string" && item.schema !== "" ? { schema: item.schema.slice(0, MAX_SCHEMA) } : {}),
      ...(typeof item.example === "string" && item.example !== "" ? { example: item.example.slice(0, MAX_SCHEMA) } : {}),
    };
  });
}

export function sanitizeInterface(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bad-config");
  const id = textOf(raw.id, 64);
  if (!ID_RE.test(id)) throw new Error("bad-id");
  const name = textOf(raw.name, MAX_NAME);
  if (name === "") throw new Error("name-required");
  if (/[\r\n\t]/.test(String(raw.name || ""))) throw new Error("bad-name");
  const folderId = textOf(raw.folderId, 64);
  if (folderId !== "" && !ID_RE.test(folderId)) throw new Error("bad-id");
  const method = textOf(raw.method, 16).toUpperCase() || "GET";
  if (!METHODS.has(method)) throw new Error("bad-method");
  let path = textOf(raw.path, 2048);
  if (path === "") path = "/";
  if (!path.startsWith("/")) throw new Error("bad-path");
  const out = {
    id,
    folderId,
    name,
    method,
    path,
    description: textOf(raw.description, MAX_TEXT),
    headers: inputRows(raw.headers, MAX_HEADERS),
    query: inputRows(raw.query, MAX_QUERY),
    pathParams: inputRows(raw.pathParams, MAX_PATH_PARAMS),
    body: bodyOf(raw.body),
    responses: sanitizeResponses(raw.responses),
  };
  const source = sanitizeSource(raw.source);
  if (source) out.source = source;
  const controller = textOf(raw.controller, 200);
  if (controller !== "") out.controller = controller;
  const controllerComment = textOf(raw.controllerComment, 300);
  if (controllerComment !== "") out.controllerComment = controllerComment;
  const module = textOf(raw.module, 200);
  if (module !== "") out.module = module;
  const modulePath = textOf(raw.modulePath, 500);
  if (modulePath !== "") out.modulePath = modulePath;
  if (raw.hidden === true) out.hidden = true;
  const updatedAt = textOf(raw.updatedAt, 64);
  if (updatedAt) out.updatedAt = updatedAt;
  return out;
}

function assertionOf(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bad-config");
  const type = textOf(raw.type, 32);
  if (!ASSERTION_TYPES.has(type)) throw new Error("bad-config");
  let op = textOf(raw.op, 32) || "eq";
  if (!ASSERTION_OPS.has(op)) throw new Error("bad-config");
  if (type === "responseTime") op = "lt";
  const path = textOf(raw.path, 1024);
  if ((type === "jsonPath" || type === "header") && path === "") throw new Error("bad-config");
  const out = { type, op };
  if (type === "jsonPath" || type === "header") out.path = path;
  if (op !== "exists") {
    out.value = typeof raw.value === "number" ? raw.value : (typeof raw.value === "string" ? raw.value.slice(0, MAX_TEXT) : "");
    if (type === "status" || type === "responseTime") {
      const n = Number(raw.value);
      if (!Number.isFinite(n) || n < 0) throw new Error("bad-config");
      out.value = Math.trunc(n);
    }
  }
  return out;
}

function extractOf(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bad-config");
  const name = textOf(raw.name, 100);
  if (!/^[A-Za-z_][A-Za-z0-9_.-]{0,99}$/.test(name)) throw new Error("bad-config");
  const path = textOf(raw.path, 1024);
  if (path === "") throw new Error("bad-config");
  return { name, path };
}

export function sanitizeCase(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bad-config");
  const id = textOf(raw.id, 64);
  if (!ID_RE.test(id)) throw new Error("bad-id");
  const interfaceId = textOf(raw.interfaceId, 64);
  if (!ID_RE.test(interfaceId)) throw new Error("bad-config");
  const name = textOf(raw.name, MAX_NAME);
  if (name === "") throw new Error("name-required");
  if (/[\r\n\t]/.test(String(raw.name || ""))) throw new Error("bad-name");
  const environmentId = textOf(raw.environmentId, 64);
  if (environmentId !== "" && !ID_RE.test(environmentId)) throw new Error("bad-id");
  const overridesRaw = raw.overrides && typeof raw.overrides === "object" && !Array.isArray(raw.overrides) ? raw.overrides : {};
  const overrides = {
    headers: inputRows(overridesRaw.headers, MAX_HEADERS),
    query: inputRows(overridesRaw.query, MAX_QUERY),
    pathParams: inputRows(overridesRaw.pathParams, MAX_PATH_PARAMS),
    body: bodyOf(overridesRaw.body),
  };
  const assertions = rowsOf(raw.assertions, MAX_ASSERTIONS).map(assertionOf);
  const extract = rowsOf(raw.extract, MAX_EXTRACT).map(extractOf);
  return {
    id,
    interfaceId,
    name,
    environmentId,
    overrides: {
      headers: rowsOut(overrides.headers),
      query: rowsOut(overrides.query),
      pathParams: rowsOut(overrides.pathParams),
      body: overrides.body,
    },
    assertions,
    extract,
  };
}

export function emptyCollection() {
  return { version: CONFIG_VERSION, folders: [], interfaces: [], cases: [] };
}

export function sanitizeCollection(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bad-config");
  const folderList = rowsOf(raw.folders, MAX_FOLDERS).map(sanitizeFolder);
  const folders = [];
  const folderIds = new Set();
  for (const row of folderList) {
    if (folderIds.has(row.id)) throw new Error("duplicate-id");
    folderIds.add(row.id);
    folders.push(row);
  }
  for (const row of folders) {
    if (row.parentId !== "" && !folderIds.has(row.parentId)) throw new Error("bad-config");
    if (row.parentId === row.id) throw new Error("bad-config");
  }
  const interfaceList = rowsOf(raw.interfaces, MAX_INTERFACES).map(sanitizeInterface);
  const interfaces = [];
  const interfaceIds = new Set();
  for (const row of interfaceList) {
    if (interfaceIds.has(row.id)) throw new Error("duplicate-id");
    interfaceIds.add(row.id);
    if (row.folderId !== "" && !folderIds.has(row.folderId)) throw new Error("bad-config");
    interfaces.push(row);
  }
  const caseList = rowsOf(raw.cases, MAX_CASES).map(sanitizeCase);
  const cases = [];
  const caseIds = new Set();
  for (const row of caseList) {
    if (caseIds.has(row.id)) throw new Error("duplicate-id");
    caseIds.add(row.id);
    if (!interfaceIds.has(row.interfaceId)) throw new Error("bad-config");
    cases.push(row);
  }
  return { version: CONFIG_VERSION, folders, interfaces, cases };
}

export function sanitizeEnvironment(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bad-config");
  const id = textOf(raw.id, 64);
  if (!ID_RE.test(id)) throw new Error("bad-id");
  const name = textOf(raw.name, MAX_NAME);
  if (name === "") throw new Error("name-required");
  if (/[\r\n\t]/.test(String(raw.name || ""))) throw new Error("bad-name");
  let baseUrl = textOf(raw.baseUrl, 2048);
  if (baseUrl !== "") {
    let parsed;
    try { parsed = new URL(baseUrl); } catch { throw new Error("bad-url"); }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("bad-url");
    baseUrl = baseUrl.replace(/\/+$/, "");
  }
  const headers = rowsOf(raw.headers, MAX_HEADERS).map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("bad-config");
    const key = textOf(item.key, 500);
    const value = typeof item.value === "string" ? item.value.slice(0, MAX_TEXT) : "";
    const row = { key, value };
    if (item.enabled === false) row.enabled = false;
    return row;
  }).filter((item) => item.key !== "");
  const variables = rowsOf(raw.variables, MAX_VARIABLES).map((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("bad-config");
    const key = textOf(item.key, 100);
    if (!VAR_KEY_RE.test(key)) throw new Error("bad-config");
    return { key, value: typeof item.value === "string" ? item.value.slice(0, MAX_TEXT) : "" };
  });
  const seenKeys = new Set();
  for (const row of variables) {
    const key = row.key.toLowerCase();
    if (seenKeys.has(key)) throw new Error("duplicate-variable");
    seenKeys.add(key);
  }
  return { id, name, baseUrl, headers, variables };
}

export function emptyEnvironments() {
  return { version: CONFIG_VERSION, environments: [] };
}

export function sanitizeEnvironments(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("bad-config");
  const list = rowsOf(raw.environments, MAX_ENVIRONMENTS).map(sanitizeEnvironment);
  const environments = [];
  const ids = new Set();
  for (const row of list) {
    if (ids.has(row.id)) throw new Error("duplicate-id");
    ids.add(row.id);
    environments.push(row);
  }
  return { version: CONFIG_VERSION, environments };
}

export function newEntityId(prefix) {
  return newId(prefix);
}

function revisionOf(raw) {
  return createHash("sha256").update(raw, "utf8").digest("hex").slice(0, 16);
}

async function readWorkspaceRawFile(cwd, rel) {
  const realRoot = await realWorkspace(cwd);
  const file = join(cwd, rel);
  let realFile;
  try {
    realFile = await realpath(file);
  } catch (error) {
    if (error && error.code === "ENOENT") return { exists: false, raw: "" };
    throw error;
  }
  if (!inside(realRoot, realFile)) throw new Error("outside");
  let info;
  try {
    info = await stat(realFile);
  } catch (error) {
    if (error && error.code === "ENOENT") return { exists: false, raw: "" };
    throw error;
  }
  if (!info.isFile()) throw new Error("invalid-config");
  if (info.size > MAX_WORKSPACE_FILE_BYTES) throw new Error("too-large");
  let raw;
  try {
    raw = await readFile(realFile, "utf8");
  } catch (error) {
    if (error && error.code === "ENOENT") return { exists: false, raw: "" };
    throw error;
  }
  return { exists: true, raw };
}

async function readJsonWorkspaceFile(cwd, rel) {
  const found = await readWorkspaceRawFile(cwd, rel);
  if (!found.exists) return { exists: false, value: null, revision: "" };
  let parsed;
  try {
    parsed = JSON.parse(found.raw);
  } catch {
    throw new Error("invalid-config");
  }
  return { exists: true, value: parsed, revision: revisionOf(found.raw) };
}

async function readRevision(cwd, rel) {
  const found = await readWorkspaceRawFile(cwd, rel);
  return found.exists ? revisionOf(found.raw) : "";
}

export async function writeWorkspaceJson(cwd, rel, value) {
  const realRoot = await realWorkspace(cwd);
  const dir = join(cwd, API_DIR);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  let realDir;
  try {
    realDir = await realpath(dir);
  } catch {
    throw new Error("cwd-required");
  }
  if (!inside(realRoot, realDir)) throw new Error("outside");
  const fileName = rel.slice(API_DIR.length + 1);
  if (fileName.includes("/") || fileName.includes("\\") || fileName.startsWith(".") || fileName.includes("\0")) {
    throw new Error("bad-path");
  }
  const target = join(realDir, fileName);
  try {
    const existing = await realpath(target);
    if (!inside(realRoot, existing)) throw new Error("outside");
  } catch (error) {
    if (!(error && error.code === "ENOENT")) throw error;
  }
  const payload = JSON.stringify(value, null, 2) + "\n";
  const temp = join(realDir, "." + fileName + ".tmp-" + process.pid + "-" + randomBytes(4).toString("hex"));
  try {
    await writeFile(temp, payload, { encoding: "utf8", mode: 0o600 });
    await chmod(temp, 0o600);
    await rename(temp, target);
    await chmod(target, 0o600);
  } catch (error) {
    try { await rm(temp, { force: true }); } catch {}
    throw error;
  }
  return { rel, configPath: rel, revision: revisionOf(payload) };
}

async function saveLockedJson(cwd, rel, payload, expectedRevision) {
  const realRoot = await realWorkspace(cwd);
  const lockKey = join(realRoot, rel);
  return withPathLock(lockKey, async () => {
    if (typeof expectedRevision === "string") {
      const currentRevision = await readRevision(cwd, rel);
      if (currentRevision !== expectedRevision) throw new Error("conflict");
    }
    return writeWorkspaceJson(cwd, rel, payload);
  });
}

export async function readCollection(cwd) {
  const found = await readJsonWorkspaceFile(cwd, COLLECTION_REL);
  if (!found.exists) return { exists: false, collection: emptyCollection(), revision: "" };
  const collection = sanitizeCollection(found.value);
  return { exists: true, collection, revision: found.revision };
}

export async function saveCollection(cwd, raw, expectedRevision) {
  const result = await saveCollectionWithRevision(cwd, raw, expectedRevision);
  return result.collection;
}

export async function saveCollectionWithRevision(cwd, raw, expectedRevision) {
  const collection = sanitizeCollection(raw);
  const written = await saveLockedJson(cwd, COLLECTION_REL, collection, expectedRevision);
  return { collection, revision: written.revision };
}

export async function readEnvironmentsRaw(cwd) {
  const found = await readJsonWorkspaceFile(cwd, ENVIRONMENTS_REL);
  if (!found.exists) return { exists: false, environments: [], revision: "" };
  const parsed = sanitizeEnvironments(found.value);
  return { exists: true, environments: parsed.environments, revision: found.revision };
}

export async function saveEnvironments(cwd, raw, expectedRevision) {
  const result = await saveEnvironmentsWithRevision(cwd, raw, expectedRevision);
  return result.environments;
}

export async function saveEnvironmentsWithRevision(cwd, raw, expectedRevision) {
  const parsed = sanitizeEnvironments(raw);
  const written = await saveLockedJson(cwd, ENVIRONMENTS_REL, parsed, expectedRevision);
  return { environments: parsed.environments, revision: written.revision };
}

export async function readEnvironmentsLocalRaw(cwd) {
  const found = await readJsonWorkspaceFile(cwd, ENVIRONMENTS_LOCAL_REL);
  if (!found.exists) return { exists: false, environments: [], revision: "" };
  const parsed = sanitizeEnvironments(found.value);
  return { exists: true, environments: parsed.environments, revision: found.revision };
}

export async function saveEnvironmentsLocalWithRevision(cwd, raw, expectedRevision) {
  const parsed = sanitizeEnvironments(raw);
  const written = await saveLockedJson(cwd, ENVIRONMENTS_LOCAL_REL, parsed, expectedRevision);
  return { environments: parsed.environments, revision: written.revision };
}

export function mergeEnvironmentOverlay(baseEnv, localEnv) {
  if (!localEnv) return baseEnv;
  if (!baseEnv) return localEnv;
  const headerMap = new Map();
  for (const h of baseEnv.headers || []) {
    if (h && typeof h.key === "string" && h.key !== "") headerMap.set(h.key.toLowerCase(), { ...h });
  }
  for (const h of localEnv.headers || []) {
    if (h && typeof h.key === "string" && h.key !== "") headerMap.set(h.key.toLowerCase(), { ...h });
  }
  const varMap = new Map();
  for (const v of baseEnv.variables || []) {
    if (v && typeof v.key === "string" && v.key !== "") varMap.set(v.key.toLowerCase(), { ...v });
  }
  for (const v of localEnv.variables || []) {
    if (v && typeof v.key === "string" && v.key !== "") {
      const lk = v.key.toLowerCase();
      const base = varMap.get(lk);
      varMap.set(lk, base ? { ...base, ...v, key: base.key } : { ...v });
    }
  }
  return {
    ...baseEnv,
    baseUrl: localEnv.baseUrl || baseEnv.baseUrl || "",
    headers: [...headerMap.values()],
    variables: [...varMap.values()],
  };
}

export async function findEnvironment(cwd, id) {
  const wanted = typeof id === "string" ? id.trim() : "";
  if (wanted === "") return undefined;
  const parsed = await readEnvironmentsRaw(cwd);
  const baseEnv = parsed.environments.find((item) => item.id === wanted || item.name === wanted);
  const localParsed = await readEnvironmentsLocalRaw(cwd);
  const localEnv = localParsed.exists
    ? localParsed.environments.find((item) => item.id === wanted || item.name === wanted)
    : undefined;
  if (!baseEnv && !localEnv) return undefined;
  return mergeEnvironmentOverlay(baseEnv, localEnv);
}
