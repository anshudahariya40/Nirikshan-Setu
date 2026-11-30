import { icon } from "../utils/dom.js";
import { translate } from "../services/app-state.js";

const navigation = {
  citizen: [["home/citizen","home","home"],["report/new","createComplaint","mic"],["history","myReports","clipboard"],["history/drafts","savedDrafts","clipboard"],["directory","directoryTitle","building"],["workspace/citizen/service-status","serviceStatus","check"],["settings","settingsTitle","settings"]],
  inspector: [["home/inspector","home","home"],["report/new","startInspection","mic"],["work-orders","assignedWork","briefcase"],["history/drafts","savedDrafts","clipboard"],["history","submittedReports","clipboard"],["asset-map","assetMap","pin"],["directory","directoryTitle","building"],["settings","settingsTitle","settings"]],
  contractor: [["home/contractor","home","home"],["work-orders","assignedWork","briefcase"],["projects","projectsTitle","building"],["history","workHistory","clipboard"],["settings","settingsTitle","settings"]],
  worker: [["home/worker","home","home"],["work-orders","assignedWork","briefcase"],["workspace/worker/navigation","navigation","pin"],["history/drafts","workLogDrafts","clipboard"],["history","workHistory","clipboard"],["settings","settingsTitle","settings"]],
  supervisor: [["home/supervisor","home","home"],["history","inspectionReports","clipboard"],["workspace/supervisor/assign-work","assignWork","briefcase"],["workspace/supervisor/team-management","teamTitle","user"],["work-orders","workProgress","road"],["supervisor/review","supervisorReview","check"],["workspace/supervisor/analytics","analytics","clipboard"],["settings","settingsTitle","settings"]],
  municipal_officer: [["home/municipal_officer","home","home"],["workspace/municipal_officer/citizen-complaints","citizenComplaints","clipboard"],["workspace/municipal_officer/departments","departmentManagement","building"],["workspace/municipal_officer/inspection-reports","inspectionReports","clipboard"],["workspace/municipal_officer/task-allocation","taskAllocation","briefcase"],["workspace/municipal_officer/resolution-tracking","resolutionTracking","check"],["workspace/municipal_officer/analytics","analytics","clipboard"],["settings","settingsTitle","settings"]]
};

const extraLabels = {
 en: { submittedReports:"Submitted reports", serviceStatus:"Service status", assignWork:"Assign work", workProgress:"Work progress", workHistory:"Work history", workLogDrafts:"Work log drafts", navigation:"Navigation", analytics:"Reports and analytics", citizenComplaints:"Citizen complaints", departmentManagement:"Department management", inspectionReports:"Inspection reports", taskAllocation:"Task allocation", resolutionTracking:"Resolution tracking", assetMap:"Asset map", teamTitle:"Team management" },
 hi: { submittedReports:"जमा की गई रिपोर्ट", serviceStatus:"सेवा की स्थिति", assignWork:"कार्य सौंपें", workProgress:"कार्य प्रगति", workHistory:"कार्य इतिहास", workLogDrafts:"कार्य लॉग ड्राफ़्ट", navigation:"नेविगेशन", analytics:"रिपोर्ट और विश्लेषण", citizenComplaints:"नागरिक शिकायतें", departmentManagement:"विभाग प्रबंधन", inspectionReports:"निरीक्षण रिपोर्ट", taskAllocation:"कार्य आवंटन", resolutionTracking:"समाधान की स्थिति", assetMap:"संपत्ति मानचित्र", teamTitle:"टीम प्रबंधन" }
};
function links(role, language, activeRoute) {
  return (navigation[role] || navigation.citizen).map(([route, label, glyph]) => {
    const active = route === activeRoute || (route === "history" && activeRoute === "history/drafts");
    const translatedLabel = extraLabels[language]?.[label] || translate(label, language);
    return `<a href="#/${route}" ${active ? 'aria-current="page"' : ""}>${icon(glyph)}<span>${translatedLabel}</span></a>`;
  }).join("");
}
export function desktopSidebar(role, language, activeRoute, profile = {}) {
  const roleLabel = role === "municipal_officer" ? (language === "hi" ? "नगर निगम अधिकारी" : "Municipal Corporation Officer") : translate(role === "inspector" ? "inspectorRole" : role === "supervisor" ? "roleSupervisor" : role === "contractor" || role === "worker" ? "workerRole" : "citizenRole", language);
  const name = profile.name || profile.ownerName || roleLabel;
  return `<aside class="desktop-sidebar" id="mobile-sidebar" aria-label="${translate("workspaceNavLabel", language)}"><button class="mobile-sidebar-close" type="button" data-action="close-sidebar" aria-label="${language === "hi" ? "साइडबार बंद करें" : "Close sidebar"}">${icon("close", 20)}</button><a class="workspace-brand" href="#/${role === "inspector" ? "home/inspector" : `home/${role}`}" aria-label="Nirikshan AI"><img src="./assets/icons/brand.svg" alt="" width="48" height="48"><span><strong>Nirikshan AI</strong><small>Speak. Inspect. Act.</small></span></a><div class="workspace-profile"><span class="profile-avatar" aria-hidden="true">${name.trim().slice(0,1).toUpperCase()}</span><span><strong>${name}</strong><small>${roleLabel}</small></span></div><nav class="workspace-nav" aria-label="${translate("workspaceNavLabel", language)}">${links(role, language, activeRoute)}</nav><div class="sidebar-city" aria-hidden="true"><div class="sidebar-buildings"><i></i><i></i><i></i><i></i><i></i><i></i></div><strong>${language === "hi" ? "आपकी आवाज़, बेहतर शहर" : "Your Voice Builds a Better City"}</strong></div></aside>`;
}

export function mobileNavigation(role, language, activeRoute) {
  return `<nav class="mobile-bottom-nav" aria-label="${translate("workspaceNavLabel", language)}">${links(role, language, activeRoute)}</nav>`;
}
export { navigation as roleNavigation };