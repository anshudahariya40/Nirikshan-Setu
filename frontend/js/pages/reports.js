import { workspaceShell } from "../components/workspace-shell.js";
import { emptyState } from "../components/feedback.js";
import { translate } from "../services/app-state.js";
import { infrastructureCategories } from "../services/report-schema.js";
import { icon } from "../utils/dom.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const categoryKey = category => ({
  Roads: "categoryRoads", Streetlights: "categoryStreetlights", "Water supply": "categoryWater",
  Drainage: "categoryDrainage", "Waste management": "categoryWaste", "Public sanitation": "categorySanitation",
  "Public buildings": "categoryBuildings", Other: "categoryOther"
}[category] || category);
const severityKey = severity => `severity${severity}`;
const statusKey = status => ({
  Reported: "statusReported", "Under Review": "statusUnderReview", Assigned: "statusAssigned",
  "In Progress": "statusInProgress", Resolved: "statusResolved", Verified: "statusVerified"
}[status] || status);
const fieldError = (key, errors, language) => errors[key] ? `<small class="field-error" role="alert">${translate("requiredField", language)}</small>` : "";

function reportField(language, label, key, report, { required = false, multiline = false, type = "text", error = false } = {}) {
  const t = value => translate(value, language);
  const id = `report-${key}`;
  const labelText = t(label);
  const control = multiline
    ? `<textarea id="${id}" data-report-field="${key}" ${required ? "required" : ""}>${escape(report[key])}</textarea>`
    : `<input id="${id}" data-report-field="${key}" type="${type}" value="${escape(report[key])}" ${required ? "required" : ""}>`;
  return `<label class="field" for="${id}">${labelText}${required ? '<span aria-hidden="true"> *</span>' : ""}${control}${error ? fieldError(key, { [key]: true }, language) : ""}</label>`;
}

function categorySelect(language, report, errors) {
  return `<label class="field" for="report-category">${translate("reportCategory", language)}<span aria-hidden="true"> *</span>
    <select id="report-category" data-report-field="category" required>
      <option value="">${translate("selectOption", language)}</option>
      ${infrastructureCategories.map(category => `<option value="${category}" ${report.category === category ? "selected" : ""}>${translate(categoryKey(category), language)}</option>`).join("")}
    </select>${fieldError("category", errors, language)}</label>`;
}

function severitySelect(language, report) {
  const levels = ["Low", "Medium", "High", "Critical"];
  return `<label class="field" for="report-severity">${translate("reportSeverity", language)}
    <select id="report-severity" data-report-field="severity">${levels.map(level => `<option value="${level}" ${report.severity === level ? "selected" : ""}>${translate(severityKey(level), language)}</option>`).join("")}</select></label>`;
}

function evidenceList(language, report, removable = true) {
  const t = key => translate(key, language);
  if (!report.evidence?.length) return `<p class="field-hint">${t("emptyEvidence")}</p>`;
  return `<div class="evidence-grid">${report.evidence.map((photo, index) => `<figure class="evidence-item">
    <img src="${escape(photo.dataUrl)}" alt="${escape(photo.name || `${t("reportEvidence")} ${index + 1}`)}">
    <figcaption>${escape(photo.name || `${t("reportEvidence")} ${index + 1}`)}</figcaption>
    ${removable ? `<button class="button button-quiet" type="button" data-remove-photo="${index}">${t("removePhoto")}</button>` : ""}
  </figure>`).join("")}</div>`;
}

