import { workspaceShell } from "../components/workspace-shell.js";
import { roleNavigation } from "../components/navigation.js";
import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";

const titles = {
  "workspace/citizen/service-status": ["Service status", "सेवा की स्थिति"],
  "workspace/worker/navigation": ["Navigation", "नेविगेशन"],
  "workspace/supervisor/assign-work": ["Assign work", "कार्य सौंपें"],
  "workspace/supervisor/team-management": ["Team management", "टीम प्रबंधन"],
  "workspace/supervisor/analytics": ["Reports and analytics", "रिपोर्ट और विश्लेषण"],
  "workspace/municipal_officer/citizen-complaints": ["Citizen complaints", "नागरिक शिकायतें"],
  "workspace/municipal_officer/departments": ["Department management", "विभाग प्रबंधन"],
  "workspace/municipal_officer/inspection-reports": ["Inspection reports", "निरीक्षण रिपोर्ट"],
  "workspace/municipal_officer/task-allocation": ["Task allocation", "कार्य आवंटन"],
  "workspace/municipal_officer/resolution-tracking": ["Resolution tracking", "समाधान की स्थिति"],
  "workspace/municipal_officer/analytics": ["Reports and analytics", "रिपोर्ट और विश्लेषण"],
  "asset-map": ["Asset map", "संपत्ति मानचित्र"], projects: ["Projects", "परियोजनाएँ"], team: ["Team", "टीम"]
};
const navigationLabels = {
  "home/citizen": ["Dashboard", "मुख्य पृष्ठ"], "home/inspector": ["Dashboard", "मुख्य पृष्ठ"], "home/worker": ["Home", "मुख्य पृष्ठ"], "home/supervisor": ["Dashboard", "मुख्य पृष्ठ"], "home/municipal_officer": ["Dashboard", "मुख्य पृष्ठ"],
  "report/new": ["New report", "नई रिपोर्ट"], history: ["Report history", "रिपोर्ट इतिहास"], "history/drafts": ["Saved drafts", "सहेजे गए ड्राफ़्ट"], directory: ["Municipal directory", "नगर निर्देशिका"], settings: ["Settings", "सेटिंग"], "work-orders": ["Assigned work", "सौंपा गया काम"], "supervisor/review": ["Review queue", "समीक्षा सूची"], "asset-map": ["Asset map", "संपत्ति मानचित्र"], projects: ["Projects", "परियोजनाएँ"], team: ["Team", "टीम"]
};
const descriptions = {
  "workspace/citizen/service-status": ["Complaint status and municipal updates will appear here when the service is available.", "सेवा उपलब्ध होने पर यहाँ शिकायत की स्थिति और नगर निगम के अपडेट दिखेंगे।"],
  "workspace/worker/navigation": ["Choose an assigned task to use its approved location and route guidance.", "स्वीकृत स्थान और मार्गदर्शन के लिए सौंपा गया कार्य चुनें।"],
  "workspace/supervisor/assign-work": ["Eligible work and assignment controls will appear when authorized work records are connected.", "अधिकृत कार्य सेवा जुड़ने पर पात्र कार्य और आवंटन नियंत्रण यहाँ दिखेंगे।"],
  "workspace/supervisor/team-management": ["Verified team and contractor information will appear when the directory service is available.", "निर्देशिका सेवा उपलब्ध होने पर सत्यापित टीम और ठेकेदार की जानकारी यहाँ दिखेगी।"],
  "workspace/supervisor/analytics": ["Operational measures will appear when verified reporting data is available.", "सत्यापित रिपोर्टिंग डेटा उपलब्ध होने पर संचालन के आँकड़े यहाँ दिखेंगे।"],
  "workspace/municipal_officer/citizen-complaints": ["Complaint queues and verified status details require the authorized municipal service.", "शिकायत सूची और सत्यापित स्थिति के लिए अधिकृत नगर सेवा आवश्यक है।"],
  "workspace/municipal_officer/departments": ["Verified departments and contacts will appear when the municipal directory is connected.", "नगर निर्देशिका जुड़ने पर सत्यापित विभाग और संपर्क यहाँ दिखेंगे।"],
  "workspace/municipal_officer/inspection-reports": ["Inspection reports and review history require an authorized reports service.", "निरीक्षण रिपोर्ट और समीक्षा इतिहास के लिए अधिकृत रिपोर्ट सेवा आवश्यक है।"],
  "workspace/municipal_officer/task-allocation": ["Task allocation requires authorized work records and role permissions.", "कार्य आवंटन के लिए अधिकृत कार्य रिकॉर्ड और भूमिका अनुमति आवश्यक हैं।"],
  "workspace/municipal_officer/resolution-tracking": ["Verified resolution history will appear when the municipal service is connected.", "नगर सेवा जुड़ने पर सत्यापित समाधान इतिहास यहाँ दिखेगा।"],
  "workspace/municipal_officer/analytics": ["Municipal service measures will appear when verified reporting data is available.", "सत्यापित रिपोर्टिंग डेटा उपलब्ध होने पर नगर सेवा के आँकड़े यहाँ दिखेंगे।"],
  "asset-map": ["Map and asset details will appear when the approved location service is available.", "स्वीकृत स्थान सेवा उपलब्ध होने पर मानचित्र और संपत्ति विवरण दिखेंगे।"],
  projects: ["Project information is available through the authorized contractor service.", "परियोजना की जानकारी अधिकृत ठेकेदार सेवा से उपलब्ध होगी।"],
  team: ["Team details are available through the authorized contractor service.", "टीम का विवरण अधिकृत ठेकेदार सेवा से उपलब्ध होगा।"]
};
const glyphs = { "service-status": "check", navigation: "pin", "assign-work": "briefcase", "team-management": "user", analytics: "clipboard", "citizen-complaints": "clipboard", departments: "building", "inspection-reports": "clipboard", "task-allocation": "briefcase", "resolution-tracking": "check", "asset-map": "pin", projects: "building", team: "user" };
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const t = (key, language) => translate(key, language);

