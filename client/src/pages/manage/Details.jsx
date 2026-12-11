import { useState } from 'react';
import { api } from '../../lib/api.js';
import { useToast } from '../../components/Toast.jsx';
import { Button, Card, CardHeader } from '../../components/ui.jsx';
import { STEPS, eventToForm, formToPayload, mapServerErrors, validateEvent } from '../../components/EventFields.jsx';
import { useEvent } from './ManageEvent.jsx';

export default function Details() {
  const { event, setEvent } = useEvent();
  const toast = useToast();
  const [form, setForm] = useState(() => eventToForm(event));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const next = validateEvent(form);
    setErrors(next);
    if (Object.keys(next).length) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    setSaving(true);
    try {
      const res = await api.put(`/events/${event.id}`, formToPayload(form));
      setEvent(res.event);
      setDirty(false);
      toast.success('Event details saved');
    } catch (err) {
      setErrors(mapServerErrors(err.fields));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="mx-auto max-w-3xl space-y-6">
      {STEPS.map(({ key, title, description, Component }) => (
        <Card key={key}>
          <CardHeader title={title} description={description} />
          <div className="p-5">
            <Component form={form} set={set} errors={errors} />
          </div>
        </Card>
      ))}
      <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
        {dirty && <span className="text-sm text-amber-600">Unsaved changes</span>}
        <Button type="submit" loading={saving} disabled={!dirty}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
