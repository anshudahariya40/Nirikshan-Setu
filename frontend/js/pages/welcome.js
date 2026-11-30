import { civicMicrophone, civicFooter } from "../components/civic-presentation.js";
import { appHeader } from "../components/app-header.js";
import { translate } from "../services/app-state.js";
import { isAuthenticated } from "../services/auth-service.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const roleKey = { citizen: "citizenRole", inspector: "inspectorRole", contractor: "contractorRole", supervisor: "roleSupervisor" };
const copy = {
  en: {
    greeting: '"Hello! How can I help you today?"', title: "Your Voice. A Better City.",
    account: "Create Account", login: "Login", dashboard: "Open Dashboard",
    commands: ["Report a problem", "Inspect a site", "Track a complaint"],
    services: "Civic services", steps: ["Speak", "Review", "Submit"],
    cards: [
      ["Report Issues", "Speak naturally about road repairs, lighting, or sanitation.", "Illustrated neighbourhood street with homes, a crossing and streetlights."],
      ["Inspect Infrastructure", "Check public works safety and field assessments by ward.", "Illustrated bridge, water pipes and a public works inspector."],
      ["Track Solutions", "Follow live resolution progress from dispatch to completion.", "Illustrated maintained city road with trees, buildings and streetlights."]
    ], footer: "Nirikshan AI Civic Voice Platform"
  },
  hi: {
    greeting: '"नमस्ते! आज मैं आपकी कैसे मदद कर सकता हूँ?"', title: "आपकी आवाज़। एक बेहतर शहर।",
    account: "खाता बनाएँ", login: "लॉगिन", dashboard: "डैशबोर्ड खोलें",
    commands: ["समस्या दर्ज करें", "स्थल का निरीक्षण करें", "शिकायत ट्रैक करें"],
    services: "नागरिक सेवाएँ", steps: ["बोलें", "समीक्षा करें", "जमा करें"],
    cards: [
      ["समस्याएँ दर्ज करें", "सड़क की मरम्मत, रोशनी या सफ़ाई के बारे में सहजता से बोलें।", "घरों, पैदल पारपथ और स्ट्रीटलाइट वाली सड़क का चित्र।"],
      ["बुनियादी ढाँचे का निरीक्षण", "वार्ड के अनुसार सार्वजनिक कार्यों की सुरक्षा और स्थल की स्थिति जाँचें।", "पुल, पानी की पाइपलाइन और सार्वजनिक कार्य निरीक्षक का चित्र।"],
      ["समाधान की प्रगति देखें", "कार्य सौंपे जाने से पूरा होने तक समाधान की प्रगति देखें।", "पेड़ों, इमारतों और स्ट्रीटलाइट वाली सुव्यवस्थित शहरी सड़क का चित्र।"]
    ], footer: "Nirikshan AI नागरिक आवाज़ मंच"
  }
};

export function welcomePage(language, profiles = [], role = null, profile = null, authReady = true) {
  const t = key => translate(key, language);
  const w = copy[language] || copy.en;
  const isLoggedIn = isAuthenticated();
  const dashboardLink = role ? `#/home/${role}` : "#/welcome";
  // These shortcuts retain existing guarded destinations, without synthesizing speech.
  const destinations = ["#/report/new", "/services?lang=" + language, "#/history"];
  const glyphs = ["road", "building", "shield"];
  return `<div class="civic-home">
    <link rel="stylesheet" href="./css/homepage.css">
    ${appHeader(language, { role, profile, showSignIn: authReady && !isLoggedIn, roleSelectionFirst: true })}
    <main id="main" tabindex="-1">
      <section class="civic-hero" aria-label="${t("premiumAssistant")}" data-voice-state="disabled">
        <div class="civic-hero-tools"><span class="civic-status" data-workspace-voice-state="disabled" role="status" aria-live="polite">${t("voiceDisabled")}</span><label class="civic-motion-control"><input type="checkbox" class="civic-pause-motion">${language === "hi" ? "एनिमेशन रोकें" : "Pause animation"}</label></div>
        ${civicMicrophone(language)}
        <p class="civic-greeting">${w.greeting}</p>
        <p id="voice-transcript" class="civic-transcript" aria-live="polite" aria-atomic="true"></p>
        <div class="civic-commands">${w.commands.map((label,i) => `<a class="civic-command" href="${destinations[i]}">${icon("mic",15)}<span>"${label}"</span></a>`).join("")}</div>
      </section>
      <div class="civic-content">
        <section class="civic-intro" aria-labelledby="civic-title">
          <h1 id="civic-title">${w.title}</h1>
          <div class="civic-actions">${isLoggedIn
            ? `<a class="civic-button civic-button-primary" href="${dashboardLink}" data-action="open-account-dashboard">${w.dashboard}</a>`
            : authReady
              ? `<a class="civic-button civic-button-primary" href="#/register?step=roles">${w.account}</a><a class="civic-button" href="#/login?step=roles">${w.login}</a>`
              : `<span class="civic-button" role="status">${language === "hi" ? "सत्र जाँचा जा रहा है…" : "Checking your session…"}</span>`}</div>
        </section>
        <section class="civic-services" aria-label="${w.services}">${w.cards.map(([title,description,alt],i) => `<article class="civic-card">
          <img src="./assets/images/home-${["report","inspect","track"][i]}.svg" width="500" height="300" alt="${alt}" loading="lazy">
          <div class="civic-card-copy"><h2>${icon(glyphs[i],17)}${title}</h2><p>${description}</p></div>
        </article>`).join("")}</section>
        <section aria-label="${t("howItWorks")}"><ol class="civic-process">${w.steps.map((label,i) => `<li><span class="civic-step">${icon(["mic","clipboard","check"][i],22)}</span><span>${label}</span>${i<2?icon("arrow",18):""}</li>`).join("")}</ol></section>
        ${profiles.length ? `<section class="civic-returning" aria-labelledby="returning-title">
          <h2 id="returning-title">${t("returningUser")}</h2>
          <div class="returning-row"><label class="visually-hidden" for="saved-profile">${t("profileTitle")}</label>
            <select id="saved-profile" class="language-picker">${profiles.map(saved => `<option value="${escape(saved.id)}">${escape(saved.name || saved.ownerName)} · ${t(roleKey[saved.role])}</option>`).join("")}</select>
            <button type="button" class="civic-button" data-action="restore-profile">${t("openProfile")}</button>
          </div></section>` : ""}
      </div>
    </main>
    ${civicFooter(language)}
  </div>`;
}
