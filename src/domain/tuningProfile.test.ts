import { describe, expect, it } from "vitest";
import { resolveApprovedTuning, type TuningProfile } from "./tuningProfile";

const profile: TuningProfile = {
  id: "gal-v1", revision: 1, state: "APPROVED",
  providerId: "test-provider", modelId: "test-model",
  maxOutputTokens: 450,
  requestedSamplers: { temperature: 0.7, top_p: 0.9, repetition_penalty: 1.1 },
};

describe("frozen model-specific tuning", () => {
  it("passes only supported samplers, reports ignored settings", () => {
    const resolved = resolveApprovedTuning(profile, {
      providerId: "test-provider", modelId: "test-model",
      supportedSamplers: ["temperature", "top_p"],
    });
    expect(resolved.parameters).toEqual({ temperature: 0.7, top_p: 0.9 });
    expect(resolved.unsupported).toEqual(["repetition_penalty"]);
  });
  it("rejects draft profiles and model/provider mismatches", () => {
    expect(() => resolveApprovedTuning({ ...profile, state: "DRAFT" }, {
      providerId: profile.providerId, modelId: profile.modelId, supportedSamplers: [],
    })).toThrow();
    expect(() => resolveApprovedTuning(profile, {
      providerId: "other-provider", modelId: profile.modelId, supportedSamplers: [],
    })).toThrow();
  });
  it("rejects invalid sampler values even when the model ignores them", () => {
    expect(() => resolveApprovedTuning({
      ...profile, requestedSamplers: { temperature: 100 },
    }, {
      providerId: profile.providerId, modelId: profile.modelId, supportedSamplers: [],
    })).toThrow(/Invalid sampler/);
  });
});
