import { workspaceShell } from "../components/workspace-shell.js";
import { civicMicrophone } from "../components/civic-presentation.js";
import { icon } from "../utils/dom.js";

const ROOT = "workspace/municipal_officer/";
const pages = {
  "home/municipal_officer": ["Municipal Officer Dashboard", "Review civic reports and follow verified field work."],
  [`${ROOT}citizen-complaints`]: ["Citizen Complaints", "Review reports available in this account and open their details."],
  [`${ROOT}complaint-review`]: ["Complaint Review", "Review the selected report and its available evidence."],
  [`${ROOT}departments`]: ["Department Management", "Department records appear when an authorized directory is available."],
  [`${ROOT}inspection-reports`]: ["Inspection Reports", "Inspection records available in this account."],
  [`${ROOT}task-allocation`]: ["Task Allocation", "Work records available for this account."],
  [`${ROOT}resolution-tracking`]: ["Resolution Tracking", "Follow report status and available completion details."],
  [`${ROOT}analytics`]: ["Reports & Analytics", "Summary counts based on records available in this account."]
};
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
const link = (route, label, cls = "") => `<a class="municipal-link ${cls}" href="#/${route}">${label}</a>`;
const empty = message => `<div class="municipal-empty" role="status"><span aria-hidden="true">${icon("clipboard", 24)}</span><p>${esc(message)}</p></div>`;
const date = value => value ? esc(new Date(value).toLocaleDateString()) : "";
function reportCard(report, kind = "complaint") {
  const destination = `${ROOT}citizen-complaints?view=review&id=${encodeURIComponent(report.id)}`;
  const title = report.issue || report.assetName || report.category || "Report";
  return `<article class="municipal-card"><div class="municipal-card-meta"><span>${esc(report.category || (kind === "inspection" ? "Inspection" : "Report"))}</span><span>${esc(report.status || "")}</span></div><h3>${esc(title)}</h3><p>${esc(report.location || "")}</p><p>${esc(report.description || "")}</p>${report.createdAt ? `<small>${date(report.createdAt)}</small>` : ""}<div class="municipal-actions">${link(destination, "Review details", "primary")}</div></article>`;
}
function metric(label, value) { return `<article class="municipal-metric"><span>${esc(label)}</span><strong>${value}</strong></article>`; }

