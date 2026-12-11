import { Badge } from './ui.jsx';

export default function StatusBadge({ event }) {
  if (event.takenDown) return <Badge color="red">Taken down</Badge>;
  if (event.status === 'CANCELLED') return <Badge color="red">Cancelled</Badge>;
  if (event.status === 'DRAFT') return <Badge>Draft</Badge>;
  if (new Date(event.endsAt) < new Date()) return <Badge>Ended</Badge>;
  if (event.registrationsClosed) return <Badge color="yellow">Registrations closed</Badge>;
  return <Badge color="green">Live</Badge>;
}
