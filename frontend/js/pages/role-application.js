import { appHeader } from "../components/app-header.js";
import { registrationRoles } from "../components/registration-draft.js";
import { translate } from "../services/app-state.js";
import { roleEntryPage } from "./role-selection.js";
import "../components/registration-flow.js";

export function roleApplicationPage(language, roleId, voiceState = "ready", voiceMessage = "") {
  const role = registrationRoles.find(item => item.id === roleId && item.id !== "citizen");
  if (!role) return roleEntryPage(language, "application", voiceState, voiceMessage);
  const t = key => translate(key, language);
  return `<main id="main" class="auth-page premium-auth">
    ${appHeader(language, { role: "citizen" })}
    <section class="auth-card admin-approval-panel">
      <a class="text-link" href="#/home/citizen">${t("backWelcome")}</a>
      <h1>${t("roleApplicationTitle")}</h1>
      <p class="auth-description">${t("roleApplicationDescription")}</p>
      <registration-flow language="${language}" mode="application" initial-ui-role="${role.id}">
        <div data-registration-stage></div>
        <div data-registration-handoff hidden>
          <form id="role-application-form" class="auth-form">
            <p class="notice notice-info">${t("roleApplicationPendingCopy")}</p>
            <button type="submit" class="button button-primary">${t("roleApplicationSubmit")}</button>
          </form>
        </div>
      </registration-flow>
    </section>
  </main>`;
}
