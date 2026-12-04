# P0 — 产品身份与数据隔离规格

当前命名、启动顺序和 Windows 验收由 [mcode Windows 首发身份](mcode-windows-identity.md) 定义。

- 默认构建产出 mcode 身份。上游对照构建通过 `ZCODE_ALLOW_OFFICIAL_IDENTITY=1` 显式授权，身份选择与 `ZCODE_ENV` 分开。
- 安装、进程、单实例锁、Electron profile、协议和 Shell 注册按同一产品身份装配。
- Windows Main 使用 Local AppData 下的产品根。正式与开发态分别派生数据根，设置中的自定义目录仅重定向业务存储。项目目录与系统用户 home 分别保有自己的语义。
- Host 和 Agent 接收 Main 装配的用户配置、业务存储、会话数据库和邮箱路径。项目级配置由项目路径解析。
- 首次安装只初始化 mcode 路径和系统登记。

## D3 定稿:用户级存储隔离全景与豁免清单(2026-10-22,#23/#26)

**口径**:mae 身份(默认)下,本机用户级数据、运行态与配置存储完全隔离于 `<mcodeRoot>/.zcode`;官方 `~/.zcode` 除下表「有意共享」外零写入、零读取依赖。官方身份(`ZCODE_ALLOW_OFFICIAL_IDENTITY=1`)保留上游全部语义。隔离轴六条:`setDataBaseDir(<mcodeRoot>)`(启动早期,优先级高于 env)、`MCODE_PRODUCT_ROOT`(setting.json 与用户级 hooks/MCP/插件配置基目录)、`ZCODE_STORAGE_DIR`(Agent 侧 exec/剪贴板/SEA/工作流/user script workflow/插件/技能/standalone 设备态)、`ZCODE_SESSION_DB_PATH`(会话 DB)、`ZCODE_MAILBOX_ROOT`(会话邮箱,#31)、`ZCODE_DATA_BASE_DIR`(host 透传共享凭证等)。

### 目录级全景表

| 目录/内容 | mae 归属 | 轴/依据 |
| --- | --- | --- |
| `<mcodeRoot>/.zcode`(业务数据根) | mae 独占 | `setDataBaseDir` 启动挂接(#9) |
| `<mcodeRoot>/.zcode/v2/setting.json`(主进程+host) | mae | `MCODE_PRODUCT_ROOT`(#9/#24) |
| 同上(早期 Chromium HW accel 布尔,只读) | mae | 与启动 setting.json 同根解析(#31) |
| 同上（v4 早期界面语言，只读） | mae | 复用启动设置文件解析，保留显式桌面 home 覆盖 |
| `<mcodeRoot>/.zcode/cli/memory-diagnostics`（v4 内存诊断） | mae | Agent 写入跟随 `ZCODE_STORAGE_DIR`，桌面归档跟随同一数据根。独立 CLI 与授权官方身份保留各自的默认根 |
| `<mcodeRoot>/.zcode/cli/config.json`(用户级 hooks/MCP/插件配置,四端:hooksService、mcpSyncService、CLI file-config 读写、desktop 设置页 mcpUserDirectory)、`.zcode/security`(services + CLI 执行侧 trust store) | mae | `resolveMaeAwareUserHomeDir`(#25/#31) |
| `<mcodeRoot>/.zcode/cli/workflows`(动态工作流)、`<mcodeRoot>/.zcode/workflows`(user script workflow 分类/按名解析) | mae | `ZCODE_STORAGE_DIR` 优先(#24/#31) |
| `<mcodeRoot>/.zcode/cli/db/db.sqlite`(会话 DB) | mae | `ZCODE_SESSION_DB_PATH` 注入(#24 补遗) |
| `<mcodeRoot>/.zcode/mailbox`(会话邮箱) | mae | `ZCODE_MAILBOX_ROOT` 注入(#31) |
| exec 输出/剪贴板/SEA 运行时工具/插件存储/技能存储 | mae | `ZCODE_STORAGE_DIR`(#24) |
| computer-use helper(dev 兜底)与 run 目录、诊断导出收集 | mae | #9 兜底 mae 化 + #24 `getZCodeHomeRootDir()` |
| 共享凭证/telemetry-state/个人 provider 配置(`.zcode/v2`;CLI standalone 设备态含 `ZCODE_STORAGE_DIR` 优先级,`ZCODE_HOME` 显式覆盖轴保留) | mae | `ZCODE_DATA_BASE_DIR` host 透传 + `ZCODE_STORAGE_DIR`(#31) |
| Electron userData/sessionData/单实例锁(`<mcodeRoot>/profile`) | mae | 身份轴(#8) |
| `~/.zcode/cli/log`、`~/.zcode/cli/rollout|debug` | **有意共享** | append 型诊断流,豁免清单 |
| `~/.zcode/commands` | **有意共享** | 用户手写命令资产,双端可用 |
| `~/.claude/*`、`~/.claude.json`(记忆接口/导入) | **跨工具导入** | Claude 生态只读互通 |
| 项目级 `.zcode`、`.agents/skills`、`.agents/mcp.json` | 项目所有 | workspace 参数 join,非用户级 |
| 远程主机 `~/.zcode/server` 等 | 远程主机轴 | 在远端 HOME 解析,不落本机 |

### 有意共享清单(与 `scripts/audit-mae-user-paths.mjs` WHITELIST 同源)

agent 日志目录;模型轨迹 rollout/debug(写入端 runner-debug + 读取端 modelTrajectoryFileTail);自定义命令目录(commandsService + 设置页路径提示);用户记忆接口(`~/.claude/memory`);`.claude`/`.claude.json` 跨工具导入(output-style/settings/claude-native 会话导入等);项目级 `.zcode` 与 `.agents/skills`;onboarding 使用证据对官方会话库的只读探测(env 轴注入时跟随 agent 轴);远程主机轴路径。

### 已取消项(固化记录,后续会话不再重启)

- `.zcode` 常量化重构(全仓 107 处)——以 audit 门禁替代,机械拦截新增散点。
- 项目级 `.zcode` 目录改名——项目所有,双工具对等,保持。
- 单层目录方案 B(`<mcodeRoot>` 下直接平铺,不再嵌 `.zcode`)——维持双层,与上游存储结构对齐减小同步面。

### 门禁与漏网登记

门禁:`pnpm audit:mae-user-paths`(接入 `verify:pre-push` 与 `test:architecture`),扫描 `apps/zcode-cli/packages/*/src` 与 `packages/*/src` 的 HOME 直拼 `.zcode` 模式(join(homedir(), ".zcode") / join(home 变量, ".zcode") / ".zcode" 首段 join / 整串 "~/.zcode" 字面量),语义放行已挂接形态(env 轴兜底、mae 身份三元、参数/配置优先),白名单与上表同源;白名单外命中即非零退出。自测:`scripts/test/audit-mae-user-paths.test.mjs`(注入假散点应红、白名单项全绿、known-leftover 组保持清空)。

漏网收口记录(#31,known-leftover 白名单组已清空,ratchet 由自测空组断言把守):七项全部薄挂接——CLI 执行侧 workspace hook trust store 与 CLI 插件配置默认基目录挂 `resolveMaeAwareUserHomeDir`(与 services #25 同链,四端同一份 config.json/trust store);user script workflow 分类/按名解析根挂 `ZCODE_STORAGE_DIR`(#24 同轴);早期 Chromium HW 布尔复用启动 bootstrap 的 mae 感知 setting.json 解析;standalone 设备态挂 `ZCODE_STORAGE_DIR`(`ZCODE_HOME` 显式覆盖轴保留)、services telemetryCore 设备态统一走数据基目录轴(显式 homeDir 优先);会话邮箱经桌面注入 `ZCODE_MAILBOX_ROOT`。边界核实两项结论(#31):(a) desktop `mcpUserDirectory` 的 HOME 解析确需挂 `MCODE_PRODUCT_ROOT`(核实时用户级 MCP 仍读写官方 `~/.zcode/cli/config.json`,与 #25 错位),已一并收口;(b) shell 侧 `$HOME/.zcode` 引用全部为远程主机轴(`$HOME/.zcode/server`,SSH 在远端 HOME 解析,白名单 remote-host-path 组同源)或官方身份工具脚本(macOS doctor 诊断、上游发行版 installer 的 `$HOME/.zcode/runtime`),无本机 mae 实体,记录不动。扫描器已知局限(动态段展开与 shell 字符串)保留,形态化收口以本节记录为准。

## 守卫与测试

- 新增单测文件(纯新增,rebase 不可冲掉):断言默认 flavor = mae;断言未设授权 env 时解析官方身份抛错。挂接被 rebase 冲掉时该测试变红,即"防丢网"。
- Windows 数据根沿用 paths.ts 现有防护(base 不得指向应用安装目录)。

## 验收场景

1. 全新克隆、不设任何 env,分别经 `pnpm bundle:desktop` 与 mae 专属构建入口构建 → 产物名/appId 均为 mae。
2. 官方版运行中启动 mae → 打开新窗口,互不激活;反向同样。
3. 双方各自产生数据(会话/登录态/窗口状态)后,检查 `<mcodeRoot>/.zcode`、`<mcodeRoot>/profile` 与官方对应目录互不相交。
4. 人为移除任一挂接行(模拟 rebase 丢失)→ 默认身份单测失败。
