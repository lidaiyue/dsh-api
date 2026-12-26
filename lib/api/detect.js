import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

// Spring endpoint detection. Read-only heuristics over Java/Kotlin controllers
// and application config; results are candidates shown for confirmation and
// are only persisted when the user saves api/collection.json.

const MAX_WALK_DEPTH = 24;
const MAX_WALK_ENTRIES = 60000;
const MAX_FILE_BYTES = 1024 * 1024;
const MAX_ENDPOINTS = 5000;

const SKIP_DIRS = new Set([
  "node_modules", ".git", "target", "build", "dist", "out", "coverage",
  ".next", ".nuxt", ".cache", ".turbo", ".idea", ".vscode", ".gradle", ".mvn",
  "vendor", "logs", "log", "generated", "generated-sources", "bin",
  "test", "tests", "__tests__", "fixtures", "migrations",
]);

const MAPPING_ANNOTATIONS = {
  GetMapping: "GET",
  PostMapping: "POST",
  PutMapping: "PUT",
  DeleteMapping: "DELETE",
  PatchMapping: "PATCH",
  RequestMapping: "",
};

async function readText(cwd, rel) {
  try {
    const abs = join(cwd, rel);
    const info = await stat(abs);
    if (!info.isFile() || info.size > MAX_FILE_BYTES) return null;
    const text = await readFile(abs, "utf8");
    return text.length > MAX_FILE_BYTES ? text.slice(0, MAX_FILE_BYTES) : text;
  } catch {
    return null;
  }
}

// ── Java/Kotlin lexical helpers ──────────────────────────────────────────

function escapeRegExp(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Replace comments with spaces while keeping offsets and newlines intact. */
function stripComments(text) {
  const input = String(text || "");
  const n = input.length;
  const parts = [];
  let cursor = 0;
  let i = 0;
  const blankRange = (from, to) => {
    let seg = "";
    let last = from;
    for (let k = from; k < to; k += 1) {
      const c = input[k];
      if (c === "\n" || c === "\r") {
        if (k > last) seg += " ".repeat(k - last);
        seg += c;
        last = k + 1;
      }
    }
    if (to > last) seg += " ".repeat(to - last);
    return seg;
  };
  while (i < n) {
    const ch = input[i];
    const next = input[i + 1];
    if (ch === "/" && next === "/") {
      let end = i + 2;
      while (end < n && input[end] !== "\n") end += 1;
      if (i > cursor) parts.push(input.slice(cursor, i));
      parts.push(blankRange(i, end));
      cursor = end;
      i = end;
      continue;
    }
    if (ch === "/" && next === "*") {
      let end = i + 2;
      while (end < n && !(input[end] === "*" && input[end + 1] === "/")) end += 1;
      end = Math.min(n, end + 2);
      if (i > cursor) parts.push(input.slice(cursor, i));
      parts.push(blankRange(i, end));
      cursor = end;
      i = end;
      continue;
    }
    if (ch === '"' && input.slice(i, i + 3) === '"""') {
      let end = i + 3;
      while (end < n && input.slice(end, end + 3) !== '"""') {
        if (input[end] === "\\") end += 1;
        end += 1;
      }
      i = Math.min(n, end + 3);
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let end = i + 1;
      while (end < n && input[end] !== quote) {
        if (input[end] === "\\") end += 1;
        if (input[end] === "\n") break;
        end += 1;
      }
      i = Math.min(n, end + 1);
      continue;
    }
    i += 1;
  }
  if (cursor === 0) return input;
  if (cursor < n) parts.push(input.slice(cursor));
  return parts.join("");
}

function skipQuoted(text, index) {
  const quote = text[index];
  if (quote === '"' && text.slice(index, index + 3) === '"""') {
    let k = index + 3;
    while (k < text.length && text.slice(k, k + 3) !== '"""') {
      if (text[k] === "\\") k += 1;
      k += 1;
    }
    return Math.min(text.length, k + 3);
  }
  let k = index + 1;
  while (k < text.length && text[k] !== quote) {
    if (text[k] === "\\") k += 1;
    k += 1;
  }
  return Math.min(text.length, k + 1);
}

function findMatching(text, openIndex, openChar, closeChar) {
  let depth = 0;
  for (let i = openIndex; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      i = skipQuoted(text, i) - 1;
      continue;
    }
    if (ch === openChar) depth += 1;
    else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text[i] === "\n") line += 1;
  }
  return line;
}

function splitTopLevel(text, delimiter) {
  const parts = [];
  let start = 0;
  let paren = 0;
  let angle = 0;
  let bracket = 0;
  let brace = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      i = skipQuoted(text, i) - 1;
      continue;
    }
    if (ch === "(") paren += 1;
    else if (ch === ")") paren = Math.max(0, paren - 1);
    else if (ch === "<") angle += 1;
    else if (ch === ">") angle = Math.max(0, angle - 1);
    else if (ch === "[") bracket += 1;
    else if (ch === "]") bracket = Math.max(0, bracket - 1);
    else if (ch === "{") brace += 1;
    else if (ch === "}") brace = Math.max(0, brace - 1);
    else if (ch === delimiter && paren === 0 && angle === 0 && bracket === 0 && brace === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

function stripStringLiteral(piece) {
  const trimmed = piece.trim();
  if (trimmed.startsWith('"""') && trimmed.endsWith('"""') && trimmed.length >= 6) {
    return trimmed.slice(3, -3);
  }
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/\\(["\\])/g, "$1").replace(/\\n/g, "\n").replace(/\\t/g, "\t");
  }
  if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1);
  }
  return null;
}

