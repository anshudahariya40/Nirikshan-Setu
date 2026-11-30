import { currentRoute, navigate, onRouteChange, hasExplicitRoute } from "./router.js";
import {
  clearAllLocalData, completeWalkthrough, createWorkOrder, deleteDraft, enterDemo, exportUserData,
  getActiveProfile, getDrafts, getReport, getReports, getState, getWorkOrders, isWalkthroughComplete,
  completeStartupSetup, saveDraft, saveProfile, saveReport, setActiveProfile, setDemoRole, setLanguage, setOnboarding, setOnboardingAnswer,
  setUserScope, subscribe, translate, updateProfile, updateReport, updateSettings
} from "./services/app-state.js";
import { welcomePage } from "./pages/welcome.js";
import { loginPage } from "./pages/login.js";
import {
  permissionPage, registrationConfirmationPage, registrationPage, roleSelectionPage
} from "./pages/onboarding.js";
import { homePage } from "./pages/home.js";
import { workspaceShell } from "./components/workspace-shell.js";
import { resolveWorkspaceVoiceCommand } from "./services/voice-navigation.js";
import { roleHomePage, workspaceModulePage } from "./pages/role-workspace.js";
import { historyPage, reportEditorPage, reportReviewPage, reportViewPage } from "./pages/reports.js";
import { settingsPage } from "./pages/settings.js";
import { directoryPage } from "./pages/directory.js";
import { contractorFeaturePage, supervisorReviewPage, workOrdersPage } from "./pages/operations.js";
import { VoiceController } from "./voice/controller.js";
import { validateRegistration, normalizeIndianMobile, registrationSchemas, nextRegistrationQuestion } from "./services/registration-schema.js";
import { emptyReport, validateReport } from "./services/report-schema.js";
import { interpretObservation } from "./services/interpretation-service.js";
import { downloadReportPdf } from "./services/pdf-service.js";
import { toast } from "./components/feedback.js";
import {
  initializeAuth as initializeAuthSession, login as startAuthLogin,
  logout as endAuthSession, register as startAuthRegistration, submitComplaint,
  sendLoginOtp, verifyLoginOtp
} from "./services/auth-service.js";

const app = document.querySelector("#app");
let voiceMessage = "";
let liveVoiceState = "ready";
let permissionMessage = "";
let registrationErrors = {};
let reportErrors = {};
let reportDraft = null;
let reportDraftId = null;
let reportDemo = false;
let walkthroughMode = false;
let directoryFilters = {};
let lastRenderedRoute = "";
let autoListeningRoute = "";
let pendingReportField = null;
let startupPermissionMessageKey = "";
let microphoneAccessDenied = false;
let authReady = false;
let authUser = null;
let authErrorKey = "";
let signupDraft = {};
let signupErrors = {};
let loginPhone = "";
let loginErrors = {};
let loginOtpDraft = { name: "", mobile: "", otp: "" };
let loginOtpVerificationInProgress = false;
let loginOtpSent = false;
let loginVoiceStep = "";

const voice = new VoiceController({
  onState: ({ state, detail }) => {
    liveVoiceState = state;
    updateVoiceIndicators(state, detail);
    if (state === "denied" && detail !== "permission-required") {
      blockForMicrophone(detail === "not-allowed" || detail === "service-not-allowed" || detail === "NotAllowedError" || detail === "SecurityError" ? "denied" : "unavailable");
    }
  },
  onInterim: text => {
    voiceMessage = text;
    updateTranscript(text);
  },
  onResult: text => handleVoiceResult(text).catch(showError)
});

function t(key) {
  return translate(key, getState().language);
}

function startupSetupDialog(language) {
  const translateForLanguage = key => translate(key, language);
  if (microphoneAccessDenied) {
    return `<dialog class="startup-dialog" data-startup-setup aria-labelledby="startup-denied-title">
      <div class="overline"><span class="overline-mark"></span>${translateForLanguage("startupSetupLabel")}</div>
      <h2 id="startup-denied-title">${translateForLanguage("startupDeniedTitle")}</h2>
      <p>${translateForLanguage(startupPermissionMessageKey)}</p>
      <p>${translateForLanguage("startupDeniedDescription")}</p>
      <div class="button-row">
        <button class="button button-primary" type="button" data-action="exit-website">${translateForLanguage("startupExitWebsite")}</button>
      </div>
    </dialog>`;
  }
  return `<dialog class="startup-dialog" data-startup-setup aria-labelledby="startup-setup-title">
    <div class="startup-mic-visual" aria-hidden="true">
      <span class="startup-mic-wave startup-mic-wave-left"><i></i><i></i><i></i><i></i></span>
      <span class="startup-mic-rings"><span class="startup-mic-core" aria-hidden="true"></span></span>
      <span class="startup-mic-wave startup-mic-wave-right"><i></i><i></i><i></i><i></i></span>
    </div>
    <h2 id="startup-setup-title">${translateForLanguage("startupEnableTitle")}</h2>
    <p class="startup-description">${translateForLanguage("startupEnableDescription")}</p>
    <label class="startup-language-field" for="startup-language">${translateForLanguage("startupLanguageLabel")}
      <select class="startup-language-select" id="startup-language" data-startup-language size="2">
        <option value="en" ${language === "en" ? "selected" : ""}>English</option>
        <option value="hi" ${language === "hi" ? "selected" : ""}>हिन्दी</option>
      </select>
    </label>
    <div class="button-row">
      <button class="button button-primary startup-primary" type="button" data-action="startup-allow-microphone">${translateForLanguage("startupAllowMic")}</button>
    </div>
  </dialog>`;
}

function blockForMicrophone(reason) {
  microphoneAccessDenied = true;
  startupPermissionMessageKey = reason === "denied" ? "startupPermissionDenied" : "startupPermissionUnavailable";
  render();
}

async function startVoiceInput(retry = false) {
  if (!voice.authorized) {
    const result = await voice.requestPermission();
    if (!result.granted) {
      if (!microphoneAccessDenied) blockForMicrophone(result.reason);
      return;
    }
    if (!result.recognitionAvailable) {
      toast(t("permissionSpeechUnavailable"));
      return;
    }
  }
  voice.startListening({ retry });
}

function showError(error) {
  console.error(error);
  toast(t("actionFailed"));
}

function scopeOtpUser(user, name = "") {
  const language = getState().language;
  setUserScope(user.sub);
  const profileName = String(name || user.name || "").trim();
  if (profileName) {
    setOnboarding({ role: "citizen", demo: false, answers: { name: profileName, mobile: user.mobile } });
    const state = getState();
    const existingProfile = state.profiles.find(profile => profile.mobile === user.mobile);
    if (existingProfile) {
      updateProfile(existingProfile.id, {
        role: "citizen",
        name: profileName,
        mobile: user.mobile,
        district: user.district || "",
        city: user.city || ""
      });
    } else {
      saveProfile({
        role: "citizen",
        name: profileName,
        mobile: user.mobile,
        district: user.district || "",
        city: user.city || ""
      });
    }
  }
  if (language === "hi") setLanguage(language);
  completeStartupSetup();
}

function startHindiEntryFlow() {
  voice.setAlwaysListening(true);
  loginVoiceStep = "consent";
  voiceMessage = "क्या आप लॉग इन करना चाहेंगे ?";
  render();
  voice.setLanguage("hi");
  updateTranscript(voiceMessage);
  voice.speak(voiceMessage, { resume: true, newTurn: true });
}

