import { Buffer } from "node:buffer";
import dnsPromises from "node:dns/promises";
import { readFile, realpath, stat } from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";
import { basename, isAbsolute, relative, resolve, sep } from "node:path";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { safeMessage } from "../http.js";
import { canonicalizeHostname, hostnameOfHost, portOfHost } from "../request-trust.js";

export const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 16 * 1024 * 1024;
export const MAX_UPLOAD_FILES = 20;
export const MAX_REDIRECTS = 10;
export const DEFAULT_TIMEOUT_MS = 30_000;
export const MAX_TIMEOUT_MS = 120_000;
export const MIN_TIMEOUT_MS = 500;

const HEADER_NAME_RE = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;

// Hop-by-hop, framing, and browser/proxy-injected headers the proxy must own.
const DROP_HEADERS = new Set([
  "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
  "te", "trailer", "transfer-encoding", "upgrade", "host", "content-length",
]);

const SENSITIVE_REDIRECT_HEADERS = [
  "authorization",
  "cookie",
  "proxy-authorization",
  "x-api-key",
  "x-auth-token",
  "x-access-token",
  "x-csrf-token",
  "x-xsrf-token",
];

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

const BLOCKED_METADATA_HOSTS = new Set([
  "metadata.google.internal",
  "metadata.goog",
]);

const SECRET_DIRS = new Set([
  ".git", ".ssh", ".aws", ".gnupg", ".dsh", ".kube", ".docker",
]);

const SECRET_FILES = new Set([
  ".env", ".envrc", ".npmrc", ".netrc", ".pgpass", ".htpasswd",
  ".git-credentials", ".pypirc", "credentials",
  "environments.local.json", "connection.json", "connections.json",
  "database-connections.json", "db-passwords.json", "relay-device-credentials.json",
  "id_rsa", "id_dsa", "id_ecdsa", "id_ed25519",
]);

const SECRET_EXTS = new Set([
  ".pem", ".key", ".p12", ".pfx", ".jks", ".keystore", ".p8",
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
    if (DROP_HEADERS.has(lower) || lower.startsWith("sec-fetch-") || lower.startsWith("x-forwarded-")) continue;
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

function decodeTextBody(buffer, contentType) {
  const match = /;\s*charset\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s;]+))/i.exec(String(contentType || ""));
  const charset = match ? (match[1] || match[2] || match[3] || "").trim() : "";
  if (charset !== "" && !/^utf-?8$/i.test(charset)) {
    try {
      return new TextDecoder(charset, { fatal: false }).decode(buffer);
    } catch {
      // Unsupported charset label: fall back to UTF-8.
    }
  }
  return new TextDecoder("utf-8", { fatal: false, ignoreBOM: true }).decode(buffer);
}

function parseIpv4(raw) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(raw);
  if (!m) return null;
  const octets = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if (octets.some((n) => n < 0 || n > 255)) return null;
  return octets;
}

function isBlockedIpv4(octets) {
  // 0.0.0.0/8 (unspecified / "this network"), 169.254.0.0/16 (link-local / cloud metadata),
  // and 100.100.100.200 (Alibaba Cloud metadata).
  return octets[0] === 0
    || (octets[0] === 169 && octets[1] === 254)
    || (octets[0] === 100 && octets[1] === 100 && octets[2] === 100 && octets[3] === 200);
}

function isLoopbackIpv4(octets) {
  return octets[0] === 127;
}

function parseIpv6(raw) {
  let addr = String(raw || "").trim().toLowerCase();
  if (addr.startsWith("[") && addr.endsWith("]")) addr = addr.slice(1, -1);
  const zoneIdx = addr.indexOf("%");
  if (zoneIdx >= 0) addr = addr.slice(0, zoneIdx);
  if (addr === "") return null;

  // Convert trailing dotted-quad IPv4 (e.g. ::ffff:169.254.169.254) into two 16-bit hex groups.
  const lastColon = addr.lastIndexOf(":");
  if (lastColon >= 0 && addr.slice(lastColon + 1).includes(".")) {
    const v4 = parseIpv4(addr.slice(lastColon + 1));
    if (!v4) return null;
    const hi = ((v4[0] << 8) | v4[1]).toString(16);
    const lo = ((v4[2] << 8) | v4[3]).toString(16);
    addr = addr.slice(0, lastColon + 1) + hi + ":" + lo;
  }

  const halves = addr.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] === "" ? [] : halves[0].split(":");
  const right = halves.length === 2 && halves[1] !== "" ? halves[1].split(":") : [];
  if (halves.length === 1 && left.length !== 8) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 0) return null;
  const parts = halves.length === 2 ? [...left, ...Array(missing).fill("0"), ...right] : left;
  if (parts.length !== 8) return null;
  const groups = [];
  for (const part of parts) {
    if (!/^[0-9a-f]{1,4}$/.test(part)) return null;
    groups.push(parseInt(part, 16));
  }
  return groups;
}

