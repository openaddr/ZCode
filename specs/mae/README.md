# mcode 独立桌面版

一句话:在 mae 分支上把 ZCode 桌面版定制为完全独立的应用 **mcode**——独立身份、独立数据、纯本地运行,与官方 ZCode 同机共存、零数据交集。

## 决策总表(2026-10-21 对齐记录)

| # | 决策 |
| --- | --- |
| D1 | 构建工具链用 mise 隔离(node 24.14.0 / pnpm 10.33.2,已落地) |
| D2 | 不对接官方账号体系;账号系统后置,后续自建 |
| D3 | Windows 本机应用数据以 `%LOCALAPPDATA%\mcode` 为默认根，开发态独立。见 [身份与隔离](identity-isolation.md) 和 [Windows 首发身份](mcode-windows-identity.md)。 |
| D4 | 桌面深链接协议为 `mcode://`，Windows 安装器登记关联。 |
| D5 | 自建更新通道后续实现，正式首发安装身份为 `dev.mcode.app`。 |
| D6 | 定制隔离纪律:新增文件优先(细则见 docs/mae/sync-runbook.md 附录);**AGENTS.md 为我方自有文件**(薄宪法层),上游规则快照在 `upstream-AGENTS.md`,同步时整体替换、冲突以 AGENTS.md 与 specs/mae/ 为准 |
| D7 | 纯本地模式:登录/套餐/分享/闲时/反馈/营销/奖励/手机远控/Bots/SSH·WSL·Docker 全部禁用且入口隐藏 |
| D8 | provider 目录裁剪:仅保留 API-key 型第三方与自定义配置;目录本地化,切断官方后台刷新 |
| D9 | 遥测:框架保留,端点置空(数据不出本机) |
| D10 | 产品名、产物和系统身份见 [mcode Windows 首发身份](mcode-windows-identity.md)。 |
| D11 | 仅出 Windows 桌面安装包,不单独发行 CLI/TUI/Web |
| D12 | 插件市场保留官方只读(浏览/安装/更新);本地创建插件不受影响 |
| D13 | 版本采用 CalVer `YYYY.MMDD.PATCH`(如 2026.1021.0);上游基线进 build-meta 并在关于页展示 |
| D14 | 默认构建产出 mcode 身份。官方对照身份须显式 `ZCODE_ALLOW_OFFICIAL_IDENTITY=1`，未授权请求官方身份时构建失败。 |
| D15 | **DTS 问题流本地化**:mae-flow-cloud 的 DTS 问题单处理在 mcode 内闭环(列表/发起/阶段可见/MR 全绿);本地服务双面承载+四件套工具+两道核验;详见 [dts-flow.md](dts-flow.md) |

## Patch 划分

| Patch | 范围 | 规格 |
| --- | --- | --- |
| P0 | 产品身份与数据隔离(双轴联动,必须一个 patch 完成) | [identity-isolation.md](identity-isolation.md) |
| P1 | 功能裁剪(feature gates + provider 目录 + 遥测置空;独立 patch,测试梳理量大) | [feature-gates.md](feature-gates.md) |
| P2 | 版本与品牌 | [versioning-branding.md](versioning-branding.md) |
| P3 | 后续项(远程工作区资源自建、自有账号、自建更新 feed、自建插件市场源) | 各规格末尾「后续项」 |
| P4 | DTS 问题流本地化(服务+工具+UI,7 张施工票) | [dts-flow.md](dts-flow.md) |

## 全局验收

- mcode 与官方 ZCode 同机安装并分别启动，profile、业务状态与 Shell 注册按身份隔离。 Windows 首次安装及二次启动按 [首发验收](mcode-windows-identity.md#验收) 验证。
- 网络审计:运行期对官方域名的请求仅剩用户自配模型 API(若有)与插件市场 GitHub 源。
- **自动化部分已覆盖(#34)**:E2E `packages/desktop/test/e2e/mae-acceptance.test.ts`(定向运行方式见文件头注释)机械验证目录零交集(官方 `%APPDATA%\ZCode`、`~/.zcode` 快照 diff,D3 豁免表排除)、单实例自洽(第二实例退出+首实例存活+进程数不变)与启动期官方域名 denylist(zcode.z.ai/bigmodel.cn/z.ai/api.z.ai/cdn-zcode.z.ai)零命中,证据(目录快照对比+请求清单)落 `ZCODE_E2E_ARTIFACT_DIR`。系统级全进程抓包(绕过应用层代理的原生流量)仍为人工步骤(#4)。
- 全新克隆、不设任何环境变量、任一构建入口 → 产物默认 mae 身份。
- `pnpm typecheck`、`pnpm lint`、`pnpm verify:pre-push` 真实通过。
- 触碰上游文件的每处已按 docs/mae/sync-runbook.md 附录三强制登记(≤10 行、`// mae:` 标记)。