async function sendCustomerLoginOtp(resend = false) {
  loginOtpDraft.name = document.querySelector("#login-name")?.value?.trim() || loginOtpDraft.name;
  if (!loginOtpDraft.name) {
    loginErrors = { name: "requiredMissing" };
    render();
    document.querySelector("#login-name")?.focus();
    return false;
  }
  loginOtpDraft.mobile = document.querySelector("#login-phone")?.value?.trim() || loginOtpDraft.mobile;
  const mobile = normalizeIndianMobile(loginOtpDraft.mobile);
  if (!mobile) {
    loginErrors = { mobile: "invalidPhone" };
    render();
    return false;
  }
  if (!authReady || authErrorKey) return false;

  loginOtpDraft.mobile = mobile;
  loginPhone = mobile;
  try {
    await sendLoginOtp(mobile, getState().language, loginOtpDraft.name, resend);
    loginOtpSent = true;
    if (!resend) loginOtpDraft.otp = "";
    loginErrors = {};
    loginVoiceStep = "otp";
    if (getState().language === "hi") {
      voiceMessage = resend
        ? "वही ओटीपी फिर से भेजा गया है।"
        : "ओटीपी डिलीवरी के लिए कतार में रखा गया है।";
    }
    render();
    if (getState().language === "hi") {
      voice.speak("ओटीपी बताइए।", { resume: true, newTurn: true });
    } else {
      document.querySelector("#login-otp")?.focus();
    }
    return true;
  } catch (error) {
    if (error.code === "OTP_SESSION_MISSING" || error.code === "OTP_ATTEMPTS_EXCEEDED") {
      loginOtpSent = false;
      loginOtpDraft.otp = "";
    }
    loginErrors = {
      otpSend: error.code === "OTP_SESSION_MISSING"
        ? "authOtpResendUnavailable"
        : error.code === "OTP_ATTEMPTS_EXCEEDED"
          ? "authOtpAttemptsExceeded"
        : error.code === "AUTH_SECRET_NOT_CONFIGURED"
        ? "authOtpSecretMissing"
        : error.code === "OTP_DELIVERY_NOT_CONFIGURED"
        ? "authOtpConfigure"
        : error.code === "SMSGATE_AUTH_FAILED"
          ? "authOtpProviderAuth"
          : error.code === "SMSGATE_ACCESS_DENIED"
            ? "authOtpProviderPermission"
        : error.status === 429
        ? "authOtpWait"
        : error.status === 503
          ? "authOtpUnavailable"
          : "authOtpSendFailed"
    };
    render();
    return false;
  }
}

function normalizeSpokenDigits(value) {
  const words = {
    शून्य: "0", जीरो: "0", ज़ीरो: "0",
    एक: "1", दो: "2", तीन: "3", चार: "4", पांच: "5", पाँच: "5",
    छह: "6", छः: "6", सात: "7", आठ: "8", नौ: "9",
    zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5",
    six: "6", seven: "7", eight: "8", nine: "9",
    ज़ीरो: "0", वन: "1", टू: "2", थ्री: "3", फोर: "4", फाइव: "5",
    सिक्स: "6", सेवन: "7", एट: "8", नाइन: "9"
  };
  const tokens = String(value)
    .replace(/[०-९]/g, digit => String("०१२३४५६७८९".indexOf(digit)))
    .toLocaleLowerCase("hi-IN")
    .match(/[a-z0-9\u0900-\u097f]+/g) || [];
  return tokens.map(token => words[token] || (/^\d+$/.test(token) ? token : "")).join("");
}

function normalizeOtpCode(value) {
  const zeroes = [0x30, 0x660, 0x6f0, 0x966, 0xff10];
  return Array.from(String(value ?? ""), character => {
    const point = character.codePointAt(0);
    const zero = zeroes.find(start => point >= start && point <= start + 9);
    return zero === undefined ? character : String(point - zero);
  }).join("").replace(/\s/g, "");
}

async function applyHindiLoginSpeech(text) {
  const answer = text.trim();
  if (loginVoiceStep === "consent") {
    const words = answer
      .toLocaleLowerCase("hi-IN")
      .replace(/[.,!?।]/g, " ")
      .split(/\s+/)
      .filter(Boolean);
    const declined = words.some(word => ["no", "नहीं", "नही", "ना"].includes(word));
    const accepted = words.some(word => ["yes", "यस", "हाँ", "हां", "हव", "जी"].includes(word));
    if (accepted && !declined) {
      loginOtpDraft = { name: "", mobile: "", otp: "" };
      loginOtpSent = false;
      loginErrors = {};
      loginVoiceStep = "name";
      navigate("login", { replace: true });
      voiceMessage = "अपना नाम बताइए।";
      render();
      voice.speak(voiceMessage, { resume: true, newTurn: true });
      return;
    }
    if (declined) {
      loginVoiceStep = "";
      voice.setAlwaysListening(false);
      voiceMessage = "ठीक है। आप वेबसाइट देख सकते हैं।";
      render();
      updateTranscript(voiceMessage);
      voice.speak(voiceMessage, { resume: false, newTurn: true });
      return;
    }
    voiceMessage = "कृपया हाँ या नहीं बताइए।";
    render();
    updateTranscript(voiceMessage);
    voice.speak(voiceMessage, { resume: true, newTurn: true });
    return;
  }
  if (loginVoiceStep === "name") {
    const name = answer
      .replace(/^(?:मेरा नाम|मुझे नाम|नाम)\s*/u, "")
      .replace(/\s*(?:है|जी)$/u, "")
      .trim();
    if (!name) {
      voiceMessage = "अपना नाम बताइए।";
      voice.speak(voiceMessage, { resume: true, newTurn: true });
      return;
    }
    loginOtpDraft.name = name;
    loginVoiceStep = "mobile";
    voiceMessage = "अपना मोबाइल नंबर बताइए।";
    render();
    voice.speak(voiceMessage, { resume: true, newTurn: true });
    return;
  }
  if (loginVoiceStep === "mobile") {
    loginOtpDraft.mobile = normalizeSpokenDigits(answer);
    loginPhone = loginOtpDraft.mobile;
    render();
    const sent = await sendCustomerLoginOtp();
    if (!sent) {
      loginVoiceStep = "mobile";
      voiceMessage = "ओटीपी नहीं भेजा जा सका। कृपया मोबाइल नंबर जाँचें और फिर से बताइए।";
      voice.speak(voiceMessage, { resume: true, newTurn: true });
    }
    return;
  }
  if (loginVoiceStep === "otp") {
    if (loginOtpVerificationInProgress) return;
    loginOtpDraft.otp = normalizeSpokenDigits(answer).replace(/\s/g, "");
    render();
    if (!/^\d{6}$/.test(loginOtpDraft.otp)) {
      voiceMessage = "छह अंकों का ओटीपी बताइए।";
      voice.speak(voiceMessage, { resume: true, newTurn: true });
      return;
    }
    try {
      loginOtpVerificationInProgress = true;
      authUser = await verifyLoginOtp(loginOtpDraft.mobile, loginOtpDraft.otp, loginOtpDraft.name);
    } catch (error) {
      loginErrors = {
        credentials: error.status === 429
          ? "authOtpWait"
          : error.code === "OTP_INCORRECT"
            ? "authOtpIncorrect"
            : error.code === "NAME_REQUIRED"
              ? "requiredMissing"
              : "authOtpInvalid"
      };
      loginVoiceStep = "otp";
      render();
      voiceMessage = error.code === "OTP_INCORRECT" || error.code === "OTP_INVALID_OR_EXPIRED"
        ? "ओटीपी गलत है या समाप्त हो गया है। नया ओटीपी माँगें।"
        : "लॉगिन नहीं हो सका। कृपया फिर से प्रयास करें।";
      voice.speak(voiceMessage, { resume: true, newTurn: true });
      return;
    } finally {
      loginOtpVerificationInProgress = false;
    }
    scopeOtpUser(authUser, loginOtpDraft.name);
    loginOtpSent = false;
    loginOtpDraft = { name: "", mobile: "", otp: "" };
    loginVoiceStep = "";
    navigate(signedInHomeRoute(), { replace: true });
    render();
  }
}

