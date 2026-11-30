export const voiceStates = Object.freeze([
  "ready", "listening", "processing", "speaking", "confirmation", "awaiting", "paused", "disabled", "error"
]);

export function normalizeVoiceState(state) {
  return voiceStates.includes(state) ? state : "ready";
}