function resolveStringExpr(expr, constants) {
  const source = String(expr || "").trim();
  if (source === "") return null;
  if (source.startsWith("{") && source.endsWith("}")) {
    const out = [];
    for (const part of splitTopLevel(source.slice(1, -1), ",")) {
      if (part.trim() === "") continue;
      const values = resolveStringExpr(part, constants);
      if (values === null) return null;
      out.push(...values);
    }
    return out;
  }
  let value = "";
  for (const piece of splitTopLevel(source, "+")) {
    const trimmed = piece.trim();
    if (trimmed === "") continue;
    const literal = stripStringLiteral(trimmed);
    if (literal !== null) {
      value += literal;
      continue;
    }
    if (constants && constants.has(trimmed)) {
      value += constants.get(trimmed);
      continue;
    }
    return null;
  }
  return [value];
}

function attributeExpr(args, names) {
  const source = String(args || "");
  if (source.trim() === "") return null;
  const segments = splitTopLevel(source, ",");
  const wanted = new Set(names.map((name) => name.toLowerCase()));
  for (const segment of segments) {
    const eq = segment.indexOf("=");
    if (eq <= 0) continue;
    const lhs = segment.slice(0, eq).trim().replace(/^value\s*$/, "value");
    const key = lhs.split(".").pop().toLowerCase();
    if (wanted.has(key)) return segment.slice(eq + 1).trim();
  }
  // Positional default attribute (`value`): first segment without a top-level `=`.
  for (const segment of segments) {
    const trimmed = segment.trim();
    if (trimmed === "") continue;
    let hasTopEq = false;
    for (let i = 0; i < trimmed.length; i += 1) {
      const ch = trimmed[i];
      if (ch === '"' || ch === "'") { i = skipQuoted(trimmed, i) - 1; continue; }
      if (ch === "(") break;
      if (ch === "=") { hasTopEq = true; break; }
    }
    if (!hasTopEq) return trimmed;
    return null;
  }
  return null;
}

function parseAnnotationArgsAt(text, annotationEnd) {
  let cursor = annotationEnd;
  while (cursor < text.length && /\s/.test(text[cursor])) cursor += 1;
  if (text[cursor] !== "(") return { args: "", end: cursor };
  const close = findMatching(text, cursor, "(", ")");
  if (close === -1) return { args: "", end: cursor };
  return { args: text.slice(cursor + 1, close), end: close + 1 };
}

function annotationName(text, openParenIndex) {
  const close = findMatching(text, openParenIndex, "(", ")");
  if (close === -1) return "";
  const content = text.slice(openParenIndex + 1, close);
  const nameExpr = attributeExpr(content, ["value", "name"]);
  if (nameExpr === null) return "";
  const resolved = resolveStringExpr(nameExpr, null);
  return resolved && resolved.length > 0 ? resolved[0] : "";
}

function normalizePath(raw) {
  let path = String(raw || "").trim();
  if (path === "") return "/";
  path = path.replace(/^[a-z]+:\/\/[^/]*/i, "");
  if (!path.startsWith("/")) path = "/" + path;
  path = path.replace(/\/+/g, "/");
  path = path.replace(/\{([^}:]+):[^}]+\}/g, "{$1}");
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path || "/";
}

function joinPath(prefix, suffix) {
  const left = String(prefix || "").replace(/\/+$/, "");
  const right = String(suffix || "").replace(/^\/+/, "");
  const joined = (left + "/" + right).replace(/\/+/g, "/");
  return normalizePath(joined);
}

function firstJavadocLine(body, maxLength) {
  for (const rawLine of String(body || "").split(/\r?\n/)) {
    const line = rawLine.replace(/^\s*\*+\s?/, "").trim();
    if (line === "" || line.startsWith("@") || line.startsWith("<")) continue;
    return line.slice(0, maxLength || 200);
  }
  return "";
}

function parseJavadoc(rawText, beforeIndex) {
  const before = rawText.slice(Math.max(0, beforeIndex - 4000), beforeIndex).replace(/\s+$/, "");
  if (!before.endsWith("*/")) return "";
  const start = before.lastIndexOf("/**");
  if (start === -1) return "";
  return firstJavadocLine(before.slice(start + 3, -2), 200);
}

/** Javadoc attached to the class declaration, allowing annotations/modifiers in between. */
/** Javadoc before a method annotation cluster: summary line + @param descriptions. */
function parseMethodJavadoc(rawText, beforeIndex) {
  const before = rawText.slice(Math.max(0, beforeIndex - 8000), beforeIndex);
  const end = before.lastIndexOf("*/");
  if (end === -1) return { summary: "", params: new Map() };
  const start = before.lastIndexOf("/**", end);
  if (start === -1) return { summary: "", params: new Map() };
  const between = before.slice(end + 2)
    .replace(/@[A-Za-z_$][\w$.]*(?:\s*\([^()]*(?:\([^()]*\)[^()]*)*\))?/g, " ")
    .replace(/\s+/g, "");
  if (between !== "") return { summary: "", params: new Map() };
  const body = before.slice(start + 3, end);
  let summary = "";
  const params = new Map();
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.replace(/^\s*\*+\s?/, "").trim();
    if (line === "") continue;
    const pm = /^@param\s+([A-Za-z_$][\w$]*)\s+(.*)$/.exec(line);
    if (pm) {
      if (!params.has(pm[1])) params.set(pm[1], pm[2].trim().slice(0, 200));
      continue;
    }
    if (line.startsWith("@") || line.startsWith("<")) continue;
    if (summary === "") summary = line.slice(0, 200);
  }
  return { summary, params };
}

