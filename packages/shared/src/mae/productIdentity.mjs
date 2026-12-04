// 产品 slug 控制安装身份与命名空间。展示名独立取值，改文案不会重建身份。
const slug = "mcode";
const appId = `dev.${slug}.app`;

export const MCODE_IDENTITY = Object.freeze({
  flavor: slug,
  productName: "mcode",
  appId,
  scheme: slug,
  windowsOpenWorkspaceVerb: `${slug}.openWorkspace`,
  linuxExecutableName: slug,
  linuxPackageName: slug,
  cuaHelperInstallVariant: slug,
  development: Object.freeze({
    name: `${slug}-dev`,
    appId: `${appId}.dev`,
  }),
});

export const MCODE_PRODUCT_ROOT_ENV = "MCODE_PRODUCT_ROOT";

export function resolveDesktopDeepLinkScheme(flavor) {
  return flavor === MCODE_IDENTITY.flavor ? MCODE_IDENTITY.scheme : "zcode";
}