function voiceCommand(language, role) {
  const prompts = {
    citizen: ["Tell me what happened. I can help prepare a report for you to review.", "बताइए क्या हुआ। मैं समीक्षा के लिए रिपोर्ट तैयार करने में मदद करूँगा।"],
    worker: ["Ask me to open assigned work, drafts, navigation or settings.", "सौंपा गया काम, ड्राफ़्ट, नेविगेशन या सेटिंग खोलने को कहें।"],
    contractor: ["Ask me to open assigned work, projects, team or settings.", "सौंपा गया काम, परियोजनाएँ, टीम या सेटिंग खोलने को कहें।"],
    inspector: ["Describe an inspection or ask me to open drafts, assigned work or settings.", "निरीक्षण बताएँ या ड्राफ़्ट, सौंपा गया काम या सेटिंग खोलने को कहें।"],
    supervisor: ["Ask me to open reports, the review queue, assignments or analytics.", "रिपोर्ट, समीक्षा सूची, आवंटन या विश्लेषण खोलने को कहें।"],
    municipal_officer: ["Ask me to open complaints, inspection reports, departments or settings.", "शिकायतें, निरीक्षण रिपोर्ट, विभाग या सेटिंग खोलने को कहें।"]
  };
  return prompts[role]?.[language === "hi" ? 1 : 0] || prompts.citizen[language === "hi" ? 1 : 0];
}

