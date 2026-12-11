import { useEffect, useState } from 'react';
import { GripVertical, ChevronUp, ChevronDown, Trash2, Plus, Lock, X, ChevronRight } from 'lucide-react';
import { FIELD_TYPES, OPTION_TYPES } from '@shared/formRules.js';
import { api } from '../../lib/api.js';
import { moveItem, useDragSort } from '../../lib/useDragSort.js';
import { useToast } from '../../components/Toast.jsx';
import { Badge, Button, Card, CardHeader, Field, Input, Select, Toggle, cn } from '../../components/ui.jsx';
import DynamicForm from '../../components/DynamicForm.jsx';
import { useEvent } from './ManageEvent.jsx';

let tempId = 0;
const newField = (props) => ({
  id: `new-${++tempId}`,
  label: '',
  type: 'text',
  required: false,
  placeholder: '',
  options: [],
  rules: {},
  role: null,
  ...props,
});

// One-click presets for the fields organizers ask for most often
const PRESETS = [
  { label: 'College / University', type: 'text' },
  { label: 'Course / Branch', type: 'text' },
  { label: 'Year of study', type: 'select', options: ['1st year', '2nd year', '3rd year', '4th year', 'Graduated'] },
  { label: 'Company', type: 'text' },
  { label: 'Designation', type: 'text' },
  { label: 'Age', type: 'number', rules: { min: 1, max: 120 } },
  { label: 'Gender', type: 'radio', options: ['Female', 'Male', 'Other', 'Prefer not to say'] },
  { label: 'Address', type: 'textarea' },
  { label: 'Phone', type: 'phone' },
];

function validateFields(fields) {
  for (const f of fields) {
    if (!f.label.trim()) return 'Every field needs a label';
    if (OPTION_TYPES.includes(f.type)) {
      const options = f.options.map((o) => o.trim()).filter(Boolean);
      if (!options.length) return `"${f.label}" needs at least one option`;
      if (new Set(options).size !== options.length) return `"${f.label}" has duplicate options`;
    }
  }
  return null;
}

