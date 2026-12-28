import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const CLIENT_PATH = join(here, "..", "lib", "client.js");

test("client bundle loads and registers the right-column API tab", async () => {
  const source = await readFile(CLIENT_PATH, "utf8");
  let definition = null;
  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props, children }),
    useState: (initial) => [typeof initial === "function" ? initial() : initial, () => {}],
    useEffect: () => {},
    useRef: (initial) => ({ current: typeof initial === "function" ? initial() : initial }),
    useCallback: (fn) => fn,
    Fragment: "Fragment",
  };
  const style = { dataset: {}, textContent: "", isConnected: true, remove() { this.isConnected = false; } };
  const listeners = [];
  const sandbox = {
    window: {
      __ModuleLoader__: { load(def) { definition = def; } },
      navigator: { language: "zh-CN", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
      localStorage: { getItem: () => null, setItem: () => {} },
      addEventListener(type, fn, capture) { listeners.push({ type, fn, capture }); },
      removeEventListener(type, fn) { 
        const index = listeners.findIndex((item) => item.type === type && item.fn === fn);
        if (index >= 0) listeners.splice(index, 1);
      },
      setInterval, clearInterval, setTimeout, clearTimeout,
    },
    document: {
      createElement: () => style,
      head: { appendChild: () => {} },
      querySelector: () => null,
    },
    console,
    Date, Math, JSON, Object, Array, String, Number, Boolean, Set, Map, RegExp, Error,
    encodeURIComponent, decodeURIComponent,
  };
  sandbox.window.localStorage = sandbox.window.localStorage;
  vm.runInNewContext(source, sandbox, { filename: "client.js" });
  assert.ok(definition, "loader registration found");
  assert.equal(definition.id, "@lidaiyue/dsh-api");
  const mod = definition.factory((name) => {
    if (name === "react") return fakeReact;
    throw new Error("unexpected require: " + name);
  });
  assert.equal(mod.name, "dsh-api-client");
  assert.equal(Array.from(mod.inject).join(","), "slots");

  let registeredTab = null;
  const registeredSlots = [];
  const disposers = [];
  let currentSlotName = "";
  const sidebar = {
    expanded: false,
    activeTab: null,
    isExpanded() { return this.expanded; },
    toggleExpanded() { this.expanded = !this.expanded; },
    openTab(kind) { this.expanded = true; this.activeTab = { kind, id: kind }; },
    active() { return this.activeTab; },
    close(id) { if (this.activeTab && this.activeTab.id === id) this.activeTab = null; },
    mounted: { getSnapshot: () => "session-1" },
    tabsIn() { return this.activeTab ? [this.activeTab] : []; },
  };
  const ctx = {
    get(name) {
      if (name === "sidebarRightTabs") return { register(spec) { registeredTab = spec; return () => {}; } };
      if (name === "sidebarRight") return sidebar;
      if (name === "slots") {
        return {
          inject(slotName, cb) {
            currentSlotName = slotName;
            cb();
            return () => {};
          },
          register(spec, component) {
            registeredSlots.push({ slotName: currentSlotName, key: spec.key, component });
            return { key: spec.key };
          },
        };
      }
      if (name === "locale") return { getSnapshot: () => ({ id: "zh" }), subscribe: () => () => {} };
      return undefined;
    },
    effect(fn) {
      const dispose = fn();
      if (typeof dispose === "function") disposers.push(dispose);
      return dispose;
    },
  };

  mod.apply(ctx);
  assert.ok(registeredTab, "tab registered");
  assert.equal(registeredTab.kind, "api");
  assert.equal(registeredTab.id, "@lidaiyue/dsh-api");
  assert.equal(registeredTab.title(), "接口");
  assert.deepEqual(registeredSlots.map((item) => item.slotName), ["sidebar.right.pane.tab", "sidebar.right.pane.tab.title"]);
  assert.equal(typeof registeredSlots[0].component, "function");
  assert.equal(typeof registeredSlots[1].component, "function");
  assert.equal(style.dataset.plugin, "dsh-api");
  assert.match(style.textContent, /\.dap-root\{/);

  const titleNode = registeredSlots[1].component();
  assert.equal(titleNode.type, fakeReact.Fragment);
  assert.equal(titleNode.children.length, 2);
  assert.equal(typeof titleNode.children[0].type, "function");
  const iconNode = titleNode.children[0].type();
  assert.equal(iconNode.type, "svg");
  assert.equal(iconNode.props.width, 16);
  assert.equal(iconNode.props.height, 16);
  assert.equal(iconNode.props["aria-hidden"], true);
  assert.equal(titleNode.children[1], "接口");

  // ⌘3 opens the API tab; pressing again collapses the sidebar; ⌃3 is accepted as the browser fallback.
  const keydown = listeners.find((item) => item.type === "keydown");
  const keyup = listeners.find((item) => item.type === "keyup");
  assert.ok(keydown && keyup, "toggle listeners registered");
  const keyEvent = (patch) => ({
    code: "Digit3", key: "3", metaKey: false, ctrlKey: false, altKey: false, shiftKey: false,
    isComposing: false, repeat: false, keyCode: 51,
    preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {},
    ...patch,
  });
  keydown.fn(keyEvent({ metaKey: true }));
  assert.equal(sidebar.expanded, true);
  assert.equal(sidebar.activeTab.kind, "api");
  keyup.fn(keyEvent({ metaKey: true }));
  keydown.fn(keyEvent({ metaKey: true }));
  assert.equal(sidebar.expanded, false, "second press collapses the sidebar");
  keyup.fn(keyEvent({ metaKey: true }));
  keydown.fn(keyEvent({ ctrlKey: true }));
  assert.equal(sidebar.expanded, true, "Ctrl+3 fallback opens the panel");
  keyup.fn(keyEvent({ ctrlKey: true }));
  assert.equal(typeof sandbox.window.__dshApiPanel.open, "function");
  assert.equal(Array.isArray(sandbox.window.__dshApiPanel) === false, true);
  sandbox.window.__dshApiPanel.close();
  assert.equal(sidebar.activeTab, null);

  for (const dispose of disposers) { try { dispose(); } catch {} }
  assert.equal(listeners.some((item) => item.type === "keydown" || item.type === "keyup"), false, "listeners removed on dispose");

  // Confirm removed AI init prompt and .env ref UI strings are gone.
  assert.equal(source.includes("aiInitPrompt"), false);
  assert.equal(source.includes("aiPromptBtn"), false);
  assert.equal(source.includes(".env 引用"), false);
  assert.equal(source.includes(".env ref"), false);
  assert.equal(source.includes("envModeEnv"), false);
  assert.equal(source.includes("envVarEnv"), false);
  assert.equal(source.includes("envAvailable"), false);
  assert.equal(source.includes("envUnavailable"), false);

  // Confirm sidebar collapse-all toggle and tab context menu are wired.
  assert.match(source, /\.dap-side-search-row\{/);
  assert.match(source, /\.dap-ctxmenu\{/);
  assert.equal(source.includes("closeOtherTabs"), true);
  assert.equal(source.includes("closeAllTabs"), true);
  assert.equal(source.includes("toggleCollapseAll"), true);
  assert.equal(source.includes("onContextMenu"), true);
  assert.equal(source.includes("isFolderClosed"), true);
  assert.match(source, /\.dap-opentabs-bar\{/);
  assert.match(source, /\.dap-opentabs-more\{/);
  assert.equal(source.includes("onWheel"), true);
  assert.equal(source.includes("tabListDropdown"), true);
});

test("client helpers preserve metadata, handle case overrides and sync path params", async () => {
  const source = await readFile(CLIENT_PATH, "utf8");
  const extract = (pattern) => {
    const m = pattern.exec(source);
    assert.ok(m, "helper found: " + pattern);
    return m[0];
  };
  const snippet = [
    extract(/const cloneRows = [\s\S]*?\n    \}\);/),
    extract(/const extractPathParamNames = [\s\S]*?\n    \};/),
    extract(/const syncPathParams = [\s\S]*?\n    \};/),
    extract(/function mergeKvRows\([\s\S]*?\n    \}/),
    extract(/function buildRequestPayload\([\s\S]*?\n    \}/),
    extract(/const moduleOfItem = [^\n]+/),
    extract(/const controllerKeyOf = [\s\S]*?\n    \};/),
    extract(/const TABS_KEY_PREFIX = [^\n]+/),
    extract(/const tabsStorageKey = [\s\S]*?\n    \};/),
    extract(/const previewTemplate = [\s\S]*?\n    \};/),
    "module.exports = { cloneRows, extractPathParamNames, syncPathParams, mergeKvRows, buildRequestPayload, controllerKeyOf, tabsStorageKey, previewTemplate };",
  ].join("\n");
  const mod = { exports: {} };
  vm.runInNewContext(snippet, { module: mod, Map, Set, Array, String, Object, RegExp, Math });
  const { cloneRows, extractPathParamNames, syncPathParams, buildRequestPayload, controllerKeyOf, tabsStorageKey, previewTemplate } = mod.exports;

  const plain = (v) => JSON.parse(JSON.stringify(v));

  // cloneRows keeps parameter metadata.
  const cloned = cloneRows([{ key: "page", value: "1", enabled: true, type: "Integer", required: false, description: "页码" }]);
  assert.deepEqual(plain(cloned), [{ key: "page", value: "1", enabled: true, type: "Integer", required: false, description: "页码" }]);

  // syncPathParams adds missing tokens from URL path without losing existing values/metadata.
  assert.deepEqual(plain(extractPathParamNames("/users/{id}/orders/{orderId}")), ["id", "orderId"]);
  const synced = syncPathParams("/users/{id}/orders/{orderId}", [{ key: "id", value: "42", enabled: true, type: "Long", required: true }]);
  assert.equal(synced.length, 2);
  assert.equal(synced[0].value, "42");
  assert.equal(synced[0].type, "Long");
  assert.equal(synced[1].key, "orderId");
  assert.equal(synced[1].required, true);

  // buildRequestPayload with overrides honors mode:"none" and deleted params.
  const draft = {
    method: "POST",
    path: "/users/{id}",
    headers: [{ key: "X-Draft", value: "1", enabled: true }],
    query: [{ key: "q", value: "draft", enabled: true }],
    pathParams: [{ key: "id", value: "1", enabled: true }],
    body: { mode: "json", content: '{"a":1}' },
  };
  const payload = buildRequestPayload(draft, "env_1", {
    headers: [],
    query: [],
    pathParams: [{ key: "id", value: "99", enabled: true }],
    body: { mode: "none", content: "" },
  }, { token: "abc" }, "/ws");
  assert.deepEqual(plain(payload.headers), []);
  assert.deepEqual(plain(payload.query), []);
  assert.equal(payload.pathParams[0].value, "99");
  assert.deepEqual(plain(payload.body), { mode: "none", content: "" });

  // controllerKeyOf separates same-named controllers across Maven modules.
  assert.notEqual(
    controllerKeyOf({ module: "svc-a", controller: "UserController" }),
    controllerKeyOf({ module: "svc-b", controller: "UserController" }),
  );

  // tabsStorageKey isolates workspaces deterministically.
  assert.equal(tabsStorageKey("/a"), tabsStorageKey("/a"));
  assert.notEqual(tabsStorageKey("/a"), tabsStorageKey("/b"));

  // previewTemplate substitutes env/runtime vars and marks missing ones.
  assert.equal(previewTemplate("/plain", { variables: [] }, {}), undefined);
  assert.equal(
    previewTemplate("Bearer {{token}}/{{missing}}", { variables: [{ key: "token", value: "envTok" }] }, { token: "rtTok" }),
    "Bearer rtTok/<missing: undefined>",
  );
});

