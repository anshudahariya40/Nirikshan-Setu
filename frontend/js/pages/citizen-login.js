import { appHeader } from "../components/app-header.js";
import { civicMicrophone, civicFooter } from "../components/civic-presentation.js";
import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// The caller supplies the existing form unchanged apart from visual labels.
export function citizenLoginPage(language, form, voiceState, voiceMessage, selectedRoleLabel = "") {
  const t = key => translate(key,language);
  return `<div class="civic-home citizen-login-page">
    <link rel="stylesheet" href="./css/homepage.css">
    <link rel="stylesheet" href="./css/citizen-login.css">
    ${appHeader(language,{roleSelectionFirst:true, selectedRoleLabel})}
    <main id="main" tabindex="-1">
      <section class="civic-hero" data-voice-state="${escape(voiceState)}" aria-labelledby="citizen-login-title">
        <div class="citizen-hero-topline"><a href="#/login?step=roles">${icon("arrowLeft",16)}${t("citizenBackRoles")}</a>
          <div class="civic-hero-tools"><span class="status-indicator civic-status" data-state="${escape(voiceState)}" role="status" aria-live="polite">${t("voiceState_"+voiceState)}</span>
          <label class="civic-motion-control"><input type="checkbox" class="civic-pause-motion">${t("roleEntryPause")}</label></div>
        </div>
        ${civicMicrophone(language,{interactive:false, label:t("citizenVoiceUnavailable")})}
        <h1 id="citizen-login-title">${t("citizenLoginWelcome")}</h1>
        <p class="citizen-hero-lead">${t("citizenLoginInstruction")}</p>
        <p class="citizen-voice-note">${t("citizenVoiceUnavailable")}</p>
        <p id="account-voice-transcript" class="citizen-transcript" aria-label="${t("voiceAssistantTranscript")}" aria-live="polite" aria-atomic="false">${escape(voiceMessage)}</p>
      </section>
      <div class="citizen-login-content">
        <section class="citizen-login-form-card" aria-labelledby="citizen-form-title">
          <h2 id="citizen-form-title">${t("citizenFormTitle")}</h2>
          <p class="citizen-form-lead">${t("citizenFormDescription")}</p>
          ${form}
        </section>
        <aside class="citizen-info-card" aria-labelledby="citizen-info-title">
          <img src="./assets/images/citizen-service-centre.svg" width="500" height="320" alt="${t("citizenIllustrationAlt")}">
          <div><h2 id="citizen-info-title">${icon("mic",18)}${t("citizenInfoTitle")}</h2>
          <p>${t("citizenInfoDescription")}</p><p>${t("citizenInfoVerification")}</p></div>
        </aside>
      </div>
    </main>
    ${civicFooter(language)}
  </div>`;
}