function OptionsEditor({ options, onChange }) {
  return (
    <div className="space-y-2">
      {options.map((opt, i) => (
        <div key={i} className="flex gap-2">
          <Input value={opt} placeholder={`Option ${i + 1}`} onChange={(e) => onChange(options.map((o, j) => (j === i ? e.target.value : o)))} />
          <Button size="icon" variant="ghost" className="h-10 w-10" onClick={() => onChange(options.filter((_, j) => j !== i))} aria-label="Remove option">
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button size="sm" variant="secondary" onClick={() => onChange([...options, ''])}>
        <Plus className="h-4 w-4" /> Add option
      </Button>
    </div>
  );
}

function NumberRule({ label, value, onChange }) {
  return (
    <Field label={label}>
      <Input type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} />
    </Field>
  );
}

function FieldSettings({ field, onChange }) {
  const set = (patch) => onChange({ ...field, ...patch });
  const setRule = (key, value) => set({ rules: { ...field.rules, [key]: value } });
  const locked = field.role === 'name' || field.role === 'email';

  return (
    <div className="space-y-4 border-t border-slate-100 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Label" required>
          <Input value={field.label} maxLength={100} onChange={(e) => set({ label: e.target.value })} />
        </Field>
        <Field label="Type" hint={field.role ? 'Fixed: used for search and confirmation emails' : null}>
          <Select
            value={field.type}
            disabled={Boolean(field.role)}
            onChange={(e) => {
              const type = e.target.value;
              set({ type, options: OPTION_TYPES.includes(type) && !field.options.length ? ['Option 1', 'Option 2'] : field.options, rules: {} });
            }}
          >
            {Object.entries(FIELD_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {!OPTION_TYPES.includes(field.type) && !['date', 'file'].includes(field.type) && (
        <Field label="Placeholder">
          <Input value={field.placeholder} maxLength={120} onChange={(e) => set({ placeholder: e.target.value })} />
        </Field>
      )}

      {OPTION_TYPES.includes(field.type) && (
        <Field label="Options">
          <OptionsEditor options={field.options} onChange={(options) => set({ options })} />
        </Field>
      )}

      {['text', 'textarea'].includes(field.type) && (
        <div className="grid grid-cols-2 gap-4">
          <NumberRule label="Min length" value={field.rules.minLength} onChange={(v) => setRule('minLength', v)} />
          <NumberRule label="Max length" value={field.rules.maxLength} onChange={(v) => setRule('maxLength', v)} />
        </div>
      )}
      {field.type === 'number' && (
        <div className="grid grid-cols-2 gap-4">
          <NumberRule label="Minimum" value={field.rules.min} onChange={(v) => setRule('min', v)} />
          <NumberRule label="Maximum" value={field.rules.max} onChange={(v) => setRule('max', v)} />
        </div>
      )}

      <Toggle checked={field.required} disabled={locked} onChange={(required) => set({ required })} label={locked ? 'Required (always)' : 'Required'} />
    </div>
  );
}

export default function FormBuilder() {
  const { event, setEvent } = useEvent();
  const toast = useToast();
  const [fields, setFields] = useState(event.formFields);
  const [openId, setOpenId] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  const update = (next) => {
    setFields(next);
    setDirty(true);
  };
  const { dragProps, dragIndex, overIndex } = useDragSort(fields, update);

  useEffect(() => {
    const onUnload = (e) => dirty && e.preventDefault();
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  const addField = (props) => {
    const field = newField(props);
    update([...fields, field]);
    setOpenId(field.id);
    setShowPresets(false);
  };

  const save = async () => {
    const problem = validateFields(fields);
    if (problem) return toast.error(problem);

    setSaving(true);
    try {
      const payload = fields.map((f) => ({
        ...f,
        id: f.id.startsWith('new-') ? undefined : f.id,
        label: f.label.trim(),
        options: OPTION_TYPES.includes(f.type) ? f.options.map((o) => o.trim()).filter(Boolean) : [],
      }));
      const res = await api.put(`/events/${event.id}/form`, { fields: payload });
      setEvent(res.event);
      setFields(res.event.formFields);
      setOpenId(null);
      setDirty(false);
      toast.success('Registration form saved');
    } catch (err) {
      toast.error(Object.values(err.fields)[0] || err.message);
    } finally {
      setSaving(false);
    }
  };

  // preview needs options without blanks to behave like the real form
  const previewFields = fields
    .filter((f) => f.label.trim())
    .map((f) => ({ ...f, options: f.options.map((o) => o.trim()).filter(Boolean) }));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-4">
        <Card>
          <CardHeader
            title="Registration form"
            description="Choose what to ask participants. Drag to reorder."
            action={
              <Button onClick={save} loading={saving} disabled={!dirty}>
                Save form
              </Button>
            }
          />
          <ul className="space-y-2 p-4">
            {fields.map((field, i) => {
              const open = openId === field.id;
              const locked = field.role === 'name' || field.role === 'email';
              return (
                <li
                  key={field.id}
                  {...(open ? {} : dragProps(i))}
                  className={cn(
                    'rounded-lg border bg-white',
                    dragIndex === i && 'opacity-40',
                    overIndex === i && dragIndex !== i ? 'border-indigo-400' : open ? 'border-indigo-300 ring-1 ring-indigo-300' : 'border-slate-200',
                  )}
                >
                  <div className="flex items-center gap-2 p-2">
                    <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-400" />
                    <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => setOpenId(open ? null : field.id)}>
                      <ChevronRight className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-90')} />
                      <span className="truncate text-sm font-medium text-slate-800">{field.label || <em className="text-slate-400">Untitled field</em>}</span>
                      {field.required && <span className="text-red-500">*</span>}
                      <Badge>{FIELD_TYPES[field.type]}</Badge>
                      {locked && <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                    </button>
                    <Button size="icon" variant="ghost" onClick={() => update(moveItem(fields, i, i - 1))} disabled={i === 0} aria-label="Move up">
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => update(moveItem(fields, i, i + 1))} disabled={i === fields.length - 1} aria-label="Move down">
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={locked}
                      title={locked ? 'Name and email are always collected' : 'Remove field'}
                      onClick={() => update(fields.filter((f) => f.id !== field.id))}
                      aria-label="Remove field"
                    >
                      <Trash2 className={cn('h-4 w-4', !locked && 'text-red-500')} />
                    </Button>
                  </div>
                  {open && <FieldSettings field={field} onChange={(next) => update(fields.map((f) => (f.id === next.id ? next : f)))} />}
                </li>
              );
            })}
          </ul>

          <div className="border-t border-slate-100 p-4">
            {showPresets ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  {PRESETS.filter((p) => !fields.some((f) => f.label === p.label)).map((p) => (
                    <button key={p.label} onClick={() => addField(p)} className="rounded-full border border-slate-300 px-3 py-1 text-sm text-slate-700 hover:border-indigo-400 hover:bg-indigo-50">
                      + {p.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => addField({ label: 'New question' })}>
                    <Plus className="h-4 w-4" /> Blank field
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowPresets(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="secondary" onClick={() => setShowPresets(true)} disabled={fields.length >= 40}>
                <Plus className="h-4 w-4" /> Add field
              </Button>
            )}
          </div>
        </Card>
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <Card>
          <CardHeader title="Preview" description="Try it: validation works exactly like on the public page." />
          <div className="p-5">
            <DynamicForm
              key={JSON.stringify(previewFields)}
              fields={previewFields}
              brand={event.page.theme.primary}
              submitLabel="Test validation"
              onSubmit={() => toast.success('All fields are valid. This is how a registration would be submitted.')}
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
