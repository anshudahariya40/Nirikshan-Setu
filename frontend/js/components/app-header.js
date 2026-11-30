import { translate } from "../services/app-state.js";
import { isAuthenticated } from "../services/auth-service.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

function platformNavigation(language, activeRoute = "") {
  const t = key => translate(key, language);
  const homeActive = activeRoute === "welcome" || activeRoute.startsWith("home/");
  return `<nav class="landing-nav platform-navigation" aria-label="${t("mainNavigation")}">
    <a class="landing-demo-link" href="/#/welcome" ${homeActive ? 'aria-current="page"' : ""}>${t("home")}</a>
    <a class="landing-demo-link" href="/how-it-works?lang=${language}">${t("howItWorks")}</a>
    <a class="landing-demo-link" href="/services?lang=${language}">${t("premiumServices")}</a>
    <a class="landing-demo-link" href="/who-can-use-it?lang=${language}">${language === "hi" ? t("premiumWho") : "About"}</a>
    <a class="landing-demo-link" href="/how-it-works?lang=${language}#workflow-steps">${language === "hi" ? "सहायता" : "Help"}</a>
  </nav>`;
}

function languagePicker(language) {
  const t = key => translate(key, language);
  return `<label class="visually-hidden" for="language-picker">${t("languageLabel")}</label>
    <select class="language-picker" id="language-picker" data-language-picker aria-label="${t("languageLabel")}">
      <option value="en" ${language === "en" ? "selected" : ""}>English</option>
      <option value="hi" ${language === "hi" ? "selected" : ""}>हिन्दी</option>
    </select>`;
}

export function authenticatedHeader(language, {
  role,
  profile = {},
  showSidebarToggle = false,
  voiceState = "ready",
  settings = {},
  activeRoute = ""
} = {}) {
  const t = key => translate(key, language);
  const brandName = language === "hi" ? "निरिक्षण सेतु" : "Nirikshan Setu";
  const roleLabel = role === "municipal_officer"
    ? (language === "hi" ? "नगर निगम अधिकारी" : "Municipal Corporation Officer")
    : t(role === "inspector" ? "inspectorRole" : role === "supervisor" ? "roleSupervisor" : role === "worker" || role === "contractor" ? "workerRole" : "citizenRole");
  const name = escape(profile?.name || profile?.ownerName || roleLabel);
  const micEnabled = settings.voiceMode !== false;
  const stateKey = !micEnabled ? "voiceDisabled" : ({
    listening: "voiceState_listening", processing: "voiceState_processing", speaking: "voiceState_speaking",
    paused: "voiceState_paused", denied: "permissionDenied", unsupported: "permissionUnsupported", error: "voiceState_error"
  })[voiceState] || "voiceState_ready";
  const stateLabel = t(stateKey);
  return `<header class="app-header authenticated-global-header ${showSidebarToggle ? "has-sidebar-toggle" : ""}">
    ${showSidebarToggle ? `<button class="sidebar-toggle" type="button" data-action="toggle-sidebar" aria-controls="mobile-sidebar" aria-expanded="true" aria-label="${language === "hi" ? "नेविगेशन मेनू खोलें" : "Open role navigation"}"><span></span><span></span><span></span></button>` : ""}
    <a class="brand-link authenticated-brand" href="/#/welcome" aria-label="${brandName} — ${language === "hi" ? "मुख्य होम पेज खोलें" : "Open main home page"}">
      <img src="./assets/icons/brand.svg" alt="" width="43" height="43">
      <span class="authenticated-brand-copy"><strong>${brandName}</strong><small class="authenticated-role-badge">${roleLabel}</small></span>
    </a>
    ${platformNavigation(language, activeRoute)}
    <div class="topbar-actions header-tools">
      <span class="voice-status-pill" data-workspace-voice-state="${escape(voiceState)}">${stateLabel}</span>
      <button class="topbar-mic ${micEnabled ? "is-enabled" : ""}" type="button" data-action="listen-public-voice" data-voice-state="${micEnabled ? escape(voiceState) : "disabled"}" aria-label="${t(voiceState === "listening" ? "stopVoice" : "startVoice")}" aria-pressed="${voiceState === "listening"}" ${micEnabled ? "" : "disabled"}>${icon("mic", 20)}</button>
      <span class="topbar-wave" data-voice-state="${micEnabled ? escape(voiceState) : "disabled"}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
      <button class="mic-toggle ${micEnabled ? "is-enabled" : ""}" type="button" data-action="toggle-workspace-voice" aria-pressed="${micEnabled}">${language === "hi" ? (micEnabled ? "माइक बंद करें" : "माइक चालू करें") : (micEnabled ? "Disable Mic" : "Enable Mic")}</button>
      <button class="topbar-icon" type="button" disabled title="${language === "hi" ? "सूचनाएँ अभी उपलब्ध नहीं हैं" : "Notifications are not connected yet"}" aria-label="${language === "hi" ? "सूचनाएँ" : "Notifications"}">♧</button>
      <a class="authenticated-header-link settings-header-link" href="#/settings">${t("settings")}</a>
      ${languagePicker(language)}
      <details class="topbar-user-menu">
        <summary class="topbar-user"><span class="profile-avatar">${name.trim().slice(0, 1).toUpperCase()}</span><span><strong>${name}</strong><small>${roleLabel}</small></span><span aria-hidden="true">⌄</span></summary>
        <div class="profile-menu">${role === "citizen" ? `<a href="#/role-application">${t("applyForStaffRole")}</a>` : ""}<button type="button" data-action="auth-logout">${t("signOut")}</button></div>
      </details>
    </div>
  </header>`;
}

export function appHeader(language, { role, profile, roleSelectionFirst = false, activeRoute = "", selectedRoleLabel = "" } = {}) {
  const t = key => translate(key, language);
  const brandName = language === "hi" ? "निरिक्षण सेतु" : "Nirikshan Setu";
  if (isAuthenticated()) return authenticatedHeader(language, { role, profile, activeRoute });
  return `<header class="app-header public-site-header ${selectedRoleLabel ? "has-selected-login-role" : ""}">
    <a class="brand-link" href="/#/welcome" aria-label="${brandName} — ${t("tagline")}">
      <img src="./assets/icons/brand.svg" alt="" width="43" height="43">
      <span><strong>${brandName}</strong><small>${t("tagline")}</small></span>
    </a>
    ${selectedRoleLabel ? `<span class="selected-login-role authenticated-role-badge">${escape(selectedRoleLabel)}</span>` : ""}
    ${platformNavigation(language, activeRoute)}
    <div class="header-tools">
      <a class="landing-demo-link" href="/#/login${roleSelectionFirst ? "?step=roles" : ""}">${t("signIn")}</a>
      <a class="landing-demo-link" href="/#/register${roleSelectionFirst ? "?step=roles" : ""}">${language === "hi" ? "पंजीकरण" : "Register"}</a>
      ${languagePicker(language)}
    </div>
  </header>`;
}
