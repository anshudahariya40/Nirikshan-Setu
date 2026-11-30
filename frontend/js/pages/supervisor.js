import { workspaceShell } from "../components/workspace-shell.js";
import { icon } from "../utils/dom.js";

const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const copy = {
  en: {
    dashboard: "Dashboard", review: "Review Inspection Reports", assign: "Assign Work", team: "Team Management", progress: "Work Progress", verify: "Verify Resolution", analytics: "Reports & Analytics",
    reviewDescription: "Review submitted reports and available site evidence.", assignDescription: "Open approved reports and assignment options.", teamDescription: "View connected team and availability data.", progressDescription: "Track connected assignments and updates.", verifyDescription: "Review completed work when verification data is available.", analyticsDescription: "Explore available operational summaries.",
    promptReview: "Tell me which inspection report to review.", promptAssign: "Tell me who should receive this task.", promptTeam: "Which team would you like to manage?", promptProgress: "Which task would you like to track?", promptVerify: "Which completed work would you like to verify?", promptAnalytics: "Which report would you like to explore?", promptDashboard: "Which report would you like to review?",
    assistant: "Voice assistant", ready: "Ready", useVoice: "Use voice or choose an action below.", pause: "Pause animation", workStatus: "WORK STATUS", overview: "Work-status overview", viewProgress: "View progress", noReports: "No reports available", reportsEmpty: "Inspection reports will appear here when they are available in this workspace.", openReview: "Open review queue", noAssignments: "No assigned work available", assignmentsEmpty: "Assignments and progress updates will appear here when connected work records are available.", noApproved: "No approved reports to assign", approvedEmpty: "Reports eligible for assignment will appear here when available.", teamUnavailable: "Team directory unavailable", analyticsUnavailable: "No analytics available", teamEmpty: "Connected departments, crews and availability will appear here when the directory service is available.", analyticsEmpty: "Verified operational summaries will appear here when reporting data is available.", workspace: "SUPERVISOR WORKSPACE", records: "Records shown here are limited to data available in this workspace.", backReports: "Back to reports", due: "Due date unavailable", severity: "Severity unavailable", status: "Status unavailable", location: "Location unavailable", report: "Inspection report", noDescription: "No description provided.", instructions: "Records shown here are limited to data available in this workspace.", stages: ["Inspected", "Assigned", "Verified"], stats: ["Reported", "Under Review", "Assigned", "In Progress"]
  },
  hi: {
    dashboard: "डैशबोर्ड", review: "निरीक्षण रिपोर्ट की समीक्षा", assign: "कार्य सौंपें", team: "टीम प्रबंधन", progress: "कार्य प्रगति", verify: "समाधान सत्यापित करें", analytics: "रिपोर्ट और विश्लेषण",
    reviewDescription: "जमा की गई रिपोर्ट और स्थल पर उपलब्ध साक्ष्य देखें।", assignDescription: "स्वीकृत रिपोर्ट और कार्य आवंटन विकल्प खोलें।", teamDescription: "जुड़ी हुई टीम और उसकी उपलब्धता देखें।", progressDescription: "सौंपे गए कार्यों और उनके अपडेट की प्रगति देखें।", verifyDescription: "सत्यापन जानकारी उपलब्ध होने पर पूरे किए गए काम की जाँच करें।", analyticsDescription: "उपलब्ध संचालन सारांश देखें।",
    promptReview: "कौन-सी निरीक्षण रिपोर्ट की समीक्षा करनी है?", promptAssign: "यह कार्य किसे सौंपना है?", promptTeam: "आप किस टीम का प्रबंधन करना चाहते हैं?", promptProgress: "किस कार्य की प्रगति देखनी है?", promptVerify: "कौन-सा पूरा किया गया काम सत्यापित करना है?", promptAnalytics: "आप कौन-सी रिपोर्ट देखना चाहते हैं?", promptDashboard: "आप किस रिपोर्ट की समीक्षा करना चाहते हैं?",
    assistant: "आवाज़ सहायक", ready: "तैयार", useVoice: "आवाज़ से बताएँ या नीचे कोई विकल्प चुनें।", pause: "एनिमेशन रोकें", workStatus: "कार्य की स्थिति", overview: "कार्य की स्थिति का सारांश", viewProgress: "प्रगति देखें", noReports: "कोई रिपोर्ट उपलब्ध नहीं है", reportsEmpty: "इस कार्यक्षेत्र में निरीक्षण रिपोर्ट उपलब्ध होने पर यहाँ दिखाई देंगी।", openReview: "समीक्षा सूची खोलें", noAssignments: "कोई कार्य आवंटित नहीं है", assignmentsEmpty: "कार्य रिकॉर्ड जुड़ने पर आवंटन और प्रगति अपडेट यहाँ दिखाई देंगे।", noApproved: "सौंपने के लिए कोई स्वीकृत रिपोर्ट नहीं", approvedEmpty: "आवंटन योग्य रिपोर्ट उपलब्ध होने पर यहाँ दिखाई देंगी।", teamUnavailable: "टीम निर्देशिका उपलब्ध नहीं है", analyticsUnavailable: "विश्लेषण उपलब्ध नहीं है", teamEmpty: "निर्देशिका सेवा उपलब्ध होने पर जुड़े विभाग, टीमें और उनकी उपलब्धता यहाँ दिखाई देगी।", analyticsEmpty: "सत्यापित रिपोर्टिंग डेटा उपलब्ध होने पर संचालन सारांश यहाँ दिखाई देंगे।", workspace: "पर्यवेक्षक कार्यक्षेत्र", records: "यहाँ केवल इस कार्यक्षेत्र में उपलब्ध रिकॉर्ड दिखाए जाते हैं।", backReports: "रिपोर्ट पर लौटें", due: "अंतिम तिथि उपलब्ध नहीं", severity: "गंभीरता उपलब्ध नहीं", status: "स्थिति उपलब्ध नहीं", location: "स्थान उपलब्ध नहीं", report: "निरीक्षण रिपोर्ट", noDescription: "कोई विवरण नहीं दिया गया।", instructions: "यहाँ केवल इस कार्यक्षेत्र में उपलब्ध रिकॉर्ड दिखाए जाते हैं।", stages: ["निरीक्षण", "सौंपा गया", "सत्यापित"], stats: ["दर्ज", "समीक्षा में", "सौंपा गया", "कार्य जारी"]
  }
};

