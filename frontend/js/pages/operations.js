import { workspaceShell } from "../components/workspace-shell.js";
import { emptyState } from "../components/feedback.js";
import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const statusOrder = ["Reported", "Under Review", "Assigned", "In Progress", "Resolved", "Verified"];
const nextStatus = status => statusOrder[statusOrder.indexOf(status) + 1] || null;
const statusKey = status => ({
  Reported: "statusReported", "Under Review": "statusUnderReview", Assigned: "statusAssigned",
  "In Progress": "statusInProgress", Resolved: "statusResolved", Verified: "statusVerified"
}[status] || status);

export function supervisorReviewPage(language, role, profile, reports, demoMode) {
  const t = key => translate(key, language);
  const content = reports.length ? `<div class="review-queue">${reports.map(report => `<article class="review-queue-card">
    <div class="review-card-header"><div><span class="overline">${escape(report.id)}</span><h2>${escape(report.issue || report.category)}</h2></div><span class="status-chip">${t(statusKey(report.status))}</span></div>
    <p>${escape(report.description)}</p><dl class="review-metadata"><div><dt>${t("reportLocation")}</dt><dd>${escape(report.location)}</dd></div><div><dt>${t("reportSeverity")}</dt><dd>${escape(report.severity)} · ${t("suggestedNotVerified")}</dd></div></dl>
    ${report.evidence?.length ? `<div class="review-evidence-thumbs">${report.evidence.map(photo => `<img src="${escape(photo.dataUrl)}" alt="${escape(photo.name || t("reportEvidence"))}">`).join("")}</div>` : ""}
    <div class="review-actions">
      ${nextStatus(report.status) ? `<button class="button button-secondary" data-action="advance-status" data-id="${escape(report.id)}" data-status="${nextStatus(report.status)}">${t("updateStatus")}: ${t(statusKey(nextStatus(report.status)))}</button>` : ""}
      <label class="field">${t("verifySeverity")}<select data-verified-severity="${escape(report.id)}"><option value="">${t("verificationNotDone")}</option>${["Low","Medium","High","Critical"].map(level => `<option value="${level}" ${report.verifiedSeverity === level ? "selected" : ""}>${t(`severity${level}`)}</option>`).join("")}</select></label>
      <button class="button button-primary" data-action="verify-severity" data-id="${escape(report.id)}">${t("verifySeverity")}</button>
      <button class="button button-secondary" data-action="show-workorder" data-id="${escape(report.id)}">${t("createWorkOrder")}</button>
    </div>
    <form class="workorder-inline" data-workorder-form="${escape(report.id)}" hidden>
      <label class="field">${t("assignWorker")}<input name="worker" required></label>
      <label class="field">${t("dueDate")}<input name="due" type="date" required></label>
      <label class="field">${t("workInstructions")}<textarea name="instructions" required></textarea></label>
      <button class="button button-primary" type="submit" data-save-workorder="${escape(report.id)}">${t("createWorkOrder")}</button>
    </form>
  </article>`).join("")}</div>` : emptyState(t("noReviewReports"), t("supervisorDataScope"));
  const demoNotice = `<p class="notice notice-warning">${t("supervisorDataScope")}${demoMode ? ` ${t("demoOnly")}` : ""}</p>`;
  return workspaceShell(language, role, "supervisor/review", `<div class="page-heading"><div><h1>${t("supervisorReview")}</h1><p>${t("supervisorDataScope")}</p></div></div>${demoNotice}${content}`, profile, demoMode);
}

export function workOrdersPage(language, role, profile, workOrders, demoMode) {
  const t = key => translate(key, language);
  const rows = workOrders.length ? `<div class="report-list">${workOrders.map(order => `<article class="history-row">
    <span class="report-icon">${icon("briefcase", 18)}</span><span class="report-summary"><strong>${escape(order.id)}</strong><small>${t("linkedReport")}: ${escape(order.reportId)} · ${escape(order.assignedWorker)}</small><small>${t("dueDate")}: ${escape(order.dueDate)}</small><small>${escape(order.instructions)}</small></span><span class="status-chip">${t(statusKey(order.status))}</span>
  </article>`).join("")}</div>` : emptyState(t("noWorkOrders"), t("workOrdersUnavailable"));
  return workspaceShell(language, role, "work-orders", `<div class="page-heading"><div><h1>${t("workOrders")}</h1><p>${t("workOrderDescription")}</p></div></div>${demoMode ? `<p class="notice notice-info">${t("demoOnly")}</p>` : ""}${rows}`, profile, demoMode);
}

export function contractorFeaturePage(language, role, profile, demoMode, feature) {
  const t = key => translate(key, language);
  const title = feature === "projects" ? t("projectsTitle") : t("teamTitle");
  return workspaceShell(language, role, feature, `<div class="page-heading"><div><h1>${title}</h1><p>${t("organizationPrivate")}</p></div></div>
  <section class="project-overview"><div class="overline">${t("featureUnavailable")}</div><h2>${t("contractorProjectTitle")}</h2><p>${t("contractorSecurityNote")}</p>
    <div class="notice notice-warning">${t("featureUnavailable")}</div>
  </section>${demoMode ? `<p class="scope-note">${t("demoOnly")}</p>` : ""}`, profile, demoMode);
}
