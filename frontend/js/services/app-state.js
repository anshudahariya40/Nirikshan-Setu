import en from "../locales/en.js";
import hi from "../locales/hi.js";

const STORAGE_KEY = "nirikshan-ai-p0";
const dictionaries = { en, hi };
let storageKey = STORAGE_KEY;
const emptyData = () => ({
  language: "en",
  startupMicrophoneGranted: false,
  activeProfileId: null,
  demoMode: false,
  demoRole: "inspector",
  onboarding: { role: "citizen", demo: false, answers: {} },
  profiles: [],
  reports: [],
  demoReports: [],
  drafts: [],
  demoDrafts: [],
  workOrders: [],
  demoWorkOrders: [],
  settings: { voiceSpeed: 1, voiceMode: true, notifications: true, walkthroughs: {} }
});

function readData(key = storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (!saved || typeof saved !== "object") return emptyData();
    return {
      ...emptyData(),
      ...saved,
      onboarding: { ...emptyData().onboarding, ...saved.onboarding, answers: { ...saved.onboarding?.answers } },
      settings: { ...emptyData().settings, ...saved.settings, walkthroughs: { ...saved.settings?.walkthroughs } }
    };
  } catch {
    return emptyData();
  }
}

let state = readData();
const listeners = new Set();
document.documentElement.lang = state.language;

function persist() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function commit(mutator, notifyChange = true) {
  const previous = state;
  state = {
    ...state,
    profiles: [...state.profiles],
    reports: [...state.reports],
    demoReports: [...state.demoReports],
    drafts: [...state.drafts],
    demoDrafts: [...state.demoDrafts],
    workOrders: [...state.workOrders],
    demoWorkOrders: [...state.demoWorkOrders],
    onboarding: { ...state.onboarding, answers: { ...state.onboarding.answers } },
    settings: { ...state.settings, walkthroughs: { ...state.settings.walkthroughs } }
  };
  try {
    mutator();
    persist();
  } catch (error) {
    state = previous;
    throw error;
  }
  if (notifyChange) notify();
}

function notify() {
  listeners.forEach(listener => listener(getState()));
}

