import { workspaceShell } from "../components/workspace-shell.js";
import { registrationSchemas } from "../services/registration-schema.js";
import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const checked = value => value ? "checked" : "";
const settingToggle = (key, title, description, value) => `<label class="settings-choice"><span class="settings-choice-copy"><strong>${title}</strong><small>${description}</small></span><input type="checkbox" data-setting="${key}" ${checked(value)} aria-label="${title}"></label>`;
const section = (id, glyph, title, body, className = "") => `<section class="settings-card ${className}" aria-labelledby="${id}"><h2 id="${id}">${icon(glyph, 20)}<span>${title}</span></h2><div class="settings-card-content">${body}</div></section>`;

export function settingsPage(language, role, profile, settings = {}, demoMode = false) {
  const t = key => translate(key, language);
  const profileFields = registrationSchemas[role] || [];
  const profileView = profile
    ? `<dl class="profile-grid">${profileFields.filter(field => profile[field.key]).map(field => `<div class="profile-value"><dt>${t(field.label)}</dt><dd>${escape(profile[field.key])}</dd></div>`).join("")}</dl><button class="button button-secondary" type="button" data-action="edit-profile">${t("editDetails")}</button>`
    : `<p>${t("demoProfileNote")}</p>`;
  const voice = `<div class="settings-options">
    ${settingToggle("voiceMode", "Enable or Disable Microphone", "Turn voice listening on or off across the app.", settings.voiceMode !== false)}
    ${settingToggle("voiceGuidance", "Voice Guidance", "Read prompts and confirmations aloud.", settings.voiceGuidance !== false)}
    <label class="settings-choice" for="voice-speed"><span class="settings-choice-copy"><strong>Speech Speed</strong><small>Choose how fast voice prompts play.</small></span><select id="voice-speed" data-setting="voiceSpeed" aria-label="Speech Speed"><option value="0.8" ${settings.voiceSpeed === .8 ? "selected" : ""}>Slow</option><option value="1" ${settings.voiceSpeed === 1 ? "selected" : ""}>Normal</option><option value="1.2" ${settings.voiceSpeed === 1.2 ? "selected" : ""}>Fast</option></select></label>
    <label class="settings-volume" for="assistant-volume"><span><strong>Assistant Volume</strong><output for="assistant-volume">${Number(settings.assistantVolume ?? 80)}%</output></span><input id="assistant-volume" type="range" min="0" max="100" step="1" value="${Number(settings.assistantVolume ?? 80)}" data-setting="assistantVolume" aria-label="Assistant Volume"></label>
  </div>`;
  const accessibility = `<div class="settings-options">${settingToggle("largeText", "Large Text", "Increase label and button text size.", settings.largeText)}${settingToggle("highContrast", "High Contrast", "Sharpen card borders and text contrast.", settings.highContrast)}${settingToggle("reducedMotion", "Reduced Motion", "Minimize animations on microphone rings.", settings.reducedMotion)}${settingToggle("captions", "Captions", "Show live text captions for voice guidance.", settings.captions)}</div>`;
  const languageSection = `<div class="settings-options"><label class="settings-language-option"><input type="radio" name="settings-language-choice" checked disabled><span><strong>English</strong><small>Selected for voice prompts and interface.</small></span><span class="settings-selected">Selected</span></label><div class="settings-language-option is-future"><span class="settings-language-plus" aria-hidden="true">＋</span><span><strong>More languages</strong><small>Additional regional languages can be added here later.</small></span></div></div>`;
  const permissions = `<ul class="settings-permissions"><li><span>${icon("mic", 18)}<span><strong>Microphone</strong><small>Used for voice complaints and inspections.</small></span></span><span class="permission-status">Browser managed</span></li><li><span>${icon("camera", 18)}<span><strong>Camera</strong><small>Used when attaching inspection photos.</small></span></span><span class="permission-status">Browser managed</span></li><li><span>${icon("pin", 18)}<span><strong>Location</strong><small>Used when you request location in a report.</small></span></span><span class="permission-status">Browser managed</span></li></ul><p class="settings-note">Permissions are requested by your browser when a feature needs them.</p>`;
  const account = `<div class="settings-account-actions"><button class="button button-secondary" type="button" data-action="edit-profile">${icon("user", 16)}Profile</button><button class="button button-secondary" type="button" disabled title="Organization settings are not available yet">${icon("building", 16)}Organization</button><button class="button button-secondary" type="button" data-action="export-data">${icon("shield", 16)}Privacy</button><button class="button button-secondary" type="button" disabled title="Help content is not available yet">${icon("check", 16)}Help</button>${demoMode ? "" : `<button class="button button-danger" type="button" data-action="auth-logout">${icon("arrow", 16)}Logout</button>`}</div><div class="settings-profile-summary">${profileView}</div>`;
  const content = `<div class="settings-page">
    <header class="settings-heading"><div><p class="settings-eyebrow">${t("workspaceLabel")} / Settings</p><h1>Settings</h1><p>Adjust voice, accessibility, language, and permissions.</p></div></header>
    ${demoMode ? `<div class="notice notice-info">${t("demoOnly")}</div>` : ""}
    <section class="settings-voice-hero" aria-labelledby="settings-voice-status"><div class="settings-voice-status" id="settings-voice-status"><span aria-hidden="true"></span>${settings.voiceMode === false ? "Microphone disabled" : "Microphone enabled — ready to listen"}</div>
      <div class="settings-mic-visual" aria-hidden="true"><span class="settings-wave settings-wave-left">${[14, 22, 34, 24, 16].map((height, index) => `<i style="--bar-height:${height}px;--bar-index:${index}"></i>`).join("")}</span><span class="settings-mic-rings"><span class="settings-mic-core">${icon("mic", 38)}</span></span><span class="settings-wave settings-wave-right">${[16, 24, 34, 22, 14].map((height, index) => `<i style="--bar-height:${height}px;--bar-index:${index}"></i>`).join("")}</span></div>
      <p>Adjust your voice and accessibility preferences below.</p>
    </section>
    <div class="settings-layout">${section("settings-voice-title", "mic", "Voice", voice, "settings-voice-card")}${section("settings-accessibility-title", "settings", "Accessibility", accessibility)}${section("settings-language-title", "repeat", "Language", languageSection)}${section("settings-permissions-title", "shield", "Permissions", permissions)}</div>
    ${section("settings-account-title", "user", "Account", account, "settings-account-card")}
  </div>`;
  return workspaceShell(language, role, "settings", content, profile, demoMode);
}

