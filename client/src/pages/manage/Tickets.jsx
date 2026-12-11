import { useState } from 'react';
import { Plus, Trash2, Ticket } from 'lucide-react';
import { api } from '../../lib/api.js';
import { fromLocalInput, toDateTimeInput } from '../../lib/format.js';
import { useToast } from '../../components/Toast.jsx';
import { Button, Card, CardHeader, Field, Input, Toggle } from '../../components/ui.jsx';
import { useEvent } from './ManageEvent.jsx';

const toForm = (event) => ({
  categories: event.ticketCategories.map((t) => ({ id: t.id, name: t.name, description: t.description, quantity: String(t.quantity), sold: t.sold })),
  limitTotal: event.maxCapacity != null,
  maxCapacity: event.maxCapacity != null ? String(event.maxCapacity) : '',
  regStartsAt: toDateTimeInput(event.regStartsAt),
  regEndsAt: toDateTimeInput(event.regEndsAt),
});

function validate(form, event) {
  const errors = {};
  if (!form.categories.length) errors.categories = 'Add at least one ticket category';
  const names = new Set();
  form.categories.forEach((c, i) => {
    const qty = Number(c.quantity);
    if (!c.name.trim()) errors[`name-${i}`] = 'Name is required';
    else if (names.has(c.name.trim().toLowerCase())) errors[`name-${i}`] = 'Names must be unique';
    names.add(c.name.trim().toLowerCase());
    if (!Number.isInteger(qty) || qty < 1) errors[`quantity-${i}`] = 'At least 1';
    else if (qty < (c.sold || 0)) errors[`quantity-${i}`] = `${c.sold} already registered`;
  });
  if (form.limitTotal) {
    const cap = Number(form.maxCapacity);
    if (!Number.isInteger(cap) || cap < 1) errors.maxCapacity = 'Enter a whole number above 0';
    else if (cap < event.registeredCount) errors.maxCapacity = `Already ${event.registeredCount} registrations`;
  }
  if (form.regStartsAt && form.regEndsAt && form.regEndsAt <= form.regStartsAt) errors.regEndsAt = 'Must be after the start';
  return errors;
}

export default function Tickets() {
  const { event, setEvent } = useEvent();
  const toast = useToast();
  const [form, setForm] = useState(() => toForm(event));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const change = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setDirty(true);
  };
  const setCategory = (i, patch) => change({ categories: form.categories.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  const ticketTotal = form.categories.reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);
  const effectiveCap = form.limitTotal && Number(form.maxCapacity) ? Math.min(Number(form.maxCapacity), ticketTotal) : ticketTotal;

  const save = async (e) => {
    e.preventDefault();
    const next = validate(form, event);
    setErrors(next);
    if (Object.keys(next).length) return toast.error('Please fix the highlighted fields');

    setSaving(true);
    try {
      const res = await api.put(`/events/${event.id}/tickets`, {
        categories: form.categories.map((c) => ({ id: c.id, name: c.name.trim(), description: c.description.trim(), quantity: Number(c.quantity) })),
        maxCapacity: form.limitTotal ? Number(form.maxCapacity) : null,
        regStartsAt: fromLocalInput(form.regStartsAt),
        regEndsAt: fromLocalInput(form.regEndsAt),
      });
      setEvent(res.event);
      setForm(toForm(res.event));
      setDirty(false);
      toast.success('Tickets saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="mx-auto max-w-3xl space-y-6">
      <Card>
        <CardHeader title="Ticket categories" description="All tickets are free. Each category has its own seat limit." />
        <div className="space-y-3 p-5">
          {form.categories.map((c, i) => (
            <div key={c.id || `new-${i}`} className="rounded-lg border border-slate-200 p-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto] sm:items-start">
                <Field label="Name" required error={errors[`name-${i}`]}>
                  <Input value={c.name} maxLength={60} onChange={(e) => setCategory(i, { name: e.target.value })} error={errors[`name-${i}`]} placeholder="Student Pass" />
                </Field>
                <Field label="Seats" required error={errors[`quantity-${i}`]}>
                  <Input type="number" min={Math.max(1, c.sold || 0)} value={c.quantity} onChange={(e) => setCategory(i, { quantity: e.target.value })} error={errors[`quantity-${i}`]} />
                </Field>
                <Button
                  variant="ghost"
                  className="sm:mt-7"
                  disabled={c.sold > 0}
                  title={c.sold > 0 ? 'This ticket has registrations and cannot be removed' : 'Remove'}
                  onClick={() => change({ categories: form.categories.filter((_, j) => j !== i) })}
                >
                  <Trash2 className="h-4 w-4 text-red-500" /> <span className="sm:hidden">Remove</span>
                </Button>
              </div>
              <Field label="Description" className="mt-3">
                <Input value={c.description} maxLength={200} onChange={(e) => setCategory(i, { description: e.target.value })} placeholder="Who is this ticket for?" />
              </Field>
              {c.sold > 0 && <p className="mt-2 text-xs text-slate-500">{c.sold} registered so far</p>}
            </div>
          ))}
          {errors.categories && <p className="text-sm text-red-600">{errors.categories}</p>}
          <Button variant="secondary" onClick={() => change({ categories: [...form.categories, { name: '', description: '', quantity: '50', sold: 0 }] })} disabled={form.categories.length >= 20}>
            <Plus className="h-4 w-4" /> Add ticket category
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader title="Capacity" />
        <div className="space-y-4 p-5">
          <Toggle checked={form.limitTotal} onChange={(limitTotal) => change({ limitTotal })} label="Limit total registrations for the event" />
          {form.limitTotal && (
            <Field label="Maximum registrations" error={errors.maxCapacity} hint="Useful when categories share one venue.">
              <Input type="number" min={1} className="max-w-48" value={form.maxCapacity} onChange={(e) => change({ maxCapacity: e.target.value })} error={errors.maxCapacity} />
            </Field>
          )}
          <p className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
            <Ticket className="h-4 w-4 text-slate-400" />
            Up to <strong>{effectiveCap}</strong> people can register ({event.registeredCount} so far).
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader title="Registration window" description="Leave empty to open as soon as the event is published and close when it ends." />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Field label="Opens" error={errors.regStartsAt}>
            <Input type="datetime-local" value={form.regStartsAt} onChange={(e) => change({ regStartsAt: e.target.value })} />
          </Field>
          <Field label="Closes" error={errors.regEndsAt}>
            <Input type="datetime-local" value={form.regEndsAt} onChange={(e) => change({ regEndsAt: e.target.value })} error={errors.regEndsAt} />
          </Field>
        </div>
      </Card>

      <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
        {dirty && <span className="text-sm text-amber-600">Unsaved changes</span>}
        <Button type="submit" loading={saving} disabled={!dirty}>
          Save tickets
        </Button>
      </div>
    </form>
  );
}