export function reportEditorPage(language, role, report, {
  demo = false, walkthrough = false, voiceState = "ready", voiceMessage = "", errors = {}
} = {}) {
  const t = key => translate(key, language);
  const title = role === "citizen" ? t("complaintTitle") : role === "inspector" ? t("inspectionTitle") : t("reportTitle");
  return workspaceShell(language, role, "report/new", `<div class="page-heading">
    <div><a class="text-link" href="#/home/${role}">${icon("arrowLeft", 16)}${t("back")}</a><h1>${title}</h1><p>${t("reportLead")}</p></div>
    ${demo ? `<span class="status-chip">${t("parserLabel")}</span>` : ""}
  </div>
  ${demo ? `<div class="notice notice-info">${t("demoOnly")}</div>` : ""}
  ${walkthrough ? `<ol class="walkthrough-steps walkthrough-inline"><li>${t("guidedStepOne")}</li><li>${t("guidedStepTwo")}</li><li>${t("guidedStepThree")}</li></ol>` : ""}
  <div class="report-editor-layout">
    <section class="form-panel">
      <div class="form-panel-heading"><h2>${t("reportTitle")}</h2><span class="required-note">* ${t("requiredField")}</span></div>
      <form id="report-form" novalidate>
        <div class="form-grid">
          ${categorySelect(language, report, errors)}
          ${role === "inspector" ? `
            <label class="field" for="report-assetName">Asset name<input id="report-assetName" data-report-field="assetName" value="${escape(report.assetName)}" autocomplete="off"></label>
            <label class="field" for="report-assetId">Asset ID (if available)<input id="report-assetId" data-report-field="assetId" value="${escape(report.assetId)}" autocomplete="off"></label>
            <label class="field" for="report-inspectionDate">Inspection date and time<input id="report-inspectionDate" data-report-field="inspectionDate" type="datetime-local" value="${escape(String(report.inspectionDate || "").slice(0,16))}"></label>
            <label class="field" for="report-state">State<input id="report-state" data-report-field="state" value="${escape(report.state)}"></label>
            <label class="field" for="report-district">District<input id="report-district" data-report-field="district" value="${escape(report.district)}"></label>
            <label class="field" for="report-city">City<input id="report-city" data-report-field="city" value="${escape(report.city)}"></label>
            <label class="field" for="report-locality">Locality or ward<input id="report-locality" data-report-field="locality" value="${escape(report.locality)}"></label>
          ` : ""}
          ${reportField(language, "reportIssue", "issue", report, { required: true, error: errors.issue })}
          ${reportField(language, "reportLocation", "location", report, { required: true, error: errors.location })}
          ${reportField(language, "reportLandmark", "landmark", report)}
          ${reportField(language, "reportDescription", "description", report, { required: true, multiline: true, error: errors.description })}
          ${role === "inspector" ? `
            <label class="field" for="report-measurements">Measurements and units<input id="report-measurements" data-report-field="measurements" value="${escape(report.measurements)}" placeholder="Enter only observed measurements"></label>
            <label class="field" for="report-gpsCoordinates">GPS coordinates (optional)<input id="report-gpsCoordinates" data-report-field="gpsCoordinates" value="${escape(report.gpsCoordinates)}" placeholder="Use location only with permission"></label>
          ` : ""}
          ${reportField(language, "reportSafety", "safetyObservation", report, { multiline: true })}
          ${severitySelect(language, report)}
          ${reportField(language, "reportAction", "recommendedAction", report, { multiline: true })}
          ${role === "inspector" ? `<label class="field" for="report-additionalNotes">Additional inspector notes<textarea id="report-additionalNotes" data-report-field="additionalNotes">${escape(report.additionalNotes)}</textarea></label>` : ""}
        </div>
        ${role === "inspector" ? `<p class="scope-note">Unknown asset details, measurements and coordinates should remain blank until confirmed. Review all voice or AI suggestions before saving.</p>` : ""}
        <p class="form-error" id="report-errors" role="alert">${Object.keys(errors).length ? t("reportValidation") : ""}</p>
        <fieldset class="evidence-fieldset"><legend>${t("reportEvidence")}</legend>
          <label class="button button-secondary file-button" for="report-photos">${icon("camera", 18)}${t("addPhoto")}</label>
          <input class="visually-hidden" type="file" id="report-photos" accept="image/*" multiple>
          ${evidenceList(language, report)}
        </fieldset>
        ${role === "citizen" || role === "inspector" ? `<div class="location-tools"><button class="button button-secondary" type="button" data-action="geolocate">${icon("pin", 18)}${t("useLocation")}</button><span id="geolocation-status" role="status">${report.coordinates ? escape(report.coordinates.label) : t("geolocationOptional")}</span></div>` : ""}
        <div class="button-row">
          <button class="button button-secondary" type="button" data-action="save-report-draft">${t("saveDraftAction")}</button>
          <button class="button button-primary" type="submit">${t("reviewReport")}${icon("arrow", 18)}</button>
        </div>
      </form>
    </section>
    <aside class="report-voice-panel">
      <div class="voice-state-line"><span class="status-indicator" data-state="${escape(voiceState)}" role="status" aria-live="polite">${t(({
        "network-error": "voiceState_networkError", "no-speech": "voiceState_noSpeech", "manual-fallback": "voiceState_manualFallback"
      })[voiceState] || `voiceState_${voiceState}`)}</span></div>
      <h2>${t("voiceAction")}</h2><p>${t("reportQuestion")}</p>
      <p class="transcription" id="voice-transcript" aria-live="polite">${escape(voiceMessage)}</p>
      <div class="voice-controls">
        <button class="button button-primary" type="button" data-action="speak-report">${t("voiceAction")}</button>
        <button class="button button-secondary" type="button" data-action="repeat-report">${t("repeatPrompt")}</button>
        <button class="button button-quiet" type="button" data-action="pause-voice">${t("pauseVoice")}</button>
        <button class="button button-secondary" type="button" data-action="resume-voice">${t("resumeVoice")}</button>
        <button class="button button-quiet" type="button" data-action="stop-voice">${t("stopVoice")}</button>
      </div>
      ${demo ? `<p class="scope-note">${t("parserLabel")}</p>` : ""}
    </aside>
  </div>`);
}