export function roleHomePage(language, role, profile, demoMode, voiceState = "ready", voiceMessage = "", settings = {}, reports = [], workOrders = []) {
  const effectiveVoiceState = settings.voiceMode === false ? "disabled" : voiceState;
  const hi = language === "hi";
  const citizen = role === "citizen";
  const copy = {
    citizen: { title: "What problem do you want to report?", hiTitle: "आप किस समस्या की रिपोर्ट करना चाहते हैं?", label: "CITIZEN SERVICES", hiLabel: "नागरिक सेवाएँ", intro: "Tell us what happened. Review the details before you submit.", hiIntro: "हमें बताएँ कि क्या हुआ। भेजने से पहले विवरण जाँचें।", action: "Report a problem", hiAction: "समस्या बताएँ" },
    worker: { title: "What work is assigned to you today?", hiTitle: "आज आपको कौन-सा काम सौंपा गया है?", label: "FIELD WORK", hiLabel: "मैदानी काम", intro: "Open an assigned task to view its location and update progress.", hiIntro: "स्थान देखने और प्रगति बताने के लिए सौंपा गया काम खोलें।", action: "View assigned work", hiAction: "सौंपा गया काम देखें" },
    contractor: { title: "What work needs your team's attention?", hiTitle: "आपकी टीम को किस काम पर ध्यान देना है?", label: "CONTRACTOR WORKSPACE", hiLabel: "ठेकेदार कार्यक्षेत्र", intro: "Review work assigned to your team and its current status.", hiIntro: "अपनी टीम को सौंपे गए काम और उसकी स्थिति देखें।", action: "View work orders", hiAction: "कार्य आदेश देखें" },
    supervisor: { title: "What needs your attention today?", hiTitle: "आज किस काम पर आपका ध्यान चाहिए?", label: "SUPERVISOR WORKSPACE", hiLabel: "पर्यवेक्षक कार्यक्षेत्र", intro: "Review reports, verify completed work, and assign the next action.", hiIntro: "रिपोर्ट जाँचें, पूरे काम की पुष्टि करें और अगली कार्रवाई सौंपें।", action: "Review reports", hiAction: "रिपोर्ट की समीक्षा करें" },
    municipal_officer: { title: "Which civic issue needs action?", hiTitle: "किस नागरिक समस्या पर कार्रवाई चाहिए?", label: "MUNICIPAL SERVICES", hiLabel: "नगर सेवाएँ", intro: "Triage complaints, route them to departments, and track resolution.", hiIntro: "शिकायतों की प्राथमिकता तय करें, विभाग को भेजें और समाधान देखें।", action: "Open citizen complaints", hiAction: "नागरिक शिकायतें खोलें" }
  }[role] || {};
  const heading = hi ? copy.hiTitle : copy.title;
  const routes = {
    citizen: ["history", "workspace/citizen/service-status", "history/drafts", "directory", "settings"],
    worker: ["work-orders", "workspace/worker/navigation", "history/drafts", "settings"],
    contractor: ["work-orders", "projects", "team", "settings"],
    supervisor: ["supervisor/review", "workspace/supervisor/assign-work", "workspace/supervisor/team-management", "workspace/supervisor/analytics"],
    municipal_officer: ["workspace/municipal_officer/citizen-complaints", "workspace/municipal_officer/departments", "workspace/municipal_officer/inspection-reports", "workspace/municipal_officer/task-allocation", "workspace/municipal_officer/resolution-tracking", "workspace/municipal_officer/analytics"]
  }[role] || [];
  const navItems = new Map((roleNavigation[role] || []).map(item => [item[0], item]));
  const links = routes.map(route => navItems.get(route)).filter(Boolean);
  const routeLabels = {
    history: ["My complaints", "मेरी शिकायतें"], "workspace/citizen/service-status": ["Track complaint", "शिकायत की स्थिति"], "history/drafts": ["Saved drafts", "सहेजे गए ड्राफ़्ट"], directory: ["Municipal directory", "नगर निर्देशिका"], settings: ["Settings", "सेटिंग"],
    "work-orders": ["Assigned work", "सौंपा गया काम"], "workspace/worker/navigation": ["Navigation", "नेविगेशन"], projects: ["Projects", "परियोजनाएँ"], team: ["Team", "टीम"],
    "supervisor/review": ["Review reports", "रिपोर्ट की समीक्षा"], "workspace/supervisor/assign-work": ["Assign work", "काम सौंपें"], "workspace/supervisor/team-management": ["Team management", "टीम प्रबंधन"], "workspace/supervisor/analytics": ["Reports and analytics", "रिपोर्ट और विश्लेषण"],
    "workspace/municipal_officer/citizen-complaints": ["Citizen complaints", "नागरिक शिकायतें"], "workspace/municipal_officer/departments": ["Departments", "विभाग"], "workspace/municipal_officer/inspection-reports": ["Inspection reports", "निरीक्षण रिपोर्ट"], "workspace/municipal_officer/task-allocation": ["Work allocation", "काम का आवंटन"], "workspace/municipal_officer/resolution-tracking": ["Resolution tracking", "समाधान की स्थिति"]
  };
  const suggestions = links.map(([route, label, glyph]) => `<a class="role-home-link" href="#/${route}">${icon(glyph, 22)}<span>${routeLabels[route]?.[hi ? 1 : 0] || t(label, language)}</span>${icon("arrow", 16)}</a>`).join("");
  const mainRoute = citizen ? "report/new" : role === "worker" || role === "contractor" ? "work-orders" : role === "supervisor" ? "supervisor/review" : routes[0];
  const statusText = effectiveVoiceState === "disabled" ? (hi ? "माइक्रोफ़ोन बंद है" : "Microphone disabled")
    : hi ? ({ requesting: "माइक्रोफ़ोन की अनुमति माँगी जा रही है", listening: "सुन रहा है", processing: "आपकी बात समझ रहा है", speaking: "जवाब दे रहा है", paused: "रुका हुआ", denied: "माइक्रोफ़ोन की अनुमति दें", unsupported: "इस ब्राउज़र में आवाज़ उपलब्ध नहीं", "network-error": "नेटवर्क जाँचकर फिर कोशिश करें", "no-speech": "फिर बोलें या टाइप करें", error: "आवाज़ उपलब्ध नहीं" }[effectiveVoiceState] || "बोलने के लिए टैप करें")
      : ({ requesting: "Requesting microphone permission", listening: "Listening", processing: "Understanding your request", speaking: "Nirikshan AI is responding", paused: "Paused", denied: "Allow microphone access to continue", unsupported: "Voice is not available in this browser", "network-error": "Check your connection and try again", "no-speech": "Try speaking again, or type instead", error: "Voice unavailable" }[effectiveVoiceState] || "Tap to speak");
  const voiceCopy = voiceMessage || (hi ? "बोलें या नीचे दिया गया काम चुनें।" : "Speak, or choose an action below.");
  const mic = `<div class="role-home-mic" data-voice-state="${esc(effectiveVoiceState)}"><span class="role-home-ring" aria-hidden="true"></span><span class="role-home-ring role-home-ring-outer" aria-hidden="true"></span><span class="role-home-wave" aria-hidden="true">${Array.from({length:11},(_,i)=>`<i style="--i:${i}"></i>`).join("")}</span><button type="button" data-action="listen-public-voice" ${effectiveVoiceState === "disabled" || ["requesting", "processing", "speaking"].includes(effectiveVoiceState) ? "disabled" : ""} aria-label="${hi ? (effectiveVoiceState === "listening" ? "सुनना रोकें" : "बोलना शुरू करें") : (effectiveVoiceState === "listening" ? "Stop listening" : "Start voice assistant")}" aria-pressed="${effectiveVoiceState === "listening"}">${icon("mic", 44)}</button><strong data-workspace-voice-state="${esc(effectiveVoiceState)}" role="status" aria-live="polite">${statusText}</strong><small>${hi ? "आवाज़ सहायक" : "Voice assistant"}</small></div>`;
  const voiceHero = `<section class="role-home-hero role-home-${role.replaceAll("_", "-")}" data-voice-state="${esc(effectiveVoiceState)}"><div class="role-home-copy"><span class="overline">${hi ? copy.hiLabel : copy.label}</span><h1>${heading}</h1><p>${hi ? copy.hiIntro : copy.intro}</p><a class="button button-primary" href="#/${mainRoute}">${icon(citizen ? "clipboard" : "briefcase", 20)}${hi ? copy.hiAction : copy.action}</a><p class="role-home-hint">${hi ? "नीचे दिए माइक्रोफ़ोन से बोलें या कोई कार्रवाई चुनें।" : "Use the microphone, or choose a clear manual action."}</p></div>${mic}</section>`;
  const citizenCategories = [
    ["road", "Road or pothole", "सड़क या गड्ढा"], ["light", "Streetlight", "स्ट्रीट लाइट"], ["droplet", "Water supply", "पानी की आपूर्ति"],
    ["drain", "Drainage", "नाली"], ["building", "Public building", "सार्वजनिक भवन"], ["clipboard", "Garbage", "कचरा"], ["file", "Other", "अन्य"]
  ].map(([glyph, label, hindi]) => `<a class="issue-category" href="#/report/new">${icon(glyph, 26)}<span>${hi ? hindi : label}</span>${icon("arrow", 16)}</a>`).join("");
  const exampleSpeech = hi ? "\u201c\u092e\u0947\u0930\u0947 \u0918\u0930 \u0915\u0947 \u092a\u093e\u0938 \u0938\u0921\u093c\u0915 \u091f\u0942\u091f\u0940 \u0939\u0941\u0908 \u0939\u0948\u0964\u201d" : "\u201cThere is a pothole on the road near my home.\u201d";
  const citizenPanel = `<section class="role-home-section"><header><div><span class="overline">${hi ? "शिकायत दर्ज करें" : "REPORT AN ISSUE"}</span><h2>${hi ? "क्या हुआ?" : "What happened?"}</h2></div></header><p class="voice-example"><strong>${hi ? "ऐसे बोलें" : "Try saying"}</strong> ${exampleSpeech}</p><div class="issue-category-grid">${citizenCategories}</div><ol class="report-steps" aria-label="${hi ? "रिपोर्ट के चरण" : "Report steps"}">${(hi ? ["बोलें", "विवरण जाँचें", "रिपोर्ट भेजें", "स्थिति देखें"] : ["Speak", "Confirm details", "Submit report", "Track status"]).map((step, i) => `<li><span>${i + 1}</span>${step}</li>`).join("")}</ol></section>`;
  const availableOrders = (Array.isArray(workOrders) ? workOrders : []).slice(0, 5);
  const taskPanel = availableOrders.length ? `<section class="role-home-section"><header><div><span class="overline">${hi ? "कार्य सूची" : "ASSIGNED TASKS"}</span><h2>${hi ? "आज के सौंपे गए काम" : "Your assigned work"}</h2></div><a class="text-link" href="#/work-orders">${hi ? "सभी देखें" : "View all"}${icon("arrow", 16)}</a></header><div class="role-task-list">${availableOrders.map(order => { const report = reports.find(item => item.id === order.reportId) || {}; const photos = (report.evidence || []).slice(0, 2); return `<article class="role-task-card"><span class="role-task-icon">${icon("briefcase", 20)}</span><div><h3>${esc(report.issue || report.category || order.instructions || (hi ? "सौंपा गया कार्य" : "Assigned work"))}</h3><p>${esc(report.location || (hi ? "स्थान उपलब्ध नहीं" : "Location unavailable"))}</p><small>${hi ? "प्राथमिकता" : "Priority"}: ${esc(report.verifiedSeverity || report.severity || (hi ? "उपलब्ध नहीं" : "Unavailable"))} · ${hi ? "स्थिति" : "Status"}: ${esc(order.status || (hi ? "उपलब्ध नहीं" : "Unavailable"))}</small><small>${hi ? "सौंपने की तिथि" : "Assigned"}: ${esc(order.assignedAt || order.createdAt || (hi ? "उपलब्ध नहीं" : "Unavailable"))} · ${hi ? "नियत तिथि" : "Due"}: ${esc(order.dueDate || (hi ? "उपलब्ध नहीं" : "Unavailable"))}</small>${photos.length ? `<div class="role-task-photos" aria-label="${hi ? "कार्य के प्रमाण" : "Task evidence photos"}">${photos.map(photo => `<img src="${esc(photo.dataUrl)}" alt="${esc(photo.name || (hi ? "कार्य का फ़ोटो प्रमाण" : "Work evidence photo"))}">`).join("")}</div>` : ""}</div></article>`; }).join("")}</div></section>` : `<section class="role-home-section role-home-empty" role="status"><span class="role-home-guidance-icon">${icon("briefcase", 21)}</span><div><h2>${hi ? "कोई सौंपा गया काम उपलब्ध नहीं है" : "No assigned work available"}</h2><p>${hi ? "सौंपे गए कार्य अधिकृत कार्य सेवा से जुड़ने पर यहाँ दिखेंगे।" : "Assigned tasks will appear here when the authorized work service is connected."}</p><a class="text-link" href="#/work-orders">${hi ? "कार्य सूची खोलें" : "Open assigned work"}${icon("arrow", 16)}</a></div></section>`;
  const attention = role === "supervisor" ? ["New reports", "Critical issues", "Pending verification", "Assigned work", "Work in progress", "Resolved issues"]
    : ["Citizen complaints", "Department routing", "Inspection reports", "Work allocation", "Resolution tracking", "Municipal reports"];
  const attentionRoutes = role === "supervisor"
    ? ["supervisor/review", "supervisor/review", "supervisor/review", "workspace/supervisor/assign-work", "work-orders", "supervisor/review"]
    : ["workspace/municipal_officer/citizen-complaints", "workspace/municipal_officer/departments", "workspace/municipal_officer/inspection-reports", "workspace/municipal_officer/task-allocation", "workspace/municipal_officer/resolution-tracking", "workspace/municipal_officer/analytics"];
  const recentReports = (Array.isArray(reports) ? reports : []).slice(0, 4);
  const reportRows = recentReports.length ? `<div class="role-review-list">${recentReports.map(report => `<a class="role-review-row" href="#/report/view/${encodeURIComponent(String(report.id || ""))}"><span class="role-review-icon">${icon("clipboard", 19)}</span><span><strong>${esc(report.issue || report.category || (hi ? "नागरिक रिपोर्ट" : "Civic report"))}</strong><small>${esc([report.id, report.location].filter(Boolean).join(" · "))}</small></span><span class="role-review-state">${esc(report.status || (hi ? "स्थिति उपलब्ध नहीं" : "Status unavailable"))}</span></a>`).join("")}</div>` : `<p class="role-home-service-note" role="status">${hi ? "अधिकृत रिपोर्ट सेवा जुड़ने पर रिकॉर्ड यहाँ दिखेंगे।" : "Records will appear here when the authorized reports service is connected."}</p>`;
  const panels = (role === "supervisor" || role === "municipal_officer") ? `<section class="role-home-section"><header><div><span class="overline">${hi ? "आज की प्राथमिकताएँ" : "TODAY'S PRIORITIES"}</span><h2>${hi ? "ध्यान देने वाले अनुभाग" : (role === "supervisor" ? "What needs review" : "Complaint triage")}</h2></div></header><div class="attention-grid">${attention.map((label, i) => `<a class="attention-card" href="#/${attentionRoutes[i]}"><span>${icon(["clipboard", "shield", "check", "briefcase", "road", "building"][i], 21)}</span><strong>${hi ? ["नई रिपोर्टें", "गंभीर समस्याएँ", "पुष्टि बाकी", "सौंपा गया काम", "काम जारी है", "समाधान हुआ"][i] : label}</strong><small>${hi ? "अधिकृत रिकॉर्ड सेवा से उपलब्ध होगा" : "Open authorized records"}</small></a>`).join("")}</div><div class="role-review-block"><h3>${hi ? "हाल की रिपोर्टें" : "Recent reports"}</h3>${reportRows}</div></section>` : "";
  const areasTitle = role === "municipal_officer" ? (hi ? "नगर निगम सेवाएँ" : "Municipal service areas") : role === "supervisor" ? (hi ? "टीम और रिपोर्ट" : "Team and reports") : (hi ? "कार्यक्षेत्र" : "WORKSPACE");
  const body = `${voiceHero}${citizen ? citizenPanel : (role === "worker" || role === "contractor") ? taskPanel : panels}<section class="role-home-section"><header><div><span class="overline">${hi ? "नेविगेशन" : "NAVIGATION"}</span><h2>${areasTitle}</h2></div></header><nav class="role-home-areas-nav" aria-label="${t("workspaceNavLabel", language)}">${suggestions}</nav></section>`;
  return workspaceShell(language, role, `home/${role}`, body, profile, demoMode, voiceState, voiceMessage, settings);
}