function activeRole(state = getState()) {
  return state.demoMode ? state.demoRole : getActiveProfile()?.role || null;
}

function homeRoute(role) {
  return `home/${role}`;
}

function signedInHomeRoute() {
  return homeRoute(getActiveProfile()?.role || "citizen");
}

function ensureSignedInProfile() {
  if (!getActiveProfile() && authUser) {
    saveProfile({ role: "citizen", name: authUser.name || "Citizen", mobile: authUser.mobile || "" });
  }
}

function walkthroughScope(state, role) {
  const profile = getActiveProfile();
  return state.demoMode ? `demo:${role}` : `profile:${profile?.id || "none"}:${role}`;
}

function currentVoiceKey(state) {
  const keys = {
    ready: "voiceState_ready", requesting: "permissionWaiting", listening: "voiceState_listening",
    processing: "voiceState_processing", speaking: "voiceState_speaking", paused: "voiceState_paused",
    denied: "permissionDenied", unsupported: "permissionUnsupported", "network-error": "voiceState_networkError",
    "no-speech": "voiceState_noSpeech", "manual-fallback": "voiceState_manualFallback",
    error: "voiceState_error", confirmation: "voiceState_confirmation"
  };
  return keys[state] || "voiceState_error";
}

function updateVoiceIndicators(state, detail = "") {
  document.querySelectorAll("[data-workspace-voice-state]").forEach(indicator => {
    const micDisabled = !getState().settings.voiceMode;
    indicator.dataset.workspaceVoiceState = state;
    indicator.textContent = t(micDisabled ? "voiceDisabled" : currentVoiceKey(state));
  });
  document.querySelectorAll(".status-indicator").forEach(indicator => {
    indicator.dataset.state = state;
    indicator.textContent = t(currentVoiceKey(state));
  });
  document.querySelectorAll("[data-voice-state]").forEach(panel => {
    panel.dataset.voiceState = state;
  });
  if (state === "denied" || state === "unsupported" || state === "network-error" || state === "no-speech" || state === "manual-fallback" || state === "error") {
    const message = t(currentVoiceKey(state));
    if (location.hash.includes("permission")) permissionMessage = message;
    voiceMessage = message;
    updateTranscript(message);
    if (detail) console.warn("Voice operation:", detail);
  }
  document.querySelectorAll('[data-action="listen-registration"], [data-action="speak-report"]').forEach(button => {
    button.disabled = state === "requesting" || state === "listening" || state === "speaking" || state === "processing";
  });
  document.querySelectorAll('[data-action="listen-public-voice"]').forEach(button => {
    const listening = state === "listening";
    button.disabled = state === "requesting" || state === "speaking" || state === "processing";
    button.setAttribute("aria-pressed", String(listening));
    button.setAttribute("aria-label", t(listening ? "stopVoice" : "startVoice"));
  });
}

function updateTranscript(text) {
  document.querySelectorAll("#voice-transcript, #global-voice-transcript, #account-voice-transcript").forEach(node => {
    node.textContent = text;
  });
}

