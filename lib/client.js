// dsh-api — API testing panel (browser bundle).
//
// Served verbatim into the DeepSeek Harness Web page through __ModuleLoader__;
// the runtime only whitelists react / react-dom, so the whole panel lives in
// this single factory closure without a build step. Sections below are ordered
// as: constants/i18n, styles, pure helpers, API client, components, plugin
// entry (sidebar tab registration + ⌘3 shortcut).
window.__ModuleLoader__.load({
  id: "@lidaiyue/dsh-api",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;

    let React = require("react");
    if (React === null || typeof React !== "object") throw new Error("dsh-api: client: react is unavailable");
    if (React.useState === undefined && React.default !== undefined && typeof React.default === "object") React = React.default;
    let createPortal;
    try {
      const rd = require("react-dom");
      if (rd !== null && typeof rd === "object" && typeof rd.createPortal === "function") createPortal = rd.createPortal;
    } catch {}
    const h = React.createElement;
    const portalTo = (node, target) => {
      if (!target || node == null || typeof createPortal !== "function") return null;
      return createPortal(node, target);
    };

    const PLUGIN_ID = "@lidaiyue/dsh-api";
    const TAB_KIND = "api";
    const API = "/plugins/dsh-api";
    const ENV_KEY = "dsh.api.env";
    const SHOW_HIDDEN_KEY = "dsh.api.showHidden";
    const COLLAPSED_KEY = "dsh.api.collapsed";
    const HISTORY_KEY = "dsh.api.history";
    const TABS_KEY_PREFIX = "dsh.api.tabs.";
    const METHODS = ["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"];
    const BODY_MODES = ["none", "json", "raw", "urlencoded", "form"];
    const HISTORY_MAX = 30;
    const RENDER_LIMIT = 300;

    const ERROR_KEYS = {
      "bad-config": "errBadConfig",
      "invalid-config": "errInvalidConfig",
      "bad-path": "errBadPath",
      "bad-id": "errBadConfig",
      "bad-url": "errBadUrl",
      "bad-method": "errBadMethod",
      "bad-header": "errBadHeader",
      "bad-body": "errBadBody",
      "name-required": "errNameRequired",
      "bad-name": "errBadName",
      "duplicate-id": "errDuplicateId",
      "conflict": "errConflict",
      "duplicate-variable": "errDuplicateVariable",
      "environment-not-found": "errEnvNotFound",
      "invalid-json": "errJson",
      "too-large": "errTooLarge",
      "too-many-items": "errTooMany",
      "empty-import": "errEmptyImport",
      "unsupported-format": "errUnsupportedFormat",
      "timeout": "errTimeout",
      "aborted": "requestCancelled",
      "request-failed": "errRequestFailed",
      "request-not-trusted": "errTrusted",
      "cwd-not-workspace": "errCwdWorkspace",
      "cwd-required": "errCwdRequired",
      "outside": "errOutside",
      "secret-path": "errOutside",
      "missing-variable": "errMissingVar",
      "invalid-variable": "errInvalidVar",
      "not-found": "errNotFound",
      "unsupported-media-type": "errMedia",
      "method not allowed": "errMethod",
    };

    const I18N = {
      zh: {
        panelTitle: "接口",
        env: "环境",
        envManage: "环境设置",
        detect: "检测接口",
        importBtn: "导入",
        importTitle: "导入接口",
        importDesc: "支持粘贴 OpenAPI 3 / Swagger 2 JSON、Postman Collection v2 JSON 或 cURL 命令，也支持选择本地文件（暂不支持 YAML）。",
        importPlaceholder: "在此粘贴 OpenAPI / Swagger / Postman JSON 或 curl 命令…",
        importPickFile: "选择文件",
        importParse: "解析",
        importParsing: "解析中…",
        importFormat: "已识别格式：{format} · 共 {n} 个接口",
        importTruncated: "（超出上限，仅显示前 5000 个）",
        errEmptyImport: "请先粘贴内容或选择文件",
        errUnsupportedFormat: "无法识别格式，请确认是 OpenAPI / Swagger / Postman JSON 或 cURL 命令",
        dupKeyWarn: "存在重复的启用键名",
        varPreview: "预览：{value}",
        download: "下载",
        respSearch: "搜索响应",
        respMatches: "{n} 处匹配",
        manageVisibility: "显示管理",
        refresh: "刷新",
        history: "历史",
        searching: "检索中…",
        search: "搜索接口名称或路径",
        all: "全部",
        showHidden: "显示已隐藏 ({n})",
        loading: "加载中…",
        noWorkspace: "请先打开一个工作区",
        retry: "重试",
        noCollectionTitle: "开始管理接口",
        noCollectionDesc: "扫描工作区里的 Java / Spring Controller，只导入你需要的接口。接口数据保存在 api/collection.json，随仓库共享。",
        detectNow: "检测项目接口",
        noTabsTitle: "选择左侧接口开始调试",
        noTabsDesc: "也可以点击「检测接口」从代码同步更多接口。",
        emptyFolders: "还没有接口，点击「检测接口」导入",
        hiddenTag: "已隐藏",
        tabDebug: "调试",
        tabCases: "测试用例",
        tabDocs: "文档",
        docsRequest: "请求参数",
        docsResponse: "返回响应",
        docsExample: "示例",
        docsRequired: "必填",
        docsOptional: "可选",
        docsDefault: "默认值",
        docsNoParams: "该接口没有声明请求参数",
        docsNoDesc: "暂无说明",
        tabParams: "参数",
        tabHeaders: "请求头",
        tabBody: "Body",
        paramsPath: "路径参数",
        paramsQuery: "查询参数",
        noBaseUrl: "未配置 Base URL",
        send: "发送",
        sending: "发送中…",
        cancelSend: "取消",
        requestCancelled: "请求已取消",
        save: "保存",
        saving: "保存中…",
        saved: "已保存",
        unsaved: "未保存",
        hideEndpoint: "在列表中隐藏",
        showEndpoint: "在列表中显示",
        deleteEndpoint: "删除接口",
        confirmDeleteInterface: "删除接口「{name}」及其用例？",
        description: "说明文档",
        descriptionPlaceholder: "记录接口用途、请求说明、返回说明…",
        pathParams: "路径参数",
        queryParams: "查询参数",
        headers: "请求头",
        key: "键",
        value: "值",
        enabled: "启用",
        remove: "删除",
        addRow: "添加",
        noRows: "暂无",
        envSharedHeaders: "环境公共请求头会在发送时自动附加",
        body: "请求体",
        bodyMode: "请求体类型",
        bodyNone: "none",
        bodyJson: "JSON",
        bodyRaw: "文本",
        bodyUrlencoded: "x-www-form-urlencoded",
        bodyForm: "form-data",
        formatJson: "格式化 JSON",
        invalidJson: "JSON 格式不正确，无法格式化",
        bodyPlaceholder: "填写请求体内容，支持 {{变量}}",
        bodyFormPlaceholder: "每行一项 key=value，上传工作区文件写 file=@相对路径（支持 {{变量}}）",
        response: "响应",
        responseEmpty: "点击发送查看响应",
        responseBody: "响应体",
        responseHeaders: "响应头",
        pretty: "格式化",
        prettyLargeNotice: "响应体超过 512 KB，已默认按原始文本展示。",
        forcePrettyBtn: "仍然格式化",
        raw: "原始",
        copy: "复制",
        copied: "已复制",
        truncated: "响应超过 4 MB，已截断",
        binaryNotice: "非文本响应（二进制内容，已返回 Base64，大小 {size} B）",
        duration: "耗时",
        size: "大小",
        checksTitle: "断言结果",
        extractedVars: "已提取变量：{names}",
        caseSaveCurrent: "保存当前请求为用例",
        caseSaveCurrentShort: "+ 用例",
        caseNamePrompt: "用例名称：",
        caseDefaultName: "用例 {n}",
        caseRun: "运行用例",
        caseRunAll: "运行全部",
        caseDelete: "删除用例",
        confirmDeleteCase: "删除用例「{name}」？",
        caseNone: "还没有用例",
        caseNoneHint: "点击「保存当前请求为用例」把当前参数固化为可回归的测试用例。",
        caseName: "用例名称",
        caseEnv: "环境",
        caseUseActiveEnv: "跟随当前环境",
        caseAssertions: "断言",
        caseExtract: "提取变量",
        caseExpect: "期望值",
        caseJsonPath: "JSONPath，如 $.data.id",
        caseHeaderName: "Header 名，如 Content-Type",
        caseAddAssertion: "添加断言",
        caseAddExtract: "添加变量提取",
        caseExtractName: "变量名",
        caseExtractPath: "JSONPath，如 $.data.token",
        caseOverrides: "请求参数快照",
        caseUnsaved: "有未保存修改",
        caseOverwrite: "用当前请求更新参数",
        caseOverwritten: "已用当前请求更新用例参数",
        assertStatus: "状态码",
        assertJsonPath: "JSONPath",
        assertHeader: "响应头",
        assertResponseTime: "响应耗时",
        opEq: "等于",
        opContains: "包含",
        opExists: "存在",
        opLt: "小于(ms)",
        pass: "通过",
        fail: "失败",
        running: "运行中…",
        runSummary: "通过 {pass} · 失败 {fail}",
        aiCasesBtn: "AI 生成用例",
        detectTitleInit: "检测项目接口",
        detectTitleMerge: "检测并导入接口",
        detectDesc: "扫描工作区里的 Java / Spring Controller，只导入勾选的接口；已导入的接口会保留你的编辑。",
        scanAgain: "重新扫描",
        scanning: "正在扫描工作区…",
        scanStats: "扫描 {files} 个源码文件，发现 {modules} 个 Maven 模块、{controllers} 个 Controller、{total} 个接口",
        scanTruncated: "（超出上限，仅返回前 {n} 个）",
        onlySelected: "只看已选",
        moduleAll: "全部 Maven 模块",
        expandAll: "展开全部",
        collapseAll: "折叠全部",
        selectAllFiltered: "全选筛选结果",
        clearSelection: "清空选择",
        selectedCount: "已选 {n} / {total}",
        renderLimited: "仅展示前 {shown} 项（共 {matched} 项匹配），可用搜索或 Maven 模块筛选缩小范围。",
        detectEmpty: "未检测到 Spring 接口。请确认工作区包含 Java Controller（@RestController / @Controller + @RequestMapping 等）。",
        detectNoFiles: "当前工作区没有找到 .java 源文件，请确认打开的是后端项目目录。",
        statusNew: "新增",
        statusChanged: "已变更",
        statusExisting: "已存在",
        importSelected: "导入所选 ({n})",
        mergeSelected: "合并所选 ({n})",
        cancel: "取消",
        close: "关闭",
        closeOtherTabs: "关闭其他",
        closeAllTabs: "关闭全部",
        openTabsList: "已打开列表",
        createEnvDefault: "同时创建默认环境 {url}",
        noSelectionHint: "没有匹配的接口，请调整搜索或筛选条件",
        visibilityTitle: "接口显示管理",
        visibilityDesc: "勾选需要在左侧接口树中显示的接口；取消勾选只会隐藏，不会删除接口或用例。",
        visibleCount: "显示 {visible} · 隐藏 {hidden}",
        revealAll: "全部显示",
        saveVisibility: "保存显示设置",
        visibilitySaved: "显示设置已保存",
        envTitle: "环境设置",
        envScopeShared: "共享配置 (environments.json)",
        envScopeLocal: "本地私有覆盖 (environments.local.json)",
        envLocalHint: "建议将 api/environments.local.json 加入 .gitignore；按环境 id/name 覆盖个人 token、密码或 baseUrl，不写入共享文件。",
        envLocalCopyFromShared: "从共享环境生成覆盖模板",
        envLocalSaved: "本地环境覆盖已保存",
        envDesc: "环境提供 Base URL、公共请求头与变量。请求中用 {{变量名}} 引用。",
        envAdd: "新建环境",
        envName: "环境名称",
        envBaseUrl: "Base URL",
        envBaseUrlPlaceholder: "http://127.0.0.1:8080",
        envHeaders: "公共请求头",
        envVars: "变量",
        envVarKey: "变量名",
        envVarValue: "值",
        envSave: "保存环境",
        envDelete: "删除环境",
        confirmDeleteEnv: "删除环境「{name}」？",
        envEmpty: "还没有环境，点击「新建环境」配置 Base URL 与变量。",
        envAddVar: "添加变量",
        savedCollection: "接口集合已保存",
        mergedAdded: "已导入 {added} 个接口，更新 {updated} 个",
        mergedNothing: "没有需要导入的接口",
        envSaved: "环境已保存",
        hiddenToast: "已隐藏「{name}」",
        shownToast: "已显示「{name}」",
        deletedToast: "已删除",
        caseSaved: "用例已保存",
        caseCreated: "用例已创建",
        caseDeleted: "用例已删除",
        errBadConfig: "配置不合法",
        errInvalidConfig: "配置文件格式不正确",
        errBadPath: "路径不合法",
        errBadUrl: "URL 不合法",
        errBadMethod: "请求方法不合法",
        errBadHeader: "请求头不合法",
        errBadBody: "请求体不合法",
        errNameRequired: "请填写名称",
        errBadName: "名称包含非法字符",
        errDuplicateId: "标识重复",
        errConflict: "文件已被外部修改，请先刷新再保存",
        errDuplicateVariable: "变量名重复",
        errEnvNotFound: "找不到这个环境",
        errJson: "请求不是合法的 JSON",
        errTooLarge: "请求或响应过大",
        errTooMany: "条目超过上限",
        errTimeout: "请求超时",
        errRequestFailed: "请求发送失败",
        errCauseRefused: "目标服务拒绝连接（请确认服务已启动且端口正确）",
        errCauseDns: "域名解析失败（请检查地址是否正确）",
        errCauseReset: "连接被对方重置",
        errCauseTimeout: "连接或响应超时",
        errCauseHostUnreach: "无法连接到目标主机或网络",
        errCauseTls: "TLS/SSL 证书校验失败",
        errLabelTarget: "目标：",
        errLabelDetail: "详情：",
        errTrusted: "请求未被信任",
        errCwdWorkspace: "目录不属于当前工作区",
        errCwdRequired: "缺少工作区目录",
        errRemoteHost: "当前会话使用远程 SSH 主机，API 面板仅支持本地工作区目录",
        errOutside: "路径超出工作区",
        errMissingVar: "缺少变量",
        errInvalidVar: "变量值包含换行符等非法字符",
        errNotFound: "找不到资源",
        errMedia: "不支持的请求类型",
        errMethod: "不支持的请求方法",
        aiCasesPrompt: [
          "请在 api/collection.json 的 cases 数组中为接口「{name}」（{method} {path}）补充测试用例：",
          "覆盖正常流程、边界与异常场景；断言使用 {type: status|jsonPath|header|responseTime, op: eq|contains|exists|lt, path, value}，",
          "变量提取使用 extract: [{name, path}]（JSONPath），并保持 JSON 合法。",
        ].join("\n"),
      },
      en: {
        panelTitle: "API",
        env: "Environment",
        envManage: "Environments",
        detect: "Detect",
        importBtn: "Import",
        importTitle: "Import APIs",
        importDesc: "Paste OpenAPI 3 / Swagger 2 JSON, Postman Collection v2 JSON or a cURL command, or choose a local file (YAML is not supported yet).",
        importPlaceholder: "Paste OpenAPI / Swagger / Postman JSON or a curl command…",
        importPickFile: "Choose file",
        importParse: "Parse",
        importParsing: "Parsing…",
        importFormat: "Detected: {format} · {n} endpoints",
        importTruncated: " (capped at 5000)",
        errEmptyImport: "Paste content or choose a file first",
        errUnsupportedFormat: "Unrecognized format. Provide OpenAPI / Swagger / Postman JSON or a cURL command.",
        dupKeyWarn: "Duplicate enabled key",
        varPreview: "Preview: {value}",
        download: "Download",
        respSearch: "Search response",
        respMatches: "{n} matches",
        manageVisibility: "Visibility",
        refresh: "Refresh",
        history: "History",
        searching: "Scanning…",
        search: "Search name or path",
        all: "All",
        showHidden: "Show hidden ({n})",
        loading: "Loading…",
        noWorkspace: "Open a workspace first",
        retry: "Retry",
        noCollectionTitle: "Start managing APIs",
        noCollectionDesc: "Scan Java / Spring controllers in the workspace and import only the endpoints you need. Data lives in api/collection.json and travels with the repo.",
        detectNow: "Detect project endpoints",
        noTabsTitle: "Pick an endpoint on the left",
        noTabsDesc: "Or click Detect to sync more endpoints from code.",
        emptyFolders: "No endpoints yet. Click Detect to import from code.",
        hiddenTag: "Hidden",
        tabDebug: "Debug",
        tabCases: "Cases",
        tabDocs: "Docs",
        docsRequest: "Request parameters",
        docsResponse: "Response",
        docsExample: "Example",
        docsRequired: "Required",
        docsOptional: "Optional",
        docsDefault: "Default",
        docsNoParams: "No request parameters are declared for this endpoint",
        docsNoDesc: "No description",
        tabParams: "Params",
        tabHeaders: "Headers",
        tabBody: "Body",
        paramsPath: "Path params",
        paramsQuery: "Query params",
        noBaseUrl: "No Base URL",
        send: "Send",
        sending: "Sending…",
        cancelSend: "Cancel",
        requestCancelled: "Request cancelled",
        save: "Save",
        saving: "Saving…",
        saved: "Saved",
        unsaved: "Unsaved",
        hideEndpoint: "Hide from list",
        showEndpoint: "Show in list",
        deleteEndpoint: "Delete endpoint",
        confirmDeleteInterface: "Delete endpoint \"{name}\" and its cases?",
        description: "Documentation",
        descriptionPlaceholder: "Purpose, request notes, response notes…",
        pathParams: "Path params",
        queryParams: "Query params",
        headers: "Headers",
        key: "Key",
        value: "Value",
        enabled: "Enabled",
        remove: "Remove",
        addRow: "Add",
        noRows: "None",
        envSharedHeaders: "Environment headers are attached automatically when sending",
        body: "Body",
        bodyMode: "Body type",
        bodyNone: "none",
        bodyJson: "JSON",
        bodyRaw: "Raw",
        bodyUrlencoded: "x-www-form-urlencoded",
        bodyForm: "form-data",
        formatJson: "Format JSON",
        invalidJson: "Invalid JSON",
        bodyPlaceholder: "Request body. Supports {{variables}}",
        bodyFormPlaceholder: "One key=value per line; upload workspace files with file=@relative/path (supports {{variables}})",
        response: "Response",
        responseEmpty: "Send the request to see the response",
        responseBody: "Body",
        responseHeaders: "Headers",
        pretty: "Pretty",
        prettyLargeNotice: "Response exceeds 512 KB; showing raw text by default.",
        forcePrettyBtn: "Format anyway",
        raw: "Raw",
        copy: "Copy",
        copied: "Copied",
        truncated: "Response exceeded 4 MB and was truncated",
        binaryNotice: "Non-text response (binary Base64 returned, {size} B)",
        duration: "Time",
        size: "Size",
        checksTitle: "Assertions",
        extractedVars: "Extracted variables: {names}",
        caseSaveCurrent: "Save current request as case",
        caseSaveCurrentShort: "+ Case",
        caseNamePrompt: "Case name:",
        caseDefaultName: "Case {n}",
        caseRun: "Run case",
        caseRunAll: "Run all",
        caseDelete: "Delete case",
        confirmDeleteCase: "Delete case \"{name}\"?",
        caseNone: "No cases yet",
        caseNoneHint: "Use \"Save current request as case\" to snapshot the request for regression runs.",
        caseName: "Case name",
        caseEnv: "Environment",
        caseUseActiveEnv: "Use active environment",
        caseAssertions: "Assertions",
        caseExtract: "Extract variables",
        caseExpect: "Expected",
        caseJsonPath: "JSONPath, e.g. $.data.id",
        caseHeaderName: "Header name, e.g. Content-Type",
        caseAddAssertion: "Add assertion",
        caseAddExtract: "Add extraction",
        caseExtractName: "Variable name",
        caseExtractPath: "JSONPath, e.g. $.data.token",
        caseOverrides: "Request snapshot",
        caseUnsaved: "Unsaved changes",
        caseOverwrite: "Use current request",
        caseOverwritten: "Case request updated from current request",
        assertStatus: "Status",
        assertJsonPath: "JSONPath",
        assertHeader: "Header",
        assertResponseTime: "Response time",
        opEq: "equals",
        opContains: "contains",
        opExists: "exists",
        opLt: "less than (ms)",
        pass: "Pass",
        fail: "Fail",
        running: "Running…",
        runSummary: "Passed {pass} · Failed {fail}",
        aiCasesBtn: "AI prompt",
        detectTitleInit: "Detect project endpoints",
        detectTitleMerge: "Detect and import endpoints",
        detectDesc: "Scan Java / Spring controllers in this workspace. Only checked endpoints are imported; existing endpoints keep your edits.",
        scanAgain: "Scan again",
        scanning: "Scanning workspace…",
        scanStats: "Scanned {files} source files: {modules} Maven modules, {controllers} controllers, {total} endpoints",
        scanTruncated: " (capped at first {n})",
        onlySelected: "Selected only",
        moduleAll: "All Maven modules",
        expandAll: "Expand all",
        collapseAll: "Collapse all",
        selectAllFiltered: "Select filtered",
        clearSelection: "Clear",
        selectedCount: "{n} selected / {total}",
        renderLimited: "Showing first {shown} of {matched} matches. Narrow the search or Maven module filter.",
        detectEmpty: "No Spring endpoints detected. Make sure the workspace contains Java controllers (@RestController / @Controller with @RequestMapping etc.).",
        detectNoFiles: "No .java source files found in this workspace. Make sure the backend project folder is open.",
        statusNew: "New",
        statusChanged: "Changed",
        statusExisting: "Existing",
        importSelected: "Import selected ({n})",
        mergeSelected: "Merge selected ({n})",
        cancel: "Cancel",
        close: "Close",
        closeOtherTabs: "Close others",
        closeAllTabs: "Close all",
        openTabsList: "Open tabs",
        createEnvDefault: "Also create a default environment {url}",
        noSelectionHint: "No matching endpoints. Adjust the search or filters.",
        visibilityTitle: "Manage endpoint visibility",
        visibilityDesc: "Checked endpoints appear in the sidebar tree. Unchecking hides without deleting the endpoint or its cases.",
        visibleCount: "Visible {visible} · Hidden {hidden}",
        revealAll: "Show all",
        saveVisibility: "Save visibility",
        visibilitySaved: "Visibility saved",
        envTitle: "Environments",
        envScopeShared: "Shared (environments.json)",
        envScopeLocal: "Local overrides (environments.local.json)",
        envLocalHint: "Add api/environments.local.json to .gitignore. Overrides personal tokens, passwords, or baseUrl by env id/name without modifying shared files.",
        envLocalCopyFromShared: "Copy skeleton from shared envs",
        envLocalSaved: "Local environment overrides saved",
        envDesc: "Environments hold the Base URL, shared headers and variables. Reference variables as {{name}}.",
        envAdd: "New environment",
        envName: "Name",
        envBaseUrl: "Base URL",
        envBaseUrlPlaceholder: "http://127.0.0.1:8080",
        envHeaders: "Shared headers",
        envVars: "Variables",
        envVarKey: "Variable",
        envVarValue: "Value",
        envSave: "Save environments",
        envDelete: "Delete environment",
        confirmDeleteEnv: "Delete environment \"{name}\"?",
        envEmpty: "No environments yet. Create one to set the Base URL and variables.",
        envAddVar: "Add variable",
        savedCollection: "Collection saved",
        mergedAdded: "Imported {added}, updated {updated}",
        mergedNothing: "Nothing to import",
        envSaved: "Environments saved",
        hiddenToast: "Hidden \"{name}\"",
        shownToast: "Shown \"{name}\"",
        deletedToast: "Deleted",
        caseSaved: "Case saved",
        caseCreated: "Case created",
        caseDeleted: "Case deleted",
        errBadConfig: "Invalid config",
        errInvalidConfig: "Config file is malformed",
        errBadPath: "Invalid path",
        errBadUrl: "Invalid URL",
        errBadMethod: "Invalid method",
        errBadHeader: "Invalid header",
        errBadBody: "Invalid body",
        errNameRequired: "Name is required",
        errBadName: "Name contains control characters",
        errDuplicateId: "Duplicate id",
        errConflict: "File changed externally. Refresh before saving.",
        errDuplicateVariable: "Duplicate variable name",
        errEnvNotFound: "Environment not found",
        errJson: "Request is not valid JSON",
        errTooLarge: "Payload is too large",
        errTooMany: "Too many items",
        errTimeout: "Request timed out",
        errRequestFailed: "Request failed",
        errCauseRefused: "Connection refused (check that the server is running and the port is right)",
        errCauseDns: "DNS lookup failed (check the hostname)",
        errCauseReset: "Connection reset by peer",
        errCauseTimeout: "Connection or response timed out",
        errCauseHostUnreach: "Host or network is unreachable",
        errCauseTls: "TLS/SSL certificate verification failed",
        errLabelTarget: "Target: ",
        errLabelDetail: "Detail: ",
        errTrusted: "Request was not trusted",
        errCwdWorkspace: "Directory is not in the current workspace",
        errCwdRequired: "Workspace directory is required",
        errRemoteHost: "This session runs on a remote SSH host; the API panel only supports local workspace directories",
        errOutside: "Path escapes the workspace",
        errMissingVar: "Missing variable",
        errInvalidVar: "Variable value contains invalid control characters",
        errNotFound: "Not found",
        errMedia: "Unsupported media type",
        errMethod: "Method not allowed",
        aiCasesPrompt: [
          "Add test cases for endpoint \"{name}\" ({method} {path}) to the cases array in api/collection.json:",
          "cover happy path, boundaries and errors; use assertions {type: status|jsonPath|header|responseTime, op: eq|contains|exists|lt, path, value}",
          "and variable extraction extract: [{name, path}] (JSONPath). Keep the JSON valid.",
        ].join("\n"),
      },
    };

    const CSS = `
.dap-root{display:flex;flex-direction:column;width:100%;height:100%;min-height:0;min-width:0;overflow:hidden;background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#1f2328);font-size:12px}
.dap-root *{box-sizing:border-box}
.dap-topbar{flex:none;display:flex;align-items:center;gap:6px;min-height:40px;padding:5px 10px;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));flex-wrap:wrap;background:var(--dsw-alias-bg-base,#fff)}
.dap-brand{display:inline-flex;align-items:center;gap:6px;font-weight:600;font-size:13px;white-space:nowrap}
.dap-brand svg{color:var(--dap-accent,#3b6ef6)}
.dap-spacer{flex:1;min-width:4px}
.dap-body{flex:1;min-height:0;min-width:0;display:flex}
.dap-sidebar{flex:none;width:268px;min-width:170px;max-width:42%;display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));background:var(--dsw-alias-bg-layer-1,#fafbfc)}
.dap-sidebar-top{flex:none;padding:8px;display:flex;flex-direction:column;gap:6px}
.dap-side-search-row{display:flex;align-items:center;gap:4px}
.dap-side-search-row .dap-searchbox{flex:1;min-width:0}
.dap-searchbox{position:relative;display:flex;align-items:center}
.dap-searchbox svg{position:absolute;left:8px;color:var(--dsw-alias-label-tertiary,#8a919c);pointer-events:none}
.dap-searchbox input{width:100%;height:28px;padding:0 24px 0 27px;border:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.12));border-radius:7px;background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;outline:none}
.dap-searchbox input:focus{border-color:var(--dap-accent,#3b6ef6)}
.dap-searchbox .dap-clear{position:absolute;right:4px}
.dap-side-actions{display:flex;align-items:center;gap:4px}
.dap-tree{flex:1;min-height:0;overflow:auto;padding:4px 6px 10px;outline:none}
.dap-tree:focus-visible{outline:1.5px solid var(--dap-accent,#3b6ef6);outline-offset:-1.5px;border-radius:6px}
.dap-folder{margin-top:8px}
.dap-folder:first-child{margin-top:2px}
.dap-folder-head{display:flex;align-items:center;gap:4px;padding:4px 6px 4px 5px;margin-bottom:2px;border-radius:6px;color:var(--dsw-alias-label-primary,#1f2328);background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.045));border-left:2px solid var(--dap-accent,#3b6ef6);font-size:12px;font-weight:700;letter-spacing:.01em}
.dap-folder-head:hover{background:var(--dsw-alias-interactive-bg-active,rgba(0,0,0,.08))}
.dap-folder-toggle{flex:1;display:flex;align-items:center;gap:5px;min-width:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:2px 2px;border-radius:4px;outline:none}
.dap-folder-toggle:focus-visible{outline:1.5px solid var(--dap-accent,#3b6ef6);outline-offset:-1px}
.dap-folder-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}
.dap-count{flex:none;color:var(--dsw-alias-label-secondary,#59606b);font-weight:600;font-size:10px;padding:1px 6px;border-radius:9px;background:var(--dsw-alias-bg-base,rgba(255,255,255,.75));border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08))}
.dap-folder-tools{display:flex;align-items:center;gap:1px;opacity:0;transition:opacity .12s}
.dap-folder-head:hover .dap-folder-tools,.dap-folder-tools:focus-within{opacity:1}
.dap-item{display:flex;align-items:center;gap:6px;width:100%;border:0;background:transparent;color:inherit;text-align:left;font:inherit;padding:5px 6px 5px 12px;border-radius:7px;cursor:pointer;margin:1px 0;outline:none}
.dap-item:focus-visible{outline:1.5px solid var(--dap-accent,#3b6ef6);outline-offset:-1.5px}
.dap-item.dap-dragging{opacity:.4}
.dap-item.dap-drop-before{box-shadow:inset 0 2px 0 var(--dap-accent,#3b6ef6)}
.dap-item.dap-drop-after{box-shadow:inset 0 -2px 0 var(--dap-accent,#3b6ef6)}
.dap-item-grip{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-tertiary,#8a919c);opacity:0}
.dap-item:hover .dap-item-grip{opacity:.65}
.dap-item:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04))}
.dap-item.dap-on{background:var(--dap-accent-soft,rgba(59,110,246,.1))}
.dap-item.dap-hidden{opacity:.55}
.dap-item-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.dap-item-name{display:flex;align-items:center;gap:5px;min-width:0;font-size:12px}
.dap-item-name span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dap-item-path{font-size:10px;color:var(--dsw-alias-label-tertiary,#8a919c);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.dap-dot{width:6px;height:6px;border-radius:50%;background:#d97706;flex:none}
.dap-side-foot{flex:none;border-top:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));padding:6px 10px}
.dap-check{display:inline-flex;align-items:center;gap:6px;cursor:pointer;color:var(--dsw-alias-label-secondary,#59606b);font-size:11px;user-select:none}
.dap-check input{accent-color:var(--dap-accent,#3b6ef6);margin:0}
.dap-main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;outline:none}
.dap-main:focus-visible{outline:1.5px solid var(--dap-accent,#3b6ef6);outline-offset:-1.5px}
.dap-method{display:inline-block;flex:none;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;font-weight:700;letter-spacing:.02em;line-height:16px;padding:0 5px;border-radius:4px;color:#fff;background:#6b7280}
.dap-m-get{background:#12915a}
.dap-m-post{background:#2563eb}
.dap-m-put{background:#c27803}
.dap-m-delete{background:#dc3d43}
.dap-m-patch{background:#7c4dff}
.dap-m-head,.dap-m-options{background:#5b6472}
.dap-opentabs-bar{flex:none;display:flex;align-items:center;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));background:var(--dsw-alias-bg-layer-1,#fafbfc);min-width:0}
.dap-opentabs{flex:1;min-width:0;display:flex;align-items:center;gap:4px;padding:4px 8px;overflow-x:auto;scrollbar-width:thin}
.dap-opentabs-more{flex:none;display:inline-flex;align-items:center;gap:2px;height:26px;padding:0 6px;margin-right:4px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary,#59606b);cursor:pointer;font:inherit;font-size:10.5px}
.dap-opentabs-more:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06));color:var(--dsw-alias-label-primary,#1f2328)}
.dap-ctxmenu-scroll{max-height:300px;overflow-y:auto}
.dap-ctxmenu-item.dap-on{background:var(--dap-accent-soft,rgba(59,110,246,.12));color:var(--dap-accent,#3b6ef6);font-weight:600}
.dap-ctxmenu-label{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dap-opentab{display:inline-flex;align-items:center;gap:5px;max-width:190px;height:26px;padding:0 4px 0 8px;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#59606b);cursor:pointer;flex:none}
.dap-opentab:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04))}
.dap-opentab.dap-on{background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#1f2328);box-shadow:0 0 0 1px var(--dsw-alias-border-l4,rgba(0,0,0,.1))}
.dap-opentab-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:110px}
.dap-opentab-close{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:0;border-radius:4px;background:transparent;color:inherit;opacity:.6;cursor:pointer;padding:0}
.dap-opentab-close:hover{opacity:1;background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06))}
.dap-ctxmenu{position:fixed;z-index:320;min-width:140px;padding:4px;border-radius:8px;background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#1f2328);border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.12));box-shadow:0 8px 24px rgba(0,0,0,.18);display:flex;flex-direction:column;gap:1px}
.dap-ctxmenu-item{appearance:none;display:flex;align-items:center;gap:6px;width:100%;border:0;border-radius:5px;background:transparent;color:inherit;font:inherit;font-size:12px;text-align:left;padding:5px 10px;cursor:pointer;white-space:nowrap}
.dap-ctxmenu-item:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06))}
.dap-ctxmenu-item:disabled{opacity:.42;cursor:default;pointer-events:none}
.dap-ctxmenu-sep{height:1px;margin:3px 6px;background:var(--dsw-alias-border-l3,rgba(0,0,0,.08))}
.dap-workspace{flex:1;min-height:0;min-width:0;display:flex;flex-direction:column;overflow:hidden}
.dap-empty{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:28px 20px;text-align:center;color:var(--dsw-alias-label-secondary,#59606b);overflow:auto}
.dap-empty-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--dap-accent-soft,rgba(59,110,246,.1));color:var(--dap-accent,#3b6ef6)}
.dap-empty h3{margin:0;font-size:15px;font-weight:600;color:var(--dsw-alias-label-primary,#1f2328)}
.dap-empty p{margin:0;max-width:420px;line-height:1.6;font-size:12px}
.dap-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;padding:0 10px;border:0;border-radius:7px;font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;flex:none;background:transparent;color:var(--dsw-alias-label-primary,#1f2328);transition:background .12s,opacity .12s}
.dap-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}
.dap-btn:disabled{opacity:.45;cursor:default;pointer-events:none}
.dap-btn-primary{background:var(--dap-accent,#3b6ef6);color:#fff}
.dap-btn-primary:hover{background:#2f5fe0}
.dap-btn-ghost{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04))}
.dap-btn-danger{color:#dc3d43}
.dap-btn-danger:hover{background:rgba(220,61,67,.08)}
.dap-btn-sm{height:24px;padding:0 7px;font-size:11px;border-radius:6px}
.dap-icon-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary,#59606b);cursor:pointer;flex:none}
.dap-icon-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05));color:var(--dsw-alias-label-primary,#1f2328)}
.dap-icon-btn:disabled{opacity:.4;pointer-events:none}
.dap-icon-btn.dap-sm{width:20px;height:20px;border-radius:5px}
.dap-input,.dap-select{width:100%;height:28px;padding:0 8px;border:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.13));border-radius:6px;background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:12px;outline:none;min-width:0}
.dap-input:focus,.dap-select:focus{border-color:var(--dap-accent,#3b6ef6);box-shadow:0 0 0 2px rgba(59,110,246,.12)}
.dap-input::placeholder{color:var(--dsw-alias-label-tertiary,#9aa1ad)}
.dap-input-dup{border-color:#d97706!important;box-shadow:0 0 0 1px rgba(217,119,6,.2)}
.dap-resp-search{width:130px;height:22px;padding:0 6px;border:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.13));border-radius:5px;background:var(--dsw-alias-bg-base,#fff);color:inherit;font:inherit;font-size:11px;outline:none}
.dap-resp-search:focus{border-color:var(--dap-accent,#3b6ef6)}
.dap-img-preview{max-width:100%;max-height:260px;object-fit:contain;border-radius:6px;border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));background:var(--dsw-alias-bg-layer-1,#f7f8fa)}
.dap-select{padding-right:4px;cursor:pointer;width:auto;max-width:220px}
.dap-textarea{width:100%;min-height:110px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.13));border-radius:7px;background:var(--dsw-alias-bg-base,#fff);color:inherit;font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;resize:vertical;outline:none;tab-size:2}
.dap-textarea:focus{border-color:var(--dap-accent,#3b6ef6);box-shadow:0 0 0 2px rgba(59,110,246,.12)}
.dap-desc-textarea{min-height:160px;font-family:inherit}
.dap-endpoint{flex:1;min-height:0;min-width:0;display:flex;flex-direction:column;overflow:hidden;outline:none}
.dap-endpoint:focus-visible{outline:1.5px solid var(--dap-accent,#3b6ef6);outline-offset:-1.5px}
.dap-requestbar{flex:none;display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));flex-wrap:wrap}
.dap-urlgroup{flex:1;min-width:220px;display:flex;align-items:center;height:32px;border:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.14));border-radius:8px;background:var(--dsw-alias-bg-base,#fff);overflow:hidden}
.dap-urlgroup:focus-within{border-color:var(--dap-accent,#3b6ef6);box-shadow:0 0 0 2px rgba(59,110,246,.12)}
.dap-urlgroup .dap-method-select{height:100%;border:0;border-radius:0;background:var(--dsw-alias-bg-layer-1,#f7f8fa);font-weight:700;font-size:11px;width:78px;padding-left:8px;box-shadow:none}
.dap-urlbase{flex:none;max-width:27%;padding:0 2px 0 6px;color:var(--dsw-alias-label-tertiary,#8a919c);font:10.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-left:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08))}
.dap-urlgroup input.dap-urlpath{flex:1;height:100%;border:0;border-radius:0;padding:0 6px;font:11.5px ui-monospace,SFMono-Regular,Menlo,monospace;box-shadow:none;min-width:80px}
.dap-subtabs{flex:none;display:flex;align-items:center;gap:2px;padding:0 10px;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));min-height:32px}
.dap-subtab{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary,#59606b);font:inherit;font-size:12px;padding:6px 8px;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;display:inline-flex;align-items:center;gap:4px}
.dap-subtab:hover{color:var(--dsw-alias-label-primary,#1f2328)}
.dap-subtab.dap-on{color:var(--dap-accent,#3b6ef6);border-bottom-color:var(--dap-accent,#3b6ef6);font-weight:600}
.dap-tabpane{flex:1;min-height:0;overflow:auto;padding:10px 12px}
.dap-split{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.dap-form-section{margin-bottom:14px}
.dap-section-head{display:flex;align-items:center;gap:6px;margin-bottom:6px}
.dap-label{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary,#59606b)}
.dap-hint{font-size:11px;color:var(--dsw-alias-label-tertiary,#8a919c)}
.dap-kvtable{display:flex;flex-direction:column;gap:3px}
.dap-kvhead,.dap-kvrow{display:flex;align-items:center;gap:5px}
.dap-kvhead{padding:0 2px 2px;font-size:10px;color:var(--dsw-alias-label-tertiary,#8a919c)}
.dap-kvhead .dap-kv-en{flex:none;width:18px}
.dap-kvhead .dap-kv-k{flex:0 0 34%}
.dap-kvhead .dap-kv-v{flex:1}
.dap-kv-en{flex:none;width:18px;display:flex;justify-content:center}
.dap-kv-en input{accent-color:var(--dap-accent,#3b6ef6);margin:0}
.dap-kv-k{flex:0 0 34%;min-width:70px}
.dap-kv-v{flex:1;min-width:80px}
.dap-addrow{appearance:none;display:inline-flex;align-items:center;gap:4px;border:1px dashed var(--dsw-alias-border-l4,rgba(0,0,0,.18));background:transparent;color:var(--dsw-alias-label-secondary,#59606b);font:inherit;font-size:11px;padding:4px 8px;border-radius:6px;cursor:pointer;margin-top:5px}
.dap-addrow:hover{border-color:var(--dap-accent,#3b6ef6);color:var(--dap-accent,#3b6ef6)}
.dap-body-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px}
.dap-mode-pills{display:flex;align-items:center;gap:3px;flex-wrap:wrap}
.dap-pill{appearance:none;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary,#59606b);font:inherit;font-size:11px;padding:3px 8px;border-radius:12px;cursor:pointer}
.dap-pill:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}
.dap-pill.dap-on{background:var(--dap-accent-soft,rgba(59,110,246,.12));color:var(--dap-accent,#3b6ef6);border-color:rgba(59,110,246,.25);font-weight:600}
.dap-resp{flex:0 0 46%;min-height:120px;display:flex;flex-direction:column;border-top:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));background:var(--dsw-alias-bg-base,#fff);overflow:hidden}
.dap-resp-head{flex:none;display:flex;align-items:center;gap:6px;flex-wrap:nowrap;overflow-x:auto;padding:6px 10px;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));min-height:34px;scrollbar-width:thin}
.dap-resp-head .dap-status,.dap-resp-head .dap-hint,.dap-resp-head .dap-subtab,.dap-resp-head .dap-badge{flex:none;white-space:nowrap}
.dap-resp-toolbar{flex:none;display:flex;align-items:center;gap:6px;flex-wrap:nowrap;overflow-x:auto;padding:5px 10px;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));background:var(--dsw-alias-bg-layer-1,#fafbfc);min-height:32px;scrollbar-width:thin}
.dap-resp-toolbar .dap-chip,.dap-resp-toolbar .dap-hint,.dap-resp-toolbar .dap-btn,.dap-resp-toolbar .dap-icon-btn{flex:none;white-space:nowrap}
.dap-resp-body{flex:1;min-height:0;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.dap-case-resp{flex:none;height:280px;min-height:180px;display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));border-radius:8px;background:var(--dsw-alias-bg-base,#fff);overflow:hidden}
.dap-status{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:10px;font-weight:700;font-size:11px;color:#fff;background:#5b6472}
.dap-status.dap-ok{background:#12915a}
.dap-status.dap-info{background:#2563eb}
.dap-status.dap-warn{background:#c27803}
.dap-status.dap-bad{background:#dc3d43}
.dap-badge{display:inline-flex;align-items:center;height:17px;padding:0 5px;border-radius:4px;font-size:10px;font-weight:600;background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06));color:var(--dsw-alias-label-secondary,#59606b);white-space:nowrap}
.dap-badge-new,.dap-badge-pass{background:rgba(18,145,90,.12);color:#0f7a4c}
.dap-badge-changed{background:rgba(194,120,3,.14);color:#a86403}
.dap-badge-fail{background:rgba(220,61,67,.12);color:#c5343a}
.dap-badge-hidden{background:rgba(107,114,128,.12);color:#59606b}
.dap-pre{margin:0;padding:10px;border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));border-radius:7px;background:var(--dsw-alias-bg-layer-1,#f7f8fa);font:11.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;word-break:break-word;overflow:auto}
.dap-headers-list{display:flex;flex-direction:column;gap:3px}
.dap-header-line{font:11px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all}
.dap-header-line b{font-weight:600;color:var(--dsw-alias-label-secondary,#59606b)}
.dap-checkitem{display:flex;align-items:flex-start;gap:6px;padding:3px 0;font-size:11.5px;line-height:1.5}
.dap-checkitem.dap-fail{color:#c5343a}
.dap-notice{padding:8px 10px;border-radius:7px;font-size:11.5px;line-height:1.5;background:var(--dap-accent-soft,rgba(59,110,246,.08));color:var(--dsw-alias-label-secondary,#4b5563)}
.dap-error{padding:8px 10px;border-radius:7px;font-size:11.5px;line-height:1.5;background:rgba(220,61,67,.08);color:#c5343a;white-space:pre-wrap;word-break:break-word}
.dap-cases-layout{flex:1;min-height:0;display:flex;overflow:hidden}
.dap-cases-side{flex:none;width:190px;min-width:120px;border-right:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));display:flex;flex-direction:column;min-height:0;background:var(--dsw-alias-bg-layer-1,#fafbfc)}
.dap-cases-main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.dap-casebar{flex:none;display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 10px;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08))}
.dap-case-list{flex:1;min-height:0;overflow:auto;padding:6px}
.dap-caseitem{display:flex;align-items:center;gap:5px;width:100%;border:0;background:transparent;color:inherit;text-align:left;font:inherit;font-size:12px;padding:6px 7px;border-radius:6px;cursor:pointer}
.dap-caseitem:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04))}
.dap-caseitem.dap-on{background:var(--dap-accent-soft,rgba(59,110,246,.1))}
.dap-caseitem span:first-of-type{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.dap-case-editor{flex:1;min-height:0;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:12px}
.dap-case-editor>*{flex:none}
.dap-case-field{display:flex;flex-direction:column;gap:5px}
.dap-assert-row{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.dap-assert-row .dap-select{max-width:135px;height:26px}
.dap-assert-row .dap-input{flex:1;min-width:90px;height:26px}
.dap-assert-list{display:flex;flex-direction:column;gap:4px}
.dap-empty-inline{padding:14px 12px;text-align:center;color:var(--dsw-alias-label-tertiary,#8a919c);font-size:11.5px;line-height:1.6}
.dap-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dap-overlay{position:fixed;inset:0;z-index:280;display:flex;align-items:flex-start;justify-content:center;padding:6vh 16px 16px;background:rgba(15,18,25,.34)}
.dap-modal{width:min(900px,100%);height:min(680px,86vh);max-height:86vh;display:flex;flex-direction:column;overflow:hidden;border-radius:12px;background:var(--dsw-alias-bg-base,#fff);color:var(--dsw-alias-label-primary,#1f2328);box-shadow:0 20px 60px rgba(0,0,0,.3);border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.1))}
.dap-modal.dap-narrow{width:min(680px,100%)}
.dap-modal-head{flex:none;display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08))}
.dap-modal-title{flex:1;min-width:0;font-size:14px;font-weight:600}
.dap-modal-sub{font-size:11.5px;color:var(--dsw-alias-label-secondary,#59606b);line-height:1.55;margin-top:2px}
.dap-modal-body{flex:1;min-height:0;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
.dap-modal-body>*{flex:none}
.dap-modal-body>.dap-detect-groups{flex:1 1 auto;min-height:160px;max-height:none}
.dap-modal-foot{flex:none;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px;border-top:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));background:var(--dsw-alias-bg-layer-1,#fafbfc)}
.dap-detect-filters{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dap-detect-filters .dap-searchbox{flex:1;min-width:150px}
.dap-detect-filters .dap-select{flex:none;max-width:240px}
.dap-root *::-webkit-scrollbar,.dap-overlay *::-webkit-scrollbar{width:9px;height:9px}
.dap-root *::-webkit-scrollbar-track,.dap-overlay *::-webkit-scrollbar-track{background:transparent}
.dap-root *::-webkit-scrollbar-thumb,.dap-overlay *::-webkit-scrollbar-thumb{background:rgba(128,131,145,.45);border-radius:6px;border:2px solid transparent;background-clip:padding-box}
.dap-root *::-webkit-scrollbar-thumb:hover,.dap-overlay *::-webkit-scrollbar-thumb:hover{background:rgba(128,131,145,.68);background-clip:padding-box;border:2px solid transparent}
.dap-modal-body{overscroll-behavior:contain}
.dap-tabpane,.dap-resp-body,.dap-case-editor,.dap-case-list,.dap-tree,.dap-modal-body{overscroll-behavior:contain}
.dap-detect-groups{flex:none;display:flex;flex-direction:column;gap:4px;border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));border-radius:8px;max-height:min(52vh,520px);overflow:auto}
.dap-detect-group{flex:none;display:flex;flex-direction:column}
.dap-detect-group+.dap-detect-group{border-top:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08))}
.dap-group-head{display:flex;align-items:center;gap:6px;padding:6px 8px;background:var(--dsw-alias-bg-layer-1,#f7f8fa);font-size:11.5px;font-weight:600;position:sticky;top:0;z-index:2}
.dap-group-head .dap-gname{flex:none;max-width:52%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dap-group-head .dap-group-comment{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:400;font-size:11px;color:var(--dsw-alias-label-tertiary,#8a919c)}
.dap-group-head .dap-group-module{flex:none;max-width:28%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:400}
.dap-detect-row{display:flex;align-items:flex-start;gap:6px;padding:5px 10px;cursor:pointer;font-size:11.5px}
.dap-detect-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.035))}
.dap-detect-row input[type=checkbox],.dap-group-head input[type=checkbox],.dap-vis-row input[type=checkbox]{margin:2px 0 0;accent-color:var(--dap-accent,#3b6ef6);flex:none}
.dap-detect-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.dap-detect-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.dap-detect-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.dap-detect-path{font:11px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-secondary,#59606b);word-break:break-all}
.dap-detect-meta{font-size:10.5px;color:var(--dsw-alias-label-tertiary,#8a919c);word-break:break-all}
.dap-vis-group{border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));border-radius:8px;overflow:hidden}
.dap-vis-head{display:flex;align-items:center;gap:6px;padding:6px 9px;background:var(--dsw-alias-bg-layer-1,#f7f8fa);font-size:11.5px;font-weight:600}
.dap-vis-row{display:flex;align-items:center;gap:6px;padding:5px 10px;font-size:11.5px;cursor:pointer}
.dap-vis-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.035))}
.dap-vis-row .dap-vis-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dap-vis-row .dap-vis-path{flex:0 1 42%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary,#8a919c);font:10.5px ui-monospace,SFMono-Regular,Menlo,monospace}
.dap-vis-row.dap-off{opacity:.55}
.dap-env-layout{display:flex;flex-direction:column;gap:12px}
.dap-chips{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.dap-chip{appearance:none;border:1px solid var(--dsw-alias-border-l4,rgba(0,0,0,.12));border-radius:14px;background:transparent;color:var(--dsw-alias-label-secondary,#59606b);font:inherit;font-size:11.5px;padding:4px 10px;cursor:pointer}
.dap-chip:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04))}
.dap-chip.dap-on{border-color:var(--dap-accent,#3b6ef6);background:var(--dap-accent-soft,rgba(59,110,246,.1));color:var(--dap-accent,#3b6ef6);font-weight:600}
.dap-field-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dap-field-col{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1 1 180px}
.dap-var-row{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.dap-var-row .dap-input{flex:1;min-width:90px}
.dap-var-row .dap-select{flex:none;height:28px}
.dap-docs{display:flex;flex-direction:column;gap:14px}
.dap-doc-hero{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dap-doc-path{font:12px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--dsw-alias-label-primary,#1f2328);word-break:break-all}
.dap-doc-desc-para{font-size:12px;line-height:1.65;color:var(--dsw-alias-label-secondary,#59606b);white-space:pre-wrap;word-break:break-word}
.dap-doc-section{display:flex;flex-direction:column;gap:8px}
.dap-doc-h{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary,#1f2328);padding-bottom:4px;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08))}
.dap-doc-block{display:flex;flex-direction:column;gap:5px}
.dap-doc-sub{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary,#59606b)}
.dap-doc-table{display:flex;flex-direction:column;border:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08));border-radius:8px;overflow:hidden;background:var(--dsw-alias-bg-base,#fff)}
.dap-doc-row{display:flex;align-items:flex-start;gap:10px;padding:7px 10px}
.dap-doc-row+.dap-doc-row{border-top:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08))}
.dap-doc-param{flex:none;width:150px;max-width:38%;display:flex;flex-direction:column;gap:1px;min-width:0}
.dap-doc-param-name{color:var(--dap-accent,#3b6ef6);font:11.5px ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:600;word-break:break-all}
.dap-doc-param-type{color:var(--dsw-alias-label-tertiary,#8a919c);font:10.5px ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all}
.dap-doc-desc{flex:1;min-width:0;font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary,#59606b);white-space:pre-wrap;word-break:break-word}
.dap-doc-default{margin-top:2px;font-size:10.5px;color:var(--dsw-alias-label-tertiary,#8a919c)}
.dap-doc-req{flex:none;font-size:10.5px;color:var(--dsw-alias-label-tertiary,#8a919c);white-space:nowrap;padding-top:1px}
.dap-doc-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dap-doc-pre{max-height:260px}
.dap-doc-response-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dap-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:320;padding:8px 14px;border-radius:9px;background:rgba(31,35,40,.92);color:#fff;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.22);max-width:80vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dap-toast.dap-toast-error{background:#c5343a}
.dap-spinner{width:16px;height:16px;border:2px solid rgba(59,110,246,.2);border-top-color:var(--dap-accent,#3b6ef6);border-radius:50%;animation:dap-spin .8s linear infinite;flex:none}
@keyframes dap-spin{to{transform:rotate(360deg)}}
@media (max-width:640px){
  .dap-sidebar{width:210px}
  .dap-cases-layout{flex-direction:column}
  .dap-cases-side{width:100%;max-height:130px;border-right:0;border-bottom:1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.08))}
}
`;

    // ── shared pure helpers ──────────────────────────────────────────────
    const uid = (prefix) => prefix + "_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
    const cloneRows = (rows) => (Array.isArray(rows) ? rows : []).map((row) => {
      const out = {
        key: String(row && row.key != null ? row.key : ""),
        value: String(row && row.value != null ? row.value : ""),
        enabled: !(row && row.enabled === false),
      };
      if (row && typeof row.type === "string" && row.type !== "") out.type = row.type;
      if (row && typeof row.required === "boolean") out.required = row.required;
      if (row && typeof row.description === "string" && row.description !== "") out.description = row.description;
      return out;
    });
    const mergeRowMeta = (rows, referenceRows) => {
      const metaByKey = new Map();
      for (const ref of Array.isArray(referenceRows) ? referenceRows : []) {
        const key = String(ref && ref.key != null ? ref.key : "").trim();
        if (key !== "") metaByKey.set(key.toLowerCase(), ref);
      }
      return cloneRows(rows).map((row) => {
        const ref = metaByKey.get(row.key.trim().toLowerCase());
        if (!ref) return row;
        if (!row.type && typeof ref.type === "string" && ref.type !== "") row.type = ref.type;
        if (row.required === undefined && typeof ref.required === "boolean") row.required = ref.required;
        if (!row.description && typeof ref.description === "string" && ref.description !== "") row.description = ref.description;
        return row;
      });
    };
    const extractPathParamNames = (path) => {
      const names = [];
      const seen = new Set();
      const re = /\{([A-Za-z_][A-Za-z0-9_.-]*)\}/g;
      let match;
      while ((match = re.exec(String(path || ""))) !== null) {
        if (!seen.has(match[1])) { seen.add(match[1]); names.push(match[1]); }
      }
      return names;
    };
    const syncPathParams = (path, existingRows) => {
      const tokens = extractPathParamNames(path);
      if (tokens.length === 0) return Array.isArray(existingRows) ? existingRows : [];
      const existing = cloneRows(existingRows);
      const byKey = new Map(existing.map((row) => [row.key, row]));
      let changed = false;
      for (const name of tokens) {
        if (!byKey.has(name)) {
          const row = { key: name, value: "", enabled: true, required: true };
          existing.push(row);
          byKey.set(name, row);
          changed = true;
        }
      }
      return changed ? existing : (Array.isArray(existingRows) ? existingRows : existing);
    };
    const emptyCollection = () => ({ version: 1, folders: [], interfaces: [], cases: [] });
    const readJsonStorage = (key, fallback) => {
      try {
        const raw = window.localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch { return fallback; }
    };
    const writeJsonStorage = (key, value) => {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch {}
    };
    const tabsStorageKey = (cwd) => {
      const text = String(cwd || "");
      let hash = 2166136261;
      for (let i = 0; i < text.length; i += 1) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      return TABS_KEY_PREFIX + (hash >>> 0).toString(36);
    };
    const previewTemplate = (text, envRow, runtimeVars) => {
      const raw = String(text == null ? "" : text);
      if (!/\{\{\s*[A-Za-z_][A-Za-z0-9_.-]*\s*\}\}/.test(raw)) return undefined;
      const map = new Map();
      if (envRow && Array.isArray(envRow.variables)) {
        for (const v of envRow.variables) {
          if (v && typeof v.key === "string") map.set(v.key, v.value == null ? "" : String(v.value));
        }
      }
      if (runtimeVars && typeof runtimeVars === "object") {
        for (const [k, v] of Object.entries(runtimeVars)) {
          if (v !== undefined && v !== null) map.set(k, String(v));
        }
      }
      return raw.replace(/\{\{\s*([A-Za-z_][A-Za-z0-9_.-]*)\s*\}\}/g, (match, name) => (
        map.has(name) ? map.get(name) : "<" + name + ": undefined>"
      ));
    };
    const readHistory = () => {
      const rows = readJsonStorage(HISTORY_KEY, []);
      return Array.isArray(rows) ? rows.filter((row) => row && typeof row === "object") : [];
    };
    const displayValue = (value) => {
      if (value === undefined) return "";
      if (typeof value === "string") return value;
      if (typeof value === "object" && value !== null) return JSON.stringify(value);
      return String(value);
    };

    function jsonPathGet(root, path) {
      let text = String(path == null ? "" : path).trim();
      if (text === "") return { ok: false };
      if (text.startsWith("$")) text = text.slice(1);
      if (text.startsWith(".")) text = text.slice(1);
      if (text === "") return { ok: true, value: root };
      const tokens = [];
      let i = 0;
      while (i < text.length) {
        if (text[i] === ".") { i += 1; continue; }
        if (text[i] === "[") {
          const end = text.indexOf("]", i);
          if (end === -1) return { ok: false };
          const inner = text.slice(i + 1, end).trim();
          if ((inner.startsWith('"') && inner.endsWith('"')) || (inner.startsWith("'") && inner.endsWith("'"))) tokens.push({ key: inner.slice(1, -1) });
          else if (/^-?\d+$/.test(inner)) tokens.push({ index: Number(inner) });
          else tokens.push({ key: inner });
          i = end + 1;
          continue;
        }
        let end = i;
        while (end < text.length && text[end] !== "." && text[end] !== "[") end += 1;
        const key = text.slice(i, end).trim();
        if (key !== "") tokens.push({ key });
        i = end;
      }
      let current = root;
      for (const token of tokens) {
        if (current === null || current === undefined) return { ok: false };
        if (token.index !== undefined) {
          if (!Array.isArray(current)) return { ok: false };
          current = current[token.index];
        } else {
          if (typeof current !== "object" || !Object.prototype.hasOwnProperty.call(current, token.key)) return { ok: false };
          current = current[token.key];
        }
      }
      return { ok: true, value: current };
    }

    function evaluateAssertions(assertions, response) {
      let parsed;
      let parsedOk = false;
      try { parsed = JSON.parse(response.body); parsedOk = true; } catch {}
      const headers = Array.isArray(response.headers) ? response.headers : [];
      return (Array.isArray(assertions) ? assertions : []).map((assertion) => {
        const type = assertion && assertion.type;
        const op = assertion && assertion.op;
        let actual;
        let present = true;
        if (type === "status") actual = response.status;
        else if (type === "responseTime") actual = response.durationMs;
        else if (type === "header") {
          const wanted = String(assertion.path || "").toLowerCase();
          const values = headers.filter((pair) => String(pair[0]).toLowerCase() === wanted).map((pair) => pair[1]);
          actual = values.length ? values.join(", ") : "";
          present = values.length > 0;
        } else if (type === "jsonPath") {
          if (!parsedOk) { actual = ""; present = false; } else {
            const got = jsonPathGet(parsed, assertion.path);
            actual = got.ok ? got.value : "";
            present = got.ok && got.value !== undefined && got.value !== null;
          }
        }
        let pass = false;
        if (op === "exists") pass = present;
        else if (type === "status" || type === "responseTime") {
          pass = op === "lt" ? Number(actual) < Number(assertion.value) : Number(actual) === Number(assertion.value);
        } else {
          const actualText = displayValue(actual);
          const expectedText = String(assertion.value == null ? "" : assertion.value);
          if (op === "contains") pass = present && actualText.indexOf(expectedText) >= 0;
          else if (op === "lt") pass = present && Number(actual) < Number(assertion.value);
          else pass = present && (actualText === expectedText || (typeof actual === "number" && Number(expectedText) === actual));
        }
        return { assertion, pass, actual: displayValue(actual), expected: op === "exists" ? "" : displayValue(assertion.value) };
      });
    }

    function extractVariables(extract, response, target) {
      let parsed;
      try { parsed = JSON.parse(response.body); } catch { return {}; }
      const out = {};
      for (const item of Array.isArray(extract) ? extract : []) {
        if (!item || typeof item.name !== "string" || item.name === "") continue;
        const got = jsonPathGet(parsed, item.path);
        if (!got.ok || got.value === undefined || got.value === null) continue;
        const value = displayValue(got.value);
        target[item.name] = value;
        out[item.name] = value;
      }
      return out;
    }

    function mergeKvRows(base, extra) {
      const map = new Map();
      const add = (row) => {
        if (!row || typeof row !== "object") return;
        const key = String(row.key == null ? "" : row.key).trim();
        if (key === "") return;
        map.set(key.toLowerCase(), { key, value: String(row.value == null ? "" : row.value), enabled: row.enabled !== false });
      };
      for (const row of Array.isArray(base) ? base : []) add(row);
      for (const row of Array.isArray(extra) ? extra : []) add(row);
      return [...map.values()];
    }

    function buildRequestPayload(draft, environmentId, overrides, variables, cwd) {
      const hasOverrides = overrides !== null && overrides !== undefined && typeof overrides === "object";
      const ov = hasOverrides ? overrides : null;
      const baseBody = draft && draft.body ? draft.body : { mode: "none", content: "" };
      const body = ov && ov.body && typeof ov.body === "object" ? ov.body : baseBody;
      const mode = body.mode || "none";
      const pickRows = (field) => (
        ov && Array.isArray(ov[field])
          ? cloneRows(ov[field])
          : mergeKvRows(draft[field], null)
      );
      return {
        cwd,
        environmentId: environmentId || "",
        method: draft.method || "GET",
        path: draft.path || "",
        headers: pickRows("headers"),
        query: pickRows("query"),
        pathParams: pickRows("pathParams"),
        body: { mode, content: mode === "none" ? "" : String(body.content || "") },
        variables: { ...(variables || {}) },
      };
    }

    const candidateKey = (c) => [c.existingId || "", c.method, c.path].join("|");
    const paramSummary = (c) => {
      const params = (c && c.params) || {};
      const parts = [];
      const p = (params.path || []).map((item) => item.name).filter(Boolean);
      const q = (params.query || []).map((item) => item.name).filter(Boolean);
      const h = (params.headers || []).map((item) => item.name).filter(Boolean);
      if (p.length) parts.push("path: " + p.join(", "));
      if (q.length) parts.push("query: " + q.join(", "));
      if (h.length) parts.push("header: " + h.join(", "));
      if (params.bodyType) parts.push("body: " + params.bodyType);
      return parts.join(" · ");
    };

    const moduleOfItem = (item) => String((item && item.module) || "").trim();
    const controllerKeyOf = (item) => {
      const controller = (item && (item.controller || (item.source && item.source.controller))) || "__ungrouped__";
      const mod = moduleOfItem(item);
      return mod !== "" ? mod + "\0" + controller : controller;
    };
    const controllerLabelOf = (item) => {
      const controller = (item && (item.controller || (item.source && item.source.controller))) || "";
      const comment = String((item && item.controllerComment) || "").trim();
      if (comment !== "" && /[\u3400-\u9fff]/.test(comment)) {
        const trimmed = comment.replace(/\s*Controller\s*$/i, "").trim();
        return trimmed || comment;
      }
      return controller || comment || "未分组";
    };

    const ICONS = {
      grip: "M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01",
      search: "M7 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm4.2-1.2L14 13.8",
      plus: "M8 3.2v9.6M3.2 8h9.6",
      x: "M4 4l8 8M12 4l-8 8",
      send: "M2.5 8 13.5 2.5 10.5 13.5 7.5 9.3 2.5 8Z",
      save: "M3 2.5h7.2L13 5.3v8.2H3V2.5ZM5.3 2.5v3.8h5V2.5M5.3 13.5V9h5.4v4.5",
      trash: "M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 9h5.8l.6-9M6.5 7v4.5M9.5 7v4.5",
      refresh: "M13.2 8a5.2 5.2 0 1 1-1.5-3.7M13.2 2.6v3.2h-3.2",
      eye: "M1.6 8S4 4.2 8 4.2 14.4 8 14.4 8 12 11.8 8 11.8 1.6 8 1.6 8Zm6.4 1.8a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z",
      eyeOff: "M2.2 2.2l11.6 11.6M6.4 4.3c.5-.1 1-.2 1.6-.2 4 0 6.4 3.9 6.4 3.9a11 11 0 0 1-2 2.4M9.7 11.7c-.5.1-1.1.2-1.7.2-4 0-6.4-3.9-6.4-3.9a11 11 0 0 1 2.3-2.7",
      chevronRight: "M6 3.4 10.5 8 6 12.6",
      chevronDown: "M3.4 6 8 10.6 12.6 6",
      chevronsUp: "M4.5 7.5 8 4l3.5 3.5M4.5 11.5 8 8l3.5 3.5",
      chevronsDown: "M4.5 4.5 8 8l3.5-3.5M4.5 8.5 8 12l3.5-3.5",
      settings: "M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM13 8l-.9-.5.1-1-.9-1.6-1 .2-.8-.5-.2-1h-2l-.2 1-.8.5-1-.2-.9 1.6.1 1L3 8l.9.5-.1 1 .9 1.6 1-.2.8.5.2 1h2l.2-1 .8-.5 1 .2.9-1.6-.1-1L13 8Z",
      copy: "M5.5 5.5h7v8h-7v-8ZM3.5 10.5v-8h7",
      sparkles: "M8 2.4 9.4 6 13 7.5 9.4 9 8 12.6 6.6 9 3 7.5 6.6 6 8 2.4ZM12.6 10.4l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z",
      folder: "M2 4h4.5l1.5 1.5H14v7.5H2V4Z",
      upload: "M8 10.5V2.8M5 5.6 8 2.6l3 3M2.8 11.2v1.6a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.6",
      download: "M8 2.8v7.7M5 7.6 8 10.6l3-3M2.8 11.2v1.6a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.6",
      stop: "M4.5 4.5h7v7h-7v-7Z",
      endpoint: "M2.5 4.5h11v7h-11v-7ZM2.5 7.5h11M4.5 6h.6M6.2 6h.6",
      refresh2: "M4 6a4.2 4.2 0 0 1 7.3-1.5M12 6V3.5M12 10a4.2 4.2 0 0 1-7.3 1.5M4 10v2.5",
    };
    function Icon({ name, size }) {
      const s = size || 14;
      return h("svg", {
        width: s, height: s, viewBox: "0 0 16 16", fill: "none",
        stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round",
        "aria-hidden": true,
      }, h("path", { d: ICONS[name] || ICONS.endpoint }));
    }

    const makeBus = (initial) => {
      let value = initial;
      const listeners = new Set();
      return {
        getSnapshot: () => value,
        set: (next) => {
          value = typeof next === "function" ? next(value) : next;
          for (const fn of listeners) { try { fn(); } catch {} }
        },
        subscribe: (fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
      };
    };
    const useBus = (bus) => {
      const [value, setValue] = React.useState(bus.getSnapshot);
      React.useEffect(() => bus.subscribe(() => setValue(bus.getSnapshot())), [bus]);
      return value;
    };

    class ApiError extends Error {
      constructor(code, meta) {
        super(code || "request-failed");
        this.code = code || "request-failed";
        if (meta && typeof meta === "object") {
          if (meta.variable) this.variable = meta.variable;
          if (meta.detail) this.detail = meta.detail;
          if (meta.causeCode) this.causeCode = meta.causeCode;
          if (meta.target) this.target = meta.target;
        } else if (meta) {
          this.variable = meta;
        }
      }
    }

    function createClient() {
      async function post(path, body, signal) {
        let response;
        try {
          response = await fetch(API + path, {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json", accept: "application/json" },
            body: JSON.stringify(body || {}),
            ...(signal ? { signal } : {}),
          });
        } catch (error) {
          if (error && error.name === "AbortError") throw error;
          const detail = error && error.message ? String(error.message) : String(error || "");
          throw new ApiError("request-failed", { detail: detail || "network error", target: "POST " + API + path });
        }
        const value = await response.json().catch(() => undefined);
        if (!response.ok) {
          throw new ApiError((value && value.error) || ("HTTP " + response.status), {
            variable: value && value.variable,
            detail: value && value.detail,
            causeCode: value && value.causeCode,
            target: value && value.target,
          });
        }
        if (value === undefined) throw new ApiError("invalid-response", { detail: "Empty or non-JSON response", target: "POST " + API + path });
        return value;
      }
      return {
        config: (cwd) => post("/config", { cwd }),
        collection: (cwd) => post("/collection", { cwd }),
        saveCollection: (cwd, collection, expectedRevision) => post("/collection/save", { cwd, collection, ...(typeof expectedRevision === "string" ? { expectedRevision } : {}) }),
        merge: (cwd, candidates, expectedRevision) => post("/collection/merge", { cwd, candidates, ...(typeof expectedRevision === "string" ? { expectedRevision } : {}) }),
        detect: (cwd) => post("/detect", { cwd }),
        parseImport: (cwd, content) => post("/import/parse", { cwd, content }),
        visibility: (cwd, updates, expectedRevision) => post("/visibility", { cwd, updates, ...(typeof expectedRevision === "string" ? { expectedRevision } : {}) }),
        environments: (cwd) => post("/environments", { cwd }),
        saveEnvironments: (cwd, environments, expectedRevision) => post("/environments/save", { cwd, environments, ...(typeof expectedRevision === "string" ? { expectedRevision } : {}) }),
        environmentsLocal: (cwd) => post("/environments/local", { cwd }),
        saveEnvironmentsLocal: (cwd, environments, expectedRevision) => post("/environments/local/save", { cwd, environments, ...(typeof expectedRevision === "string" ? { expectedRevision } : {}) }),
        request: (cwd, payload, signal) => post("/request", { cwd, ...(payload || {}) }, signal),
      };
    }

    function apply(ctx) {
      let disposed = false;
      ctx.effect(() => () => { disposed = true; });

      const localeService = () => { try { return ctx.get("locale") || ctx.locale; } catch { return undefined; } };
      const langOf = () => {
        try {
          const loc = localeService();
          const snap = loc && loc.getSnapshot ? loc.getSnapshot() : undefined;
          const id = snap && (snap.id || snap.locale || snap.language);
          if (typeof id === "string" && id.indexOf("zh") === 0) return "zh";
          if (typeof id === "string" && id.indexOf("en") === 0) return "en";
        } catch {}
        try { if (String(window.navigator.language || "").indexOf("zh") === 0) return "zh"; } catch {}
        return "zh";
      };
      const langBus = makeBus(langOf());
      const loc = localeService();
      if (loc && typeof loc.subscribe === "function") ctx.effect(() => loc.subscribe(() => langBus.set(langOf())));
      const translate = (lang, key, vars) => {
        let text = (I18N[lang] || I18N.zh)[key] ?? I18N.en[key] ?? key;
        if (vars !== undefined) {
          for (const k of Object.keys(vars)) text = text.split("{" + k + "}").join(String(vars[k]));
        }
        return text;
      };
      const useT = () => {
        const lang = useBus(langBus);
        return React.useCallback((key, vars) => translate(lang, key, vars), [lang]);
      };

      const sidebarOf = () => { try { return ctx.get("sidebarRight") || ctx.sidebarRight; } catch { return undefined; } };
      const editorCwd = () => {
        try {
          const probe = window.__dshIdeaRoot;
          return typeof probe === "function" ? String(probe() || "") : "";
        } catch { return ""; }
      };
      const sessionCwd = () => {
        try {
          const sidebar = sidebarOf();
          const mounted = sidebar && sidebar.mounted;
          const sessionId = mounted && typeof mounted.getSnapshot === "function" ? mounted.getSnapshot() : undefined;
          if (typeof sessionId !== "string" || sessionId === "") return "";
          const sessions = ctx.get("sessions");
          const snap = sessions && sessions.list && typeof sessions.list.getSnapshot === "function" ? sessions.list.getSnapshot() : undefined;
          const entry = snap && snap.byId ? snap.byId[sessionId] : undefined;
          return entry && typeof entry.cwd === "string" ? entry.cwd : "";
        } catch { return ""; }
      };
      let panelCwd = "";
      const workspaceCwd = () => editorCwd() || sessionCwd() || panelCwd;

      const composerSessionId = () => {
        try {
          const ui = ctx.get("uiSession");
          const source = ui && ui.adapter ? ui.adapter.current : undefined;
          if (source && typeof source.getSnapshot === "function") {
            const snap = source.getSnapshot();
            const key = snap && snap.key;
            if (typeof key === "string" && key !== "") return key;
          }
        } catch {}
        try {
          const sidebar = sidebarOf();
          const mounted = sidebar && sidebar.mounted;
          const id = mounted && typeof mounted.getSnapshot === "function" ? mounted.getSnapshot() : undefined;
          if (typeof id === "string" && id !== "") return id;
        } catch {}
        try {
          const sessions = ctx.get("sessions");
          const snap = sessions && sessions.list && typeof sessions.list.getSnapshot === "function" ? sessions.list.getSnapshot() : undefined;
          const rows = snap && snap.byId ? Object.values(snap.byId) : [];
          for (const row of rows) if (row && row.id && row.retainedBy && row.retainedBy.mainView) return row.id;
        } catch {}
        return "";
      };
      const insertComposerPrompt = (text) => {
        const value = String(text || "");
        if (value === "") return false;
        const sessionId = composerSessionId();
        if (sessionId !== "") {
          let shell;
          try {
            const conversation = ctx.get("conversation");
            const input = conversation && conversation.input;
            if (input && typeof input.shell === "function") shell = input.shell(sessionId);
          } catch {}
          if (shell && typeof shell.insertText === "function" && shell.state && typeof shell.state.getSnapshot === "function") {
            try {
              const snap = shell.state.getSnapshot();
              const draft = typeof snap.draft === "string" ? snap.draft : "";
              const prefix = draft === "" || /\s$/.test(draft) ? "" : "\n";
              shell.insertText(prefix + value, { start: draft.length, end: draft.length, draftRev: snap.draftRev });
              if (typeof shell.focus === "function") shell.focus();
              return true;
            } catch {}
          }
        }
        try {
          const root = document.querySelector("[data-composer-input]");
          if (!root) return false;
          const target = root.matches && root.matches("textarea, input")
            ? root
            : (root.querySelector ? root.querySelector("textarea, input, [contenteditable='true']") : null)
              || (root.isContentEditable === true ? root : null);
          if (!target) return false;
          if (typeof target.focus === "function") target.focus();
          const tag = String(target.tagName || "").toUpperCase();
          if (tag === "TEXTAREA" || tag === "INPUT") {
            const prev = String(target.value || "");
            const next = prev + (prev === "" || /\s$/.test(prev) ? "" : "\n") + value;
            const proto = tag === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
            const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
            setter.call(target, next);
            target.dispatchEvent(new Event("input", { bubbles: true }));
            try { target.setSelectionRange(next.length, next.length); } catch {}
            return true;
          }
          if (target.isContentEditable === true) {
            const sel = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(target);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
            if (document.execCommand("insertText", false, value)) return true;
          }
        } catch {}
        return false;
      };

      // ⌘3 / Ctrl+3 toggles the API panel; a second press while visible collapses
      // the right sidebar. Browsers may swallow ⌘3, so macOS also accepts ⌃3 and
      // keyup-only delivery.
      const detectMac = () => {
        try { if (window.navigator.userAgentData !== undefined && window.navigator.userAgentData.platform === "macOS") return true; } catch {}
        try { return /Macintosh|Mac OS X/i.test(window.navigator.userAgent || ""); } catch {}
        return false;
      };
      const IS_MAC = detectMac();
      const apiVisible = () => {
        const sidebar = sidebarOf();
        if (!sidebar || typeof sidebar.active !== "function") return false;
        try {
          if (typeof sidebar.isExpanded === "function" && sidebar.isExpanded() !== true) return false;
          const active = sidebar.active();
          return !!(active && (active.kind === TAB_KIND || active.id === PLUGIN_ID));
        } catch { return false; }
      };
      const openApiPanel = () => {
        const sidebar = sidebarOf();
        if (!sidebar || typeof sidebar.openTab !== "function") return false;
        try {
          if (typeof sidebar.isExpanded === "function" && sidebar.isExpanded() !== true) sidebar.toggleExpanded();
          sidebar.openTab(TAB_KIND);
          return true;
        } catch { return false; }
      };
      const closeApiPanel = () => {
        const sidebar = sidebarOf();
        if (!sidebar || typeof sidebar.close !== "function") return false;
        try {
          const active = typeof sidebar.active === "function" ? sidebar.active() : undefined;
          const record = active && (active.kind === TAB_KIND || active.id === PLUGIN_ID) ? active : undefined;
          if (record) { sidebar.close(record.id); return true; }
          let sessionId;
          const mounted = sidebar.mounted;
          if (mounted && typeof mounted.getSnapshot === "function") sessionId = mounted.getSnapshot();
          if (typeof sessionId === "string" && sessionId !== "" && typeof sidebar.tabsIn === "function") {
            const rows = sidebar.tabsIn(sessionId);
            if (Array.isArray(rows)) {
              let closed = false;
              for (const row of rows) {
                if (row && (row.kind === TAB_KIND || row.id === PLUGIN_ID)) {
                  try { sidebar.close(row.id); closed = true; } catch {}
                }
              }
              if (closed) return true;
            }
          }
          return false;
        } catch { return false; }
      };
      const collapseSidebar = () => {
        const sidebar = sidebarOf();
        if (!sidebar || typeof sidebar.toggleExpanded !== "function") return false;
        try {
          if (typeof sidebar.isExpanded === "function" && sidebar.isExpanded() !== true) return false;
          sidebar.toggleExpanded();
          return true;
        } catch { return false; }
      };
      const toggleApiPanel = () => {
        if (apiVisible()) {
          if (collapseSidebar()) return false;
          closeApiPanel();
          return false;
        }
        openApiPanel();
        return true;
      };
      const isThreeEvent = (event) => event.code === "Digit3" || event.code === "Numpad3" || event.key === "3";
      const apiToggleHeld = (event) => {
        if (!event || event.altKey || event.shiftKey) return false;
        if (!isThreeEvent(event)) return false;
        if (IS_MAC) return (event.metaKey === true && event.ctrlKey !== true) || (event.ctrlKey === true && event.metaKey !== true);
        return event.ctrlKey === true && event.metaKey !== true;
      };
      let sawToggleDown = false;
      const onApiKeyDown = (event) => {
        if (window.__dshShortcutCapture === true) return;
        if (event.isComposing === true || event.keyCode === 229) return;
        if (!apiToggleHeld(event)) return;
        event.preventDefault();
        if (typeof event.stopPropagation === "function") event.stopPropagation();
        if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
        if (event.repeat === true) return;
        sawToggleDown = true;
        toggleApiPanel();
      };
      const onApiKeyUp = (event) => {
        if (window.__dshShortcutCapture === true) return;
        if (!apiToggleHeld(event)) return;
        if (sawToggleDown) { sawToggleDown = false; return; }
        toggleApiPanel();
      };
      const onApiBlur = () => { sawToggleDown = false; };
      window.addEventListener("keydown", onApiKeyDown, true);
      window.addEventListener("keyup", onApiKeyUp, true);
      window.addEventListener("blur", onApiBlur);
      window.__dshApiPanel = { open: openApiPanel, toggle: toggleApiPanel, close: closeApiPanel };
      ctx.effect(() => () => {
        window.removeEventListener("keydown", onApiKeyDown, true);
        window.removeEventListener("keyup", onApiKeyUp, true);
        window.removeEventListener("blur", onApiBlur);
        try {
          if (window.__dshApiPanel && window.__dshApiPanel.open === openApiPanel) delete window.__dshApiPanel;
        } catch { window.__dshApiPanel = undefined; }
      });

      const styleTag = document.createElement("style");
      styleTag.dataset.plugin = "dsh-api";
      styleTag.textContent = CSS;
      document.head.appendChild(styleTag);
      ctx.effect(() => () => { if (styleTag.isConnected) styleTag.remove(); });

      const client = createClient();

      // ── primitives ──────────────────────────────────────────────────────
      const CAUSE_KEYS = {
        ECONNREFUSED: "errCauseRefused",
        ENOTFOUND: "errCauseDns",
        EAI_AGAIN: "errCauseDns",
        ECONNRESET: "errCauseReset",
        EPIPE: "errCauseReset",
        ETIMEDOUT: "errCauseTimeout",
        UND_ERR_CONNECT_TIMEOUT: "errCauseTimeout",
        UND_ERR_HEADERS_TIMEOUT: "errCauseTimeout",
        UND_ERR_BODY_TIMEOUT: "errCauseTimeout",
        EHOSTUNREACH: "errCauseHostUnreach",
        ENETUNREACH: "errCauseHostUnreach",
        CERT_HAS_EXPIRED: "errCauseTls",
        DEPTH_ZERO_SELF_SIGNED_CERT: "errCauseTls",
        SELF_SIGNED_CERT_IN_CHAIN: "errCauseTls",
        UNABLE_TO_VERIFY_LEAF_SIGNATURE: "errCauseTls",
        ERR_TLS_CERT_ALTNAME_INVALID: "errCauseTls",
      };

      const isRemoteHostSession = () => {
        try {
          const id = composerSessionId();
          if (!id) return false;
          const sessions = ctx.get("sessions");
          const live = sessions && typeof sessions.get === "function" ? sessions.get(id) : undefined;
          const face = live && live.projections && typeof live.projections.faceOf === "function"
            ? live.projections.faceOf("workingDirectoryHost")
            : undefined;
          const host = face && typeof face.getSnapshot === "function" ? face.getSnapshot() : undefined;
          return Boolean(host && typeof host === "object" && typeof host.id === "string" && host.id !== "");
        } catch { return false; }
      };
      function errorText(t, error) {
        const raw = String((error && (error.code || error.message)) || error || "");
        if ((raw === "cwd-not-workspace" || raw === "cwd-required") && isRemoteHostSession()) {
          return t("errRemoteHost");
        }
        const key = ERROR_KEYS[raw];
        let headline = key ? t(key) : raw;
        if ((raw === "missing-variable" || raw === "invalid-variable") && error && error.variable) {
          headline += ": " + error.variable;
        }
        const causeCode = error && typeof error.causeCode === "string" ? error.causeCode.trim() : "";
        const causeKey = causeCode ? CAUSE_KEYS[causeCode] : "";
        if (causeKey) headline += "：" + t(causeKey);
        const lines = [headline || t("errRequestFailed")];
        if (error && typeof error.target === "string" && error.target.trim() !== "") {
          lines.push(t("errLabelTarget") + error.target.trim());
        }
        if (error && typeof error.detail === "string" && error.detail.trim() !== "") {
          const detail = error.detail.trim();
          lines.push(t("errLabelDetail") + (causeCode && detail.indexOf(causeCode) === -1 ? "[" + causeCode + "] " : "") + detail);
        } else if (causeCode) {
          lines.push(t("errLabelDetail") + "[" + causeCode + "]");
        }
        return lines.join("\n");
      }

      const isEditableTarget = (node) => {
        if (!node || typeof node !== "object") return false;
        const tag = String(node.tagName || "").toUpperCase();
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
        if (node.isContentEditable) return true;
        return typeof node.closest === "function" && Boolean(node.closest("input,textarea,select,[contenteditable=''],[contenteditable='true'],.dap-overlay"));
      };

      function pickStepId(ids, currentId, delta) {
        if (!Array.isArray(ids) || ids.length === 0) return "";
        const idx = ids.indexOf(currentId);
        if (idx < 0) return delta >= 0 ? ids[0] : ids[ids.length - 1];
        const next = Math.max(0, Math.min(ids.length - 1, idx + delta));
        return ids[next];
      }

      function Modal({ t, title, subtitle, onClose, children, footer, narrow }) {
        React.useEffect(() => {
          const onKey = (event) => { if (event.key === "Escape") { event.stopPropagation(); if (onClose) onClose(); } };
          document.addEventListener("keydown", onKey, true);
          return () => document.removeEventListener("keydown", onKey, true);
        }, [onClose]);
        const node = h("div", {
          className: "dap-overlay",
          onMouseDown: (event) => { if (event.target === event.currentTarget && onClose) onClose(); },
        },
          h("div", { className: "dap-modal" + (narrow ? " dap-narrow" : ""), role: "dialog", "aria-modal": "true" },
            h("div", { className: "dap-modal-head" },
              h("div", { style: { flex: 1, minWidth: 0 } },
                h("div", { className: "dap-modal-title" }, title),
                subtitle ? h("div", { className: "dap-modal-sub" }, subtitle) : null
              ),
              onClose ? h("button", { type: "button", className: "dap-icon-btn", onClick: onClose, title: t("close"), "aria-label": t("close") }, h(Icon, { name: "x" })) : null
            ),
            h("div", { className: "dap-modal-body" }, children),
            footer ? h("div", { className: "dap-modal-foot" }, footer) : null
          )
        );
        return portalTo(node, document.body) || node;
      }

      function Toast({ toast, onDone }) {
        React.useEffect(() => {
          if (!toast) return undefined;
          const timer = window.setTimeout(() => onDone(), 2600);
          return () => window.clearTimeout(timer);
        }, [toast, onDone]);
        if (!toast) return null;
        return portalTo(h("div", { className: "dap-toast" + (toast.kind === "error" ? " dap-toast-error" : "") }, toast.text), document.body);
      }

      function MethodBadge({ method }) {
        return h("span", { className: "dap-method dap-m-" + String(method || "get").toLowerCase() }, method || "GET");
      }

      function KvTable({ t, rows, onChange, keyPlaceholder, valuePlaceholder, addLabel, envRow, runtimeVars }) {
        const list = Array.isArray(rows) ? rows : [];
        const update = (index, patch) => onChange(list.map((row, i) => (i === index ? { ...row, ...patch } : row)));
        const remove = (index) => onChange(list.filter((_, i) => i !== index));
        const keyCounts = new Map();
        for (const row of list) {
          if (row && row.enabled === false) continue;
          const k = String((row && row.key) || "").trim().toLowerCase();
          if (k) keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
        }
        return h("div", { className: "dap-kvtable" },
          list.length > 0 ? h("div", { className: "dap-kvhead" },
            h("span", { className: "dap-kv-en" }),
            h("span", { className: "dap-kv-k" }, t("key")),
            h("span", { className: "dap-kv-v" }, t("value")),
            h("span", { style: { width: 20, flex: "none" } })
          ) : null,
          list.map((row, index) => {
            const normKey = String(row.key || "").trim().toLowerCase();
            const isDup = row.enabled !== false && normKey !== "" && (keyCounts.get(normKey) || 0) > 1;
            const preview = previewTemplate(row.value || "", envRow, runtimeVars);
            return h("div", { className: "dap-kvrow", key: index },
              h("span", { className: "dap-kv-en" },
                h("input", {
                  type: "checkbox", checked: row.enabled !== false, title: t("enabled"), "aria-label": t("enabled"),
                  onChange: (event) => update(index, { enabled: event.target.checked }),
                })
              ),
              h("input", {
                className: "dap-input dap-kv-k" + (isDup ? " dap-input-dup" : ""),
                value: row.key || "",
                placeholder: keyPlaceholder || t("key"),
                title: isDup ? t("dupKeyWarn") : undefined,
                spellCheck: false,
                onChange: (event) => update(index, { key: event.target.value }),
              }),
              h("input", {
                className: "dap-input dap-kv-v",
                value: row.value || "",
                placeholder: valuePlaceholder || t("value"),
                title: preview !== undefined ? t("varPreview", { value: preview }) : undefined,
                spellCheck: false,
                onChange: (event) => update(index, { value: event.target.value }),
              }),
              h("button", {
                type: "button", className: "dap-icon-btn dap-sm", title: t("remove"), "aria-label": t("remove"),
                onClick: () => remove(index),
              }, h(Icon, { name: "x", size: 12 }))
            );
          }),
          h("button", { type: "button", className: "dap-addrow", onClick: () => onChange([...list, { key: "", value: "", enabled: true }]) },
            h(Icon, { name: "plus", size: 11 }), addLabel || t("addRow")
          )
        );
      }

      // ── response pane ───────────────────────────────────────────────────
      const SAFE_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "image/bmp", "image/x-icon"]);
      const PRETTY_AUTO_MAX_CHARS = 512 * 1024;
      const HISTORY_BODY_MAX_CHARS = 16 * 1024;
      const SENSITIVE_HISTORY_HEADERS = new Set([
        "authorization",
        "cookie",
        "proxy-authorization",
        "x-api-key",
        "x-auth-token",
        "x-access-token",
        "x-csrf-token",
        "x-xsrf-token",
      ]);

      function redactHistoryHeaders(rows) {
        return rows.map((row) => {
          if (!row || typeof row !== "object") return row;
          const k = String(row.key || "").trim().toLowerCase();
          return SENSITIVE_HISTORY_HEADERS.has(k) ? { ...row, value: "[redacted]" } : row;
        });
      }

      function sanitizeHistoryEntry(entry) {
        if (!entry || typeof entry !== "object") return entry;
        const next = { ...entry };
        if (Array.isArray(entry.headers)) {
          next.headers = redactHistoryHeaders(entry.headers);
        }
        if (typeof entry.body === "string" && entry.body.length > HISTORY_BODY_MAX_CHARS) {
          next.body = entry.body.slice(0, HISTORY_BODY_MAX_CHARS);
          next.bodyTruncated = true;
        }
        if (entry.request && typeof entry.request === "object") {
          const req = { ...entry.request };
          if (Array.isArray(req.headers)) {
            req.headers = redactHistoryHeaders(req.headers);
          }
          if (typeof req.body === "string" && req.body.length > HISTORY_BODY_MAX_CHARS) {
            req.body = req.body.slice(0, HISTORY_BODY_MAX_CHARS);
            req.bodyTruncated = true;
          } else if (req.body && typeof req.body === "object" && typeof req.body.content === "string" && req.body.content.length > HISTORY_BODY_MAX_CHARS) {
            req.body = { ...req.body, content: req.body.content.slice(0, HISTORY_BODY_MAX_CHARS), truncated: true };
          }
          next.request = req;
        }
        if (next.response && typeof next.response.body === "string" && next.response.body.length > HISTORY_BODY_MAX_CHARS) {
          next.response = { ...next.response, body: next.response.body.slice(0, HISTORY_BODY_MAX_CHARS), truncated: true };
        }
        return next;
      }

      function ResponsePane({ t, state, onCopy }) {
        const [tab, setTab] = React.useState("body");
        const [view, setView] = React.useState("pretty");
        const [find, setFind] = React.useState("");
        const [forcePretty, setForcePretty] = React.useState(false);
        const data = state && state.data ? state.data : null;
        React.useEffect(() => { setForcePretty(false); }, [data]);
        const rawBody = data ? String(data.body == null ? "" : data.body) : "";
        const contentType = data ? String(data.contentType || "").split(";", 1)[0].trim().toLowerCase() : "";
        const prettySkipped = Boolean(data && !data.bodyBase64 && !forcePretty && rawBody.length > PRETTY_AUTO_MAX_CHARS);
        const prettyBody = React.useMemo(() => {
          if (!data || data.bodyBase64) return rawBody;
          if (!forcePretty && rawBody.length > PRETTY_AUTO_MAX_CHARS) return rawBody;
          try { return JSON.stringify(JSON.parse(rawBody), null, 2); } catch { return rawBody; }
        }, [data, rawBody, forcePretty]);
        const shownBody = view === "pretty" ? prettyBody : rawBody;
        const needle = find.trim().toLowerCase();
        const matchCount = React.useMemo(() => {
          if (needle === "" || tab !== "body" || !data || data.bodyBase64) return 0;
          const hay = shownBody.toLowerCase();
          let count = 0;
          let pos = 0;
          while ((pos = hay.indexOf(needle, pos)) >= 0) { count += 1; pos += needle.length; }
          return count;
        }, [needle, tab, data, shownBody]);
        if (!state) return h("div", { className: "dap-empty-inline" }, t("responseEmpty"));
        if (state.loading) {
          return h("div", { className: "dap-empty-inline", style: { display: "flex", alignItems: "center", gap: 8, justifyContent: "center" } },
            h("span", { className: "dap-spinner" }), t("sending")
          );
        }
        if (state.error) return h("div", { style: { padding: "10px 12px" } }, h("div", { className: "dap-error" }, state.error));
        if (!data) return h("div", { className: "dap-empty-inline" }, t("responseEmpty"));
        const tone = data.status >= 500 ? "dap-bad" : data.status >= 400 ? "dap-warn" : data.status >= 300 ? "dap-info" : "dap-ok";
        const headers = Array.isArray(data.headers) ? data.headers : [];
        const checks = Array.isArray(state.checks) ? state.checks : [];
        const extracted = state.extracted && Object.keys(state.extracted).length ? state.extracted : null;
        const isImage = Boolean(data.bodyBase64 && SAFE_IMAGE_MIMES.has(contentType));
        const downloadBinary = () => {
          if (!data.bodyBase64) return;
          try {
            const binary = window.atob(data.bodyBase64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
            const safeDownloadType = SAFE_IMAGE_MIMES.has(contentType) || contentType === "application/pdf"
              ? contentType
              : "application/octet-stream";
            const blob = new Blob([bytes], { type: safeDownloadType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "response" + (contentType === "image/png" ? ".png" : contentType === "image/jpeg" ? ".jpg" : contentType === "application/pdf" ? ".pdf" : "");
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          } catch {}
        };
        return h(React.Fragment, null,
          h("div", { className: "dap-resp-head" },
            h("span", { className: "dap-status " + tone }, String(data.status) + (data.statusText ? " " + data.statusText : "")),
            h("span", { className: "dap-hint" }, t("duration") + " " + data.durationMs + " ms"),
            h("span", { className: "dap-hint" }, t("size") + " " + data.size + " B"),
            data.truncated ? h("span", { className: "dap-badge dap-badge-changed" }, t("truncated")) : null,
            h("span", { className: "dap-spacer" }),
            h("button", { type: "button", className: "dap-subtab" + (tab === "body" ? " dap-on" : ""), style: { padding: "3px 7px", marginBottom: 0 }, onClick: () => setTab("body") }, t("responseBody")),
            h("button", { type: "button", className: "dap-subtab" + (tab === "headers" ? " dap-on" : ""), style: { padding: "3px 7px", marginBottom: 0 }, onClick: () => setTab("headers") }, t("responseHeaders") + " (" + headers.length + ")")
          ),
          tab === "body" ? h("div", { className: "dap-resp-toolbar" },
            data.bodyBase64
              ? h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: downloadBinary }, h(Icon, { name: "download", size: 12 }), t("download"))
              : h(React.Fragment, null,
                  h("input", {
                    className: "dap-resp-search",
                    value: find,
                    placeholder: t("respSearch"),
                    onChange: (e) => setFind(e.target.value),
                  }),
                  needle ? h("span", { className: "dap-hint" }, t("respMatches", { n: matchCount })) : null,
                  h("span", { className: "dap-spacer" }),
                  h("button", { type: "button", className: "dap-chip" + (view === "pretty" ? " dap-on" : ""), style: { padding: "2px 7px" }, onClick: () => setView("pretty") }, t("pretty")),
                  h("button", { type: "button", className: "dap-chip" + (view === "raw" ? " dap-on" : ""), style: { padding: "2px 7px" }, onClick: () => setView("raw") }, t("raw")),
                  h("button", { type: "button", className: "dap-icon-btn dap-sm", title: t("copy"), "aria-label": t("copy"), onClick: () => { if (onCopy) onCopy(String(data.body == null ? "" : data.body)); } }, h(Icon, { name: "copy", size: 12 }))
                )
          ) : null,
          h("div", { className: "dap-resp-body" },
            checks.length > 0 ? h("div", { className: "dap-assert-list" },
              h("div", { className: "dap-label" }, t("checksTitle")),
              checks.map((check, index) => h("div", { key: index, className: "dap-checkitem" + (check.pass ? "" : " dap-fail") },
                h("span", { className: "dap-badge " + (check.pass ? "dap-badge-pass" : "dap-badge-fail") }, check.pass ? t("pass") : t("fail")),
                h("span", null,
                  check.assertion.type + (check.assertion.path ? " " + check.assertion.path : "") + " " + check.assertion.op
                  + (check.assertion.op === "exists" ? "" : " · " + t("caseExpect") + ": " + check.expected + " · " + t("value") + ": " + check.actual)
                )
              ))
            ) : null,
            extracted ? h("div", { className: "dap-notice" }, t("extractedVars", { names: Object.keys(extracted).join(", ") })) : null,
            tab === "body" && view === "pretty" && prettySkipped
              ? h("div", { className: "dap-notice", style: { display: "flex", alignItems: "center", gap: 8 } },
                  h("span", null, t("prettyLargeNotice")),
                  h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: () => setForcePretty(true) }, t("forcePrettyBtn"))
                )
              : null,
            data.bodyBase64 ? h("div", { className: "dap-notice" }, t("binaryNotice", { size: data.size })) : null,
            isImage && tab === "body" ? h("img", { className: "dap-img-preview", src: "data:" + contentType + ";base64," + data.bodyBase64, alt: "response" }) : null,
            tab === "body"
              ? (data.bodyBase64 && shownBody === "" ? null : h("pre", { className: "dap-pre" }, shownBody))
              : h("div", { className: "dap-headers-list" },
                  headers.length === 0 ? h("div", { className: "dap-hint" }, t("noRows")) : headers.map((pair, index) => h("div", { key: index, className: "dap-header-line" },
                    h("b", null, String(pair[0])), ": " + String(pair[1])
                  ))
                )
          )
        );
      }

      // ── auto-generated docs pane ────────────────────────────────────────
      function DocsPane({ t, draft }) {
        const rowsOf = (rows) => (Array.isArray(rows) ? rows : []).filter((row) => String(row && row.key != null ? row.key : "").trim() !== "");
        const paramRow = (row, index, pathParam) => {
          const required = row.required === undefined ? !!pathParam : row.required !== false;
          const desc = String(row.description || "").trim();
          const defaultValue = row.value == null ? "" : String(row.value);
          return h("div", { key: index, className: "dap-doc-row" },
            h("div", { className: "dap-doc-param" },
              h("span", { className: "dap-doc-param-name" }, row.key),
              h("span", { className: "dap-doc-param-type" }, row.type || "string")
            ),
            h("div", { className: "dap-doc-desc" },
              desc || t("docsNoDesc"),
              defaultValue !== "" ? h("div", { className: "dap-doc-default" }, t("docsDefault") + ": " + defaultValue) : null
            ),
            h("span", { className: "dap-doc-req" }, required ? t("docsRequired") : t("docsOptional"))
          );
        };
        const pathRows = rowsOf(draft.pathParams);
        const queryRows = rowsOf(draft.query);
        const headerRows = rowsOf(draft.headers);
        const bodyMode = (draft.body && draft.body.mode) || "none";
        const bodySchema = (draft.body && draft.body.schema) || "";
        const contentType = bodyMode === "json"
          ? "application/json"
          : bodyMode === "urlencoded"
            ? "application/x-www-form-urlencoded"
            : bodyMode === "form"
              ? "multipart/form-data"
              : "text/plain";
        let bodyExample = String((draft.body && draft.body.content) || "");
        if (bodyMode === "json") {
          try { bodyExample = JSON.stringify(JSON.parse(bodyExample || "{}"), null, 2); } catch { bodyExample = bodyExample || "{}"; }
        }
        const responses = Array.isArray(draft.responses) ? draft.responses : [];
        const response = responses[0] || { status: 200 };
        let responseExample = typeof response.example === "string" && response.example !== "" ? response.example : "{}";
        try { responseExample = JSON.stringify(JSON.parse(responseExample), null, 2); } catch {}
        const noParams = pathRows.length === 0 && queryRows.length === 0 && headerRows.length === 0 && bodyMode === "none";
        const section = (label, rows, pathParam) => h("div", { className: "dap-doc-block" },
          h("div", { className: "dap-doc-sub" }, label),
          h("div", { className: "dap-doc-table" }, rows.map((row, index) => paramRow(row, index, pathParam)))
        );
        return h("div", { className: "dap-tabpane dap-docs" },
          h("div", { className: "dap-doc-hero" },
            h(MethodBadge, { method: draft.method }),
            h("code", { className: "dap-doc-path" }, draft.path || "/"),
            draft.name ? h("span", { className: "dap-hint" }, draft.name) : null
          ),
          draft.description ? h("div", { className: "dap-doc-desc-para" }, draft.description) : null,
          h("section", { className: "dap-doc-section" },
            h("div", { className: "dap-doc-h" }, t("docsRequest")),
            pathRows.length ? section(t("pathParams"), pathRows, true) : null,
            queryRows.length ? section(t("queryParams"), queryRows, false) : null,
            headerRows.length ? section(t("headers"), headerRows, false) : null,
            bodyMode !== "none" ? h("div", { className: "dap-doc-block" },
              h("div", { className: "dap-doc-sub" }, t("body") + (bodySchema ? " · " + bodySchema : "")),
              h("div", { className: "dap-doc-meta" },
                h("span", { className: "dap-badge" }, contentType),
                bodySchema ? h("span", { className: "dap-hint" }, bodySchema) : null
              ),
              h("pre", { className: "dap-pre dap-doc-pre" }, bodyExample || "{}")
            ) : null,
            noParams ? h("div", { className: "dap-empty-inline" }, t("docsNoParams")) : null
          ),
          h("section", { className: "dap-doc-section" },
            h("div", { className: "dap-doc-h" }, t("docsResponse")),
            h("div", { className: "dap-doc-block" },
              h("div", { className: "dap-doc-response-line" },
                h("span", { className: "dap-status dap-ok" }, String(response.status || 200)),
                h("span", { className: "dap-badge" }, "application/json"),
                response.schema ? h("span", { className: "dap-hint" }, response.schema) : null
              ),
              response.description ? h("div", { className: "dap-doc-desc-para" }, response.description) : null,
              h("div", { className: "dap-doc-sub" }, t("docsExample")),
              h("pre", { className: "dap-pre dap-doc-pre" }, responseExample)
            )
          )
        );
      }

      // ── detect dialog ───────────────────────────────────────────────────
      function DetectDialog({ t, mode, detect, hint, stats, environments, onScan, onImport, onClose, errorText }) {
        const candidates = Array.isArray(detect.candidates) ? detect.candidates : [];
        const [selected, setSelected] = React.useState(() => new Set());
        const [query, setQuery] = React.useState("");
        const [moduleFilter, setModuleFilter] = React.useState("ALL");
        const [onlySelected, setOnlySelected] = React.useState(false);
        const [expanded, setExpanded] = React.useState(() => new Set());
        const [createEnv, setCreateEnv] = React.useState(true);
        const [busy, setBusy] = React.useState(false);
        const [err, setErr] = React.useState("");

        React.useEffect(() => {
          if (detect.state !== "done" && detect.state !== "error") return;
          const next = new Set();
          if (mode === "merge" && detect.state === "done") {
            for (const c of Array.isArray(detect.candidates) ? detect.candidates : []) {
              if (c.status === "new") next.add(candidateKey(c));
            }
          }
          setSelected(next);
        }, [detect.state, mode]);

        const moduleOf = (c) => c.module || c.controller || "default";
        const moduleOptions = React.useMemo(() => {
          const set = new Set();
          for (const c of candidates) set.add(moduleOf(c));
          return [...set].sort();
        }, [candidates]);
        const q = query.trim().toLowerCase();
        const matched = candidates.filter((c) => {
          if (moduleFilter !== "ALL" && moduleOf(c) !== moduleFilter) return false;
          if (onlySelected && !selected.has(candidateKey(c))) return false;
          if (q === "") return true;
          return ((c.method || "") + " " + (c.path || "") + " " + (c.name || "") + " " + (c.module || "") + " " + (c.controller || "") + " " + ((c.source && c.source.file) || "")).toLowerCase().indexOf(q) >= 0;
        });
        const groupsMap = new Map();
        for (const c of matched) {
          const moduleName = moduleOf(c);
          const controller = c.controller || "Controller";
          const key = moduleName + "\0" + controller;
          if (!groupsMap.has(key)) groupsMap.set(key, { name: controller, comment: c.controllerComment || "", module: moduleName, modulePath: c.modulePath || "", items: [] });
          const group = groupsMap.get(key);
          group.items.push(c);
          if (!group.comment && c.controllerComment) group.comment = c.controllerComment;
          if (!group.modulePath && c.modulePath) group.modulePath = c.modulePath;
        }
        const groups = [...groupsMap.entries()].sort((a, b) => (
          a[1].module.localeCompare(b[1].module) || a[1].name.localeCompare(b[1].name)
        ));
        let remaining = RENDER_LIMIT;
        const shownGroups = [];
        for (const [key, info] of groups) {
          if (remaining <= 0) break;
          const shown = info.items.slice(0, remaining);
          remaining -= shown.length;
          shownGroups.push([key, shown, info]);
        }
        const shownCount = shownGroups.reduce((sum, entry) => sum + entry[1].length, 0);
        const allMatchedSelected = matched.length > 0 && matched.every((c) => selected.has(candidateKey(c)));
        const toggleOne = (key, next) => setSelected((prev) => {
          const set = new Set(prev);
          if (next) set.add(key); else set.delete(key);
          return set;
        });
        const toggleGroup = (items, next) => setSelected((prev) => {
          const set = new Set(prev);
          for (const c of items) {
            const key = candidateKey(c);
            if (next) set.add(key); else set.delete(key);
          }
          return set;
        });
        const selectAllFiltered = () => setSelected((prev) => {
          const set = new Set(prev);
          for (const c of matched) set.add(candidateKey(c));
          return set;
        });
        const clearAll = () => setSelected(new Set());
        const toggleGroupOpen = (key) => setExpanded((prev) => {
          const set = new Set(prev);
          if (set.has(key)) set.delete(key); else set.add(key);
          return set;
        });
        const allExpanded = groups.length > 0 && groups.every(([key]) => expanded.has(key));
        const toggleExpandAll = () => {
          if (allExpanded) { setExpanded(new Set()); return; }
          setExpanded(new Set(groups.map(([key]) => key)));
        };
        const selectedCandidates = candidates.filter((c) => selected.has(candidateKey(c)));
        const scanning = detect.state === "scanning";
        const showEnvOption = mode === "init" && environments.length === 0 && hint && hint.baseUrl;
        const doImport = async () => {
          if (busy || selectedCandidates.length === 0) return;
          setBusy(true);
          setErr("");
          try {
            await onImport(selectedCandidates, mode === "init" && createEnv && showEnvOption);
          } catch (error) {
            setErr(errorText(t, error));
          } finally {
            setBusy(false);
          }
        };

        const footer = h(React.Fragment, null,
          h("span", { className: "dap-hint" }, t("selectedCount", { n: selectedCandidates.length, total: candidates.length })),
          h("span", { className: "dap-spacer" }),
          onClose ? h("button", { type: "button", className: "dap-btn", onClick: onClose }, t("cancel")) : null,
          h("button", {
            type: "button", className: "dap-btn dap-btn-primary", disabled: busy || scanning || selectedCandidates.length === 0, onClick: doImport,
          }, busy ? t("saving") : t(mode === "init" ? "importSelected" : "mergeSelected", { n: selectedCandidates.length }))
        );

        return h(Modal, {
          t,
          title: mode === "init" ? t("detectTitleInit") : t("detectTitleMerge"),
          subtitle: t("detectDesc"),
          onClose: busy ? null : onClose,
          footer,
        },
          h("div", { className: "dap-detect-filters" },
            h("select", {
              className: "dap-select",
              value: moduleFilter,
              "aria-label": t("moduleAll"),
              onChange: (e) => setModuleFilter(e.target.value),
            },
              h("option", { value: "ALL" }, t("moduleAll")),
              moduleOptions.map((name) => h("option", { key: name, value: name }, name))
            ),
            h("div", { className: "dap-searchbox" },
              h(Icon, { name: "search", size: 13 }),
              h("input", { value: query, placeholder: t("search"), onChange: (e) => setQuery(e.target.value) })
            ),
            h("label", { className: "dap-check" },
              h("input", { type: "checkbox", checked: onlySelected, onChange: (e) => setOnlySelected(e.target.checked) }), t("onlySelected")
            ),
            h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", disabled: groups.length === 0, onClick: toggleExpandAll }, allExpanded ? t("collapseAll") : t("expandAll")),
            h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", disabled: matched.length === 0 || allMatchedSelected, onClick: selectAllFiltered }, t("selectAllFiltered")),
            h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", disabled: selected.size === 0, onClick: clearAll }, t("clearSelection")),
            h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", disabled: scanning, onClick: onScan },
              scanning ? t("scanning") : h(React.Fragment, null, h(Icon, { name: "refresh2", size: 12 }), t("scanAgain"))
            )
          ),
          scanning ? h("div", { className: "dap-empty-inline", style: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "28px 12px" } },
            h("span", { className: "dap-spinner" }), t("scanning")
          ) : null,
          detect.state === "error" ? h("div", { className: "dap-error" }, detect.error || t("errRequestFailed")) : null,
          stats && detect.state === "done" ? h("div", { className: "dap-hint" },
            t("scanStats", { files: stats.scannedFiles, modules: stats.modules || 0, controllers: stats.controllers, total: stats.total })
            + (stats.truncated ? " " + t("scanTruncated", { n: candidates.length }) : "")
          ) : null,
          stats && detect.state === "done" && stats.scannedFiles === 0 ? h("div", { className: "dap-notice" }, t("detectNoFiles")) : null,
          hint && hint.baseUrl ? h("div", { className: "dap-field-row" },
            h("span", { className: "dap-hint" }, t("envBaseUrl") + ": " + hint.baseUrl),
            showEnvOption ? h("label", { className: "dap-check" },
              h("input", { type: "checkbox", checked: createEnv, onChange: (e) => setCreateEnv(e.target.checked) }),
              t("createEnvDefault", { url: hint.baseUrl })
            ) : null
          ) : null,
          detect.state === "done" && candidates.length === 0 ? h("div", { className: "dap-empty-inline" },
            h("div", null, t("detectEmpty")),
            h("div", { style: { marginTop: 8, display: "flex", gap: 6, justifyContent: "center" } },
              h("button", { type: "button", className: "dap-btn dap-btn-ghost dap-btn-sm", onClick: onScan }, t("scanAgain"))
            )
          ) : null,
          detect.state === "done" && candidates.length > 0 && matched.length === 0 ? h("div", { className: "dap-empty-inline" }, t("noSelectionHint")) : null,
          detect.state === "done" && matched.length > 0 ? h(React.Fragment, null,
            h("div", { className: "dap-detect-groups" },
              shownGroups.map(([key, shown, info]) => {
                const items = info.items;
                const chosen = items.filter((c) => selected.has(candidateKey(c))).length;
                const isOpen = expanded.has(key);
                return h("div", { key, className: "dap-detect-group" },
                  h("div", { className: "dap-group-head", title: [info.modulePath, info.module, info.name].filter(Boolean).join(" / ") },
                    h("input", {
                      type: "checkbox",
                      checked: chosen === items.length && items.length > 0,
                      ref: (el) => { if (el) el.indeterminate = chosen > 0 && chosen < items.length; },
                      onChange: (e) => toggleGroup(items, e.target.checked),
                      "aria-label": info.name,
                    }),
                    h("button", {
                      type: "button",
                      style: { flex: 1, padding: 0, background: "transparent", border: 0, color: "inherit", display: "flex", alignItems: "center", gap: 4, cursor: "pointer", font: "inherit", fontWeight: 600, textAlign: "left", minWidth: 0 },
                      onClick: () => toggleGroupOpen(key),
                    },
                      h(Icon, { name: isOpen ? "chevronDown" : "chevronRight", size: 12 }),
                      h("span", { className: "dap-gname" }, info.name),
                      h("span", { className: "dap-group-comment", title: info.comment || undefined }, info.comment || ""),
                      moduleFilter === "ALL" ? h("span", { className: "dap-hint dap-group-module", title: info.module }, info.module) : null,
                      h("span", { className: "dap-count" }, (chosen > 0 ? chosen + "/" : "") + items.length)
                    )
                  ),
                  isOpen ? shown.map((c) => {
                    const key = candidateKey(c);
                    const summary = paramSummary(c);
                    return h("label", {
                      className: "dap-detect-row",
                      key,
                      title: c.source && c.source.file ? c.source.file + (c.source.line ? ":" + c.source.line : "") : undefined,
                    },
                      h("input", { type: "checkbox", checked: selected.has(key), onChange: (e) => toggleOne(key, e.target.checked) }),
                      h(MethodBadge, { method: c.method }),
                      h("div", { className: "dap-detect-main" },
                        h("div", { className: "dap-detect-line" },
                          h("span", { className: "dap-detect-path" }, c.path),
                          c.status && c.status !== "new" ? h("span", { className: "dap-badge dap-badge-" + c.status }, t(c.status === "changed" ? "statusChanged" : "statusExisting")) : null,
                          c.existingHidden ? h("span", { className: "dap-badge dap-badge-hidden" }, t("hiddenTag")) : null,
                          c.name && c.name !== (c.controller || "") + "#" + (c.handler || "") ? h("span", { className: "dap-detect-name" }, c.name) : null
                        ),
                        summary ? h("div", { className: "dap-detect-meta" }, summary) : null
                      )
                    );
                  }) : null
                );
              })
            ),
            matched.length > shownCount ? h("div", { className: "dap-hint" }, t("renderLimited", { shown: shownCount, matched: matched.length })) : null
          ) : null,
          err ? h("div", { className: "dap-error" }, err) : null
        );
      }

      // ── import dialog ───────────────────────────────────────────────────
      function ImportDialog({ t, client, cwd, environments, onImport, onClose, errorText }) {
        const [text, setText] = React.useState("");
        const [parsing, setParsing] = React.useState(false);
        const [busy, setBusy] = React.useState(false);
        const [err, setErr] = React.useState("");
        const [parsed, setParsed] = React.useState(null);
        const [selected, setSelected] = React.useState(() => new Set());
        const [createEnv, setCreateEnv] = React.useState(true);
        const fileInputRef = React.useRef(null);

        const doParse = async (raw) => {
          const content = raw === undefined ? text : raw;
          if (!String(content || "").trim()) { setErr(t("errEmptyImport")); return; }
          setParsing(true);
          setErr("");
          try {
            const res = await client.parseImport(cwd, content);
            const list = Array.isArray(res.detected) ? res.detected : [];
            setParsed({ format: res.format || "unknown", candidates: list, hint: res.baseUrlHint || null, warnings: res.warnings || [] });
            setSelected(new Set(list.map((c) => candidateKey(c))));
          } catch (error) {
            setParsed(null);
            setErr(errorText(t, error));
          } finally {
            setParsing(false);
          }
        };

        const onFileChange = async (event) => {
          const file = event.target.files && event.target.files[0];
          if (!file) return;
          try {
            const content = await file.text();
            setText(content);
            doParse(content);
          } catch {
            setErr(t("errUnsupportedFormat"));
          }
          event.target.value = "";
        };

        const candidates = parsed ? parsed.candidates : [];
        const selectedCandidates = candidates.filter((c) => selected.has(candidateKey(c)));
        const showEnvOption = environments.length === 0 && parsed && parsed.hint && parsed.hint.baseUrl;
        const doImport = async () => {
          if (busy || selectedCandidates.length === 0) return;
          setBusy(true);
          setErr("");
          try {
            await onImport(selectedCandidates, createEnv && showEnvOption, parsed ? parsed.hint : null);
          } catch (error) {
            setErr(errorText(t, error));
          } finally {
            setBusy(false);
          }
        };
        const toggle = (key, checked) => setSelected((prev) => {
          const next = new Set(prev);
          if (checked) next.add(key); else next.delete(key);
          return next;
        });

        return h(Modal, {
          t,
          title: t("importTitle"),
          subtitle: t("importDesc"),
          onClose: busy ? null : onClose,
          footer: h(React.Fragment, null,
            parsed ? h("span", { className: "dap-hint" }, t("selectedCount", { n: selectedCandidates.length, total: candidates.length })) : null,
            h("span", { className: "dap-spacer" }),
            h("button", { type: "button", className: "dap-btn", onClick: onClose }, t("cancel")),
            h("button", { type: "button", className: "dap-btn dap-btn-primary", disabled: busy || parsing || selectedCandidates.length === 0, onClick: doImport },
              busy ? t("saving") : t("importSelected", { n: selectedCandidates.length })
            )
          ),
        },
          h("div", { className: "dap-toolbar" },
            h("input", {
              ref: fileInputRef,
              type: "file",
              accept: ".json,.txt,.curl",
              style: { display: "none" },
              onChange: onFileChange,
            }),
            h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: () => fileInputRef.current && fileInputRef.current.click() },
              h(Icon, { name: "upload", size: 12 }), t("importPickFile")
            ),
            h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-primary", disabled: parsing, onClick: () => doParse() },
              parsing ? t("importParsing") : t("importParse")
            ),
            parsed ? h("span", { className: "dap-hint" }, t("importFormat", { format: parsed.format.toUpperCase(), n: candidates.length }) + (parsed.warnings.includes("truncated") ? t("importTruncated") : "")) : null
          ),
          h("textarea", {
            className: "dap-textarea",
            style: { minHeight: parsed ? 90 : 180 },
            value: text,
            placeholder: t("importPlaceholder"),
            spellCheck: false,
            onChange: (e) => setText(e.target.value),
          }),
          err ? h("div", { className: "dap-error" }, err) : null,
          showEnvOption ? h("label", { className: "dap-check" },
            h("input", { type: "checkbox", checked: createEnv, onChange: (e) => setCreateEnv(e.target.checked) }),
            t("createEnvDefault", { url: parsed.hint.baseUrl })
          ) : null,
          parsed && candidates.length > 0 ? h("div", { className: "dap-detect-groups" },
            h("div", { className: "dap-group-head" },
              h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: () => setSelected(new Set(candidates.map((c) => candidateKey(c)))) }, t("selectAllFiltered")),
              h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: () => setSelected(new Set()) }, t("clearSelection"))
            ),
            candidates.slice(0, RENDER_LIMIT).map((c) => {
              const key = candidateKey(c);
              return h("label", { key, className: "dap-detect-row" },
                h("input", { type: "checkbox", checked: selected.has(key), onChange: (e) => toggle(key, e.target.checked) }),
                h(MethodBadge, { method: c.method }),
                h("div", { className: "dap-detect-main" },
                  h("div", { className: "dap-detect-line" },
                    h("span", { className: "dap-detect-path" }, c.path),
                    c.status && c.status !== "new" ? h("span", { className: "dap-badge dap-badge-" + c.status }, t(c.status === "changed" ? "statusChanged" : "statusExisting")) : null,
                    c.name ? h("span", { className: "dap-detect-name" }, c.name) : null
                  ),
                  c.controller ? h("div", { className: "dap-detect-meta" }, c.controller) : null
                )
              );
            })
          ) : null
        );
      }

      // ── visibility dialog ───────────────────────────────────────────────
      function VisibilityDialog({ t, collection, onSave, onClose, errorText }) {
        const interfaces = collection.interfaces || [];
        const [visible, setVisible] = React.useState(() => {
          const map = {};
          for (const item of interfaces) map[item.id] = item.hidden !== true;
          return map;
        });
        const [query, setQuery] = React.useState("");
        const [busy, setBusy] = React.useState(false);
        const [err, setErr] = React.useState("");
        const q = query.trim().toLowerCase();
        const matched = interfaces.filter((item) => q === "" || ((item.name || "") + " " + (item.path || "") + " " + (item.method || "")).toLowerCase().indexOf(q) >= 0);
        const groupsMap = new Map();
        const moduleNames = new Set();
        for (const item of interfaces) {
          const mod = moduleOfItem(item);
          if (mod) moduleNames.add(mod);
        }
        const multiModule = moduleNames.size > 1;
        for (const item of matched) {
          const key = controllerKeyOf(item);
          if (!groupsMap.has(key)) groupsMap.set(key, { key, name: controllerLabelOf(item), module: moduleOfItem(item), items: [] });
          groupsMap.get(key).items.push(item);
        }
        const groups = [...groupsMap.values()].sort((a, b) => (
          (multiModule ? a.module.localeCompare(b.module) : 0) || a.name.localeCompare(b.name, "zh-Hans-CN")
        ));
        const visibleCount = interfaces.filter((item) => visible[item.id] !== false).length;
        const toggle = (id, next) => setVisible((prev) => ({ ...prev, [id]: next }));
        const save = async () => {
          if (busy) return;
          setBusy(true);
          setErr("");
          try {
            const updates = {};
            for (const item of interfaces) updates[item.id] = visible[item.id] !== false;
            await onSave(updates);
          } catch (error) {
            setErr(errorText(t, error));
          } finally {
            setBusy(false);
          }
        };
        return h(Modal, {
          t,
          title: t("visibilityTitle"),
          subtitle: t("visibilityDesc"),
          onClose: busy ? null : onClose,
          footer: h(React.Fragment, null,
            h("span", { className: "dap-hint" }, t("visibleCount", { visible: visibleCount, hidden: interfaces.length - visibleCount })),
            h("span", { className: "dap-spacer" }),
            h("button", { type: "button", className: "dap-btn", onClick: onClose }, t("cancel")),
            h("button", { type: "button", className: "dap-btn dap-btn-primary", disabled: busy, onClick: save }, busy ? t("saving") : t("saveVisibility"))
          ),
        },
          h("div", { className: "dap-detect-filters" },
            h("div", { className: "dap-searchbox" },
              h(Icon, { name: "search", size: 13 }),
              h("input", { value: query, placeholder: t("search"), onChange: (e) => setQuery(e.target.value) })
            ),
            h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: () => {
              const map = {};
              for (const item of interfaces) map[item.id] = true;
              setVisible(map);
            } }, t("revealAll"))
          ),
          groups.length === 0 ? h("div", { className: "dap-empty-inline" }, t("caseNone")) : null,
          groups.map((group) => {
            const shownCount = group.items.filter((item) => visible[item.id] !== false).length;
            return h("div", { key: group.key, className: "dap-vis-group" },
              h("div", { className: "dap-vis-head" },
                h("span", { className: "dap-gname" }, group.name),
                multiModule && group.module ? h("span", { className: "dap-hint dap-group-module", title: group.module }, group.module) : null,
                h("span", { className: "dap-spacer" }),
                h("span", { className: "dap-count" }, shownCount + "/" + group.items.length)
              ),
              group.items.map((item) => h("label", { key: item.id, className: "dap-vis-row" + (visible[item.id] === false ? " dap-off" : "") },
                h("input", { type: "checkbox", checked: visible[item.id] !== false, onChange: (e) => toggle(item.id, e.target.checked) }),
                h(MethodBadge, { method: item.method }),
                h("span", { className: "dap-vis-name" }, item.name),
                h("span", { className: "dap-vis-path" }, item.path)
              ))
            );
          }),
          err ? h("div", { className: "dap-error" }, err) : null
        );
      }

      // ── environment dialog ──────────────────────────────────────────────
      function toEditableEnv(env) {
        return {
          id: env.id,
          name: env.name || "",
          baseUrl: env.baseUrl || "",
          headers: cloneRows(env.headers),
          variables: (Array.isArray(env.variables) ? env.variables : []).map((item) => ({
            key: (item && item.key) || "",
            value: (item && typeof item.value === "string") ? item.value : "",
          })),
        };
      }

      function EnvDialog({ t, environments, client, cwd, onSave, onSaveLocal, onClose, errorText }) {
        const [scope, setScope] = React.useState("shared");
        const [sharedList, setSharedList] = React.useState(() => (environments || []).map(toEditableEnv));
        const [localList, setLocalList] = React.useState([]);
        const [localLoaded, setLocalLoaded] = React.useState(false);
        const [localLoading, setLocalLoading] = React.useState(false);
        const localRevRef = React.useRef(undefined);
        const prevCwdRef = React.useRef(cwd);
        const [selectedId, setSelectedId] = React.useState(() => (environments && environments[0] ? environments[0].id : ""));
        const [busy, setBusy] = React.useState(false);
        const [err, setErr] = React.useState("");

        const isLocal = scope === "local";
        const list = isLocal ? localList : sharedList;
        const setList = isLocal ? setLocalList : setSharedList;

        React.useEffect(() => {
          if (prevCwdRef.current === cwd) return;
          prevCwdRef.current = cwd;
          const nextShared = (environments || []).map(toEditableEnv);
          setSharedList(nextShared);
          setLocalList([]);
          setLocalLoaded(false);
          setLocalLoading(false);
          localRevRef.current = undefined;
          setErr("");
          setSelectedId(scope === "local" ? "" : (nextShared[0] ? nextShared[0].id : ""));
        }, [cwd, environments, scope]);

        React.useEffect(() => {
          if (!isLocal || localLoaded || !client || !cwd) return;
          let cancelled = false;
          setLocalLoading(true);
          setErr("");
          client.environmentsLocal(cwd)
            .then((res) => {
              if (cancelled) return;
              const items = Array.isArray(res && res.environments) ? res.environments.map(toEditableEnv) : [];
              if (res && typeof res.revision === "string") localRevRef.current = res.revision;
              setLocalList(items);
              setLocalLoaded(true);
              setSelectedId(items[0] ? items[0].id : "");
            })
            .catch((error) => {
              if (!cancelled) setErr(errorText(t, error));
            })
            .finally(() => {
              if (!cancelled) setLocalLoading(false);
            });
          return () => { cancelled = true; };
        }, [isLocal, localLoaded, client, cwd]);

        const switchScope = (nextScope) => {
          if (nextScope === scope) return;
          setScope(nextScope);
          setErr("");
          const targetList = nextScope === "local" ? localList : sharedList;
          setSelectedId(targetList[0] ? targetList[0].id : "");
        };

        const index = list.findIndex((item) => item.id === selectedId);
        const selected = index >= 0 ? list[index] : null;
        const patchEnv = (i, patch) => setList((prev) => prev.map((item, k) => (k === i ? { ...item, ...patch } : item)));
        const patchVar = (i, j, patch) => setList((prev) => prev.map((item, k) => (
          k === i ? { ...item, variables: item.variables.map((v, n) => (n === j ? { ...v, ...patch } : v)) } : item
        )));
        const addEnv = () => {
          const env = { id: uid("env"), name: "env", baseUrl: "", headers: [], variables: [] };
          setList((prev) => [...prev, env]);
          setSelectedId(env.id);
        };
        const copyFromShared = () => {
          const existingIds = new Set(localList.map((item) => item.id));
          const skeletons = sharedList
            .filter((item) => !existingIds.has(item.id))
            .map((item) => ({ id: item.id, name: item.name, baseUrl: "", headers: [], variables: [] }));
          if (skeletons.length === 0) return;
          const next = [...localList, ...skeletons];
          setLocalList(next);
          if (!selectedId && next[0]) setSelectedId(next[0].id);
        };
        const removeEnv = () => {
          if (!selected || !window.confirm(t("confirmDeleteEnv", { name: selected.name }))) return;
          const next = list.filter((item) => item.id !== selected.id);
          setList(next);
          setSelectedId(next[0] ? next[0].id : "");
        };
        const save = async () => {
          if (busy || localLoading) return;
          if (isLocal && (!localLoaded || typeof localRevRef.current !== "string")) return;
          setBusy(true);
          setErr("");
          try {
            const payload = list.map((item) => ({
              id: item.id,
              name: item.name,
              baseUrl: item.baseUrl,
              headers: item.headers.filter((row) => String(row.key || "").trim() !== ""),
              variables: item.variables
                .filter((v) => String(v.key || "").trim() !== "")
                .map((v) => ({ key: v.key, value: String(v.value || "") })),
            }));
            if (isLocal) {
              const res = await onSaveLocal(payload, localRevRef.current);
              if (res && typeof res.revision === "string") localRevRef.current = res.revision;
            } else {
              await onSave(payload);
            }
          } catch (error) {
            setErr(errorText(t, error));
          } finally {
            setBusy(false);
          }
        };
        return h(Modal, {
          t,
          title: t("envTitle"),
          subtitle: isLocal ? t("envLocalHint") : t("envDesc"),
          onClose: busy ? null : onClose,
          footer: h(React.Fragment, null,
            h("span", { className: "dap-spacer" }),
            h("button", { type: "button", className: "dap-btn", onClick: onClose }, t("cancel")),
            h("button", { type: "button", className: "dap-btn dap-btn-primary", disabled: busy || localLoading || (isLocal && !localLoaded), onClick: save }, busy ? t("saving") : t("envSave"))
          ),
        },
          h("div", { className: "dap-mode-pills", style: { marginBottom: "8px" } },
            h("button", {
              type: "button",
              className: "dap-pill" + (!isLocal ? " dap-on" : ""),
              onClick: () => switchScope("shared"),
            }, t("envScopeShared")),
            h("button", {
              type: "button",
              className: "dap-pill" + (isLocal ? " dap-on" : ""),
              onClick: () => switchScope("local"),
            }, t("envScopeLocal"))
          ),
          localLoading ? h("div", { className: "dap-empty-inline" }, t("loading")) : h(React.Fragment, null,
            h("div", { className: "dap-chips" },
              list.map((item) => h("button", {
                type: "button", key: item.id, className: "dap-chip" + (item.id === selectedId ? " dap-on" : ""),
                onClick: () => setSelectedId(item.id),
              }, item.name || item.id)),
              h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: addEnv }, h(Icon, { name: "plus", size: 12 }), t("envAdd")),
              isLocal && sharedList.length > 0
                ? h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: copyFromShared }, t("envLocalCopyFromShared"))
                : null
            ),
            !selected ? h("div", { className: "dap-empty-inline" }, t("envEmpty")) : h("div", { className: "dap-env-layout" },
              h("div", { className: "dap-field-row" },
                h("div", { className: "dap-field-col" },
                  h("label", { className: "dap-label" }, t("envName")),
                  h("input", { className: "dap-input", value: selected.name, onChange: (e) => patchEnv(index, { name: e.target.value }) })
                ),
                h("div", { className: "dap-field-col", style: { flex: "2 1 260px" } },
                  h("label", { className: "dap-label" }, t("envBaseUrl")),
                  h("input", { className: "dap-input", value: selected.baseUrl, placeholder: t("envBaseUrlPlaceholder"), spellCheck: false, onChange: (e) => patchEnv(index, { baseUrl: e.target.value }) })
                )
              ),
              h("div", { className: "dap-case-field" },
                h("div", { className: "dap-label" }, t("envHeaders")),
                h(KvTable, { t, rows: selected.headers, onChange: (rows) => patchEnv(index, { headers: rows }) })
              ),
              h("div", { className: "dap-case-field" },
                h("div", { className: "dap-label" }, t("envVars")),
                selected.variables.map((v, j) => h("div", { key: j, className: "dap-var-row" },
                  h("input", { className: "dap-input", placeholder: t("envVarKey"), value: v.key, spellCheck: false, onChange: (e) => patchVar(index, j, { key: e.target.value }) }),
                  h("input", { className: "dap-input", placeholder: t("envVarValue"), value: v.value, spellCheck: false, onChange: (e) => patchVar(index, j, { value: e.target.value }) }),
                  h("button", { type: "button", className: "dap-icon-btn dap-sm", title: t("remove"), "aria-label": t("remove"), onClick: () => patchEnv(index, { variables: selected.variables.filter((_, n) => n !== j) }) }, h(Icon, { name: "x", size: 12 }))
                )),
                h("button", { type: "button", className: "dap-addrow", onClick: () => patchEnv(index, { variables: [...selected.variables, { key: "", value: "" }] }) }, h(Icon, { name: "plus", size: 11 }), t("envAddVar"))
              ),
              h("div", null,
                h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-danger", onClick: removeEnv }, t("envDelete"))
              )
            )
          ),
          err ? h("div", { className: "dap-error" }, err) : null
        );
      }

      // ── cases pane ──────────────────────────────────────────────────────
      function CasesPane({
        t, iface, draft, collection, environments, activeEnvId, client, cwd,
        onSaveCollection, runtimeVarsRef, showToast, errorText, insertPrompt,
      }) {
        const cases = (collection.cases || []).filter((item) => item.interfaceId === iface.id);
        const [activeCaseId, setActiveCaseId] = React.useState(() => (cases[0] ? cases[0].id : ""));
        const [caseDrafts, setCaseDrafts] = React.useState({});
        const [results, setResults] = React.useState({});
        const [batch, setBatch] = React.useState({ running: false, done: 0, total: 0, results: [], summary: null });

        React.useEffect(() => {
          if (cases.length === 0) { if (activeCaseId !== "") setActiveCaseId(""); return; }
          if (!cases.some((item) => item.id === activeCaseId)) setActiveCaseId(cases[0].id);
        }, [collection, iface.id, activeCaseId]);

        React.useEffect(() => {
          setCaseDrafts((prev) => {
            const next = { ...prev };
            let changed = false;
            for (const id of Object.keys(next)) {
              if (!cases.some((item) => item.id === id)) { delete next[id]; changed = true; }
            }
            return changed ? next : prev;
          });
        }, [collection, iface.id]);

        const savedActiveCase = cases.find((item) => item.id === activeCaseId) || null;
        const caseDraft = savedActiveCase ? (caseDrafts[activeCaseId] || savedActiveCase) : null;
        const isCaseDirty = (item) => {
          const d = caseDrafts[item.id];
          return Boolean(d && JSON.stringify(d) !== JSON.stringify(item));
        };
        const caseDirty = savedActiveCase ? isCaseDirty(savedActiveCase) : false;

        const patchCase = (patch) => {
          if (!savedActiveCase) return;
          setCaseDrafts((prev) => {
            const current = prev[activeCaseId] || clone(savedActiveCase);
            return { ...prev, [activeCaseId]: { ...current, ...patch } };
          });
        };
        const patchOverrides = (patch) => {
          const base = (caseDraft && caseDraft.overrides) || { headers: [], query: [], pathParams: [], body: { mode: "none", content: "" } };
          patchCase({ overrides: { ...base, ...patch } });
        };
        const patchList = (key, index, patch) => patchCase({
          [key]: (caseDraft[key] || []).map((item, i) => (i === index ? { ...item, ...patch } : item)),
        });
        const addAssertion = () => patchCase({ assertions: [...(caseDraft.assertions || []), { type: "status", op: "eq", value: 200 }] });
        const removeAssertion = (index) => patchCase({ assertions: (caseDraft.assertions || []).filter((_, i) => i !== index) });
        const addExtract = () => patchCase({ extract: [...(caseDraft.extract || []), { name: "", path: "$." }] });
        const removeExtract = (index) => patchCase({ extract: (caseDraft.extract || []).filter((_, i) => i !== index) });

        const opsFor = (type) => {
          if (type === "status") return ["eq"];
          if (type === "responseTime") return ["lt"];
          return ["eq", "contains", "exists"];
        };
        const opLabel = (op) => t(op === "eq" ? "opEq" : op === "contains" ? "opContains" : op === "exists" ? "opExists" : "opLt");
        const typeLabel = (type) => t(type === "status" ? "assertStatus" : type === "jsonPath" ? "assertJsonPath" : type === "header" ? "assertHeader" : "assertResponseTime");

        const saveCaseObject = async (caseObj) => {
          const exists = (collection.cases || []).some((item) => item.id === caseObj.id);
          const nextCases = exists
            ? collection.cases.map((item) => (item.id === caseObj.id ? caseObj : item))
            : [...(collection.cases || []), caseObj];
          const saved = await onSaveCollection({ ...collection, cases: nextCases });
          setCaseDrafts((prev) => {
            if (!prev[caseObj.id]) return prev;
            const next = { ...prev };
            delete next[caseObj.id];
            return next;
          });
          return saved;
        };

        const saveCurrentAsCase = async () => {
          const name = window.prompt(t("caseNamePrompt"), t("caseDefaultName", { n: cases.length + 1 }));
          if (name == null) return;
          const trimmed = String(name).trim();
          if (trimmed === "") return;
          const caseObj = {
            id: uid("case"),
            interfaceId: draft.id,
            name: trimmed.slice(0, 200),
            environmentId: activeEnvId || "",
            overrides: {
              headers: cloneRows(draft.headers),
              query: cloneRows(draft.query),
              pathParams: cloneRows(draft.pathParams),
              body: { mode: (draft.body && draft.body.mode) || "none", content: (draft.body && draft.body.content) || "" },
            },
            assertions: [{ type: "status", op: "eq", value: 200 }],
            extract: [],
          };
          try {
            await saveCaseObject(caseObj);
            setActiveCaseId(caseObj.id);
            showToast(t("caseCreated"));
          } catch (error) {
            showToast(errorText(t, error), "error");
          }
        };

        const persistCase = async () => {
          if (!caseDraft || !caseDirty) return;
          try {
            await saveCaseObject(caseDraft);
            showToast(t("caseSaved"));
          } catch (error) {
            showToast(errorText(t, error), "error");
          }
        };

        const overwriteFromCurrent = async () => {
          if (!caseDraft) return;
          const next = {
            ...caseDraft,
            overrides: {
              headers: cloneRows(draft.headers),
              query: cloneRows(draft.query),
              pathParams: cloneRows(draft.pathParams),
              body: { mode: (draft.body && draft.body.mode) || "none", content: (draft.body && draft.body.content) || "" },
            },
          };
          try {
            await saveCaseObject(next);
            showToast(t("caseOverwritten"));
          } catch (error) {
            showToast(errorText(t, error), "error");
          }
        };

        const deleteCase = async (caseId, name) => {
          if (!window.confirm(t("confirmDeleteCase", { name }))) return;
          try {
            await onSaveCollection({ ...collection, cases: (collection.cases || []).filter((item) => item.id !== caseId) });
            showToast(t("caseDeleted"));
          } catch (error) {
            showToast(errorText(t, error), "error");
          }
        };

        const casesAbortRef = React.useRef(null);
        const casesMountedRef = React.useRef(true);
        const abortCasesRun = React.useCallback(() => {
          if (casesAbortRef.current) {
            try { casesAbortRef.current.abort(); } catch {}
            casesAbortRef.current = null;
          }
        }, []);
        React.useEffect(() => {
          casesMountedRef.current = true;
          return () => {
            casesMountedRef.current = false;
            abortCasesRun();
          };
        }, [abortCasesRun]);
        React.useEffect(() => {
          abortCasesRun();
          setBatch((prev) => (prev.running ? { running: false, done: 0, total: 0, results: [], summary: null } : prev));
        }, [cwd, iface.id, abortCasesRun]);

        const runCaseObject = async (caseObj, signal) => {
          const envId = caseObj.environmentId || activeEnvId;
          try {
            const payload = buildRequestPayload(draft, envId, caseObj.overrides || {}, runtimeVarsRef.current, cwd);
            const data = await client.request(cwd, payload, signal);
            if (signal && signal.aborted) return { ok: false, aborted: true, data: null, checks: [], extracted: {}, error: "" };
            const checks = evaluateAssertions(caseObj.assertions || [], data);
            const extracted = extractVariables(caseObj.extract || [], data, runtimeVarsRef.current);
            return { ok: checks.every((check) => check.pass), data, checks, extracted, error: "" };
          } catch (error) {
            if ((error && error.name === "AbortError") || (signal && signal.aborted)) {
              return { ok: false, aborted: true, data: null, checks: [], extracted: {}, error: "" };
            }
            return { ok: false, data: null, checks: [], extracted: {}, error: errorText(t, error) };
          }
        };

        const runSingle = async (caseObj) => {
          abortCasesRun();
          const ac = typeof AbortController === "function" ? new AbortController() : null;
          casesAbortRef.current = ac;
          setResults((prev) => ({ ...prev, [caseObj.id]: { running: true } }));
          const result = await runCaseObject(caseObj, ac ? ac.signal : undefined);
          if (casesAbortRef.current === ac) casesAbortRef.current = null;
          if (!casesMountedRef.current) return;
          if (result.aborted) {
            setResults((prev) => (prev[caseObj.id] && prev[caseObj.id].running
              ? { ...prev, [caseObj.id]: { ...prev[caseObj.id], running: false, aborted: true } }
              : prev));
            return;
          }
          setResults((prev) => ({ ...prev, [caseObj.id]: { running: false, ...result } }));
        };

        const runAll = async () => {
          if (batch.running || cases.length === 0) return;
          abortCasesRun();
          const ac = typeof AbortController === "function" ? new AbortController() : null;
          casesAbortRef.current = ac;
          const sig = ac ? ac.signal : undefined;
          setBatch({ running: true, done: 0, total: cases.length, results: [], summary: null });
          const out = [];
          for (let i = 0; i < cases.length; i += 1) {
            if ((sig && sig.aborted) || !casesMountedRef.current) break;
            const item = caseDrafts[cases[i].id] || cases[i];
            const result = await runCaseObject(item, sig);
            if (result.aborted || !casesMountedRef.current) break;
            out.push({ caseId: item.id, name: item.name, ...result });
            setBatch({ running: true, done: i + 1, total: cases.length, results: [...out], summary: null });
          }
          if (casesAbortRef.current === ac) casesAbortRef.current = null;
          if (!casesMountedRef.current) return;
          const pass = out.filter((item) => item.ok).length;
          setBatch({ running: false, done: out.length, total: cases.length, results: out, summary: { pass, fail: out.length - pass } });
          const map = {};
          for (const item of out) map[item.caseId] = { running: false, ...item };
          setResults((prev) => ({ ...prev, ...map }));
        };

        const singleResult = activeCaseId ? results[activeCaseId] : null;

        return h("div", { className: "dap-cases-layout" },
          h("div", { className: "dap-cases-side" },
            h("div", { className: "dap-casebar", style: { padding: "6px 8px" } },
              h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-primary", onClick: saveCurrentAsCase }, h(Icon, { name: "plus", size: 12 }), t("caseSaveCurrentShort")),
              h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", disabled: batch.running || cases.length === 0, onClick: runAll }, batch.running ? batch.done + "/" + batch.total : t("caseRunAll"))
            ),
            h("div", { className: "dap-case-list" },
              cases.length === 0 ? h("div", { className: "dap-empty-inline" }, t("caseNone")) : cases.map((item) => {
                const result = results[item.id];
                return h("button", {
                  type: "button", key: item.id, className: "dap-caseitem" + (item.id === activeCaseId ? " dap-on" : ""),
                  onClick: () => setActiveCaseId(item.id),
                },
                  h("span", null, item.name),
                  isCaseDirty(item) ? h("span", { className: "dap-dot", title: t("caseUnsaved") }) : null,
                  result && !result.running && !result.aborted ? h("span", { className: "dap-badge " + (result.ok ? "dap-badge-pass" : "dap-badge-fail") }, result.ok ? t("pass") : t("fail")) : null,
                  result && result.running ? h("span", { className: "dap-spinner", style: { width: 10, height: 10 } }) : null
                );
              })
            )
          ),
          h("div", { className: "dap-cases-main" },
            h("div", { className: "dap-casebar" },
              h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: saveCurrentAsCase }, h(Icon, { name: "plus", size: 12 }), t("caseSaveCurrent")),
              h("span", { className: "dap-spacer" }),
              batch.summary ? h("span", { className: "dap-badge " + (batch.summary.fail === 0 ? "dap-badge-pass" : "dap-badge-fail") }, t("runSummary", batch.summary)) : null,
              cases.length > 0 ? h("button", {
                type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost",
                onClick: () => {
                  insertPrompt(t("aiCasesPrompt", { name: draft.name, method: draft.method, path: draft.path }));
                },
              }, h(Icon, { name: "sparkles", size: 12 }), t("aiCasesBtn")) : null
            ),
            h("div", { className: "dap-case-editor" },
              !caseDraft ? h("div", { className: "dap-empty-inline" },
                h("div", null, t("caseNone")),
                h("div", { style: { marginTop: 4 } }, t("caseNoneHint"))
              ) : h(React.Fragment, null,
                h("div", { className: "dap-field-row" },
                  h("div", { className: "dap-field-col", style: { flex: "2 1 220px" } },
                    h("label", { className: "dap-label" }, t("caseName")),
                    h("input", { className: "dap-input", value: caseDraft.name, onChange: (e) => patchCase({ name: e.target.value }) })
                  ),
                  h("div", { className: "dap-field-col", style: { flex: "1 1 150px" } },
                    h("label", { className: "dap-label" }, t("caseEnv")),
                    h("select", { className: "dap-select", style: { width: "100%", maxWidth: "none" }, value: caseDraft.environmentId || "", onChange: (e) => patchCase({ environmentId: e.target.value }) },
                      h("option", { value: "" }, t("caseUseActiveEnv")),
                      environments.map((env) => h("option", { key: env.id, value: env.id }, env.name))
                    )
                  )
                ),
                h("div", { className: "dap-toolbar" },
                  h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-primary", disabled: !!(singleResult && singleResult.running), onClick: () => runSingle(caseDraft) },
                    singleResult && singleResult.running ? t("running") : h(React.Fragment, null, h(Icon, { name: "send", size: 12 }), t("caseRun"))
                  ),
                  h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", disabled: !caseDirty, onClick: persistCase }, h(Icon, { name: "save", size: 12 }), t("save")),
                  caseDirty ? h("span", { className: "dap-badge dap-badge-changed" }, t("unsaved")) : null,
                  h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: overwriteFromCurrent }, t("caseOverwrite")),
                  h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-danger", onClick: () => deleteCase(caseDraft.id, caseDraft.name) }, h(Icon, { name: "trash", size: 12 }), t("caseDelete"))
                ),
                h("details", { className: "dap-case-field" },
                  h("summary", { className: "dap-label", style: { cursor: "pointer" } }, t("caseOverrides")),
                  h("div", { style: { display: "flex", flexDirection: "column", gap: 10, paddingTop: 6 } },
                    h("div", null,
                      h("div", { className: "dap-hint", style: { marginBottom: 4 } }, t("pathParams")),
                      h(KvTable, { t, rows: (caseDraft.overrides && caseDraft.overrides.pathParams) || [], onChange: (rows) => patchOverrides({ pathParams: rows }) })
                    ),
                    h("div", null,
                      h("div", { className: "dap-hint", style: { marginBottom: 4 } }, t("queryParams")),
                      h(KvTable, { t, rows: (caseDraft.overrides && caseDraft.overrides.query) || [], onChange: (rows) => patchOverrides({ query: rows }) })
                    ),
                    h("div", null,
                      h("div", { className: "dap-hint", style: { marginBottom: 4 } }, t("headers")),
                      h(KvTable, { t, rows: (caseDraft.overrides && caseDraft.overrides.headers) || [], onChange: (rows) => patchOverrides({ headers: rows }) })
                    ),
                    h("div", null,
                      h("div", { className: "dap-body-toolbar" },
                        h("span", { className: "dap-hint" }, t("bodyMode")),
                        h("div", { className: "dap-mode-pills" },
                          BODY_MODES.map((mode) => {
                            const ovBody = (caseDraft.overrides && caseDraft.overrides.body) || { mode: "none", content: "" };
                            return h("button", {
                              type: "button", key: mode, className: "dap-pill" + ((ovBody.mode || "none") === mode ? " dap-on" : ""),
                              onClick: () => patchOverrides({ body: { mode, content: ovBody.content || "" } }),
                            }, t(mode === "json" ? "bodyJson" : mode === "raw" ? "bodyRaw" : mode === "urlencoded" ? "bodyUrlencoded" : mode === "form" ? "bodyForm" : "bodyNone"));
                          })
                        )
                      ),
                      (() => {
                        const ovBody = (caseDraft.overrides && caseDraft.overrides.body) || { mode: "none", content: "" };
                        return ovBody.mode && ovBody.mode !== "none" ? h("textarea", {
                          className: "dap-textarea",
                          style: { minHeight: 80 },
                          value: ovBody.content || "",
                          placeholder: t("bodyPlaceholder"),
                          spellCheck: false,
                          onChange: (e) => patchOverrides({ body: { mode: ovBody.mode, content: e.target.value } }),
                        }) : null;
                      })()
                    )
                  )
                ),
                h("div", { className: "dap-case-field" },
                  h("div", { className: "dap-label" }, t("caseAssertions")),
                  h("div", { className: "dap-assert-list" },
                    (caseDraft.assertions || []).map((assertion, index) => {
                      const types = ["status", "jsonPath", "header", "responseTime"];
                      const ops = opsFor(assertion.type);
                      return h("div", { key: index, className: "dap-assert-row" },
                        h("select", {
                          className: "dap-select", value: assertion.type,
                          onChange: (e) => {
                            const nextType = e.target.value;
                            const nextOps = opsFor(nextType);
                            patchList("assertions", index, {
                              type: nextType,
                              op: nextOps[0],
                              path: nextType === "jsonPath" || nextType === "header" ? (assertion.path || (nextType === "header" ? "Content-Type" : "$.")) : undefined,
                              value: nextType === "status" ? (assertion.type === "status" ? assertion.value : 200) : nextType === "responseTime" ? (assertion.type === "responseTime" ? assertion.value : 800) : (assertion.value == null ? "" : assertion.value),
                            });
                          },
                        }, types.map((type) => h("option", { key: type, value: type }, typeLabel(type)))),
                        assertion.type === "jsonPath" || assertion.type === "header"
                          ? h("input", { className: "dap-input", placeholder: assertion.type === "header" ? t("caseHeaderName") : t("caseJsonPath"), value: assertion.path || "", spellCheck: false, onChange: (e) => patchList("assertions", index, { path: e.target.value }) })
                          : null,
                        h("select", { className: "dap-select", value: assertion.op, onChange: (e) => patchList("assertions", index, { op: e.target.value }) },
                          ops.map((op) => h("option", { key: op, value: op }, opLabel(op)))
                        ),
                        assertion.op !== "exists"
                          ? h("input", { className: "dap-input", placeholder: t("caseExpect"), value: assertion.value == null ? "" : String(assertion.value), onChange: (e) => patchList("assertions", index, { value: e.target.value }) })
                          : null,
                        h("button", { type: "button", className: "dap-icon-btn dap-sm", title: t("remove"), "aria-label": t("remove"), onClick: () => removeAssertion(index) }, h(Icon, { name: "x", size: 12 }))
                      );
                    })
                  ),
                  h("button", { type: "button", className: "dap-addrow", onClick: addAssertion }, h(Icon, { name: "plus", size: 11 }), t("caseAddAssertion"))
                ),
                h("div", { className: "dap-case-field" },
                  h("div", { className: "dap-label" }, t("caseExtract")),
                  h("div", { className: "dap-assert-list" },
                    (caseDraft.extract || []).map((item, index) => h("div", { key: index, className: "dap-assert-row" },
                      h("input", { className: "dap-input", placeholder: t("caseExtractName"), value: item.name || "", spellCheck: false, onChange: (e) => patchList("extract", index, { name: e.target.value }) }),
                      h("input", { className: "dap-input", placeholder: t("caseExtractPath"), value: item.path || "", spellCheck: false, onChange: (e) => patchList("extract", index, { path: e.target.value }) }),
                      h("button", { type: "button", className: "dap-icon-btn dap-sm", title: t("remove"), "aria-label": t("remove"), onClick: () => removeExtract(index) }, h(Icon, { name: "x", size: 12 }))
                    ))
                  ),
                  h("button", { type: "button", className: "dap-addrow", onClick: addExtract }, h(Icon, { name: "plus", size: 11 }), t("caseAddExtract"))
                ),
                singleResult && !singleResult.running && !singleResult.aborted ? h("div", { className: "dap-case-resp" },
                  h("div", { className: "dap-resp-head" },
                    h("span", { className: "dap-badge " + (singleResult.ok ? "dap-badge-pass" : "dap-badge-fail") }, singleResult.ok ? t("pass") : t("fail")),
                    singleResult.data ? h("span", { className: "dap-hint" }, singleResult.data.status + " · " + singleResult.data.durationMs + " ms") : null
                  ),
                  singleResult.error
                    ? h("div", { className: "dap-resp-body" }, h("div", { className: "dap-error" }, singleResult.error))
                    : h(ResponsePane, { t, state: singleResult })
                ) : null
              ),
              batch.results.length > 0 ? h("div", { className: "dap-case-field" },
                h("div", { className: "dap-label" }, t("caseRunAll")),
                h("div", { className: "dap-assert-list" },
                  batch.results.map((result, index) => h("div", { key: index, className: "dap-checkitem" + (result.ok ? "" : " dap-fail") },
                    h("span", { className: "dap-badge " + (result.ok ? "dap-badge-pass" : "dap-badge-fail") }, result.ok ? t("pass") : t("fail")),
                    h("span", null, result.name + (result.data ? " · " + result.data.status + " · " + result.data.durationMs + " ms" : "") + (result.error ? " · " + result.error : ""))
                  ))
                )
              ) : null
            )
          )
        );
      }

      // ── endpoint workspace ──────────────────────────────────────────────
      function EndpointWorkspace({
        t, iface, draft, dirty, collection, environments, activeEnvId, onSelectEnv, client, cwd,
        respState, onRespChange, abortControllersRef,
        onChange, onSave, onDelete, onToggleHidden, onSaveCollection, runtimeVarsRef,
        history, pushHistory, showToast, errorText, insertPrompt,
      }) {
        const [mainTab, setMainTab] = React.useState("debug");
        const [reqTab, setReqTab] = React.useState("params");
        const resp = respState || { loading: false, data: null, error: "" };
        const setResp = (next) => onRespChange(iface.id, next);
        const [saving, setSaving] = React.useState(false);
        const envRow = environments.find((item) => item.id === activeEnvId) || null;
        const baseUrl = envRow && envRow.baseUrl ? envRow.baseUrl : "";
        const patch = (p) => onChange({ ...draft, ...p });
        const patchPath = (nextPath) => {
          const nextParams = syncPathParams(nextPath, draft.pathParams);
          patch({ path: nextPath, pathParams: nextParams });
        };
        const bodyMode = (draft.body && draft.body.mode) || "none";
        const bodySchema = (draft.body && draft.body.schema) || "";
        const withBody = (mode, content) => ({
          mode,
          content,
          ...(mode !== "none" && bodySchema ? { schema: bodySchema } : {}),
        });
        const bodyLabel = (mode) => t(mode === "json" ? "bodyJson" : mode === "raw" ? "bodyRaw" : mode === "urlencoded" ? "bodyUrlencoded" : mode === "form" ? "bodyForm" : "bodyNone");
        const paramCount = (draft.pathParams || []).filter((r) => String(r.key || "").trim()).length + (draft.query || []).filter((r) => String(r.key || "").trim()).length;
        const headerCount = (draft.headers || []).filter((r) => String(r.key || "").trim()).length;
        const endpointHistory = history.filter((item) => !item.interfaceId || item.interfaceId === draft.id);
        const pathPreview = previewTemplate(draft.path || "", envRow, runtimeVarsRef.current);
        const bodyPreview = previewTemplate((draft.body && draft.body.content) || "", envRow, runtimeVarsRef.current);

        const cancelSend = () => {
          const ac = abortControllersRef.current[iface.id];
          if (ac) {
            try { ac.abort(); } catch {}
            delete abortControllersRef.current[iface.id];
          }
          setResp({ loading: false, data: null, error: t("requestCancelled") });
        };

        const send = async () => {
          if (resp.loading) return;
          const prevAc = abortControllersRef.current[iface.id];
          if (prevAc) { try { prevAc.abort(); } catch {} }
          const ac = new AbortController();
          abortControllersRef.current[iface.id] = ac;
          setResp({ loading: true, data: null, error: "" });
          try {
            const payload = buildRequestPayload(draft, activeEnvId, null, runtimeVarsRef.current, cwd);
            const data = await client.request(cwd, payload, ac.signal);
            if (abortControllersRef.current[iface.id] !== ac) return;
            delete abortControllersRef.current[iface.id];
            setResp({ loading: false, data, error: "" });
            pushHistory({
              interfaceId: draft.id,
              environmentId: activeEnvId || "",
              method: draft.method, path: draft.path, status: data.status, durationMs: data.durationMs, at: Date.now(),
              request: { headers: cloneRows(draft.headers), query: cloneRows(draft.query), pathParams: cloneRows(draft.pathParams), body: withBody(bodyMode, (draft.body && draft.body.content) || "") },
            });
          } catch (error) {
            if (abortControllersRef.current[iface.id] !== ac && error && error.name === "AbortError") return;
            if (abortControllersRef.current[iface.id] === ac) delete abortControllersRef.current[iface.id];
            if (error && (error.name === "AbortError" || error.code === "aborted")) {
              setResp({ loading: false, data: null, error: t("requestCancelled") });
              return;
            }
            setResp({ loading: false, data: null, error: errorText(t, error) });
          }
        };

        const save = async () => {
          if (saving || !dirty) return;
          setSaving(true);
          try { await onSave(); } finally { setSaving(false); }
        };

        const formatBody = () => {
          if (bodyMode !== "json") return;
          try {
            const pretty = JSON.stringify(JSON.parse((draft.body && draft.body.content) || ""), null, 2);
            patch({ body: withBody("json", pretty) });
          } catch {
            showToast(t("invalidJson"), "error");
          }
        };

        const copyText = (text) => {
          try {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
              navigator.clipboard.writeText(text).then(() => showToast(t("copied")), () => {});
            }
          } catch {}
        };

        const restoreHistory = (item) => {
          const req = item && item.request ? item.request : {};
          const sameEndpoint = !item.interfaceId || item.interfaceId === draft.id;
          const nextPatch = {
            headers: Array.isArray(req.headers) ? mergeRowMeta(req.headers, draft.headers) : draft.headers,
            query: Array.isArray(req.query) ? mergeRowMeta(req.query, draft.query) : draft.query,
            pathParams: Array.isArray(req.pathParams) ? mergeRowMeta(req.pathParams, draft.pathParams) : draft.pathParams,
            body: req.body && req.body.mode
              ? {
                  mode: req.body.mode,
                  content: req.body.content || "",
                  ...(req.body.mode !== "none" && (req.body.schema || bodySchema) ? { schema: req.body.schema || bodySchema } : {}),
                }
              : draft.body,
          };
          if (sameEndpoint && item && item.method) nextPatch.method = item.method;
          if (sameEndpoint && item && typeof item.path === "string" && item.path !== "") nextPatch.path = item.path;
          patch(nextPatch);
          if (item && item.environmentId && onSelectEnv && environments.some((env) => env.id === item.environmentId)) {
            onSelectEnv(item.environmentId);
          }
          setReqTab("params");
        };

        const tabPills = [
          ["params", t("tabParams") + (paramCount ? " " + paramCount : "")],
          ["headers", t("tabHeaders") + (headerCount ? " " + headerCount : "")],
          ["body", t("tabBody") + (bodyMode !== "none" ? " · " + bodyLabel(bodyMode) : "")],
        ];

        const showPathParams = (draft.pathParams || []).length > 0 || extractPathParamNames(draft.path).length > 0;
        const paramsPane = h(React.Fragment, null,
          showPathParams ? h("div", { className: "dap-form-section" },
            h("div", { className: "dap-section-head" }, h("span", { className: "dap-label" }, t("pathParams"))),
            h(KvTable, { t, rows: draft.pathParams, onChange: (rows) => patch({ pathParams: rows }), envRow, runtimeVars: runtimeVarsRef.current })
          ) : null,
          h("div", { className: "dap-form-section" },
            h("div", { className: "dap-section-head" }, h("span", { className: "dap-label" }, t("queryParams"))),
            h(KvTable, { t, rows: draft.query, onChange: (rows) => patch({ query: rows }), envRow, runtimeVars: runtimeVarsRef.current })
          )
        );

        const headersPane = h("div", { className: "dap-form-section" },
          h("div", { className: "dap-section-head" },
            h("span", { className: "dap-label" }, t("headers")),
            h("span", { className: "dap-hint" }, t("envSharedHeaders"))
          ),
          h(KvTable, { t, rows: draft.headers, onChange: (rows) => patch({ headers: rows }), envRow, runtimeVars: runtimeVarsRef.current })
        );

        const bodyPane = h("div", { className: "dap-form-section" },
          h("div", { className: "dap-body-toolbar" },
            h("span", { className: "dap-label" }, t("bodyMode")),
            h("div", { className: "dap-mode-pills" },
              BODY_MODES.map((mode) => h("button", {
                type: "button", key: mode, className: "dap-pill" + (bodyMode === mode ? " dap-on" : ""),
                onClick: () => patch({ body: withBody(mode, (draft.body && draft.body.content) || "") }),
              }, bodyLabel(mode)))
            ),
            h("span", { className: "dap-spacer" }),
            bodyMode === "json" ? h("button", { type: "button", className: "dap-btn dap-btn-sm dap-btn-ghost", onClick: formatBody }, t("formatJson")) : null
          ),
          bodyMode !== "none" ? h("textarea", {
            className: "dap-textarea",
            value: (draft.body && draft.body.content) || "",
            placeholder: bodyMode === "form" ? t("bodyFormPlaceholder") : t("bodyPlaceholder"),
            title: bodyPreview !== undefined ? t("varPreview", { value: bodyPreview }) : undefined,
            spellCheck: false,
            onChange: (e) => patch({ body: withBody(bodyMode, e.target.value) }),
          }) : h("div", { className: "dap-empty-inline" }, t("noRows"))
        );

        const debugPane = h("div", { className: "dap-split" },
          h("div", { className: "dap-subtabs" },
            tabPills.map(([key, label]) => h("button", {
              type: "button", key, className: "dap-subtab" + (reqTab === key ? " dap-on" : ""), onClick: () => setReqTab(key),
            }, label))
          ),
          h("div", { className: "dap-tabpane" }, reqTab === "params" ? paramsPane : reqTab === "headers" ? headersPane : bodyPane),
          h("div", { className: "dap-resp" },
            h(ResponsePane, { t, state: resp, onCopy: copyText })
          )
        );

        const docsPane = h(DocsPane, { t, draft });

        const casesPane = h(CasesPane, {
          t, iface, draft, collection, environments, activeEnvId, client, cwd,
          onSaveCollection, runtimeVarsRef, showToast, errorText, insertPrompt,
        });

        const isHidden = iface.hidden === true;
        const caseCount = (collection.cases || []).filter((c) => c.interfaceId === iface.id).length;

        return h("div", {
          className: "dap-endpoint",
          tabIndex: -1,
          onKeyDown: (event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
              event.preventDefault();
              if (mainTab === "debug") send();
            } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
              event.preventDefault();
              if (mainTab === "debug") save();
            }
          },
        },
          h("div", { className: "dap-requestbar" },
            h("div", { className: "dap-urlgroup" },
              h("select", {
                className: "dap-select dap-method-select",
                value: draft.method || "GET",
                onChange: (e) => patch({ method: e.target.value }),
              }, METHODS.map((method) => h("option", { key: method, value: method }, method))),
              h("span", { className: "dap-urlbase", title: baseUrl || t("noBaseUrl") }, baseUrl || t("noBaseUrl")),
              h("input", {
                className: "dap-input dap-urlpath",
                value: draft.path || "",
                placeholder: "/api/users/{id}",
                title: pathPreview !== undefined ? t("varPreview", { value: pathPreview }) : undefined,
                spellCheck: false,
                onChange: (e) => patchPath(e.target.value),
              })
            ),
            resp.loading
              ? h("button", { type: "button", className: "dap-btn dap-btn-danger", onClick: cancelSend },
                  h(Icon, { name: "stop", size: 12 }), t("cancelSend")
                )
              : h("button", { type: "button", className: "dap-btn dap-btn-primary", onClick: send, title: "⌘Enter / Ctrl+Enter" },
                  h(Icon, { name: "send", size: 13 }), t("send")
                ),
            h("button", { type: "button", className: "dap-btn dap-btn-ghost", disabled: !dirty || saving, onClick: save, title: "⌘S / Ctrl+S" },
              saving ? t("saving") : h(React.Fragment, null, h(Icon, { name: "save", size: 13 }), t("save"))
            ),
            dirty ? h("span", { className: "dap-badge dap-badge-changed" }, t("unsaved")) : null,
            h("button", {
              type: "button", className: "dap-icon-btn", title: isHidden ? t("showEndpoint") : t("hideEndpoint"), "aria-label": isHidden ? t("showEndpoint") : t("hideEndpoint"),
              onClick: () => onToggleHidden(iface),
            }, h(Icon, { name: isHidden ? "eyeOff" : "eye", size: 14 })),
            h("button", {
              type: "button", className: "dap-icon-btn", title: t("deleteEndpoint"), "aria-label": t("deleteEndpoint"),
              onClick: () => onDelete(iface),
            }, h(Icon, { name: "trash", size: 14 }))
          ),
          h("div", { className: "dap-subtabs", style: { padding: "0 8px" } },
            h("button", { type: "button", className: "dap-subtab" + (mainTab === "debug" ? " dap-on" : ""), onClick: () => setMainTab("debug") }, t("tabDebug")),
            h("button", { type: "button", className: "dap-subtab" + (mainTab === "cases" ? " dap-on" : ""), onClick: () => setMainTab("cases") },
              t("tabCases") + (caseCount ? " (" + caseCount + ")" : "")
            ),
            h("button", { type: "button", className: "dap-subtab" + (mainTab === "docs" ? " dap-on" : ""), onClick: () => setMainTab("docs") }, t("tabDocs")),
            h("span", { className: "dap-spacer" }),
            endpointHistory.length > 0 ? h("details", { style: { position: "relative", fontSize: 11, color: "var(--dsw-alias-label-secondary,#59606b)" } },
              h("summary", { style: { cursor: "pointer", listStyle: "none", padding: "2px 4px" } }, t("history") + " (" + endpointHistory.length + ")"),
              h("div", { className: "dap-scroll", style: { position: "absolute", right: 0, top: 24, zIndex: 10, width: 310, maxHeight: 240, overflow: "auto", border: "1px solid var(--dsw-alias-border-l3,rgba(0,0,0,.1))", borderRadius: 8, background: "var(--dsw-alias-bg-base,#fff)", boxShadow: "0 10px 30px rgba(0,0,0,.18)", padding: 4 } },
                endpointHistory.map((item, index) => h("button", {
                  key: index, type: "button",
                  style: { display: "flex", alignItems: "center", gap: 6, width: "100%", border: 0, background: "transparent", color: "inherit", font: "inherit", fontSize: 11, padding: "5px 6px", borderRadius: 5, cursor: "pointer", textAlign: "left" },
                  onClick: () => restoreHistory(item),
                },
                  h(MethodBadge, { method: item.method }),
                  h("span", { style: { flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: "ui-monospace,Menlo,monospace" } }, item.path || ""),
                  h("span", { className: "dap-hint" }, String(item.status || "") + " · " + String(item.durationMs || 0) + "ms")
                ))
              )
            ) : null
          ),
          mainTab === "debug" ? debugPane : mainTab === "cases" ? casesPane : docsPane
        );
      }

      const ZH_COLLATOR = typeof Intl !== "undefined" && typeof Intl.Collator === "function"
        ? new Intl.Collator("zh-Hans-CN")
        : null;
      const compareZh = (a, b) => (ZH_COLLATOR ? ZH_COLLATOR.compare(a, b) : String(a).localeCompare(String(b), "zh-Hans-CN"));

      // ── sidebar ─────────────────────────────────────────────────────────
      const Sidebar = (typeof React.memo === "function" ? React.memo : (fn) => fn)(function Sidebar({
        t, collection, activeId, dirtyIds, showHidden, onToggleShowHidden,
        onOpenEndpoint, onReorder, treeRef, onFocusRight,
      }) {
        const [query, setQuery] = React.useState("");
        const [collapsed, setCollapsed] = React.useState(() => {
          const saved = readJsonStorage(COLLAPSED_KEY, []);
          return new Set(Array.isArray(saved) ? saved : []);
        });
        const [dragId, setDragId] = React.useState("");
        const [dropTarget, setDropTarget] = React.useState(null);
        const pendingFocusIdRef = React.useRef("");
        const toggleFolder = (key) => setCollapsed((prev) => {
          const next = new Set(prev);
          if (next.has(key)) next.delete(key); else next.add(key);
          writeJsonStorage(COLLAPSED_KEY, [...next]);
          return next;
        });
        const all = collection.interfaces || [];
        const q = query.trim().toLowerCase();
        const searching = q !== "";
        const isFolderClosed = (key) => !searching && collapsed.has(key);
        const { hiddenCount, multiModule, groups, moduleGroups } = React.useMemo(() => {
          let hidden = 0;
          const moduleNames = new Set();
          for (const item of all) {
            if (item.hidden === true) hidden += 1;
            const mod = moduleOfItem(item);
            if (mod) moduleNames.add(mod);
          }
          const isMulti = moduleNames.size > 1;
          const groupsMap = new Map();
          for (const item of all) {
            if (!showHidden && item.hidden === true) continue;
            if (searching && ((item.name || "") + " " + (item.path || "") + " " + (item.method || "")).toLowerCase().indexOf(q) < 0) continue;
            const key = controllerKeyOf(item);
            if (!groupsMap.has(key)) groupsMap.set(key, { key, label: controllerLabelOf(item), module: moduleOfItem(item), items: [] });
            groupsMap.get(key).items.push(item);
          }
          const sortedGroups = [...groupsMap.values()].sort((a, b) => (
            (isMulti ? compareZh(a.module, b.module) : 0) || compareZh(a.label, b.label)
          ));
          const modGroups = [];
          if (isMulti) {
            const byMod = new Map();
            for (const group of sortedGroups) {
              const mod = group.module || "default";
              if (!byMod.has(mod)) byMod.set(mod, []);
              byMod.get(mod).push(group);
            }
            for (const [mod, mgs] of [...byMod.entries()].sort((a, b) => compareZh(a[0], b[0]))) {
              modGroups.push({ module: mod, groups: mgs, count: mgs.reduce((sum, g) => sum + g.items.length, 0) });
            }
          }
          return { hiddenCount: hidden, multiModule: isMulti, groups: sortedGroups, moduleGroups: modGroups };
        }, [all, showHidden, searching, q]);

        const visibleIds = [];
        const folderKeys = [];
        if (multiModule) {
          for (const mg of moduleGroups) {
            folderKeys.push("mod\0" + mg.module);
            for (const group of mg.groups) folderKeys.push(group.key);
            if (isFolderClosed("mod\0" + mg.module)) continue;
            for (const group of mg.groups) {
              if (isFolderClosed(group.key)) continue;
              for (const item of group.items) visibleIds.push(item.id);
            }
          }
        } else {
          for (const group of groups) {
            folderKeys.push(group.key);
            if (isFolderClosed(group.key)) continue;
            for (const item of group.items) visibleIds.push(item.id);
          }
        }
        const anyExpanded = searching || folderKeys.some((key) => !collapsed.has(key));
        const toggleCollapseAll = () => setCollapsed((prev) => {
          const next = new Set(prev);
          if (anyExpanded) {
            for (const key of folderKeys) next.add(key);
          } else {
            for (const key of folderKeys) next.delete(key);
          }
          writeJsonStorage(COLLAPSED_KEY, [...next]);
          return next;
        });

        const focusItemById = (id) => {
          if (!treeRef || !treeRef.current || !id) return false;
          const nodes = treeRef.current.querySelectorAll ? treeRef.current.querySelectorAll("button.dap-item") : [];
          for (let i = 0; i < nodes.length; i += 1) {
            const el = nodes[i];
            if (el && el.dataset && el.dataset.apiId === id) {
              try { el.focus({ preventScroll: true }); } catch { try { el.focus(); } catch {} }
              try { el.scrollIntoView({ block: "nearest" }); } catch {}
              return true;
            }
          }
          return false;
        };

        React.useEffect(() => {
          const id = pendingFocusIdRef.current;
          if (!id) return;
          pendingFocusIdRef.current = "";
          focusItemById(id);
        }, [activeId]);

        const onTreeKeyDown = (event) => {
          if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
          if (isEditableTarget(event.target)) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            const nextId = pickStepId(visibleIds, activeId, event.key === "ArrowDown" ? 1 : -1);
            if (!nextId) return;
            event.preventDefault();
            if (nextId === activeId) {
              focusItemById(nextId);
              return;
            }
            pendingFocusIdRef.current = nextId;
            onOpenEndpoint(nextId);
            return;
          }
          if (event.key === "ArrowRight") {
            event.preventDefault();
            if (typeof onFocusRight === "function") onFocusRight();
          } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            if (!focusItemById(activeId) && treeRef && treeRef.current) {
              try { treeRef.current.focus(); } catch {}
            }
          }
        };

        const computeAfter = (event, item) => {
          const rect = event.currentTarget.getBoundingClientRect();
          return event.clientY > rect.top + rect.height / 2;
        };
        const renderItem = (item) => {
          const dragging = dragId === item.id;
          const over = dropTarget && dropTarget.id === item.id && dragId !== item.id;
          const className = "dap-item"
            + (item.id === activeId ? " dap-on" : "")
            + (item.hidden === true ? " dap-hidden" : "")
            + (dragging ? " dap-dragging" : "")
            + (over ? (dropTarget.after ? " dap-drop-after" : " dap-drop-before") : "");
          return h("button", {
            type: "button",
            key: item.id,
            className,
            "data-api-id": item.id,
            draggable: true,
            title: item.method + " " + item.path,
            onClick: () => onOpenEndpoint(item.id),
            onDragStart: (e) => {
              setDragId(item.id);
              try {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", item.id);
              } catch {}
            },
            onDragEnd: () => { setDragId(""); setDropTarget(null); },
            onDragOver: (e) => {
              if (!dragId || dragId === item.id) return;
              const fromItem = all.find((row) => row.id === dragId);
              if (!fromItem || controllerKeyOf(fromItem) !== controllerKeyOf(item)) return;
              e.preventDefault();
              try { e.dataTransfer.dropEffect = "move"; } catch {}
              const after = computeAfter(e, item);
              setDropTarget((prev) => (prev && prev.id === item.id && prev.after === after ? prev : { id: item.id, after }));
            },
            onDrop: (e) => {
              e.preventDefault();
              const fromId = dragId || (e.dataTransfer && e.dataTransfer.getData("text/plain"));
              const fromItem = all.find((row) => row.id === fromId);
              const after = computeAfter(e, item);
              setDragId("");
              setDropTarget(null);
              if (!fromItem || fromId === item.id || controllerKeyOf(fromItem) !== controllerKeyOf(item)) return;
              if (typeof onReorder === "function") onReorder(fromId, item.id, after);
            },
          },
            h(MethodBadge, { method: item.method }),
            h("span", { className: "dap-item-main" },
              h("span", { className: "dap-item-name" },
                h("span", null, item.name),
                dirtyIds.has(item.id) ? h("span", { className: "dap-dot", title: t("unsaved") }) : null,
                item.hidden === true ? h("span", { className: "dap-badge dap-badge-hidden" }, t("hiddenTag")) : null
              )
            ),
            h("span", { className: "dap-item-grip", "aria-hidden": true }, h(Icon, { name: "grip", size: 12 }))
          );
        };

        return h("aside", { className: "dap-sidebar" },
          h("div", { className: "dap-sidebar-top" },
            h("div", { className: "dap-side-search-row" },
              h("div", { className: "dap-searchbox" },
                h(Icon, { name: "search", size: 13 }),
                h("input", { value: query, placeholder: t("search"), onChange: (e) => setQuery(e.target.value) }),
                query ? h("button", { type: "button", className: "dap-icon-btn dap-sm dap-clear", onClick: () => setQuery(""), "aria-label": t("close") }, h(Icon, { name: "x", size: 11 })) : null
              ),
              h("button", {
                type: "button",
                className: "dap-icon-btn",
                disabled: folderKeys.length === 0 || searching,
                title: anyExpanded ? t("collapseAll") : t("expandAll"),
                "aria-label": anyExpanded ? t("collapseAll") : t("expandAll"),
                onClick: toggleCollapseAll,
              }, h(Icon, { name: anyExpanded ? "chevronsUp" : "chevronsDown", size: 14 }))
            )
          ),
          h("div", {
            className: "dap-tree",
            ref: treeRef,
            tabIndex: -1,
            onKeyDown: onTreeKeyDown,
          },
            all.length === 0 ? h("div", { className: "dap-empty-inline" }, t("emptyFolders")) : null,
            all.length > 0 && groups.length === 0 ? h("div", { className: "dap-empty-inline" }, t("noSelectionHint")) : null,
            multiModule
              ? moduleGroups.map((mg) => {
                  const modKey = "mod\0" + mg.module;
                  const modClosed = isFolderClosed(modKey);
                  return h("div", { key: modKey, className: "dap-folder" },
                    h("div", { className: "dap-folder-head" },
                      h("button", { type: "button", className: "dap-folder-toggle", onClick: () => toggleFolder(modKey) },
                        h(Icon, { name: modClosed ? "chevronRight" : "chevronDown", size: 11 }),
                        h("span", { className: "dap-folder-name", title: mg.module }, mg.module),
                        h("span", { className: "dap-count" }, mg.count)
                      )
                    ),
                    modClosed ? null : h("div", { style: { paddingLeft: 8 } },
                      mg.groups.map((group) => {
                        const closed = isFolderClosed(group.key);
                        const sample = group.items[0];
                        const titleText = (sample.controller || (sample.source && sample.source.controller) || "") + (sample.controllerComment ? " · " + sample.controllerComment : "");
                        return h("div", { key: group.key, className: "dap-folder" },
                          h("div", { className: "dap-folder-head" },
                            h("button", { type: "button", className: "dap-folder-toggle", onClick: () => toggleFolder(group.key) },
                              h(Icon, { name: closed ? "chevronRight" : "chevronDown", size: 11 }),
                              h("span", { className: "dap-folder-name", title: titleText }, group.label),
                              h("span", { className: "dap-count" }, group.items.length)
                            )
                          ),
                          closed ? null : group.items.map(renderItem)
                        );
                      })
                    )
                  );
                })
              : groups.map((group) => {
                  const closed = isFolderClosed(group.key);
                  const sample = group.items[0];
                  const titleText = (sample.controller || (sample.source && sample.source.controller) || "") + (sample.controllerComment ? " · " + sample.controllerComment : "");
                  return h("div", { key: group.key, className: "dap-folder" },
                    h("div", { className: "dap-folder-head" },
                      h("button", { type: "button", className: "dap-folder-toggle", onClick: () => toggleFolder(group.key) },
                        h(Icon, { name: closed ? "chevronRight" : "chevronDown", size: 11 }),
                        h("span", { className: "dap-folder-name", title: titleText }, group.label),
                        h("span", { className: "dap-count" }, group.items.length)
                      )
                    ),
                    closed ? null : group.items.map(renderItem)
                  );
                })
          ),
          hiddenCount > 0 ? h("div", { className: "dap-side-foot" },
            h("label", { className: "dap-check" },
              h("input", { type: "checkbox", checked: showHidden, onChange: (e) => onToggleShowHidden(e.target.checked) }),
              t("showHidden", { n: hiddenCount })
            )
          ) : null
        );
      });

      // ── root panel ──────────────────────────────────────────────────────
      function ApiPanel() {
        const t = useT();
        const treeRef = React.useRef(null);
        const mainRef = React.useRef(null);
        const focusSidebar = () => {
          const tree = treeRef.current;
          if (!tree) return;
          const nodes = tree.querySelectorAll ? tree.querySelectorAll("button.dap-item") : [];
          let target = null;
          for (let i = 0; i < nodes.length; i += 1) {
            const el = nodes[i];
            if (el && el.classList && el.classList.contains("dap-on")) { target = el; break; }
          }
          if (!target && nodes.length > 0) target = nodes[0];
          const el = target || tree;
          try { el.focus({ preventScroll: true }); } catch { try { el.focus(); } catch {} }
          if (target) { try { target.scrollIntoView({ block: "nearest" }); } catch {} }
        };
        const focusRight = () => {
          const main = mainRef.current;
          if (!main) return;
          const endpoint = main.querySelector ? main.querySelector(".dap-endpoint") : null;
          const el = endpoint || main;
          try { el.focus({ preventScroll: true }); } catch { try { el.focus(); } catch {} }
        };
        const [config, setConfig] = React.useState({ loaded: false, cwd: "", exists: false, error: "" });
        const [collection, setCollection] = React.useState(emptyCollection);
        const [environments, setEnvironments] = React.useState([]);
        const [activeEnvId, setActiveEnvId] = React.useState(() => {
          try { return window.localStorage.getItem(ENV_KEY) || ""; } catch { return ""; }
        });
        const [showHidden, setShowHidden] = React.useState(() => {
          try { return window.localStorage.getItem(SHOW_HIDDEN_KEY) === "1"; } catch { return false; }
        });
        const [openTabs, setOpenTabs] = React.useState([]);
        const [activeTabId, setActiveTabId] = React.useState("");
        const [tabMenu, setTabMenu] = React.useState(null);
        const [tabListMenu, setTabListMenu] = React.useState(null);
        const tabBarRef = React.useRef(null);
        const tabBarCleanupRef = React.useRef(null);
        const setTabBarNode = React.useCallback((el) => {
          if (tabBarCleanupRef.current) {
            tabBarCleanupRef.current();
            tabBarCleanupRef.current = null;
          }
          tabBarRef.current = el;
          if (!el || typeof el.addEventListener !== "function") return;
          const onWheel = (e) => {
            if (el.scrollWidth <= el.clientWidth) return;
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              e.preventDefault();
              el.scrollLeft += e.deltaY;
            }
          };
          el.addEventListener("wheel", onWheel, { passive: false });
          tabBarCleanupRef.current = () => {
            if (typeof el.removeEventListener === "function") el.removeEventListener("wheel", onWheel);
          };
        }, []);
        const [drafts, setDrafts] = React.useState({});
        const [responses, setResponses] = React.useState({});
        const [detect, setDetect] = React.useState({ state: "idle", candidates: [], hint: null, stats: null, error: "" });
        const [dialog, setDialog] = React.useState(null);
        const [toast, setToast] = React.useState(null);
        const [history, setHistory] = React.useState(readHistory);
        const runtimeVarsRef = React.useRef({});
        const abortControllersRef = React.useRef({});
        const collectionRevRef = React.useRef(undefined);
        const environmentsRevRef = React.useRef(undefined);
        const loadErrorRef = React.useRef("");
        const mountedRef = React.useRef(true);
        const loadSeqRef = React.useRef(0);
        const workspaceRef = React.useRef("");
        const loadRef = React.useRef(() => {});
        const toastSeqRef = React.useRef(0);

        const showToast = React.useCallback((text, kind) => {
          toastSeqRef.current += 1;
          setToast({ id: toastSeqRef.current, text, kind: kind || "info" });
        }, []);
        const hideToast = React.useCallback(() => setToast(null), []);
        const setActiveEnv = (id) => {
          setActiveEnvId(id);
          try { window.localStorage.setItem(ENV_KEY, id); } catch {}
        };
        const setHiddenPref = (value) => {
          setShowHidden(value);
          try { window.localStorage.setItem(SHOW_HIDDEN_KEY, value ? "1" : "0"); } catch {}
        };
        const pushHistory = (entry) => {
          const safe = sanitizeHistoryEntry(entry);
          setHistory((prev) => {
            const next = [safe, ...prev].slice(0, HISTORY_MAX);
            try { writeJsonStorage(HISTORY_KEY, next); } catch {}
            return next;
          });
        };

        const openEndpoint = (id, collectionOverride) => {
          const sourceCollection = collectionOverride || collection;
          const iface = (sourceCollection.interfaces || []).find((item) => item.id === id);
          if (!iface) return;
          setOpenTabs((prev) => (prev.includes(id) ? prev : [...prev, id]));
          setActiveTabId(id);
          setDrafts((prev) => (prev[id] ? prev : { ...prev, [id]: clone(iface) }));
        };

        const closeTab = (id) => {
          const ac = abortControllersRef.current[id];
          if (ac) { try { ac.abort(); } catch {} delete abortControllersRef.current[id]; }
          setOpenTabs((prev) => {
            const next = prev.filter((item) => item !== id);
            setActiveTabId((current) => {
              if (current !== id) return current;
              const index = prev.indexOf(id);
              return next[Math.min(index, next.length - 1)] || next[0] || "";
            });
            return next;
          });
          setDrafts((prev) => {
            const next = { ...prev };
            delete next[id];
            return next;
          });
          setResponses((prev) => {
            if (!prev[id]) return prev;
            const next = { ...prev };
            delete next[id];
            return next;
          });
        };

        const closeOtherTabs = (keepId) => {
          for (const id of Object.keys(abortControllersRef.current)) {
            if (id !== keepId) {
              try { abortControllersRef.current[id].abort(); } catch {}
              delete abortControllersRef.current[id];
            }
          }
          setOpenTabs((prev) => (prev.includes(keepId) ? [keepId] : []));
          setActiveTabId((current) => (current === keepId ? current : keepId));
          setDrafts((prev) => (prev[keepId] ? { [keepId]: prev[keepId] } : {}));
          setResponses((prev) => (prev[keepId] ? { [keepId]: prev[keepId] } : {}));
        };

        const closeAllTabs = () => {
          for (const id of Object.keys(abortControllersRef.current)) {
            try { abortControllersRef.current[id].abort(); } catch {}
          }
          abortControllersRef.current = {};
          setOpenTabs([]);
          setActiveTabId("");
          setDrafts({});
          setResponses({});
        };

        React.useEffect(() => {
          if (!tabMenu && !tabListMenu) return undefined;
          const onPointerDown = (e) => {
            const target = e.target;
            if (target && typeof target.closest === "function" && (target.closest(".dap-ctxmenu") || target.closest(".dap-opentabs-more"))) return;
            setTabMenu(null);
            setTabListMenu(null);
          };
          const onKeyDown = (e) => {
            if (e.key === "Escape") {
              setTabMenu(null);
              setTabListMenu(null);
            }
          };
          const onClose = () => {
            setTabMenu(null);
            setTabListMenu(null);
          };
          window.addEventListener("pointerdown", onPointerDown, true);
          window.addEventListener("keydown", onKeyDown, true);
          window.addEventListener("resize", onClose);
          window.addEventListener("blur", onClose);
          return () => {
            window.removeEventListener("pointerdown", onPointerDown, true);
            window.removeEventListener("keydown", onKeyDown, true);
            window.removeEventListener("resize", onClose);
            window.removeEventListener("blur", onClose);
          };
        }, [tabMenu, tabListMenu]);

        async function loadWorkspace() {
          const seq = ++loadSeqRef.current;
          const cwd = workspaceCwd();
          panelCwd = cwd;
          if (!cwd) {
            workspaceRef.current = "";
            collectionRevRef.current = undefined;
            environmentsRevRef.current = undefined;
            loadErrorRef.current = "";
            setDialog(null);
            setTabMenu(null);
            setTabListMenu(null);
            setConfig({ loaded: true, cwd: "", exists: false, error: "" });
            setCollection(emptyCollection());
            setEnvironments([]);
            return;
          }
          const workspaceChanged = workspaceRef.current !== cwd;
          if (workspaceChanged) {
            collectionRevRef.current = undefined;
            environmentsRevRef.current = undefined;
            setDialog(null);
            setTabMenu(null);
            setTabListMenu(null);
          }
          try {
            const cfg = await client.config(cwd);
            if (disposed || seq !== loadSeqRef.current) return;
            if (cfg.error) {
              const msg = errorText(t, cfg.error);
              loadErrorRef.current = msg;
              setConfig({ loaded: true, cwd, exists: true, error: msg });
              return;
            }
            const [collRes, envRes] = await Promise.all([
              (cfg.exists ? client.collection(cwd) : Promise.resolve({ exists: false, collection: emptyCollection(), revision: "" })).catch((error) => ({ error })),
              client.environments(cwd).catch((error) => ({ error })),
            ]);
            if (disposed || seq !== loadSeqRef.current) return;
            if ((collRes && collRes.error) || (envRes && envRes.error)) {
              const loadErr = (collRes && collRes.error) || (envRes && envRes.error);
              const msg = errorText(t, loadErr);
              loadErrorRef.current = msg;
              setConfig({ loaded: true, cwd, exists: cfg.exists === true, error: msg });
              return;
            }
            const coll = collRes && collRes.collection ? collRes.collection : emptyCollection();
            const envList = envRes && Array.isArray(envRes.environments) ? envRes.environments : [];
            collectionRevRef.current = collRes && typeof collRes.revision === "string" ? collRes.revision : "";
            environmentsRevRef.current = envRes && typeof envRes.revision === "string" ? envRes.revision : "";
            loadErrorRef.current = "";
            setConfig({ loaded: true, cwd, exists: cfg.exists === true, error: "" });
            setCollection(coll);
            setEnvironments(envList);
            setActiveEnvId((prev) => {
              const next = envList.some((env) => env.id === prev) ? prev : (envList[0] ? envList[0].id : "");
              try { window.localStorage.setItem(ENV_KEY, next); } catch {}
              return next;
            });
            workspaceRef.current = cwd;
            if (workspaceChanged) {
              for (const id of Object.keys(abortControllersRef.current)) {
                try { abortControllersRef.current[id].abort(); } catch {}
              }
              abortControllersRef.current = {};
              runtimeVarsRef.current = {};
              setResponses({});
              const savedTabs = readJsonStorage(tabsStorageKey(cwd), null);
              const ifaceSet = new Set((coll.interfaces || []).map((item) => item.id));
              const restoredTabs = savedTabs && Array.isArray(savedTabs.openTabs)
                ? savedTabs.openTabs.filter((id) => ifaceSet.has(id))
                : [];
              if (restoredTabs.length > 0) {
                const nextActive = savedTabs && ifaceSet.has(savedTabs.activeTabId) ? savedTabs.activeTabId : restoredTabs[0];
                const nextDrafts = {};
                for (const id of restoredTabs) {
                  const found = (coll.interfaces || []).find((item) => item.id === id);
                  if (found) nextDrafts[id] = clone(found);
                }
                setOpenTabs(restoredTabs);
                setActiveTabId(nextActive);
                setDrafts(nextDrafts);
              } else {
                const visible = (coll.interfaces || []).filter((item) => item.hidden !== true);
                const first = visible[0] || (coll.interfaces || [])[0] || null;
                setOpenTabs(first ? [first.id] : []);
                setActiveTabId(first ? first.id : "");
                setDrafts(first ? { [first.id]: clone(first) } : {});
              }
            } else {
              setOpenTabs((prev) => {
                const next = prev.filter((id) => (coll.interfaces || []).some((item) => item.id === id));
                if (next.length === 0 && (coll.interfaces || []).length > 0) {
                  const first = (coll.interfaces || []).find((item) => item.hidden !== true) || coll.interfaces[0];
                  setActiveTabId(first.id);
                  setDrafts((d) => (d[first.id] ? d : { ...d, [first.id]: clone(first) }));
                  return [first.id];
                }
                setActiveTabId((current) => (next.includes(current) ? current : (next[0] || "")));
                return next;
              });
              setDrafts((prev) => {
                const next = { ...prev };
                for (const id of Object.keys(next)) {
                  if (!(coll.interfaces || []).some((item) => item.id === id)) delete next[id];
                }
                return next;
              });
            }
          } catch (error) {
            if (disposed || seq !== loadSeqRef.current) return;
            const msg = errorText(t, error);
            loadErrorRef.current = msg;
            setConfig({ loaded: true, cwd, exists: true, error: msg });
          }
        }
        loadRef.current = loadWorkspace;

        React.useEffect(() => {
          mountedRef.current = true;
          loadRef.current();
          let known = "";
          try { known = workspaceCwd(); } catch {}
          const timer = window.setInterval(() => {
            if (typeof document !== "undefined" && document.hidden) return;
            let next = "";
            try { next = workspaceCwd(); } catch {}
            if (next !== known) {
              known = next;
              loadRef.current();
            }
          }, 1500);
          return () => {
            mountedRef.current = false;
            window.clearInterval(timer);
            for (const id of Object.keys(abortControllersRef.current)) {
              try { abortControllersRef.current[id].abort(); } catch {}
            }
            abortControllersRef.current = {};
          };
        }, []);

        React.useEffect(() => {
          if (!config.loaded || !config.cwd) return;
          writeJsonStorage(tabsStorageKey(config.cwd), { openTabs, activeTabId });
        }, [config.loaded, config.cwd, openTabs, activeTabId]);

        const detectSeqRef = React.useRef(0);
        const runDetect = async () => {
          const cwd = workspaceCwd() || config.cwd;
          if (!cwd) return;
          const seq = ++detectSeqRef.current;
          setDetect({ state: "scanning", candidates: [], hint: null, stats: null, error: "" });
          try {
            const res = await client.detect(cwd);
            if (!mountedRef.current || seq !== detectSeqRef.current) return;
            setDetect({
              state: "done",
              candidates: Array.isArray(res.detected) ? res.detected : [],
              hint: res.baseUrlHint || null,
              stats: res.stats || null,
              error: "",
            });
          } catch (error) {
            if (!mountedRef.current || seq !== detectSeqRef.current) return;
            setDetect({ state: "error", candidates: [], hint: null, stats: null, error: errorText(t, error) });
          }
        };

        const openDetect = () => {
          setDialog("detect");
          runDetect();
        };

        const importCandidates = async (selected, createEnv, hintOverride) => {
          if (loadErrorRef.current || typeof collectionRevRef.current !== "string") throw new Error("conflict");
          const cwd = workspaceCwd() || config.cwd;
          const res = await client.merge(cwd, selected, collectionRevRef.current);
          const saved = res.collection || collection;
          if (typeof res.revision === "string") collectionRevRef.current = res.revision;
          setCollection(saved);
          setConfig((prev) => ({ ...prev, exists: true }));
          const hint = hintOverride || detect.hint;
          if (createEnv && hint && hint.baseUrl && typeof environmentsRevRef.current === "string") {
            const env = { id: "env_local", name: "local", baseUrl: hint.baseUrl, headers: [], variables: [] };
            const envRes = await client.saveEnvironments(cwd, [env], environmentsRevRef.current);
            if (typeof envRes.revision === "string") environmentsRevRef.current = envRes.revision;
            const envList = Array.isArray(envRes.environments) ? envRes.environments : [];
            setEnvironments(envList);
            setActiveEnv(envList[0] ? envList[0].id : "");
          }
          setDialog(null);
          const beforeIds = new Set((collection.interfaces || []).map((item) => item.id));
          const added = (saved.interfaces || []).find((item) => !beforeIds.has(item.id));
          if (added) {
            openEndpoint(added.id, saved);
          } else {
            setOpenTabs((prev) => {
              const next = prev.filter((id) => (saved.interfaces || []).some((item) => item.id === id));
              if (next.length === 0 && (saved.interfaces || []).length > 0) {
                const first = (saved.interfaces || []).find((item) => item.hidden !== true) || saved.interfaces[0];
                setActiveTabId(first.id);
                setDrafts((d) => (d[first.id] ? d : { ...d, [first.id]: clone(first) }));
                return [first.id];
              }
              return next;
            });
          }
          showToast(res.added > 0 ? t("mergedAdded", { added: res.added, updated: res.updated || 0 }) : t("mergedNothing"));
        };

        const saveCollectionState = async (next) => {
          if (loadErrorRef.current || typeof collectionRevRef.current !== "string") throw new Error("conflict");
          const cwd = workspaceCwd() || config.cwd;
          const res = await client.saveCollection(cwd, next, collectionRevRef.current);
          const saved = res.collection || next;
          if (typeof res.revision === "string") collectionRevRef.current = res.revision;
          if (mountedRef.current) setCollection(saved);
          return saved;
        };

        const saveEnvironmentState = async (payload) => {
          if (loadErrorRef.current || typeof environmentsRevRef.current !== "string") throw new Error("conflict");
          const cwd = workspaceCwd() || config.cwd;
          const res = await client.saveEnvironments(cwd, payload, environmentsRevRef.current);
          if (typeof res.revision === "string") environmentsRevRef.current = res.revision;
          const list = Array.isArray(res.environments) ? res.environments : [];
          setEnvironments(list);
          setActiveEnvId((prev) => {
            const next = list.some((env) => env.id === prev) ? prev : (list[0] ? list[0].id : "");
            try { window.localStorage.setItem(ENV_KEY, next); } catch {}
            return next;
          });
          setDialog(null);
          showToast(t("envSaved"));
        };

        const saveLocalEnvironmentState = async (payload, expectedRevision) => {
          if (loadErrorRef.current || typeof expectedRevision !== "string") throw new Error("conflict");
          const cwd = workspaceCwd() || config.cwd;
          const res = await client.saveEnvironmentsLocal(cwd, payload, expectedRevision);
          showToast(t("envLocalSaved"));
          return res;
        };

        const saveVisibility = async (updates) => {
          if (loadErrorRef.current || typeof collectionRevRef.current !== "string") throw new Error("conflict");
          const cwd = workspaceCwd() || config.cwd;
          const res = await client.visibility(cwd, updates, collectionRevRef.current);
          const saved = res.collection || collection;
          if (typeof res.revision === "string") collectionRevRef.current = res.revision;
          setCollection(saved);
          setDrafts((prev) => {
            const next = { ...prev };
            for (const iface of saved.interfaces || []) {
              const draft = next[iface.id];
              if (!draft) continue;
              if (iface.hidden === true) {
                if (draft.hidden !== true) next[iface.id] = { ...draft, hidden: true };
              } else if (draft.hidden !== undefined) {
                const copy = { ...draft };
                delete copy.hidden;
                next[iface.id] = copy;
              }
            }
            return next;
          });
          setDialog(null);
          showToast(t("visibilitySaved"));
        };

        const toggleHidden = async (iface) => {
          if (loadErrorRef.current || typeof collectionRevRef.current !== "string") return;
          const nextHidden = iface.hidden !== true;
          try {
            const cwd = workspaceCwd() || config.cwd;
            const res = await client.visibility(cwd, { [iface.id]: !nextHidden }, collectionRevRef.current);
            const saved = res.collection || collection;
            if (typeof res.revision === "string") collectionRevRef.current = res.revision;
            setCollection(saved);
            setDrafts((prev) => {
              if (!prev[iface.id]) return prev;
              const copy = { ...prev[iface.id] };
              if (nextHidden) copy.hidden = true; else delete copy.hidden;
              return { ...prev, [iface.id]: copy };
            });
            showToast(nextHidden ? t("hiddenToast", { name: iface.name }) : t("shownToast", { name: iface.name }));
          } catch (error) {
            showToast(errorText(t, error), "error");
          }
        };

        const saveInterface = async (id, draft) => {
          const next = { ...collection, interfaces: (collection.interfaces || []).map((item) => (item.id === id ? draft : item)) };
          try {
            const saved = await saveCollectionState(next);
            const savedIface = (saved.interfaces || []).find((item) => item.id === id);
            if (savedIface) setDrafts((prev) => ({ ...prev, [id]: clone(savedIface) }));
            showToast(t("savedCollection"));
          } catch (error) {
            showToast(errorText(t, error), "error");
          }
        };

        const deleteInterface = async (iface) => {
          if (!window.confirm(t("confirmDeleteInterface", { name: iface.name }))) return;
          const next = {
            ...collection,
            interfaces: (collection.interfaces || []).filter((item) => item.id !== iface.id),
            cases: (collection.cases || []).filter((item) => item.interfaceId !== iface.id),
          };
          try {
            await saveCollectionState(next);
            closeTab(iface.id);
            showToast(t("deletedToast"));
          } catch (error) {
            showToast(errorText(t, error), "error");
          }
        };

        const reorderInterface = async (fromId, toId, after) => {
          const list = [...(collection.interfaces || [])];
          const fromIdx = list.findIndex((item) => item.id === fromId);
          const toIdx = list.findIndex((item) => item.id === toId);
          if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
          const fromItem = list[fromIdx];
          const toItem = list[toIdx];
          if (controllerKeyOf(fromItem) !== controllerKeyOf(toItem)) return;
          const [moved] = list.splice(fromIdx, 1);
          const targetIdx = list.findIndex((item) => item.id === toId);
          if (targetIdx < 0) return;
          list.splice(after ? targetIdx + 1 : targetIdx, 0, moved);
          try {
            await saveCollectionState({ ...collection, interfaces: list });
          } catch (error) {
            showToast(errorText(t, error), "error");
          }
        };

        const interfaceById = new Map((collection.interfaces || []).map((item) => [item.id, item]));
        const validTabs = openTabs.filter((id) => interfaceById.has(id));
        const activeIface = interfaceById.get(activeTabId) || (validTabs.length ? interfaceById.get(validTabs[0]) : null);
        const activeDraft = activeIface ? (drafts[activeIface.id] || activeIface) : null;
        const dirtyIds = new Set();
        for (const id of validTabs) {
          const savedIface = interfaceById.get(id);
          const draft = drafts[id];
          if (savedIface && draft && JSON.stringify(draft) !== JSON.stringify(savedIface)) dirtyIds.add(id);
        }
        const dirty = activeIface && activeDraft ? JSON.stringify(activeDraft) !== JSON.stringify(activeIface) : false;

        const detectDialog = dialog === "detect" ? h(DetectDialog, {
          t, mode: config.exists ? "merge" : "init", detect, hint: detect.hint, stats: detect.stats,
          environments, errorText,
          onScan: runDetect,
          onImport: importCandidates,
          onClose: () => { setDialog(null); setDetect({ state: "idle", candidates: [], hint: null, stats: null, error: "" }); },
        }) : null;
        const visibilityDialog = dialog === "visibility" ? h(VisibilityDialog, {
          t, collection, errorText, onSave: saveVisibility, onClose: () => setDialog(null),
        }) : null;
        const envDialog = dialog === "environments" ? h(EnvDialog, {
          t, environments, client, cwd: workspaceCwd() || config.cwd, errorText,
          onSave: saveEnvironmentState,
          onSaveLocal: saveLocalEnvironmentState,
          onClose: () => setDialog(null),
        }) : null;
        const importDialog = dialog === "import" ? h(ImportDialog, {
          t, client, cwd: workspaceCwd() || config.cwd, environments, errorText,
          onImport: importCandidates,
          onClose: () => setDialog(null),
        }) : null;

        const tabContextMenu = tabMenu && interfaceById.has(tabMenu.id) ? (() => {
          const node = h("div", {
            className: "dap-ctxmenu",
            role: "menu",
            style: { left: tabMenu.x + "px", top: tabMenu.y + "px" },
            onContextMenu: (e) => e.preventDefault(),
          },
            h("button", {
              type: "button", className: "dap-ctxmenu-item", role: "menuitem",
              onClick: () => { const id = tabMenu.id; setTabMenu(null); closeTab(id); },
            }, t("close")),
            h("button", {
              type: "button", className: "dap-ctxmenu-item", role: "menuitem",
              disabled: validTabs.length <= 1,
              onClick: () => { const id = tabMenu.id; setTabMenu(null); closeOtherTabs(id); },
            }, t("closeOtherTabs")),
            h("div", { className: "dap-ctxmenu-sep", role: "separator" }),
            h("button", {
              type: "button", className: "dap-ctxmenu-item", role: "menuitem",
              onClick: () => { setTabMenu(null); closeAllTabs(); },
            }, t("closeAllTabs"))
          );
          return portalTo(node, typeof document !== "undefined" ? document.body : null) || node;
        })() : null;

        const tabListDropdown = tabListMenu && validTabs.length > 0 ? (() => {
          const node = h("div", {
            className: "dap-ctxmenu dap-ctxmenu-scroll",
            role: "menu",
            style: { left: tabListMenu.x + "px", top: tabListMenu.y + "px", width: "240px" },
          },
            validTabs.map((id) => {
              const item = interfaceById.get(id);
              if (!item) return null;
              return h("button", {
                key: id,
                type: "button",
                className: "dap-ctxmenu-item" + (id === activeTabId ? " dap-on" : ""),
                role: "menuitem",
                title: item.method + " " + item.path,
                onClick: () => {
                  setTabListMenu(null);
                  setActiveTabId(id);
                  const bar = tabBarRef.current;
                  if (bar && typeof bar.querySelector === "function") {
                    const el = bar.querySelector('[data-tab-id="' + String(id).replace(/"/g, '\\"') + '"]');
                    if (el && typeof el.scrollIntoView === "function") {
                      try { el.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch {}
                    }
                  }
                },
              },
                h(MethodBadge, { method: item.method }),
                h("span", { className: "dap-ctxmenu-label" }, item.name),
                dirtyIds.has(id) ? h("span", { className: "dap-dot", title: t("unsaved") }) : null
              );
            })
          );
          return portalTo(node, typeof document !== "undefined" ? document.body : null) || node;
        })() : null;

        const hero = h("div", { className: "dap-empty" },
          h("div", { className: "dap-empty-icon" }, h(Icon, { name: "endpoint", size: 22 })),
          h("h3", null, config.exists ? t("noTabsTitle") : t("noCollectionTitle")),
          h("p", null, config.exists ? t("noTabsDesc") : t("noCollectionDesc")),
          h("div", { className: "dap-toolbar", style: { justifyContent: "center" } },
            h("button", { type: "button", className: "dap-btn dap-btn-primary", onClick: openDetect }, h(Icon, { name: "search", size: 13 }), t("detectNow")),
            h("button", { type: "button", className: "dap-btn dap-btn-ghost", onClick: () => setDialog("import") }, h(Icon, { name: "upload", size: 13 }), t("importBtn"))
          )
        );

        let mainBody;
        if (!config.loaded) {
          mainBody = h("div", { className: "dap-empty" }, h("div", { className: "dap-spinner" }), t("loading"));
        } else if (!config.cwd) {
          mainBody = h("div", { className: "dap-empty" }, t("noWorkspace"));
        } else if (config.error) {
          mainBody = h("div", { className: "dap-empty" }, h("div", { className: "dap-error" }, config.error), h("button", { type: "button", className: "dap-btn dap-btn-primary", onClick: () => loadRef.current() }, t("retry")));
        } else if (!config.exists || (collection.interfaces || []).length === 0) {
          mainBody = hero;
        } else if (!activeIface) {
          mainBody = hero;
        } else {
          mainBody = h("div", { className: "dap-workspace" },
            h("div", { className: "dap-opentabs-bar" },
              h("div", {
                className: "dap-opentabs",
                ref: setTabBarNode,
              },
                validTabs.map((id) => {
                  const item = interfaceById.get(id);
                  if (!item) return null;
                  return h("div", {
                    key: id,
                    "data-tab-id": id,
                    className: "dap-opentab" + (id === activeTabId ? " dap-on" : ""),
                    role: "tab", "aria-selected": id === activeTabId, tabIndex: 0,
                    onClick: () => setActiveTabId(id),
                    onContextMenu: (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
                      const vh = typeof window !== "undefined" ? window.innerHeight : 800;
                      const x = Math.max(8, Math.min(e.clientX, vw - 156));
                      const y = Math.max(8, Math.min(e.clientY, vh - 120));
                      setTabListMenu(null);
                      setTabMenu({ id, x, y });
                    },
                    onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActiveTabId(id); } },
                  },
                    h(MethodBadge, { method: item.method }),
                    h("span", { className: "dap-opentab-title", title: item.name }, item.name),
                    dirtyIds.has(id) ? h("span", { className: "dap-dot", title: t("unsaved") }) : null,
                    h("button", { type: "button", className: "dap-opentab-close", title: t("close"), "aria-label": t("close"), onClick: (e) => { e.stopPropagation(); closeTab(id); } }, h(Icon, { name: "x", size: 10 }))
                  );
                })
              ),
              validTabs.length > 1 ? h("button", {
                type: "button",
                className: "dap-opentabs-more",
                title: t("openTabsList"),
                "aria-label": t("openTabsList"),
                "aria-expanded": Boolean(tabListMenu),
                onClick: (e) => {
                  if (tabListMenu) { setTabListMenu(null); return; }
                  const rect = e.currentTarget.getBoundingClientRect();
                  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
                  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
                  const x = Math.max(8, Math.min(rect.right - 240, vw - 248));
                  const y = Math.max(8, Math.min(rect.bottom + 4, vh - 220));
                  setTabMenu(null);
                  setTabListMenu({ x, y });
                },
              }, h("span", null, validTabs.length), h(Icon, { name: "chevronDown", size: 12 })) : null
            ),
            h(EndpointWorkspace, {
              key: activeIface.id,
              t, iface: activeIface, draft: activeDraft, dirty, collection, environments, activeEnvId, onSelectEnv: setActiveEnv, client, cwd: config.cwd,
              respState: responses[activeIface.id],
              abortControllersRef,
              onRespChange: (id, next) => setResponses((prev) => ({ ...prev, [id]: next })),
              onChange: (nextDraft) => setDrafts((prev) => ({ ...prev, [activeIface.id]: nextDraft })),
              onSave: () => saveInterface(activeIface.id, activeDraft),
              onDelete: deleteInterface,
              onToggleHidden: toggleHidden,
              onSaveCollection: saveCollectionState,
              runtimeVarsRef, history, pushHistory, showToast, errorText, insertPrompt: insertComposerPrompt,
            })
          );
        }

        return h("div", { className: "dap-root" },
          h("div", { className: "dap-topbar" },
            h("span", { className: "dap-brand" }, h(Icon, { name: "endpoint", size: 15 }), t("panelTitle")),
            h("span", { className: "dap-spacer" }),
            environments.length > 0
              ? h("select", { className: "dap-select", value: activeEnvId, title: t("env"), "aria-label": t("env"), onChange: (e) => setActiveEnv(e.target.value) },
                  environments.map((env) => h("option", { key: env.id, value: env.id }, env.name + (env.baseUrl ? " · " + env.baseUrl : "")))
                )
              : null,
            h("button", { type: "button", className: "dap-btn dap-btn-ghost dap-btn-sm", disabled: !config.cwd || detect.state === "scanning", onClick: openDetect },
              h(Icon, { name: "search", size: 12 }), detect.state === "scanning" ? t("searching") : t("detect")
            ),
            h("button", { type: "button", className: "dap-btn dap-btn-ghost dap-btn-sm", disabled: !config.cwd, onClick: () => setDialog("import") },
              h(Icon, { name: "upload", size: 12 }), t("importBtn")
            ),
            h("button", { type: "button", className: "dap-btn dap-btn-ghost dap-btn-sm", disabled: !config.exists || (collection.interfaces || []).length === 0, onClick: () => setDialog("visibility") },
              h(Icon, { name: "eye", size: 12 }), t("manageVisibility")
            ),
            h("button", { type: "button", className: "dap-btn dap-btn-ghost dap-btn-sm", onClick: () => setDialog("environments") },
              h(Icon, { name: "settings", size: 12 }), t("envManage")
            ),
            h("button", { type: "button", className: "dap-icon-btn", title: t("refresh"), "aria-label": t("refresh"), onClick: () => loadRef.current() }, h(Icon, { name: "refresh", size: 14 }))
          ),
          h("div", { className: "dap-body" },
            h(Sidebar, {
              t, collection, activeId: activeTabId, dirtyIds, showHidden,
              onToggleShowHidden: setHiddenPref,
              onOpenEndpoint: (id) => openEndpoint(id),
              onReorder: reorderInterface,
              treeRef,
              onFocusRight: focusRight,
            }),
            h("main", {
              className: "dap-main",
              ref: mainRef,
              tabIndex: -1,
              onKeyDown: (event) => {
                if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
                if (isEditableTarget(event.target)) return;
                if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  focusSidebar();
                } else if (event.key === "ArrowRight") {
                  event.preventDefault();
                  focusRight();
                }
              },
            }, mainBody)
          ),
          detectDialog,
          importDialog,
          visibilityDialog,
          envDialog,
          tabContextMenu,
          tabListDropdown,
          h(Toast, { toast, onDone: hideToast })
        );
      }

      // ── sidebar tab registration ────────────────────────────────────────
      function ApiTabIcon() {
        return h("svg", {
          width: 16, height: 16, viewBox: "0 0 16 16", fill: "none",
          stroke: "currentColor", strokeWidth: 1.25, strokeLinecap: "round", strokeLinejoin: "round",
          "aria-hidden": true, style: { flex: "none" },
        },
          h("path", { d: "M6 2.2v3M10 2.2v3" }),
          h("path", { d: "M4 5.2h8v2.3a4 4 0 0 1-8 0V5.2Z" }),
          h("path", { d: "M8 11.5v2.3" }),
        );
      }
      function ApiTabTitle() {
        const t = useT();
        return h(React.Fragment, null, h(ApiTabIcon), t("panelTitle"));
      }

      let registered = false;
      const registerTab = () => {
        if (registered) return true;
        let tabs;
        let slots;
        try { tabs = ctx.get("sidebarRightTabs") || ctx.sidebarRightTabs; } catch { tabs = undefined; }
        try { slots = ctx.get("slots") || ctx.slots; } catch { slots = undefined; }
        if (!tabs || typeof tabs.register !== "function" || !slots || typeof slots.inject !== "function") return false;
        registered = true;
        ctx.effect(() => tabs.register({
          id: PLUGIN_ID, kind: TAB_KIND, priority: "extension",
          title: () => translate(langBus.getSnapshot(), "panelTitle"),
        }), "dsh-api: api tab type");
        ctx.effect(() => slots.inject("sidebar.right.pane.tab", () => slots.register({
          name: "sidebar.right.pane.tab", key: PLUGIN_ID,
        }, ApiPanel)), "dsh-api: api tab body");
        ctx.effect(() => slots.inject("sidebar.right.pane.tab.title", () => slots.register({
          name: "sidebar.right.pane.tab.title", key: PLUGIN_ID,
        }, ApiTabTitle)), "dsh-api: api tab title");
        return true;
      };
      if (!registerTab()) {
        let tries = 0;
        const timer = window.setInterval(() => {
          tries += 1;
          if (registerTab() || tries >= 120) window.clearInterval(timer);
        }, 250);
        ctx.effect(() => () => window.clearInterval(timer));
      }
    }

    exports.apply = apply;
    exports.inject = ["slots"];
    exports.name = "dsh-api-client";
    return module.exports;
  },
});