function parseClassJavadoc(rawText, classKeywordIndex) {
  const before = rawText.slice(Math.max(0, classKeywordIndex - 8000), classKeywordIndex);
  const end = before.lastIndexOf("*/");
  if (end === -1) return "";
  const start = before.lastIndexOf("/**", end);
  if (start === -1) return "";
  const between = before.slice(end + 2);
  const cleaned = between
    .replace(/@[A-Za-z_$][\w$.]*(?:\s*\([^()]*(?:\([^()]*\)[^()]*)*\))?/g, " ")
    .replace(/\b(?:public|protected|private|abstract|final|static|sealed|non-sealed|strictfp)\b/g, " ")
    .replace(/\s+/g, "");
  if (cleaned !== "") return "";
  return firstJavadocLine(before.slice(start + 3, end), 120);
}

function paramName(param, fallback) {
  const explicit = annotationName(param, param.indexOf("("));
  return explicit || fallback;
}

function parseParams(content, descriptions) {
  const path = [];
  const query = [];
  const headers = [];
  let bodyType = "";
  const describe = (name) => (descriptions && descriptions.get(name)) || "";
  if (String(content || "").trim() === "") return { path, query, headers, bodyType };
  for (const rawParam of splitTopLevel(content, ",")) {
    const param = rawParam.trim();
    if (param === "") continue;
    const identifiers = param.match(/[A-Za-z_$][\w$]*/g) || [];
    const fallback = identifiers.length >= 2 ? identifiers[identifiers.length - 1] : (identifiers[0] || "");
    const typeMatch = /(?:^|\s)([A-Za-z_$][\w$.]*(?:\s*<[^>]*>)?(?:\s*\[\s*\])?)\s+[A-Za-z_$][\w$]*\s*$/.exec(param);
    const type = typeMatch ? typeMatch[1].replace(/\s+/g, "") : "";
    if (/@RequestBody\b/.test(param)) {
      bodyType = type || bodyType;
      continue;
    }
    if (/@PathVariable\b/.test(param)) {
      const paren = param.indexOf("(");
      const args = paren >= 0 && /@PathVariable\s*\(/.test(param) ? (() => {
        const open = param.indexOf("(", param.indexOf("@PathVariable"));
        const close = findMatching(param, open, "(", ")");
        return close === -1 ? "" : param.slice(open + 1, close);
      })() : "";
      const name = (() => {
        const expr = attributeExpr(args, ["value", "name"]);
        const resolved = expr === null ? null : resolveStringExpr(expr, null);
        return resolved && resolved[0] ? resolved[0] : "";
      })();
      const resolvedName = name || fallback;
      path.push({ name: resolvedName, type, required: true, description: describe(resolvedName) });
      continue;
    }
    if (/@RequestParam\b/.test(param)) {
      let args = "";
      const marker = param.indexOf("@RequestParam");
      let cursor = marker + "@RequestParam".length;
      while (cursor < param.length && /\s/.test(param[cursor])) cursor += 1;
      if (param[cursor] === "(") {
        const close = findMatching(param, cursor, "(", ")");
        if (close !== -1) args = param.slice(cursor + 1, close);
      }
      const expr = attributeExpr(args, ["value", "name"]);
      const resolved = expr === null ? null : resolveStringExpr(expr, null);
      const name = (resolved && resolved[0]) || fallback;
      const required = !/\brequired\s*=\s*false\b/.test(args);
      const defaultValueExpr = /\bdefaultValue\s*=/.test(args) ? attributeExpr(args, ["defaultValue"]) : null;
      const defaultValueResolved = defaultValueExpr === null ? null : resolveStringExpr(defaultValueExpr, null);
      const defaultValue = defaultValueResolved && defaultValueResolved[0] !== undefined ? defaultValueResolved[0] : "";
      query.push({
        name,
        type,
        required,
        description: describe(name),
        ...(defaultValue !== "" ? { defaultValue } : {}),
      });
      continue;
    }
    if (/@RequestHeader\b/.test(param)) {
      let args = "";
      const marker = param.indexOf("@RequestHeader");
      let cursor = marker + "@RequestHeader".length;
      while (cursor < param.length && /\s/.test(param[cursor])) cursor += 1;
      if (param[cursor] === "(") {
        const close = findMatching(param, cursor, "(", ")");
        if (close !== -1) args = param.slice(cursor + 1, close);
      }
      const expr = attributeExpr(args, ["value", "name"]);
      const resolved = expr === null ? null : resolveStringExpr(expr, null);
      const headerName = (resolved && resolved[0]) || fallback;
      headers.push({
        name: headerName,
        type,
        required: !/\brequired\s*=\s*false\b/.test(args),
        description: describe(headerName),
      });
    }
  }
  return { path, query, headers, bodyType };
}

function parseRequestMethods(args) {
  const expr = attributeExpr(args, ["method"]);
  if (expr === null) return [];
  const out = [];
  const re = /RequestMethod\.([A-Z]+)/g;
  let match;
  while ((match = re.exec(expr)) !== null) {
    if (!out.includes(match[1])) out.push(match[1]);
  }
  return out;
}

function parseController(text, rawText, classKeywordIndex, bodyOpen, bodyClose, file) {
  const body = text.slice(bodyOpen + 1, bodyClose);
  const constants = new Map();
  const constRe = /\b(?:public|private|protected)?\s*(?:static\s+final|final\s+static)\s+String\s+([A-Za-z_$][\w$]*)\s*=\s*([^;]+);/g;
  let constMatch;
  while ((constMatch = constRe.exec(body)) !== null) {
    const value = resolveStringExpr(constMatch[2], constants);
    if (value !== null && value.length === 1) constants.set(constMatch[1], value[0]);
  }
  const controller = (() => {
    const declStart = Math.max(
      text.lastIndexOf(";", classKeywordIndex),
      text.lastIndexOf("}", classKeywordIndex),
      text.lastIndexOf("{", classKeywordIndex),
    ) + 1;
    const decl = text.slice(declStart, bodyOpen);
    const nameMatch = /\b(?:class|interface)\s+([A-Za-z_$][\w$]*)/.exec(decl);
    return nameMatch ? nameMatch[1] : "Controller";
  })();
  const classAnnotations = [];
  const annRe = /@([A-Za-z_$][\w$.]*)/g;
  annRe.lastIndex = 0;
  const declStart = Math.max(
    text.lastIndexOf(";", classKeywordIndex),
    text.lastIndexOf("}", classKeywordIndex),
    text.lastIndexOf("{", classKeywordIndex),
  ) + 1;
  const decl = text.slice(declStart, bodyOpen);
  let annMatch;
  while ((annMatch = annRe.exec(decl)) !== null) {
    const name = annMatch[1].split(".").pop();
    const after = annMatch.index + annMatch[0].length;
    const parsed = parseAnnotationArgsAt(decl, after);
    classAnnotations.push({ name, args: parsed.args, index: declStart + annMatch.index });
  }
  const classMapping = classAnnotations.find((item) => item.name === "RequestMapping");
  let classPaths = [""];
  if (classMapping) {
    const expr = attributeExpr(classMapping.args, ["value", "path"]);
    const resolved = expr === null ? null : resolveStringExpr(expr, constants);
    if (resolved && resolved.length > 0) classPaths = resolved;
  }
  const endpoints = [];
  const seen = new Set();
  const mappingRe = /@(GetMapping|PostMapping|PutMapping|DeleteMapping|PatchMapping|RequestMapping)\b/g;
  let match;
  while ((match = mappingRe.exec(body)) !== null) {
    const annotation = match[1];
    const localIndex = match.index;
    const absoluteIndex = bodyOpen + 1 + localIndex;
    const parsed = parseAnnotationArgsAt(body, localIndex + match[0].length);
    let cursor = parsed.end;
    // Skip any other annotations between the mapping and the method signature.
    while (true) {
      while (cursor < body.length && /\s/.test(body[cursor])) cursor += 1;
      if (body[cursor] !== "@") break;
      const other = /^@([A-Za-z_$][\w$.]*)/.exec(body.slice(cursor));
      if (!other) break;
      const next = parseAnnotationArgsAt(body, cursor + other[0].length);
      cursor = next.end;
    }
    const parenIndex = body.indexOf("(", cursor);
    if (parenIndex === -1) continue;
    const signaturePrefix = body.slice(cursor, parenIndex);
    if (signaturePrefix.length > 800) continue;
    const closeParen = findMatching(body, parenIndex, "(", ")");
    if (closeParen === -1) continue;
    if (/[;{}=]/.test(signaturePrefix.replace(/<[^>]*>/g, ""))) continue;
    const nameMatch = /([A-Za-z_$][\w$]*)\s*$/.exec(signaturePrefix);
    if (!nameMatch) continue;
    const methodName = nameMatch[1];
    if (["if", "for", "while", "switch", "catch", "return", "new"].includes(methodName)) continue;
    const docInfo = parseMethodJavadoc(rawText, absoluteIndex);
    const params = parseParams(body.slice(parenIndex + 1, closeParen), docInfo.params);
    const returnType = signaturePrefix.slice(0, nameMatch.index)
      .replace(/\b(?:public|protected|private|static|final|abstract|synchronized|native|default|strictfp)\b/g, " ")
      .replace(/\s+/g, "")
      .trim();
    const pathExpr = attributeExpr(parsed.args, ["value", "path"]);
    let methodPaths = [""];
    if (pathExpr !== null) {
      const resolved = resolveStringExpr(pathExpr, constants);
      if (resolved && resolved.length > 0) methodPaths = resolved;
      else methodPaths = [""];
    }
    let methods;
    if (MAPPING_ANNOTATIONS[annotation]) methods = [MAPPING_ANNOTATIONS[annotation]];
    else {
      const declared = parseRequestMethods(parsed.args);
      methods = declared.length > 0 ? declared : ["GET"];
    }
    const summaryMatch = (() => {
      const before = body.slice(Math.max(0, cursor - 600), cursor);
      const op = /@Operation\s*\(([^)]*)\)/.exec(before) || /@ApiOperation\s*\(([^)]*)\)/.exec(before);
      if (!op) return "";
      const summaryExpr = attributeExpr(op[1], ["summary", "value"]);
      const resolved = summaryExpr === null ? null : resolveStringExpr(summaryExpr, null);
      return resolved && resolved[0] ? resolved[0] : "";
    })();
    const javadoc = docInfo.summary;
    const name = summaryMatch || javadoc || (controller + "#" + methodName);
    for (const classPath of classPaths) {
      for (const methodPath of methodPaths) {
        const fullPath = joinPath(classPath, methodPath);
        for (const method of methods) {
          if (!["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"].includes(method)) continue;
          const key = method + " " + fullPath;
          if (seen.has(key)) continue;
          seen.add(key);
          if (endpoints.length >= MAX_ENDPOINTS) break;
          endpoints.push({
            method,
            path: fullPath,
            name: name.slice(0, 200),
            description: javadoc && javadoc !== name ? javadoc : "",
            controller,
            handler: methodName,
            folderHint: controller,
            source: { file, line: lineAt(text, absoluteIndex), controller },
            responseType: returnType,
            params,
          });
        }
      }
    }
  }
  return endpoints;
}