function render() {
  const state = getState();
  voice.setLanguage(state.language);
  voice.setSpeed(state.settings.voiceSpeed);
  let route = currentRoute();
  const profile = getActiveProfile();
  const role = activeRole(state);

  if (!hasExplicitRoute()) {
    route = state.language === "hi" && !authUser
      ? "login"
      : profile ? homeRoute(profile.role) : state.demoMode ? homeRoute(state.demoRole) : "welcome";
    navigate(route, { replace: true });
  }

  const publicRoutes = ["welcome", "login", "register", "demo/roles"];
  const demoWorkspaceRoutes = [
    "home/citizen", "home/inspector", "home/contractor", "home/supervisor",
    "report/new", "report/review", "history", "history/drafts", "settings",
    "directory", "supervisor/review", "work-orders", "projects", "team"
  ];
  const publicDemoRoute = route === "demo/roles"
    || state.demoMode && (demoWorkspaceRoutes.includes(route) || route.startsWith("report/view/"));
  const requiresAuthentication = !publicRoutes.includes(route) && !publicDemoRoute;
  if (!authReady && requiresAuthentication) {
    route = "login";
  } else if (authReady && !authUser && requiresAuthentication) {
    navigate("login", { replace: true });
    route = "login";
  } else if (authReady && authUser && (route === "login" || route === "register" || route === "welcome")) {
    navigate(signedInHomeRoute(), { replace: true });
    route = currentRoute();
  }

  const guardedRoutes = ["report/new", "report/review", "history", "history/drafts", "settings", "directory", "supervisor/review", "work-orders", "projects", "team"];
  if (guardedRoutes.includes(route) || route.startsWith("report/view/")) {
    if (!role) {
      navigate("welcome", { replace: true });
      route = "welcome";
    }
  }

  if (role) {
    const restrictedRole = (route === "projects" || route === "team") && role !== "contractor"
      || route === "supervisor/review" && role !== "supervisor"
      
      
      || route === "report/new" && role === "supervisor";
    if (restrictedRole) {
      navigate(homeRoute(role), { replace: true });
      route = homeRoute(role);
    }
  }

  if (route.startsWith("home/") && !role) {
    navigate("welcome", { replace: true });
    route = "welcome";
  }

  if (route.startsWith("home/") && role && route !== homeRoute(role)) {
    navigate(homeRoute(role), { replace: true });
    route = homeRoute(role);
  }

  const language = state.language;
  const routeChanged = route !== lastRenderedRoute;
  const moveFocus = routeChanged && Boolean(lastRenderedRoute);
  lastRenderedRoute = route;
  let html = "";
  if (route === "login" || route === "register") {
    html = loginPage(
      language,
      authReady,
      authErrorKey,
      route === "register",
      route === "register" ? signupDraft : { ...loginOtpDraft, mobile: loginOtpDraft.mobile || loginPhone },
      route === "register" ? signupErrors : loginErrors,
      voiceStateForPage(), voiceMessage, loginOtpSent
    );
  } else if (route === "welcome") {
    html = welcomePage(language, authUser ? state.profiles : []);
  } else if (route === "onboarding/roles") {
    html = roleSelectionPage(language, state.onboarding.role, false);
  } else if (route === "demo/roles") {
    html = roleSelectionPage(language, state.demoRole, true);
  } else if (route === "onboarding/permission") {
    html = permissionPage(language, state.onboarding.role, voiceStateForPage(), permissionMessage);
  } else if (route === "onboarding/registration") {
    html = registrationPage(language, state.onboarding, voiceStateForPage(), voiceMessage, registrationErrors);
  } else if (route === "onboarding/confirm") {
    html = registrationConfirmationPage(language, state.onboarding.role, state.onboarding.answers);
  } else if (route.startsWith("home/") && role) {
    const demo = state.demoMode;
    html = role === "worker" || role === "municipal_officer"
      ? roleHomePage(language, role, demo ? null : profile, demo, voiceStateForPage(), voiceMessage, state.settings, getReports(demo), getWorkOrders(demo))
      : homePage(language, role, demo ? null : profile, getReports(demo), getDrafts(demo), demo, isWalkthroughComplete(walkthroughScope(state, role)), voiceStateForPage(), voiceMessage, state.settings, getWorkOrders(demo));
  } else if (route === "report/new" && role) {
    if (!reportDraft) reportDraft = emptyReport(role, profile);
    html = reportEditorPage(language, role, reportDraft, {
      demo: reportDemo || state.demoMode, walkthrough: walkthroughMode,
      voiceState: voiceStateForPage(), voiceMessage, errors: reportErrors
    });
  } else if (route === "report/review" && role) {
    if (!reportDraft) {
      navigate("report/new", { replace: true });
      return;
    }
    html = reportReviewPage(language, role, reportDraft, { demo: reportDemo || state.demoMode, walkthrough: walkthroughMode });
  } else if (route === "history" || route === "history/drafts") {
    html = historyPage(language, role, profile, getReports(state.demoMode), getDrafts(state.demoMode), route === "history/drafts", state.demoMode);
  } else if (route === "settings") {
    html = settingsPage(language, role, profile, state.settings, state.demoMode);
  } else if (route === "directory") {
    html = directoryPage(language, role, profile, state.demoMode, directoryFilters);
  } else if (route === "supervisor/review") {
    html = supervisorReviewPage(language, role, profile, getReports(state.demoMode), state.demoMode);
  } else if (route === "work-orders") {
    html = workOrdersPage(language, role, profile, getWorkOrders(state.demoMode), state.demoMode);
  } else if (route.startsWith("workspace/")) {
    const [, routeRole, moduleKey] = route.split("/");
    if (routeRole !== role) {
      navigate(homeRoute(role), { replace: true });
      return;
    }
    html = workspaceModulePage(language, role, route, profile, state.demoMode, voiceStateForPage(), voiceMessage, state.settings);
  } else if (route === "asset-map") {
    html = workspaceModulePage(language, role, route, profile, state.demoMode, voiceStateForPage(), voiceMessage, state.settings);
  } else if (route === "projects" || route === "team") {
    html = contractorFeaturePage(language, role, profile, state.demoMode, route);
  } else if (route.startsWith("report/view/")) {
    const demoView = route.startsWith("report/view/demo/");
    const id = route.slice(demoView ? "report/view/demo/".length : "report/view/".length);
    const record = getReport(id, demoView || state.demoMode);
    if (!record) {
      navigate("history", { replace: true });
      return;
    }
    html = reportViewPage(language, role, profile, record, demoView || state.demoMode);
  } else {
    html = welcomePage(language, state.profiles);
  }

  if (microphoneAccessDenied) {
    html = `<main id="main" class="microphone-blocked">${startupSetupDialog(language)}</main>`;
  } else if (!state.startupMicrophoneGranted) {
    html += startupSetupDialog(language);
  }
  app.innerHTML = html;
  bindLanguagePicker();
  bindActions();
  bindForms();
  updateVoiceIndicators(voiceStateForPage());
  ensureHomeListening(route, state);
  const setupDialog = app.querySelector("[data-startup-setup]");
  if (setupDialog) {
    setupDialog.addEventListener("cancel", event => event.preventDefault());
    setupDialog.showModal();
  }
  if (moveFocus) {
    const main = document.querySelector("#main");
    if (main) {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
  }
}

function voiceStateForPage() {
  return liveVoiceState;
}

function ensureHomeListening(route, state) {
  const shouldListen = route.startsWith("home/") && state.startupMicrophoneGranted && state.settings.voiceMode !== false;
  if (!shouldListen) {
    autoListeningRoute = "";
    return;
  }
  if (autoListeningRoute === route || voice.active || liveVoiceState === "requesting") return;
  autoListeningRoute = route;
  voice.setAlwaysListening(true);
  const begin = () => {
    if (currentRoute() !== route || !getState().settings.voiceMode) return;
    voice.startListening();
  };
  if (voice.authorized) begin();
  else voice.requestPermission().then(result => {
    if (result.granted && result.recognitionAvailable) begin();
    else if (!result.granted && !microphoneAccessDenied) blockForMicrophone(result.reason);
  });
}

function bindLanguagePicker() {
  document.querySelectorAll("[data-language-picker], #language-picker").forEach(select => {
    select.addEventListener("change", event => {
      const focused = event.currentTarget.id;
      try {
        setLanguage(event.currentTarget.value);
        document.getElementById(focused)?.focus();
      } catch (error) {
        showError(error);
      }
    });
  });
  document.querySelector("[data-startup-language]")?.addEventListener("change", event => {
    const focused = event.currentTarget.id;
    try {
      setLanguage(event.currentTarget.value);
      document.getElementById(focused)?.focus();
    } catch (error) {
      showError(error);
    }
  });
}

function bindActions() {
  document.querySelectorAll("[data-action]").forEach(button => {
    button.addEventListener("click", () => handleAction(button).catch(showError));
  });
  if (!document.documentElement.dataset.sidebarEscapeBound) {
    document.documentElement.dataset.sidebarEscapeBound = "true";
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeSidebar();
    });
  }
  if (!document.documentElement.dataset.sidebarResizeBound) {
    document.documentElement.dataset.sidebarResizeBound = "true";
    window.addEventListener("resize", syncSidebarToggle);
  }
  syncSidebarToggle();
  document.querySelectorAll(".desktop-sidebar .workspace-nav a").forEach(link => {
    link.addEventListener("click", closeSidebar);
  });
  document.querySelectorAll("[data-role]").forEach(button => {
    button.addEventListener("click", () => {
      try {
        if (currentRoute() === "demo/roles") setDemoRole(button.dataset.role);
        else setOnboarding({ role: button.dataset.role });
      } catch (error) {
        showError(error);
      }
    });
  });
  document.querySelectorAll("[data-setting]").forEach(control => {
    control.addEventListener("change", () => {
      const key = control.dataset.setting;
      const value = control.type === "checkbox" ? control.checked : key === "voiceSpeed" ? Number(control.value) : control.value;
      try {
        updateSettings({ [key]: value });
        voice.setSpeed(getState().settings.voiceSpeed);
        toast(t("settingsSaved"));
      } catch (error) {
        showError(error);
        render();
      }
    });
  });
  document.querySelectorAll("[data-registration-field]").forEach(control => {
    control.addEventListener("input", () => {
      try {
        setOnboardingAnswer(control.dataset.registrationField, control.value);
        syncRegistrationProgress();
      } catch (error) {
        showError(error);
      }
    });
    control.addEventListener("change", () => {
      try {
        setOnboardingAnswer(control.dataset.registrationField, control.value);
        syncRegistrationProgress();
      } catch (error) {
        showError(error);
      }
    });
  });
  document.querySelectorAll("[data-report-field]").forEach(control => {
    const update = () => {
      if (reportDraft) reportDraft[control.dataset.reportField] = control.value;
      if (pendingReportField === control.dataset.reportField && control.value.trim()) pendingReportField = null;
    };
    control.addEventListener("input", update);
    control.addEventListener("change", update);
  });
  document.querySelectorAll("[data-remove-photo]").forEach(button => {
    button.addEventListener("click", () => {
      reportDraft.evidence.splice(Number(button.dataset.removePhoto), 1);
      render();
    });
  });
}

