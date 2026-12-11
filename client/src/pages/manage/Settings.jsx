import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, EyeOff, Lock, Unlock, Ban, Trash2 } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useToast } from '../../components/Toast.jsx';
import { Button, Card, CardHeader, ConfirmModal, Field, Input, Modal } from '../../components/ui.jsx';
import { useEvent } from './ManageEvent.jsx';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export default function Settings() {
  const { event, setEvent, changeStatus, busy } = useEvent();
  const toast = useToast();
  const navigate = useNavigate();
  const [slug, setSlug] = useState(event.slug);
  const [slugError, setSlugError] = useState('');
  const [savingSlug, setSavingSlug] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const cancelled = event.status === 'CANCELLED';

  const saveSlug = async (e) => {
    e.preventDefault();
    const value = slug.trim().toLowerCase();
    if (value.length < 3 || !SLUG_RE.test(value)) return setSlugError('Use at least 3 lowercase letters, numbers and single dashes');
    setSavingSlug(true);
    setSlugError('');
    try {
      const res = await api.put(`/events/${event.id}/slug`, { slug: value });
      setEvent(res.event);
      setSlug(res.event.slug);
      toast.success('Public link updated');
    } catch (err) {
      setSlugError(err.fields?.slug || err.message);
    } finally {
      setSavingSlug(false);
    }
  };

  const deleteEvent = async () => {
    setDeleting(true);
    try {
      await api.del(`/events/${event.id}`);
      toast.success('Event deleted');
      navigate('/events');
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card>
        <CardHeader title="Public link" description="Changing it breaks links you've already shared." />
        <form onSubmit={saveSlug} noValidate className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start">
          <Field className="flex-1" error={slugError}>
            <div className="flex items-center rounded-lg border border-slate-300 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
              <span className="pl-3 text-sm whitespace-nowrap text-slate-400">{window.location.host}/event/</span>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className="w-full rounded-r-lg bg-transparent py-2 pr-3 text-sm outline-none" />
            </div>
          </Field>
          <Button type="submit" variant="secondary" loading={savingSlug} disabled={slug === event.slug}>
            Update link
          </Button>
        </form>
      </Card>

      <Card>
        <CardHeader title="Publishing" />
        <div className="divide-y divide-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-medium text-slate-800">{event.status === 'PUBLISHED' ? 'Published' : cancelled ? 'Cancelled' : 'Draft'}</p>
              <p className="text-sm text-slate-500">
                {event.status === 'PUBLISHED' ? 'Anyone with the link can view the page.' : 'Only you can see this event.'}
              </p>
            </div>
            {event.status === 'DRAFT' && (
              <Button loading={busy} disabled={event.takenDown} onClick={() => changeStatus('publish', 'Event published')}>
                <Rocket className="h-4 w-4" /> Publish
              </Button>
            )}
            {event.status === 'PUBLISHED' && (
              <Button variant="secondary" loading={busy} onClick={() => changeStatus('unpublish', 'Event unpublished')}>
                <EyeOff className="h-4 w-4" /> Unpublish
              </Button>
            )}
          </div>
          {!cancelled && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="font-medium text-slate-800">Registrations {event.registrationsClosed ? 'closed' : 'open'}</p>
                <p className="text-sm text-slate-500">Close them manually at any time. The page stays visible.</p>
              </div>
              <Button
                variant="secondary"
                loading={busy}
                onClick={() => (event.registrationsClosed ? changeStatus('reopen', 'Registrations reopened') : changeStatus('close', 'Registrations closed'))}
              >
                {event.registrationsClosed ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                {event.registrationsClosed ? 'Reopen' : 'Close registrations'}
              </Button>
            </div>
          )}
        </div>
      </Card>

      <Card className="border-red-200">
        <CardHeader title="Danger zone" />
        <div className="divide-y divide-slate-100">
          {!cancelled && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="font-medium text-slate-800">Cancel event</p>
                <p className="text-sm text-slate-500">The page stays up with a "cancelled" notice. Registrations are kept. This can't be undone.</p>
              </div>
              <Button variant="secondary" onClick={() => setConfirmCancel(true)}>
                <Ban className="h-4 w-4" /> Cancel event
              </Button>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <p className="font-medium text-slate-800">Delete event</p>
              <p className="text-sm text-slate-500">Permanently removes the event and all {event.registeredCount} registrations.</p>
            </div>
            <Button variant="danger" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </div>
        </div>
      </Card>

      <ConfirmModal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel this event?"
        message="Visitors will see that the event is cancelled and won't be able to register."
        confirmLabel="Cancel event"
        danger
        loading={busy}
        onConfirm={async () => {
          await changeStatus('cancel', 'Event cancelled');
          setConfirmCancel(false);
        }}
      />

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete event"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Keep event
            </Button>
            <Button variant="danger" loading={deleting} disabled={deleteText !== event.name} onClick={deleteEvent}>
              Delete forever
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-slate-600">
          This deletes <strong>{event.name}</strong> and all its registrations. Type the event name to confirm.
        </p>
        <Input value={deleteText} onChange={(e) => setDeleteText(e.target.value)} placeholder={event.name} />
      </Modal>
    </div>
  );
}
