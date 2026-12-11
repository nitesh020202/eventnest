// Validation for the dynamic registration form.
// This file is imported by both the API and the React app so the rules
// a visitor sees in the browser are exactly the rules the server enforces.

export const FIELD_TYPES = {
  text: 'Short text',
  textarea: 'Long text',
  email: 'Email',
  phone: 'Phone',
  number: 'Number',
  select: 'Dropdown',
  radio: 'Radio buttons',
  checkbox: 'Checkboxes',
  date: 'Date',
  file: 'File upload',
};

export const OPTION_TYPES = ['select', 'radio', 'checkbox'];

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// optional +, then 8-16 digits/spaces/dashes, starting and ending with a digit
export const PHONE_RE = /^\+?\d[\d\s-]{6,14}\d$/;

const MAX_LENGTH = { text: 200, textarea: 3000 };

function isBlank(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

// Returns { error } when the value is invalid, otherwise { value } with the
// cleaned-up value that should be stored.
export function checkField(field, value) {
  const rules = field.rules || {};
  const options = field.options || [];
  const label = field.label;

  if (isBlank(value)) {
    if (field.required) return { error: `${label} is required` };
    return { value: field.type === 'checkbox' ? [] : '' };
  }

  switch (field.type) {
    case 'text':
    case 'textarea': {
      if (typeof value !== 'string') return { error: `${label} must be text` };
      const text = value.trim();
      const max = Math.min(rules.maxLength || Infinity, MAX_LENGTH[field.type]);
      if (rules.minLength && text.length < rules.minLength) {
        return { error: `${label} must be at least ${rules.minLength} characters` };
      }
      if (text.length > max) return { error: `${label} must be at most ${max} characters` };
      return { value: text };
    }

    case 'email': {
      const email = String(value).trim().toLowerCase();
      if (!EMAIL_RE.test(email) || email.length > 254) return { error: 'Enter a valid email address' };
      return { value: email };
    }

    case 'phone': {
      const phone = String(value).trim();
      if (!PHONE_RE.test(phone)) return { error: 'Enter a valid phone number' };
      return { value: phone };
    }

    case 'number': {
      const num = Number(value);
      if (value === '' || !Number.isFinite(num)) return { error: `${label} must be a number` };
      if (rules.min != null && num < rules.min) return { error: `${label} must be ${rules.min} or more` };
      if (rules.max != null && num > rules.max) return { error: `${label} must be ${rules.max} or less` };
      return { value: num };
    }

    case 'select':
    case 'radio': {
      if (typeof value !== 'string' || !options.includes(value)) {
        return { error: `Choose a valid option for ${label}` };
      }
      return { value };
    }

    case 'checkbox': {
      const picked = Array.isArray(value) ? value : [value];
      if (picked.some((v) => !options.includes(v))) return { error: `Choose valid options for ${label}` };
      return { value: options.filter((o) => picked.includes(o)) };
    }

    case 'date': {
      const str = String(value);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(str) || Number.isNaN(Date.parse(str))) {
        return { error: `${label} must be a valid date` };
      }
      return { value: str };
    }

    case 'file': {
      if (typeof value !== 'string' || !/^\/uploads\/[\w.-]+$/.test(value)) {
        return { error: `Upload a file for ${label}` };
      }
      return { value };
    }

    default:
      return { error: `Unsupported field type "${field.type}"` };
  }
}

export function validateAnswers(fields, answers = {}) {
  const errors = {};
  const values = {};
  for (const field of fields) {
    const result = checkField(field, answers[field.id]);
    if (result.error) errors[field.id] = result.error;
    else values[field.id] = result.value;
  }
  return { ok: Object.keys(errors).length === 0, errors, values };
}