function bindForms() {
  const phoneLoginForm = document.querySelector("#phone-login-form");
  phoneLoginForm?.querySelector("#login-name")?.addEventListener("input", event => {
    if (loginOtpSent && event.currentTarget.value !== loginOtpDraft.name) {
      loginOtpSent = false;
      loginOtpDraft.otp = "";
      const resendButton = phoneLoginForm.querySelector('[data-action="resend-login-otp"]');
      if (resendButton) {
        resendButton.dataset.action = "send-login-otp";
        resendButton.textContent = t("authSendOtp");
      }
    }
    loginOtpDraft.name = event.currentTarget.value;
    delete loginErrors.name;
  });
  phoneLoginForm?.querySelector("#login-phone")?.addEventListener("input", event => {
    loginPhone = event.currentTarget.value;
    loginOtpDraft.mobile = loginPhone;
    loginOtpDraft.otp = "";
    loginOtpSent = false;
    const resendButton = phoneLoginForm.querySelector('[data-action="resend-login-otp"]');
    if (resendButton) {
      resendButton.dataset.action = "send-login-otp";
      resendButton.textContent = t("authSendOtp");
    }
    const otpInput = phoneLoginForm.querySelector("#login-otp");
    if (otpInput) {
      otpInput.disabled = true;
      otpInput.value = "";
    }
    const submitButton = phoneLoginForm.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    delete loginErrors.mobile;
    delete loginErrors.credentials;
  });
  phoneLoginForm?.querySelector("#login-otp")?.addEventListener("input", event => {
    loginOtpDraft.otp = event.currentTarget.value;
    delete loginErrors.credentials;
  });
  phoneLoginForm?.addEventListener("submit", async event => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (!authReady || authErrorKey) return;
    const name = String(formData.get("name") || "").trim();
    if (!name) {
      loginErrors = { name: "requiredMissing" };
      render();
      document.querySelector("#login-name")?.focus();
      return;
    }
    const mobile = normalizeIndianMobile(formData.get("mobile"));
    const code = normalizeOtpCode(formData.get("otp"));
    if (!mobile) {
      loginErrors = { mobile: "invalidPhone" };
      render();
      document.querySelector("#login-phone")?.focus();
      return;
    }
    if (!loginOtpSent) {
      loginErrors = { credentials: "authOtpSendFirst" };
      render();
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      loginErrors = { credentials: "authOtpRequired" };
      render();
      document.querySelector("#login-otp")?.focus();
      return;
    }
    loginOtpDraft = { name, mobile, otp: code };
    loginPhone = mobile;
    loginErrors = {};
    if (loginOtpVerificationInProgress) return;
    loginOtpVerificationInProgress = true;
    try {
      authUser = await verifyLoginOtp(mobile, code, name);
    } catch (error) {
      loginErrors = {
        credentials: error.status === 429
          ? "authOtpWait"
          : error.code === "OTP_INCORRECT"
            ? "authOtpIncorrect"
            : error.code === "NAME_REQUIRED"
              ? "requiredMissing"
          : error.status === 503
            ? "authOtpUnavailable"
            : "authOtpInvalid"
      };
      render();
      return;
    } finally {
      loginOtpVerificationInProgress = false;
    }
    scopeOtpUser(authUser, name);
    authErrorKey = "";
    loginOtpSent = false;
    loginOtpDraft = { name: "", mobile: "", otp: "" };
    loginVoiceStep = "";
    navigate(signedInHomeRoute(), { replace: true });
    render();
  });
  document.querySelectorAll("[data-signup-field]").forEach(control => {
    control.addEventListener("input", () => {
      signupDraft[control.dataset.signupField] = control.value;
      delete signupErrors[control.dataset.signupField];
    });
  });
  document.querySelector("#account-registration-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const values = {
      name: String(formData.get("name") || ""),
      mobile: String(formData.get("mobile") || ""),
      district: String(formData.get("district") || ""),
      city: String(formData.get("city") || "")
    };
    const password = String(formData.get("password") || "");
    const passwordConfirmation = String(formData.get("passwordConfirmation") || "");
    const result = validateRegistration("citizen", values);
    signupDraft = values;
    signupErrors = result.errors;
    if (Array.from(password).length < 12 || Array.from(password).length > 128) {
      signupErrors.password = "authPasswordLength";
    }
    if (password !== passwordConfirmation) {
      signupErrors.passwordConfirmation = "authPasswordsMismatch";
    }
    if (Object.keys(signupErrors).length) {
      render();
      const firstInvalid = Object.keys(signupErrors)[0];
      document.querySelector(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    if (!authReady || authErrorKey) return;
    try {
      authUser = await startAuthRegistration(signupDraft, password);
      setUserScope(authUser.sub);
      setOnboarding({ role: "citizen", demo: false, answers: signupDraft });
      signupErrors = {};
      signupDraft = {};
      navigate("onboarding/confirm", { replace: true });
    } catch (error) {
      if (error.status === 409) {
        signupErrors = { mobile: "authMobileAlreadyRegistered" };
        render();
      } else if (error.status === 400) {
        signupErrors = { password: "authPasswordLength" };
        render();
      } else {
        showError(error);
      }
    }
  });
  document.querySelector("#registration-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const state = getState();
    const result = validateRegistration(state.onboarding.role, state.onboarding.answers);
    registrationErrors = result.errors;
    if (!result.valid) {
      render();
      document.querySelector(`[data-registration-field="${Object.keys(result.errors)[0]}"]`)?.focus();
      return;
    }
    navigate("onboarding/confirm");
  });
  document.querySelector("#report-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const result = validateReport(reportDraft);
    reportErrors = result.errors;
    if (!result.valid) {
      render();
      document.querySelector(`[data-report-field="${Object.keys(result.errors)[0]}"]`)?.focus();
      return;
    }
    navigate("report/review");
  });
  document.querySelector("#directory-search")?.addEventListener("submit", event => {
    event.preventDefault();
    directoryFilters = Object.fromEntries(new FormData(event.currentTarget).entries());
    render();
  });
  document.querySelectorAll("[data-workorder-form]").forEach(form => {
    form.addEventListener("submit", event => {
      event.preventDefault();
      const reportId = form.dataset.workorderForm;
      const values = Object.fromEntries(new FormData(form).entries());
      createWorkOrder({
        reportId, assignedWorker: values.worker, dueDate: values.due,
        instructions: values.instructions
      }, getState().demoMode);
      toast(t("workOrderCreated"));
      render();
    });
  });
  document.querySelector("#report-photos")?.addEventListener("change", event => readPhotos(event.currentTarget.files).catch(showError));
}

function syncRegistrationProgress() {
  const onboarding = getState().onboarding;
  const required = registrationSchemas[onboarding.role].filter(field => field.required);
  const complete = required.filter(field => String(onboarding.answers[field.key] || "").trim()).length;
  const progress = Math.round((complete / required.length) * 100);
  const label = document.querySelector("[data-registration-progress]");
  const bar = document.querySelector("[data-registration-progress-bar]");
  if (label) label.textContent = `${progress}%`;
  if (bar) bar.style.width = `${progress}%`;
}

function isMobileSidebar() {
  return window.matchMedia("(max-width: 760px)").matches;
}

function syncSidebarToggle() {
  const workspace = document.querySelector(".authenticated-workspace");
  const toggle = document.querySelector(".sidebar-toggle");
  if (!workspace || !toggle) return;
  if (isMobileSidebar()) {
    workspace.classList.remove("sidebar-collapsed");
    toggle.setAttribute("aria-expanded", String(workspace.classList.contains("mobile-sidebar-open")));
  } else {
    workspace.classList.remove("mobile-sidebar-open");
    toggle.setAttribute("aria-expanded", String(!workspace.classList.contains("sidebar-collapsed")));
  }
}

function closeSidebar() {
  if (!isMobileSidebar()) return;
  document.querySelector(".authenticated-workspace")?.classList.remove("mobile-sidebar-open");
  document.querySelector(".sidebar-toggle")?.setAttribute("aria-expanded", "false");
}

function toggleSidebar() {
  const workspace = document.querySelector(".authenticated-workspace");
  if (!workspace) return;
  const mobile = isMobileSidebar();
  let open;
  if (mobile) {
    open = workspace.classList.toggle("mobile-sidebar-open");
  } else {
    open = workspace.classList.toggle("sidebar-collapsed") === false;
  }
  document.querySelector(".sidebar-toggle")?.setAttribute("aria-expanded", String(open));
  if (mobile && open) document.querySelector(".desktop-sidebar .workspace-brand")?.focus();
}