function scanJava(text, file) {
  const rawText = text;
  const stripped = stripComments(text);
  const endpoints = [];
  const controllerRe = /@(?:RestController|Controller)\b/g;
  let match;
  const handled = new Set();
  while ((match = controllerRe.exec(stripped)) !== null) {
    let cursor = match.index + match[0].length;
    while (true) {
      while (cursor < stripped.length && /\s/.test(stripped[cursor])) cursor += 1;
      if (stripped[cursor] === "@") {
        const other = /^@([A-Za-z_$][\w$.]*)/.exec(stripped.slice(cursor));
        if (!other) break;
        cursor = parseAnnotationArgsAt(stripped, cursor + other[0].length).end;
        continue;
      }
      break;
    }
    const classMatch = /\b(?:public\s+)?(?:final\s+|abstract\s+)?(?:class|interface)\s+([A-Za-z_$][\w$]*)/.exec(stripped.slice(cursor, cursor + 400));
    if (!classMatch) continue;
    const classKeywordIndex = cursor + classMatch.index;
    const open = stripped.indexOf("{", cursor + classMatch.index + classMatch[0].length);
    if (open === -1) continue;
    const close = findMatching(stripped, open, "{", "}");
    if (close === -1) continue;
    const bodyOpen = open;
    if (handled.has(bodyOpen)) continue;
    handled.add(bodyOpen);
    const controllerComment = parseClassJavadoc(rawText, classKeywordIndex);
    const found = parseController(stripped, rawText, classKeywordIndex, bodyOpen, close, file);
    if (controllerComment !== "") {
      for (const item of found) item.controllerComment = controllerComment;
    }
    endpoints.push(...found);
    controllerRe.lastIndex = close;
  }
  return endpoints;
}

