import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { defaultConfigPath, DtsFlowConfigError, loadConfig } from "../src/adapters/configLoader.js";

async function tempHome(): Promise<string> {
  return mkdtemp(path.join(tmpdir(), "mae-dts-flow-config-"));
}

describe("loadConfig", () => {
  it("mock 模式使用显式 DTS 根，工作区与工具各有子目录", async () => {
    const dataRoot = await tempHome();
    const mockConfig = await loadConfig({ dataRoot, configPath: await writeConfig(dataRoot, { platform: "mock" }) });
    expect(mockConfig.platform).toBe("mock");
    expect(mockConfig.employeeId).toBe("dev");
    expect(mockConfig.dataDir).toBe(dataRoot);
    expect(mockConfig.issuesRoot).toBe(path.join(dataRoot, "workspaces"));
    expect(mockConfig.binDir).toBe(path.join(dataRoot, "bin"));
    expect(mockConfig.httpPort).toBe(8788);
  });

  it("缺 platform fail-loud 并指路;选了平台缺工号指 employeeId", async () => {
    const dataRoot = await tempHome();
    await expect(loadConfig({ dataRoot })).rejects.toThrow(DtsFlowConfigError);
    await expect(loadConfig({ dataRoot })).rejects.toThrow(/platform/);
    const withPlatform = await loadConfig({
      dataRoot,
      configPath: await writeConfig(dataRoot, { platform: "codehub" }),
    }).catch((error: DtsFlowConfigError) => error);
    expect((withPlatform as Error).message).toMatch(/employeeId/);
  });

  it("platform 非法值 fail-loud;退役 mock:true 映射 platform:\"mock\"", async () => {
    const dataRoot = await tempHome();
    await expect(
      loadConfig({ dataRoot, configPath: await writeConfig(dataRoot, { employeeId: "ning", platform: "gitlab" }) }),
    ).rejects.toThrow(/platform 只允许/);
    const legacy = await loadConfig({ dataRoot, configPath: await writeConfig(dataRoot, { mock: true }) });
    expect(legacy.platform).toBe("mock");
    expect(legacy.employeeId).toBe("dev");
  });

  it("配置文件字段生效;未知字段拒绝;直连时代退役键容忍忽略", async () => {
    const dataRoot = await tempHome();
    const configPath = await writeConfig(dataRoot, {
      employeeId: "ning",
      platform: "codehub",
      httpPort: 9999,
      cloudBaseUrl: "http://mae-flow.internal:8787/",
      unknownKey: true,
    });
    await expect(loadConfig({ dataRoot, configPath })).rejects.toThrow(/unknownKey/);
    const config = await loadConfig({
      dataRoot,
      configPath: await writeConfig(dataRoot, {
        employeeId: "ning",
        platform: "codehub",
        httpPort: 9999,
        cloudBaseUrl: "http://mae-flow.internal:8787/",
        dtsGatewayUrl: "http://old-gateway/rpc",
        dtsTokenPath: "C:/old/token",
      }),
    });
    expect(config.employeeId).toBe("ning");
    expect(config.httpPort).toBe(9999);
    expect(config.cloudBaseUrl).toBe("http://mae-flow.internal:8787");
    expect("dtsGatewayUrl" in config).toBe(false);
  });

  it("非法值 fail-loud:坏端口/坏 URL/给定的配置文件不存在", async () => {
    const dataRoot = await tempHome();
    await expect(
      loadConfig({ dataRoot, configPath: await writeConfig(dataRoot, { employeeId: "ning", platform: "codehub", httpPort: 0 }) }),
    ).rejects.toThrow(/httpPort/);
    await expect(
      loadConfig({ dataRoot, configPath: await writeConfig(dataRoot, { employeeId: "ning", platform: "codehub", cloudBaseUrl: "ftp://x" }) }),
    ).rejects.toThrow(/cloudBaseUrl/);
    await expect(loadConfig({ dataRoot, configPath: path.join(dataRoot, "nope.json") })).rejects.toThrow(/配置文件读取失败/);
  });
});

async function writeConfig(home: string, values: Record<string, unknown>): Promise<string> {
  const file = path.join(home, `config-${Math.random().toString(36).slice(2, 8)}.json`);
  await writeFile(file, JSON.stringify(values), "utf8");
  return file;
}

describe("DTS 默认配置", () => {
  it("HTTP 与 stdio 可以用同一个 DTS 根读取桌面保存的配置", async () => {
    const dataRoot = await tempHome();
    const configFile = path.join(dataRoot, "config.json");
    expect(defaultConfigPath(dataRoot)).toBe(configFile);
    await writeFile(configFile, JSON.stringify({ platform: "mock", httpPort: 9275 }), "utf8");
    await expect(loadConfig({ dataRoot })).resolves.toMatchObject({
      platform: "mock",
      httpPort: 9275,
      dataDir: dataRoot,
    });
  });
});
