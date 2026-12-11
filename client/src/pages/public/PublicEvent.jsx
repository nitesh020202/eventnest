import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Flag } from 'lucide-react';
import { EMAIL_RE } from '@shared/formRules.js';
import { api } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { useToast } from '../../components/Toast.jsx';
import { Button, ErrorState, Field, Input, Modal, PageLoader, Textarea } from '../../components/ui.jsx';
import EventPage from '../../components/event-page/EventPage.jsx';
import RegistrationPanel from '../../components/event-page/RegistrationPanel.jsx';
import NotFound from '../NotFound.jsx';

function ReportButton({ slug }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  const send = async () => {
    const next = {};
    if (reason.trim().length < 10) next.reason = 'Tell us a bit more (at least 10 characters)';
    if (email.trim() && !EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSending(true);
    try {
      await api.post(`/public/events/${slug}/report`, { reason: reason.trim(), email: email.trim() });
      toast.success('Thanks. Our team will review this event.');
      setOpen(false);
      setReason('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
        <Flag className="h-3 w-3" /> Report this event
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Report this event"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={send} loading={sending}>
              Send report
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="What's wrong?" required error={errors.reason}>
            <Textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} error={errors.reason} maxLength={1000} />
          </Field>
          <Field label="Your email (optional)" error={errors.email}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
          </Field>
        </div>
      </Modal>
    </>
  );
}

export default function PublicEvent() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(`/public/events/${slug}`);
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  useEffect(() => {
    if (data?.event) document.title = `${data.event.page.hero.heading} · EventNest`;
    return () => {
      document.title = 'EventNest';
    };
  }, [data]);

  if (loading && !data) return <PageLoader label="Loading event…" />;
  if (error?.status === 404) return <NotFound title="Event not found" message="This event doesn't exist or isn't published yet." />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { event } = data;

  const register = async (payload) => {
    setSubmitting(true);
    setServerErrors({});
    try {
      const res = await api.post(`/public/events/${slug}/register`, payload);
      navigate(`/ticket/${res.registration.code}`, { state: { justRegistered: true } });
    } catch (err) {
      setServerErrors(err.fields);
      toast.error(err.message);
      // seats or status may have changed since the page loaded
      if (err.status === 409) reload();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <EventPage
        event={event}
        page={event.page}
        registration={
          <RegistrationPanel
            event={event}
            fields={event.formFields}
            tickets={event.ticketCategories}
            state={event.state}
            theme={event.page.theme}
            onSubmit={register}
            submitting={submitting}
            serverErrors={serverErrors}
            uploadUrl={`/public/events/${slug}/upload`}
          />
        }
      />
      <div className="flex justify-center pb-6" style={{ background: event.page.theme.background }}>
        <ReportButton slug={slug} />
      </div>
    </>
  );
}