// ── Spring config ────────────────────────────────────────────────────────

function stripYamlComment(line) {
  let out = "";
  let quote = "";
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      out += ch;
      if (ch === quote && line[i - 1] !== "\\") quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; out += ch; continue; }
    if (ch === "#" && (i === 0 || /\s/.test(line[i - 1]))) break;
    out += ch;
  }
  return out.replace(/\s+$/, "");
}

function unquote(value) {
  let v = String(value == null ? "" : value).trim();
  if (v.length >= 2 && ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")))) {
    v = v.slice(1, -1);
  }
  return v;
}

function parseYamlFlat(text) {
  const out = new Map();
  let stack = [];
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    if (/^\s*---/.test(rawLine)) { stack = []; continue; }
    const line = stripYamlComment(rawLine);
    if (line.trim() === "") continue;
    const indent = line.length - line.trimStart().length;
    const trimmed = line.trim();
    if (trimmed.startsWith("-")) continue;
    const m = /^([^:]+?)\s*:\s*(.*)$/.exec(trimmed);
    if (!m) continue;
    let key = m[1].trim();
    if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) key = key.slice(1, -1);
    const value = m[2].trim();
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop();
    const path = (stack.length ? stack.map((item) => item.key).join(".") + "." : "") + key;
    if (value === "") stack.push({ indent, key });
    else out.set(path, unquote(value));
  }
  return out;
}

function parseProperties(text) {
  const map = new Map();
  let pendingKey = "";
  let pendingValue = "";
  const flush = () => {
    if (pendingKey) map.set(pendingKey, pendingValue.trim());
    pendingKey = "";
    pendingValue = "";
  };
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#") || line.startsWith("!")) { flush(); continue; }
    if (pendingKey && /\\$/.test(pendingValue)) {
      pendingValue = pendingValue.slice(0, -1) + line;
      continue;
    }
    flush();
    const sep = line.search(/[=:]/);
    if (sep <= 0) continue;
    pendingKey = line.slice(0, sep).trim();
    pendingValue = line.slice(sep + 1).trim();
  }
  flush();
  return map;
}