function isBlockedIpv6(groups) {
  // Unspecified ::
  if (groups.every((g) => g === 0)) return true;
  // Link-local fe80::/10 (fe80..febf)
  if ((groups[0] & 0xffc0) === 0xfe80) return true;
  // AWS EC2 IPv6 metadata endpoint fd00:ec2::254
  if (
    groups[0] === 0xfd00 && groups[1] === 0x0ec2 && groups[2] === 0 && groups[3] === 0
    && groups[4] === 0 && groups[5] === 0 && groups[6] === 0 && groups[7] === 0x0254
  ) {
    return true;
  }
  // IPv4-mapped ::ffff:0:0/96
  if (groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0 && groups[4] === 0 && groups[5] === 0xffff) {
    return isBlockedIpv4([groups[6] >> 8, groups[6] & 0xff, groups[7] >> 8, groups[7] & 0xff]);
  }
  // Deprecated IPv4-compatible ::/96 (excluding ::1)
  if (groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0 && groups[4] === 0 && groups[5] === 0) {
    if (groups[6] === 0 && groups[7] === 1) return false;
    return isBlockedIpv4([groups[6] >> 8, groups[6] & 0xff, groups[7] >> 8, groups[7] & 0xff]);
  }
  // NAT64 well-known prefix 64:ff9b::/96
  if (groups[0] === 0x0064 && groups[1] === 0xff9b && groups[2] === 0 && groups[3] === 0 && groups[4] === 0 && groups[5] === 0) {
    return isBlockedIpv4([groups[6] >> 8, groups[6] & 0xff, groups[7] >> 8, groups[7] & 0xff]);
  }
  return false;
}

function isLoopbackIpv6(groups) {
  if (groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0 && groups[4] === 0 && groups[5] === 0 && groups[6] === 0 && groups[7] === 1) {
    return true;
  }
  if (groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0 && groups[4] === 0 && groups[5] === 0xffff) {
    return (groups[6] >> 8) === 127;
  }
  return false;
}

function isBlockedIp(raw) {
  const bare = canonicalizeHostname(raw);
  const v4 = parseIpv4(bare);
  if (v4) return isBlockedIpv4(v4);
  const v6 = parseIpv6(bare);
  if (v6) return isBlockedIpv6(v6);
  return false;
}

function isLoopbackHostOrIp(raw) {
  const bare = canonicalizeHostname(raw);
  if (bare === "localhost") return true;
  const v4 = parseIpv4(bare);
  if (v4) return isLoopbackIpv4(v4);
  const v6 = parseIpv6(bare);
  if (v6) return isLoopbackIpv6(v6);
  return false;
}

function parseSelfHost(selfHost) {
  const raw = typeof selfHost === "string" ? selfHost.trim() : "";
  if (raw === "") return null;
  const host = canonicalizeHostname(hostnameOfHost(raw));
  if (host === "") return null;
  const port = portOfHost(raw);
  return {
    host,
    port,
    isLoopback: isLoopbackHostOrIp(host),
  };
}

function effectivePort(parsedUrl) {
  return parsedUrl.port || (parsedUrl.protocol === "https:" ? "443" : "80");
}

function matchesSelfHost(hostOrIp, targetPort, selfInfo) {
  if (!selfInfo) return false;
  if (selfInfo.port !== "") {
    if (targetPort !== selfInfo.port) return false;
  } else if (targetPort !== "80" && targetPort !== "443") {
    return false;
  }
  const bare = canonicalizeHostname(hostOrIp);
  if (bare === "") return false;
  if (bare === selfInfo.host) return true;
  if (selfInfo.isLoopback && isLoopbackHostOrIp(bare)) return true;
  return false;
}

