import { workspaceShell } from "../components/workspace-shell.js";
import { icon } from "../utils/dom.js";

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const links = [
  ["supervisor/review", "Review Inspection Reports", "Review submitted reports and available site evidence.", "clipboard"],
  ["workspace/supervisor/assign-work", "Assign Work", "Open approved reports and assignment options.", "briefcase"],
  ["workspace/supervisor/team-management", "Team Management", "View connected team and availability data.", "user"],
  ["workspace/supervisor/progress", "Work Progress", "Track connected assignments and updates.", "road"],
  ["supervisor/verify", "Verify Resolution", "Review completed work when verification data is available.", "check"],
  ["workspace/supervisor/analytics", "Reports & Analytics", "Explore available operational summaries.", "clipboard"]
];
const statuses = ["Reported", "Under Review", "Assigned", "In Progress", "Resolved", "Verified"];
const heading = {
  "supervisor/review": "Review Reports", "workspace/supervisor/assign-work": "Assign Work",
  "workspace/supervisor/team-management": "Team Management", "workspace/supervisor/progress": "Work Progress",
  "supervisor/verify": "Verify Resolution", "workspace/supervisor/analytics": "Reports & Analytics"
};
const prompts = {
  "supervisor/review": "Tell me which inspection report to review.", "workspace/supervisor/assign-work": "Tell me who should receive this task.",
  "workspace/supervisor/team-management": "Which team would you like to manage?", "workspace/supervisor/progress": "Which task would you like to track?",
  "supervisor/verify": "Which completed work would you like to verify?", "workspace/supervisor/analytics": "Which report would you like to explore?"
};

function hero(title, prompt, voiceState) {
  return `<section class="supervisor-voice-hero"><span class="supervisor-voice-state" data-workspace-voice-state="${esc(voiceState)}" role="status">Voice assistant · ${esc(voiceState === "ready" ? "Ready" : voiceState)}</span><div class="supervisor-mic" data-voice-state="${esc(voiceState)}"><span class="supervisor-ring"></span><span class="supervisor-ring supervisor-ring-outer"></span><span class="supervisor-wave" aria-hidden="true">${Array.from({length:9},()=>"<i></i>").join("")}</span><button type="button" data-action="listen-public-voice" aria-label="Start voice assistant">${icon("mic", 35)}</button></div><h1>${esc(title === "Dashboard" ? "Which report would you like to review?" : prompt)}</h1><p>Use voice or choose an action below.</p></section>`;
}

function empty(title, description) {
  return `<div class="supervisor-empty" role="status"><span>${icon("clipboard",22)}</span><div><strong>${esc(title)}</strong><p>${esc(description)}</p></div></div>`;
}

function reportRows(reports) {
  if (!reports.length) return empty("No reports available", "Inspection reports will appear here when they are available in this workspace.");
  return `<div class="supervisor-records">${reports.map(report => `<article class="supervisor-record"><div><span class="supervisor-badge">${esc(report.id || "Report")}</span><span class="supervisor-badge">${esc(report.severity || "Severity unavailable")}</span><span class="supervisor-badge">${esc(report.status || "Status unavailable")}</span></div><h2>${esc(report.issue || report.category || "Inspection report")}</h2><p>${esc(report.location || "Location unavailable")}</p><p>${esc(report.description || "No description provided.")}</p><a class="button button-secondary" href="#/supervisor/review">Open review queue ${icon("arrow",16)}</a></article>`).join("")}</div>`;
}

function progressCards(workOrders, reports) {
  if (!workOrders.length) return empty("No assigned work available", "Assignments and progress updates will appear here when connected work records are available.");
  return `<div class="supervisor-records">${workOrders.map(order => { const report = reports.find(item => item.id === order.reportId); const stage = statuses.indexOf(order.status || "Assigned"); return `<article class="supervisor-record"><span class="supervisor-badge">${esc(order.status || "Status unavailable")}</span><h2>${esc(report?.issue || order.instructions || "Assigned task")}</h2><p>${esc(report?.location || "Location unavailable")} · ${esc(order.dueDate || "Due date unavailable")}</p><div class="supervisor-progress">${["Inspected","Assigned","Verified"].map((label,index)=>`<span class="${stage >= [1,3,5][index] ? "is-done" : ""}">${label}</span>`).join("")}</div></article>`; }).join("")}</div>`;
}

export function supervisorPage(language, role, profile, route, reports = [], workOrders = [], demoMode = false, voiceState = "ready", voiceMessage = "", settings = {}) {
  const title = heading[route] || "Dashboard";
  let content;
  if (route === "home/supervisor") {
    const cards = links.map(([href,label,description,glyph])=>`<a class="supervisor-action-card" href="#/${href}"><span>${icon(glyph,21)}</span><div><strong>${label}</strong><p>${description}</p></div>${icon("arrow",17)}</a>`).join("");
    const stats = statuses.slice(0,4).map(status=>[status,reports.filter(report=>report.status===status).length]);
    content = `${hero("Dashboard", "", voiceState)}<div class="supervisor-action-grid">${cards}</div><section class="supervisor-section"><header><div><span class="overline">WORK STATUS</span><h2>Work-status overview</h2></div><a class="text-link" href="#/workspace/supervisor/progress">View progress ${icon("arrow",15)}</a></header><div class="supervisor-stat-grid">${stats.map(([label,count])=>`<div class="supervisor-stat"><strong>${count}</strong><span>${label}</span></div>`).join("")}</div>${progressCards(workOrders,reports)}</section>`;
  } else {
    const intro = hero(title, prompts[route] || "Which report would you like to review?", voiceState);
    const pageContent = route === "supervisor/review" || route === "supervisor/verify" ? reportRows(reports.filter(report => route === "supervisor/verify" ? ["Resolved","Verified"].includes(report.status) : true))
      : route === "workspace/supervisor/progress" ? progressCards(workOrders,reports)
      : route === "workspace/supervisor/assign-work" ? (reports.some(report=>["Approved","Under Review"].includes(report.status)) ? reportRows(reports.filter(report=>["Approved","Under Review"].includes(report.status))) : empty("No approved reports to assign", "Reports eligible for assignment will appear here when available."))
      : empty(title === "Team Management" ? "Team directory unavailable" : "No analytics available", title === "Team Management" ? "Connected departments, crews and availability will appear here when the directory service is available." : "Verified operational summaries will appear here when reporting data is available.");
    content = `${intro}<header class="supervisor-page-heading"><div><span class="overline">SUPERVISOR WORKSPACE</span><h1>${title}</h1><p>Records shown here are limited to data available in this workspace.</p></div>${route === "workspace/supervisor/assign-work" ? '<a class="button button-secondary" href="#/supervisor/review">Back to reports</a>' : ""}</header>${pageContent}`;
  }
  return workspaceShell(language, role, route, content, profile, demoMode, voiceState, voiceMessage, settings);
}
