import { icon } from "../utils/dom.js";
import { translate } from "../services/app-state.js";

const navigation = {
  citizen: [["home/citizen","dashboard","home"],["report/new","reportProblem","mic"],["history","myComplaints","clipboard"],["workspace/citizen/service-status","trackComplaint","check"],["history/drafts","savedDrafts","file"],["directory","municipalDirectory","building"],["history/downloads","reportsDownloads","download"],["settings","settings","settings"]],
  inspector: [["home/inspector","dashboard","home"],["report/new","startInspection","mic"],["work-orders","assignedInspections","briefcase"],["history/drafts","inspectionDrafts","clipboard"],["history","submittedReports","clipboard"],["asset-map","assetMap","pin"],["history","inspectionHistory","clipboard"],["settings","settings","settings"]],
  contractor: [["home/contractor","dashboard","home"],["work-orders","assignedWork","briefcase"],["projects","projectsTitle","building"],["history","workHistory","clipboard"]],
  worker: [["home/worker","dashboard","home"],["workspace/worker/navigation?view=today","todaysTasks","briefcase"],["workspace/worker/navigation?view=assigned","assignedWork","clipboard"],["workspace/worker/navigation?view=progress","updateProgress","road"],["workspace/worker/navigation?view=evidence","uploadEvidence","camera"],["workspace/worker/navigation?view=history","workHistory","clipboard"],["workspace/worker/navigation?view=settings","settings","settings"]],
  supervisor: [["home/supervisor","dashboard","home"],["supervisor/review","reviewReports","clipboard"],["workspace/supervisor/assign-work","assignWork","briefcase"],["workspace/supervisor/team-management","teamTitle","user"],["workspace/supervisor/progress","workProgress","road"],["supervisor/verify","verifyResolution","check"],["workspace/supervisor/analytics","analytics","clipboard"],["settings","settings","settings"]],
  municipal_officer: [["home/municipal_officer","dashboard","home"],["workspace/municipal_officer/citizen-complaints","citizenComplaints","clipboard"],["workspace/municipal_officer/citizen-complaints?view=review","complaintReview","check"],["workspace/municipal_officer/departments","departmentManagement","building"],["workspace/municipal_officer/inspection-reports","inspectionReports","clipboard"],["workspace/municipal_officer/task-allocation","taskAllocation","briefcase"],["workspace/municipal_officer/resolution-tracking","resolutionTracking","check"],["workspace/municipal_officer/analytics","analytics","clipboard"],["directory","municipalDirectory","building"],["settings","settings","settings"]]
};

