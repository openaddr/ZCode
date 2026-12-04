/**
 * mae 产品身份(构建期唯一出口)——specs/mae/identity-isolation.md、specs/mae/README.md D10/D14。
 *
 * 本文件是 mae fork 的自有新增文件,不与上游合并冲突;上游 desktop-product-identity.mjs
 * 只做 ≤10 行薄挂接(委托本模块)。规则:
 * - 任何构建路径和 ZCODE_ENV 均默认生成 mcode 身份（D14）。
 * - 官方(production/preview)身份仅在显式 `ZCODE_ALLOW_OFFICIAL_IDENTITY=1` 时可解析;
 *   未授权却显式请求官方身份(如 `ZCODE_PREVIEW_IDENTITY=1`)时构建期直接抛错。
 * - 身份轴与 ZCODE_ENV 轴正交:ZCODE_ENV 只决定后端环境与产物 _TEST 后缀,不再决定身份。
 */
import { homedir } from "node:os";
import { MCODE_IDENTITY } from "@zcode/shared/mcode-identity";
import { join, win32 } from "node:path";

/** 授权开关:允许解析官方(production/preview)身份的唯一钥匙(值固定拼写 `1`)。 */
export const ZCODE_ALLOW_OFFICIAL_IDENTITY_ENV = "ZCODE_ALLOW_OFFICIAL_IDENTITY";

export function isOfficialIdentityAuthorized(env = process.env) {
  return env[ZCODE_ALLOW_OFFICIAL_IDENTITY_ENV]?.trim() === "1";
}

/**
 * mae 感知的产品身份路由(D14 默认翻转 + 授权守卫)。
 *
 * 上游 desktop-product-identity.mjs 把自己解析出的事实(isPreviewRequested / officialFlavor)
 * 传入本函数,避免本模块反向依赖上游造成循环引用。语义:
 * - 未授权:`ZCODE_PREVIEW_IDENTITY=1` 是唯一的身份轴显式官方请求,直接抛错(防误产守卫);
 *   其余一切(含 ZCODE_ENV=production)默认生成 mcode 身份。
 * - 已授权:完全沿用上游官方 flavor 语义(ZCODE_ENV=production → production,test → preview,
 *   ZCODE_PREVIEW_IDENTITY=1 → preview),供对照调试。
 */
export function resolveMaeAwareProductFlavor(env, { isPreviewRequested, officialFlavor }) {
  if (!isOfficialIdentityAuthorized(env)) {
    if (isPreviewRequested) {
      throw new Error(
        `refusing to build official "${officialFlavor}" identity: set ${ZCODE_ALLOW_OFFICIAL_IDENTITY_ENV}=1 to explicitly allow it, ` +
          "or unset ZCODE_PREVIEW_IDENTITY to build the default mcode identity (specs/mae/identity-isolation.md)",
      );
    }
    return MCODE_IDENTITY.flavor;
  }
  return officialFlavor;
}

/**
 * Electron 运行名由构建身份决定。Main 通过 resolveMcodeProductRoot 独立设置 profile 和单实例锁的位置。
 */
export function resolveMaeRuntimeApplicationName({ isLocalDevelopmentRuntime, productFlavor }) {
  if (productFlavor === MCODE_IDENTITY.flavor) {
    return isLocalDevelopmentRuntime ? MCODE_IDENTITY.development.name : MCODE_IDENTITY.productName;
  }
  return isLocalDevelopmentRuntime
    ? "ZCode Dev"
    : productFlavor === "preview"
      ? "ZCode Preview"
      : "ZCode";
}

/** 安装身份定目录，运行时显示名覆盖仅用于窗口与测试。 */
export function resolveMcodeProductRoot({ isPackaged, appData, localAppData, platform = process.platform }) {
  const directoryName = isPackaged ? MCODE_IDENTITY.flavor : MCODE_IDENTITY.development.name;
  if (platform === "win32") {
    const localRoot = localAppData?.trim() || win32.join(homedir(), "AppData", "Local");
    return win32.join(localRoot, directoryName);
  }
  return join(appData, directoryName);
}