function baseUrlFromConfig(configTexts) {
  let port = 0;
  let contextPath = "";
  const sources = [];
  for (const item of configTexts) {
    const map = item.name.endsWith(".properties") ? parseProperties(item.text) : parseYamlFlat(item.text);
    const portRaw = map.get("server.port");
    if (!port && /^\d{2,5}$/.test(String(portRaw || "").trim())) {
      const value = Number(portRaw);
      if (value > 0 && value <= 65535) {
        port = value;
        sources.push(item.rel + " · server.port");
      }
    }
    const ctx = map.get("server.servlet.context-path");
    if (!contextPath && typeof ctx === "string" && ctx.trim().startsWith("/")) {
      contextPath = ctx.trim().replace(/\/+$/, "") || "/";
      sources.push(item.rel + " · server.servlet.context-path");
    }
  }
  const resolvedPort = port || 8080;
  const prefix = contextPath === "/" ? "" : contextPath;
  return {
    port: resolvedPort,
    contextPath: prefix,
    baseUrl: "http://127.0.0.1:" + resolvedPort + prefix,
    sources,
  };
}

// ── DTO sample generation (request/response docs initialization) ─────────

const NUMERIC_TYPES = /^(?:byte|short|int|long|float|double|Byte|Short|Integer|Long|Float|Double|BigDecimal|BigInteger|Number)$/;
const STRING_TYPES = /^(?:String|CharSequence|Character|char)$/;
const BOOLEAN_TYPES = /^(?:boolean|Boolean)$/;
const DATE_TYPES = /^(?:Date|LocalDate|LocalDateTime|Timestamp|Instant|OffsetDateTime|ZonedDateTime)$/;
const COLLECTION_TYPES = /^(?:List|ArrayList|LinkedList|Set|HashSet|LinkedHashSet|Collection|Iterable|Queue|Deque|Vector)$/;
const MAP_TYPES = /^(?:Map|HashMap|LinkedHashMap|TreeMap|ConcurrentHashMap|JSONObject)$/;
const WRAPPER_TYPES = /^(?:ResponseEntity|Response|Result|R|AjaxResult|CommonResult|ApiResult|Page|PageInfo|IPage|Optional)$/;

function baseTypeName(rawType) {
  let t = String(rawType || "").trim().replace(/^final\s+/, "").replace(/\[\s*\]\s*$/, "");
  const generic = /^([A-Za-z_$][\w$.]*)\s*</.exec(t);
  if (generic) t = generic[1];
  return t.split(".").pop();
}

function sampleForType(rawType, depth, seen, resolveFields) {
  const t = String(rawType || "").trim().replace(/^final\s+/, "");
  if (t === "") return null;
  if (/\[\s*\]\s*$/.test(t)) return [sampleForType(t.replace(/\[\s*\]\s*$/, ""), depth, seen, resolveFields)];
  const generic = /^([A-Za-z_$][\w$.]*)\s*<([\s\S]+)>$/.exec(t);
  const baseRaw = generic ? generic[1] : t;
  const base = baseRaw.split(".").pop();
  if (generic) {
    const args = splitTopLevel(generic[2], ",").map((item) => item.trim()).filter(Boolean);
    if (COLLECTION_TYPES.test(base)) return [sampleForType(args[0] || "Object", depth, seen, resolveFields)];
    if (base === "Optional") return sampleForType(args[0] || "Object", depth, seen, resolveFields);
    if (MAP_TYPES.test(base)) {
      const key = sampleForType(args[0] || "String", depth + 1, seen, resolveFields);
      const value = sampleForType(args[1] || "Object", depth + 1, seen, resolveFields);
      const mapKey = typeof key === "object" && key !== null ? "key" : (key === "" || key === null || key === undefined ? "key" : String(key));
      return { [mapKey]: value === null || value === undefined ? {} : value };
    }
    if (WRAPPER_TYPES.test(base)) return sampleForType(args[0] || "Object", depth, seen, resolveFields);
  }
  if (NUMERIC_TYPES.test(base)) return 0;
  if (BOOLEAN_TYPES.test(base)) return false;
  if (STRING_TYPES.test(base)) return "";
  if (DATE_TYPES.test(base)) return "2026-01-01 00:00:00";
  if (COLLECTION_TYPES.test(base)) return [];
  if (MAP_TYPES.test(base) || base === "Object") return {};
  if (base === "void" || base === "Void") return null;
  if (depth < 2 && !seen.has(base)) {
    const fields = resolveFields(base);
    if (fields && fields.length > 0) {
      seen.add(base);
      const out = {};
      for (const field of fields) {
        if (field.name === "serialVersionUID" || field.name === "serialVersionUID$") continue;
        if (out[field.name] !== undefined) continue;
        if (Object.keys(out).length >= 80) break;
        out[field.name] = sampleForType(field.type, depth + 1, seen, resolveFields);
      }
      seen.delete(base);
      if (Object.keys(out).length > 0) return out;
    }
  }
  if (/^[A-Z][A-Za-z0-9_$]*$/.test(base)) return {};
  return "";
}

// ── Workspace walk ───────────────────────────────────────────────────────

