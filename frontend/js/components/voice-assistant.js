import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const states = {
  ready: "voiceState_ready", requesting: "permissionWaiting", listening: "voiceState_listening",
  processing: "voiceState_processing", speaking: "voiceState_speaking", paused: "voiceState_paused",
  denied: "permissionDenied", unsupported: "permissionUnsupported", error: "voiceState_error",
  "network-error": "voiceState_networkError", "no-speech": "voiceState_noSpeech"
};
/**
 * Presentation contract: { language, role, status, transcript, responseText, enabled }.
 * Actions are emitted through data-action for app.js delegation: listen-public-voice,
 * retry-voice, stop-voice, pause-voice, resume-voice, and repeat-assistant.
 */
export function sharedVoiceAssistant({ language = "en", role = "citizen", status: voiceState = "ready", transcript = "", responseText = "", enabled = true } = {}) {
  const hindi = { voiceAssistantTitle:"आवाज़ सहायक", voiceAssistantReady:"आवाज़ से निर्देश बोलें या कोई काम चुनें।", voiceAssistantTranscript:"नवीनतम आवाज़ या सहायक का उत्तर", voiceAssistantListen:"सुनें", voiceAssistantStop:"रोकें", voiceAssistantPause:"विराम दें", voiceAssistantResume:"फिर शुरू करें", voiceAssistantRepeat:"दोहराएँ" };
  const t = key => language === "hi" ? (hindi[key] || translate(key, language)) : translate(key, language);
  const status = !enabled ? t("voiceDisabled") : t(states[voiceState] || "voiceState_ready");
  const failed = ["denied", "unsupported", "error", "network-error", "no-speech"].includes(voiceState);
  const canStart = enabled && !["requesting", "listening", "processing", "speaking"].includes(voiceState);
  const canPause = enabled && ["listening", "speaking"].includes(voiceState);
  const canResume = enabled && voiceState === "paused";
  const canStop = enabled && ["requesting", "listening", "processing", "speaking", "paused"].includes(voiceState);
  const canRepeat = enabled && Boolean(transcript || responseText);
  const controls = [
    [failed ? "retry-voice" : "listen-public-voice", failed ? (language === "hi" ? "फिर कोशिश करें" : "Try again") : "voiceAssistantListen", "mic", canStart],
    ["pause-voice", "voiceAssistantPause", "pause", canPause],
    ["resume-voice", "voiceAssistantResume", "play", canResume],
    ["repeat-assistant", "voiceAssistantRepeat", "repeat", canRepeat],
    ["stop-voice", "voiceAssistantStop", "close", canStop]
  ].map(([action,label,glyph,available]) => `<button class="voice-assistant-control" type="button" data-action="${action}" ${available ? "" : "disabled"} aria-label="${t(label)}" title="${t(label)}">${icon(glyph,17)}<span>${t(label)}</span></button>`).join("");
  const typedRoute = role === "citizen" || role === "inspector" ? "report/new"
    : role === "worker" || role === "contractor" ? "work-orders"
      : role === "supervisor" ? "supervisor/review" : "workspace/municipal_officer/citizen-complaints";
  const typedLabel = language === "hi" ? "टाइप करें" : "Type instead";
  return `<section class="shared-voice-assistant" data-state="${escape(voiceState)}" aria-label="${t("voiceAssistantTitle")}">
    <div class="shared-voice-status"><span class="shared-voice-mic" aria-hidden="true">${icon("mic",18)}</span><div><strong>${t("voiceAssistantTitle")}</strong><small data-workspace-voice-state="${escape(voiceState)}" role="status" aria-live="polite">${status}</small></div><span class="shared-voice-language">${language === "hi" ? "हिन्दी" : "English"}</span></div>
    <p class="shared-voice-message" id="global-voice-transcript" aria-label="${t("voiceAssistantTranscript")}" aria-live="polite">${transcript ? escape(transcript) : t("voiceAssistantReady")}</p>
    ${responseText ? `<p class="shared-voice-response" aria-live="polite">${escape(responseText)}</p>` : ""}
    <div class="shared-voice-controls">${controls}<a class="voice-assistant-type" href="#/${typedRoute}">${typedLabel}</a></div>
  </section>`;
}
const escape = value => String(value ?? "").replace(/[&<>\"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;", "\"":"&quot;", "'":"&#39;"}[c]));