test("errorText formats network causes, target URL and raw details; keyboard helper steps cleanly", async () => {
  const source = await readFile(CLIENT_PATH, "utf8");
  assert.match(source, /\.dap-folder-head\{[^}]*border-left:2px solid var\(--dap-accent/);
  assert.match(source, /\.dap-folder-head\{[^}]*font-weight:700/);
  assert.match(source, /\.dap-item:focus-visible\{/);
  assert.match(source, /\.dap-tree:focus-visible\{/);
  assert.match(source, /\.dap-endpoint:focus-visible\{/);

  const extract = (pattern) => {
    const m = pattern.exec(source);
    assert.ok(m, "helper found: " + pattern);
    return m[0];
  };
  const snippet = [
    extract(/const ERROR_KEYS = \{[\s\S]*?\n    \};/),
    extract(/const CAUSE_KEYS = \{[\s\S]*?\n      \};/),
    extract(/function errorText\([\s\S]*?\n      \}/),
    extract(/const isEditableTarget = [\s\S]*?\n      \};/),
    extract(/function pickStepId\([\s\S]*?\n      \}/),
    "module.exports = { errorText, isEditableTarget, pickStepId };",
  ].join("\n");
  const mod = { exports: {} };
  vm.runInNewContext(snippet, { module: mod, Array, String, Math, Boolean });
  const { errorText, isEditableTarget, pickStepId } = mod.exports;

  const dict = {
    errRequestFailed: "请求发送失败",
    errTimeout: "请求超时",
    errMissingVar: "缺少变量",
    errInvalidVar: "变量值包含换行符等非法字符",
    errCauseRefused: "目标服务拒绝连接（请确认服务已启动且端口正确）",
    errLabelTarget: "目标：",
    errLabelDetail: "详情：",
  };
  const t = (key) => dict[key] || key;

  const refused = errorText(t, {
    code: "request-failed",
    causeCode: "ECONNREFUSED",
    target: "GET http://127.0.0.1:20002/evaluationOrgExtract/attendOrgList",
    detail: "connect ECONNREFUSED 127.0.0.1:20002",
  });
  assert.match(refused, /请求发送失败：目标服务拒绝连接/);
  assert.match(refused, /目标：GET http:\/\/127\.0\.0\.1:20002\/evaluationOrgExtract\/attendOrgList/);
  assert.match(refused, /详情：connect ECONNREFUSED 127\.0\.0\.1:20002/);

  const timedOut = errorText(t, {
    code: "timeout",
    target: "POST http://127.0.0.1:8080/slow",
    detail: "Timed out after 500ms",
  });
  assert.match(timedOut, /^请求超时/);
  assert.match(timedOut, /500ms/);

  assert.equal(pickStepId(["a", "b", "c"], "a", 1), "b");
  assert.equal(pickStepId(["a", "b", "c"], "c", 1), "c");
  assert.equal(pickStepId(["a", "b", "c"], "a", -1), "a");
  assert.equal(pickStepId(["a", "b", "c"], "missing", 1), "a");
  assert.equal(pickStepId(["a", "b", "c"], "missing", -1), "c");
  assert.equal(pickStepId([], "a", 1), "");

  assert.equal(isEditableTarget({ tagName: "INPUT" }), true);
  assert.equal(isEditableTarget({ tagName: "TEXTAREA" }), true);
  assert.equal(isEditableTarget({ tagName: "BUTTON" }), false);
  assert.equal(isEditableTarget({ tagName: "DIV", isContentEditable: true }), true);
});

test("jsonPathGet blocks prototype properties and loadWorkspace guards error/revision state", async () => {
  const source = await readFile(CLIENT_PATH, "utf8");
  const m = /function jsonPathGet\([\s\S]*?\n    \}/.exec(source);
  assert.ok(m, "jsonPathGet found");
  const mod = { exports: {} };
  vm.runInNewContext(m[0] + "\nmodule.exports = { jsonPathGet };", { module: mod, Array, String, Number, Object });
  const { jsonPathGet } = mod.exports;

  assert.deepEqual(JSON.parse(JSON.stringify(jsonPathGet({ data: { id: 7 } }, "$.data.id"))), { ok: true, value: 7 });
  assert.equal(jsonPathGet({ a: 1 }, "$.toString").ok, false);
  assert.equal(jsonPathGet({ a: 1 }, "$.constructor").ok, false);
  assert.equal(jsonPathGet({ a: 1 }, "$.__proto__").ok, false);

  // Confirm loadWorkspace checks collRes.error || envRes.error and resets revisions on workspace switch.
  assert.match(source, /\(collRes && collRes\.error\) \|\| \(envRes && envRes\.error\)/);
  assert.match(source, /if \(loadErrorRef\.current \|\| typeof collectionRevRef\.current !== "string"\)/);
});

test("sanitizeHistoryEntry redacts nested request headers and truncates nested request body content", async () => {
  const source = await readFile(CLIENT_PATH, "utf8");
  const extract = (pattern) => {
    const m = pattern.exec(source);
    assert.ok(m, "helper found: " + pattern);
    return m[0];
  };
  const snippet = [
    extract(/const HISTORY_BODY_MAX_CHARS = [^\n]+/),
    extract(/const SENSITIVE_HISTORY_HEADERS = new Set\(\[[\s\S]*?\]\);/),
    extract(/function redactHistoryHeaders\([\s\S]*?\n      \}/),
    extract(/function sanitizeHistoryEntry\([\s\S]*?\n      \}/),
    "module.exports = { sanitizeHistoryEntry, HISTORY_BODY_MAX_CHARS };",
  ].join("\n");
  const mod = { exports: {} };
  vm.runInNewContext(snippet, { module: mod, Array, Set, String, Object });
  const { sanitizeHistoryEntry, HISTORY_BODY_MAX_CHARS } = mod.exports;

  const big = "x".repeat(HISTORY_BODY_MAX_CHARS + 50);
  const sanitized = sanitizeHistoryEntry({
    method: "POST",
    path: "/login",
    request: {
      headers: [
        { key: "Authorization", value: "Bearer s1" },
        { key: "X-Auth-Token", value: "s2" },
        { key: "X-Access-Token", value: "s3" },
        { key: "Cookie", value: "sid=s4" },
        { key: "Proxy-Authorization", value: "Basic s5" },
        { key: "X-Api-Key", value: "s6" },
        { key: "X-CSRF-Token", value: "s7" },
        { key: "X-XSRF-Token", value: "s8" },
        { key: "X-Safe", value: "keep" },
      ],
      body: { mode: "json", content: big },
    },
    response: { body: big },
  });
  const plain = JSON.parse(JSON.stringify(sanitized));
  assert.deepEqual(
    plain.request.headers.map((h) => [h.key, h.value]),
    [
      ["Authorization", "[redacted]"],
      ["X-Auth-Token", "[redacted]"],
      ["X-Access-Token", "[redacted]"],
      ["Cookie", "[redacted]"],
      ["Proxy-Authorization", "[redacted]"],
      ["X-Api-Key", "[redacted]"],
      ["X-CSRF-Token", "[redacted]"],
      ["X-XSRF-Token", "[redacted]"],
      ["X-Safe", "keep"],
    ],
  );
  assert.equal(plain.request.body.content.length, HISTORY_BODY_MAX_CHARS);
  assert.equal(plain.request.body.truncated, true);
  assert.equal(plain.response.body.length, HISTORY_BODY_MAX_CHARS);
  assert.equal(plain.response.truncated, true);

  // Confirm workspaceChanged closes dialogs/menus and EnvDialog resets localLoaded/localRevRef on cwd change.
  assert.match(source, /if \(workspaceChanged\) \{[\s\S]*?setDialog\(null\);[\s\S]*?setTabMenu\(null\);[\s\S]*?setTabListMenu\(null\);/);
  assert.match(source, /prevCwdRef\.current === cwd[\s\S]*?setLocalLoaded\(false\);[\s\S]*?localRevRef\.current = undefined;/);
  // Confirm runSingle clears running state on abort and tab bar attaches passive:false wheel listener.
  assert.match(source, /if \(result\.aborted\) \{[\s\S]*?running: false, aborted: true/);
  assert.match(source, /addEventListener\("wheel", onWheel, \{ passive: false \}\)/);

  // Confirm response pane, case response card, and modals keep fixed heights when switching tabs/scopes.
  assert.match(source, /\.dap-resp\{flex:0 0 46%;min-height:120px;/);
  assert.match(source, /\.dap-resp-head\{[^}]*flex-wrap:nowrap;/);
  assert.match(source, /\.dap-resp-toolbar\{[^}]*flex-wrap:nowrap;/);
  assert.match(source, /\.dap-case-resp\{flex:none;height:280px;/);
  assert.match(source, /\.dap-case-editor>\*\{flex:none\}/);
  assert.match(source, /\.dap-modal\{[^}]*height:min\(680px,86vh\);/);
  assert.match(source, /\.dap-modal-body>\.dap-detect-groups\{flex:1 1 auto;min-height:160px;max-height:none\}/);
});
