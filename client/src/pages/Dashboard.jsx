import { Link } from 'react-router-dom';
import { CalendarDays, Activity, Users, Plus, CalendarX, Inbox } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../lib/useFetch.js';
import { formatDate, formatTime, timeAgo } from '../lib/format.js';
import { Button, Card, CardHeader, EmptyState, ErrorState, PageLoader, StatCard } from '../components/ui.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

function EventRow({ event }) {
  const date = new Date(event.startsAt);
  return (
    <Link to={`/events/${event.id}`} className="flex items-center gap-4 px-5 py-3 hover:bg-slate-50">
      <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-indigo-50 py-1.5 text-indigo-700">
        <span className="text-[10px] font-semibold uppercase">{date.toLocaleString('en', { month: 'short' })}</span>
        <span className="text-lg leading-none font-bold">{date.getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-slate-900">{event.name}</p>
        <p className="truncate text-sm text-slate-500">
          {formatTime(event.startsAt)} · {event.mode === 'ONLINE' ? 'Online' : event.venue}
        </p>
      </div>
      <div className="hidden text-right sm:block">
        <p className="text-sm font-medium text-slate-700">{event.registeredCount}</p>
        <p className="text-xs text-slate-500">registered</p>
      </div>
      <StatusBadge event={event} />
    </Link>
  );
}

export default function Dashboard() {
  const { org } = useAuth();
  const { data, error, loading, reload } = useFetch('/dashboard');

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { stats, upcoming, past, recentRegistrations } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Welcome back, {org.name}</h1>
          <p className="mt-1 text-sm text-slate-500">Here's how your events are doing.</p>
        </div>
        <Button as={Link} to="/events/new">
          <Plus className="h-4 w-4" /> Create event
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total events" value={stats.totalEvents} icon={CalendarDays} />
        <StatCard label="Active events" value={stats.activeEvents} icon={Activity} hint="Published and not yet over" />
        <StatCard label="Total registrations" value={stats.totalRegistrations} icon={Users} />
      </div>

      {stats.totalEvents === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarDays}
            title="No events yet"
            description="Create your first event, design its page and share the link to start collecting registrations."
            action={
              <Button as={Link} to="/events/new">
                <Plus className="h-4 w-4" /> Create your first event
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            <Card>
              <CardHeader title="Upcoming events" />
              {upcoming.length ? (
                <div className="divide-y divide-slate-100">
                  {upcoming.map((e) => (
                    <EventRow key={e.id} event={e} />
                  ))}
                </div>
              ) : (
                <EmptyState icon={CalendarDays} title="No upcoming events" />
              )}
            </Card>
            <Card>
              <CardHeader title="Past events" />
              {past.length ? (
                <div className="divide-y divide-slate-100">
                  {past.map((e) => (
                    <EventRow key={e.id} event={e} />
                  ))}
                </div>
              ) : (
                <EmptyState icon={CalendarX} title="No past events yet" />
              )}
            </Card>
          </div>

          <Card className="lg:col-span-2 lg:self-start">
            <CardHeader title="Recent registrations" />
            {recentRegistrations.length ? (
              <ul className="divide-y divide-slate-100">
                {recentRegistrations.map((r) => (
                  <li key={r.id}>
                    <Link to={`/events/${r.event.id}/participants`} className="block px-5 py-3 hover:bg-slate-50">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-slate-900">{r.name}</p>
                        <span className="shrink-0 text-xs text-slate-400">{timeAgo(r.createdAt)}</span>
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {r.event.name} · {r.ticketCategory.name}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon={Inbox} title="No registrations yet" description="They'll show up here as soon as people sign up." />
            )}
          </Card>
        </div>
      )}
      <p className="text-xs text-slate-400">Last updated {formatDate(new Date())}</p>
    </div>
  );
}
