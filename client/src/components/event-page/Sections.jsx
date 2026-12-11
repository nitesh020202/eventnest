import { Mail, Phone, MapPin, Globe, ChevronDown } from 'lucide-react';
import { safeUrl, videoEmbedUrl } from '../../lib/safe.js';
import { initials } from '../../lib/format.js';

const hasText = (v) => typeof v === 'string' && v.trim() !== '';
const filled = (items, key) => (Array.isArray(items) ? items.filter((it) => hasText(it?.[key])) : []);

function Heading({ children, theme, centered }) {
  return (
    <div className={centered ? 'text-center' : ''}>
      <h2 className="text-2xl font-bold @3xl:text-3xl">{children}</h2>
      <div className={`mt-3 mb-6 h-1 w-10 rounded ${centered ? 'mx-auto' : ''}`} style={{ background: theme.primary }} />
    </div>
  );
}

function Placeholder({ children }) {
  return <p className="rounded-lg border border-dashed border-current/20 p-6 text-center text-sm opacity-60">{children}</p>;
}

const cardStyle = (theme) => ({ borderRadius: 'var(--radius)', border: `1px solid ${theme.text}1a`, background: `${theme.text}05` });

function About({ data, event, preview }) {
  const text = hasText(data.text) ? data.text : event.description;
  if (!hasText(text) && !data.imageUrl) return preview ? <Placeholder>Describe your event in the editor.</Placeholder> : null;
  return (
    <div className="space-y-6">
      {hasText(text) && <p className="leading-relaxed whitespace-pre-line opacity-90">{text}</p>}
      {data.imageUrl && <img src={data.imageUrl} alt="" className="w-full object-cover" style={{ borderRadius: 'var(--radius)' }} />}
    </div>
  );
}

function Schedule({ data, theme, preview }) {
  const items = filled(data.items, 'title');
  if (!items.length) return preview ? <Placeholder>Add sessions to build your schedule.</Placeholder> : null;
  return (
    <ol className="relative space-y-6 border-l-2 pl-6" style={{ borderColor: `${theme.primary}55` }}>
      {items.map((item, i) => (
        <li key={i} className="relative">
          <span className="absolute top-1.5 -left-[31px] h-3 w-3 rounded-full ring-4" style={{ background: theme.primary, '--tw-ring-color': theme.background }} />
          {hasText(item.time) && (
            <p className="text-sm font-semibold" style={{ color: theme.primary }}>
              {item.time}
            </p>
          )}
          <p className="font-semibold">{item.title}</p>
          {hasText(item.description) && <p className="mt-1 text-sm opacity-75">{item.description}</p>}
        </li>
      ))}
    </ol>
  );
}

