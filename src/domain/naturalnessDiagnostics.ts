/**
 * Development-only heuristic for language-regression review. It is NOT a runtime
 * ban on literary NPCs and must not automatically rewrite model output.
 */
export type NaturalnessFlag =
  "APHORISM_PATTERN" | "NUMBERED_EXPLANATION" | "FORCED_REFLECTION";

export interface NaturalnessDiagnostic {
  flags: NaturalnessFlag[];
  evidence: string[];
}

export function diagnoseChatNaturalness(text: string): NaturalnessDiagnostic {
  const flags: NaturalnessFlag[] = [];
  const evidence: string[] = [];
  const lines = text.split(/\r?\n/u).map(line => line.trim()).filter(Boolean);
  const aphorism = /[^，。！？\n]{1,16}是[^，。！？\n]{1,16}[，,][^，。！？\n]{1,16}(?:是|只是)[^，。！？\n]{1,16}/u;
  if (aphorism.test(text)) {
    flags.push("APHORISM_PATTERN");
    evidence.push("同一短句内出现对称的「是……，……是……」式判断");
  }
  if (lines.filter(line => /^\d+[.、．)）]\s*/u.test(line)).length >= 3) {
    flags.push("NUMBERED_EXPLANATION");
    evidence.push("普通聊天出现连续编号式说理");
  }
  const reflective = /(?:说到底|归根结底|或许这就是|其实人生|人总是)/gu;
  if ([...text.matchAll(reflective)].length >= 2) {
    flags.push("FORCED_REFLECTION");
    evidence.push("一条回复反复出现抽象总结用语");
  }
  return { flags, evidence };
}
