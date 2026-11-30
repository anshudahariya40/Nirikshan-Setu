import { translate } from "../services/app-state.js";
import { isAuthenticated } from "../services/auth-service.js";

export function appHeader(language, { showSignIn = true } = {}) {
  const t = key => translate(key, language);
  const accountAction = isAuthenticated()
    ? `<button class="landing-demo-link" type="button" data-action="auth-logout">${t("signOut")}</button>`
    : showSignIn ? `<a class="landing-demo-link" href="#/login">${t("signIn")}</a>` : "";
  return `<header class="app-header">
    <a class="brand-link" href="#/welcome" aria-label="Nirikshan AI — ${t("tagline")}">
      <img src="./assets/icons/brand.svg" alt="" width="43" height="43" />
      <span><strong>Nirikshan AI</strong><small>${t("tagline")}</small></span>
    </a>
    <nav class="landing-nav" aria-label="${t("mainNavigation")}">
      <a class="landing-demo-link" href="#/welcome">${t("home")}</a>
      <a class="landing-demo-link" href="/how-it-works?lang=${language}">${t("howItWorks")}</a>
      <a class="landing-demo-link" href="/services?lang=${language}">${t("premiumServices")}</a>
      <a class="landing-demo-link" href="/who-can-use-it?lang=${language}">${t("premiumWho")}</a>
      <a class="landing-demo-link" href="#/settings">${t("settings")}</a>
      ${accountAction}
    </nav>
    <label class="visually-hidden" for="language-picker">${t("languageLabel")}</label>
    <select class="language-picker" id="language-picker" name="language" aria-label="${t("languageLabel")}">
      <option value="en" ${language === "en" ? "selected" : ""}>English</option>
      <option value="hi" ${language === "hi" ? "selected" : ""}>हिन्दी</option>
    </select>
  </header>`;
}
