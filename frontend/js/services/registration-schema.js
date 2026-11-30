export const roleOptions = ["citizen", "inspector", "contractor", "supervisor"];

export const registrationSchemas = {
  citizen: [
    { key: "name", label: "fieldName", question: "questionName", required: true, kind: "text" },
    { key: "mobile", label: "fieldMobile", question: "questionMobile", required: true, kind: "phone" },
    { key: "district", label: "fieldDistrict", question: "questionDistrict", required: true, kind: "text" },
    { key: "city", label: "fieldCity", question: "questionCity", required: true, kind: "text" },
  ],
  inspector: [
    { key: "name", label: "fieldName", question: "questionName", required: true, kind: "text" },
    { key: "mobile", label: "fieldMobile", question: "questionMobile", required: true, kind: "phone" },
    { key: "organizationType", label: "fieldOrganizationType", question: "questionOrganizationType", required: true, kind: "select", options: ["government", "private"] },
    { key: "organization", label: "fieldOrganization", question: "questionOrganization", required: true, kind: "text" },
    { key: "employeeId", label: "fieldEmployeeId", question: "questionEmployeeId", required: false, kind: "text" },
    { key: "department", label: "fieldDepartment", question: "questionDepartment", required: true, kind: "text" },
    { key: "assignedArea", label: "fieldAssignedArea", question: "questionAssignedArea", required: true, kind: "text" }
  ],
  contractor: [
    { key: "ownerName", label: "fieldOwnerName", question: "questionOwnerName", required: true, kind: "text" },
    { key: "company", label: "fieldCompany", question: "questionCompany", required: true, kind: "text" },
    { key: "mobile", label: "fieldMobile", question: "questionMobile", required: true, kind: "phone" },
    { key: "state", label: "fieldState", question: "questionState", required: true, kind: "text" },
    { key: "city", label: "fieldCity", question: "questionCity", required: true, kind: "text" },
    { key: "businessCategory", label: "fieldBusinessCategory", question: "questionBusinessCategory", required: true, kind: "text" }
  ],
  supervisor: [
    { key: "name", label: "fieldName", question: "questionName", required: true, kind: "text" },
    { key: "organization", label: "fieldOrganization", question: "questionOrganization", required: true, kind: "text" },
    { key: "department", label: "fieldDepartment", question: "questionDepartment", required: true, kind: "text" },
    { key: "employeeId", label: "fieldEmployeeId", question: "questionEmployeeId", required: false, kind: "text" }
  ]
};

const toLatinDigits = value => String(value ?? "").replace(/[०-९]/g, digit => String("०१२३४५६७८९".indexOf(digit)));

export function normalizeIndianMobile(value) {
  const localized = toLatinDigits(value);
  if (!/^\s*\+?[\d\s().-]+\s*$/.test(localized)) return "";
  const digits = localized.replace(/\D/g, "");
  const national = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9][0-9]{9}$/.test(national) ? national : "";
}

export function validateRegistration(role, answers) {
  const schema = registrationSchemas[role];
  if (!schema) return { valid: false, errors: { role: "Choose a valid role." } };
  const errors = {};
  for (const field of schema) {
    const value = String(answers[field.key] || "").trim();
    if (field.required && !value) {
      errors[field.key] = "requiredField";
      continue;
    }
    if (field.kind === "phone" && value) {
      if (!normalizeIndianMobile(value)) {
        errors[field.key] = "invalidPhone";
      }
    }
    if (field.kind === "select" && value && !field.options.includes(value)) {
      errors[field.key] = "invalidSelect";
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function nextRegistrationQuestion(role, answers) {
  return registrationSchemas[role]?.find(field => field.required && !String(answers[field.key] || "").trim()) || null;
}
