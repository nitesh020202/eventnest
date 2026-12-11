import { useState } from 'react';
import { Paperclip, Loader2 } from 'lucide-react';
import { checkField, validateAnswers } from '@shared/formRules.js';
import { uploadFile } from '../lib/api.js';

const inputClass = (error) =>
  `block w-full rounded-[calc(var(--radius,12px)/2)] border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
    error ? 'border-red-400 focus:ring-red-200' : 'border-slate-300 focus:ring-[var(--brand)] focus:border-transparent'
  }`;

function FileField({ field, value, onChange, uploadUrl, disabled, error }) {
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [uploadError, setUploadError] = useState('');

  const handle = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return setUploadError('File must be under 5 MB');
    setBusy(true);
    setUploadError('');
    try {
      onChange(await uploadFile(file, uploadUrl));
      setName(file.name);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label className={`${inputClass(error || uploadError)} flex cursor-pointer items-center gap-2 ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4 text-slate-400" />}
        <span className="truncate text-slate-500">{value ? name || 'File uploaded' : 'Choose a file (image or PDF)'}</span>
        <input type="file" className="hidden" accept="image/*,application/pdf" onChange={handle} disabled={disabled || busy} id={field.id} />
      </label>
      {uploadError && <p className="mt-1 text-xs text-red-600">{uploadError}</p>}
    </div>
  );
}

function FieldInput({ field, value, onChange, onBlur, error, uploadUrl, disabled }) {
  const common = { id: field.id, name: field.id, disabled, onBlur, 'aria-invalid': Boolean(error), placeholder: field.placeholder || undefined };

  switch (field.type) {
    case 'textarea':
      return <textarea rows={4} {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={inputClass(error)} />;
    case 'select':
      return (
        <select {...common} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={inputClass(error)}>
          <option value="">Select…</option>
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case 'radio':
      return (
        <div className="flex flex-wrap gap-x-5 gap-y-2" role="radiogroup">
          {field.options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input type="radio" name={field.id} value={o} checked={value === o} onChange={() => onChange(o)} disabled={disabled} className="accent-[var(--brand)]" />
              {o}
            </label>
          ))}
        </div>
      );
    case 'checkbox': {
      const selected = Array.isArray(value) ? value : [];
      return (
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {field.options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selected.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...selected, o] : selected.filter((v) => v !== o))}
                disabled={disabled}
                className="accent-[var(--brand)]"
              />
              {o}
            </label>
          ))}
        </div>
      );
    }
    case 'file':
      return <FileField field={field} value={value} onChange={onChange} uploadUrl={uploadUrl} disabled={disabled} error={error} />;
    default: {
      const type = { email: 'email', phone: 'tel', number: 'number', date: 'date' }[field.type] || 'text';
      return (
        <input
          type={type}
          {...common}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          min={field.rules?.min ?? undefined}
          max={field.rules?.max ?? undefined}
          className={inputClass(error)}
        />
      );
    }
  }
}

// Renders any form built in the form builder. Validation uses the same
// shared rules as the server: fields are checked on blur and all together
// on submit. Errors coming back from the server are shown the same way.
export default function DynamicForm({ fields, onSubmit, submitLabel = 'Submit', submitting, disabled, uploadUrl, serverErrors, brand, beforeSubmit }) {
  const [values, setValues] = useState({});
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});

  const allErrors = { ...errors, ...serverErrors };

  const setValue = (field, value) => {
    setValues((v) => ({ ...v, [field.id]: value }));
    if (touched[field.id] || errors[field.id]) {
      setErrors((e) => ({ ...e, [field.id]: checkField(field, value).error }));
    }
  };

  const blur = (field) => {
    setTouched((t) => ({ ...t, [field.id]: true }));
    setErrors((e) => ({ ...e, [field.id]: checkField(field, values[field.id]).error }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = validateAnswers(fields, values);
    setErrors(result.errors);
    setTouched(Object.fromEntries(fields.map((f) => [f.id, true])));
    if (!result.ok) {
      const first = fields.find((f) => result.errors[f.id]);
      document.getElementById(first?.id)?.focus();
      return;
    }
    onSubmit(result.values);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4" style={{ '--brand': brand }}>
      {fields.map((field) => (
        <div key={field.id}>
          <label htmlFor={field.id} className="mb-1.5 block text-sm font-medium text-slate-700">
            {field.label}
            {field.required && <span className="ml-0.5 text-red-500">*</span>}
          </label>
          <FieldInput
            field={field}
            value={values[field.id]}
            onChange={(v) => setValue(field, v)}
            onBlur={() => blur(field)}
            error={allErrors[field.id]}
            uploadUrl={uploadUrl}
            disabled={disabled}
          />
          {allErrors[field.id] && <p className="mt-1 text-xs text-red-600">{allErrors[field.id]}</p>}
        </div>
      ))}
      {beforeSubmit}
      <button
        type="submit"
        disabled={submitting || disabled}
        className="flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold shadow transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        style={{ background: brand, color: 'var(--on-brand, #fff)', borderRadius: 'calc(var(--radius, 12px) / 2)' }}
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitLabel}
      </button>
    </form>
  );
}
