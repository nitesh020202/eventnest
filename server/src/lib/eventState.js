// Decides whether an event is accepting registrations right now.
// Used by the public page (to show the right message) and by the
// registration endpoint (to actually refuse the request).

const closed = (reason, message) => ({ open: false, reason, message });

export function registrationState(event, tickets, now = new Date()) {
  if (event.status === 'CANCELLED') return closed('CANCELLED', 'This event has been cancelled.');
  if (event.status !== 'PUBLISHED') return closed('DRAFT', 'Registrations are not open yet.');
  if (event.registrationsClosed) return closed('CLOSED', 'Registrations for this event are closed.');

  if (event.regStartsAt && now < event.regStartsAt) {
    return { ...closed('NOT_STARTED', 'Registrations have not opened yet.'), opensAt: event.regStartsAt };
  }

  // With no explicit end date, registrations close when the event ends
  const closesAt = event.regEndsAt ?? event.endsAt;
  if (now > closesAt) return closed('ENDED', 'The registration period has ended.');

  const eventFull = event.maxCapacity != null && event.registeredCount >= event.maxCapacity;
  const ticketsLeft = tickets.some((t) => t.sold < t.quantity);
  if (eventFull || !ticketsLeft) return closed('SOLD_OUT', 'All seats have been booked.');

  return { open: true, reason: 'OPEN', message: 'Registrations are open.', closesAt };
}
