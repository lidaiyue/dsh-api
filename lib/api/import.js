// Pure parsers for OpenAPI 3.x / Swagger 2.x (JSON), Postman Collection v2.x (JSON)
// and cURL commands. Produces normalized candidates compatible with diffEndpoints
// and mergeCandidates in lib/api/index.js.

const MAX_ENDPOINTS = 5000;
const MAX_SCHEMA_DEPTH = 16;
const MAX_POSTMAN_DEPTH = 32;
const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"]);

function normalizePath(raw) {
  let path = String(raw || "").trim();
  if (path === "") return "/";
  path = path.split("?", 1)[0].split("#", 1)[0];
  path = path.replace(/^[a-z]+:\/\/[^/]*/i, "");
  if (!path.startsWith("/")) path = "/" + path;
  path = path.replace(/\/+/g, "/");
  // Convert Postman `:id` path variables into `{id}` when unambiguous.
  path = path.replace(/\/:([A-Za-z_][A-Za-z0-9_]*)(?=\/|$)/g, "/{$1}");
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path || "/";
}

function resolveRef(doc, ref) {
  if (typeof ref !== "string" || !ref.startsWith("#/")) return null;
  const parts = ref.slice(2).split("/").map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));
  let current = doc;
  for (const part of parts) {
    if (current === null || typeof current !== "object" || !Object.prototype.hasOwnProperty.call(current, part)) return null;
    current = current[part];
  }
  return current;
}

function schemaExample(doc, rawSchema, depth = 0, seen = new Set()) {
  if (depth > MAX_SCHEMA_DEPTH) return {};
  if (!rawSchema || typeof rawSchema !== "object") return undefined;
  if (rawSchema.example !== undefined) return rawSchema.example;
  if (rawSchema.default !== undefined) return rawSchema.default;
  if (Array.isArray(rawSchema.enum) && rawSchema.enum.length > 0) return rawSchema.enum[0];
  if (rawSchema.$ref) {
    if (seen.has(rawSchema.$ref) || depth > 4) return {};
    const target = resolveRef(doc, rawSchema.$ref);
    if (!target) return {};
    const nextSeen = new Set(seen);
    nextSeen.add(rawSchema.$ref);
    return schemaExample(doc, target, depth + 1, nextSeen);
  }
  if (Array.isArray(rawSchema.allOf) && rawSchema.allOf.length > 0) {
    const merged = {};
    for (const part of rawSchema.allOf) {
      const value = schemaExample(doc, part, depth + 1, seen);
      if (value && typeof value === "object" && !Array.isArray(value)) Object.assign(merged, value);
    }
    return merged;
  }
  const oneOf = rawSchema.oneOf || rawSchema.anyOf;
  if (Array.isArray(oneOf) && oneOf.length > 0) {
    return schemaExample(doc, oneOf[0], depth + 1, seen);
  }
  const type = Array.isArray(rawSchema.type) ? rawSchema.type[0] : rawSchema.type;
  if (type === "object" || (!type && rawSchema.properties)) {
    const out = {};
    const props = rawSchema.properties || {};
    for (const [key, propSchema] of Object.entries(props)) {
      if (Object.keys(out).length >= 80) break;
      out[key] = schemaExample(doc, propSchema, depth + 1, seen);
      if (out[key] === undefined) out[key] = "";
    }
    return out;
  }
  if (type === "array") {
    const item = schemaExample(doc, rawSchema.items || {}, depth + 1, seen);
    return [item === undefined ? "" : item];
  }
  if (type === "integer" || type === "number") return 0;
  if (type === "boolean") return false;
  if (type === "string") {
    if (rawSchema.format === "date-time") return "2026-01-01T00:00:00Z";
    if (rawSchema.format === "date") return "2026-01-01";
    return "";
  }
  return {};
}

function schemaTypeName(doc, rawSchema, depth = 0) {
  if (depth > MAX_SCHEMA_DEPTH) return "";
  if (!rawSchema || typeof rawSchema !== "object") return "";
  if (rawSchema.$ref) {
    const parts = String(rawSchema.$ref).split("/");
    return parts[parts.length - 1] || "";
  }
  const type = Array.isArray(rawSchema.type) ? rawSchema.type[0] : rawSchema.type;
  if (type === "array" && rawSchema.items) {
    const inner = schemaTypeName(doc, rawSchema.items, depth + 1);
    return inner ? "Array<" + inner + ">" : "array";
  }
  return typeof type === "string" ? type : "";
}

