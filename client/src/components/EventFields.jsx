import { Globe, MapPin } from 'lucide-react';
import { EMAIL_RE, PHONE_RE } from '@shared/formRules.js';
import { EVENT_CATEGORIES } from '@shared/page.js';
import { toDateInput, toTimeInput } from '../lib/format.js';
import { Field, Input, Select, Textarea, cn } from './ui.jsx';
import ImageInput, { ImageListInput } from './ImageInput.jsx';

// Event detail inputs, split into steps. The create wizard shows one step at
// a time; the "Details" tab of an existing event shows all of them at once.

export const EMPTY_EVENT = {
  name: '',
  category: '',
  description: '',
  date: '',
  startTime: '10:00',
  endTime: '17:00',
  mode: 'OFFLINE',
  venue: '',
  onlineUrl: '',
  organizerName: '',
  contactEmail: '',
  contactPhone: '',
  bannerUrl: null,
  logoUrl: null,
  gallery: [],
  videoUrl: '',
};

export function eventToForm(event) {
  return {
    ...EMPTY_EVENT,
    ...Object.fromEntries(Object.keys(EMPTY_EVENT).map((k) => [k, event[k] ?? EMPTY_EVENT[k]])),
    date: toDateInput(event.startsAt),
    startTime: toTimeInput(event.startsAt),
    endTime: toTimeInput(event.endsAt),
  };
}

export function formToPayload(form) {
  const { date, startTime, endTime, ...rest } = form;
  const trimmed = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
  return {
    ...trimmed,
    startsAt: new Date(`${date}T${startTime}`).toISOString(),
    endsAt: new Date(`${date}T${endTime}`).toISOString(),
  };
}

const isUrl = (v) => /^https?:\/\/\S+$/.test(v);

const CHECKS = {
  basics: (f, e) => {
    if (f.name.trim().length < 3) e.name = 'Event name must be at least 3 characters';
    if (!f.category) e.category = 'Choose a category';
    if (f.description.length > 5000) e.description = 'Keep it under 5000 characters';
  },
  schedule: (f, e) => {
    if (!f.date) e.date = 'Choose a date';
    if (!f.startTime) e.startTime = 'Choose a start time';
    if (!f.endTime) e.endTime = 'Choose an end time';
    else if (f.startTime && f.endTime <= f.startTime) e.endTime = 'End time must be after the start time';
    if (f.mode === 'OFFLINE' && !f.venue.trim()) e.venue = 'Venue is required for an offline event';
    if (f.mode === 'ONLINE' && f.onlineUrl && !isUrl(f.onlineUrl)) e.onlineUrl = 'Enter a link starting with https://';
  },
  organizer: (f, e) => {
    if (f.organizerName.trim().length < 2) e.organizerName = 'Organizer name is required';
    if (!EMAIL_RE.test(f.contactEmail.trim())) e.contactEmail = 'Enter a valid email address';
    if (f.contactPhone.trim() && !PHONE_RE.test(f.contactPhone.trim())) e.contactPhone = 'Enter a valid phone number';
  },
  media: (f, e) => {
    if (f.videoUrl && !isUrl(f.videoUrl)) e.videoUrl = 'Enter a link starting with https://';
  },
};

export function validateEvent(form, steps = Object.keys(CHECKS)) {
  const errors = {};
  for (const step of steps) CHECKS[step](form, errors);
  return errors;
}

// The server reports startsAt/endsAt; map them onto the inputs the user sees
export function mapServerErrors(fields = {}) {
  const { startsAt, endsAt, ...rest } = fields;
  return { ...rest, ...(startsAt && { date: startsAt }), ...(endsAt && { endTime: endsAt }) };
}

