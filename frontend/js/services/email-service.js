import { apiConfig } from "./interpretation-service.js";

function assertVerifiedAuthority(authority) {
  if (!authority || authority.verificationStatus !== "verified" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authority.officialEmail || "")) {
    throw new Error("A verified official email address is required.");
  }
}

export function prepareComplaintEmail(authority, report) {
  assertVerifiedAuthority(authority);
  if (!report?.id) throw new Error("Save and review the complaint before preparing an email.");
  const subject = `Infrastructure complaint ${report.id}`;
  const body = [
    `Report ID: ${report.id}`,
    `Category: ${report.category || ""}`,
    `Issue: ${report.issue || ""}`,
    `Location: ${report.location || ""}`,
    `Description: ${report.description || ""}`,
    "",
    "Attach the user-generated PDF report manually."
  ].join("\n");
  return `mailto:${authority.officialEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function sendComplaintEmail(authority, report, { confirmed = false } = {}) {
  assertVerifiedAuthority(authority);
  if (!confirmed) throw new Error("The user must review and confirm the complaint before sending.");
  if (!report?.id) throw new Error("Save the complaint before sending.");
  const response = await fetch(`${apiConfig.base}/complaints/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ authority, report })
  });
  if (!response.ok) throw new Error(`Complaint email service returned ${response.status}.`);
  return { acceptedByService: true, result: await response.json() };
}
