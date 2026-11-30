export const uiPreviewPages = {
  citizen: ["home/citizen", "report/new", "report/review", "history", "history/drafts", "workspace/citizen/service-status", "directory", "settings"],
  inspector: ["home/inspector", "report/new", "report/review", "work-orders", "history/drafts", "history", "asset-map", "directory", "settings"],
  supervisor: ["home/supervisor", "supervisor/review", "workspace/supervisor/assign-work", "workspace/supervisor/team-management", "workspace/supervisor/progress", "supervisor/verify", "workspace/supervisor/analytics", "settings"],
  worker: ["home/worker", "work-orders", "workspace/worker/navigation", "report/new", "report/review", "history", "history/drafts", "settings"],
  municipal_officer: ["home/municipal_officer", "workspace/municipal_officer/citizen-complaints", "workspace/municipal_officer/departments", "workspace/municipal_officer/inspection-reports", "workspace/municipal_officer/task-allocation", "workspace/municipal_officer/resolution-tracking", "workspace/municipal_officer/analytics", "directory", "settings"]
};

export const uiPreviewSettings = { voiceSpeed: 1, voiceMode: true, notifications: true, walkthroughs: {} };

export function uiPreviewSelection() {
  const params = new URLSearchParams(location.hash.split("?")[1] || "");
  const roleLabels = { citizen: "Citizen", inspector: "Inspection Inspector", supervisor: "Supervisor", worker: "Worker", municipal_officer: "Municipal Corporation Officer" };
  const requestedRole = params.get("role");
  const role = Object.hasOwn(roleLabels, requestedRole) ? requestedRole : "citizen";
  const requestedPage = params.get("page");
  const home = `home/${role}`;
  return { role, page: uiPreviewPages[role].includes(requestedPage) ? requestedPage : home, roleLabels };
}

export function uiPreviewUrl(role, page = `home/${role}`) {
  return `#/ui-preview?role=${encodeURIComponent(role)}&page=${encodeURIComponent(page)}`;
}

export function uiPreviewToolbar(role, page, roleLabels) {
  const roleOptions = Object.entries(roleLabels).map(([value, label]) => `<option value="${value}" ${value === role ? "selected" : ""}>${label}</option>`).join("");
  const pageOptions = uiPreviewPages[role].map(value => {
    const label = value === `home/${role}` ? "Dashboard" : value.replaceAll("/", " / ");
    return `<option value="${value}" ${value === page ? "selected" : ""}>${label}</option>`;
  }).join("");
  return `<aside class="ui-preview-toolbar"><strong>Development UI preview</strong><label for="ui-preview-role">Role<select id="ui-preview-role" data-ui-preview-role>${roleOptions}</select></label><label for="ui-preview-page">Page<select id="ui-preview-page" data-ui-preview-page>${pageOptions}</select></label><small>Viewing ${roleLabels[role]}. Empty data; no account session.</small></aside>`;
}

export function bindUiPreviewInteractions(root, role) {
  if (root.dataset.previewBound) return;
  root.dataset.previewBound = "true";
  root.addEventListener("submit", event => event.preventDefault());
  root.addEventListener("change", event => {
    if (event.target.matches("[data-ui-preview-role]")) location.hash = uiPreviewUrl(event.target.value);
    if (event.target.matches("[data-ui-preview-page]")) location.hash = uiPreviewUrl(role, event.target.value);
  });
  root.addEventListener("click", event => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    const workspace = root.querySelector(".authenticated-workspace");
    if (action === "toggle-sidebar" && workspace) {
      const mobile = window.matchMedia("(max-width: 760px)").matches;
      workspace.classList.toggle(mobile ? "mobile-sidebar-open" : "sidebar-collapsed");
      event.preventDefault();
      return;
    }
    if (action === "close-sidebar") { workspace?.classList.remove("mobile-sidebar-open"); event.preventDefault(); return; }
    const anchor = event.target.closest("a[href]");
    if (!anchor) return;
    const href = anchor.getAttribute("href") || "";
    if (href.startsWith("/") && !href.startsWith("//")) { event.preventDefault(); return; }
    if (!href.startsWith("#/")) return;
    const target = href.slice(2).split("?")[0];
    if (target === "ui-preview") return;
    event.preventDefault();
    const page = target === "welcome" ? `home/${role}` : uiPreviewPages[role].includes(target) ? target : `home/${role}`;
    location.hash = uiPreviewUrl(role, page);
  });
}
