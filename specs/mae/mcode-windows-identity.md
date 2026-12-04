# mcode Windows 首发身份

## 产品规则

| 范围 | 首发值 |
| --- | --- |
| 产品显示名、开始菜单和卸载列表 | `mcode` |
| Windows 安装包与主程序 | `mcode-<CalVer>-win-x64.exe`、`mcode.exe` |
| Windows appId 和任务栏 AUMID | `dev.mcode.app` |
| 深链接与 Explorer 右键菜单键 | `mcode://`、`mcode.openWorkspace` |
| Windows 正式版与开发态数据根 | `%LOCALAPPDATA%\mcode`、`%LOCALAPPDATA%\mcode-dev` |
| 开发态名称与 AUMID | `mcode-dev`、`dev.mcode.app.dev` |

首发按全新安装初始化。产品 slug 是安装、Windows Shell 和默认目录的稳定标识。显示名与 slug 分开定义，初始值均为 `mcode`。默认构建生成 mcode 身份，显式授权的上游对照构建选择对应的 ZCode 身份。后端环境与安装身份是独立设置。

## 所有者和接口

- 共享的纯 ESM 产品定义供构建脚本、运行时和界面读取。构建层将其投影到 Electron 元数据、NSIS、产物名和界面文字。
- Windows NSIS 管理本安装范围的 URL 关联及卸载清理，安装器提示读取产品显示名。打包的 Main 验证并路由本产品链接，打开外部工作区前用产品显示名请求确认。Explorer 菜单适配器使用本产品的键，并按界面语言更新说明。
- Main 启动时确定产品默认根。根下 `profile` 放 Electron userData，`profile/session` 放 sessionData，`.zcode` 是 Host 与内嵌 Agent 的存储结构，`dts` 放 DTS 配置、台账、工具和问题工作区。开发态有独立根和单实例锁。产品根与系统用户 home 分开，其位置由平台或显式测试目录确定。
- 用户设置中的业务数据目录选择通过固定默认根里的启动设置持久化。当前安装目录继续由现有守卫校验。Main 向 Host、Agent 和 DTS 下发已解析的绝对路径。DTS 的 HTTP、MCP stdio 及桌面设置共用同一个 DTS 根，首次安装允许尚未配置平台，打开 DTS 设置后选择平台。显式配置路径无法读取或配置非法时返回可诊断错误。
- 安装、Shell 命令与 DTS 启动都支持带空格和中文的绝对路径。DTS 从模块 URL 获取文件路径时使用 Node 的文件 URL 转换。

```mermaid
flowchart LR
  Identity["产品定义"] --> Package["Windows 构建与 NSIS 注册"]
  Identity --> Main["Main 确定默认根与生效业务目录"]
  Main --> Profile["在 ready 前设置 Electron profile"]
  Profile --> Lock["获取单实例锁"]
  Lock --> Host["启动 Host 与 Agent"]
  Lock --> Dts["装配 DTS HTTP 与 MCP stdio"]
```

## 验收

| 场景 | 可观察结果 |
| --- | --- |
| Windows x64 洁净安装 | 产物、PE 产品名、安装菜单、卸载项及应用标题使用 mcode，系统把 mcode URL 交给本安装。 |
| 首次打开、重启和第二次启动 | 初始化产品目录，重启读取同一个 profile 与业务数据。第二次启动激活同一身份的实例。 |
| 从 Windows 打开 `mcode://` 工作区链接 | 已运行的 mcode 实例显示含产品名的确认框，确认后打开链接指定的目录。 |
| 正式版、开发态与官方 ZCode | 各自的 profile 和实例锁隔离。mcode 与 ZCode 的 Shell 注册分别属于各自产品。 |
| DTS 配置和会话 | 桌面写入的配置对 HTTP 与 MCP stdio 同时生效，两面读到同一台账和问题工作区。 |
| 安装路径含空格和中文 | 快捷方式、工作区参数和 DTS 模块入口解析正确。 |
| 卸载 | 清除本安装拥有的协议与 Shell 注册，用户数据保存在安装目录外。 |
