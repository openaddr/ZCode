import { describe, expect, it, vi } from "vitest";
import { LOCALE_MESSAGES } from "../src/i18n/localeMessages.js";

vi.mock("@zcode/shared", async (importOriginal) => {
  const shared = await importOriginal<typeof import("@zcode/shared")>();
  return { ...shared, ZCODE_PRODUCT_NAME: "mcode" };
});

describe("mcode 用户界面名称", () => {
  it("各界面语言的欢迎语、启动状态和关于菜单显示 mcode", () => {
    for (const messages of Object.values(LOCALE_MESSAGES)) {
      expect(messages["welcome.title"]).toContain("mcode");
      expect(messages["startup.global.silent"]).toContain("mcode");
      expect(messages["titleBar.menu.help.about"]).toContain("mcode");
    }
  });
});