async function handleAction(button) {
  const action = button.dataset.action;
  const state = getState();
  if (action === "toggle-sidebar") {
    toggleSidebar();
  } else if (action === "close-sidebar") {
    closeSidebar();
  } else if (action === "startup-allow-microphone") {
    const result = await voice.requestPermission();
    if (result.granted) {
      startupPermissionMessageKey = "";
      completeStartupSetup();
      if (!result.recognitionAvailable) toast(t("permissionSpeechUnavailable"));
      else if (!authUser) {
        if (currentRoute() !== "welcome") navigate("welcome", { replace: true });
        startHindiEntryFlow();
      }
    } else if (!microphoneAccessDenied) blockForMicrophone(result.reason);
  } else if (action === "listen-public-voice" || action === "retry-voice") {
    if (!state.settings.voiceMode) {
      toast(t("voiceModeDisabled"));
    } else if (liveVoiceState === "listening") {
      voice.stop();
    } else {
      await startVoiceInput();
    }
  } else if (action === "exit-website") {
    window.location.replace("about:blank");
  } else if (action === "send-login-otp") {
    await sendCustomerLoginOtp();
  } else if (action === "resend-login-otp") {
    await sendCustomerLoginOtp(loginOtpSent);
  } else if (action === "auth-login") {
    authUser = await startAuthLogin(loginPhone, document.querySelector("#login-password")?.value || "");
    setUserScope(authUser.sub);
    if (voice.authorized) completeStartupSetup();
    ensureSignedInProfile();
    navigate(signedInHomeRoute(), { replace: true });
  } else if (action === "auth-logout") {
    await endAuthSession();
    authUser = null;
    setUserScope(null);
    navigate("welcome", { replace: true });
  } else if (action === "auth-retry") {
    await initializeUserSession();
  } else if (action === "skip-to-main") {
    const main = document.querySelector("#main");
    if (main) {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
  } else if (action === "continue-role") {
    if (currentRoute() === "demo/roles") {
      enterDemo(state.demoRole);
      navigate(homeRoute(state.demoRole));
    } else {
      setOnboarding({ role: state.onboarding.role, demo: false, answers: {} });
      permissionMessage = "";
      registrationErrors = {};
      navigate(voice.authorized ? "onboarding/registration" : "onboarding/permission");
    }
  } else if (action === "toggle-workspace-voice") {
    if (state.settings.voiceMode) {
      voice.stop();
      updateSettings({ voiceMode: false });
    } else {
      const result = await voice.requestPermission();
      if (result.granted) updateSettings({ voiceMode: true });
      else toast(t(result.reason === "denied" ? "permissionDenied" : "permissionSpeechUnavailable"));
    }
  } else if (action === "request-microphone" || action === "request-settings-mic") {
    const result = await voice.requestPermission();
    if (!result.granted) {
      if (!microphoneAccessDenied) blockForMicrophone(result.reason);
    } else if (action === "request-microphone") {
      permissionMessage = result.recognitionAvailable ? t("permissionGranted") : t("permissionSpeechUnavailable");
      navigate("onboarding/registration");
      if (result.recognitionAvailable) speakCurrentRegistrationQuestion(true);
    } else if (action === "request-settings-mic") {
      toast(t("permissionGranted"));
    }
  } else if (action === "manual-registration") {
    voice.stop();
    permissionMessage = t("manualAlternative");
    voiceMessage = permissionMessage;
    navigate("onboarding/registration");
  } else if (action === "restore-profile") {
    const id = document.querySelector("#saved-profile")?.value;
    setActiveProfile(id);
    navigate(homeRoute(getActiveProfile().role));
  } else if (action === "new-report") {
    reportDraft = emptyReport(activeRole(), getActiveProfile());
    reportDraft.type = button.dataset.reportType === "complaint" ? "complaint" : "inspection";
    reportDraftId = null;
    reportDemo = false;
    walkthroughMode = false;
    pendingReportField = null;
    reportErrors = {};
    voiceMessage = "";
    navigate("report/new");
  } else if (action === "start-walkthrough") {
    reportDraft = emptyReport(activeRole(), getActiveProfile());
    reportDraft.type = activeRole() === "citizen" ? "complaint" : "inspection";
    reportDraftId = null;
    reportDemo = true;
    walkthroughMode = true;
    pendingReportField = null;
    reportErrors = {};
    navigate("report/new");
  } else if (action === "listen-registration") {
    if (!state.settings.voiceMode) {
      toast(t("voiceModeDisabled"));
      return;
    }
    await startVoiceInput();
  } else if (action === "repeat-question") {
    speakCurrentRegistrationQuestion(false);
  } else if (action === "repeat-assistant") {
    voice.speak(voiceMessage || t("voiceAssistantReady"), { resume: voice.authorized, newTurn: true });
  } else if (action === "pause-voice") {
    voice.pause();
  } else if (action === "resume-voice") {
    if (!state.settings.voiceMode) toast(t("voiceModeDisabled"));
    else await startVoiceInput(true);
  } else if (action === "stop-voice") {
    voice.stop();
  } else if (action === "listen-confirmation") {
    await startVoiceInput(true);
  } else if (action === "edit-registration") {
    navigate("onboarding/registration");
  } else if (action === "read-registration") {
    voice.speak(registrationSummary(), { resume: voice.authorized });
  } else if (action === "confirm-registration") {
    confirmRegistration();
  } else if (action === "start-demo") {
    enterDemo(state.demoRole);
    navigate(homeRoute(state.demoRole));
  } else if (action === "confirm-report") {
    await confirmReport();
  } else if (action === "read-report") {
    voice.speak(reportSummary(), { resume: voice.authorized });
  } else if (action === "edit-report") {
    navigate("report/new");
  } else if (action === "save-report-draft") {
    saveCurrentDraft();
  } else if (action === "speak-report") {
    if (!state.settings.voiceMode) {
      toast(t("voiceModeDisabled"));
      return;
    }
    await startVoiceInput(true);
  } else if (action === "repeat-report") {
    const prompt = pendingReportField
      ? t(`reportFollowup${pendingReportField[0].toUpperCase()}${pendingReportField.slice(1)}`)
      : t("reportQuestion");
    voice.speak(prompt, { resume: voice.authorized, newTurn: true });
  } else if (action === "geolocate") {
    geolocate();
  } else if (action === "open-review") {
    navigate("supervisor/review");
  } else if (action === "read-review-queue") {
    const reports = getReports(state.demoMode);
    const message = reports.length
      ? reports.map(report => `${report.issue || report.category}. ${report.location}. ${report.status}.`).join(" ")
      : t("noReviewReports");
    voice.speak(message, { resume: false, newTurn: true });
  } else if (action === "view-report") {
    navigate(`report/view/${state.demoMode ? "demo/" : ""}${button.dataset.id}`);
  } else if (action === "resume-draft") {
    const draft = getDrafts(state.demoMode).find(item => item.id === button.dataset.id);
    if (!draft) throw new Error(t("draftNotFound"));
    reportDraft = { ...draft, evidence: [...(draft.evidence || [])] };
    reportDraftId = draft.id;
    reportDemo = state.demoMode;
    walkthroughMode = false;
    pendingReportField = null;
    navigate("report/new");
  } else if (action === "delete-draft") {
    if (!window.confirm(t("confirmDeleteDraft"))) return;
    deleteDraft(button.dataset.id, state.demoMode);
    toast(t("draftDeleted"));
    render();
  } else if (action === "download-pdf") {
    const route = currentRoute();
    const demoView = route.startsWith("report/view/demo/");
    const id = route.slice(demoView ? "report/view/demo/".length : "report/view/".length);
    const report = getReport(id, demoView || state.demoMode);
    if (!report) throw new Error(t("reportNotFound"));
    await downloadReportPdf(report, state.language);
    toast(t("pdfDownloaded"));
  } else if (action === "edit-profile") {
    const profile = getActiveProfile();
    if (!profile) return;
    setOnboarding({ role: profile.role, demo: false, editProfileId: profile.id, answers: { ...profile } });
    navigate("onboarding/registration");
  } else if (action === "export-data") {
    downloadJson(exportUserData(), "nirikshan-local-data.json");
  } else if (action === "clear-data") {
    if (!window.confirm(t("confirmClearData"))) return;
    clearAllLocalData();
    reportDraft = null;
    reportDraftId = null;
    pendingReportField = null;
    navigate("welcome", { replace: true });
  } else if (action === "advance-status") {
    const transitions = ["Reported", "Under Review", "Assigned", "In Progress", "Resolved", "Verified"];
    const report = getReport(button.dataset.id, state.demoMode);
    if (!report || transitions[transitions.indexOf(report.status) + 1] !== button.dataset.status) {
      throw new Error(t("invalidStatusTransition"));
    }
    updateReport(report.id, { status: button.dataset.status }, state.demoMode);
  } else if (action === "verify-severity") {
    const report = getReport(button.dataset.id, state.demoMode);
    const severity = document.querySelector(`[data-verified-severity="${CSS.escape(button.dataset.id)}"]`)?.value;
    if (!report || !severity) {
      toast(t("selectVerifiedSeverity"));
      return;
    }
    updateReport(report.id, { verifiedSeverity: severity, severityVerified: true }, state.demoMode);
    toast(t("severityVerified"));
  } else if (action === "show-workorder") {
    const form = document.querySelector(`[data-workorder-form="${CSS.escape(button.dataset.id)}"]`);
    if (form) {
      form.hidden = false;
      form.querySelector("input")?.focus();
    }
  }
}

function speakCurrentRegistrationQuestion(resume) {
  const onboarding = getState().onboarding;
  const question = nextRegistrationQuestion(onboarding.role, onboarding.answers);
  const text = question ? t(question.question) : t("registrationCompletePrompt");
  voice.speak(text, { resume, newTurn: true });
}

function registrationSummary() {
  const state = getState();
  return registrationSchemas[state.onboarding.role]
    .map(field => `${t(field.label)}: ${state.onboarding.answers[field.key] || t("notProvided")}`)
    .join(". ");
}

function confirmRegistration() {
  const state = getState();
  const validation = validateRegistration(state.onboarding.role, state.onboarding.answers);
  if (!validation.valid) {
    registrationErrors = validation.errors;
    navigate("onboarding/registration");
    toast(t("requiredMissing"));
    return;
  }
  if (state.onboarding.editProfileId) {
    updateProfile(state.onboarding.editProfileId, state.onboarding.answers);
  } else {
    saveProfile({ ...state.onboarding.answers, role: state.onboarding.role, language: state.language });
  }
  registrationErrors = {};
  navigate(homeRoute(state.onboarding.role));
  toast(t(state.onboarding.editProfileId ? "profileUpdated" : "registrationSaved"));
}

function reportSummary() {
  const report = reportDraft || {};
  return [
    `${t("reportCategory")}: ${report.category || t("notProvided")}`,
    `${t("reportIssue")}: ${report.issue || t("notProvided")}`,
    `${t("reportLocation")}: ${report.location || t("notProvided")}`,
    `${t("reportDescription")}: ${report.description || t("notProvided")}`,
    `${t("reportSeverity")}: ${report.severity || t("notProvided")}`
  ].join(". ");
}

async function confirmReport() {
  const validation = validateReport(reportDraft);
  if (!validation.valid) {
    reportErrors = validation.errors;
    navigate("report/new");
    toast(t("reportValidation"));
    return;
  }
  const demo = reportDemo || getState().demoMode;
  const savedDraftId = reportDraftId;
  const reportData = { ...reportDraft };
  delete reportData.id;
  if (!demo && reportData.type === "complaint") {
    const suffix = globalThis.crypto?.randomUUID?.().replace(/-/g, "").slice(0, 8).toUpperCase()
      || Math.random().toString(36).slice(2, 10).toUpperCase();
    reportData.id = reportDraft.id || `NIR-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${suffix}`;
    reportDraft.id = reportData.id;
    Object.assign(reportData, await submitComplaint(reportData));
  }
  const saved = saveReport({ ...reportData, verificationStatus: t("verificationNotDone") }, demo);
  if (savedDraftId) {
    try {
      deleteDraft(savedDraftId, demo);
    } catch (error) {
      showError(error);
    }
  }
  if (walkthroughMode) {
    try {
      completeWalkthrough(walkthroughScope(getState(), activeRole()));
    } catch (error) {
      showError(error);
    }
  }
  reportDraft = null;
  reportDraftId = null;
  reportErrors = {};
  reportDemo = false;
  walkthroughMode = false;
  navigate(`report/view/${demo ? "demo/" : ""}${saved.id}`);
  toast(t("reportSaved"));
}

function saveCurrentDraft() {
  if (!reportDraft) return;
  const saved = saveDraft({ ...reportDraft, id: reportDraftId || undefined }, reportDemo || getState().demoMode);
  reportDraftId = saved.id;
  pendingReportField = null;
  toast(t("draftSaved"));
  navigate("history/drafts");
}

async function handleVoiceResult(text) {
  const route = currentRoute();
  if (getState().language === "hi"
    && (loginVoiceStep === "consent" || route === "login" && loginVoiceStep)) {
    voice.setState("processing");
    voiceMessage = text;
    updateTranscript(text);
    await applyHindiLoginSpeech(text);
    return;
  }
  if (!getState().settings.voiceMode) {
    voice.stop();
    return;
  }
  voice.setState("processing");
  voiceMessage = text;
  updateTranscript(text);
  const navigation = resolveWorkspaceVoiceCommand(text, activeRole(), getState().language);
  if (navigation) {
    const state = getState();
    voiceMessage = state.language === "hi" ? "\u0916\u094b\u0932 \u0930\u0939\u093e \u0939\u0942\u0901: " + navigation.label : `Opening ${navigation.label}`;
    updateTranscript(voiceMessage);
    voice.stop();
    navigate(navigation.route);
    voice.speak(voiceMessage, { resume: false, newTurn: true });
    return;
  }
  if (route === "onboarding/registration") {
    await applyRegistrationAnswer(text);
  } else if (route === "onboarding/confirm") {
    const normalized = text.toLocaleLowerCase();
    if (/\b(yes|confirm|confirmed|okay)\b/i.test(normalized) || /हाँ|हां|पुष्टि|सही/.test(normalized)) confirmRegistration();
    else if (/\b(edit|change)\b/i.test(normalized) || /नहीं|बदल|सुधार/.test(normalized)) navigate("onboarding/registration");
    else voice.speak(t("confirmSpoken"), { resume: true });
  } else if (route === "report/new") {
    await applyReportSpeech(text);
  } else {
    voice.stop();
  }
}

async function applyRegistrationAnswer(text) {
  const state = getState();
  let question = nextRegistrationQuestion(state.onboarding.role, state.onboarding.answers);
  const changeMatch = text.match(/(?:change|correct|update|बदलें|सुधारें)\s+([a-z]+)\s+(?:to|as|को|में)\s+(.+)/i);
  if (changeMatch) {
    const key = changeMatch[1].toLowerCase();
    const fields = registrationSchemas[state.onboarding.role];
    question = fields.find(field => field.key.toLowerCase() === key) || fields.find(field => field.key.toLowerCase().startsWith(key));
    if (question) text = changeMatch[2];
  }
  if (!question) {
    voiceMessage = t("registrationCompletePrompt");
    updateTranscript(voiceMessage);
    voice.speak(voiceMessage, { resume: false });
    return;
  }
  let answer = text.trim();
  if (question.key === "organizationType") {
    const normalized = answer.toLocaleLowerCase();
    if (/\bgovernment\b/i.test(normalized) || /सरकारी|शासकीय/.test(normalized)) answer = "government";
    else if (/\bprivate\b/i.test(normalized) || /निजी/.test(normalized)) answer = "private";
  }
  setOnboardingAnswer(question.key, answer);
  const updated = getState().onboarding;
  const next = nextRegistrationQuestion(updated.role, updated.answers);
  voiceMessage = next ? t(next.question) : t("registrationCompletePrompt");
  render();
  voice.speak(voiceMessage, { resume: true });
}

async function applyReportSpeech(text) {
  const correction = text.match(/^(?:change|correct|update|set|बदलें|बदल|सुधारें|सुधार)\s+(.+?)\s+(?:to|as|को|में)\s+(.+)$/i);
  if (correction) {
    const aliases = {
      category: /category|श्रेणी/i, issue: /issue|defect|समस्या|दोष/i,
      location: /location|स्थान/i, landmark: /landmark|पहचान/i,
      description: /description|observation|विवरण|अवलोकन/i,
      safetyObservation: /safety|सुरक्षा/i, recommendedAction: /action|maintenance|कार्रवाई|रखरखाव/i,
      severity: /severity|गंभीरता/i
    };
    const field = Object.keys(aliases).find(key => aliases[key].test(correction[1]));
    if (field) {
      let value = correction[2].trim();
      if (field === "category") {
        const parsed = await interpretObservation(value, getState().language);
        value = parsed.category || value;
      }
      if (field === "severity") {
        const normalized = value.toLocaleLowerCase();
        const severity = ["Low", "Medium", "High", "Critical"].find(level =>
          normalized.includes(level.toLowerCase()) ||
          (level === "Low" && /कम/.test(normalized)) ||
          (level === "Medium" && /मध्यम/.test(normalized)) ||
          (level === "High" && /उच्च/.test(normalized)) ||
          (level === "Critical" && /गंभीर/.test(normalized))
        );
        if (severity) value = severity;
      }
      reportDraft[field] = value;
      render();
      voiceMessage = t("correctionApplied");
      voice.speak(voiceMessage, { resume: false });
      return;
    }
  }
  if (pendingReportField && reportDraft[pendingReportField]?.trim()) pendingReportField = null;
  if (pendingReportField) {
    await applyReportFieldAnswer(text, pendingReportField);
    return;
  }
  voice.setState("processing");
  try {
    const parsed = await interpretObservation(text, getState().language);
    reportDraft = {
      ...reportDraft,
      category: parsed.category || reportDraft.category,
      issue: parsed.issue || (reportDraft.issue || text.slice(0, 100)),
      description: parsed.description || text,
      location: parsed.location || reportDraft.location,
      severity: parsed.severity || reportDraft.severity,
      safetyObservation: parsed.risk || reportDraft.safetyObservation
    };
    reportErrors = {};
    render();
    const missing = validateReport(reportDraft).errors;
    pendingReportField = ["category", "issue", "location", "description"].find(field => missing[field]) || null;
    if (pendingReportField) {
      voiceMessage = t(`reportFollowup${pendingReportField[0].toUpperCase()}${pendingReportField.slice(1)}`);
      voice.speak(voiceMessage, { resume: true });
    } else {
      voiceMessage = t("reviewBeforeSave");
      updateTranscript(voiceMessage);
      voice.speak(voiceMessage, { resume: false });
    }
  } catch (error) {
    voice.setState("error", error?.message || "interpretation");
    showError(error);
  }
}

async function applyReportFieldAnswer(text, field) {
  let value = text.trim();
  if (field === "category") {
    const parsed = await interpretObservation(value, getState().language);
    if (!parsed.category) {
      voiceMessage = t("reportCategoryNotRecognized");
      updateTranscript(voiceMessage);
      voice.speak(voiceMessage, { resume: true });
      return;
    }
    value = parsed.category;
  }
  reportDraft[field] = value;
  pendingReportField = null;
  const missing = validateReport(reportDraft).errors;
  pendingReportField = ["category", "issue", "location", "description"].find(key => missing[key]) || null;
  voiceMessage = pendingReportField
    ? t(`reportFollowup${pendingReportField[0].toUpperCase()}${pendingReportField.slice(1)}`)
    : t("reviewBeforeSave");
  render();
  voice.speak(voiceMessage, { resume: Boolean(pendingReportField) });
}

async function readPhotos(files) {
  const selected = [...(files || [])];
  const available = Math.max(0, 4 - (reportDraft?.evidence?.length || 0));
  const batch = selected.slice(0, available);
  if (selected.length > available) toast(t("photoLimit"));
  const results = await Promise.all(batch.map(file => {
    if (!file.type.startsWith("image/") || file.size > 512 * 1024) {
      throw new Error(t("photoInvalid"));
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ name: file.name, dataUrl: reader.result });
      reader.onerror = () => reject(new Error(t("photoReadError")));
      reader.readAsDataURL(file);
    });
  }));
  reportDraft.evidence = [...(reportDraft.evidence || []), ...results];
  photoReadSequence += 1;
  render();
}

