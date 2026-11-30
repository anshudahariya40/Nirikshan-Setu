import { authenticatedPageShell, workspaceShell } from "../components/workspace-shell.js";
import { registrationSchemas } from "../services/registration-schema.js";
import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const checked = value => value ? "checked" : "";
const settingToggle = (key, title, description, value) => `<label class="settings-choice"><span class="settings-choice-copy"><strong>${title}</strong><small>${description}</small></span><input type="checkbox" data-setting="${key}" ${checked(value)} aria-label="${title}"></label>`;
const section = (id, glyph, title, body, className = "") => `<section class="settings-card ${className}" aria-labelledby="${id}"><h2 id="${id}">${icon(glyph, 20)}<span>${title}</span></h2><div class="settings-card-content">${body}</div></section>`;

export function settingsPage(language, role, profile, settings = {}, demoMode = false, voiceState = "ready", voiceMessage = "") {
  const t = key => translate(key, language);
  const hi = language === "hi";
  const copy = hi ? {
    voice: "आवाज़", voiceEnabled: "माइक्रोफ़ोन चालू या बंद करें", voiceEnabledHelp: "ऐप में आवाज़ सुनने की सुविधा चालू या बंद करें।",
    guidance: "आवाज़ मार्गदर्शन", guidanceHelp: "निर्देश और पुष्टि सुनें।", speed: "बोलने की गति", speedHelp: "आवाज़ के निर्देशों की गति चुनें।",
    slow: "धीमी", normal: "सामान्य", fast: "तेज़", volume: "सहायक की आवाज़",
    accessibility: "सुगम्यता", largeText: "बड़ा टेक्स्ट", largeTextHelp: "लेबल और बटन का टेक्स्ट बड़ा करें।",
    contrast: "ज़्यादा कंट्रास्ट", contrastHelp: "बॉर्डर और टेक्स्ट का अंतर बढ़ाएँ।",
    motion: "कम गति", motionHelp: "माइक्रोफ़ोन रिंग के एनीमेशन कम करें।",
    captions: "कैप्शन", captionsHelp: "आवाज़ मार्गदर्शन के लाइव टेक्स्ट कैप्शन दिखाएँ।",
    language: "भाषा", selected: "आवाज़ निर्देशों और इंटरफ़ेस के लिए चुनी गई भाषा।",
    permissions: "अनुमतियाँ", microphone: "माइक्रोफ़ोन", microphoneHelp: "आवाज़ वाली शिकायतों और निरीक्षण के लिए।",
    camera: "कैमरा", cameraHelp: "शिकायत या निरीक्षण की फ़ोटो जोड़ने के लिए।",
    location: "स्थान", locationHelp: "रिपोर्ट में अनुरोध करने पर स्थान पहचानने के लिए।",
    browserManaged: "ब्राउज़र नियंत्रित", permissionHelp: "जब किसी सुविधा को अनुमति चाहिए होगी, ब्राउज़र अनुरोध करेगा।",
    account: "खाता", profile: "प्रोफ़ाइल", privacy: "गोपनीयता", help: "सहायता", organization: "संगठन", settings: "सेटिंग",
    organizationUnavailable: "संगठन सेटिंग अभी उपलब्ध नहीं हैं।", helpUnavailable: "सहायता सामग्री अभी उपलब्ध नहीं है।",
    microphoneDisabled: "माइक्रोफ़ोन बंद है", microphoneReady: "माइक्रोफ़ोन चालू — सुनने के लिए तैयार",
    heading: "आवाज़, सुगम्यता, भाषा और अनुमतियाँ समायोजित करें।",
    voiceLead: "नीचे अपनी आवाज़ और सुगम्यता प्राथमिकताएँ समायोजित करें।"
  } : {
    voice: "Voice", voiceEnabled: "Enable or Disable Microphone", voiceEnabledHelp: "Turn voice listening on or off across the app.",
    guidance: "Voice Guidance", guidanceHelp: "Read prompts and confirmations aloud.", speed: "Speech Speed",
    speedHelp: "Choose how fast voice prompts play.", slow: "Slow", normal: "Normal", fast: "Fast", volume: "Assistant Volume",
    accessibility: "Accessibility", largeText: "Large Text", largeTextHelp: "Increase label and button text size.",
    contrast: "High Contrast", contrastHelp: "Sharpen card borders and text contrast.",
    motion: "Reduced Motion", motionHelp: "Minimize animations on microphone rings.",
    captions: "Captions", captionsHelp: "Show live text captions for voice guidance.",
    language: "Language", selected: "Selected for voice prompts and interface.",
    permissions: "Permissions", microphone: "Microphone", microphoneHelp: "Needed for voice complaints and inspections.",
    camera: "Camera", cameraHelp: "Needed to attach complaint or inspection photos.",
    location: "Location", locationHelp: "Needed when you request location in a report.",
    browserManaged: "Browser managed", permissionHelp: "Your browser requests permissions when a feature needs them.",
    account: "Account", profile: "Profile", privacy: "Privacy", help: "Help", organization: "Organization", settings: "Settings",
    organizationUnavailable: "Organization settings are not available yet.", helpUnavailable: "Help content is not available yet.",
    microphoneDisabled: "Microphone disabled", microphoneReady: "Microphone enabled — ready to listen",
    heading: "Adjust voice, accessibility, language, and permissions.",
    voiceLead: "Adjust your voice and accessibility preferences below."
  };
  const profileFields = registrationSchemas[role] || [];
  const profileView = profile
    ? `<dl class="profile-grid">${profileFields.filter(field => profile[field.key]).map(field => `<div class="profile-value"><dt>${t(field.label)}</dt><dd>${escape(profile[field.key])}</dd></div>`).join("")}</dl><button class="button button-secondary" type="button" data-action="edit-profile">${t("editDetails")}</button>`
    : `<p>${t("demoProfileNote")}</p>`;
  const voice = `<div class="settings-options">
    ${settingToggle("voiceMode", copy.voiceEnabled, copy.voiceEnabledHelp, settings.voiceMode !== false)}
    ${settingToggle("voiceGuidance", copy.guidance, copy.guidanceHelp, settings.voiceGuidance !== false)}
    <label class="settings-choice" for="voice-speed"><span class="settings-choice-copy"><strong>${copy.speed}</strong><small>${copy.speedHelp}</small></span><select id="voice-speed" data-setting="voiceSpeed" aria-label="${copy.speed}"><option value="0.8" ${settings.voiceSpeed === .8 ? "selected" : ""}>${copy.slow}</option><option value="1" ${settings.voiceSpeed === 1 ? "selected" : ""}>${copy.normal}</option><option value="1.2" ${settings.voiceSpeed === 1.2 ? "selected" : ""}>${copy.fast}</option></select></label>
    <label class="settings-volume" for="assistant-volume"><span><strong>${copy.volume}</strong><output for="assistant-volume">${Number(settings.assistantVolume ?? 80)}%</output></span><input id="assistant-volume" type="range" min="0" max="100" step="1" value="${Number(settings.assistantVolume ?? 80)}" data-setting="assistantVolume" aria-label="${copy.volume}"></label>
  </div>`;
  const accessibility = `<div class="settings-options">${settingToggle("largeText", copy.largeText, copy.largeTextHelp, settings.largeText)}${settingToggle("highContrast", copy.contrast, copy.contrastHelp, settings.highContrast)}${settingToggle("reducedMotion", copy.motion, copy.motionHelp, settings.reducedMotion)}${settingToggle("captions", copy.captions, copy.captionsHelp, settings.captions)}</div>`;
  const languageSection = `<div class="settings-options"><label class="field" for="settings-language-picker">${t("languageLabel")}<select id="settings-language-picker" data-language-picker aria-label="${t("languageLabel")}"><option value="en" ${language === "en" ? "selected" : ""}>English</option><option value="hi" ${language === "hi" ? "selected" : ""}>हिन्दी</option></select><small>${copy.selected}</small></label></div>`;
  const permissions = `<ul class="settings-permissions"><li><span>${icon("mic", 18)}<span><strong>${copy.microphone}</strong><small>${copy.microphoneHelp}</small></span></span><span class="permission-status">${copy.browserManaged}</span></li><li><span>${icon("camera", 18)}<span><strong>${copy.camera}</strong><small>${copy.cameraHelp}</small></span></span><span class="permission-status">${copy.browserManaged}</span></li><li><span>${icon("pin", 18)}<span><strong>${copy.location}</strong><small>${copy.locationHelp}</small></span></span><span class="permission-status">${copy.browserManaged}</span></li></ul><p class="settings-note">${copy.permissionHelp}</p>`;
  const account = `<div class="settings-account-actions"><button class="button button-secondary" type="button" data-action="edit-profile">${icon("user", 16)}${copy.profile}</button>${role === "citizen" ? "" : `<button class="button button-secondary" type="button" disabled title="${copy.organizationUnavailable}">${icon("building", 16)}${copy.organization}</button>`}<button class="button button-secondary" type="button" data-action="export-data">${icon("shield", 16)}${copy.privacy}</button><button class="button button-secondary" type="button" disabled title="${copy.helpUnavailable}">${icon("check", 16)}${copy.help}</button>${demoMode ? "" : `<button class="button button-danger" type="button" data-action="auth-logout">${icon("arrow", 16)}${t("signOut")}</button>`}</div><div class="settings-profile-summary">${profileView}</div>`;
  const content = `<div class="settings-page">
    <header class="settings-heading"><div><p class="settings-eyebrow">${t("workspaceLabel")} / ${copy.settings}</p><h1>${copy.settings}</h1><p>${copy.heading}</p></div></header>
    ${demoMode ? `<div class="notice notice-info">${t("demoOnly")}</div>` : ""}
    <section class="settings-voice-hero" aria-labelledby="settings-voice-status"><div class="settings-voice-status" id="settings-voice-status"><span aria-hidden="true"></span>${settings.voiceMode === false ? copy.microphoneDisabled : copy.microphoneReady}</div>
      <div class="settings-mic-visual" aria-hidden="true"><span class="settings-wave settings-wave-left">${[14, 22, 34, 24, 16].map((height, index) => `<i style="--bar-height:${height}px;--bar-index:${index}"></i>`).join("")}</span><span class="settings-mic-rings"><span class="settings-mic-core">${icon("mic", 38)}</span></span><span class="settings-wave settings-wave-right">${[16, 24, 34, 22, 14].map((height, index) => `<i style="--bar-height:${height}px;--bar-index:${index}"></i>`).join("")}</span></div>
      <p>${copy.voiceLead}</p>
    </section>
    <div class="settings-layout">${section("settings-voice-title", "mic", copy.voice, voice, "settings-voice-card")}${section("settings-accessibility-title", "settings", copy.accessibility, accessibility)}${section("settings-language-title", "repeat", copy.language, languageSection)}${section("settings-permissions-title", "shield", copy.permissions, permissions)}</div>
    ${section("settings-account-title", "user", copy.account, account, "settings-account-card")}
  </div>`;
  return role === "citizen" || role === "worker"
    ? workspaceShell(language, role, role === "worker" ? "worker/settings" : "settings", content, profile, demoMode, voiceState, voiceMessage, settings)
    : authenticatedPageShell(language, role, content, profile, settings);
}

