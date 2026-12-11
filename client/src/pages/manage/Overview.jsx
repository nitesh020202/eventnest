import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Armchair, Ticket, Copy, Check, CircleCheck, Circle, Lock, Unlock } from 'lucide-react';
import { useFetch } from '../../lib/useFetch.js';
import { formatDateTime, formatLongDate, formatTimeRange } from '../../lib/format.js';
import { Button, Card, CardHeader, PageLoader, StatCard } from '../../components/ui.jsx';
import BarChart from '../../components/BarChart.jsx';
import { useEvent } from './ManageEvent.jsx';

function CopyLink({ url }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-1.5 pl-3">
      <span className="flex-1 truncate font-mono text-sm text-slate-700">{url}</span>
      <Button size="sm" variant="secondary" onClick={copy}>
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  );
}

export default function Overview() {
  const { event, changeStatus, busy } = useEvent();
  // re-fetch stats whenever the event changes (e.g. after editing tickets)
  const { data: stats, loading } = useFetch(`/events/${event.id}/stats?v=${event.updatedAt}`);
  const publicUrl = `${window.location.origin}/event/${event.slug}`;
  const page = event.page;

  const checklist = [
    { done: true, label: 'Add event details', to: 'details' },
    { done: page.sections.length > 0 && page.hero.heading !== '', label: 'Design the landing page', to: 'page' },
    { done: event.formFields.length > 3, label: 'Customize the registration form', to: 'form', optional: true },
    { done: event.ticketCategories.length > 0, label: 'Set up ticket categories', to: 'tickets' },
    { done: event.status === 'PUBLISHED', label: 'Publish the event' },
  ];

  return (
    <div className="space-y-6">
      {!stats && loading ? (
        <PageLoader label="Loading stats…" />
      ) : (
        stats && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Registrations" value={stats.total} icon={Users} />
              <StatCard label="Seats remaining" value={stats.remaining} icon={Armchair} hint={`of ${stats.capacity} total`} />
              <StatCard label="Ticket categories" value={stats.byCategory.length} icon={Ticket} />
            </div>

            <div className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-3">
                <CardHeader title="Registrations over time" />
                <div className="p-5 pt-8">
                  <BarChart data={stats.daily} />
                </div>
              </Card>
              <Card className="lg:col-span-2">
                <CardHeader title="By ticket category" />
                <ul className="space-y-4 p-5">
                  {stats.byCategory.map((c) => {
                    const percent = c.quantity ? Math.round((c.sold / c.quantity) * 100) : 0;
                    return (
                      <li key={c.id}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="font-medium text-slate-700">{c.name}</span>
                          <span className="text-slate-500">
                            {c.sold} / {c.quantity} · {c.remaining} left
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percent}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </div>
          </>
        )
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Public link" description={event.status === 'PUBLISHED' ? 'Share this with your audience.' : 'Visible to everyone once you publish.'} />
          <div className="space-y-4 p-5">
            <CopyLink url={publicUrl} />
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p className="font-medium text-slate-700">{event.state.message}</p>
              {event.state.closesAt && <p className="text-slate-500">Closes {formatDateTime(event.state.closesAt)}</p>}
            </div>
            {event.status === 'PUBLISHED' && (
              <Button
                variant="secondary"
                loading={busy}
                onClick={() =>
                  event.registrationsClosed
                    ? changeStatus('reopen', 'Registrations reopened')
                    : changeStatus('close', 'Registrations closed')
                }
              >
                {event.registrationsClosed ? <Unlock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                {event.registrationsClosed ? 'Reopen registrations' : 'Close registrations'}
              </Button>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Setup checklist" description={`${formatLongDate(event.startsAt)} · ${formatTimeRange(event.startsAt, event.endsAt)}`} />
          <ul className="divide-y divide-slate-100">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-center gap-3 px-5 py-3 text-sm">
                {item.done ? <CircleCheck className="h-5 w-5 text-emerald-500" /> : <Circle className="h-5 w-5 text-slate-300" />}
                <span className={item.done ? 'text-slate-500' : 'font-medium text-slate-800'}>
                  {item.label}
                  {item.optional && <span className="ml-1 text-xs text-slate-400">(optional)</span>}
                </span>
                {item.to && (
                  <Link to={item.to} className="ml-auto text-xs font-medium text-indigo-600 hover:text-indigo-700">
                    {item.done ? 'Edit' : 'Start'}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
