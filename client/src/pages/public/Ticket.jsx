import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { CheckCircle2, CalendarDays, Clock, MapPin, Globe, Printer, Download, ArrowLeft } from 'lucide-react';
import { useFetch } from '../../lib/useFetch.js';
import { formatLongDate, formatTimeRange, formatDateTime } from '../../lib/format.js';
import { readableText, safeUrl } from '../../lib/safe.js';
import { Button, ErrorState, PageLoader } from '../../components/ui.jsx';
import NotFound from '../NotFound.jsx';

export default function Ticket() {
  const { code } = useParams();
  const location = useLocation();
  const { data, error, loading, reload } = useFetch(`/public/registrations/${code}`);
  const [qr, setQr] = useState(null);
  const justRegistered = location.state?.justRegistered;

  useEffect(() => {
    QRCode.toDataURL(`${window.location.origin}/ticket/${code}`, { width: 320, margin: 1 }).then(setQr);
  }, [code]);

  if (loading && !data) return <PageLoader />;
  if (error?.status === 404) return <NotFound title="Ticket not found" message="Check the registration ID in your confirmation email." />;
  if (error) return <ErrorState error={error} onRetry={reload} />;

  const { ticket } = data;
  const { event } = ticket;
  const joinUrl = event.mode === 'ONLINE' ? safeUrl(event.onlineUrl) : null;

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-lg">
        {justRegistered && (
          <div className="no-print mb-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h1 className="mt-3 text-2xl font-bold text-slate-900">You're registered!</h1>
            <p className="mt-1 text-slate-600">We've emailed a confirmation to {ticket.email}. Save this ticket, you'll need it at entry.</p>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl bg-white shadow-xl">
          <div className="px-6 py-5" style={{ background: event.primary, color: readableText(event.primary) }}>
            <p className="text-xs font-semibold tracking-wider uppercase opacity-80">{event.org.name}</p>
            <h2 className="mt-1 text-xl font-bold">{event.name}</h2>
          </div>

          <div className="space-y-2 px-6 py-5 text-sm text-slate-700">
            <p className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-slate-400" /> {formatLongDate(event.startsAt)}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-400" /> {formatTimeRange(event.startsAt, event.endsAt)}
            </p>
            <p className="flex items-start gap-2">
              {event.mode === 'ONLINE' ? <Globe className="mt-0.5 h-4 w-4 text-slate-400" /> : <MapPin className="mt-0.5 h-4 w-4 text-slate-400" />}
              {event.mode === 'ONLINE' ? (
                joinUrl ? (
                  <a href={joinUrl} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
                    Join online
                  </a>
                ) : (
                  'Online event'
                )
              ) : (
                event.venue
              )}
            </p>
            {event.status === 'CANCELLED' && <p className="rounded-md bg-red-50 px-3 py-2 font-medium text-red-700">This event has been cancelled.</p>}
          </div>

          <div className="relative border-t-2 border-dashed border-slate-200">
            <span className="absolute -top-3 -left-3 h-6 w-6 rounded-full bg-slate-100" />
            <span className="absolute -top-3 -right-3 h-6 w-6 rounded-full bg-slate-100" />
          </div>

          <div className="grid gap-6 px-6 py-6 sm:grid-cols-[1fr_auto] sm:items-center">
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Attendee</dt>
                <dd className="font-semibold text-slate-900">{ticket.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Ticket</dt>
                <dd className="font-semibold text-slate-900">{ticket.ticketName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Registration ID</dt>
                <dd className="font-mono font-semibold tracking-wider text-slate-900">{ticket.code}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Registered on</dt>
                <dd className="text-slate-700">{formatDateTime(ticket.createdAt)}</dd>
              </div>
            </dl>
            {qr && <img src={qr} alt={`QR code for ${ticket.code}`} className="mx-auto h-40 w-40" />}
          </div>
        </div>

        <div className="no-print mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print / save as PDF
          </Button>
          {qr && (
            <Button as="a" href={qr} download={`${ticket.code}.png`} variant="secondary">
              <Download className="h-4 w-4" /> Download QR
            </Button>
          )}
          <Button as={Link} to={`/event/${event.slug}`} variant="ghost">
            <ArrowLeft className="h-4 w-4" /> Back to event
          </Button>
        </div>
      </div>
    </div>
  );
}
