const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const longDateFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });
const dateTimeFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const formatDate = (d) => (d ? dateFmt.format(new Date(d)) : '');
export const formatLongDate = (d) => (d ? longDateFmt.format(new Date(d)) : '');
export const formatTime = (d) => (d ? timeFmt.format(new Date(d)) : '');
export const formatDateTime = (d) => (d ? dateTimeFmt.format(new Date(d)) : '');
export const formatTimeRange = (start, end) => `${formatTime(start)} – ${formatTime(end)}`;

const pad = (n) => String(n).padStart(2, '0');

// <input type="date"> and type="time" work with local-time strings,
// the API works with ISO timestamps. These convert between the two.
export const toDateInput = (d) => {
  if (!d) return '';
  const date = new Date(d);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};
export const toTimeInput = (d) => {
  if (!d) return '';
  const date = new Date(d);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
export const toDateTimeInput = (d) => (d ? `${toDateInput(d)}T${toTimeInput(d)}` : '');
export const fromLocalInput = (value) => (value ? new Date(value).toISOString() : null);

export function timeAgo(d) {
  const seconds = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return formatDate(d);
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
