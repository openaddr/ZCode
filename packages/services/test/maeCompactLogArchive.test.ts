import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { CLI_MEMORY_DIAGNOSTIC_DIRECTORY } from "@zcode/shared";
import { afterEach, expect, it, vi } from "vitest";
import { prepareCompactLogArchive } from "../src/feedback/compactLogArchive.js";
import { createFeedbackDiagnosticArchive } from "../src/feedback/feedbackLogArchive.js";
import { setDataBaseDir } from "../src/paths.js";

const product = vi.hoisted(() => ({ flavor: "mcode" as "mcode" | "production" }));

vi.mock("@zcode/shared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@zcode/shared")>()),
  get ZCODE_PRODUCT_FLAVOR() {
    return product.flavor;
  },
}));

vi.mock("../src/feedback/feedbackLogArchive.js", () => ({
  createFeedbackDiagnosticArchive: vi.fn(async () => ({ path: "fixture.zip", size: 1 })),
}));

afterEach(() => {
  setDataBaseDir(null);
  vi.clearAllMocks();
});

it.each(["mcode", "production"] as const)("%s 反馈归档使用对应的内存诊断目录", async (flavor) => {
  product.flavor = flavor;
  const maeDataBase = join(tmpdir(), "mae-data-fixture");
  setDataBaseDir(maeDataBase);

  await prepareCompactLogArchive();

  const diagnosticHome = flavor === "mcode" ? maeDataBase : homedir();
  expect(createFeedbackDiagnosticArchive).toHaveBeenCalledWith(
    expect.objectContaining({
      sources: expect.arrayContaining([
        expect.objectContaining({
          directory: join(diagnosticHome, ".zcode", "cli", CLI_MEMORY_DIAGNOSTIC_DIRECTORY),
          contentPolicy: "cli-memory",
        }),
      ]),
    }),
  );
});
