import { Buffer } from "node:buffer";
import { readFile, realpath, stat } from "node:fs/promises";
import { basename, isAbsolute, relative, resolve, sep } from "node:path";
import { safeMessage } from "../http.js";

export const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 16 * 1024 * 1024;
export const DEFAULT_TIMEOUT_MS = 30_000;
export const MAX_TIMEOUT_MS = 120_000;
export const MIN_TIMEOUT_MS = 500;

const HEADER_NAME_RE = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;

// Hop-by-hop and framing headers the proxy must own.
const DROP_HEADERS = new Set([
  "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
  "te", "trailer", "transfer-encoding", "upgrade", "host", "content-length",
]);

const TEXTUAL_RE = /^(?:text\/|application\/(?:json|xml|javascript|x-www-form-urlencoded|graphql|yaml|x-yaml|problem\+json|[\w.+-]+\+json|[\w.+-]+\+xml))/i;

export function sanitizeHeaders(raw) {
  if (raw === undefined || raw === null) return {};
  const list = Array.isArray(raw)
    ? raw
    : (typeof raw === "object" ? Object.entries(raw).map(([key, value]) => ({ key, value })) : null);
  if (list === null) throw new Error("bad-header");
  const out = {};
  for (const item of list) {
    if (!item || typeof item !== "object") throw new Error("bad-header");
    if (item.enabled === false) continue;
    const name = String(item.key == null ? "" : item.key).trim();
    if (name === "") continue;
    if (!HEADER_NAME_RE.test(name)) throw new Error("bad-header");
    const value = item.value == null ? "" : String(item.value);
    if (/[\r\n\0]/.test(value)) throw new Error("bad-header");
    const lower = name.toLowerCase();
    if (DROP_HEADERS.has(lower)) continue;
    out[lower] = value;
  }
  return out;
}

export function sanitizeTimeout(value) {
  const number = Math.trunc(Number(value));
  if (!Number.isFinite(number) || number <= 0) return DEFAULT_TIMEOUT_MS;
  return Math.min(MAX_TIMEOUT_MS, Math.max(MIN_TIMEOUT_MS, number));
}

function isTextual(contentType) {
  if (contentType === "") return true;
  return TEXTUAL_RE.test(contentType);
}

async function readLimited(response, limit) {
  if (!response.body) return { buffer: Buffer.alloc(0), truncated: false };
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  let truncated = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      const chunk = Buffer.from(value);
      if (size + chunk.length > limit) {
        chunks.push(chunk.subarray(0, limit - size));
        size = limit;
        truncated = true;
        try { await reader.cancel(); } catch {}
        break;
      }
      chunks.push(chunk);
      size += chunk.length;
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  return { buffer: Buffer.concat(chunks, size), truncated };
}

function headerPairs(response) {
  const pairs = [];
  for (const [name, value] of response.headers.entries()) pairs.push([name, value]);
  try {
    const cookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
    if (cookies.length > 0) {
      const filtered = pairs.filter(([name]) => name.toLowerCase() !== "set-cookie");
      for (const value of cookies) filtered.push(["set-cookie", value]);
      return filtered;
    }
  } catch {}
  return pairs;
}

async function readWorkspaceUpload(cwd, rawRef) {
  if (typeof cwd !== "string" || cwd.trim() === "") throw new Error("cwd-required");
  const relPath = String(rawRef || "").trim();
  if (relPath === "" || relPath.includes("\0") || isAbsolute(relPath)) throw new Error("outside");
  let realRoot;
  try {
    realRoot = await realpath(cwd);
  } catch {
    throw new Error("cwd-required");
  }
  const candidate = resolve(realRoot, relPath);
  const lexicalBack = relative(realRoot, candidate);
  if (lexicalBack === "" || lexicalBack === ".." || lexicalBack.startsWith(".." + sep) || isAbsolute(lexicalBack)) {
    throw new Error("outside");
  }
  let realTarget;
  try {
    realTarget = await realpath(candidate);
  } catch (error) {
    if (error && error.code === "ENOENT") throw new Error("not-found");
    throw error;
  }
  const back = relative(realRoot, realTarget);
  if (back === "" || back === ".." || back.startsWith(".." + sep) || isAbsolute(back)) {
    throw new Error("outside");
  }
  const info = await stat(realTarget);
  if (!info.isFile()) throw new Error("bad-body");
  if (info.size > MAX_UPLOAD_BYTES) throw new Error("too-large");
  const bytes = await readFile(realTarget);
  return { blob: new Blob([bytes]), filename: basename(realTarget) };
}

async function appendFormField(form, key, rawValue, cwd) {
  const val = rawValue == null ? "" : String(rawValue);
  if (val.startsWith("@") && val.length > 1) {
    const upload = await readWorkspaceUpload(cwd, val.slice(1));
    form.append(key, upload.blob, upload.filename);
    return;
  }
  form.append(key, val);
}

