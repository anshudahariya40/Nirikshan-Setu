export const infrastructureCategories = [
  "Roads", "Streetlights", "Water supply", "Drainage", "Waste management",
  "Public sanitation", "Public buildings", "Other"
];

export const emptyReport = (role, profile) => ({
  type: role === "citizen" ? "complaint" : "inspection",
  category: "",
  issue: "",
  description: "",
  location: "",
  landmark: "",
  severity: "Medium",
  safetyObservation: "",
  recommendedAction: "",
  inspectionDate: new Date().toISOString(),
  inspectorName: profile?.name || profile?.ownerName || "",
  organization: profile?.organization || profile?.company || "",
  evidence: [],
  severityVerified: false,
  verificationStatus: "Not verified",
  status: "Reported"
});

export function validateReport(report) {
  const errors = {};
  ["category", "issue", "description", "location"].forEach(key => {
    if (!String(report[key] || "").trim()) errors[key] = "This field is required.";
  });
  if (!infrastructureCategories.includes(report.category)) errors.category = "Choose a listed infrastructure category.";
  if (report.mobile && !/^\d{10}$/.test(String(report.mobile).replace(/\D/g, ""))) errors.mobile = "Enter a valid mobile number.";
  return { valid: Object.keys(errors).length === 0, errors };
}
