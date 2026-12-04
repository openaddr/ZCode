import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// 编译期常量 ZCODE_PRODUCT_FLAVOR 决定运行身份;沿用 mae-data-root.test.ts 的
// 可切换持有者模式,默认 mae(fork 默认身份),官方身份用例内显式切换。
const productFlavorMock = { value: "mcode" as string };

vi.mock("electron", () => ({ app: { isPackaged: false } }));

vi.mock("@zcode/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@zcode/shared")>();
  return {
    ...actual,
    get ZCODE_PRODUCT_FLAVOR() {
      return productFlavorMock.value;
    },
  };
});

vi.mock("@zcode/services/node", () => ({
  setDataBaseDir: vi.fn(),
  getAppConfigDir: vi.fn(() => "/mock/config"),
  getDataBaseDir: vi.fn(() => "/mock/data-base"),
  getZCodeDataRootDir: vi.fn(() => "/mock/data-base/.zcode"),
}));

const MANAGED_ENV_KEYS = ["HOME", "USERPROFILE", "MCODE_PRODUCT_ROOT", "ZCODE_DATA_BASE_DIR", "ZCODE_DESKTOP_HOME_DIR"];
const originalEnv: Record<string, string | undefined> = {};
const tempDirs: string[] = [];

function snapshotManagedEnv() {
  for (const key of MANAGED_ENV_KEYS) {
    originalEnv[key] = process.env[key];
  }
}

function restoreManagedEnv() {
  for (const key of MANAGED_ENV_KEYS) {
    if (originalEnv[key] == null) {
      delete process.env[key];
    } else {
      process.env[key] = originalEnv[key];
    }
  }
}

async function makeTempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

/**
 * mae 早期 Chromium 硬件加速 setting 读取收口(#31,specs/mae D3)。
 *
 * 防丢网:早期启动读 setting.json 的 HW accel 布尔,默认路径须复用启动 bootstrap 的
 * mae 感知解析(desktopDataBaseDirBootstrap)——mae 身份读 ~/mcode/.zcode/v2/setting.json,
 * 官方身份等价 homedir();挂接被 rebase 冲掉即红。
 */
describe("早期 Chromium 硬件加速 setting 读取的 mae 数据根挂接", () => {
  beforeEach(() => {
    vi.resetModules();
    productFlavorMock.value = "mcode";
    snapshotManagedEnv();
    delete process.env.ZCODE_DATA_BASE_DIR;
    delete process.env.ZCODE_DESKTOP_HOME_DIR;
    delete process.env.MCODE_PRODUCT_ROOT;
  });

  afterEach(() => {
    productFlavorMock.value = "mcode";
    restoreManagedEnv();
    for (const dir of tempDirs.splice(0)) {
      void rm(dir, { recursive: true, force: true });
    }
  });

  it("mae 身份:默认 setting.json 解析到 mae 数据根,不读官方 ~/.zcode 副本", async () => {
    const fakeHome = await makeTempDir("mae-chromium-home-");
    process.env.HOME = fakeHome;
    process.env.USERPROFILE = fakeHome;
    process.env.MCODE_PRODUCT_ROOT = join(fakeHome, "mcode");
    const {
      resolveChromiumHardwareAccelerationSettingsFile,
    } = await import("../src/main/desktopChromiumHardwareAccelerationBootstrap.js");

    expect(resolveChromiumHardwareAccelerationSettingsFile()).toBe(
      join(fakeHome, "mcode", ".zcode", "v2", "setting.json"),
    );
  });

  it("官方身份(显式授权构建):默认路径保持 ~/.zcode/v2/setting.json 上游语义", async () => {
    productFlavorMock.value = "production";
    const fakeHome = await makeTempDir("mae-chromium-home-");
    process.env.HOME = fakeHome;
    process.env.USERPROFILE = fakeHome;
    const {
      resolveChromiumHardwareAccelerationSettingsFile,
    } = await import("../src/main/desktopChromiumHardwareAccelerationBootstrap.js");

    expect(resolveChromiumHardwareAccelerationSettingsFile()).toBe(
      join(fakeHome, ".zcode", "v2", "setting.json"),
    );
  });

  it("显式 homePath(测试注入)仍按该 home 解析", async () => {
    const {
      resolveChromiumHardwareAccelerationSettingsFile,
    } = await import("../src/main/desktopChromiumHardwareAccelerationBootstrap.js");

    expect(resolveChromiumHardwareAccelerationSettingsFile("/explicit/home")).toBe(
      join("/explicit/home", ".zcode", "v2", "setting.json"),
    );
  });

  it("mae 身份:磁盘读取(applyEarly 无 rawSettings)落在 mae 根的 setting.json", async () => {
    const fakeHome = await makeTempDir("mae-chromium-home-");
    process.env.HOME = fakeHome;
    process.env.USERPROFILE = fakeHome;
    process.env.MCODE_PRODUCT_ROOT = join(fakeHome, "mcode");
    const maeSettingsDir = join(fakeHome, "mcode", ".zcode", "v2");
    await mkdir(maeSettingsDir, { recursive: true });
    await writeFile(
      join(maeSettingsDir, "setting.json"),
      JSON.stringify({ desktopChromiumHardwareAccelerationEnabled: false }),
      "utf-8",
    );
    const {
      applyEarlyChromiumHardwareAccelerationBootstrap,
    } = await import("../src/main/desktopChromiumHardwareAccelerationBootstrap.js");

    const disableHardwareAcceleration = vi.fn();
    const enabled = applyEarlyChromiumHardwareAccelerationBootstrap({
      disableHardwareAcceleration,
    });

    expect(enabled).toBe(false);
    expect(disableHardwareAcceleration).toHaveBeenCalledTimes(1);
  });
});

it("v4 启动语言读取 mae 设置，并保留显式桌面 home 覆盖", async () => {
  const homeDir = await mkdtemp(join(tmpdir(), "mae-locale-home-"));
  vi.stubEnv("HOME", homeDir);
  vi.stubEnv("USERPROFILE", homeDir);
  vi.stubEnv("ZCODE_DATA_BASE_DIR", undefined);
  vi.stubEnv("ZCODE_DESKTOP_HOME_DIR", undefined);
  vi.stubEnv("MCODE_PRODUCT_ROOT", join(homeDir, "mcode"));
  try {
    const { readBootstrapApplicationLocale, resolveApplicationLocaleBootstrapSettingsFile } =
      await import("../src/main/desktopApplicationLocaleBootstrap.js");
    const settingsDir = join(homeDir, "mcode", ".zcode", "v2");
    const settingsFile = join(settingsDir, "setting.json");
    await mkdir(settingsDir, { recursive: true });
    await writeFile(settingsFile, JSON.stringify({ uiLocale: "ja-JP" }), "utf8");
    expect(resolveApplicationLocaleBootstrapSettingsFile()).toBe(settingsFile);
    expect(readBootstrapApplicationLocale()).toBe("ja-JP");

    vi.stubEnv("MCODE_PRODUCT_ROOT", undefined);
    vi.stubEnv("ZCODE_DESKTOP_HOME_DIR", homeDir);
    expect(resolveApplicationLocaleBootstrapSettingsFile()).toBe(
      join(homeDir, ".zcode", "v2", "setting.json"),
    );
  } finally {
    vi.unstubAllEnvs();
    await rm(homeDir, { force: true, recursive: true });
  }
});
