import { MCODE_IDENTITY } from "@zcode/shared/mcode-identity";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";
import { CLI_MEMORY_DIAGNOSTIC_DIRECTORY, ZCODE_PRODUCT_FLAVOR } from "@zcode/shared";
import { getAppConfigDir, getFeedbackLogArchiveDir, getZCodeDataRootDir } from "../paths.js";
import { createFeedbackDiagnosticArchive } from "./feedbackLogArchive.js";

interface ArchiveProgressEvent {
  processedBytes: number;
  totalBytes: number;
}

export async function prepareCompactLogArchive(options?: {
  full?: boolean;
  createFullArchive?: (
    sourceDir: string,
    options?: { onProgress?: (event: ArchiveProgressEvent) => void },
  ) => Promise<{ path: string; size: number }>;
  onProgress?: (event: ArchiveProgressEvent) => void;
}): Promise<{ path: string; size: number }> {
  const sourceDir = getAppConfigDir();
  if (options?.full && options.createFullArchive) {
    return options.createFullArchive(sourceDir, { onProgress: options.onProgress });
  }
  // mae: 诊断归档与 Agent 写入使用同一数据根，避免收录官方实例的日志。
  const diagnosticsRoot =
    ZCODE_PRODUCT_FLAVOR === MCODE_IDENTITY.flavor ? getZCodeDataRootDir() : join(homedir(), ".zcode");
  return createFeedbackDiagnosticArchive({
    sources: [
      {
        directory: join(diagnosticsRoot, "cli", CLI_MEMORY_DIAGNOSTIC_DIRECTORY),
        archivePrefix: ".zcode/cli/memory-diagnostics",
        contentPolicy: "cli-memory",
        onlyCurrentDay: false,
      },
      { directory: join(sourceDir, "logs"), archivePrefix: "logs" },
    ],
    outputRootDir: getFeedbackLogArchiveDir(),
    ...(!options?.full ? { maxTotalBytes: 2 * 1024 * 1024 } : {}),
    onProgress: options?.onProgress,
  });
}

export async function cleanupLogArchive(path: string): Promise<void> {
  await rm(join(path, ".."), { recursive: true, force: true }).catch(() => {});
}