async function parseFormDataContent(content, cwd) {
  const trimmed = String(content == null ? "" : content).trim();
  const form = new FormData();
  if (trimmed === "") return form;
  if (trimmed.startsWith("{")) {
    let parsed;
    try { parsed = JSON.parse(trimmed); } catch { return null; }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    for (const [key, value] of Object.entries(parsed)) {
      if (Array.isArray(value)) {
        for (const item of value) await appendFormField(form, key, item, cwd);
      } else {
        await appendFormField(form, key, value, cwd);
      }
    }
    return form;
  }
  const lines = trimmed.split(/\r?\n/);
  let added = 0;
  for (const line of lines) {
    const row = line.trim();
    if (row === "" || row.startsWith("#")) continue;
    const eq = row.indexOf("=");
    if (eq <= 0) return null;
    const key = row.slice(0, eq).trim();
    if (key === "") return null;
    await appendFormField(form, key, row.slice(eq + 1), cwd);
    added += 1;
  }
  return added > 0 ? form : null;
}

function sanitizeTargetUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.username || u.password) {
      u.username = "";
      u.password = "";
      return safeMessage(u.href);
    }
    return safeMessage(u.href);
  } catch {
    return safeMessage(rawUrl);
  }
}

function extractErrorCause(error) {
  const seen = new Set();
  let cur = error;
  let code = "";
  let message = "";
  while (cur && typeof cur === "object" && !seen.has(cur)) {
    seen.add(cur);
    const curCode = typeof cur.code === "string" && cur.code.trim() !== "" ? cur.code.trim() : "";
    if (!code && curCode) code = curCode;
    const curMsg = typeof cur.message === "string" ? cur.message.trim() : "";
    if (curMsg && (curMsg !== "fetch failed" || !message)) message = curMsg;
    if (Array.isArray(cur.errors) && cur.errors.length > 0) {
      cur = cur.errors[0];
      continue;
    }
    if (cur.cause && typeof cur.cause === "object") {
      cur = cur.cause;
      continue;
    }
    break;
  }
  const detail = safeMessage(message || code || String(error || ""));
  return { code, detail };
}

function makeRequestError(code, { target, detail, causeCode } = {}) {
  const err = new Error(code);
  if (target) err.target = target;
  if (detail) err.detail = detail;
  if (causeCode) err.causeCode = causeCode;
  return err;
}

/**
 * Execute one HTTP request from the server side. Only http/https URLs are
 * accepted; the caller resolves `{{variables}}` and gates the workspace
 * before this runs.
 */
export async function executeRequest(input) {
  const method = String(input && input.method ? input.method : "GET").toUpperCase();
  const url = String(input && input.url ? input.url : "");
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw makeRequestError("bad-url", { detail: safeMessage(url) });
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw makeRequestError("bad-url", { detail: sanitizeTargetUrl(parsed.href) });
  }
  const target = method + " " + sanitizeTargetUrl(parsed.href);
  const headers = sanitizeHeaders(input && input.headers);
  let body;
  if (input && input.body !== undefined && input.body !== null && input.body !== "") {
    if (method === "GET" || method === "HEAD") throw new Error("bad-body");
    if (typeof input.body !== "string") throw new Error("bad-body");
    if (input.bodyMode === "form") {
      const form = await parseFormDataContent(input.body, input.cwd);
      if (form !== null) {
        body = form;
        delete headers["content-type"];
      } else {
        body = input.body;
      }
    } else {
      body = input.body;
    }
  }
  const timeoutMs = sanitizeTimeout(input && input.timeoutMs);
  const follow = input && input.followRedirects === false ? "manual" : "follow";
  const controller = new AbortController();
  let timedOut = false;
  const onExternalAbort = () => controller.abort();
  const externalSignal = input && input.signal;
  if (externalSignal) {
    if (externalSignal.aborted) throw new Error("aborted");
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
  const started = Date.now();
  try {
    let response;
    try {
      response = await fetch(parsed.href, {
        method,
        headers,
        body,
        redirect: follow,
        signal: controller.signal,
      });
    } catch (error) {
      if (timedOut) throw makeRequestError("timeout", { target, detail: "Timed out after " + timeoutMs + "ms" });
      if (controller.signal.aborted) throw makeRequestError("aborted", { target });
      const info = extractErrorCause(error);
      throw makeRequestError("request-failed", { target, detail: info.detail, causeCode: info.code });
    }
    let limited;
    try {
      limited = await readLimited(response, MAX_RESPONSE_BYTES);
    } catch (error) {
      if (timedOut) throw makeRequestError("timeout", { target, detail: "Timed out after " + timeoutMs + "ms" });
      if (controller.signal.aborted) throw makeRequestError("aborted", { target });
      const info = extractErrorCause(error);
      throw makeRequestError("request-failed", { target, detail: info.detail, causeCode: info.code });
    }
    const durationMs = Date.now() - started;
    const contentType = response.headers.get("content-type") || "";
    const textual = isTextual(contentType);
    const out = {
      status: response.status,
      statusText: response.statusText || "",
      headers: headerPairs(response),
      body: textual ? limited.buffer.toString("utf8") : "",
      size: limited.buffer.length,
      truncated: limited.truncated,
      durationMs,
      contentType,
      url: response.url || parsed.href,
    };
    if (!textual) out.bodyBase64 = limited.buffer.toString("base64");
    return out;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      try { externalSignal.removeEventListener("abort", onExternalAbort); } catch {}
    }
  }
}
