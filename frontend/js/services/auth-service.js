import { normalizeIndianMobile } from "./registration-schema.js";

let authenticatedUser = null;
const normalizeOtpDigits = value => String(value ?? "")
  .replace(/[०-९]/g, digit => String("०१२३४५६७८९".indexOf(digit)))
  .trim();

async function postAuth(path, payload) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const error = new Error(result.error || "Authentication request failed.");
    error.status = response.status;
    error.code = result.code;
    throw error;
  }
  const result = await response.json();
  authenticatedUser = result.user;
  return authenticatedUser;
}

export async function initializeAuth() {
  authenticatedUser = null;
  const readinessResponse = await fetch("/api/health/ready", {
    credentials: "same-origin",
    cache: "no-store"
  });
  if (!readinessResponse.ok) throw new Error("The account database is not ready.");

  const response = await fetch("/api/auth/me", {
    credentials: "same-origin",
    cache: "no-store"
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Could not verify the current account.");
  authenticatedUser = await response.json();
  return authenticatedUser;
}

export function isAuthenticated() {
  return Boolean(authenticatedUser);
}

export function login(phone = "", password = "", role = "") {
  const mobile = normalizeIndianMobile(phone);
  if (!mobile) throw new Error("Enter a valid Indian mobile number.");
  return postAuth("/api/auth/login", { mobile, password, role });
}

export async function sendLoginOtp(phone, language = "en", name = "", resend = false) {
  const mobile = normalizeIndianMobile(phone);
  if (!mobile) throw new Error("Enter a valid Indian mobile number.");
  const response = await fetch("/api/auth/otp/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({ mobile, name: String(name || "").trim(), language, resend })
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const error = new Error(result.error || "Could not send a sign-in code.");
    error.status = response.status;
    error.code = result.code;
    throw error;
  }
  return response.json();
}

export function verifyLoginOtp(phone, code, name = "", role = "") {
  const mobile = normalizeIndianMobile(phone);
  const normalizedCode = normalizeOtpDigits(code);
  if (!mobile || !/^\d{6}$/.test(normalizedCode)) {
    throw new Error("Enter a valid mobile number and six-digit code.");
  }
  return postAuth("/api/auth/otp/verify", { mobile, code: normalizedCode, name: String(name || "").trim(), role });
}

export function register(registration, password, requestedRole = "", roleDetails = {}) {
  const mobile = normalizeIndianMobile(registration.mobile);
  if (!mobile) throw new Error("Enter a valid Indian mobile number.");
  return postAuth("/api/auth/register", {
    ...registration,
    mobile,
    password,
    ...(requestedRole ? { requestedRole, roleDetails } : {})
  });
}

export async function listRoleRequests() {
  const response = await fetch("/api/admin/role-requests", {
    credentials: "same-origin",
    cache: "no-store"
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const error = new Error(result.error || "Could not load role applications.");
    error.code = result.code;
    throw error;
  }
  return (await response.json()).roleRequests;
}

export async function reviewRoleRequest(id, decision) {
  const response = await fetch(`/api/admin/role-requests/${encodeURIComponent(id)}/review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({ decision })
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || "Could not review the role application.");
  }
  return (await response.json()).roleRequest;
}

export async function submitRoleApplication(requestedRole, details) {
  const response = await fetch("/api/auth/role-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify({ requestedRole, details })
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const error = new Error(result.error || "Could not submit the role application.");
    error.status = response.status;
    error.code = result.code;
    throw error;
  }
  return (await response.json()).roleRequest;
}

export async function submitComplaint(complaint) {
  const response = await fetch("/api/complaints", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    body: JSON.stringify(complaint)
  });
  if (!response.ok) {
    const error = new Error("Could not save the complaint.");
    error.status = response.status;
    throw error;
  }
  const result = await response.json();
  return result.complaint;
}

export async function logout() {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store"
  });
  if (!response.ok) throw new Error("Could not end the authenticated session.");
  authenticatedUser = null;
}
