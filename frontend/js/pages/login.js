import { roleEntryPage } from "./role-selection.js";
import { registrationRoles } from "../components/registration-draft.js";
import "../components/registration-flow.js";
import { appHeader } from "../components/app-header.js";
import { civicFooter } from "../components/civic-presentation.js";
import { icon } from "../utils/dom.js";
import { translate } from "../services/app-state.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[character]));

function accountField(key, labelKey, type, autocomplete, language, values, errors) {
  const label = translate(labelKey, language);
  const id = `account-${key}`;
  const value = type === "password" ? "" : `value="${escape(values[key])}"`;
  const minimumLength = type === "password" ? 'minlength="12" maxlength="128"' : "";
  return `<label class="field" for="${id}"><span class="account-field-label">${label}<span aria-hidden="true"> *</span></span>
    <input id="${id}" name="${key}" ${type === "password" ? "" : `data-signup-field="${key}"`} type="${type}" autocomplete="${autocomplete}" ${type === "tel" ? 'inputmode="tel"' : ""} ${minimumLength} ${value} aria-invalid="${Boolean(errors[key])}" ${errors[key] ? `aria-describedby="${id}-error"` : ""} required>
    ${errors[key] ? `<small class="field-error" id="${id}-error" role="alert">${translate(errors[key], language)}</small>` : ""}
  </label>`;
}