function reportDetails(language, report) {
  const t = key => translate(key, language);
  const category = t(categoryKey(report.category));
  const fields = [
    ["reportId", report.id], ["reporter", report.inspectorName || report.reporterName],
    ["organization", report.organization], ["reportDate", new Date(report.createdAt || report.inspectionDate).toLocaleString(language === "hi" ? "hi-IN" : "en-IN")],
    ["reportCategory", category], ["reportIssue", report.issue], ["reportLocation", report.location],
    ["reportLandmark", report.landmark], ["reportDescription", report.description], ["reportSafety", report.safetyObservation],
    ["reportSeverity", report.severity ? `${t(severityKey(report.severity))} · ${t("suggestedNotVerified")}` : ""],
    ["verifiedSeverity", report.severityVerified ? t(severityKey(report.verifiedSeverity)) : ""],
    ["reportAction", report.recommendedAction], ["verification", report.severityVerified ? t("supervisorVerified") : t("verificationNotDone")]
  ].filter(([, value]) => value);
  return `<dl class="report-detail-list">${fields.map(([label, value]) => `<div><dt>${t(label)}</dt><dd>${escape(value)}</dd></div>`).join("")}</dl>`;
}

export function reportReviewPage(language, role, report, { demo = false, walkthrough = false } = {}) {
  const t = key => translate(key, language);
  const severity = report.severity || "Medium";
  return workspaceShell(language, role, "report/review", `<div class="page-heading"><div><a class="text-link" href="#/report/new">${icon("arrowLeft", 16)}${t("editReport")}</a><h1>${t("reportReviewTitle")}</h1><p>${t("reportReviewLead")}</p></div></div>
  ${(demo) ? `<div class="notice notice-info">${t("demoOnly")}</div>` : ""}
  <div class="report-review-layout"><section class="form-panel">
    <div class="form-panel-heading"><h2>${report.type === "complaint" ? t("complaintTitle") : t("inspectionTitle")}</h2><span class="severity-pill severity-${severity.toLowerCase()}">${t(severityKey(severity))}</span></div>
    <p class="scope-note">${t("suggestedNotVerified")}</p>${reportDetails(language, report)}
    <section class="review-evidence"><h3>${t("reportEvidence")}</h3>${evidenceList(language, report, false)}</section>
  </section>
  <aside class="confirmation-panel"><span class="overline">${t("confirmationTitle")}</span><h2>${t("reviewReport")}</h2><p>${t("reportReviewLead")}</p>
    <p class="notice notice-warning">${t("userGenerated")}</p>
    <div class="button-stack">
      <button class="button button-primary" type="button" data-action="confirm-report">${t("confirmSaveReport")}</button>
      <button class="button button-secondary" type="button" data-action="read-report">${t("readBack")}</button>
      <button class="button button-quiet" type="button" data-action="edit-report">${t("editReport")}</button>
    </div>
  </aside></div>`);
}

export function reportViewPage(language, role, profile, report, demo = false) {
  const t = key => translate(key, language);
  return workspaceShell(language, role, "history", `<div class="page-heading"><a class="text-link" href="#/history">${icon("arrowLeft", 16)}${t("back")}</a><h1>${t("reportId")}: ${escape(report.id)}</h1></div>
  <div class="report-review-layout"><section class="form-panel">${reportDetails(language, report)}
    <section class="review-evidence"><h2>${t("reportEvidence")}</h2>${evidenceList(language, report, false)}</section>
    <p class="notice notice-warning">${t("userGenerated")}</p>
  </section><aside class="confirmation-panel"><span class="status-chip">${t(statusKey(report.status))}</span>
    <h2>${t("reportExportPdf")}</h2><button class="button button-primary" data-action="download-pdf">${t("reportExportPdf")}</button>
    ${demo ? `<p class="scope-note">${t("demoOnly")}</p>` : ""}
  </aside></div>`, profile, demo);
}

