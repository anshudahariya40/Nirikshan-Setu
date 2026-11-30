import { appHeader } from "../components/app-header.js";
import { translate } from "../services/app-state.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[character]));

const roleLabels = {
  inspector: "roleEntryInspector",
  supervisor: "roleSupervisor",
  worker: "workerRole",
  municipal_officer: "roleEntryOfficer"
};
const fieldLabels = {
  organizationType: "fieldOrganizationType",
  organization: "fieldOrganization",
  department: "fieldDepartment",
  employeeId: "uiRegEmployeeId",
  specialization: "uiRegSpecialization",
  supervisorId: "uiRegSupervisorId",
  workerId: "uiRegWorkerId",
  workCategory: "uiRegWorkCategory",
  municipalCorporation: "uiRegCorporation",
  designation: "uiRegDesignation",
  officerId: "uiRegOfficerId"
};

export function adminRoleRequestsPage(language, requests, { loading = false, error = "" } = {}) {
  const t = key => translate(key, language);
  const content = loading
    ? `<p class="notice notice-info" role="status">${t("adminRoleRequestsLoading")}</p>`
    : error
      ? `<p class="notice notice-error" role="alert">${t(error === "ADMIN_OTP_REQUIRED" ? "adminOtpRequired" : "adminRoleRequestsError")}</p>`
      : requests.length
        ? `<div class="role-request-list">${requests.map(request => `<article class="auth-card role-request-card">
          <h2>${escape(request.applicant.name)} — ${t(roleLabels[request.requestedRole] || "roleEntryTitle")}</h2>
          <p>${escape(request.applicant.mobile)} · ${escape([request.applicant.city, request.applicant.district].filter(Boolean).join(", "))}</p>
          <dl class="draft-review">${Object.entries(request.details).map(([key, value]) => `<div><dt>${t(fieldLabels[key] || key)}</dt><dd>${escape(value)}</dd></div>`).join("")}</dl>
          <div class="admin-review-actions">
            <button type="button" class="button button-primary" data-action="review-role-request" data-request-id="${escape(request.id)}" data-decision="approved">${t("adminApproveRole")}</button>
            <button type="button" class="button button-secondary" data-action="review-role-request" data-request-id="${escape(request.id)}" data-decision="rejected">${t("adminRejectRole")}</button>
          </div>
        </article>`).join("")}</div>`
        : `<p class="notice notice-info" role="status">${t("adminNoRoleRequests")}</p>`;
  return `<main id="main" class="auth-page premium-auth">
    ${appHeader(language, { role: "citizen", activeRoute: "admin/role-requests" })}
    <section class="auth-card admin-approval-panel">
      <a class="text-link" href="#/home/citizen">${t("backWelcome")}</a>
      <h1>${t("adminRoleRequestsTitle")}</h1>
      <p class="auth-description">${t("adminRoleRequestsDescription")}</p>
      ${content}
    </section>
  </main>`;
}
