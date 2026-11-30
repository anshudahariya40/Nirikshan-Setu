// UI identifiers and proposed fields only; they do not grant backend permissions.
export const registrationRoles = [
  { id: "citizen", label: "signupRoleCitizen", copy: "signupRoleCitizenCopy", icon: "user", fields: ["locality"] },
  { id: "inspectionInspector", label: "signupRoleInspector", copy: "signupRoleInspectorCopy", icon: "clipboard", fields: ["organizationType", "organization", "department", "employeeId", "specialization"] },
  { id: "worker", label: "signupRoleWorker", copy: "signupRoleWorkerCopy", icon: "briefcase", fields: ["organizationType", "organization", "workerId", "workCategory"] },
  { id: "supervisor", label: "signupRoleSupervisor", copy: "signupRoleSupervisorCopy", icon: "shield", fields: ["organizationType", "organization", "department", "supervisorId"] },
  { id: "municipalOfficer", label: "signupRoleOfficer", copy: "signupRoleOfficerCopy", icon: "building", fields: ["municipalCorporation", "designation", "department", "officerId"] }
];
export const commonRegistrationFields = ["name", "mobile", "email", "state", "district", "city"];
export const registrationFieldDefinitions = {
  name: ["fieldName", "text", "name"], mobile: ["fieldMobile", "tel", "tel"],
  email: ["uiRegEmail", "email", "email"], state: ["fieldState", "text", "address-level1"],
  district: ["fieldDistrict", "text", "address-level3"], city: ["fieldCity", "text", "address-level2"],
  locality: ["uiRegLocality", "text", "address-line2"], organizationType: ["fieldOrganizationType", "select", "off"],
  organization: ["fieldOrganization", "text", "organization"], department: ["fieldDepartment", "text", "off"],
  employeeId: ["uiRegEmployeeId", "text", "off"], specialization: ["uiRegSpecialization", "text", "off"],
  workerId: ["uiRegWorkerId", "text", "off"], workCategory: ["uiRegWorkCategory", "text", "off"],
  supervisorId: ["uiRegSupervisorId", "text", "off"], municipalCorporation: ["uiRegCorporation", "text", "organization"],
  designation: ["uiRegDesignation", "text", "organization-title"], officerId: ["uiRegOfficerId", "text", "off"]
};
const optional = new Set(["employeeId", "workerId", "supervisorId", "officerId"]);
export const fieldRequired = key => !optional.has(key);
export const roleFields = role => [...commonRegistrationFields, ...(registrationRoles.find(item => item.id === role)?.fields || [])];
export function validateDraft(role, values, { includeCommon = true } = {}) {
  const errors = {};
  if (!registrationRoles.some(item => item.id === role)) return { role: "uiRegChooseRole" };
  const keys = includeCommon
    ? roleFields(role)
    : registrationRoles.find(item => item.id === role).fields;
  for (const key of keys) {
    const value = String(values[key] || "").trim();
    if (!value) { if (fieldRequired(key)) errors[key] = "requiredField"; continue; }
    if (value.length > (key === "email" ? 254 : 120)) { errors[key] = "uiRegTooLong"; continue; }
    if (key === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors[key] = "uiRegInvalidEmail";
    if (key === "mobile") {
      const latin = value.replace(/[०-९]/g, digit => String("०१२३४५६७८९".indexOf(digit)));
      const digits = latin.replace(/\D/g, "");
      const national = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
      if (!/^\s*\+?[\d\s().-]+\s*$/.test(latin) || !/^[6-9]\d{9}$/.test(national)) errors[key] = "invalidPhone";
    }
    if (key === "organizationType" && !["government", "private"].includes(value)) errors[key] = "invalidSelect";
  }
  return errors;
}
