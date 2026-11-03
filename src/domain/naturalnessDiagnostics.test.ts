import { describe, expect, it } from "vitest";
import { diagnoseChatNaturalness } from "./naturalnessDiagnostics";

describe("development-only AI-flavor regression signals", () => {
  it("flags artificial maxim-style phrasing from actual feedback", () => {
    expect(diagnoseChatNaturalness("留白是空着还响，断开只是没了").flags)
      .toContain("APHORISM_PATTERN");
    expect(diagnoseChatNaturalness("可咸是咸，鲜是鲜，两件事").flags)
      .toContain("APHORISM_PATTERN");
  });
  it("does not flag plain everyday conversation", () => {
    expect(diagnoseChatNaturalness("有点咸，下次少放点吧。").flags).toEqual([]);
    expect(diagnoseChatNaturalness("今天理论课真的烦死了。").flags).toEqual([]);
  });
  it("flags numbered customer-service-style explanations without filtering output", () => {
    const result = diagnoseChatNaturalness("1. 首先\n2. 其次\n3. 最后");
    expect(result.flags).toContain("NUMBERED_EXPLANATION");
  });
});
