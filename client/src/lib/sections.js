import { Info, CalendarClock, Mic2, Handshake, MapPin, HelpCircle, Phone, Images, Type } from 'lucide-react';

// Describes every section type the page builder supports: its label, icon,
// default title and which inputs the editor shows. The editor UI is built from
// this config, so adding a new section type is mostly a matter of adding an
// entry here plus a renderer in components/event-page/Sections.jsx.
export const SECTION_META = {
  about: {
    label: 'About the event',
    icon: Info,
    title: 'About the event',
    fields: [
      { key: 'text', label: 'Description', type: 'textarea', rows: 6 },
      { key: 'imageUrl', label: 'Image (optional)', type: 'image' },
    ],
  },
  schedule: {
    label: 'Event schedule',
    icon: CalendarClock,
    title: 'Schedule',
    list: {
      key: 'items',
      itemLabel: 'Session',
      fields: [
        { key: 'time', label: 'Time', placeholder: '10:00 AM' },
        { key: 'title', label: 'Title', placeholder: 'Opening keynote' },
        { key: 'description', label: 'Details', type: 'textarea', rows: 2 },
      ],
    },
  },
  speakers: {
    label: 'Speakers / guests',
    icon: Mic2,
    title: 'Speakers',
    list: {
      key: 'items',
      itemLabel: 'Speaker',
      fields: [
        { key: 'name', label: 'Name' },
        { key: 'role', label: 'Role / company' },
        { key: 'bio', label: 'Short bio', type: 'textarea', rows: 2 },
        { key: 'photoUrl', label: 'Photo', type: 'image', aspect: 'aspect-square w-24' },
      ],
    },
  },
  sponsors: {
    label: 'Sponsors',
    icon: Handshake,
    title: 'Our sponsors',
    list: {
      key: 'items',
      itemLabel: 'Sponsor',
      fields: [
        { key: 'name', label: 'Name' },
        { key: 'url', label: 'Website', placeholder: 'https://' },
        { key: 'logoUrl', label: 'Logo', type: 'image', aspect: 'aspect-[2/1] w-32' },
      ],
    },
  },
  venue: {
    label: 'Venue details',
    icon: MapPin,
    title: 'Venue',
    fields: [
      { key: 'address', label: 'Address', type: 'textarea', rows: 2, hint: 'Leave empty to use the venue from event details' },
      { key: 'notes', label: 'Directions / notes', type: 'textarea', rows: 2 },
      { key: 'showMap', label: 'Show Google map', type: 'toggle' },
    ],
  },
  faqs: {
    label: 'FAQs',
    icon: HelpCircle,
    title: 'Frequently asked questions',
    list: {
      key: 'items',
      itemLabel: 'Question',
      fields: [
        { key: 'q', label: 'Question' },
        { key: 'a', label: 'Answer', type: 'textarea', rows: 2 },
      ],
    },
  },
  contact: {
    label: 'Contact information',
    icon: Phone,
    title: 'Contact us',
    fields: [
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'note', label: 'Note', type: 'textarea', rows: 2 },
    ],
  },
  gallery: {
    label: 'Gallery & video',
    icon: Images,
    title: 'Gallery',
    fields: [
      { key: 'images', label: 'Images', type: 'images', hint: 'Leave empty to use the images from event details' },
      { key: 'videoUrl', label: 'YouTube / Vimeo link', placeholder: 'https://youtube.com/watch?v=…' },
    ],
  },
  custom: {
    label: 'Custom text block',
    icon: Type,
    title: 'More information',
    fields: [{ key: 'text', label: 'Text', type: 'textarea', rows: 5 }],
  },
};

export function newSection(type) {
  const meta = SECTION_META[type];
  return {
    id: Math.random().toString(36).slice(2, 12),
    type,
    title: meta.title,
    visible: true,
    data: meta.list ? { [meta.list.key]: [] } : {},
  };
}

export const THEME_PRESETS = [
  { name: 'Indigo', primary: '#4f46e5', background: '#ffffff', text: '#0f172a' },
  { name: 'Violet', primary: '#7c3aed', background: '#ffffff', text: '#0f172a' },
  { name: 'Emerald', primary: '#059669', background: '#f8fafc', text: '#0f172a' },
  { name: 'Sunset', primary: '#ea580c', background: '#fffbf5', text: '#1c1917' },
  { name: 'Rose', primary: '#e11d48', background: '#fff7f8', text: '#1f2937' },
  { name: 'Midnight', primary: '#38bdf8', background: '#0f172a', text: '#e2e8f0' },
];