function Speakers({ data, theme, preview }) {
  const items = filled(data.items, 'name');
  if (!items.length) return preview ? <Placeholder>Add speakers or guests.</Placeholder> : null;
  return (
    <div className="grid gap-4 @xl:grid-cols-2 @5xl:grid-cols-3">
      {items.map((s, i) => (
        <div key={i} className="flex gap-4 p-4" style={cardStyle(theme)}>
          {s.photoUrl ? (
            <img src={s.photoUrl} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-lg font-semibold" style={{ background: `${theme.primary}22`, color: theme.primary }}>
              {initials(s.name)}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-semibold">{s.name}</p>
            {hasText(s.role) && <p className="text-sm opacity-70">{s.role}</p>}
            {hasText(s.bio) && <p className="mt-2 text-sm opacity-80">{s.bio}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Sponsors({ data, theme, preview }) {
  const items = (data.items || []).filter((s) => hasText(s.name) || s.logoUrl);
  if (!items.length) return preview ? <Placeholder>Add your sponsors.</Placeholder> : null;
  return (
    <div className="grid grid-cols-2 gap-4 @2xl:grid-cols-4">
      {items.map((s, i) => {
        const href = safeUrl(s.url);
        const content = s.logoUrl ? (
          <img src={s.logoUrl} alt={s.name || 'Sponsor'} className="max-h-12 max-w-full object-contain" />
        ) : (
          <span className="text-center font-semibold opacity-80">{s.name}</span>
        );
        const props = { className: 'flex h-24 items-center justify-center p-4 transition-opacity hover:opacity-80', style: cardStyle(theme) };
        return href ? (
          <a key={i} href={href} target="_blank" rel="noopener noreferrer" {...props}>
            {content}
          </a>
        ) : (
          <div key={i} {...props}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

function Venue({ data, event, theme }) {
  if (event.mode === 'ONLINE') {
    return (
      <div className="flex items-start gap-3 p-5" style={cardStyle(theme)}>
        <Globe className="mt-0.5 h-5 w-5 shrink-0" style={{ color: theme.primary }} />
        <div>
          <p className="font-semibold">This is an online event</p>
          <p className="mt-1 text-sm opacity-75">The joining link is shared on your ticket after you register.</p>
          {hasText(data.notes) && <p className="mt-2 text-sm whitespace-pre-line opacity-75">{data.notes}</p>}
        </div>
      </div>
    );
  }
  const address = hasText(data.address) ? data.address : event.venue;
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <MapPin className="mt-0.5 h-5 w-5 shrink-0" style={{ color: theme.primary }} />
        <div>
          <p className="font-medium whitespace-pre-line">{address}</p>
          {hasText(data.notes) && <p className="mt-1 text-sm whitespace-pre-line opacity-75">{data.notes}</p>}
        </div>
      </div>
      {data.showMap !== false && hasText(address) && (
        <iframe
          title="Venue map"
          src={`https://maps.google.com/maps?q=${encodeURIComponent(address)}&output=embed`}
          className="h-72 w-full border-0"
          style={{ borderRadius: 'var(--radius)' }}
          loading="lazy"
        />
      )}
    </div>
  );
}

function Faqs({ data, theme, preview }) {
  const items = filled(data.items, 'q');
  if (!items.length) return preview ? <Placeholder>Add common questions and answers.</Placeholder> : null;
  return (
    <div className="space-y-3">
      {items.map((f, i) => (
        <details key={i} className="group p-4" style={cardStyle(theme)}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
            {f.q}
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          {hasText(f.a) && <p className="mt-3 text-sm whitespace-pre-line opacity-80">{f.a}</p>}
        </details>
      ))}
    </div>
  );
}

function Contact({ data, event, theme }) {
  const email = hasText(data.email) ? data.email : event.contactEmail;
  const phone = hasText(data.phone) ? data.phone : event.contactPhone;
  return (
    <div className="space-y-3">
      {hasText(data.note) && <p className="opacity-80">{data.note}</p>}
      <div className="flex flex-wrap gap-3">
        {hasText(email) && (
          <a href={`mailto:${email}`} className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium" style={cardStyle(theme)}>
            <Mail className="h-4 w-4" style={{ color: theme.primary }} /> {email}
          </a>
        )}
        {hasText(phone) && (
          <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium" style={cardStyle(theme)}>
            <Phone className="h-4 w-4" style={{ color: theme.primary }} /> {phone}
          </a>
        )}
      </div>
    </div>
  );
}

function Gallery({ data, event, preview }) {
  const images = data.images?.length ? data.images : event.gallery || [];
  const video = videoEmbedUrl(data.videoUrl || event.videoUrl);
  if (!images.length && !video) return preview ? <Placeholder>Add images or a video link.</Placeholder> : null;
  return (
    <div className="space-y-4">
      {video && (
        <div className="aspect-video overflow-hidden" style={{ borderRadius: 'var(--radius)' }}>
          <iframe title="Event video" src={video} className="h-full w-full border-0" allowFullScreen loading="lazy" />
        </div>
      )}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3">
          {images.map((src, i) => (
            <img key={i} src={src} alt="" className="aspect-square w-full object-cover" style={{ borderRadius: 'var(--radius)' }} loading="lazy" />
          ))}
        </div>
      )}
    </div>
  );
}

function Custom({ data, preview }) {
  if (!hasText(data.text)) return preview ? <Placeholder>Write something in the editor.</Placeholder> : null;
  return <p className="leading-relaxed whitespace-pre-line opacity-90">{data.text}</p>;
}

const RENDERERS = {
  about: About,
  schedule: Schedule,
  speakers: Speakers,
  sponsors: Sponsors,
  venue: Venue,
  faqs: Faqs,
  contact: Contact,
  gallery: Gallery,
  custom: Custom,
};

export default function Section({ section, event, theme, preview, centered }) {
  const render = RENDERERS[section.type];
  if (!render) return null;
  // Renderers are plain functions without hooks, so we call them directly to
  // find out whether they have anything to show. Empty sections are left out
  // of the public page (the preview shows a placeholder instead).
  const content = render({ data: section.data || {}, event, theme, preview });
  if (content === null) return null;

  return (
    <section id={`section-${section.id}`} className="scroll-mt-6">
      {section.title && (
        <Heading theme={theme} centered={centered}>
          {section.title}
        </Heading>
      )}
      {content}
    </section>
  );
}
