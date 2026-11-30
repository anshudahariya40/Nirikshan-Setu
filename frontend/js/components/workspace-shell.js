import { desktopSidebar, mobileNavigation } from "./navigation.js";
import { authenticatedHeader } from "./app-header.js";
import { translate } from "../services/app-state.js";
import { sharedVoiceAssistant } from "./voice-assistant.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

export function authenticatedPageShell(language, role, content, profile, settings = {}, voiceState = "ready", activeRoute = "settings") {
  return `<div class="authenticated-page">
    ${authenticatedHeader(language, { role, profile, settings, voiceState, activeRoute })}
    <main class="authenticated-page-body" id="main">${content}</main>
  </div>`;
}

export function workspaceShell(language, role, activeRoute, content, profile, demoMode, voiceState = "ready", voiceMessage = "", settings = {}) {
  const voiceDock = activeRoute === "report/new" ? "" : sharedVoiceAssistant({ language, role, status: voiceState, transcript: voiceMessage, enabled: settings.voiceMode !== false });
  const citizen = role === "citizen";
  const inspector = role === "inspector";
  const supervisor = role === "supervisor";
  const worker = role === "worker";
  return `<div class="workspace authenticated-workspace ${citizen ? "citizen-workspace" : ""} ${inspector ? "inspector-workspace" : ""} ${supervisor ? "supervisor-workspace" : ""} ${demoMode ? "workspace-demo" : ""}">
    ${authenticatedHeader(language, { role, profile, settings, voiceState, showSidebarToggle: true, activeRoute })}
    <button class="mobile-sidebar-backdrop" type="button" data-action="close-sidebar" tabindex="-1" aria-label="${language === "hi" ? "साइडबार बंद करें" : "Close sidebar"}"></button>
    <div class="workspace-main authenticated-workspace-layout ${citizen ? "citizen-workspace-body" : ""}">
      ${desktopSidebar(role, language, activeRoute, profile, !demoMode && (citizen || inspector || role === "municipal_officer" || worker), demoMode)}
      <main class="workspace-body" id="main">
        <div class="workspace-identity"><span>${translate("workspaceLabel", language)}${demoMode ? ` · ${translate("demoMode", language)}` : ""}</span><strong>${escape(profile?.name || profile?.ownerName || "")}</strong></div>
        ${content}${voiceDock}
      </main>
    </div>
    ${worker ? mobileNavigation(role, language, activeRoute) : ""}
  </div>`;
}
