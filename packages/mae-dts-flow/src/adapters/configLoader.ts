import { readFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";

import {
  type DtsFlowConfig,
  DtsFlowConfigError,
  assembleConfig,
} from "../domain/config.js";

export interface LoadConfigOptions {
  /** 桌面装配或独立调用显式提供，HTTP 和 stdio 共用。 */
  dataRoot: string;
  /** 显式指定时文件必须存在。 */
  configPath?: string;
  mock?: boolean;
}

export function defaultConfigPath(dataRoot: string): string {
  return join(dataRoot, "config.json");
}

export async function loadConfig(options: LoadConfigOptions): Promise<DtsFlowConfig> {
  if (!isAbsolute(options.dataRoot)) {
    throw new DtsFlowConfigError("DTS 数据根必须是绝对路径");
  }

  const configFile = options.configPath ?? defaultConfigPath(options.dataRoot);
  const raw = await readFile(configFile, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (options.configPath === undefined && error.code === "ENOENT") return undefined;
    throw new DtsFlowConfigError(`配置文件读取失败: ${configFile}`);
  });

  let fileValues: Record<string, unknown> | null = null;
  if (raw !== undefined) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new DtsFlowConfigError(`配置文件不是合法 JSON: ${configFile}`);
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new DtsFlowConfigError(`配置文件必须是 JSON 对象: ${configFile}`);
    }
    fileValues = parsed as Record<string, unknown>;
  }

  return assembleConfig({
    fileValues: options.mock ? { ...fileValues, platform: "mock" } : fileValues,
    dataRoot: options.dataRoot,
  });
}
