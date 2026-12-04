export const MCODE_IDENTITY: Readonly<{
  flavor: "mcode";
  productName: string;
  appId: string;
  scheme: string;
  windowsOpenWorkspaceVerb: string;
  linuxExecutableName: string;
  linuxPackageName: string;
  cuaHelperInstallVariant: "mcode";
  development: Readonly<{ name: string; appId: string }>;
}>;
export const MCODE_PRODUCT_ROOT_ENV: "MCODE_PRODUCT_ROOT";

export function resolveDesktopDeepLinkScheme(flavor: string): string;