function parseOpenApiDoc(doc) {
  const isV3 = typeof doc.openapi === "string";
  const format = isV3 ? "openapi" : "swagger";
  const warnings = [];
  let baseUrl = "";
  if (isV3 && Array.isArray(doc.servers) && doc.servers[0] && typeof doc.servers[0].url === "string") {
    baseUrl = doc.servers[0].url.trim();
    const vars = doc.servers[0].variables;
    if (vars && typeof vars === "object") {
      for (const [k, v] of Object.entries(vars)) {
        if (v && v.default !== undefined) baseUrl = baseUrl.split("{" + k + "}").join(String(v.default));
      }
    }
  } else if (!isV3 && doc.host) {
    const scheme = Array.isArray(doc.schemes) && doc.schemes[0] ? doc.schemes[0] : "http";
    const basePath = typeof doc.basePath === "string" ? doc.basePath : "";
    baseUrl = scheme + "://" + String(doc.host).replace(/\/+$/, "") + basePath;
  }
  if (baseUrl && !/^https?:\/\//i.test(baseUrl)) {
    if (baseUrl.startsWith("/")) baseUrl = "http://127.0.0.1:8080" + baseUrl;
    else baseUrl = "";
  }
  baseUrl = baseUrl.replace(/\/+$/, "");

  const endpoints = [];
  const paths = doc.paths && typeof doc.paths === "object" ? doc.paths : {};
  outer: for (const [rawPath, pathItem] of Object.entries(paths)) {
    if (!pathItem || typeof pathItem !== "object") continue;
    const pathParamsShared = Array.isArray(pathItem.parameters) ? pathItem.parameters : [];
    for (const [rawMethod, op] of Object.entries(pathItem)) {
      const method = rawMethod.toUpperCase();
      if (!ALLOWED_METHODS.has(method)) continue;
      if (!op || typeof op !== "object") continue;
      if (endpoints.length >= MAX_ENDPOINTS) {
        warnings.push("truncated");
        break outer;
      }
      const path = normalizePath(rawPath);
      const paramMap = new Map();
      for (const rawParam of [...pathParamsShared, ...(Array.isArray(op.parameters) ? op.parameters : [])]) {
        const param = rawParam && rawParam.$ref ? resolveRef(doc, rawParam.$ref) : rawParam;
        if (!param || typeof param !== "object" || !param.name) continue;
        paramMap.set(String(param.in || "") + ":" + String(param.name), param);
      }
      const pathList = [];
      const queryList = [];
      const headerList = [];
      let bodyMode = "none";
      let bodyType = "";
      let bodyExample = "";
      const formLines = [];
      for (const param of paramMap.values()) {
        const location = String(param.in || "").toLowerCase();
        const schema = param.schema || param;
        const defaultVal = param.example !== undefined
          ? String(param.example)
          : (schema && schema.default !== undefined ? String(schema.default) : "");
        const meta = {
          name: String(param.name),
          type: schemaTypeName(doc, schema),
          required: param.required === true || location === "path",
          description: typeof param.description === "string" ? param.description : "",
          ...(defaultVal !== "" ? { defaultValue: defaultVal } : {}),
        };
        if (location === "path") pathList.push(meta);
        else if (location === "query") queryList.push(meta);
        else if (location === "header") headerList.push(meta);
        else if (location === "body" && !isV3) {
          bodyMode = "json";
          bodyType = schemaTypeName(doc, param.schema);
          const ex = schemaExample(doc, param.schema);
          bodyExample = ex === undefined ? "{}" : JSON.stringify(ex, null, 2);
        } else if (location === "formdata" && !isV3) {
          bodyMode = "urlencoded";
          formLines.push(encodeURIComponent(String(param.name)) + "=" + encodeURIComponent(defaultVal));
        }
      }
      if (isV3 && op.requestBody) {
        const reqBody = op.requestBody.$ref ? resolveRef(doc, op.requestBody.$ref) : op.requestBody;
        const content = reqBody && reqBody.content && typeof reqBody.content === "object" ? reqBody.content : {};
        if (content["application/json"]) {
          const media = content["application/json"];
          bodyMode = "json";
          bodyType = schemaTypeName(doc, media.schema) || "object";
          const ex = media.example !== undefined ? media.example : schemaExample(doc, media.schema);
          bodyExample = ex === undefined ? "{}" : (typeof ex === "string" ? ex : JSON.stringify(ex, null, 2));
        } else if (content["application/x-www-form-urlencoded"]) {
          const media = content["application/x-www-form-urlencoded"];
          bodyMode = "urlencoded";
          bodyType = "form-urlencoded";
          const ex = schemaExample(doc, media.schema);
          if (ex && typeof ex === "object" && !Array.isArray(ex)) {
            bodyExample = Object.entries(ex).map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(String(v ?? ""))).join("&");
          }
        } else if (content["multipart/form-data"]) {
          const media = content["multipart/form-data"];
          bodyMode = "form";
          bodyType = "multipart/form-data";
          const ex = schemaExample(doc, media.schema);
          if (ex && typeof ex === "object" && !Array.isArray(ex)) {
            bodyExample = serializeFormExample(Object.entries(ex));
          }
        } else {
          const firstKey = Object.keys(content)[0];
          if (firstKey) {
            const media = content[firstKey];
            bodyMode = firstKey.includes("json") ? "json" : "raw";
            bodyType = schemaTypeName(doc, media && media.schema) || firstKey;
            const ex = media && media.example !== undefined ? media.example : schemaExample(doc, media && media.schema);
            bodyExample = ex === undefined ? "" : (typeof ex === "string" ? ex : JSON.stringify(ex, null, 2));
          }
        }
      } else if (!isV3 && bodyMode === "urlencoded" && formLines.length > 0) {
        bodyType = "form-urlencoded";
        bodyExample = formLines.join("&");
      }

      let responseType = "";
      let responseExample = "";
      const responses = op.responses && typeof op.responses === "object" ? op.responses : {};
      const okKey = ["200", "201", "204", "default"].find((k) => responses[k]);
      if (okKey) {
        const resp = responses[okKey].$ref ? resolveRef(doc, responses[okKey].$ref) : responses[okKey];
        if (isV3 && resp && resp.content && typeof resp.content === "object") {
          const media = resp.content["application/json"] || resp.content[Object.keys(resp.content)[0]];
          if (media) {
            responseType = schemaTypeName(doc, media.schema);
            const ex = media.example !== undefined ? media.example : schemaExample(doc, media.schema);
            if (ex !== undefined) responseExample = typeof ex === "string" ? ex : JSON.stringify(ex, null, 2);
          }
        } else if (!isV3 && resp && resp.schema) {
          responseType = schemaTypeName(doc, resp.schema);
          const ex = schemaExample(doc, resp.schema);
          if (ex !== undefined) responseExample = typeof ex === "string" ? ex : JSON.stringify(ex, null, 2);
        }
      }
      const tag = Array.isArray(op.tags) && op.tags[0] ? String(op.tags[0]).trim() : "";
      endpoints.push({
        method,
        path,
        name: String(op.summary || op.operationId || (method + " " + path)).trim().slice(0, 200),
        description: typeof op.description === "string" ? op.description.slice(0, 4000) : "",
        controller: tag || "Imported",
        params: {
          path: pathList,
          query: queryList,
          headers: headerList,
          bodyMode,
          bodyType,
          bodyExample,
        },
        responseType,
        responseExample,
      });
    }
  }
  return {
    format,
    endpoints,
    baseUrlHint: baseUrl ? { baseUrl } : null,
    warnings,
  };
}

