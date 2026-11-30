import { appHeader } from "../components/app-header.js";
import { desktopSidebar, mobileNavigation } from "../components/navigation.js";
import { voiceStatusPanel } from "../components/status-panel.js";
import { emptyState } from "../components/feedback.js";
import { translate } from "../services/app-state.js";
import { normalizeVoiceState } from "../voice/status.js";

const pageKeys = {
  home: "home", inspections: "inspections", voice: "voice", tasks: "tasks", profile: "profile",
  overview: "overview", infrastructure: "infrastructure", "work-orders": "workOrders", reports: "reports", settings: "settings"
};
const descriptions = { inspector: "inspectorDescription", supervisor: "supervisorDescription" };

export function workspacePage(language, role, page, voiceState = "ready") {
  const t = key => translate(key, language);
  const roleTitle = role === "supervisor" ? "supervisorWelcome" : "inspectorWelcome";
  const activeKey = pageKeys[page] || (role === "supervisor" ? "overview" : "home");
  const title = t(activeKey);
  const isVoice = page === "voice";
  const content = isVoice
    ? voiceStatusPanel(language, normalizeVoiceState(voiceState))
    : emptyState(t("nextPhase"), t("accessNote"));
  return `<div class="workspace">
    ${desktopSidebar(role, language, page)}
    <div class="workspace-main">
      <div class="workspace-header">${appHeader(language)}</div>
      <main class="workspace-body" id="main">
        <div class="workspace-identity"><span>${t("workspaceLabel")}</span><strong>${t(roleTitle)}</strong></div>
        <section class="workspace-welcome">
          <h1>${title}</h1>
          <p>${t(descriptions[role])}</p>
          ${content}
        </section>
      </main>
    </div>
    ${mobileNavigation(role, language, page)}
  </div>`;
}
