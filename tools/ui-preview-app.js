import { homePage } from "../frontend/js/pages/home.js";
import { roleHomePage, citizenTrackingPage, workspaceModulePage } from "../frontend/js/pages/role-workspace.js";
import { historyPage, reportEditorPage, reportReviewPage } from "../frontend/js/pages/reports.js";
import { settingsPage } from "../frontend/js/pages/settings.js";
import { directoryPage } from "../frontend/js/pages/directory.js";
import { supervisorReviewPage, workOrdersPage } from "../frontend/js/pages/operations.js";
import { supervisorPage } from "../frontend/js/pages/supervisor.js";
import { emptyReport } from "../frontend/js/services/report-schema.js";
import { siteFooter } from "../frontend/js/components/site-footer.js";
import { uiPreviewPages, uiPreviewSettings, uiPreviewSelection, uiPreviewToolbar, bindUiPreviewInteractions } from "./ui-preview-ui.js";

const root = document.querySelector("#preview-root");
const empty = [];
function renderPreview() {
  const { role, page, roleLabels } = uiPreviewSelection();
  const language = "en";
  const profile = null;
  const settings = uiPreviewSettings;
  let content;
  if (page === `home/${role}`) {
    content = role === "supervisor"
      ? supervisorPage(language, role, profile, page, empty, empty, false, "ready", "", settings)
      : role === "inspector"
      ? homePage(language, role, profile, empty, empty, false, true, "ready", "", settings, empty, "")
      : roleHomePage(language, role, profile, false, "ready", "", settings, empty, empty, "");
  } else if (page === "report/new") {
    content = reportEditorPage(language, role, emptyReport(role, profile), { voiceState: "ready", voiceMessage: "", errors: {} });
  } else if (page === "report/review") {
    content = reportReviewPage(language, role, emptyReport(role, profile), {});
  } else if (page === "history" || page === "history/drafts") {
    content = historyPage(language, role, profile, empty, empty, page === "history/drafts", false);
  } else if (page === "settings") {
    content = settingsPage(language, role, profile, settings, false, "ready", "");
  } else if (page === "directory") {
    content = directoryPage(language, role, profile, false, {});
  } else if (page === "supervisor/review") {
    content = supervisorPage(language, role, profile, page, empty, empty, false, "ready", "", settings);
  } else if (page === "supervisor/verify" || page.startsWith("workspace/supervisor/")) {
    content = supervisorPage(language, role, profile, page, empty, empty, false, "ready", "", settings);
  } else if (page === "work-orders") {
    content = workOrdersPage(language, role, profile, empty, false);
  } else if (page === "workspace/citizen/service-status") {
    content = citizenTrackingPage(language, profile, empty, false, "ready", "", settings);
  } else {
    content = workspaceModulePage(language, role, page, profile, false, "ready", "", settings);
  }
  root.innerHTML = uiPreviewToolbar(role, page, roleLabels) + content + siteFooter(language);
  bindUiPreviewInteractions(root, role);
}

window.addEventListener("hashchange", renderPreview);
renderPreview();
