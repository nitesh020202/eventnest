import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Building2, CalendarDays, Users, Flag, LogOut, ExternalLink } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { formatDate, timeAgo } from '../../lib/format.js';
import { useToast } from '../../components/Toast.jsx';
import { Badge, Button, Card, EmptyState, ErrorState, Input, Modal, PageLoader, Spinner, StatCard, cn } from '../../components/ui.jsx';
import Logo from '../../components/Logo.jsx';

function Organizations() {
  const toast = useToast();
  const { data, error, reload, setData } = useFetch('/admin/organizations');
  const [busyId, setBusyId] = useState(null);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <Spinner className="mx-auto my-10 h-6 w-6" />;

  const toggle = async (org) => {
    setBusyId(org.id);
    try {
      await api.patch(`/admin/organizations/${org.id}`, { isActive: !org.isActive });
      setData((d) => ({ organizations: d.organizations.map((o) => (o.id === org.id ? { ...o, isActive: !o.isActive } : o)) }));
      toast.success(`${org.name} ${org.isActive ? 'deactivated' : 'activated'}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (!data.organizations.length) return <EmptyState icon={Building2} title="No organizations yet" />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs font-medium text-slate-500 uppercase">
          <tr>
            <th className="px-4 py-2.5">Organization</th>
            <th className="px-4 py-2.5">Events</th>
            <th className="px-4 py-2.5">Registrations</th>
            <th className="px-4 py-2.5">Joined</th>
            <th className="px-4 py-2.5">Status</th>
            <th className="px-4 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.organizations.map((o) => (
            <tr key={o.id}>
              <td className="px-4 py-3">
                <p className="font-medium text-slate-900">{o.name}</p>
                <p className="text-xs text-slate-500">{o.email}</p>
              </td>
              <td className="px-4 py-3">{o.eventCount}</td>
              <td className="px-4 py-3">{o.registrationCount}</td>
              <td className="px-4 py-3 text-slate-500">{formatDate(o.createdAt)}</td>
              <td className="px-4 py-3">{o.isActive ? <Badge color="green">Active</Badge> : <Badge color="red">Deactivated</Badge>}</td>
              <td className="px-4 py-3 text-right">
                <Button size="sm" variant={o.isActive ? 'secondary' : 'primary'} loading={busyId === o.id} onClick={() => toggle(o)}>
                  {o.isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TakedownModal({ event, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await api.patch(`/admin/events/${event.id}`, { takenDown: true, reason: reason.trim() });
      toast.success('Event taken down');
      onDone();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Take down "${event.name}"?`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" loading={busy} onClick={submit}>
            Take down
          </Button>
        </>
      }
    >
      <p className="mb-3 text-sm text-slate-600">The public page will be hidden and the organizer can't republish it. The organizer sees the reason.</p>
      <Input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} placeholder="Reason (e.g. misleading content)" />
    </Modal>
  );
}