function escapeFormValue(raw) {
  const text = String(raw ?? "");
  return text.startsWith("@") ? "@" + text : text;
}

function isSafeFormLinePair(key, value) {
  if (key.length === 0 || key.trim() !== key) return false;
  if (key.startsWith("#") || key.startsWith("{")) return false;
  if (/[\r\n=]/.test(key)) return false;
  if (/[\r\n]/.test(value)) return false;
  return true;
}

function serializeFormExample(pairs) {
  const normalized = pairs.map(([rawKey, rawVal]) => [String(rawKey), escapeFormValue(rawVal)]);
  if (normalized.length === 0) return "";
  if (normalized.every(([k, v]) => isSafeFormLinePair(k, v))) {
    return normalized.map(([k, v]) => k + "=" + v).join("\n");
  }
  const obj = Object.create(null);
  for (const [k, v] of normalized) {
    if (Object.prototype.hasOwnProperty.call(obj, k)) {
      obj[k] = Array.isArray(obj[k]) ? [...obj[k], v] : [obj[k], v];
    } else {
      obj[k] = v;
    }
  }
  return JSON.stringify(obj, null, 2);
}

function parsePostmanUrl(rawUrl) {
  let raw = "";
  const query = [];
  const pathVars = [];
  if (typeof rawUrl === "string") {
    raw = rawUrl.trim();
  } else if (rawUrl && typeof rawUrl === "object") {
    raw = typeof rawUrl.raw === "string" ? rawUrl.raw.trim() : "";
    if (Array.isArray(rawUrl.query)) {
      for (const q of rawUrl.query) {
        if (!q || !q.key || q.disabled === true) continue;
        query.push({ name: String(q.key), defaultValue: q.value == null ? "" : String(q.value), required: false, description: String(q.description || "") });
      }
    }
    if (Array.isArray(rawUrl.variable)) {
      for (const v of rawUrl.variable) {
        if (!v || !v.key) continue;
        pathVars.push({ name: String(v.key), defaultValue: v.value == null ? "" : String(v.value), required: true, description: String(v.description || "") });
      }
    }
    if (!raw && Array.isArray(rawUrl.path)) {
      raw = "/" + rawUrl.path.join("/");
    }
  }
  let baseUrl = "";
  let path = "/";
  const qIndex = raw.indexOf("?");
  if (qIndex >= 0 && query.length === 0) {
    const qs = raw.slice(qIndex + 1).split("#", 1)[0];
    for (const pair of new URLSearchParams(qs).entries()) {
      query.push({ name: pair[0], defaultValue: pair[1], required: false, description: "" });
    }
  }
  const withoutQuery = qIndex >= 0 ? raw.slice(0, qIndex) : raw.split("#", 1)[0];
  try {
    const parsed = new URL(withoutQuery);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      baseUrl = parsed.origin;
      path = normalizePath(parsed.pathname);
    } else {
      path = normalizePath(withoutQuery);
    }
  } catch {
    const varHostMatch = /^\{\{[^}]+\}\}(\/.*)?$/.exec(withoutQuery);
    path = normalizePath(varHostMatch ? (varHostMatch[1] || "/") : withoutQuery);
  }
  return { baseUrl, path, query, pathVars };
}

