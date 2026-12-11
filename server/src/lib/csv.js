import { PHONE_RE } from '../../../shared/formRules.js';

// Values starting with = + - @ can run as formulas when the CSV is opened in
// Excel (CSV injection). Prefixing a quote makes them plain text. Phone
// numbers like "+91 98765 43210" are left alone.
function escapeFormula(value) {
  if (/^[=+\-@\t\r]/.test(value) && !PHONE_RE.test(value)) return `'${value}`;
  return value;
}

export function csvCell(value) {
  if (value === null || value === undefined) return '';
  const text = escapeFormula(String(value));
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows) {
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}