export function loginPage(language, authReady, errorKey = "", registering = false, values = {}, errors = {}, voiceState = "ready", voiceMessage = "", otpSent = false, otpPending = false) {
  // Optional public presentation step; existing routes and guards stay unchanged.
  const presentation = new URLSearchParams(location.hash.split("?")[1] || "");
  if (presentation.get("step") === "roles") {
    return roleEntryPage(language, registering ? "register" : "login", voiceState, voiceMessage);
  }
  const requestedRole = presentation.get("uiRole");
  const initialUiRole = registrationRoles.some(role => role.id === requestedRole) ? requestedRole : "";
  const citizenPresentation = !registering && (!initialUiRole || initialUiRole === "citizen");
  const t = key => translate(key, language);
  const roleLabelKey = ({ citizen: "roleEntryCitizen", inspectionInspector: "roleEntryInspector", supervisor: "roleSupervisor", worker: "workerRole", municipalOfficer: "roleEntryOfficer" })[initialUiRole];
  const roleName = roleLabelKey ? t(roleLabelKey) : "";
  const title = registering ? "authRegisterTitle" : "authTitle";
  const description = registering ? "authRegisterDescription" : "authDescription";
  const accountFields = [
    accountField("name", "fieldName", "text", "name", language, values, errors),
    accountField("mobile", "fieldMobile", "tel", "tel", language, values, errors),
    accountField("district", "fieldDistrict", "text", "address-level3", language, values, errors),
    accountField("city", "fieldCity", "text", "address-level2", language, values, errors),
    accountField("password", "fieldPassword", "password", "new-password", language, values, errors),
    accountField("passwordConfirmation", "fieldConfirmPassword", "password", "new-password", language, values, errors)
  ].join("");
  const loginStatus = `${errorKey
    ? `<p class="notice notice-warning" role="alert">${t(errorKey)}</p>
        ${language === "hi"
          ? `<a class="text-link auth-retry" href="#/login" data-action="auth-retry">${t("authRetry")}</a>`
          : `<button class="button button-secondary auth-retry" type="button" data-action="auth-retry">${t("authRetry")}</button>`}`
    : !authReady
    ? `<p class="notice notice-info" role="status">${t("authChecking")}</p>`
      : ""}`;
  const loginActions = `${loginStatus}
    <form class="auth-form" id="phone-login-form" novalidate>
      <label class="field" for="login-name"><span class="account-field-label">${t(citizenPresentation ? "citizenFullName" : "fieldName")}<span aria-hidden="true"> *</span></span>
        <input id="login-name" ${citizenPresentation ? `placeholder="${t("citizenNamePlaceholder")}"` : ""} name="name" type="text" autocomplete="name" value="${escape(values.name)}"
               aria-invalid="${Boolean(errors.name)}" ${errors.name ? 'aria-describedby="login-name-error"' : ""} required>
        ${errors.name ? `<small class="field-error" id="login-name-error" role="alert">${t(errors.name)}</small>` : ""}
      </label>
      <label class="field" for="login-phone"><span class="account-field-label">${t("fieldMobile")}<span aria-hidden="true"> *</span></span>
        <input id="login-phone" ${citizenPresentation ? `placeholder="${t("citizenMobilePlaceholder")}"` : ""} name="mobile" type="tel" inputmode="tel" autocomplete="tel" value="${escape(values.mobile)}"
               aria-invalid="${Boolean(errors.mobile)}" ${errors.mobile ? 'aria-describedby="login-phone-error"' : ""} required>
        ${errors.mobile ? `<small class="field-error" id="login-phone-error" role="alert">${t(errors.mobile)}</small>` : ""}
      </label>
      ${otpSent
        ? `<button class="button button-primary" type="button" data-action="resend-login-otp" ${!authReady || errorKey || otpPending ? "disabled" : ""}>${t(citizenPresentation && otpPending ? "citizenSendingCode" : "authResendOtp")}</button>`
        : `<button class="button button-primary" type="button" data-action="send-login-otp" ${!authReady || errorKey || otpPending ? "disabled" : ""}>${t(citizenPresentation ? (otpPending ? "citizenSendingCode" : "citizenSendCode") : "authSendOtp")}</button>`}
      ${otpSent ? `<p class="notice notice-info" role="status">${t("authOtpSentToNumber").replace("{mobile}", escape(values.mobile))}</p>` : ""}
      ${errors.otpSend ? `<p class="notice notice-error" role="alert">${t(errors.otpSend)}</p>` : ""}
      <label class="field" for="login-otp"><span class="account-field-label">${t(citizenPresentation ? "citizenOtpLabel" : "authOtpLabel")}<span aria-hidden="true"> *</span></span>
        <input id="login-otp" ${citizenPresentation ? `placeholder="${t("citizenOtpPlaceholder")}"` : ""} name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" value="${escape(values.otp)}" ${!otpSent ? "disabled" : ""} aria-invalid="${Boolean(errors.otp)}" ${errors.otp ? 'aria-describedby="login-otp-error"' : ""} required>
        ${errors.otp ? `<small class="field-error" id="login-otp-error" role="alert">${t(errors.otp)}</small>` : ""}
      </label>
      ${errors.credentials ? `<p class="notice notice-warning" role="alert">${t(errors.credentials)}</p>` : ""}
      <button class="button button-primary" type="submit" ${!authReady || errorKey || !otpSent || otpPending ? "disabled" : ""}>${t(citizenPresentation ? "citizenLoginButton" : "authVerifyOtp")}</button>
    </form>`;
  const registrationActions = `${errorKey
    ? `<p class="notice notice-warning" role="alert">${t(errorKey)}</p>`
    : !authReady ? `<p class="notice notice-info" role="status">${t("authChecking")}</p>` : ""}
    <form class="auth-form" id="account-registration-form" novalidate>
      <div class="registration-fields">${accountFields}</div>
      <div class="form-error" role="alert">${Object.keys(errors).length ? t("requiredMissing") : ""}</div>
      <button class="button button-primary" type="submit" ${!authReady || errorKey ? "disabled" : ""}>${t("authContinue")}</button>
    </form>
    ${errorKey ? `<button class="button button-secondary auth-retry" type="button" data-action="auth-retry">${t("authRetry")}</button>` : ""}
    <p class="auth-note">${t("authPasswordSecurityNote")}</p>`;
  
  return `<main id="main" class="auth-page premium-auth">
    <div class="auth-shell">
      ${appHeader(language, { showSignIn: false, selectedRoleLabel: roleName })}
      <a class="text-link auth-back" href="${registering ? "#/register?step=roles" : "#/welcome"}">${icon("arrowLeft",16)}${t(registering ? "uiRegBackRoles" : "backWelcome")}</a>
      <section class="auth-layout" aria-labelledby="auth-title">
        <aside class="account-voice" data-voice-state="${escape(voiceState)}" aria-labelledby="account-voice-title">
          <div class="account-voice-header"><span class="account-voice-emblem">${icon("mic",22)}</span><div><span class="overline">NIRIKSHAN AI</span><h2 id="account-voice-title">${t(registering ? "uiRegHeroTitle" : "accountVoiceTitle")}</h2>${registering ? `<p class="registration-hero-lead">${t("uiRegHeroLead")}</p>` : ""}</div></div>
          <div class="account-voice-body">
            <span class="status-indicator" role="status">${t(`voiceState_${voiceState}`)}</span>
            <div class="account-voice-orbit" aria-hidden="true"><span class="account-mic">${icon("mic",42)}</span></div>
            <p class="account-voice-transcript" id="account-voice-transcript" aria-label="${t("voiceAssistantTranscript")}" aria-live="polite" aria-atomic="false">${escape(voiceMessage)}</p>
          </div>
          <div class="account-civic-art" aria-hidden="true"></div>
        </aside>
        <section class="auth-card">
          <nav class="account-tabs" aria-label="${t("authLabel")}">${registering ? `<a href="#/register" aria-current="page">${t("accountRegisterTab")}</a>` : ""}<a href="#/login" ${!registering ? 'aria-current="page"' : ""}>${t("signIn")}</a></nav>
          <div class="auth-mark" aria-hidden="true"><img src="./assets/icons/brand.svg" alt="" width="44" height="44"></div>
          <div class="overline"><span class="overline-mark"></span>${t("authLabel")}</div>
          <h1 id="auth-title">${t(title)}</h1>
          ${registering ? `<registration-flow language="${language}" initial-ui-role="${initialUiRole}"><div data-registration-stage></div><div data-registration-handoff hidden>${registrationActions}</div></registration-flow>` : `<p class="auth-description">${t(description)}</p>${loginActions}`}

        </section>
      </section>
      ${registering ? civicFooter(language) : ""}
    </div>
  </main>`;
}
