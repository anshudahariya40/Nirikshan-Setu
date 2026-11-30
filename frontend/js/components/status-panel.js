import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const stateKeys = {
  ready: ["voiceReady", "voicePanelReady"],
  listening: ["voiceListening", "voicePanelListening"],
  processing: ["voiceProcessing", "voicePanelProcessing"],
  speaking: ["voiceSpeaking", "voicePanelSpeaking"],
  confirmation: ["voiceConfirmation", "voicePanelConfirmation"],
  awaiting: ["voiceAwaiting", "voicePanelAwaiting"],
  paused: ["voicePaused", "voicePanelPaused"],
  disabled: ["voiceDisabled", "voicePanelDisabled"],
  error: ["voiceError", "voicePanelError"]
};

export function statusIndicator(language, state = "ready") {
  const safeState = stateKeys[state] ? state : "ready";
  const [statusKey] = stateKeys[safeState];
  return `<span class="status-indicator" data-state="${safeState}" role="status">${translate(statusKey, language)}</span>`;
}

export function voiceStatusPanel(language, state = "ready") {
  const safeState = stateKeys[state] ? state : "ready";
  const [, descriptionKey] = stateKeys[safeState];
  return `<section class="voice-status-panel" data-state="${safeState}" aria-labelledby="voice-panel-title">
    <div class="voice-status-top"><span class="overline">${translate("voicePanelTitle", language)}</span>${statusIndicator(language, safeState)}</div>
    <div class="voice-illustration" data-voice-visual="${safeState}">
      <span class="voice-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
    </div>
    <h2 id="voice-panel-title">${translate("voicePanelTitle", language)}</h2>
    <p>${translate(descriptionKey, language)}</p>
    <button class="button button-secondary" type="button" disabled>${icon("mic", 18)}${translate("voiceDisabled", language)}</button>
  </section>`;
}
