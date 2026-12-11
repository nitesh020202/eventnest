import { useEffect } from 'react';
import { CalendarDays, Clock, MapPin, Globe, Check } from 'lucide-react';
import { formatLongDate, formatTimeRange } from '../../lib/format.js';
import { readableText } from '../../lib/safe.js';
import Section from './Sections.jsx';

const RADIUS = { none: '0px', md: '12px', lg: '24px' };

function useGoogleFont(font) {
  useEffect(() => {
    if (!font || font === 'Inter') return;
    const id = `font-${font.replace(/\s+/g, '-')}`;
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}:wght@400;500;600;700&display=swap`;
    document.head.appendChild(link);
  }, [font]);
}

function MetaList({ event, className = '' }) {
  return (
    <div className={`flex flex-wrap gap-x-5 gap-y-2 text-sm ${className}`}>
      <span className="flex items-center gap-1.5">
        <CalendarDays className="h-4 w-4" /> {formatLongDate(event.startsAt)}
      </span>
      <span className="flex items-center gap-1.5">
        <Clock className="h-4 w-4" /> {formatTimeRange(event.startsAt, event.endsAt)}
      </span>
      <span className="flex items-center gap-1.5">
        {event.mode === 'ONLINE' ? <Globe className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
        {event.mode === 'ONLINE' ? 'Online event' : event.venue}
      </span>
    </div>
  );
}

function CtaButton({ page, onText }) {
  return (
    <a
      href="#register"
      className="inline-flex items-center justify-center px-6 py-3 text-sm font-semibold shadow-lg transition-transform hover:-translate-y-0.5"
      style={{ background: page.theme.primary, color: onText, borderRadius: 'var(--radius)' }}
    >
      {page.hero.ctaText || 'Register now'}
    </a>
  );
}

function EventLogo({ event, className }) {
  if (!event.logoUrl) return null;
  return <img src={event.logoUrl} alt="" className={`h-16 w-16 object-cover shadow ${className}`} style={{ borderRadius: 'var(--radius)' }} />;
}

// ----- three hero layouts, one per template -----

function ClassicHero({ event, page, banner, onBrand }) {
  return (
    <header className="relative overflow-hidden">
      {banner ? (
        <img src={banner} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${page.theme.primary}, #0f172a)` }} />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-black/30" />
      <div className="relative mx-auto max-w-5xl px-5 py-20 text-center text-white @3xl:py-28">
        <EventLogo event={event} className="mx-auto mb-5" />
        <p className="mb-3 text-xs font-semibold tracking-widest uppercase opacity-80">{event.category}</p>
        <h1 className="text-4xl leading-tight font-bold @3xl:text-6xl">{page.hero.heading}</h1>
        {page.hero.subheading && <p className="mx-auto mt-4 max-w-2xl text-lg opacity-90">{page.hero.subheading}</p>}
        <MetaList event={event} className="mt-6 justify-center opacity-90" />
        <div className="mt-8">
          <CtaButton page={page} onText={onBrand} />
        </div>
      </div>
    </header>
  );
}

function SplitHero({ event, page, banner, onBrand }) {
  return (
    <header className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 @3xl:grid-cols-2 @3xl:py-20">
      <div>
        <EventLogo event={event} className="mb-5" />
        <span
          className="inline-block px-3 py-1 text-xs font-semibold"
          style={{ background: `${page.theme.primary}1f`, color: page.theme.primary, borderRadius: 'var(--radius)' }}
        >
          {event.category}
        </span>
        <h1 className="mt-4 text-4xl leading-tight font-bold @3xl:text-5xl">{page.hero.heading}</h1>
        {page.hero.subheading && <p className="mt-4 text-lg opacity-75">{page.hero.subheading}</p>}
        <MetaList event={event} className="mt-6 opacity-80" />
        <div className="mt-8">
          <CtaButton page={page} onText={onBrand} />
        </div>
      </div>
      <div className="aspect-[4/3] overflow-hidden shadow-2xl" style={{ borderRadius: 'var(--radius)' }}>
        {banner ? (
          <img src={banner} alt="" className="h-full w-full object-cover" />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center p-8 text-center text-3xl font-bold"
            style={{ background: `linear-gradient(135deg, ${page.theme.primary}, ${page.theme.primary}88)`, color: onBrand }}
          >
            {page.hero.heading}
          </div>
        )}
      </div>
    </header>
  );
}

