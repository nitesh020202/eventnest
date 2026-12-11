import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CalendarDays, MapPin, Globe, Search } from 'lucide-react';
import { useFetch } from '../lib/useFetch.js';
import { formatDate, formatTime } from '../lib/format.js';
import { Button, Card, EmptyState, ErrorState, Input, PageLoader, Select } from '../components/ui.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const FILTERS = {
  all: () => true,
  live: (e) => e.status === 'PUBLISHED' && new Date(e.endsAt) >= new Date(),
  draft: (e) => e.status === 'DRAFT',
  past: (e) => new Date(e.endsAt) < new Date(),
};

export default function Events() {
  const { data, error, loading, reload } = useFetch('/events');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const events = data.events.filter((e) => FILTERS[filter](e) && e.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-slate-900">Events</h1>
        <Button as={Link} to="/events/new">
          <Plus className="h-4 w-4" /> Create event
        </Button>
      </div>

      {data.events.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="Search events" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <Select className="sm:w-44" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All events</option>
            <option value="live">Published</option>
            <option value="draft">Drafts</option>
            <option value="past">Past</option>
          </Select>
        </div>
      )}

      {data.events.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarDays}
            title="You haven't created any events"
            description="It takes about two minutes to set one up."
            action={
              <Button as={Link} to="/events/new">
                Create event
              </Button>
            }
          />
        </Card>
      ) : events.length === 0 ? (
        <Card>
          <EmptyState icon={Search} title="No events match your filters" />
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => {
            const percent = e.capacity ? Math.min(100, Math.round((e.registeredCount / e.capacity) * 100)) : 0;
            return (
              <Link key={e.id} to={`/events/${e.id}`} className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                <div className="aspect-[3/1] bg-gradient-to-br from-indigo-500 to-violet-600">
                  {e.bannerUrl && <img src={e.bannerUrl} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-slate-900 group-hover:text-indigo-700">{e.name}</h2>
                    <StatusBadge event={e} />
                  </div>
                  <div className="space-y-1 text-sm text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4" /> {formatDate(e.startsAt)}, {formatTime(e.startsAt)}
                    </p>
                    <p className="flex items-center gap-1.5 truncate">
                      {e.mode === 'ONLINE' ? <Globe className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                      {e.mode === 'ONLINE' ? 'Online' : e.venue}
                    </p>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-slate-500">
                      <span>{e.registeredCount} registered</span>
                      <span>{e.capacity} seats</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