function parsePostmanCollection(doc) {
  const endpoints = [];
  const warnings = [];
  let baseUrl = "";
  const rootName = doc.info && typeof doc.info.name === "string" ? doc.info.name.trim() : "Postman";

  const walk = (items, folderName, depth = 0) => {
    if (depth > MAX_POSTMAN_DEPTH) {
      if (!warnings.includes("truncated")) warnings.push("truncated");
      return;
    }
    for (const item of Array.isArray(items) ? items : []) {
      if (!item || typeof item !== "object") continue;
      if (endpoints.length >= MAX_ENDPOINTS) {
        if (!warnings.includes("truncated")) warnings.push("truncated");
        return;
      }
      if (Array.isArray(item.item)) {
        const nextFolder = String(item.name || folderName || rootName).trim();
        walk(item.item, nextFolder, depth + 1);
        continue;
      }
      const req = item.request;
      if (!req || typeof req !== "object") continue;
      const method = String(req.method || "GET").toUpperCase();
      if (!ALLOWED_METHODS.has(method)) continue;
      const urlInfo = parsePostmanUrl(req.url);
      if (!baseUrl && urlInfo.baseUrl) baseUrl = urlInfo.baseUrl;
      const headers = [];
      for (const h of Array.isArray(req.header) ? req.header : []) {
        if (!h || !h.key || h.disabled === true) continue;
        headers.push({ name: String(h.key), defaultValue: h.value == null ? "" : String(h.value), required: true, description: String(h.description || "") });
      }
      if (req.auth && req.auth.type === "bearer" && Array.isArray(req.auth.bearer)) {
        const tok = req.auth.bearer.find((entry) => entry && entry.key === "token");
        if (tok && tok.value && !headers.some((h) => h.name.toLowerCase() === "authorization")) {
          headers.push({ name: "Authorization", defaultValue: "Bearer " + String(tok.value), required: true, description: "" });
        }
      }
      let bodyMode = "none";
      let bodyType = "";
      let bodyExample = "";
      const body = req.body;
      if (body && typeof body === "object") {
        if (body.mode === "raw" && typeof body.raw === "string") {
          const lang = body.options && body.options.raw && body.options.raw.language;
          const looksJson = lang === "json" || /^[\s]*[\[{]/.test(body.raw);
          bodyMode = looksJson ? "json" : "raw";
          bodyType = looksJson ? "json" : "raw";
          bodyExample = body.raw;
        } else if (body.mode === "urlencoded" && Array.isArray(body.urlencoded)) {
          bodyMode = "urlencoded";
          bodyType = "form-urlencoded";
          bodyExample = body.urlencoded
            .filter((row) => row && row.key && row.disabled !== true)
            .map((row) => encodeURIComponent(String(row.key)) + "=" + encodeURIComponent(row.value == null ? "" : String(row.value)))
            .join("&");
        } else if (body.mode === "formdata" && Array.isArray(body.formdata)) {
          bodyMode = "form";
          bodyType = "multipart/form-data";
          bodyExample = serializeFormExample(
            body.formdata
              .filter((row) => row && row.key && row.disabled !== true && row.type !== "file")
              .map((row) => [row.key, row.value]),
          );
        }
      }
      endpoints.push({
        method,
        path: urlInfo.path,
        name: String(item.name || (method + " " + urlInfo.path)).trim().slice(0, 200),
        description: typeof req.description === "string" ? req.description.slice(0, 4000) : "",
        controller: folderName || rootName || "Postman",
        params: {
          path: urlInfo.pathVars,
          query: urlInfo.query,
          headers,
          bodyMode,
          bodyType,
          bodyExample,
        },
        responseType: "",
        responseExample: "",
      });
    }
  };
  walk(doc.item, "");
  return {
    format: "postman",
    endpoints,
    baseUrlHint: baseUrl ? { baseUrl } : null,
    warnings,
  };
}

function tokenizeShell(input) {
  const text = String(input || "").replace(/\\\r?\n/g, " ");
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i += 1;
    if (i >= text.length) break;
    let tok = "";
    let hasTok = false;
    while (i < text.length && !/\s/.test(text[i])) {
      hasTok = true;
      const ch = text[i];
      if (ch === "'") {
        i += 1;
        while (i < text.length && text[i] !== "'") { tok += text[i]; i += 1; }
        if (i < text.length) i += 1;
      } else if (ch === '"') {
        i += 1;
        while (i < text.length && text[i] !== '"') {
          if (text[i] === "\\" && i + 1 < text.length) { i += 1; tok += text[i]; i += 1; continue; }
          tok += text[i];
          i += 1;
        }
        if (i < text.length) i += 1;
      } else if (ch === "\\" && i + 1 < text.length) {
        i += 1;
        tok += text[i];
        i += 1;
      } else {
        tok += ch;
        i += 1;
      }
    }
    if (hasTok) tokens.push(tok);
  }
  return tokens;
}

function parseCurlCommand(raw) {
  const tokens = tokenizeShell(raw);
  if (tokens.length === 0 || tokens[0] !== "curl") return null;
  let method = "";
  let url = "";
  let forceGet = false;
  const headers = [];
  const dataParts = [];
  const formParts = [];
  let isUrlencoded = false;
  for (let i = 1; i < tokens.length; i += 1) {
    const arg = tokens[i];
    if (arg === "-X" || arg === "--request") { method = String(tokens[++i] || "").toUpperCase(); }
    else if (arg === "-H" || arg === "--header") {
      const line = String(tokens[++i] || "");
      const idx = line.indexOf(":");
      if (idx > 0) headers.push({ name: line.slice(0, idx).trim(), defaultValue: line.slice(idx + 1).trim(), required: true, description: "" });
    } else if (arg === "--url") { url = String(tokens[++i] || ""); }
    else if (arg === "-G" || arg === "--get") { forceGet = true; }
    else if (arg === "-d" || arg === "--data" || arg === "--data-raw" || arg === "--data-binary" || arg === "--data-ascii") {
      dataParts.push(String(tokens[++i] || ""));
    } else if (arg === "--data-urlencode") {
      isUrlencoded = true;
      dataParts.push(String(tokens[++i] || ""));
    } else if (arg === "-F" || arg === "--form") {
      formParts.push(String(tokens[++i] || ""));
    } else if (arg === "-u" || arg === "--user") {
      const creds = String(tokens[++i] || "");
      const encoded = Buffer.from(creds, "utf8").toString("base64");
      headers.push({ name: "Authorization", defaultValue: "Basic " + encoded, required: true, description: "" });
    } else if (!arg.startsWith("-") && !url && /^https?:\/\//i.test(arg)) {
      url = arg;
    }
  }
  if (!url) return null;
  let parsed;
  try { parsed = new URL(url); } catch { return null; }
  const query = [];
  for (const [k, v] of parsed.searchParams.entries()) {
    query.push({ name: k, defaultValue: v, required: false, description: "" });
  }
  if (forceGet) {
    for (const part of dataParts) {
      const eq = part.indexOf("=");
      if (eq > 0) query.push({ name: part.slice(0, eq), defaultValue: part.slice(eq + 1), required: false, description: "" });
    }
  }
  if (!method) {
    method = (!forceGet && (dataParts.length > 0 || formParts.length > 0)) ? "POST" : "GET";
  }
  if (!ALLOWED_METHODS.has(method)) method = "GET";
  let bodyMode = "none";
  let bodyType = "";
  let bodyExample = "";
  if (!forceGet) {
    if (formParts.length > 0) {
      bodyMode = "form";
      bodyType = "multipart/form-data";
      bodyExample = formParts.join("\n");
    } else if (dataParts.length > 0) {
      const joined = dataParts.join("&");
      const ct = (headers.find((h) => h.name.toLowerCase() === "content-type") || {}).defaultValue || "";
      if (isUrlencoded || /x-www-form-urlencoded/i.test(ct)) {
        bodyMode = "urlencoded";
        bodyType = "form-urlencoded";
        bodyExample = joined;
      } else if (/json/i.test(ct) || /^[\s]*[\[{]/.test(joined)) {
        bodyMode = "json";
        bodyType = "json";
        bodyExample = joined;
      } else {
        bodyMode = "raw";
        bodyType = "raw";
        bodyExample = joined;
      }
    }
  }
  const path = normalizePath(parsed.pathname);
  return {
    baseUrl: parsed.origin,
    endpoint: {
      method,
      path,
      name: method + " " + path,
      description: "",
      controller: "cURL",
      params: { path: [], query, headers, bodyMode, bodyType, bodyExample },
      responseType: "",
      responseExample: "",
    },
  };
}

export function parseImportText(rawText) {
  const text = String(rawText == null ? "" : rawText).trim();
  if (text === "") throw new Error("empty-import");
  if (/^curl\s+/i.test(text)) {
    const blocks = text.split(/(?:\r?\n){2,}(?=curl\s+)/i);
    const endpoints = [];
    let baseUrl = "";
    for (const block of blocks) {
      const parsed = parseCurlCommand(block.trim());
      if (!parsed) continue;
      if (!baseUrl && parsed.baseUrl) baseUrl = parsed.baseUrl;
      endpoints.push(parsed.endpoint);
    }
    if (endpoints.length === 0) throw new Error("unsupported-format");
    return {
      format: "curl",
      endpoints,
      baseUrlHint: baseUrl ? { baseUrl } : null,
      warnings: [],
    };
  }
  let doc;
  try {
    doc = JSON.parse(text);
  } catch {
    throw new Error("unsupported-format");
  }
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) throw new Error("unsupported-format");
  if ((typeof doc.openapi === "string" || typeof doc.swagger === "string") && doc.paths && typeof doc.paths === "object") {
    return parseOpenApiDoc(doc);
  }
  if (Array.isArray(doc.item) && doc.info && typeof doc.info === "object") {
    return parsePostmanCollection(doc);
  }
  throw new Error("unsupported-format");
}