export function historyPage(language, role, profile, reports, drafts, draftMode = false, demo = false) {
  const requestedView = new URLSearchParams(location.hash.split("?")[1] || "").get("view");
  if (role === "citizen" && !demo && !draftMode && requestedView === "downloads") {
    return reportsDownloadsPage(language, role, profile, reports, demo);
  }
  const t = key => translate(key, language);
  const tabs = `<div class="segmented-control"><a href="#/history" ${draftMode ? "" : 'aria-current="page"'}>${t("reportsTab")}</a><a href="#/history/drafts" ${draftMode ? 'aria-current="page"' : ""}>${t("draftsTab")}</a></div>`;
  const currentItems = draftMode ? drafts : reports;
  const rows = currentItems.length ? `<div class="report-list">${currentItems.map(item => `<article class="history-row">
    <span class="report-icon">${icon(draftMode ? "file" : "clipboard", 19)}</span>
    <span class="report-summary"><strong>${escape(item.issue || item.category || t(draftMode ? "savedDrafts" : "reportTitle"))}</strong><small>${[item.category, item.location, item.id].filter(Boolean).map(escape).join(" · ") || t("notProvided")}</small>${draftMode && item.description ? `<small>${escape(item.description)}</small>` : ""}${draftMode ? `<small>${escape(item.evidence?.length ? `${item.evidence.length} ${t("reportEvidence")}` : t("emptyEvidence"))}${item.updatedAt ? ` · ${escape(new Date(item.updatedAt).toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" }))}` : ""}</small>` : ""}</span>
    ${draftMode ? `<button class="button button-secondary" data-action="resume-draft" data-id="${escape(item.id)}">${t("resumeDraft")}</button><button class="icon-button" aria-label="${t("deleteDraft")}" data-action="delete-draft" data-id="${escape(item.id)}">${icon("trash", 18)}</button>` : `<span class="status-chip">${t(statusKey(item.status))}</span><button class="button button-secondary" data-action="view-report" data-id="${escape(item.id)}">${t("openReport")}</button>`}
  </article>`).join("")}</div>` : emptyState(t(draftMode ? "noDrafts" : "noReports"), t(draftMode ? "noSavedDrafts" : "reportHistoryEmpty"));
  return workspaceShell(language, role, "history", `<div class="page-heading"><h1>${t("historyTitle")}</h1><p>${t(demo ? "demoOnly" : "localOnlyRecords")}</p></div>${tabs}${rows}`, profile, demo);
}

export function reportsDownloadsPage(language, role, profile, reports = [], demo = false) {
  const t = key => translate(key, language);
  const items = reports.length ? reports.map(report => {
    const date = Date.parse(report.createdAt);
    const submitted = Number.isFinite(date) ? new Date(date).toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
    const evidence = Array.isArray(report.evidence) ? report.evidence.find(item => /^data:image\/(?:png|jpe?g|webp|gif);/i.test(item?.dataUrl || "")) : null;
    const viewRoute = `#/report/view/${demo ? "demo/" : ""}${encodeURIComponent(String(report.id || ""))}`;
    return `<article class="citizen-download-card">
      ${evidence ? `<img class="citizen-download-evidence" src="${escape(evidence.dataUrl)}" alt="${language === "hi" ? "शिकायत का जमा किया गया साक्ष्य" : "Submitted complaint evidence"}" loading="lazy">` : `<span class="citizen-download-placeholder" aria-hidden="true">${icon("file", 24)}</span>`}
      <div class="citizen-download-copy"><span class="overline">${escape(report.id || "")}${submitted ? ` · ${escape(submitted)}` : ""}</span><h2>${escape(report.issue || report.category || t("reportTitle"))}</h2><p>${[report.category, report.location].filter(Boolean).map(escape).join(" · ") || t("notProvided")}</p><span class="status-chip">${t(statusKey(report.status))}</span></div>
      <a class="button button-secondary" href="${viewRoute}">${icon("file", 17)}${language === "hi" ? "रिपोर्ट खोलें" : t("openReport")}</a>
    </article>`;
  }).join("") : emptyState(t("noReports"), t("reportHistoryEmpty"));
  const content = `<header class="citizen-page-heading"><div><span class="overline">${language === "hi" ? "आपकी रिपोर्टें" : "YOUR REPORTS"}</span><h1>${language === "hi" ? "रिपोर्ट और डाउनलोड" : "Reports & Downloads"}</h1><p>${language === "hi" ? "आपकी जमा रिपोर्टें और उनके उपलब्ध डाउनलोड।" : "Open your submitted reports and the exports currently available for them."}</p></div></header>
    <p class="notice notice-info">${t(demo ? "demoOnly" : "localOnlyRecords")}</p>
    <section class="citizen-download-list" aria-label="${language === "hi" ? "आपकी जमा रिपोर्टें" : "Your submitted reports"}">${items}</section>`;
  return workspaceShell(language, role, "history/downloads", content, profile, demo);
}