function geolocate() {
  const status = document.querySelector("#geolocation-status");
  if (!navigator.geolocation) {
    if (status) status.textContent = t("geolocationUnavailable");
    return;
  }
  if (status) status.textContent = t("geolocationWaiting");
  navigator.geolocation.getCurrentPosition(position => {
    const latitude = position.coords.latitude.toFixed(5);
    const longitude = position.coords.longitude.toFixed(5);
    reportDraft.coordinates = { latitude, longitude, label: `${latitude}, ${longitude}` };
    reportDraft.location = reportDraft.location || reportDraft.coordinates.label;
    if (status) status.textContent = `${t("coordinatesLabel")}: ${reportDraft.coordinates.label}`;
    document.querySelector('[data-report-field="location"]')?.dispatchEvent(new Event("input", { bubbles: true }));
    const locationField = document.querySelector('[data-report-field="location"]');
    if (locationField) locationField.value = reportDraft.location;
  }, error => {
    if (status) status.textContent = t(error.code === error.PERMISSION_DENIED ? "geolocationDenied" : "geolocationUnavailable");
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
}

async function initializeUserSession() {
  authReady = false;
  authErrorKey = "";
  render();
  try {
    authUser = await initializeAuthSession();
  } catch (error) {
    console.error("Authentication initialization failed.", error);
    authUser = null;
    authErrorKey = "authServiceUnavailable";
  }
  setUserScope(authUser?.sub || null);
  ensureSignedInProfile();
  if (authUser && (currentRoute() === "login" || currentRoute() === "register" || currentRoute() === "welcome")) {
    navigate(signedInHomeRoute(), { replace: true });
  }
  authReady = true;
  render();
  if (!authUser && getState().startupMicrophoneGranted) {
    const result = await voice.requestPermission();
    if (result.granted && result.recognitionAvailable) {
      if (currentRoute() !== "welcome") navigate("welcome", { replace: true });
      startHindiEntryFlow();
    }
  }
}

function downloadJson(data, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t("exportReady"));
}

subscribe(render);
onRouteChange(() => {
  voice.stop();
  render();
});
render();
initializeUserSession().catch(showError);
