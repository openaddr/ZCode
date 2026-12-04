import { describe, expect, it } from "vitest";
import { MCODE_IDENTITY } from "@zcode/shared/mcode-identity";
import { MCODE_IDENTITY as sharedIdentity } from "../src/mae/index.js";

describe("mcode 深链接", () => {
  it("构建脚本与共享入口使用同一身份，协议为 mcode", () => {
    expect(MCODE_IDENTITY.scheme).toBe("mcode");
    expect(sharedIdentity).toBe(MCODE_IDENTITY);
  });
});
