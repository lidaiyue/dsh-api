/** Resolve plain variables of one environment for request execution. */
export async function resolveEnvironment(_cwd, envRow) {
  const map = new Map();
  const variables = envRow && Array.isArray(envRow.variables) ? envRow.variables : [];
  for (const item of variables) {
    if (!item || typeof item.key !== "string") continue;
    map.set(item.key, typeof item.value === "string" ? item.value : "");
  }
  return { variables: map, missing: [] };
}

/** Environment shape returned to the browser. */
export async function publicEnvironment(_cwd, envRow) {
  const variables = [];
  for (const item of envRow.variables || []) {
    if (!item || typeof item.key !== "string") continue;
    variables.push({ key: item.key, value: typeof item.value === "string" ? item.value : "" });
  }
  return {
    id: envRow.id,
    name: envRow.name,
    baseUrl: envRow.baseUrl || "",
    headers: (envRow.headers || []).map((row) => ({
      key: row.key,
      value: row.value,
      ...(row.enabled === false ? { enabled: false } : {}),
    })),
    variables,
  };
}

export async function publicEnvironments(cwd, environments) {
  const out = [];
  for (const row of environments) out.push(await publicEnvironment(cwd, row));
  return out;
}

const PLACEHOLDER_RE = /\{\{\s*([A-Za-z_][A-Za-z0-9_.-]*)\s*\}\}/g;

/**
 * Replace `{{name}}` placeholders. Unknown names stay in place and are
 * reported in `missing`; values containing CR/LF are reported in `invalid`
 * unless `options.allowMultiline` is true (used for request bodies).
 */
export function substitute(template, variables, options = {}) {
  const allowMultiline = options && options.allowMultiline === true;
  const text = String(template == null ? "" : template);
  const missing = new Set();
  const invalid = new Set();
  const valueOf = (name) => {
    if (variables instanceof Map) return variables.has(name) ? variables.get(name) : undefined;
    if (variables && Object.prototype.hasOwnProperty.call(variables, name)) return variables[name];
    return undefined;
  };
  const out = text.replace(PLACEHOLDER_RE, (match, name) => {
    const value = valueOf(name);
    if (value === undefined) {
      missing.add(name);
      return match;
    }
    const stringValue = String(value);
    if (!allowMultiline && /[\r\n]/.test(stringValue)) {
      invalid.add(name);
      return match;
    }
    return stringValue;
  });
  return { text: out, missing: [...missing], invalid: [...invalid] };
}