function Events() {
  const toast = useToast();
  const { data, error, reload } = useFetch('/admin/events');
  const [target, setTarget] = useState(null);
  const [query, setQuery] = useState('');

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <Spinner className="mx-auto my-10 h-6 w-6" />;
  if (!data.events.length) return <EmptyState icon={CalendarDays} title="No events yet" />;

  const restore = async (event) => {
    try {
      await api.patch(`/admin/events/${event.id}`, { takenDown: false });
      toast.success('Event restored');
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const q = query.trim().toLowerCase();
  const events = data.events.filter((e) => !q || e.name.toLowerCase().includes(q) || e.org.name.toLowerCase().includes(q));

  return (
    <>
      <div className="border-b border-slate-100 p-4">
        <Input placeholder="Search events or organizations" value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-sm" />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-medium text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-2.5">Event</th>
              <th className="px-4 py-2.5">Organization</th>
              <th className="px-4 py-2.5">Date</th>
              <th className="px-4 py-2.5">Registrations</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {events.map((e) => (
              <tr key={e.id}>
                <td className="px-4 py-3">
                  <a href={`/event/${e.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-slate-900 hover:text-indigo-700">
                    {e.name} <ExternalLink className="h-3 w-3" />
                  </a>
                  {e.openReports > 0 && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-red-600">
                      <Flag className="h-3 w-3" /> {e.openReports} open report{e.openReports > 1 ? 's' : ''}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">{e.org.name}</td>
                <td className="px-4 py-3 text-slate-500">{formatDate(e.startsAt)}</td>
                <td className="px-4 py-3">{e.registeredCount}</td>
                <td className="px-4 py-3">
                  {e.takenDown ? <Badge color="red">Taken down</Badge> : <Badge color={e.status === 'PUBLISHED' ? 'green' : 'gray'}>{e.status.toLowerCase()}</Badge>}
                </td>
                <td className="px-4 py-3 text-right">
                  {e.takenDown ? (
                    <Button size="sm" variant="secondary" onClick={() => restore(e)}>
                      Restore
                    </Button>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => setTarget(e)}>
                      Take down
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {target && (
        <TakedownModal
          event={target}
          onClose={() => setTarget(null)}
          onDone={() => {
            setTarget(null);
            reload();
          }}
        />
      )}
    </>
  );
}

function Reports({ onChange }) {
  const toast = useToast();
  const { data, error, reload } = useFetch('/admin/reports');
  const [target, setTarget] = useState(null);

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <Spinner className="mx-auto my-10 h-6 w-6" />;
  if (!data.reports.length) return <EmptyState icon={Flag} title="No open reports" description="Reports from visitors show up here." />;

  const dismiss = async (report) => {
    try {
      await api.patch(`/admin/reports/${report.id}`);
      toast.success('Report dismissed');
      reload();
      onChange();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <>
      <ul className="divide-y divide-slate-100">
        {data.reports.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <a href={`/event/${r.event.slug}`} target="_blank" rel="noreferrer" className="font-medium text-slate-900 hover:text-indigo-700">
                {r.event.name}
              </a>
              <span className="text-sm text-slate-500"> · {r.event.org.name}</span>
              <p className="mt-1 text-sm whitespace-pre-line text-slate-700">{r.reason}</p>
              <p className="mt-1 text-xs text-slate-400">
                {r.email || 'Anonymous'} · {timeAgo(r.createdAt)}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button size="sm" variant="secondary" onClick={() => dismiss(r)}>
                Dismiss
              </Button>
              {!r.event.takenDown && (
                <Button size="sm" variant="danger" onClick={() => setTarget(r.event)}>
                  Take down
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {target && (
        <TakedownModal
          event={target}
          onClose={() => setTarget(null)}
          onDone={() => {
            setTarget(null);
            reload();
            onChange();
          }}
        />
      )}
    </>
  );
}

const TABS = [
  { key: 'organizations', label: 'Organizations' },
  { key: 'events', label: 'Events' },
  { key: 'reports', label: 'Reports' },
];

export default function AdminPanel() {
  const navigate = useNavigate();
  const me = useFetch('/admin/me');
  const stats = useFetch(me.data ? '/admin/stats' : null);
  const [tab, setTab] = useState('organizations');

  if (me.loading) return <PageLoader />;
  if (me.error?.status === 401) return <Navigate to="/admin/login" replace />;
  if (me.error) return <ErrorState error={me.error} onRetry={me.reload} />;

  const logout = async () => {
    await api.post('/admin/logout').catch(() => {});
    navigate('/admin/login');
  };

  const s = stats.data;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Logo to="/admin" />
          <Badge color="blue">Admin</Badge>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:block">{me.data.admin.email}</span>
            <Button variant="ghost" size="icon" onClick={logout} aria-label="Log out" title="Log out">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold text-slate-900">Platform overview</h1>
        {s && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Organizations" value={s.organizations} icon={Building2} hint={`${s.activeOrganizations} active`} />
            <StatCard label="Events" value={s.events} icon={CalendarDays} hint={`${s.publishedEvents} published`} />
            <StatCard label="Registrations" value={s.registrations} icon={Users} hint="Across the platform" />
            <StatCard label="Open reports" value={s.openReports} icon={Flag} />
          </div>
        )}

        <Card className="overflow-hidden">
          <div className="flex gap-1 border-b border-slate-200 px-2">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  '-mb-px border-b-2 px-3 py-3 text-sm font-medium',
                  tab === t.key ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-700',
                )}
              >
                {t.label}
                {t.key === 'reports' && s?.openReports > 0 && <span className="ml-1.5 rounded-full bg-red-100 px-1.5 text-xs text-red-700">{s.openReports}</span>}
              </button>
            ))}
          </div>
          {tab === 'organizations' && <Organizations />}
          {tab === 'events' && <Events />}
          {tab === 'reports' && <Reports onChange={stats.reload} />}
        </Card>
      </main>
    </div>
  );
}
