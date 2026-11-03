/** Launch-approved sampling profiles stay hidden from normal GAL gameplay. */
export type Sampler = "temperature" | "top_p" | "top_k" | "min_p"
  | "frequency_penalty" | "presence_penalty" | "repetition_penalty";

export interface TuningProfile {
  id: string;
  revision: number;
  state: "DRAFT" | "APPROVED";
  providerId: string;
  modelId: string;
  maxOutputTokens: number;
  requestedSamplers: Partial<Record<Sampler, number>>;
}

export interface ModelCapabilities {
  providerId: string;
  modelId: string;
  supportedSamplers: readonly Sampler[];
}

export interface RuntimeSamplingConfig {
  profileId: string;
  profileRevision: number;
  maxOutputTokens: number;
  parameters: Partial<Record<Sampler, number>>;
  unsupported: readonly Sampler[];
}

const VALID_RANGES: Record<Sampler, readonly [number, number]> = {
  temperature: [0, 2], top_p: [0, 1], top_k: [1, 1000], min_p: [0, 1],
  frequency_penalty: [-2, 2], presence_penalty: [-2, 2],
  repetition_penalty: [0.5, 2],
};

export function resolveApprovedTuning(
  profile: TuningProfile,
  capability: ModelCapabilities,
): RuntimeSamplingConfig {
  if (profile.state !== "APPROVED" || profile.revision < 1
    || profile.providerId !== capability.providerId || profile.modelId !== capability.modelId) {
    throw new Error("An approved profile for the exact selected model is required");
  }
  if (!Number.isInteger(profile.maxOutputTokens)
    || profile.maxOutputTokens < 1 || profile.maxOutputTokens > 16000) {
    throw new Error("Invalid max-output budget");
  }
  const parameters: Partial<Record<Sampler, number>> = {};
  const unsupported: Sampler[] = [];
  const requested = Object.entries(profile.requestedSamplers) as [Sampler, number][];
  for (const [key, value] of requested) {
    const range = VALID_RANGES[key];
    if (!range || !Number.isFinite(value) || value < range[0] || value > range[1]) {
      throw new Error(`Invalid sampler: ${key}`);
    }
    if (capability.supportedSamplers.includes(key)) parameters[key] = value;
    else unsupported.push(key);
  }
  return {
    profileId: profile.id, profileRevision: profile.revision,
    maxOutputTokens: profile.maxOutputTokens, parameters, unsupported,
  };
}
