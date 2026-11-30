import { appHeader } from "../components/app-header.js";
import { registrationSchemas, roleOptions, nextRegistrationQuestion } from "../services/registration-schema.js";
import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const roleInfo = {
  citizen: ["citizenRole", "citizenRoleDescription", "user"],
  inspector: ["inspectorRole", "inspectorRoleDescription", "clipboard"],
  contractor: ["contractorRole", "contractorRoleDescription", "building"],
  supervisor: ["roleSupervisor", "supervisorRoleDescription", "shield"]
};

function frame(language, title, lead, content) {
  return `<main id="main" class="onboarding-page"><div class="onboarding-shell">
    ${appHeader(language)}
    <section class="onboarding-content"><a class="text-link" href="#/welcome">${icon("arrowLeft", 16)}${translate("back", language)}</a>
      <div class="overline"><span class="overline-mark"></span>${translate("tagline", language)}</div>
      <h1>${title}</h1><p class="page-lead">${lead}</p>${content}
    </section>
  </div></main>`;
}

export function roleSelectionPage(language, role = "citizen", demo = false) {
  const t = key => translate(key, language);
  const cards = roleOptions.map(key => {
    const [label, description, glyph] = roleInfo[key];
    return `<button type="button" class="role-card ${role === key ? "selected" : ""}" data-role="${key}" aria-pressed="${role === key}">
      <span class="role-card-icon">${icon(glyph, 22)}</span><strong>${t(label)}</strong><span>${t(description)}</span>
      ${key === "supervisor" || (key === "inspector" && demo) ? `<small>${t("governmentDemoNote")}</small>` : ""}
    </button>`;
  }).join("");
  return frame(language, t("roleSelectionTitle"), t("roleSelectionDescription"),
    `<section class="role-selection-layout">
      <aside class="role-selection-visual" aria-label="${t("roleSelectionDescription")}">
        <span class="role-selection-kicker">${t("tagline")}</span>
        <div class="role-selection-city"><img src="./assets/images/civic-hero.svg" alt="" width="620" height="430"></div>
        <div class="role-selection-voice">${icon("mic", 28)}<span>${t("voiceReady")}</span></div>
      </aside>
      <div class="role-selection-options">
        <div class="role-grid">${cards}</div>
        ${demo ? `<p class="notice notice-info">${t("demoOnly")}</p>` : ""}
        <button class="button button-primary role-continue" type="button" data-action="continue-role">${t("continue")}${icon("arrow", 18)}</button>
      </div>
    </section>`);
}

export function permissionPage(language, role, voiceState = "ready", message = "") {
  const t = key => translate(key, language);
  const stateText = voiceState === "denied" ? "permissionDenied" : voiceState === "unsupported" ? "permissionUnsupported" : "permissionWaiting";
  const content = `<section class="permission-step">
      <div class="permission-brand"><img src="./assets/icons/brand.svg" alt="" width="44" height="44"><span>${language === "hi" ? "निरिक्षण सेतु" : "Nirikshan Setu"}</span></div>
      <div class="permission-mic" aria-hidden="true">${icon("mic", 34)}<span class="permission-wave"></span></div>
      <h2>${t("permissionHeroTitle")}</h2><p>${t("microphoneIntro")}</p>
      <div class="voice-state-message" role="status" aria-live="polite">${escape(message || (voiceState === "ready" ? "" : t(stateText)))}</div>
      <div class="button-row">
        <button class="button button-primary" type="button" data-action="request-microphone" ${voiceState === "requesting" ? "disabled" : ""}>${t(voiceState === "requesting" ? "permissionWaiting" : "allowMicrophone")}</button>
        <button class="button button-secondary" type="button" data-action="manual-registration">${t("continueManually")}</button>
      </div>
      <p class="permission-privacy">${t("microphonePrivacy")}</p>
      <p class="scope-note">${role === "supervisor" ? t("governmentDemoNote") : ""}</p>
    </section>`;
  return frame(language, t("microphoneTitle"), t("microphoneIntro"), content);
}

function registrationField(field, language, value, error) {
  const label = translate(field.label, language);
  const id = `registration-${field.key}`;
  let control;
  if (field.kind === "select") {
    control = `<select id="${id}" name="${field.key}" data-registration-field="${field.key}" ${field.required ? "required" : ""}>
      <option value="">${translate("selectOption", language)}</option>
      ${field.options.map(option => `<option value="${option}" ${value === option ? "selected" : ""}>${translate(option === "government" ? "fieldGovernment" : "fieldPrivate", language)}</option>`).join("")}
    </select>`;
  } else {
    control = `<input id="${id}" name="${field.key}" data-registration-field="${field.key}" type="${field.kind === "phone" ? "tel" : "text"}" inputmode="${field.kind === "phone" ? "tel" : "text"}" autocomplete="${field.kind === "phone" ? "tel" : "off"}" value="${escape(value)}" ${field.required ? "required" : ""}>`;
  }
  return `<label class="field" for="${id}">${label}${field.required ? '<span aria-hidden="true"> *</span>' : ""}${control}
    ${error ? `<small class="field-error" role="alert">${escape(translate(error, language))}</small>` : ""}</label>`;
}

