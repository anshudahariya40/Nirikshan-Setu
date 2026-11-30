import { appHeader } from "../components/app-header.js";
import { translate } from "../services/app-state.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[character]));

function accountField(key, labelKey, type, autocomplete, language, values, errors) {
  const label = translate(labelKey, language);
  const id = `account-${key}`;
  return `<label class="field" for="${id}">${label}<span aria-hidden="true"> *</span>
    <input id="${id}" name="${key}" data-signup-field="${key}" type="${type}" autocomplete="${autocomplete}" ${type === "tel" ? 'inputmode="tel"' : ""} value="${escape(values[key])}" required>
    ${errors[key] ? `<small class="field-error" role="alert">${translate(errors[key], language)}</small>` : ""}
  </label>`;
}

export function loginPage(language, authReady, errorKey = "", registering = false, values = {}, errors = {}) {
  const t = key => translate(key, language);
  const title = registering ? "authRegisterTitle" : "authTitle";
  const description = registering ? "authRegisterDescription" : "authDescription";
  const accountFields = [
    accountField("name", "fieldName", "text", "name", language, values, errors),
    accountField("mobile", "fieldMobile", "tel", "tel", language, values, errors),
    accountField("district", "fieldDistrict", "text", "address-level3", language, values, errors),
    accountField("city", "fieldCity", "text", "address-level2", language, values, errors)
  ].join("");
  const loginActions = !authReady
    ? `<p class="notice notice-info" role="status">${t("authChecking")}</p>`
    : errorKey
      ? `<p class="notice notice-warning" role="alert">${t(errorKey)}</p>
        <button class="button button-primary auth-retry" type="button" data-action="auth-retry">${t("authRetry")}</button>`
      : `<div class="auth-actions">
          <button class="button button-primary" type="button" data-action="auth-login">${t("authSignIn")}</button>
        </div>
        <p class="auth-note">${t("authHostedCredentials")}</p>`;
  const registrationActions = `${errorKey
    ? `<p class="notice notice-warning" role="alert">${t(errorKey)}</p>`
    : !authReady ? `<p class="notice notice-info" role="status">${t("authChecking")}</p>` : ""}
    <form class="auth-form" id="account-registration-form" novalidate>
      <div class="registration-fields">${accountFields}</div>
      <div class="form-error" role="alert">${Object.keys(errors).length ? t("requiredMissing") : ""}</div>
      <button class="button button-primary" type="submit" ${!authReady || errorKey ? "disabled" : ""}>${t("authContinue")}</button>
    </form>
    ${errorKey ? `<button class="button button-secondary auth-retry" type="button" data-action="auth-retry">${t("authRetry")}</button>` : ""}
    <p class="auth-note">${t("authHostedCredentials")} <a href="#/login">${t("authAlreadyHaveAccount")}</a></p>`;
  const actions = registering ? registrationActions : loginActions;
  return `<main id="main" class="auth-page">
    <div class="auth-shell">
      ${appHeader(language, { showSignIn: false })}
      <section class="auth-layout" aria-labelledby="auth-title">
        <aside class="auth-visual" aria-hidden="true">
          <img src="./assets/images/civic-hero.svg" alt="" width="620" height="430">
          <div class="auth-visual-copy"><span>Nirikshan AI</span><strong>${t("heroTitle")}</strong></div>
        </aside>
        <section class="auth-card">
          <div class="auth-mark" aria-hidden="true"><img src="./assets/icons/brand.svg" alt="" width="44" height="44"></div>
          <div class="overline"><span class="overline-mark"></span>${t("authLabel")}</div>
          <h1 id="auth-title">${t(title)}</h1>
          <p class="auth-description">${t(description)}</p>
          ${actions}
        </section>
      </section>
    </div>
  </main>`;
}