export function createPinnedLookup(entries) {
  const list = entries.map((entry) => ({
    address: entry.address,
    family: entry.family === 6 ? 6 : 4,
  }));
  return function pinnedLookup(_hostname, opts, cb) {
    let options = opts;
    let callback = cb;
    if (typeof options === "function") {
      callback = options;
      options = {};
    }
    const wantFamily = options && (options.family === 4 || options.family === 6) ? options.family : 0;
    const filtered = wantFamily ? list.filter((entry) => entry.family === wantFamily) : list;
    if (filtered.length === 0) {
      const err = new Error("ENOTFOUND");
      err.code = "ENOTFOUND";
      queueMicrotask(() => callback(err));
      return;
    }
    if (options && options.all) {
      queueMicrotask(() => callback(null, filtered.map((entry) => ({ address: entry.address, family: entry.family }))));
      return;
    }
    queueMicrotask(() => callback(null, filtered[0].address, filtered[0].family));
  };
}

export function resolveRedirect(currentUrl, location, method, headers, status, hopTarget) {
  let nextUrl;
  try {
    nextUrl = new URL(location, currentUrl);
  } catch {
    throw makeRequestError("bad-url", { target: hopTarget, detail: safeMessage(location) });
  }
  if (nextUrl.protocol !== "http:" && nextUrl.protocol !== "https:") {
    throw makeRequestError("bad-url", { target: hopTarget, detail: sanitizeTargetUrl(nextUrl.href) });
  }
  if (currentUrl.protocol === "https:" && nextUrl.protocol === "http:") {
    throw makeRequestError("bad-url", {
      target: hopTarget,
      detail: "Redirect downgrade from HTTPS to HTTP is not allowed",
    });
  }
  const nextHeaders = { ...headers };
  if (nextUrl.origin !== currentUrl.origin) {
    for (const name of SENSITIVE_REDIRECT_HEADERS) delete nextHeaders[name];
  }
  let nextMethod = method;
  let dropBody = false;
  if (status === 303 && method !== "GET" && method !== "HEAD") {
    nextMethod = "GET";
    dropBody = true;
    delete nextHeaders["content-type"];
    delete nextHeaders["content-length"];
  } else if ((status === 301 || status === 302) && method === "POST") {
    nextMethod = "GET";
    dropBody = true;
    delete nextHeaders["content-type"];
    delete nextHeaders["content-length"];
  }
  return { nextUrl, nextMethod, nextHeaders, dropBody };
}

async function validateHopUrl(parsedUrl, selfInfo, target, { isTimedOut, signal, timeoutMs }) {
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw makeRequestError("bad-url", { target, detail: sanitizeTargetUrl(parsedUrl.href) });
  }
  const bareHost = canonicalizeHostname(parsedUrl.hostname);
  if (bareHost === "") {
    throw makeRequestError("bad-url", { target, detail: sanitizeTargetUrl(parsedUrl.href) });
  }
  const cleanHost = bareHost.includes("%") ? bareHost.slice(0, bareHost.indexOf("%")) : bareHost;
  const normalizedHost = cleanHost.replace(/\.+$/, "");
  if (BLOCKED_METADATA_HOSTS.has(normalizedHost)) {
    throw makeRequestError("bad-url", { target, detail: "Blocked metadata host" });
  }
  const targetPort = effectivePort(parsedUrl);
  if (matchesSelfHost(normalizedHost, targetPort, selfInfo)) {
    throw makeRequestError("bad-url", { target, detail: "Blocked self-origin request" });
  }
  const ipFamily = isIP(cleanHost);
  if (ipFamily !== 0 || parseIpv4(cleanHost) !== null || parseIpv6(cleanHost) !== null) {
    if (isBlockedIp(cleanHost)) {
      throw makeRequestError("bad-url", { target, detail: "Blocked target address" });
    }
    const family = ipFamily !== 0 ? ipFamily : (parseIpv4(cleanHost) !== null ? 4 : 6);
    return [{ address: cleanHost, family }];
  }
  let resolved;
  try {
    resolved = await dnsPromises.lookup(cleanHost, { all: true, verbatim: true });
  } catch (error) {
    if (isTimedOut()) throw makeRequestError("timeout", { target, detail: "Timed out after " + timeoutMs + "ms" });
    if (signal && signal.aborted) throw makeRequestError("aborted", { target });
    const info = extractErrorCause(error);
    throw makeRequestError("request-failed", { target, detail: info.detail, causeCode: info.code });
  }
  const validated = [];
  for (const entry of Array.isArray(resolved) ? resolved : []) {
    const addr = entry && typeof entry.address === "string" ? entry.address : "";
    if (!addr) continue;
    if (isBlockedIp(addr)) {
      throw makeRequestError("bad-url", { target, detail: "Blocked target address" });
    }
    if (matchesSelfHost(addr, targetPort, selfInfo)) {
      throw makeRequestError("bad-url", { target, detail: "Blocked self-origin request" });
    }
    const family = entry.family === 6 ? 6 : (isIP(addr) === 6 ? 6 : 4);
    validated.push({ address: addr, family });
  }
  if (validated.length === 0) {
    throw makeRequestError("request-failed", { target, detail: "Host resolved to no addresses", causeCode: "ENOTFOUND" });
  }
  return validated;
}