export function workspaceModulePage(language, role, route, profile, demoMode, voiceState = "ready", voiceMessage = "", settings = {}) {
  const title = titles[route]?.[language === "hi" ? 1 : 0] || (language === "hi" ? "कार्यक्षेत्र" : "Workspace");
  const description = descriptions[route]?.[language === "hi" ? 1 : 0] || t("integrationUnavailable", language);
  const routeList = roleNavigation[role] || [];
  const shortcuts = routeList.filter(([path]) => path !== route && path !== `home/${role}`).slice(0, 5)
    .map(([path, label, glyph]) => `<a class="module-shortcut" href="#/${path}">${icon(glyph, 19)}<span>${navigationLabels[path]?.[language === "hi" ? 1 : 0] || titles[path]?.[language === "hi" ? 1 : 0] || t(label, language)}</span>${icon("arrow", 15)}</a>`).join("");
  const routeSegment = route.split("/").pop();
  const iconName = glyphs[routeSegment] || "building";
  const availability = route === "asset-map"
    ? `<div class="module-map-unavailable" role="status"><div class="map-grid" aria-hidden="true"></div><span>${icon("pin", 28)}</span><strong>${language === "hi" ? "मानचित्र उपलब्ध नहीं है" : "Map unavailable"}</strong><p>${esc(description)}</p></div>`
    : `<div class="module-data-empty" role="status"><span class="module-icon">${icon(iconName, 24)}</span><div><strong>${language === "hi" ? "अभी कोई रिकॉर्ड उपलब्ध नहीं है" : "No records available yet"}</strong><p>${esc(description)}</p></div></div>`;
  const content = `<header class="module-page-heading"><div><span class="overline">${language === "hi" ? "कार्यक्षेत्र" : "WORKSPACE"}</span><h1>${title}</h1><p>${esc(description)}</p></div><span class="module-heading-icon" aria-hidden="true">${icon(iconName, 24)}</span></header>
    <section class="module-voice-guidance"><span class="module-voice-icon">${icon("mic", 19)}</span><div><strong>${language === "hi" ? "आवाज़ सहायक" : "Voice assistant"}</strong><p>${voiceCommand(language, role)}</p>${voiceMessage ? `<small>${esc(voiceMessage)}</small>` : ""}</div></section>
    <section class="module-service-panel">${availability}</section>
    <section class="module-shortcut-panel"><header class="inspector-section-heading"><div><span class="overline">${language === "hi" ? "नेविगेशन" : "NAVIGATION"}</span><h2>${language === "hi" ? "संबंधित अनुभाग" : "Related workspace areas"}</h2></div></header><nav class="module-shortcuts" aria-label="${t("workspaceNavLabel", language)}">${shortcuts}</nav></section>`;
  return workspaceShell(language, role, route, content, profile, demoMode, voiceState, voiceMessage, settings);
}
