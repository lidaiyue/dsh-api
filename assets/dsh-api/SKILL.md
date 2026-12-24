---
name: dsh-api
description: "Generate, update, or add test cases to dsh-api workspace files (api/collection.json and api/environments.json) so the DeepSeek Harness API panel loads them cleanly. Use when asked to create or edit API definitions, request examples, environments, assertions, or variable extractions for dsh-api."
---

# dsh-api 数据文件规范

为工作区生成或修改 `dsh-api` 插件数据时，直接写入工作区根目录下的：

- `api/collection.json`（接口集合与测试用例）
- `api/environments.json`（团队共享环境 `baseUrl`、公共 Header、非敏感变量）
- `api/environments.local.json`（可选、建议加入 `.gitignore`：个人私有覆盖文件，用于存放 `token`/密码等敏感凭证，发请求时按环境 `id`/`name` 自动覆盖共享配置）

每次修改已有文件前，**先读取现有内容并做增量合并**，保留用户已有的接口、`id`、`cases`、`hidden` 和环境配置，不要整文件覆盖。

## 1. `api/collection.json`

顶层必须是对象，固定 `version: 1`，并包含 `folders`、`interfaces`、`cases` 三个数组：

```json
{
  "version": 1,
  "folders": [],
  "interfaces": [
    {
      "id": "api_user_get",
      "folderId": "",
      "name": "查询用户详情",
      "method": "GET",
      "path": "/api/users/{id}",
      "description": "根据用户 ID 查询详情",
      "controller": "UserController",
      "controllerComment": "用户接口",
      "module": "user-service",
      "headers": [
        { "key": "X-Tenant", "value": "default", "enabled": true, "type": "String", "required": false, "description": "租户标识" }
      ],
      "query": [
        { "key": "withRole", "value": "true", "enabled": true, "type": "Boolean", "required": false, "description": "是否返回角色" }
      ],
      "pathParams": [
        { "key": "id", "value": "{{userId}}", "enabled": true, "type": "Long", "required": true, "description": "用户 ID" }
      ],
      "body": { "mode": "none", "content": "" },
      "responses": [
        {
          "status": 200,
          "description": "成功",
          "schema": "R<UserVO>",
          "example": "{\n  \"code\": 0,\n  \"data\": {\n    \"id\": 1,\n    \"name\": \"admin\"\n  }\n}"
        }
      ]
    }
  ],
  "cases": [
    {
      "id": "case_user_get_ok",
      "interfaceId": "api_user_get",
      "name": "正常查询",
      "environmentId": "env_dev",
      "overrides": {
        "headers": [],
        "query": [],
        "pathParams": [{ "key": "id", "value": "1" }],
        "body": { "mode": "none", "content": "" }
      },
      "assertions": [
        { "type": "status", "op": "eq", "value": 200 },
        { "type": "jsonPath", "op": "eq", "path": "$.code", "value": 0 },
        { "type": "header", "op": "exists", "path": "content-type" },
        { "type": "responseTime", "op": "lt", "value": 1000 }
      ],
      "extract": [
        { "name": "userName", "path": "$.data.name" }
      ]
    }
  ]
}
```

### 硬性校验规则（错一条整个文件无法加载）

- **ID 格式**：`id`、`folderId`、`interfaceId`、`environmentId`（非空时）必须匹配 `^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$`，同类实体内不得重复。
- **引用完整性**：
  - `interfaces[].folderId` 为 `""`，或必须存在于 `folders[].id`。
  - `folders[].parentId` 为 `""`，或必须存在于 `folders[].id` 且不能等于自身。
  - `cases[].interfaceId` 必填，必须存在于 `interfaces[].id`。
- **分组展示**：左侧接口树优先按 `module` + `controller`（有 `controllerComment` 时显示注释）分组，`folderId` 通常留 `""` 即可。
- **名称**：`name` 必填、≤ 200 字符、**不能包含 `\r`、`\n`、`\t`**。
- **请求方法与路径**：
  - `method` 仅允许：`GET`、`POST`、`PUT`、`DELETE`、`PATCH`、`HEAD`、`OPTIONS`。
  - `path` 必须以 `/` 开头（路径变量用 `{id}` 形式，不要带域名和 `?query`）。
