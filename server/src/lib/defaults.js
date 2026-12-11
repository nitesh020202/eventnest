import crypto from 'node:crypto';

const sectionId = () => crypto.randomBytes(5).toString('hex');

// Form every new event starts with. Name and email are tied to the
// registration record (role), so the builder won't let them be removed.
export const DEFAULT_FIELDS = [
  { label: 'Full name', type: 'text', required: true, role: 'name', placeholder: 'Your full name' },
  { label: 'Email', type: 'email', required: true, role: 'email', placeholder: 'you@example.com' },
  { label: 'Phone', type: 'phone', required: true, role: 'phone', placeholder: '+91 98765 43210' },
];

// Starting landing page, filled from the event details so the organizer
// sees something sensible before customizing it.
export function defaultPage(event) {
  return {
    template: 'classic',
    theme: {
      primary: '#4f46e5',
      background: '#ffffff',
      text: '#0f172a',
      font: 'Inter',
      radius: 'md',
    },
    hero: {
      heading: event.name,
      subheading: event.description ? event.description.slice(0, 160) : '',
      bannerUrl: null,
      ctaText: 'Register now',
    },
    highlights: [],
    sections: [
      { id: sectionId(), type: 'about', title: 'About the event', visible: true, data: { text: event.description } },
      { id: sectionId(), type: 'schedule', title: 'Schedule', visible: true, data: { items: [] } },
      { id: sectionId(), type: 'speakers', title: 'Speakers', visible: true, data: { items: [] } },
      {
        id: sectionId(),
        type: 'venue',
        title: event.mode === 'ONLINE' ? 'Where to join' : 'Venue',
        visible: true,
        data: { address: event.venue, showMap: event.mode === 'OFFLINE' },
      },
      { id: sectionId(), type: 'faqs', title: 'FAQs', visible: true, data: { items: [] } },
      {
        id: sectionId(),
        type: 'contact',
        title: 'Contact us',
        visible: true,
        data: { email: event.contactEmail, phone: event.contactPhone },
      },
    ],
  };
}
