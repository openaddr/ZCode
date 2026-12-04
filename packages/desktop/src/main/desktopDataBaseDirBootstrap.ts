import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { setDataBaseDir } from "@zcode/services/node";
import { ZCODE_PRODUCT_FLAVOR } from "@zcode/shared";
import { ZCODE_CREDENTIALS_FILE_ENV } from "@zcode/shared/credential-security";
// mae: 数据根决策委托自有身份模块(specs/mae/identity-isolation.md,issue #9)
import { resolveMaeAwareUserHomeDir } from "@zcode/shared/mae";
import { MCODE_IDENTITY, MCODE_PRODUCT_ROOT_ENV } from "@zcode/shared/mcode-identity";
import { resolveMcodeProductRoot } from "../../scripts/mae-identity.mjs";
import { getElectronAppPath, isElectronAppPackaged } from "./desktopElectronApp.js";

/** Main 决定产品根，Host/Agent 只读取 Main 传入的值。 */
export function getDesktopMcodeProductRoot(): string | undefined {
  if (ZCODE_PRODUCT_FLAVOR !== MCODE_IDENTITY.flavor) return undefined;
  const override =
    process.env[MCODE_PRODUCT_ROOT_ENV]?.trim() ||
    process.env.ZCODE_DESKTOP_HOME_DIR?.trim() ||
    process.env.ZCODE_DATA_BASE_DIR?.trim();
  return override ? resolve(override) : resolveMcodeProductRoot({
    isPackaged: isElectronAppPackaged(),
    appData: getElectronAppPath("appData"),
    localAppData: process.env.LOCALAPPDATA,
  });
}

export function resolveBootstrapSettingsFile(
  homePath: string = getDesktopMcodeProductRoot() ?? resolveMaeAwareUserHomeDir() ?? homedir(),
): string {
  return join(homePath, ".zcode", "v2", "setting.json");
}

export function extractBootstrapDataBaseDir(rawValue: unknown): string | null {
  if (!rawValue || typeof rawValue !== "object") {
    return null;
  }

  const dataBaseDir = (rawValue as { dataBaseDir?: unknown }).dataBaseDir;
  if (typeof dataBaseDir !== "string") {
    return null;
  }

  const trimmed = dataBaseDir.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readBootstrapDataBaseDirFromDisk(
  settingsFile: string = resolveBootstrapSettingsFile(),
): string | null {
  if (!existsSync(settingsFile)) {
    return null;
  }

  try {
    const raw = readFileSync(settingsFile, "utf-8");
    return extractBootstrapDataBaseDir(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function applyEarlyDataBaseDirBootstrap(): string | null {
  // Bug 原因（评审 CR-01）：ZCODE_CREDENTIALS_FILE 是 Source Server Core 的进程装配，凭据路径解析
  // 会优先采用它。Desktop 从设置了该变量的 shell / launchctl 环境启动时，Main cipher、Host 凭据服务
  // 与 Agent 会整体改用外部指定的凭据库（例如 Server 自有库）。Desktop 不是该变量的合法来源，
  // 在任何凭据读写方创建、Host fork 之前删除一次，Main、Host 与 Agent 都只用 Desktop 数据根。
  delete process.env[ZCODE_CREDENTIALS_FILE_ENV];
  // mae: 产品根随 Main 装配，独立于文件选择器使用的 OS home。
  const productRoot = getDesktopMcodeProductRoot();
  if (productRoot) {
    process.env[MCODE_PRODUCT_ROOT_ENV] = productRoot;
    setDataBaseDir(process.env.ZCODE_DATA_BASE_DIR?.trim() || productRoot);
  } else {
    delete process.env[MCODE_PRODUCT_ROOT_ENV];
  }
  const dataBaseDir = readBootstrapDataBaseDirFromDisk();
  if (dataBaseDir) {
    // 启动早期就把 dataBaseDir 注入进来，避免 logger / crashReporter 先按默认 HOME 建目录，
    // 导致后续再切换到自定义目录时，日志和 crash dump 落在两套路径里。
    setDataBaseDir(dataBaseDir);
  }
  return dataBaseDir;
}
