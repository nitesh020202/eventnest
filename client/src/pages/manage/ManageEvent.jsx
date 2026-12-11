import { useState } from 'react';
import { Link, NavLink, Outlet, useOutletContext, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Rocket, EyeOff, AlertTriangle } from 'lucide-react';
import { useFetch } from '../../lib/useFetch.js';
import { api } from '../../lib/api.js';
import { useToast } from '../../components/Toast.jsx';
import { Button, ErrorState, PageLoader, cn } from '../../components/ui.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import NotFound from '../NotFound.jsx';

const TABS = [
  { to: '', label: 'Overview', end: true },
  { to: 'details', label: 'Details' },
  { to: 'page', label: 'Landing page' },
  { to: 'form', label: 'Form' },
  { to: 'tickets', label: 'Tickets' },
  { to: 'participants', label: 'Participants' },
  { to: 'settings', label: 'Settings' },
];

// Loads the event once and shares it with every tab through the outlet
// context, so switching tabs doesn't refetch and saves update the header too.
export default function ManageEvent() {
  const { id } = useParams();
  const { data, error, loading, reload, setData } = useFetch(`/events/${id}`);
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (loading && !data) return <PageLoader />;
  if (error?.status === 404) return <NotFound title="Event not found" message="It may have been deleted, or it belongs to another organization." />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const event = data.event;
  const setEvent = (updated) => setData({ event: updated });

  const changeStatus = async (action, message) => {
    setBusy(true);
    try {
      const res = await api.post(`/events/${event.id}/status`, { action });
      setEvent(res.event);
      toast.success(message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Link to="/events" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="h-4 w-4" /> All events
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="truncate text-2xl font-semibold text-slate-900">{event.name}</h1>
            <StatusBadge event={event} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            /event/{event.slug}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {event.status === 'PUBLISHED' && (
            <Button as="a" href={`/event/${event.slug}`} target="_blank" rel="noreferrer" variant="secondary">
              <ExternalLink className="h-4 w-4" /> View page
            </Button>
          )}
          {event.status === 'DRAFT' && !event.takenDown && (
            <Button loading={busy} onClick={() => changeStatus('publish', 'Event published. Your page is live!')}>
              <Rocket className="h-4 w-4" /> Publish
            </Button>
          )}
          {event.status === 'PUBLISHED' && (
            <Button variant="secondary" loading={busy} onClick={() => changeStatus('unpublish', 'Event unpublished. The page is hidden.')}>
              <EyeOff className="h-4 w-4" /> Unpublish
            </Button>
          )}
        </div>
      </div>

      {event.takenDown && (
        <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          This event was taken down by the platform admin{event.takedownReason ? `: ${event.takedownReason}` : '.'} It is hidden from the public.
        </div>
      )}

      <nav className="-mx-4 mt-6 overflow-x-auto border-b border-slate-200 px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-1">
          {TABS.map((tab) => (
            <NavLink
              key={tab.label}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  '-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap',
                  isActive ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-700',
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="pt-6">
        <Outlet context={{ event, setEvent, reload, changeStatus, busy }} />
      </div>
    </div>
  );
}

export const useEvent = () => useOutletContext();