async function collectFiles(cwd) {
  const javaFiles = [];
  const configFiles = [];
  const pomFiles = [];
  const queue = [{ dir: cwd, rel: "", depth: 0 }];
  let visited = 0;
  while (queue.length > 0 && visited < MAX_WALK_ENTRIES) {
    const { dir, rel, depth } = queue.shift();
    let entries;
    try { entries = await readdir(dir, { withFileTypes: true }); } catch { continue; }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (++visited > MAX_WALK_ENTRIES) break;
      if (entry.isSymbolicLink()) continue;
      const childRel = rel ? rel + "/" + entry.name : entry.name;
      if (entry.isDirectory()) {
        if (depth >= MAX_WALK_DEPTH) continue;
        if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
        queue.push({ dir: join(dir, entry.name), rel: childRel, depth: depth + 1 });
        continue;
      }
      if (!entry.isFile()) continue;
      const name = entry.name;
      if (name === "pom.xml") pomFiles.push(childRel);
      if (/\.(?:java|kt)$/i.test(name)) javaFiles.push(childRel);
      else if (/^(?:application|bootstrap)(?:[-.][A-Za-z0-9_.-]+)?\.(?:ya?ml|properties)$/i.test(name)) {
        configFiles.push({ rel: childRel, name });
      }
    }
  }
  return { javaFiles, configFiles, pomFiles };
}

// ── Maven modules ────────────────────────────────────────────────────────

function artifactIdOfPom(text) {
  const stripped = String(text || "")
    .replace(/<parent>[\s\S]*?<\/parent>/gi, "")
    .replace(/<dependencies>[\s\S]*?<\/dependencies>/gi, "")
    .replace(/<dependencyManagement>[\s\S]*?<\/dependencyManagement>/gi, "")
    .replace(/<build>[\s\S]*?<\/build>/gi, "");
  const artifact = /<artifactId>\s*([^<]+?)\s*<\/artifactId>/i.exec(stripped);
  if (artifact && artifact[1].trim()) return artifact[1].trim();
  const name = /<name>\s*([^<]+?)\s*<\/name>/i.exec(stripped);
  if (name && name[1].trim()) return name[1].trim();
  return "";
}

async function buildMavenModules(cwd, pomFiles) {
  const modules = [];
  for (const rel of pomFiles || []) {
    const dir = rel === "pom.xml" ? "" : rel.slice(0, rel.length - "/pom.xml".length);
    const fallback = dir === "" ? "root" : dir.split("/").pop();
    const text = await readText(cwd, rel);
    const name = text === null ? "" : artifactIdOfPom(text);
    modules.push({ dir, pom: rel, name: name || fallback });
  }
  modules.sort((a, b) => b.dir.length - a.dir.length || a.dir.localeCompare(b.dir));
  return modules;
}

function moduleForFile(rel, modules) {
  for (const module of modules) {
    if (module.dir === "") return module;
    if (rel.startsWith(module.dir + "/")) return module;
  }
  return null;
}

