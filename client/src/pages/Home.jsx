import { Link } from 'react-router-dom';
import { LayoutTemplate, ListChecks, Ticket, Users, Link2, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Button } from '../components/ui.jsx';
import Logo from '../components/Logo.jsx';

const FEATURES = [
  { icon: LayoutTemplate, title: 'Landing page builder', text: 'Pick a template, add sections, set your colours and fonts. No code.' },
  { icon: ListChecks, title: 'Custom registration forms', text: 'Ask exactly what you need: dropdowns, checkboxes, file uploads and more.' },
  { icon: Ticket, title: 'Ticket categories', text: 'Student, General, VIP: each with its own seat limit and live availability.' },
  { icon: Link2, title: 'Shareable public link', text: 'Every event gets a clean URL like /event/techfest-2027.' },
  { icon: Mail, title: 'Instant confirmation', text: 'Attendees get an email and a QR ticket as soon as they register.' },
  { icon: Users, title: 'Participant management', text: 'Search, filter and export your attendee list to CSV in one click.' },
];

export default function Home() {
  const { org } = useAuth();

  return (
    <div className="min-h-screen bg-white">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          {org ? (
            <Button as={Link} to="/dashboard">
              Go to dashboard
            </Button>
          ) : (
            <>
              <Button as={Link} to="/login" variant="ghost">
                Log in
              </Button>
              <Button as={Link} to="/signup">
                Get started
              </Button>
            </>
          )}
        </nav>
      </header>

      <section className="mx-auto max-w-4xl px-4 pt-16 pb-20 text-center sm:pt-24">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">Free registrations, no payment setup</span>
        <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
          Launch your event page <span className="text-indigo-600">in minutes</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
          Create an event, design its landing page, build the registration form and start collecting sign-ups, all from one dashboard.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button as={Link} to={org ? '/events/new' : '/signup'} size="lg">
            Create your first event
          </Button>
          <Button as={Link} to="/event/techfest-2027" size="lg" variant="secondary">
            See a sample event
          </Button>
        </div>
      </section>

      <section className="border-t border-slate-100 bg-slate-50 py-20">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="mb-4 inline-flex rounded-lg bg-indigo-50 p-2.5">
                <f.icon className="h-5 w-5 text-indigo-600" />
              </div>
              <h3 className="font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} EventNest ·{' '}
        <Link to="/admin/login" className="hover:text-slate-700">
          Admin
        </Link>
      </footer>
    </div>
  );
}