export function municipalOfficerPage(language, route, profile, demoMode, reports = [], workOrders = [], voiceState = "ready", voiceMessage = "", settings = {}) {
  const query = new URLSearchParams(location.hash.split("?")[1] || "");
  if (route === `${ROOT}citizen-complaints` && query.get("view") === "review") route = `${ROOT}complaint-review`;
  const [title, description] = pages[route] || pages["home/municipal_officer"];
  const records = Array.isArray(reports) ? reports : [];
  const orders = Array.isArray(workOrders) ? workOrders : [];
  const complaints = records.filter(item => item.type === "complaint");
  const inspections = records.filter(item => item.type === "inspection");
  const selectedId = query.get("id");
  const selected = records.find(item => item.id === selectedId);
  let body = "";

  if (route === "home/municipal_officer") {
    const pending = records.filter(item => !/verified|closed|complete/i.test(item.status || "")).length;
    body = `<section class="municipal-metrics">${metric("Available reports", records.length)}${metric("Pending review", pending)}${metric("Inspection reports", inspections.length)}${metric("Available work orders", orders.length)}</section>
      <section class="municipal-section"><header><div><h2>Pending actions</h2><p>Open a record to review its available details.</p></div>${link(`${ROOT}citizen-complaints`, "Open complaints")}</header>${complaints.length ? `<div class="municipal-grid">${complaints.slice(0,3).map(item => reportCard(item)).join("")}</div>` : empty("No complaint records are available in this account yet.")}</section>
      <section class="municipal-section"><header><div><h2>Municipal workspace</h2><p>Navigate to a service area.</p></div></header><div class="municipal-quick-links">${Object.entries(pages).filter(([path]) => path !== "home/municipal_officer").map(([path,[label]]) => link(path,label)).join("")}${link("directory","Municipal Directory")}${link("settings","Settings")}</div></section>`;
  } else if (route === `${ROOT}citizen-complaints`) {
    body = `<section class="municipal-section"><header><div><h2>Complaint inbox</h2><p>${complaints.length} available ${complaints.length === 1 ? "record" : "records"}</p></div></header>${complaints.length ? `<div class="municipal-grid">${complaints.map(item => reportCard(item)).join("")}</div>` : empty("No complaint records are available in this account yet.")}</section>`;
  } else if (route === `${ROOT}complaint-review`) {
    body = selected ? `<div class="municipal-review-layout"><article class="municipal-card municipal-detail"><div class="municipal-card-meta"><span>${esc(selected.category || "Report")}</span><span>${esc(selected.status || "")}</span></div><h2>${esc(selected.issue || selected.assetName || "Report")}</h2><p>${esc(selected.location || "")}</p><p>${esc(selected.description || "")}</p>${selected.createdAt ? `<p>Submitted ${date(selected.createdAt)}</p>` : ""}${selected.evidence?.length ? `<h3>Evidence</h3><div class="municipal-evidence">${selected.evidence.map((item,index) => item.dataUrl ? `<img src="${esc(item.dataUrl)}" alt="${esc(item.name || `Evidence ${index+1}`)}">` : `<span>${esc(item.name || "Evidence file")}</span>`).join("")}</div>` : empty("No evidence is attached to this report.")}${link(`${ROOT}citizen-complaints`, "Back to complaints")}</article><aside class="municipal-card"><h2>Progress</h2><p>${esc(selected.status || "Status unavailable")}</p><p>Department assignment and correction actions require a connected authorized service.</p>${link(`${ROOT}departments`, "Departments")}${link(`${ROOT}task-allocation`, "Task allocation")}</aside></div>` : `<section class="municipal-section"><h2>Choose a complaint to review</h2>${complaints.length ? `<div class="municipal-grid">${complaints.map(item => reportCard(item)).join("")}</div>` : empty("No complaint records are available in this account yet.")}${link(`${ROOT}citizen-complaints`, "Back to complaints")}</section>`;
  } else if (route === `${ROOT}departments`) {
    body = `<section class="municipal-section"><h2>Departments</h2>${empty("Verified department, resource, and routing information is not connected yet.")}</section>`;
  } else if (route === `${ROOT}inspection-reports`) {
    body = `<section class="municipal-section"><header><div><h2>Submitted inspection reports</h2><p>${inspections.length} available ${inspections.length === 1 ? "record" : "records"}</p></div></header>${inspections.length ? `<div class="municipal-grid">${inspections.map(item => reportCard(item,"inspection")).join("")}</div>` : empty("No inspection reports are available in this account yet.")}</section>`;
  } else if (route === `${ROOT}task-allocation`) {
    body = `<section class="municipal-section"><h2>Available work orders</h2>${orders.length ? `<div class="municipal-grid">${orders.map(order => `<article class="municipal-card"><h3>${esc(order.title || order.issue || "Work order")}</h3><p>${esc(order.status || "")}</p>${order.reportId ? link(`${ROOT}citizen-complaints?view=review&id=${encodeURIComponent(order.reportId)}`,"View report") : ""}</article>`).join("")}</div>` : empty("No authorized work orders or field crew records are available for allocation.")}</section>`;
  } else if (route === `${ROOT}resolution-tracking`) {
    const resolved = records.filter(item => /verified|closed|complete|resolved/i.test(item.status || ""));
    body = `<section class="municipal-section"><header><div><h2>Resolution records</h2><p>${resolved.length} completed or verified reports</p></div></header>${resolved.length ? `<div class="municipal-grid">${resolved.map(item => reportCard(item)).join("")}</div>` : empty("No completed or verified reports are available in this account yet.")}</section>`;
  } else {
    const statuses = [...new Set(records.map(item => item.status).filter(Boolean))];
    body = `<section class="municipal-metrics">${metric("Available reports",records.length)}${metric("Complaints",complaints.length)}${metric("Inspections",inspections.length)}${metric("Work orders",orders.length)}</section><section class="municipal-section"><h2>Report status</h2>${statuses.length ? `<div class="municipal-quick-links">${statuses.map(status => metric(status,records.filter(item => item.status === status).length)).join("")}</div>` : empty("Analytics will appear when account records are available.")}</section>`;
  }

  const hero = `<section class="municipal-hero civic-hero" data-voice-state="${esc(voiceState)}"><span class="municipal-hero-status">Municipal Officer Workspace</span>${civicMicrophone(language,{interactive:false,label:"Municipal officer voice assistant"})}<h1>${esc(title)}</h1><p>${esc(description)}</p></section>`;
  const content = `<div class="municipal-dashboard civic-home">${hero}<header class="municipal-page-heading"><div><span class="overline">MUNICIPAL OFFICER</span><h1>${esc(title)}</h1><p>${esc(description)}</p></div></header>${body}</div>`;
  return workspaceShell(language,"municipal_officer",route,content,profile,demoMode,voiceState,voiceMessage,settings);
}
