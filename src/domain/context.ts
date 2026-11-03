export interface InteractionContext {
  readonly characterCanon: readonly unknown[];
  readonly playerContext: readonly unknown[];
  readonly memories: readonly unknown[];
  readonly recentConversation: readonly unknown[];
}

// Reserved boundary only. No data reads, permission grants, memory or provider calls.
export interface ContextBuilder { build(): InteractionContext }
export const emptyContextBuilder: ContextBuilder = {
  build: () => ({ characterCanon: [], playerContext: [], memories: [], recentConversation: [] }),
};