export async function detectWorkspaceEndpoints(cwd) {
  if (typeof cwd !== "string" || cwd === "") {
    return {
      endpoints: [],
      baseUrlHint: { port: 8080, contextPath: "", baseUrl: "http://127.0.0.1:8080", sources: [] },
      stats: { scannedFiles: 0, controllers: 0, modules: 0, total: 0, truncated: false },
    };
  }
  const files = await collectFiles(cwd);
  const modules = await buildMavenModules(cwd, files.pomFiles);
  const endpoints = [];
  const seen = new Set();
  const controllers = new Set();
  const moduleNames = new Set();
  const classIndex = new Map();
  let scannedFiles = 0;
  let total = 0;
  let truncated = false;
  const READ_CONCURRENCY = 16;
  let nextIdx = 0;
  const worker = async () => {
    while (nextIdx < files.javaFiles.length) {
      const rel = files.javaFiles[nextIdx++];
      const text = await readText(cwd, rel);
      if (text === null) continue;
      scannedFiles += 1;
      for (const cm of text.matchAll(/\b(?:class|record|enum|interface)\s+([A-Za-z_$][\w$]*)/g)) {
        if (!classIndex.has(cm[1])) classIndex.set(cm[1], rel);
      }
      if (!/Mapping\b/.test(text)) continue;
      const found = scanJava(text, rel);
      if (found.length === 0) continue;
      const module = moduleForFile(rel, modules);
      for (const item of found) {
        controllers.add(item.controller);
        const moduleName = module ? module.name : item.controller;
        item.module = moduleName;
        item.modulePath = module ? module.dir : "";
        item.folderHint = moduleName;
        moduleNames.add(moduleName);
        const key = moduleName + "\0" + item.method + " " + item.path;
        if (seen.has(key)) continue;
        seen.add(key);
        total += 1;
        if (endpoints.length < MAX_ENDPOINTS) endpoints.push(item);
        else truncated = true;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(READ_CONCURRENCY, files.javaFiles.length) }, () => worker()));
  endpoints.sort((a, b) => String(a.module || "").localeCompare(String(b.module || "")) || a.path.localeCompare(b.path) || a.method.localeCompare(b.method));

  // Lazily load only DTO source files actually referenced by detected endpoints.
  const dtoTextCache = new Map();
  const fieldCache = new Map();
  const loadDtoText = async (className) => {
    const rel = classIndex.get(className);
    if (!rel) return null;
    if (dtoTextCache.has(rel)) return dtoTextCache.get(rel);
    const text = await readText(cwd, rel);
    dtoTextCache.set(rel, text);
    return text;
  };
  const extractFieldsFromSource = (className, source) => {
    if (!source) return null;
    const stripped = stripComments(source);
    const decl = new RegExp("\\b(?:class|record|enum)\\s+" + escapeRegExp(className) + "(?![\\w$])").exec(stripped);
    if (!decl) return null;
    const open = stripped.indexOf("{", decl.index);
    if (open === -1) return null;
    const close = findMatching(stripped, open, "{", "}");
    if (close === -1) return null;
    const body = stripped.slice(open + 1, close);
    const fields = [];
    const fieldRe = /\b(?:private|protected|public)\s+(?!static\b)(?:final\s+)?([A-Za-z_$][\w$.]*(?:\s*<[^;{}]+>)?(?:\s*\[\s*\])?)\s+([A-Za-z_$][\w$]*)\s*(?:=[^;{}]*)?;/g;
    let fm;
    while ((fm = fieldRe.exec(body)) !== null && fields.length < 120) {
      fields.push({ type: fm[1].trim(), name: fm[2] });
    }
    return fields.length > 0 ? fields : null;
  };
  const warmDtoGraph = async (rawType, depth = 0, visited = new Set()) => {
    if (depth > 4 || !rawType) return;
    const names = String(rawType).match(/[A-Za-z_$][\w$]*/g) || [];
    for (const base of names) {
      if (visited.has(base) || fieldCache.has(base)) continue;
      visited.add(base);
      if (!classIndex.has(base)) { fieldCache.set(base, null); continue; }
      const source = await loadDtoText(base);
      const fields = extractFieldsFromSource(base, source);
      fieldCache.set(base, fields);
      if (fields) {
        for (const f of fields) {
          await warmDtoGraph(f.type, depth + 1, visited);
        }
      }
    }
  };
  for (const item of endpoints) {
    if (item.params && item.params.bodyType) await warmDtoGraph(item.params.bodyType);
    if (item.responseType) await warmDtoGraph(item.responseType);
  }
  const resolveFields = (className) => fieldCache.get(className) || null;
  const exampleCache = new Map();
  const exampleFor = (rawType) => {
    if (exampleCache.has(rawType)) return exampleCache.get(rawType);
    const base = baseTypeName(rawType);
    if (base === "" || base === "void" || base === "Void") { exampleCache.set(rawType, ""); return ""; }
    const sample = sampleForType(rawType, 0, new Set(), resolveFields);
    const text = JSON.stringify(sample === undefined ? {} : sample, null, 2);
    exampleCache.set(rawType, text);
    return text;
  };
  for (const item of endpoints) {
    const params = item.params || {};
    if (params.bodyType) {
      const base = baseTypeName(params.bodyType);
      if (base !== "void" && base !== "Void") params.bodyExample = exampleFor(params.bodyType);
    }
    if (item.responseType) {
      const base = baseTypeName(item.responseType);
      if (base !== "void" && base !== "Void") item.responseExample = exampleFor(item.responseType);
    }
  }

  const configTexts = [];
  for (const file of files.configFiles) {
    const text = await readText(cwd, file.rel);
    if (text !== null) configTexts.push({ rel: file.rel, name: file.name, text });
  }
  return {
    endpoints,
    baseUrlHint: baseUrlFromConfig(configTexts),
    stats: { scannedFiles, controllers: controllers.size, modules: moduleNames.size, total, truncated },
  };
}

function paramShape(params) {
  const path = (params.path || []).map((item) => item.name).sort();
  const query = (params.query || []).map((item) => item.name).sort();
  const headers = (params.headers || []).map((item) => item.name).sort();
  const body = Boolean(params.bodyType);
  return JSON.stringify({ path, query, headers, body });
}

/**
 * Compare detected endpoints against the saved collection. Existing matches
 * report whether the scanned shape drifted from the stored interface.
 */
export function diffEndpoints(candidates, collection) {
  const saved = new Map();
  const savedNoModule = new Map();
  for (const item of (collection && collection.interfaces) || []) {
    const mp = item.method + " " + item.path;
    const mod = String(item.module || "");
    saved.set(mod + "\0" + mp, item);
    if (!mod && !savedNoModule.has(mp)) savedNoModule.set(mp, item);
  }
  return (candidates || []).map((candidate) => {
    const mp = candidate.method + " " + candidate.path;
    const mod = String(candidate.module || "");
    const existing = saved.get(mod + "\0" + mp) || savedNoModule.get(mp);
    if (!existing) return { ...candidate, status: "new", existingId: "" };
    const storedShape = {
      path: (existing.pathParams || []).map((row) => ({ name: row.key })),
      query: (existing.query || []).map((row) => ({ name: row.key })),
      headers: (existing.headers || []).map((row) => ({ name: row.key })),
      bodyType: existing.body && existing.body.mode !== "none" ? "present" : "",
    };
    const changed = paramShape(candidate.params || {}) !== paramShape(storedShape);
    return {
      ...candidate,
      status: changed ? "changed" : "existing",
      existingId: existing.id,
      existingHidden: existing.hidden === true,
    };
  });
}
