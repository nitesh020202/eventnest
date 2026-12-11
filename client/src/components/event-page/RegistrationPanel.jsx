import { useState } from 'react';
import { Ticket, Lock } from 'lucide-react';
import DynamicForm from '../DynamicForm.jsx';
import { readableText } from '../../lib/safe.js';
import { formatDateTime } from '../../lib/format.js';

// The registration card on the event page: pick a ticket, fill the form.
// In the builder preview it renders the same way but never submits.
export default function RegistrationPanel({ event, fields, tickets, state, theme, onSubmit, submitting, serverErrors, preview, uploadUrl }) {
  const available = tickets.filter((t) => t.remaining > 0);
  const [ticketId, setTicketId] = useState(available.length === 1 ? available[0].id : '');
  const [ticketError, setTicketError] = useState('');
  const totalLeft = tickets.reduce((sum, t) => sum + t.remaining, 0);
  const open = preview || state?.open;
  const onBrand = readableText(theme.primary);

  const submit = (answers) => {
    if (preview) return;
    if (!ticketId) {
      setTicketError('Choose a ticket');
      return;
    }
    onSubmit({ ticketCategoryId: ticketId, answers });
  };

  return (
    <div className="overflow-hidden bg-white text-slate-900 shadow-xl ring-1 ring-black/5" style={{ borderRadius: 'var(--radius)', '--on-brand': onBrand }}>
      <div className="px-5 py-4" style={{ background: theme.primary, color: onBrand }}>
        <p className="text-lg font-semibold">Register</p>
        <p className="text-sm opacity-90">
          Free entry
          {open && totalLeft > 0 && ` · ${totalLeft} seat${totalLeft === 1 ? '' : 's'} left`}
        </p>
      </div>

      <div className="space-y-5 p-5">
        {!open ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <Lock className="h-6 w-6 text-slate-400" />
            <p className="font-medium">{state?.message}</p>
            {state?.reason === 'NOT_STARTED' && state.opensAt && <p className="text-sm text-slate-500">Opens {formatDateTime(state.opensAt)}</p>}
          </div>
        ) : (
          <>
            {state?.closesAt && !preview && <p className="text-xs text-slate-500">Registrations close {formatDateTime(state.closesAt)}</p>}
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-slate-700">
                Ticket <span className="text-red-500">*</span>
              </legend>
              <div className="space-y-2">
                {tickets.map((t) => {
                  const soldOut = t.remaining <= 0;
                  const selected = ticketId === t.id;
                  return (
                    <label
                      key={t.id}
                      className={`flex cursor-pointer items-start gap-3 border p-3 transition-colors ${soldOut ? 'cursor-not-allowed opacity-50' : ''}`}
                      style={{
                        borderRadius: 'calc(var(--radius) / 2)',
                        borderColor: selected ? theme.primary : '#e2e8f0',
                        background: selected ? `${theme.primary}0d` : undefined,
                      }}
                    >
                      <input
                        type="radio"
                        name="ticket"
                        className="mt-1"
                        style={{ accentColor: theme.primary }}
                        checked={selected}
                        disabled={soldOut}
                        onChange={() => {
                          setTicketId(t.id);
                          setTicketError('');
                        }}
                      />
                      <span className="flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-sm font-medium">
                            <Ticket className="h-4 w-4 text-slate-400" /> {t.name}
                          </span>
                          <span className={`text-xs font-medium ${soldOut ? 'text-red-600' : t.remaining <= 10 ? 'text-amber-600' : 'text-slate-500'}`}>
                            {soldOut ? 'Sold out' : `${t.remaining} left`}
                          </span>
                        </span>
                        {t.description && <span className="mt-0.5 block text-xs text-slate-500">{t.description}</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
              {ticketError && <p className="mt-1 text-xs text-red-600">{ticketError}</p>}
              {serverErrors?.ticketCategoryId && <p className="mt-1 text-xs text-red-600">{serverErrors.ticketCategoryId}</p>}
            </fieldset>

            <DynamicForm
              key={fields.map((f) => f.id).join()}
              fields={fields}
              onSubmit={submit}
              submitting={submitting}
              disabled={preview}
              submitLabel={preview ? 'Submit (disabled in preview)' : 'Complete registration'}
              serverErrors={serverErrors}
              brand={theme.primary}
              uploadUrl={uploadUrl}
            />
          </>
        )}
        <p className="text-center text-xs text-slate-400">Hosted by {event.org?.name || event.organizerName}</p>
      </div>
    </div>
  );
}
