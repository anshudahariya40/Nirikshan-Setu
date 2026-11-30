import { appHeader } from "../components/app-header.js";
import { translate } from "../services/app-state.js";
import { isAuthenticated } from "../services/auth-service.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const roleKey = { citizen: "citizenRole", inspector: "inspectorRole", contractor: "contractorRole", supervisor: "roleSupervisor" };

export function welcomePage(language, profiles = [], role = null, profile = null) {
  const t = key => translate(key, language);
  const isLoggedIn = isAuthenticated();
  const dashboardLink = role ? `#/home/${role}` : "#/welcome";
  return `<main id="main" class="welcome-page premium-welcome">
    <section class="welcome-copy">
      ${appHeader(language, { role, profile })}
      <section class="welcome-hero">
        <div class="welcome-content">
          <div class="overline"><span class="overline-mark"></span>${t("premiumEyebrow")}</div>
          <h1 class="welcome-title">${t("premiumYourVoice")}<br><span>${t("premiumBetterCity")}</span></h1>
          <p class="welcome-description">${t("premiumDescription")}</p>
          <div class="welcome-actions">
            ${isLoggedIn ? `<a class="button button-primary" href="${dashboardLink}">${language === "hi" ? "डैशबोर्ड खोलें" : "Open Dashboard"}</a>` : `<a class="button button-secondary" href="#/login">${t("signIn")}</a>`}
          </div>
          ${profiles.length ? `<section class="access-block" aria-labelledby="returning-title">
            <h2 class="access-title" id="returning-title">${t("returningUser")}</h2>
            <div class="returning-row"><label class="visually-hidden" for="saved-profile">${t("profileTitle")}</label>
              <select id="saved-profile" class="language-picker">${profiles.map(profile => `<option value="${escape(profile.id)}">${escape(profile.name || profile.ownerName)} · ${t(roleKey[profile.role])}</option>`).join("")}</select>
              <button type="button" class="button button-secondary" data-action="restore-profile">${t("openProfile")}</button>
            </div></section>` : ""}
        </div>
        <aside class="welcome-visual" aria-label="${t("welcomeVisualLabel")}">
          <img class="welcome-photo-main" src="./assets/images/welcome-delhi-road.jpg" alt="${t("welcomePhotoAlt")}" width="1280" height="853" fetchpriority="high">
          <img class="welcome-photo-detail" src="./assets/images/welcome-delhi-traffic.jpg" alt="" aria-hidden="true" width="1280" height="853" loading="lazy">
          <div class="welcome-photo-credits" aria-label="Photo credits">
            <span><a href="https://commons.wikimedia.org/wiki/File:Roads_in_New_Delhi_11.jpg" target="_blank" rel="noopener noreferrer">Roads in New Delhi 11 - Pinakpani</a> (cropped, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>)</span>
            <span><a href="https://commons.wikimedia.org/wiki/File:Traffic_Congestion_-_Mathura_Road_-_New_Delhi_2014-05-13_2736.JPG" target="_blank" rel="noopener noreferrer">Traffic Congestion - Mathura Road - Biswarup Ganguly</a> (cropped, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer">CC BY 3.0</a>)</span>
          </div>
        </aside>
      </section>
      <div class="welcome-workspace">
        <section class="welcome-voice-card" aria-labelledby="welcome-voice-title">
          <div class="welcome-voice-heading">
            <h2 id="welcome-voice-title">${t("premiumAssistant")}</h2>
            <span class="welcome-voice-state" data-workspace-voice-state="disabled" role="status" aria-live="polite">${t("voiceDisabled")}</span>
          </div>
          <div class="welcome-assistant welcome-assistant-card" data-voice-state="disabled" role="group" aria-label="${t("premiumAssistant")}">
            <span class="welcome-assistant-waves welcome-assistant-waves-left" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            <button class="welcome-assistant-mic" type="button" data-action="listen-public-voice" aria-label="${t("startVoice")}" aria-pressed="false">${icon("mic", 68)}</button>
            <span class="welcome-assistant-waves welcome-assistant-waves-right" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
            <p id="voice-transcript" class="welcome-transcript" data-placeholder="${t("voiceTranscriptPlaceholder")}" aria-live="polite" aria-atomic="true"></p>
          </div>
        </section>
        <aside class="getting-started" aria-labelledby="getting-started-title"><span class="overline">${t("premiumStartLabel")}</span><h2 id="getting-started-title">${t("premiumStartTitle")}</h2>
          <ol>${["premiumStepAccount","premiumStepRole","premiumStepSpeak","premiumStepReport"].map((key,i)=>`<li><span>0${i+1}</span>${t(key)}</li>`).join("")}</ol>
          ${isLoggedIn ? `<a class="button button-primary" href="${dashboardLink}">${language === "hi" ? "डैशबोर्ड खोलें" : "Open Dashboard"}${icon("arrow",18)}</a>` : `<a class="button button-primary" href="#/login">${t("signIn")}${icon("arrow",18)}</a>`}
        </aside>
      </div>
    </section>
  </main>`;
}
