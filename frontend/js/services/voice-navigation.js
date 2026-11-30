import { roleNavigation } from "../components/navigation.js";

const routes = [
  { path: "settings", en: "settings", hi: "सेटिंग", phrases: ["settings", "preferences", "सेटिंग"] },
  { path: "history/drafts", en: "saved drafts", hi: "सहेजे गए ड्राफ़्ट", phrases: ["draft", "drafts", "saved drafts", "ड्राफ़्ट", "मसौदा"] },
  { path: "work-orders", en: "assigned work", hi: "सौंपा गया काम", phrases: ["assigned work", "work orders", "assignments", "assigned inspections", "सौंपा गया काम", "आवंटित निरीक्षण"] },
  { path: "report/new", en: "new report", hi: "नई शिकायत", phrases: ["new report", "report a problem", "new complaint", "start a new inspection", "new inspection", "नई शिकायत", "समस्या बताएँ", "नया निरीक्षण"] },
  { path: "history", en: "report history", hi: "रिपोर्ट इतिहास", phrases: ["report history", "my reports", "complaints", "work history", "submitted reports", "रिपोर्ट इतिहास", "मेरी रिपोर्ट", "शिकायतें"] },
  { path: "directory", en: "municipal directory", hi: "नगर निर्देशिका", phrases: ["directory", "contacts", "निर्देशिका", "संपर्क"] },
  { path: "asset-map", en: "asset map", hi: "संपत्ति मानचित्र", phrases: ["asset map", "map", "location", "मानचित्र", "स्थान"] },
  { path: "supervisor/review", en: "review queue", hi: "समीक्षा सूची", phrases: ["review queue", "review reports", "समीक्षा"] },
  { path: "workspace/supervisor/assign-work", en: "assign work", hi: "कार्य सौंपें", phrases: ["assign work", "कार्य सौंपें"] },
  { path: "workspace/supervisor/team-management", en: "team management", hi: "टीम प्रबंधन", phrases: ["team management", "contractors", "टीम", "ठेकेदार"] },
  { path: "workspace/supervisor/analytics", en: "analytics", hi: "विश्लेषण", phrases: ["analytics", "reports and analytics", "विश्लेषण"] },
  { path: "workspace/worker/navigation", en: "navigation", hi: "नेविगेशन", phrases: ["navigation", "नेविगेशन"] },
  { path: "workspace/municipal_officer/citizen-complaints", en: "citizen complaints", hi: "नागरिक शिकायतें", phrases: ["citizen complaints", "नागरिक शिकायतें"] },
  { path: "workspace/municipal_officer/departments", en: "departments", hi: "विभाग", phrases: ["departments", "department management", "विभाग"] },
  { path: "workspace/municipal_officer/inspection-reports", en: "inspection reports", hi: "निरीक्षण रिपोर्ट", phrases: ["inspection reports", "निरीक्षण रिपोर्ट"] },
  { path: "workspace/municipal_officer/task-allocation", en: "task allocation", hi: "कार्य आवंटन", phrases: ["task allocation", "कार्य आवंटन"] },
  { path: "workspace/municipal_officer/resolution-tracking", en: "resolution tracking", hi: "समाधान की स्थिति", phrases: ["resolution tracking", "समाधान की स्थिति"] }
];

export function resolveWorkspaceVoiceCommand(text, role, language = "en") {
  if (!role) return null;
  const input = String(text || "").trim().toLocaleLowerCase();
  const roleRoutes = roleNavigation[role] || [];
  const homeRoute = `home/${role}`;
  if ((/\b(dashboard|home|go back)\b/i.test(input) || ["डैशबोर्ड", "मुख्य पृष्ठ", "वापस जाएँ"].some(phrase => input.includes(phrase))) && roleRoutes.some(([route]) => route === homeRoute)) {
    return { route: homeRoute, label: language === "hi" ? "मुख्य पृष्ठ" : "dashboard" };
  }
  const match = routes.find(item => roleRoutes.some(([route]) => route === item.path)
    && item.phrases.some(phrase => input.includes(phrase.toLocaleLowerCase())));
  return match ? { route: match.path, label: language === "hi" ? match.hi : match.en } : null;
}
