import { workspaceShell } from "../components/workspace-shell.js";
import { settingsPage } from "./settings.js";

export function workerPage(language, route, profile, workOrders, reports, demoMode, voiceState, voiceMessage, settings) {
  if (route === "worker/settings") {
    return settingsPage(language, "worker", profile, settings, demoMode, voiceState, voiceMessage);
  }
  const content = `<div data-worker-react-root></div>`;
  return workspaceShell(language, "worker", route, content, profile, demoMode, voiceState, voiceMessage, settings);
}
