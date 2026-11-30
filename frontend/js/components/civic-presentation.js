import { icon } from "../utils/dom.js";
import { translate } from "../services/app-state.js";

// Shared markup; all dimensions, colours and motion come from homepage.css.
export function civicMicrophone(language, { interactive = true, label = translate("roleEntryVoiceUnavailable",language) } = {}) {
  const bars = [16,25,37,24,40,30,48,28,60,38,54].map(height => `<i style="--bar:${height}px"></i>`).join("");
  const content = `<span class="civic-mic-glow" aria-hidden="true"></span>${icon("mic",64)}`;
  return `<div class="civic-voice-stage">
    <span class="civic-wave" aria-hidden="true">${bars}</span>
    ${interactive
      ? `<button class="civic-mic" type="button" data-action="listen-public-voice" aria-label="${translate("startVoice",language)}" aria-pressed="false">${content}</button>`
      : `<div class="civic-mic" role="img" tabindex="0" aria-label="${String(label).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")}">${content}</div>`}
    <span class="civic-wave" aria-hidden="true">${bars}</span>
  </div>`;
}

export function civicFooter(language) {
  return `<footer class="civic-footer"><span>${language === "hi" ? "Nirikshan AI नागरिक आवाज़ मंच" : "Nirikshan AI Civic Voice Platform"}</span><span>${language === "hi" ? "हिन्दी" : "English"}</span></footer>`;
}