function sendHopRequest(parsedUrl, method, headers, bodyBuf, pinnedEntries, signal) {
  return new Promise((resolveReq, rejectReq) => {
    const transport = parsedUrl.protocol === "https:" ? https : http;
    const rawHost = canonicalizeHostname(parsedUrl.hostname);
    const servername = parsedUrl.protocol === "https:" && isIP(rawHost) === 0 ? rawHost : undefined;
    const reqHeaders = { ...headers, host: parsedUrl.host };
    if (bodyBuf !== undefined && bodyBuf !== null) {
      reqHeaders["content-length"] = String(bodyBuf.length);
    }
    const options = {
      protocol: parsedUrl.protocol,
      hostname: rawHost,
      port: parsedUrl.port ? Number(parsedUrl.port) : (parsedUrl.protocol === "https:" ? 443 : 80),
      path: (parsedUrl.pathname || "/") + (parsedUrl.search || ""),
      method,
      headers: reqHeaders,
      lookup: createPinnedLookup(pinnedEntries),
      agent: false,
      signal,
      ...(servername ? { servername } : {}),
    };
    const req = transport.request(options, (res) => {
      resolveReq(res);
    });
    req.once("error", (err) => {
      rejectReq(err);
    });
    if (bodyBuf !== undefined && bodyBuf !== null) {
      req.end(bodyBuf);
    } else {
      req.end();
    }
  });
}

function createContentDecoders(response, method) {
  const status = response.statusCode || 0;
  if (method === "HEAD" || status === 204 || status === 304) return [];
  const raw = response.headers && response.headers["content-encoding"];
  if (typeof raw !== "string" || raw.trim() === "") return [];
  const encodings = raw.split(",").map((item) => item.trim().toLowerCase()).filter((item) => item && item !== "identity");
  if (encodings.length === 0) return [];
  const decoders = [];
  for (let i = encodings.length - 1; i >= 0; i -= 1) {
    const enc = encodings[i];
    if (enc === "gzip" || enc === "x-gzip") decoders.push(createGunzip());
    else if (enc === "deflate") decoders.push(createInflate());
    else if (enc === "br") decoders.push(createBrotliDecompress());
    else return [];
  }
  return decoders;
}

function readLimited(response, limit, signal, method) {
  return new Promise((resolveRead, rejectRead) => {
    const decoders = createContentDecoders(response, method);
    const chunks = [];
    let size = 0;
    let truncated = false;
    let settled = false;
    const destroyAll = () => {
      for (const decoder of decoders) {
        try { decoder.destroy(); } catch {}
      }
      try { response.destroy(); } catch {}
    };
    const makeIncompleteError = () => {
      const err = new Error("Response closed before completion");
      err.code = "ECONNRESET";
      return err;
    };
    const finish = (err) => {
      if (settled) return;
      settled = true;
      if (err && !truncated) {
        destroyAll();
        rejectRead(err);
      } else {
        resolveRead({ buffer: Buffer.concat(chunks, size), truncated });
      }
    };
    let output = response;
    if (decoders.length > 0) {
      response.once("error", (err) => finish(err));
      for (const decoder of decoders) {
        decoder.once("error", (err) => finish(err));
        output = output.pipe(decoder);
      }
    }
    output.on("data", (value) => {
      if (settled) return;
      const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value);
      if (size + chunk.length > limit) {
        chunks.push(chunk.subarray(0, limit - size));
        size = limit;
        truncated = true;
        destroyAll();
        finish();
        return;
      }
      chunks.push(chunk);
      size += chunk.length;
    });
    output.once("end", () => finish());
    if (output === response) {
      output.once("error", (err) => finish(err));
    } else {
      output.once("close", () => {
        if (settled || truncated) return;
        if (signal && signal.aborted) {
          const err = new Error("aborted");
          err.name = "AbortError";
          finish(err);
          return;
        }
        if (!response.complete) {
          finish(makeIncompleteError());
          return;
        }
        finish();
      });
    }
    response.once("close", () => {
      if (settled || truncated) return;
      if (signal && signal.aborted) {
        const err = new Error("aborted");
        err.name = "AbortError";
        finish(err);
        return;
      }
      if (!response.complete) {
        finish(makeIncompleteError());
        return;
      }
      if (output === response) finish();
    });
  });
}

