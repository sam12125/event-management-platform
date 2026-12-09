export const PHONE_RE = /^\d{10}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// returns an error message, or null if the value is valid
export function validateAnswer(field, value) {
  const empty =
    value === undefined || value === null || value === "" ||
    (Array.isArray(value) && value.length === 0);

  if (empty) return field.required ? `${field.label} is required` : null;

  const text = String(value).trim();

  switch (field.type) {
    case "email":
      return EMAIL_RE.test(text) ? null : `${field.label} must be a valid email`;
    case "phone":
      return PHONE_RE.test(text) ? null : `${field.label} must be exactly 10 digits`;
    case "number": {
      if (!/^-?\d+(\.\d+)?$/.test(text)) return `${field.label} must be a number`;
      if (field.key === "year") {
        const n = Number(text);
        if (!Number.isInteger(n) || n < 1 || n > 10)
          return `${field.label} must be a whole number from 1 to 10`;
      }
      return null;
    }
    case "date":
      return Number.isNaN(Date.parse(text)) ? `${field.label} must be a valid date` : null;
    case "dropdown":
    case "radio":
      return field.options.includes(text) ? null : `${field.label}: invalid option`;
    case "checkbox": {
      const arr = Array.isArray(value) ? value : [value];
      return arr.every((v) => field.options.includes(v)) ? null : `${field.label}: invalid option`;
    }
    default:
      return null; // text, textarea
  }
}