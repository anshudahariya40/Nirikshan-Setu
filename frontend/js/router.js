const routes = new Set([
  "welcome", "login", "register", "admin/role-requests", "role-application", "onboarding/roles", "onboarding/permission", "onboarding/registration", "onboarding/confirm",
  "demo/roles", "home/citizen", "home/inspector", "home/contractor", "home/supervisor", "home/worker", "home/municipal_officer",
  "report/new", "report/review", "history", "history/drafts", "settings", "directory", "supervisor/review", "work-orders",
  "projects", "team", "asset-map", "supervisor/verify", "workspace/worker/navigation", "workspace/supervisor/assign-work", "workspace/supervisor/team-management", "workspace/supervisor/analytics", "workspace/supervisor/progress", "workspace/municipal_officer/citizen-complaints", "workspace/municipal_officer/departments", "workspace/municipal_officer/inspection-reports", "workspace/municipal_officer/task-allocation", "workspace/municipal_officer/resolution-tracking", "workspace/municipal_officer/analytics"
]);

function validRoute(path) {
  return routes.has(path) || /^report\/view\/(?:demo\/)?[A-Za-z0-9-]+$/.test(path);
}

export function currentRoute() {
  const path = location.hash.replace(/^#\/?/, "").split("?")[0] || "welcome";
  return validRoute(path) ? path : "welcome";
}

export function navigate(path, { replace = false } = {}) {
  const cleanPath = String(path).replace(/^#\/?/, "");
  if (!validRoute(cleanPath)) throw new Error(`Unknown application route: ${cleanPath}`);
  const hash = `#/${cleanPath}`;
  if (replace) history.replaceState(null, "", hash);
  else if (location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = hash;
}

export function onRouteChange(callback) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

export function hasExplicitRoute() {
  return Boolean(location.hash);
}
