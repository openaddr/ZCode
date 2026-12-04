import { tmpdir } from "node:os";
import { join } from "node:path";
import { CLI_MEMORY_DIAGNOSTIC_DIRECTORY, type CliMemoryDiagnostic } from "@zcode/shared";
import { afterEach, expect, it, vi } from "vitest";
import { startCliMemoryDiagnostics } from "../../src/memory-diagnostics/index.js";
import type { MemoryDiagnosticOptions } from "../../src/memory-diagnostics/types.js";

const mocks = vi.hoisted(() => ({
  createRecorder: vi.fn((_options: MemoryDiagnosticOptions) => ({
    start: vi.fn(),
    sample: vi.fn(),
    stop: vi.fn(),
  })),
  write: vi.fn(),
}));

vi.mock("../../src/memory-diagnostics/recorder.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/memory-diagnostics/recorder.js")>()),
  createMemoryDiagnosticRecorder: mocks.createRecorder,
}));

vi.mock("../../src/memory-diagnostics/storage.js", () => ({ writeMemoryDiagnostic: mocks.write }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it("内存诊断写入 Agent 注入的存储根", async () => {
  const storageRoot = join(tmpdir(), "mae-diagnostics-fixture", ".zcode");
  vi.stubEnv("ZCODE_STORAGE_DIR", storageRoot);
  const diagnostics = startCliMemoryDiagnostics(() => ({}));
  diagnostics.stop();
  const record = {} as CliMemoryDiagnostic;

  await mocks.createRecorder.mock.lastCall?.[0].write(record);

  expect(mocks.write).toHaveBeenCalledWith(
    join(storageRoot, "cli", CLI_MEMORY_DIAGNOSTIC_DIRECTORY),
    record,
  );
});
