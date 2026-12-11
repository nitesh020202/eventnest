import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { Button, Card, cn } from '../components/ui.jsx';
import { EMPTY_EVENT, STEPS, formToPayload, mapServerErrors, stepOfField, validateEvent } from '../components/EventFields.jsx';

export default function CreateEvent() {
  const { org } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ ...EMPTY_EVENT, organizerName: org.name, contactEmail: org.email, contactPhone: org.phone });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const next = async () => {
    const stepErrors = validateEvent(form, [current.key]);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length) return;
    if (!isLast) return setStep(step + 1);

    setSaving(true);
    try {
      const { event } = await api.post('/events', formToPayload(form));
      toast.success('Event created as a draft. Now design its landing page.');
      navigate(`/events/${event.id}/page`);
    } catch (err) {
      const fieldErrors = mapServerErrors(err.fields);
      setErrors(fieldErrors);
      const firstField = Object.keys(fieldErrors)[0];
      if (firstField) setStep(stepOfField(firstField));
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/events" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> Back to events
      </Link>
      <h1 className="text-2xl font-semibold text-slate-900">Create an event</h1>
      <p className="mt-1 text-sm text-slate-500">Four quick steps. You'll design the page, form and tickets right after.</p>

      <ol className="my-6 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s.key}>
            <button
              type="button"
              disabled={i > step}
              onClick={() => setStep(i)}
              className="flex w-full flex-col gap-2 text-left disabled:cursor-default"
            >
              <span className={cn('h-1.5 rounded-full', i <= step ? 'bg-indigo-600' : 'bg-slate-200')} />
              <span className="flex items-center gap-1.5 text-xs font-medium sm:text-sm">
                {i < step && <Check className="h-3.5 w-3.5 text-indigo-600" />}
                <span className={i === step ? 'text-indigo-700' : 'text-slate-500'}>{s.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            next();
          }}
          noValidate
        >
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <p className="text-xs font-medium text-slate-500">
              Step {step + 1} of {STEPS.length}
            </p>
            <h2 className="font-semibold text-slate-900">{current.description}</h2>
          </div>
          <div className="px-5 py-5 sm:px-6">
            <current.Component form={form} set={set} errors={errors} />
          </div>
          <div className="flex justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:px-6">
            <Button variant="secondary" onClick={() => setStep(step - 1)} disabled={step === 0}>
              Back
            </Button>
            <Button type="submit" loading={saving}>
              {isLast ? 'Create event' : 'Continue'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
