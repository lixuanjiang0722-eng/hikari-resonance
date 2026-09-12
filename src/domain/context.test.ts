import { expect, it } from "vitest";
import { emptyContextBuilder } from "./context";

it("returns independent empty context with no implicit private data", () => {
  expect(emptyContextBuilder.build()).toEqual({ characterCanon: [], playerContext: [], memories: [], recentConversation: [] });
  expect(emptyContextBuilder.build().memories).not.toBe(emptyContextBuilder.build().memories);
});
