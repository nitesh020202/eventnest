import { useEffect, useState } from 'react';
import { Search, Download, Users, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useFetch } from '../../lib/useFetch.js';
import { formatDateTime } from '../../lib/format.js';
import { Badge, Button, Card, EmptyState, ErrorState, Input, Modal, Select, Spinner } from '../../components/ui.jsx';
import { useEvent } from './ManageEvent.jsx';

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function AnswerValue({ answer }) {
  const { type, value } = answer;
  if (value === '' || value == null || (Array.isArray(value) && !value.length)) return <span className="text-slate-400">—</span>;
  if (Array.isArray(value)) return value.join(', ');
  if (type === 'file')
    return (
      <a href={value} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-indigo-600 hover:underline">
        View file <ExternalLink className="h-3 w-3" />
      </a>
    );
  return String(value);
}

export default function Participants() {
  const { event } = useEvent();
  const [search, setSearch] = useState('');
  const [ticket, setTicket] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const q = useDebounced(search.trim());

  // Date inputs are local days; send the exact start/end of those days
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (ticket) params.set('ticket', ticket);
  if (from) params.set('from', new Date(`${from}T00:00:00`).toISOString());
  if (to) params.set('to', new Date(`${to}T23:59:59.999`).toISOString());
  const filterQuery = params.toString();

  useEffect(() => setPage(1), [filterQuery]);

  const { data, error, loading, reload } = useFetch(`/events/${event.id}/registrations?${filterQuery}&page=${page}`);
  const filtersActive = Boolean(q || ticket || from || to);

  const clearFilters = () => {
    setSearch('');
    setTicket('');
    setFrom('');
    setTo('');
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_150px_150px_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input className="pl-9" placeholder="Search name, email, phone or ID" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={ticket} onChange={(e) => setTicket(e.target.value)} aria-label="Ticket category">
            <option value="">All tickets</option>
            {event.ticketCategories.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Registered from" title="Registered from" />
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Registered to" title="Registered to" />
          <Button as="a" href={`/api/events/${event.id}/registrations/export?${filterQuery}`} variant="secondary">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
        {filtersActive && (
          <button onClick={clearFilters} className="mt-2 text-xs font-medium text-indigo-600 hover:text-indigo-700">
            Clear filters
          </button>
        )}
      </Card>

      <Card className="overflow-hidden">
        {error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !data ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={Users}
            title={filtersActive ? 'No participants match your filters' : 'No registrations yet'}
            description={filtersActive ? 'Try a different search or clear the filters.' : 'Share your event link to start getting registrations.'}
          />
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-sm text-slate-500">
              <span>
                {data.total} participant{data.total === 1 ? '' : 's'}
              </span>
              {loading && <Spinner className="h-4 w-4" />}
            </div>

            {/* table on larger screens */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Email</th>
                    <th className="px-4 py-2.5">Phone</th>
                    <th className="px-4 py-2.5">Ticket</th>
                    <th className="px-4 py-2.5">Registered</th>
                    <th className="px-4 py-2.5">ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((r) => (
                    <tr key={r.id} onClick={() => setSelected(r)} className="cursor-pointer hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">{r.name}</td>
                      <td className="px-4 py-3 text-slate-600">{r.email}</td>
                      <td className="px-4 py-3 text-slate-600">{r.phone || '—'}</td>
                      <td className="px-4 py-3">
                        <Badge color="blue">{r.ticketCategory.name}</Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(r.createdAt)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.code}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* cards on mobile */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {data.items.map((r) => (
                <li key={r.id}>
                  <button onClick={() => setSelected(r)} className="w-full px-4 py-3 text-left hover:bg-slate-50">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-slate-900">{r.name}</p>
                      <Badge color="blue">{r.ticketCategory.name}</Badge>
                    </div>
                    <p className="text-sm text-slate-500">{r.email}</p>
                    <p className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</p>
                  </button>
                </li>
              ))}
            </ul>

            {data.pages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <span className="text-sm text-slate-500">
                  Page {data.page} of {data.pages}
                </span>
                <Button size="sm" variant="secondary" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </Card>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.name}>
        {selected && (
          <dl className="space-y-3 text-sm">
            <div className="grid grid-cols-3 gap-2">
              <dt className="text-slate-500">Registration ID</dt>
              <dd className="col-span-2 font-mono">{selected.code}</dd>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <dt className="text-slate-500">Ticket</dt>
              <dd className="col-span-2">{selected.ticketCategory.name}</dd>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <dt className="text-slate-500">Registered</dt>
              <dd className="col-span-2">{formatDateTime(selected.createdAt)}</dd>
            </div>
            <hr className="border-slate-100" />
            {selected.answers.map((a) => (
              <div key={a.fieldId} className="grid grid-cols-3 gap-2">
                <dt className="text-slate-500">{a.label}</dt>
                <dd className="col-span-2 break-words text-slate-900">
                  <AnswerValue answer={a} />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>
    </div>
  );
}
