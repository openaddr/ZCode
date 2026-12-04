/**
 * mae:mae-identity.mjs 的手写声明(与 desktop-product-identity.d.mts 同一约定:
 * 仓库未开启 allowJs,main 侧与配置文件导入本模块时靠本文件获得类型)。
 */
export type MaeProductFlavor = "mcode";

export function isOfficialIdentityAuthorized(
  env?: Record<string, string | undefined>,
): boolean;
export function resolveMaeAwareProductFlavor(
  env: Record<string, string | undefined>,
  facts: {
    isPreviewRequested: boolean;
    officialFlavor: "production" | "preview";
  },
): "mcode" | "production" | "preview";
/** 运行名链:mcode / 开发态 mcode-dev;官方身份保留上游命名。 */
export function resolveMaeRuntimeApplicationName(options: {
  isLocalDevelopmentRuntime: boolean;
  productFlavor: "mcode" | "production" | "preview";
}): string;
/** 从平台数据目录与运行类型派生 mcode 产品根。 */
export function resolveMcodeProductRoot(options: {
  isPackaged: boolean;
  appData: string;
  localAppData?: string;
  platform?: string;
}): string;
