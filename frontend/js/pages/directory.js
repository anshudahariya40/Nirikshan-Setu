import { workspaceShell } from "../components/workspace-shell.js";
import { emptyState } from "../components/feedback.js";
import { translate } from "../services/app-state.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
const safeHttpUrl = value => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
};
export const authorityRecords = Object.freeze([]);

export function directoryPage(language, role, profile, demoMode, filters = {}) {
  const t = key => translate(key, language);
  const records = authorityRecords.filter(record =>
    record.verificationStatus === "verified" && record.officialEmail &&
    (!filters.state || record.state.toLowerCase().includes(filters.state.toLowerCase())) &&
    (!filters.city || record.city.toLowerCase().includes(filters.city.toLowerCase())) &&
    (!filters.municipality || (record.municipality || "").toLowerCase().includes(filters.municipality.toLowerCase())) &&
    (!filters.department || record.department.toLowerCase().includes(filters.department.toLowerCase()))
  );
  const result = records.length
    ? records.map(record => {
    const website = safeHttpUrl(record.officialWebsite);
    const source = safeHttpUrl(record.sourceUrl);
    return `<article class="directory-record"><dl>
      <div><dt>${t("authorityState")}</dt><dd>${escape(record.state)}</dd></div><div><dt>${t("authorityCity")}</dt><dd>${escape(record.city)}</dd></div>
      <div><dt>${t("authorityMunicipality")}</dt><dd>${escape(record.municipality)}</dd></div>
      <div><dt>${t("authorityDepartment")}</dt><dd>${escape(record.department)}</dd></div><div><dt>${t("authorityName")}</dt><dd>${escape(record.authorityName)}</dd></div>
      <div><dt>${t("authorityEmail")}</dt><dd>${escape(record.officialEmail)}</dd></div><div><dt>${t("authorityStatus")}</dt><dd>${t("verified")}</dd></div>
      <div><dt>${t("lastVerified")}</dt><dd>${escape(record.lastVerified)}</dd></div>
    </dl>${website ? `<a href="${escape(website)}" target="_blank" rel="noopener noreferrer">${t("authorityWebsite")}</a>` : ""}
    ${source ? `<p>${t("sourceUrl")}: <a href="${escape(source)}" target="_blank" rel="noopener noreferrer">${escape(record.sourceUrl)}</a></p>` : ""}
    <a href="mailto:${encodeURIComponent(record.officialEmail)}?subject=${encodeURIComponent(record.authorityName)}">${t("emailCompose")}</a></article>`;
    }).join("")
    : emptyState(t("notVerified"), t("directoryUnavailable"));
  const citizenContext = role === "citizen" ? `<section class="citizen-directory-context"><img src="./assets/images/citizen-service-centre.svg" alt="" loading="lazy"><div><span class="overline">${language === "hi" ? "नगरपालिका सेवाएँ" : "MUNICIPAL SERVICES"}</span><h2>${t("directoryTitle")}</h2><p>${t("directoryLead")}</p><span class="citizen-directory-location">${language === "hi" ? "आपकी प्रोफ़ाइल का क्षेत्र" : "Location from your profile"}: ${escape([profile?.city, profile?.district].filter(Boolean).join(", ") || t("notProvided"))}</span></div></section>` : "";
  const pageHeading = citizenContext || `<div class="page-heading"><div><h1>${t("directoryTitle")}</h1><p>${t("directoryLead")}</p></div></div>`;
  const content = `${pageHeading}
    <form class="directory-filters" id="directory-search">
      <label class="field">${t("authorityState")}<input name="state" value="${escape(filters.state)}"></label>
      <label class="field">${t("authorityCity")}<input name="city" value="${escape(filters.city)}"></label>
      <label class="field">${t("authorityMunicipality")}<input name="municipality" value="${escape(filters.municipality)}"></label>
      <label class="field">${t("authorityDepartment")}<input name="department" value="${escape(filters.department)}"></label>
      <button class="button button-secondary" type="submit">${t("searchDirectory")}</button>
    </form>
    <p class="notice notice-warning">${t("mailtoUnavailable")}</p>${result}`;
  return workspaceShell(language, role, "directory", content, profile, demoMode);
}
