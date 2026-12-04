import { MCODE_PRODUCT_ROOT_ENV } from "./productIdentity.mjs";

/** 用户级配置以 Main 装配的产品根为准。独立工具按自身的环境解析用户目录。 */
export function resolveMaeAwareUserHomeDir(env: {
  [MCODE_PRODUCT_ROOT_ENV]?: string;
  ZCODE_DESKTOP_HOME_DIR?: string;
  HOME?: string;
  USERPROFILE?: string;
} = process.env): string | undefined {
  return (
    env[MCODE_PRODUCT_ROOT_ENV]?.trim() ||
    env.ZCODE_DESKTOP_HOME_DIR?.trim() ||
    env.HOME?.trim() ||
    env.USERPROFILE?.trim() ||
    undefined
  );
}