export function registrationPage(language, onboarding, voiceState = "ready", voiceMessage = "", errors = {}) {
  const t = key => translate(key, language);
  const schema = registrationSchemas[onboarding.role] || registrationSchemas.citizen;
  const question = nextRegistrationQuestion(onboarding.role, onboarding.answers);
  const progress = Math.round((schema.filter(field => field.required && onboarding.answers[field.key]?.trim()).length / schema.filter(field => field.required).length) * 100);
  const questionText = question ? t(question.question) : t("registrationCompletePrompt");
  const fields = schema.map(field => registrationField(field, language, onboarding.answers[field.key], errors[field.key])).join("");
  const statusKey = ({
    "network-error": "voiceState_networkError",
    "no-speech": "voiceState_noSpeech",
    "manual-fallback": "voiceState_manualFallback"
  })[voiceState] || `voiceState_${voiceState}`;
  const content = `<div class="registration-layout">
    <aside class="registration-visual" aria-label="${t(roleInfo[onboarding.role]?.[1] || "citizenRoleDescription")}">
      <div class="registration-visual-copy"><span class="overline">${t(roleInfo[onboarding.role]?.[0] || "citizenRole")}</span><h2>${t("registrationTitle")}</h2><p>${t(roleInfo[onboarding.role]?.[1] || "citizenRoleDescription")}</p></div>
      <img src="./assets/images/civic-hero.svg" alt="" width="620" height="430">
    </aside>
    <section class="form-panel">
      <div class="progress-label"><span>${t("registrationProgress")}</span><strong data-registration-progress>${progress}%</strong></div>
      <div class="progress-track"><span data-registration-progress-bar style="width:${progress}%"></span></div>
      <p class="registration-lead">${t("registrationLead")}</p>
      <form id="registration-form" novalidate>
        <div class="registration-fields">${fields}</div>
        <div class="form-error" id="registration-errors" role="alert">${Object.keys(errors).length ? t("requiredMissing") : ""}</div>
        <div class="button-row">
          <button class="button button-primary" type="submit">${t("saveAndReview")}</button>
        </div>
      </form>
    </section>
    <aside class="assistant-card" aria-label="${t("voiceAssistant")}">
      <div class="voice-state-line"><span class="status-indicator" data-state="${escape(voiceState)}" role="status" aria-live="polite">${t(statusKey)}</span><button class="icon-button" type="button" data-action="repeat-question" aria-label="${t("repeatPrompt")}">${icon("repeat", 18)}</button></div>
      <div class="assistant-avatar">${icon("mic", 30)}</div>
      <h2>${t("assistantQuestion")}</h2><p class="assistant-question" id="assistant-question">${questionText}</p>
      <p class="transcription" id="voice-transcript" aria-live="polite">${escape(voiceMessage)}</p>
      <p class="scope-note">${t("voiceRegistrationPrivacy")}</p>
      <div class="voice-controls">
        <button class="button button-primary" type="button" data-action="listen-registration" ${voiceState === "listening" || voiceState === "speaking" ? "disabled" : ""}>${t("listen")}</button>
        <button class="button button-secondary" type="button" data-action="pause-voice">${t("pauseVoice")}</button>
        <button class="button button-secondary" type="button" data-action="resume-voice">${t("resumeVoice")}</button>
        <button class="button button-quiet" type="button" data-action="stop-voice">${t("stopVoice")}</button>
      </div>
    </aside>
  </div>`;
  return frame(language, t("registrationTitle"), t("registrationLead"), content);
}

export function registrationConfirmationPage(language, role, answers) {
  const t = key => translate(key, language);
  const entries = (registrationSchemas[role] || []).filter(field => answers[field.key]?.trim())
    .map(field => `<div class="summary-row"><dt>${t(field.label)}</dt><dd>${escape(field.key === "organizationType" ? t(answers[field.key] === "government" ? "fieldGovernment" : "fieldPrivate") : answers[field.key])}</dd></div>`).join("");
  return frame(language, t("registrationSummaryTitle"), t("registrationSummaryLead"),
    `<section class="summary-panel"><dl>${entries}</dl></section>
    <div class="voice-state-message" id="voice-transcript" role="status" aria-live="polite">${t("confirmSpoken")}</div>
    <div class="button-row">
      <button class="button button-secondary" type="button" data-action="edit-registration">${t("editDetails")}</button>
      <button class="button button-secondary" type="button" data-action="read-registration">${t("readBack")}</button>
      <button class="button button-secondary" type="button" data-action="listen-confirmation">${t("listen")}</button>
      <button class="button button-primary" type="button" data-action="confirm-registration">${t("confirmAndCreate")}</button>
    </div>`);
}