function MinimalHero({ event, page, banner, onBrand }) {
  return (
    <header className="mx-auto max-w-3xl px-5 pt-16 pb-8 text-center">
      <EventLogo event={event} className="mx-auto mb-6" />
      <div className="mx-auto mb-6 h-1 w-12 rounded" style={{ background: page.theme.primary }} />
      <h1 className="text-4xl leading-tight font-bold @3xl:text-5xl">{page.hero.heading}</h1>
      {page.hero.subheading && <p className="mt-4 text-lg opacity-75">{page.hero.subheading}</p>}
      <MetaList event={event} className="mt-6 justify-center opacity-80" />
      <div className="mt-8">
        <CtaButton page={page} onText={onBrand} />
      </div>
      {banner && <img src={banner} alt="" className="mt-12 aspect-[2/1] w-full object-cover shadow-xl" style={{ borderRadius: 'var(--radius)' }} />}
    </header>
  );
}

const HEROES = { classic: ClassicHero, split: SplitHero, minimal: MinimalHero };

// Renders an event landing page from its page config. Used for the public
// page and for the live preview inside the builder, so what organizers see
// while editing is exactly what visitors get. Layout uses container queries
// (@3xl:) instead of screen breakpoints so the preview pane can show the
// mobile layout at any window size.
export default function EventPage({ event, page, registration, preview = false }) {
  const { theme, template } = page;
  useGoogleFont(theme.font);

  const Hero = HEROES[template] || ClassicHero;
  const banner = page.hero.bannerUrl || event.bannerUrl;
  const onBrand = readableText(theme.primary);
  const sections = page.sections.filter((s) => s.visible);
  const narrow = template === 'minimal';

  return (
    <div
      className="@container min-h-full"
      style={{
        '--radius': RADIUS[theme.radius] ?? RADIUS.md,
        background: theme.background,
        color: theme.text,
        fontFamily: `'${theme.font}', ui-sans-serif, system-ui, sans-serif`,
      }}
    >
      {event.status === 'CANCELLED' && (
        <div className="bg-red-600 px-4 py-2 text-center text-sm font-medium text-white">This event has been cancelled.</div>
      )}

      <Hero event={event} page={page} banner={banner} onBrand={onBrand} />

      {page.highlights?.length > 0 && (
        <div className={`mx-auto px-5 ${narrow ? 'max-w-3xl' : 'max-w-6xl'} ${template === 'classic' ? '-mt-8 relative' : ''}`}>
          <ul
            className="grid gap-3 p-4 shadow-sm @xl:grid-cols-2 @4xl:grid-cols-4"
            style={{ background: theme.background, borderRadius: 'var(--radius)', border: `1px solid ${theme.text}1a` }}
          >
            {page.highlights.map((h, i) => (
              <li key={i} className="flex items-center gap-2 text-sm font-medium">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full" style={{ background: theme.primary, color: onBrand }}>
                  <Check className="h-3.5 w-3.5" />
                </span>
                {h}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div
        className={`mx-auto grid gap-10 px-5 py-12 ${
          narrow ? 'max-w-3xl' : 'max-w-6xl @4xl:grid-cols-[minmax(0,1fr)_380px]'
        }`}
      >
        <main className="min-w-0 space-y-14">
          {sections.map((section) => (
            <Section key={section.id} section={section} event={event} theme={theme} preview={preview} centered={narrow} />
          ))}
          {sections.length === 0 && preview && (
            <p className="rounded-lg border border-dashed p-8 text-center text-sm opacity-60">Add sections from the editor to fill your page.</p>
          )}
        </main>
        <aside id="register" className={narrow ? '' : '@4xl:sticky @4xl:top-6 @4xl:self-start'}>
          {registration}
        </aside>
      </div>

      <footer className="border-t px-5 py-8 text-center text-xs opacity-60" style={{ borderColor: `${theme.text}1a` }}>
        Organised by {event.organizerName || event.org?.name} · Powered by EventNest
      </footer>
    </div>
  );
}