function headerPairs(response) {
  const pairs = [];
  for (const [name, value] of Object.entries(response.headers || {})) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) pairs.push([name, String(item)]);
    } else {
      pairs.push([name, String(value)]);
    }
  }
  return pairs;
}

export function isSecretRelativePath(relPath) {
  const parts = String(relPath || "").split(/[\\/]+/).filter(Boolean);
  if (parts.length === 0) return false;
  for (let i = 0; i < parts.length; i += 1) {
    if (SECRET_DIRS.has(parts[i].toLowerCase())) return true;
  }
  const file = parts[parts.length - 1].toLowerCase();
  if (SECRET_FILES.has(file)) return true;
  if (file.startsWith(".env.") || file.startsWith(".credentials")) return true;
  const dot = file.lastIndexOf(".");
  if (dot >= 0 && SECRET_EXTS.has(file.slice(dot))) return true;
  return false;
}

async function readWorkspaceUpload(cwd, rawRef, maxBytes = MAX_UPLOAD_BYTES) {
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
  if (isSecretRelativePath(lexicalBack)) {
    throw new Error("secret-path");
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
  if (isSecretRelativePath(back)) {
    throw new Error("secret-path");
  }
  const info = await stat(realTarget);
  if (!info.isFile()) throw new Error("bad-body");
  if (info.size > maxBytes) throw new Error("too-large");
  const bytes = await readFile(realTarget);
  if (bytes.length > maxBytes) throw new Error("too-large");
  return { blob: new Blob([bytes]), filename: basename(realTarget), size: bytes.length };
}

function classifyFormField(key, rawValue) {
  const val = rawValue == null ? "" : String(rawValue);
  if (val.startsWith("@@")) {
    return { key, value: val.slice(1), isFile: false };
  }
  if (val.startsWith("@") && val.length > 1) {
    return { key, value: val.slice(1), isFile: true };
  }
  return { key, value: val, isFile: false };
}

/**
 * Parse raw multipart form content into structured entries BEFORE variable
 * substitution so `@path` file directives are only recognized on literal
 * user-authored field values, never on text injected from `{{variables}}`.
 * Leading `@@` escapes a literal `@` text value.
 */
export function parseFormEntries(content) {
  const trimmed = String(content == null ? "" : content).trim();
  if (trimmed === "") return [];
  const entries = [];
  if (trimmed.startsWith("{")) {
    let parsed;
    try { parsed = JSON.parse(trimmed); } catch { return null; }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    for (const [key, value] of Object.entries(parsed)) {
      if (Array.isArray(value)) {
        for (const item of value) entries.push(classifyFormField(key, item));
      } else {
        entries.push(classifyFormField(key, value));
      }
    }
    return entries;
  }
  const lines = trimmed.split(/\r?\n/);
  for (const line of lines) {
    const row = line.trim();
    if (row === "" || row.startsWith("#")) continue;
    const eq = row.indexOf("=");
    if (eq <= 0) return null;
    const key = row.slice(0, eq).trim();
    if (key === "") return null;
    entries.push(classifyFormField(key, row.slice(eq + 1)));
  }
  return entries.length > 0 ? entries : null;
}

async function buildFormData(entries, cwd) {
  const form = new FormData();
  let totalBytes = 0;
  let fileCount = 0;
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const key = String(entry.key == null ? "" : entry.key);
    const keyBytes = Buffer.byteLength(key, "utf8");
    if (entry.isFile) {
      fileCount += 1;
      if (fileCount > MAX_UPLOAD_FILES) throw new Error("too-large");
      totalBytes += keyBytes;
      if (totalBytes > MAX_UPLOAD_BYTES) throw new Error("too-large");
      const remaining = MAX_UPLOAD_BYTES - totalBytes;
      const upload = await readWorkspaceUpload(cwd, entry.value, remaining);
      totalBytes += upload.size;
      if (totalBytes > MAX_UPLOAD_BYTES) throw new Error("too-large");
      form.append(key, upload.blob, upload.filename);
    } else {
      const val = entry.value == null ? "" : String(entry.value);
      totalBytes += keyBytes + Buffer.byteLength(val, "utf8");
      if (totalBytes > MAX_UPLOAD_BYTES) throw new Error("too-large");
      form.append(key, val);
    }
  }
  return form;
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
  const hasFormEntries = Array.isArray(input && input.formEntries);
  if (hasFormEntries) {
    if (method === "GET" || method === "HEAD") throw new Error("bad-body");
    const form = await buildFormData(input.formEntries, input.cwd);
    const formRes = new Response(form);
    const formCt = formRes.headers.get("content-type");
    body = Buffer.from(await formRes.arrayBuffer());
    delete headers["content-type"];
    if (formCt) headers["content-type"] = formCt;
  } else if (input && input.body !== undefined && input.body !== null && input.body !== "") {
    if (method === "GET" || method === "HEAD") throw new Error("bad-body");
    if (typeof input.body !== "string") throw new Error("bad-body");
    if (input.bodyMode === "form") {
      const entries = parseFormEntries(input.body);
      if (entries === null) throw new Error("bad-body");
      const form = await buildFormData(entries, input.cwd);
      const formRes = new Response(form);
      const formCt = formRes.headers.get("content-type");
      body = Buffer.from(await formRes.arrayBuffer());
      delete headers["content-type"];
      if (formCt) headers["content-type"] = formCt;
    } else {
      body = Buffer.from(input.body, "utf8");
    }
  }
  const timeoutMs = sanitizeTimeout(input && input.timeoutMs);
  const followRedirects = !(input && input.followRedirects === false);
  const selfInfo = parseSelfHost(input && input.selfHost);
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
    let currentUrl = parsed;
    let currentMethod = method;
    let currentHeaders = { ...headers };
    let currentBody = body;
    let hops = 0;
    let response;
    let finalHopTarget = target;

    while (true) {
      const hopTarget = currentMethod + " " + sanitizeTargetUrl(currentUrl.href);
      finalHopTarget = hopTarget;
      const pinnedEntries = await validateHopUrl(currentUrl, selfInfo, hopTarget, {
        isTimedOut: () => timedOut,
        signal: controller.signal,
        timeoutMs,
      });
      try {
        response = await sendHopRequest(
          currentUrl,
          currentMethod,
          currentHeaders,
          currentBody,
          pinnedEntries,
          controller.signal,
        );
      } catch (error) {
        if (timedOut) throw makeRequestError("timeout", { target: hopTarget, detail: "Timed out after " + timeoutMs + "ms" });
        if (controller.signal.aborted) throw makeRequestError("aborted", { target: hopTarget });
        const info = extractErrorCause(error);
        throw makeRequestError("request-failed", { target: hopTarget, detail: info.detail, causeCode: info.code });
      }

      const status = response.statusCode || 0;
      const location = typeof response.headers.location === "string" ? response.headers.location : "";
      if (!followRedirects || !REDIRECT_STATUSES.has(status) || !location) break;

      try { response.destroy(); } catch {}
      if (hops >= MAX_REDIRECTS) {
        throw makeRequestError("request-failed", { target: hopTarget, detail: "Too many redirects" });
      }
      const next = resolveRedirect(currentUrl, location, currentMethod, currentHeaders, status, hopTarget);
      currentUrl = next.nextUrl;
      currentMethod = next.nextMethod;
      currentHeaders = next.nextHeaders;
      if (next.dropBody) currentBody = undefined;
      hops += 1;
    }

    let limited;
    try {
      limited = await readLimited(response, MAX_RESPONSE_BYTES, controller.signal, currentMethod);
    } catch (error) {
      if (timedOut) throw makeRequestError("timeout", { target: finalHopTarget, detail: "Timed out after " + timeoutMs + "ms" });
      if (controller.signal.aborted) throw makeRequestError("aborted", { target: finalHopTarget });
      const info = extractErrorCause(error);
      throw makeRequestError("request-failed", { target: finalHopTarget, detail: info.detail, causeCode: info.code });
    }
    const durationMs = Date.now() - started;
    const contentType = typeof response.headers["content-type"] === "string" ? response.headers["content-type"] : "";
    const textual = isTextual(contentType);
    const out = {
      status: response.statusCode || 0,
      statusText: response.statusMessage || "",
      headers: headerPairs(response),
      body: textual ? decodeTextBody(limited.buffer, contentType) : "",
      size: limited.buffer.length,
      truncated: limited.truncated,
      durationMs,
      contentType,
      url: sanitizeTargetUrl(currentUrl.href),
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