const statuses = ["Reported", "Under Review", "Assigned", "In Progress", "Resolved", "Verified"];
const routeCopy = {
  "supervisor/review": ["review", "promptReview"],
  "workspace/supervisor/assign-work": ["assign", "promptAssign"],
  "workspace/supervisor/team-management": ["team", "promptTeam"],
  "workspace/supervisor/progress": ["progress", "promptProgress"],
  "supervisor/verify": ["verify", "promptVerify"],
  "workspace/supervisor/analytics": ["analytics", "promptAnalytics"]
};

function hero(text, title, prompt, voiceState, language) {
  const voiceStatus = voiceState === "ready" ? text.ready : voiceState;
  return `<section class="supervisor-voice-hero"><span class="supervisor-voice-state" data-workspace-voice-state="${esc(voiceState)}" role="status">${text.assistant} · ${esc(voiceStatus)}</span><div class="supervisor-mic" data-voice-state="${esc(voiceState)}"><span class="supervisor-ring"></span><span class="supervisor-ring supervisor-ring-outer"></span><span class="supervisor-wave" aria-hidden="true">${Array.from({length:9},()=>"<i></i>").join("")}</span><button type="button" data-action="listen-public-voice" aria-label="${language === "hi" ? "आवाज़ सहायक शुरू करें" : "Start voice assistant"}">${icon("mic", 35)}</button></div><h1>${esc(title === text.dashboard ? text.promptDashboard : prompt)}</h1><p>${text.useVoice}</p></section>`;
}

function empty(text, title, description) {
  return `<div class="supervisor-empty" role="status"><span>${icon("clipboard",22)}</span><div><strong>${esc(title)}</strong><p>${esc(description)}</p></div></div>`;
}

function reportRows(text, language, reports) {
  if (!reports.length) return empty(text, text.noReports, text.reportsEmpty);
  return `<div class="supervisor-records">${reports.map(report => `<article class="supervisor-record"><div><span class="supervisor-badge">${esc(report.id || text.report)}</span><span class="supervisor-badge">${esc(report.severity || text.severity)}</span><span class="supervisor-badge">${esc(report.status || text.status)}</span></div><h2>${esc(report.issue || report.category || text.report)}</h2><p>${esc(report.location || text.location)}</p><p>${esc(report.description || text.noDescription)}</p><a class="button button-secondary" href="#/supervisor/review">${text.openReview} ${icon("arrow",16)}</a></article>`).join("")}</div>`;
}