const extraLabels = {
 en: { dashboard:"Dashboard", reportProblem:"Report a Problem", myComplaints:"My Complaints", trackComplaint:"Track Complaint", savedDrafts:"Saved Drafts", municipalDirectory:"Municipal Directory", reportsDownloads:"Reports & Downloads", startInspection:"Start Inspection", assignedInspections:"Assigned Inspections", inspectionDrafts:"Inspection Drafts", submittedReports:"Submitted Reports", assetMap:"Asset Map", inspectionHistory:"Inspection History", assignedWork:"Assigned Work", todaysTasks:"Today's Tasks", updateProgress:"Update Progress", uploadEvidence:"Upload Evidence", workHistory:"Work History", reviewReports:"Review Reports", assignWork:"Assign Work", teamTitle:"Team Management", workProgress:"Work Progress", verifyResolution:"Verify Resolution", analytics:"Reports & Analytics", citizenComplaints:"Citizen Complaints", complaintReview:"Complaint Review", departmentManagement:"Department Management", inspectionReports:"Inspection Reports", taskAllocation:"Task Allocation", resolutionTracking:"Resolution Tracking", navigation:"Navigation", workLogDrafts:"Work Log Drafts", serviceStatus:"Service Status" },
 hi: { dashboard:"डैशबोर्ड", reportProblem:"समस्या दर्ज करें", myComplaints:"मेरी शिकायतें", trackComplaint:"शिकायत ट्रैक करें", savedDrafts:"सहेजे गए ड्राफ़्ट", municipalDirectory:"नगर निर्देशिका", reportsDownloads:"रिपोर्ट और डाउनलोड", startInspection:"निरीक्षण शुरू करें", assignedInspections:"सौंपे गए निरीक्षण", inspectionDrafts:"निरीक्षण ड्राफ़्ट", submittedReports:"जमा की गई रिपोर्ट", assetMap:"संपत्ति मानचित्र", inspectionHistory:"निरीक्षण इतिहास", assignedWork:"सौंपा गया कार्य", todaysTasks:"आज के कार्य", updateProgress:"प्रगति अपडेट करें", uploadEvidence:"साक्ष्य अपलोड करें", workHistory:"कार्य इतिहास", reviewReports:"रिपोर्ट की समीक्षा", assignWork:"कार्य सौंपें", teamTitle:"टीम प्रबंधन", workProgress:"कार्य प्रगति", verifyResolution:"समाधान सत्यापित करें", analytics:"रिपोर्ट और विश्लेषण", citizenComplaints:"नागरिक शिकायतें", complaintReview:"शिकायत समीक्षा", departmentManagement:"विभाग प्रबंधन", inspectionReports:"निरीक्षण रिपोर्ट", taskAllocation:"कार्य आवंटन", resolutionTracking:"समाधान ट्रैकिंग", navigation:"नेविगेशन", workLogDrafts:"कार्य लॉग ड्राफ़्ट", serviceStatus:"सेवा की स्थिति" }
};
function links(role, language, activeRoute, demoMode = false) {
  return (navigation[role] || navigation.citizen).filter(([route]) => !(demoMode && role === "citizen" && route === "history/downloads")).map(([route, label, glyph]) => {
    const downloadsSelected = route === "history/downloads" && new URLSearchParams(location.hash.split("?")[1] || "").get("view") === "downloads";
    const routePath = route.split("?")[0];
    const reviewSelected = new URLSearchParams(location.hash.split("?")[1] || "").get("view") === "review";
    const currentWorkerView = new URLSearchParams(location.hash.split("?")[1] || "").get("view")
      || (location.hash.replace(/^#\/?/, "").split("?")[0] === "settings" ? "settings" : "");
    const workerRouteSelected = role === "worker" && routePath === "workspace/worker/navigation"
      && new URLSearchParams(route.split("?")[1] || "").get("view") === currentWorkerView;
    const active = (role === "worker" ? route === "home/worker" && activeRoute === "home/worker" || workerRouteSelected
      : routePath === activeRoute && (route.includes("view=review") ? reviewSelected : routePath !== "workspace/municipal_officer/citizen-complaints" || !reviewSelected))
      || (route === "history" && activeRoute === "history/drafts") || downloadsSelected;
    const translatedLabel = extraLabels[language]?.[label] || translate(label, language);
    const href = route === "history/downloads" ? "#/history?view=downloads" : `#/${route}`;
    return `<a href="${href}" ${active ? 'aria-current="page"' : ""}>${icon(glyph)}<span>${translatedLabel}</span></a>`;
  }).join("");
}
export function desktopSidebar(role, language, activeRoute, profile = {}, showLogout = false, demoMode = false) {
  const brandName = language === "hi" ? "निरिक्षण सेतु" : "Nirikshan Setu";
  const roleLabel = role === "municipal_officer" ? (language === "hi" ? "नगर निगम अधिकारी" : "Municipal Corporation Officer") : translate(role === "inspector" ? "inspectorRole" : role === "supervisor" ? "roleSupervisor" : role === "contractor" || role === "worker" ? "workerRole" : "citizenRole", language);
  const name = profile.name || profile.ownerName || roleLabel;
  return `<aside class="desktop-sidebar" id="mobile-sidebar" aria-label="${translate("workspaceNavLabel", language)}"><button class="mobile-sidebar-close" type="button" data-action="close-sidebar" aria-label="${language === "hi" ? "साइडबार बंद करें" : "Close sidebar"}">${icon("close", 20)}</button><a class="workspace-brand" href="#/${role === "inspector" ? "home/inspector" : `home/${role}`}" aria-label="${brandName}"><img src="./assets/icons/brand.svg" alt="" width="48" height="48"><span><strong>${brandName}</strong><small class="workspace-role-badge">${roleLabel}</small></span></a><div class="workspace-profile"><span class="profile-avatar" aria-hidden="true">${name.trim().slice(0,1).toUpperCase()}</span><span><strong>${name}</strong><small>${roleLabel}</small></span></div><nav class="workspace-nav" aria-label="${translate("workspaceNavLabel", language)}">${links(role, language, activeRoute, demoMode)}</nav><div class="sidebar-city" aria-hidden="true"><div class="sidebar-buildings"><i></i><i></i><i></i><i></i><i></i><i></i></div><strong>${language === "hi" ? "आपकी आवाज़, बेहतर शहर" : "Your Voice Builds a Better City"}</strong></div>${showLogout ? `<div class="citizen-sidebar-footer"><button type="button" data-action="auth-logout">${icon("arrowLeft", 17)}<span>${translate("signOut", language)}</span></button></div>` : ""}</aside>`;
}

export function mobileNavigation(role, language, activeRoute) {
  return `<nav class="mobile-bottom-nav" aria-label="${translate("workspaceNavLabel", language)}">${links(role, language, activeRoute)}</nav>`;
}

export function authenticatedNavigation(role, language, activeRoute) {
  const seenRoutes = new Set();
  const entries = (navigation[role] || []).filter(([route]) => {
    if (seenRoutes.has(route)) return false;
    seenRoutes.add(route);
    return true;
  });
  entries.push(["settings", "settings", "settings"]);

  const items = entries.map(([route, label, glyph]) => {
    const active = route === activeRoute || (route === "history" && activeRoute === "history/drafts");
    const translatedLabel = extraLabels[language]?.[label] || translate(label, language);
    return `<a href="#/${route}" ${active ? 'aria-current="page"' : ""}>${icon(glyph)}<span>${translatedLabel}</span></a>`;
  }).join("");
  return `<nav class="authenticated-workspace-nav" aria-label="${translate("workspaceNavLabel", language)}">${items}</nav>`;
}

export { navigation as roleNavigation };
