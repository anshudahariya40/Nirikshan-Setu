import { appHeader } from "../components/app-header.js";
import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const roleKey = { citizen: "citizenRole", inspector: "inspectorRole", contractor: "contractorRole", supervisor: "roleSupervisor" };

export function welcomePage(language, profiles = []) {
  const t = key => translate(key, language);
  const rolePreview = [
    ["user", "citizenRole", "citizenRoleDescription"],
    ["clipboard", "inspectorRole", "inspectorHomeCopy"],
    ["briefcase", "workerRole", "workerRoleCopy"],
    ["shield", "roleSupervisor", "supervisorRoleDescription"]
  ];
  return `<main id="main" class="welcome-page premium-welcome">
    <aside class="civic-sidebar">
      <a class="civic-brand" href="#/welcome"><img src="./assets/icons/brand.svg" width="44" height="44" alt=""><span>Nirikshan AI<small>${t("tagline")}</small></span></a>
      <details class="civic-menu"><summary>${icon("home")}${t("mainNavigation")}</summary>
        <nav aria-label="${t("mainNavigation")}">
          <a href="#/welcome" aria-current="page">${icon("home")}${t("premiumWelcome")}</a>
          <a href="/how-it-works?lang=${language}">${icon("repeat")}${t("howItWorks")}</a>
          <a href="/services?lang=${language}">${icon("building")}${t("premiumServices")}</a>
          <a href="#/welcome" onclick="event.preventDefault(); document.getElementById('welcome-roles-title').scrollIntoView()">${icon("user")}${t("premiumWho")}</a>
          <a href="#/settings">${icon("settings")}${t("settings")}</a>
        </nav>
      </details>
      <div class="civic-sidebar-art"><p>${t("premiumYourVoice")}<br><strong>${t("premiumBetterCities")}</strong></p></div>
    </aside>
    <section class="welcome-copy">
      ${appHeader(language)}
      <p class="welcome-page-heading">${t("heroTitle")}</p>
      <section class="welcome-hero">
        <div class="welcome-content">
          <div class="overline"><span class="overline-mark"></span>${t("premiumEyebrow")}</div>
          <h1 class="welcome-title">${t("premiumYourVoice")}<br><span>${t("premiumBetterCity")}</span></h1>
          <p class="welcome-description">${t("premiumDescription")}</p>
          <div class="welcome-actions">
            <a class="button button-primary" href="#/login">${icon("clipboard", 19)}${t("signIn")}</a>
            <a class="button button-secondary" href="#/login">${t("signIn")}</a>
          </div>
          <p class="welcome-account-instruction">${t("premiumAudience")}</p>
          <div class="prototype-note">${icon("shield", 18)}<span>${t("heroTrustNote")}</span></div>
          ${profiles.length ? `<section class="access-block" aria-labelledby="returning-title">
            <h2 class="access-title" id="returning-title">${t("returningUser")}</h2>
            <div class="returning-row"><label class="visually-hidden" for="saved-profile">${t("profileTitle")}</label>
              <select id="saved-profile" class="language-picker">${profiles.map(profile => `<option value="${escape(profile.id)}">${escape(profile.name || profile.ownerName)} · ${t(roleKey[profile.role])}</option>`).join("")}</select>
              <button type="button" class="button button-secondary" data-action="restore-profile">${t("openProfile")}</button>
            </div></section>` : ""}
        </div>
        <aside class="welcome-visual" aria-label="${t("welcomeVisualLabel")}">
          <div class="civic-location">${icon("pin", 16)}<span>${t("smartCivicOperations")}</span></div>
          <img src="./assets/images/civic-hero.svg" alt="${t("civicIllustrationAlt")}" width="620" height="430">
        </aside>
      </section>
      <div class="welcome-workspace">
        <section class="public-voice" data-voice-state="disabled" aria-labelledby="public-voice-title">
          <div class="public-voice-heading"><span class="overline">${t("premiumAssistant")}</span><span class="status-indicator" data-state="disabled" role="status">${t("voiceDisabled")}</span></div>
          <div class="public-voice-orbit"><span class="public-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><button class="public-mic" type="button" data-action="listen-public-voice" aria-label="${t("startVoice")}" aria-pressed="false">${icon("mic",44)}</button><span class="public-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></div>
          <h2 id="public-voice-title">${t("premiumVoiceTitle")}</h2>
          <p class="public-voice-prompt">${t("premiumGreeting")}</p>
          <p id="voice-transcript" aria-live="polite" aria-atomic="true"></p>
          <p class="public-manual">${t("welcomeAccountInstruction")} <a href="#/login">${t("signIn")}</a></p>
        </section>
        <aside class="getting-started" aria-labelledby="getting-started-title"><span class="overline">${t("premiumStartLabel")}</span><h2 id="getting-started-title">${t("premiumStartTitle")}</h2>
          <ol>${["premiumStepAccount","premiumStepRole","premiumStepSpeak","premiumStepReport"].map((key,i)=>`<li><span>0${i+1}</span>${t(key)}</li>`).join("")}</ol>
          <a class="button button-primary" href="#/login">${t("signIn")}${icon("arrow",18)}</a>
        </aside>
      </div>
      <section class="welcome-roles" aria-labelledby="welcome-roles-title">
        <div class="welcome-guide-heading"><div><span class="overline">${t("builtForEveryone")}</span><h2 id="welcome-roles-title">${t("rolesTitle")}</h2></div></div>
        <div class="role-introduction-grid">
          ${rolePreview.map(([glyph, title, copy]) => `<article class="role-introduction-card"><span class="issue-icon">${icon(glyph, 22)}</span><h3>${t(title)}</h3><p>${t(copy)}</p></article>`).join("")}
        </div>
      </section>
      <footer class="welcome-footer"><span>${t("footerPrototype")}</span><span>${t("footerScope")}</span></footer>
    </section>
  </main>`;
}