function progressCards(text, language, workOrders, reports) {
  if (!workOrders.length) return empty(text, text.noAssignments, text.assignmentsEmpty);
  return `<div class="supervisor-records">${workOrders.map(order => { const report = reports.find(item => item.id === order.reportId); const stage = statuses.indexOf(order.status || "Assigned"); return `<article class="supervisor-record"><span class="supervisor-badge">${esc(order.status || text.status)}</span><h2>${esc(report?.issue || order.instructions || text.report)}</h2><p>${esc(report?.location || text.location)} · ${esc(order.dueDate || text.due)}</p><div class="supervisor-progress">${text.stages.map((label,index)=>`<span class="${stage >= [1,3,5][index] ? "is-done" : ""}">${label}</span>`).join("")}</div></article>`; }).join("")}</div>`;
}

export function supervisorPage(language, role, profile, route, reports = [], workOrders = [], demoMode = false, voiceState = "ready", voiceMessage = "", settings = {}) {
  const hi = language === "hi";
  const text = hi ? copy.hi : copy.en;
  const titleKey = routeCopy[route]?.[0];
  const title = titleKey ? text[titleKey] : text.dashboard;
  let content;
  if (route === "home/supervisor") {
    const cards = [
      ["review", "promptReview", "supervisor/review", "clipboard", "reviewDescription"],
      ["assign", "promptAssign", "workspace/supervisor/assign-work", "briefcase", "assignDescription"],
      ["team", "promptTeam", "workspace/supervisor/team-management", "user", "teamDescription"],
      ["progress", "promptProgress", "workspace/supervisor/progress", "road", "progressDescription"],
      ["verify", "promptVerify", "supervisor/verify", "check", "verifyDescription"],
      ["analytics", "promptAnalytics", "workspace/supervisor/analytics", "clipboard", "analyticsDescription"]
    ].map(([label,prompt,href,glyph,description]) => `<a class="supervisor-action-card" href="#/${href}"><span>${icon(glyph,21)}</span><div><strong>${text[label]}</strong><p>${text[description]}</p></div>${icon("arrow",17)}</a>`).join("");
    const stats = statuses.slice(0,4).map((status,index)=>[text.stats[index],reports.filter(report=>report.status===status).length]);
    content = `${hero(text, text.dashboard, "", voiceState, language)}<div class="supervisor-action-grid">${cards}</div><section class="supervisor-section"><header><div><span class="overline">${text.workStatus}</span><h2>${text.overview}</h2></div><a class="text-link" href="#/workspace/supervisor/progress">${text.viewProgress} ${icon("arrow",15)}</a></header><div class="supervisor-stat-grid">${stats.map(([label,count])=>`<div class="supervisor-stat"><strong>${count}</strong><span>${label}</span></div>`).join("")}</div>${progressCards(text, language, workOrders,reports)}</section>`;
  } else {
    const promptKey = routeCopy[route]?.[1] || "promptDashboard";
    const intro = hero(text, title, text[promptKey], voiceState, language);
    const pageContent = route === "supervisor/review" || route === "supervisor/verify" ? reportRows(text, language, reports.filter(report => route === "supervisor/verify" ? ["Resolved","Verified"].includes(report.status) : true))
      : route === "workspace/supervisor/progress" ? progressCards(text, language, workOrders,reports)
      : route === "workspace/supervisor/assign-work" ? (reports.some(report=>["Approved","Under Review"].includes(report.status)) ? reportRows(text, language, reports.filter(report=>["Approved","Under Review"].includes(report.status))) : empty(text, text.noApproved, text.approvedEmpty))
      : empty(text, titleKey === "team" ? text.teamUnavailable : text.analyticsUnavailable, titleKey === "team" ? text.teamEmpty : text.analyticsEmpty);
    content = `${intro}<header class="supervisor-page-heading"><div><span class="overline">${text.workspace}</span><h1>${title}</h1><p>${text.records}</p></div>${route === "workspace/supervisor/assign-work" ? `<a class="button button-secondary" href="#/supervisor/review">${text.backReports}</a>` : ""}</header>${pageContent}`;
  }
  return workspaceShell(language, role, route, content, profile, demoMode, voiceState, voiceMessage, settings);
}