- **参数行**（`headers` / `query` / `pathParams`）：
  - 每项为 `{ key, value, enabled?, type?, required?, description? }`。
  - `value` 必须是字符串（没有默认值时填 `""`）；`key` 不能为空。
- **请求体** `body`：
  - `mode` 仅允许：`none`、`json`、`raw`、`urlencoded`、`form`。
  - `mode: "none"` 时 `content` 必须为空字符串 `""`；`mode: "json"` 时 `content` 为合法 JSON 字符串，可附带 `schema`（类型名，≤ 200 字符）；`mode: "form"` 为 `multipart/form-data`，每行 `key=value`，上传工作区文件用 `file=@相对路径`（限当前工作区内，≤ 16MB）。
- **响应** `responses[]`（最多 20 项）：
  - `status` 必须是 `100`~`599` 的整数；`schema` 和 `example` 必须是字符串（`example` 需序列化为 JSON 字符串，不要直接放对象）。
- **用例断言** `assertions[]`：
  - `type` 仅允许：`status`、`jsonPath`、`header`、`responseTime`。
  - `op` 仅允许：`eq`、`contains`、`exists`、`lt`（`responseTime` 会强制为 `lt`）。
  - `type` 为 `jsonPath` 或 `header` 时，**`path` 必填**（如 `$.code`、`content-type`）。
  - `op` 不为 `exists` 时提供 `value`；`status` 和 `responseTime` 的 `value` 必须是非负数字。
- **变量提取** `extract[]`：
  - `name` 匹配 `^[A-Za-z_][A-Za-z0-9_.-]{0,99}$`，`path` 必填（JSONPath，如 `$.data.token`）。
- **可选字段**：`source: { file, line, controller? }`（代码定位）、`hidden: true`（隐藏显示）。
- **数量上限**：`folders` ≤ 500，`interfaces` ≤ 5000，`cases` ≤ 5000，`headers`/`query`/`pathParams`/`assertions` ≤ 100，`extract` ≤ 50。

## 2. `api/environments.json`

```json
{
  "version": 1,
  "environments": [
    {
      "id": "env_dev",
      "name": "dev",
      "baseUrl": "http://127.0.0.1:8080",
      "headers": [
        { "key": "Authorization", "value": "Bearer {{token}}" }
      ],
      "variables": [
        { "key": "userId", "value": "1" },
        { "key": "token", "value": "" }
      ]
    }
  ]
}
```

### 硬性校验规则

- `version` 固定为 `1`，`environments` 最多 50 项。
- `baseUrl` 为 `""` 或合法的 `http://` / `https://` 地址（不要以 `/` 结尾）。
- `variables[].key` 匹配 `^[A-Za-z_][A-Za-z0-9_.-]{0,99}$`，同一环境内忽略大小写不得重复；`value` 必须是字符串。
- 在接口中引用变量使用 `{{key}}` 语法（URL/Header 禁止含换行符，请求体允许包含多行值）。
- 个人敏感变量（如真实 `token`、密码、API Key）应写入 `api/environments.local.json`（与 `api/environments.json` 结构完全一致，仅需填写要覆盖的环境 `id`/`name` 及字段），并提醒用户将该文件加入 `.gitignore`。

## 3. 写入后必须自检

写入或修改 JSON 后，使用本 skill 资源目录上一级的 `lib/api/store.js` 校验（将 `<SKILL_BASE_DIR>` 替换为 `<skill_resources>` 中给出的 Base directory）：

```sh
node --input-type=module -e '
import { readFile } from "node:fs/promises";
import { sanitizeCollection, sanitizeEnvironments } from "<SKILL_BASE_DIR>/../../lib/api/store.js";
sanitizeCollection(JSON.parse(await readFile("api/collection.json", "utf8")));
console.log("collection.json OK");
for (const file of ["api/environments.json", "api/environments.local.json"]) {
  try {
    const raw = await readFile(file, "utf8");
    sanitizeEnvironments(JSON.parse(raw));
    console.log(file + " OK");
  } catch (err) {
    if (err && err.code !== "ENOENT") throw err;
  }
}
'
```

校验通过后，提醒用户在 DSH Web 右栏「接口」面板点击**刷新**即可看到更新（面板不会自动监听文件变化）。