export function getState() {
  return { ...state };
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setUserScope(subject) {
  const nextStorageKey = subject ? `${STORAGE_KEY}:user:${encodeURIComponent(subject)}` : STORAGE_KEY;
  if (nextStorageKey === storageKey) return;
  storageKey = nextStorageKey;
  state = readData(storageKey);
  document.documentElement.lang = state.language;
  notify();
}

export function translate(key, language = state.language) {
  return dictionaries[language]?.[key] ?? dictionaries.en[key] ?? key;
}

export function setLanguage(language) {
  if (!Object.hasOwn(dictionaries, language)) return;
  const previous = state.language;
  state.language = language;
  document.documentElement.lang = language;
  try {
    persist();
  } catch (error) {
    state.language = previous;
    document.documentElement.lang = previous;
    throw error;
  }
  notify();
}

export function completeStartupSetup() {
  commit(() => {
    state.startupMicrophoneGranted = true;
  });
}

export function setVoiceState(voiceState) {
  state.voiceState = voiceState;
  notify();
}

export function setOnboarding(patch) {
  commit(() => {
    state.onboarding = { ...state.onboarding, ...patch, answers: patch.answers ?? state.onboarding.answers };
  });
}

export function setOnboardingAnswer(field, value) {
  commit(() => {
    state.onboarding.answers = { ...state.onboarding.answers, [field]: value };
  }, false);
}

export function updateSettings(patch) {
  commit(() => {
    state.settings = { ...state.settings, ...patch };
  });
}

export function isWalkthroughComplete(scope) {
  return Boolean(state.settings.walkthroughs?.[scope]);
}

export function completeWalkthrough(scope) {
  commit(() => {
    state.settings.walkthroughs = { ...state.settings.walkthroughs, [scope]: true };
  });
}

export function saveProfile(profile) {
  const saved = { ...profile, id: profile.id || `USR-${Date.now().toString(36).toUpperCase()}`, createdAt: new Date().toISOString() };
  commit(() => {
    state.profiles = [...state.profiles, saved];
    state.activeProfileId = saved.id;
    state.demoMode = false;
    state.onboarding = { role: saved.role, demo: false, answers: {} };
  });
  return saved;
}

export function updateProfile(id, patch) {
  const existing = state.profiles.find(profile => profile.id === id);
  if (!existing) throw new Error("The selected local profile could not be found.");
  const saved = { ...existing, ...patch, id, updatedAt: new Date().toISOString() };
  commit(() => {
    state.profiles = state.profiles.map(profile => profile.id === id ? saved : profile);
    state.onboarding = { role: saved.role, demo: false, answers: {} };
  });
  return saved;
}

export function getActiveProfile() {
  return state.profiles.find(profile => profile.id === state.activeProfileId) || null;
}

export function setActiveProfile(id) {
  if (id !== null && !state.profiles.some(profile => profile.id === id)) {
    throw new Error("The selected local profile could not be found.");
  }
  commit(() => {
    state.activeProfileId = id;
    state.demoMode = false;
  });
}

export function enterDemo(role) {
  commit(() => {
    state.demoRole = role;
    state.demoMode = true;
    state.activeProfileId = null;
  });
}

export function setDemoRole(role) {
  commit(() => {
    state.demoRole = role;
  });
}

export function signOut() {
  commit(() => {
    state.activeProfileId = null;
    state.demoMode = false;
  });
}

function newReportId() {
  const taken = new Set([...state.reports, ...state.demoReports].map(report => report.id));
  let id;
  do {
    const uuid = globalThis.crypto?.randomUUID?.().replace(/-/g, "").slice(0, 8).toUpperCase();
    const suffix = uuid || Math.random().toString(36).slice(2, 10).toUpperCase();
    id = `NIR-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${suffix}`;
  } while (taken.has(id));
  return id;
}

export function saveReport(report, demo = false) {
  const saved = {
    ...report,
    id: report.id || newReportId(),
    createdAt: report.createdAt || new Date().toISOString(),
    status: report.status || "Reported",
    demo,
    profileId: demo ? null : state.activeProfileId,
    organizationScope: demo ? null : getActiveProfile()?.organization || getActiveProfile()?.company || null
  };
  const key = demo ? "demoReports" : "reports";
  commit(() => {
    state[key] = [saved, ...state[key]];
  });
  return saved;
}

export function getReports(demo = false) {
  if (demo) return [...state.demoReports];
  if (!state.activeProfileId) return [];
  return state.reports.filter(report => report.profileId === state.activeProfileId);
}

export function getReport(id, demo = false) {
  return getReports(demo).find(report => report.id === id) || null;
}

export function updateReport(id, patch, demo = false) {
  const key = demo ? "demoReports" : "reports";
  if (!getReports(demo).some(report => report.id === id)) throw new Error("The report could not be found in this workspace.");
  let updated = null;
  commit(() => {
    state[key] = state[key].map(report => {
      if (report.id !== id) return report;
      updated = { ...report, ...patch, updatedAt: new Date().toISOString() };
      return updated;
    });
  });
  if (!updated) throw new Error("The report could not be found.");
  return updated;
}

export function saveDraft(draft, demo = false) {
  const key = demo ? "demoDrafts" : "drafts";
  const saved = {
    ...draft,
    id: draft.id || `DRF-${Date.now().toString(36).toUpperCase()}`,
    updatedAt: new Date().toISOString(),
    demo,
    profileId: demo ? null : state.activeProfileId
  };
  commit(() => {
    state[key] = [saved, ...state[key].filter(item => item.id !== saved.id)];
  });
  return saved;
}

export function getDrafts(demo = false) {
  if (demo) return [...state.demoDrafts];
  if (!state.activeProfileId) return [];
  return state.drafts.filter(draft => draft.profileId === state.activeProfileId);
}

export function createWorkOrder(workOrder, demo = false) {
  if (!getReport(workOrder.reportId, demo)) throw new Error("A work order must be linked to a report in this workspace.");
  const saved = {
    ...workOrder,
    id: `WO-${Date.now().toString(36).toUpperCase()}`,
    status: "Assigned",
    demo,
    profileId: demo ? null : state.activeProfileId
  };
  const key = demo ? "demoWorkOrders" : "workOrders";
  commit(() => {
    state[key] = [saved, ...state[key]];
  });
  return saved;
}

export function getWorkOrders(demo = false) {
  if (demo) return [...state.demoWorkOrders];
  if (!state.activeProfileId) return [];
  return state.workOrders.filter(order => order.profileId === state.activeProfileId);
}

export function deleteDraft(id, demo = false) {
  const key = demo ? "demoDrafts" : "drafts";
  commit(() => {
    state[key] = state[key].filter(item => item.id !== id || (!demo && item.profileId !== state.activeProfileId));
  });
}

export function exportUserData() {
  const profile = getActiveProfile();
  return {
    exportedAt: new Date().toISOString(),
    profile,
    reports: getReports(false),
    drafts: getDrafts(false),
    workOrders: getWorkOrders(false),
    settings: { ...state.settings }
  };
}

export function clearAllLocalData() {
  localStorage.removeItem(STORAGE_KEY);
  state = emptyData();
  document.documentElement.lang = state.language;
  notify();
}
