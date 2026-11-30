import { appHeader } from "../components/app-header.js";
import { civicMicrophone, civicFooter } from "../components/civic-presentation.js";
import { registrationRoles } from "../components/registration-draft.js";
import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const cards = [
  ["citizen", "Citizen", "citizen"],
  ["inspectionInspector", "Inspector", "inspector"],
  ["supervisor", "Supervisor", "supervisor"],
  ["worker", "Worker", "worker"],
  ["municipalOfficer", "Officer", "officer"]
];

const spokenRoles = [
  ["municipalOfficer", ["municipal corporation officer", "municipal corporation office", "municipal officer", "नगर निगम अधिकारी", "नगर निगम अफसर", "नगर निगम ऑफिसर"]],
  ["inspectionInspector", ["inspection officer", "inspection inspector", "inspection office", "inspector", "निरीक्षण अधिकारी", "निरीक्षण अफसर", "निरीक्षण ऑफिसर", "इंस्पेक्शन ऑफिसर"]],
  ["supervisor", ["supervisor", "पर्यवेक्षक", "सुपरवाइजर", "सुपरवाइज़र"]],
  ["worker", ["worker", "employee", "कर्मचारी", "कामगार"]],
  ["citizen", ["citizen", "नागरिक"]]
];

const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[character]));

export function resolveRoleEntry(text) {
  const phrase = String(text || "").toLocaleLowerCase().replace(/[.,!?;:।]/g, " ").replace(/\s+/g, " ").trim();
  return spokenRoles.find(([, matches]) => matches.some(match => phrase.includes(match)))?.[0] || "";
}

export function roleLoginHref(role) {
  return `#/login?uiRole=${encodeURIComponent(role)}`;
}

export function roleEntryPage(language, intent = "login", voiceState = "ready", voiceMessage = "") {
  const t = key => translate(key, language);
  const backHref = intent === "application" ? "#/home/citizen" : "#/welcome";
  const entryIntent = intent === "register" || intent === "application" ? intent : "login";
  return `<civic-role-selection class="civic-home civic-role-page" language="${language}" intent="${entryIntent}">
    <link rel="stylesheet" href="./css/homepage.css">
    <link rel="stylesheet" href="./css/role-selection.css">
    ${appHeader(language, { roleSelectionFirst: true })}
    <main id="main" tabindex="-1">
      <section class="civic-hero" data-voice-state="${voiceState}" aria-labelledby="role-entry-title">
        <div class="role-entry-topline"><a href="${backHref}">${icon("arrowLeft",16)}${t("backWelcome")}</a>
          <div class="civic-hero-tools"><span class="civic-status" data-workspace-voice-state="${voiceState}" role="status" aria-live="polite">${t(`voiceState_${voiceState}`)}</span>
          <label class="civic-motion-control"><input type="checkbox" class="civic-pause-motion">${t("roleEntryPause")}</label></div>
        </div>
        ${civicMicrophone(language, { interactive: false, label: t(`voiceState_${voiceState}`) })}
        <h1 id="role-entry-title">${t("roleEntryTitle")}</h1>
        <p class="role-entry-lead">${t("roleEntryInstruction")}</p>
        <p class="role-entry-voice-note">${t("roleEntryVoiceUnavailable")}</p>
        <p id="account-voice-transcript" class="citizen-transcript" aria-label="${t("voiceAssistantTranscript")}" aria-live="polite" aria-atomic="false">${escape(voiceMessage)}</p>
      </section>
      <section class="role-entry-options" aria-label="${t("roleEntryChoose")}">
        <div class="role-entry-grid">${cards.map(([id,key,asset]) => `<button type="button" class="role-entry-card role-entry-${asset}" data-entry-role="${id}" aria-describedby="role-access-${id}">
          <span class="role-entry-art"><img src="./assets/images/role-${asset}.svg" alt="" width="500" height="280"><span class="role-entry-indicator" aria-hidden="true">${icon("check",17)}</span></span>
          <span class="role-entry-copy"><strong><i aria-hidden="true"></i>${t("roleEntry"+key)}</strong><span>${t("roleEntry"+key+"Copy")}</span>
          <small id="role-access-${id}">${icon(id === "citizen" ? "user" : "shield",13)}${t(id === "citizen" ? "roleEntryPublic" : "roleEntryVerification")}</small></span>
        </button>`).join("")}</div>
      </section>
    </main>
    ${civicFooter(language)}
  </civic-role-selection>`;
}

// Manual presentation navigation only. Selection never grants a role or writes a session.
class CivicRoleSelection extends HTMLElement {
  connectedCallback() {
    this.abort?.abort();
    this.abort = new AbortController();
    this.addEventListener("click", event => {
      const card = event.target.closest("[data-entry-role]");
      if (!card || !this.contains(card)) return;
      const role = card.dataset.entryRole;
      if (!registrationRoles.some(item => item.id === role)) return;
      const intent = this.getAttribute("intent");
      const registering = intent === "register";
      if (intent === "application") {
        location.hash = role === "citizen"
          ? "#/home/citizen"
          : `#/role-application?uiRole=${encodeURIComponent(role)}`;
        return;
      }
      if (role === "citizen") {
        location.hash = registering ? "#/register?uiRole=citizen" : "#/login?uiRole=citizen";
        return;
      }
      location.hash = registering ? `#/register?uiRole=${encodeURIComponent(role)}` : `#/login?uiRole=${encodeURIComponent(role)}`;
    }, { signal: this.abort.signal });
  }
  disconnectedCallback() { this.abort?.abort(); }
}
if (!customElements.get("civic-role-selection")) customElements.define("civic-role-selection",CivicRoleSelection);
