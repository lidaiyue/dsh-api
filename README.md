# dsh-api

DeepSeek Harness Web 右栏 API 测试工具：从 Java / Spring 项目检测已有接口，在工作区文件中维护接口集合、环境变量、请求调试、用例与断言。

## 安装

```sh
dsh plugin --profile web add @lidaiyue/dsh-api
```

或从 GitHub 安装：

```sh
dsh plugin --profile web add https://github.com/lidaiyue/dsh-api
```

重启 `dsh web` 并刷新页面即可使用。

## 快捷键

- `⌘3` / `Ctrl+3`：打开或收起 API 面板；API 面板已显示时再按一次收起右侧栏（与数据库面板的 `⌘2` 一致）。在浏览器标签页中若组合键被系统抢占，macOS 下也可用 `⌃3`，建议通过 PWA 安装 DSH Web。

## 快速开始

1. 打开右栏「接口」面板（`⌘3` / `Ctrl+3`），点击「检测项目接口」（不会自动扫描）。
2. 检测弹窗可用 Maven 模块筛选并只勾选需要的接口；确认后写入 `api/collection.json`，并按 `server.port` / `context-path` 建议默认环境。
3. 左侧接口列表按 Controller 分组（有中文类注释时显示中文注释，否则显示 Controller 名），接口支持拖动排序，不提供手工新建接口/分组。
4. 接口的请求参数、Header、JSON Body 示例与返回示例由代码自动初始化（解析 `@RequestParam` / `@PathVariable` / `@RequestHeader` / `@RequestBody` 与本地 DTO 字段，以及方法返回类型）；「文档」页根据接口定义自动生成参数与响应说明。
5. 选择环境后发送请求；保存为用例并添加状态码 / JSONPath / Header / 耗时断言；响应可用 JSONPath 提取变量供后续 `{{token}}` 引用，批量运行用例查看通过/失败汇总。

## 数据文件

数据保存在当前工作区 `api/` 目录，便于提交 Git 团队共享：

- `api/collection.json`：`folders`、`interfaces`、`cases`（version: 1）
- `api/environments.json`：团队共享的环境 `baseUrl`、公共 Header、非敏感变量列表（version: 1）
- `api/environments.local.json`（可选，建议加入 `.gitignore`）：个人私有覆盖文件（同结构），发请求时按环境 `id`/`name` 自动覆盖 `baseUrl`、`headers`、`variables`，避免把个人 `token` / 密码提交到 Git

```json
{
  "version": 1,
  "environments": [
    {
      "id": "env_dev",
      "name": "dev",
      "baseUrl": "http://127.0.0.1:8080",
      "headers": [],
      "variables": [
        { "key": "username", "value": "admin" }
      ]
    }
  ]
}
```

## 接口检测

支持 Java / Spring 多模块项目：

- 按最近的 `pom.xml` 归属 **Maven 模块**（读取 `<artifactId>`，忽略 `<parent>` 与依赖段），检测结果与导入后的左侧分组都按模块归类
- 深度遍历到 Java 包深层（最多 24 层目录、60000 条目、5000 个接口），支持 `src/main/java/com/...` 深层包与 `@RequestMapping("wfFlow")` 这类无前导斜杠路径
- 类级 `@RestController` / `@Controller` + `@RequestMapping`，方法级 `@GetMapping` / `@PostMapping` / `@PutMapping` / `@DeleteMapping` / `@PatchMapping` / `@RequestMapping(method = ...)`
- 类内 `static final String` 路径常量
- `@PathVariable`、`@RequestParam`、`@RequestHeader`、`@RequestBody` 参数提示
- `application*.yml/.properties` 中的 `server.port` 与 `server.servlet.context-path` 用于建议 `baseUrl`
- 跳过 `node_modules`、`.git`、`target`、`build`、`dist`、`test` 等目录

检测初始化时只导入勾选的接口；重新检测会标记新增 / 已存在 / 已变更接口，只合并勾选项，不覆盖手工编辑的文档与用例。

## 显示与隐藏

- 初始化检测时未勾选的接口不会写入集合；之后可通过「检测接口」再次导入
- 工具栏「显示管理」可按 Maven 模块分组勾选接口是否在左侧接口树中显示；隐藏只设置 `hidden: true`，不会删除接口或用例
- 单个接口详情页右上角眼睛按钮可快速隐藏 / 显示，左侧底部「显示已隐藏」可临时查看隐藏接口

## 安全

- 所有路由校验工作区边界、同源/回环请求，仅接受当前工作区 `cwd`。
- 请求通过服务端代理发送，解决浏览器 CORS；限制超时与响应体大小，仅允许 `http/https`。
- 数据写入限定在 `api/collection.json`、`api/environments.json` 与 `api/environments.local.json`，原子写入且权限 `0600`。
- `form`（`multipart/form-data`）请求支持 `field=@relative/path/to/file` 上传工作区文件（经 `realpath` 校验限制在当前工作区内，单文件上限 16MB）。
- 首版不执行任意 pre/post JS 脚本，使用声明式断言与变量提取。

## AI 对话生成（内置 Skill）

安装并启用 `dsh-api` 后，插件会自动向 DSH 注册内置 Skill `dsh-api`（无需手动复制到 `~/.dsh/skills/`，卸载插件自动移除）。

- 直接在对话中让 AI 为项目生成或补全接口、`api/environments.json` 环境配置或 `cases` 测试用例/断言/变量提取即可。
- Skill 内置完整字段规范与 `sanitizeCollection` / `sanitizeEnvironments` 自检命令，写入后 AI 会自动校验格式。
- 面板不会自动监听文件变化，AI 修改完成后点击右栏「接口」面板的「刷新」按钮即可加载最新内容。

> 如环境未启用 `skills` 服务，插件会自动跳过 Skill 注册，不影响面板和接口调试功能。

## 导入接口

工具栏「导入」支持粘贴文本或选择本地文件（暂不支持 YAML）：

- OpenAPI 3.x / Swagger 2.x JSON（解析 `servers` / `host`、`$ref` Schema 示例、参数与响应）
- Postman Collection v2.x JSON（递归解析目录、URL 参数、Header、`raw` / `urlencoded` / `formdata` 请求体）
- cURL 命令（支持多行续行、`-X`、`-H`、`-d`、`-F`、`-G`、`-u`）

## 后续路线

- 其他扫描器：Express / Koa / NestJS / Next.js、FastAPI / Flask / Django、Go Gin / Echo
- 本地 Mock Server、批量测试报告导出与 CLI/CI 运行
- AI 辅助补全文档、生成断言与失败分析

## License

[MIT](LICENSE)