export function BasicsStep({ form, set, errors }) {
  return (
    <div className="space-y-4">
      <Field label="Event name" htmlFor="name" required error={errors.name}>
        <Input id="name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} placeholder="TechFest 2027" />
      </Field>
      <Field label="Category" htmlFor="category" required error={errors.category}>
        <Select id="category" value={form.category} onChange={(e) => set('category', e.target.value)} error={errors.category}>
          <option value="">Choose a category</option>
          {EVENT_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
      </Field>
      <Field label="Description" htmlFor="description" error={errors.description} hint="Shown in the About section of your page. You can change it later.">
        <Textarea id="description" rows={5} value={form.description} onChange={(e) => set('description', e.target.value)} error={errors.description} />
      </Field>
    </div>
  );
}

export function ScheduleStep({ form, set, errors }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Date" htmlFor="date" required error={errors.date}>
          <Input id="date" type="date" value={form.date} onChange={(e) => set('date', e.target.value)} error={errors.date} />
        </Field>
        <Field label="Start time" htmlFor="startTime" required error={errors.startTime}>
          <Input id="startTime" type="time" value={form.startTime} onChange={(e) => set('startTime', e.target.value)} error={errors.startTime} />
        </Field>
        <Field label="End time" htmlFor="endTime" required error={errors.endTime}>
          <Input id="endTime" type="time" value={form.endTime} onChange={(e) => set('endTime', e.target.value)} error={errors.endTime} />
        </Field>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-slate-700">Where is it happening?</p>
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'OFFLINE', label: 'In person', icon: MapPin },
            { value: 'ONLINE', label: 'Online', icon: Globe },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => set('mode', opt.value)}
              className={cn(
                'flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium',
                form.mode === opt.value ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500' : 'border-slate-300 text-slate-600 hover:bg-slate-50',
              )}
            >
              <opt.icon className="h-4 w-4" /> {opt.label}
            </button>
          ))}
        </div>
      </div>

      {form.mode === 'OFFLINE' ? (
        <Field label="Venue / location" htmlFor="venue" required error={errors.venue}>
          <Textarea id="venue" rows={2} value={form.venue} onChange={(e) => set('venue', e.target.value)} error={errors.venue} placeholder="Hall name, address, city" />
        </Field>
      ) : (
        <Field label="Joining link" htmlFor="onlineUrl" error={errors.onlineUrl} hint="Only shown to registered attendees on their ticket.">
          <Input id="onlineUrl" value={form.onlineUrl} onChange={(e) => set('onlineUrl', e.target.value)} error={errors.onlineUrl} placeholder="https://meet.google.com/…" />
        </Field>
      )}
    </div>
  );
}

export function OrganizerStep({ form, set, errors }) {
  return (
    <div className="space-y-4">
      <Field label="Organizer name" htmlFor="organizerName" required error={errors.organizerName}>
        <Input id="organizerName" value={form.organizerName} onChange={(e) => set('organizerName', e.target.value)} error={errors.organizerName} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contact email" htmlFor="contactEmail" required error={errors.contactEmail}>
          <Input id="contactEmail" type="email" value={form.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} error={errors.contactEmail} />
        </Field>
        <Field label="Contact phone" htmlFor="contactPhone" error={errors.contactPhone}>
          <Input id="contactPhone" type="tel" value={form.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} error={errors.contactPhone} />
        </Field>
      </div>
    </div>
  );
}

export function MediaStep({ form, set, errors }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
        <Field label="Event banner" hint="Wide image, about 1600 × 600 px">
          <ImageInput value={form.bannerUrl} onChange={(url) => set('bannerUrl', url)} label="Upload banner" />
        </Field>
        <Field label="Event logo">
          <ImageInput value={form.logoUrl} onChange={(url) => set('logoUrl', url)} label="Logo" aspect="aspect-square w-32" />
        </Field>
      </div>
      <Field label="More images" hint="Shown in the Gallery section, up to 12">
        <ImageListInput value={form.gallery} onChange={(list) => set('gallery', list)} />
      </Field>
      <Field label="Promo video link" htmlFor="videoUrl" error={errors.videoUrl} hint="YouTube or Vimeo">
        <Input id="videoUrl" value={form.videoUrl} onChange={(e) => set('videoUrl', e.target.value)} error={errors.videoUrl} placeholder="https://youtube.com/watch?v=…" />
      </Field>
    </div>
  );
}

export const STEPS = [
  { key: 'basics', title: 'Basics', description: 'What is the event?', Component: BasicsStep },
  { key: 'schedule', title: 'Date & place', description: 'When and where', Component: ScheduleStep },
  { key: 'organizer', title: 'Organizer', description: 'Who to contact', Component: OrganizerStep },
  { key: 'media', title: 'Media', description: 'Banner, logo and images', Component: MediaStep },
];

export function stepOfField(field) {
  const byStep = {
    basics: ['name', 'category', 'description'],
    schedule: ['date', 'startTime', 'endTime', 'mode', 'venue', 'onlineUrl'],
    organizer: ['organizerName', 'contactEmail', 'contactPhone'],
  };
  const index = STEPS.findIndex((s) => byStep[s.key]?.includes(field));
  return index === -1 ? STEPS.length - 1 : index;
}
