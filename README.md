# EventNest: Event Management & Registration Platform

Organizations sign up, create events, design a public landing page for each event without code, build a custom registration form, set ticket categories with seat limits, publish a shareable link and manage participants from a dashboard. All registrations are free.

**Demo flow:** org sign-up → create event → build landing page → build form → set ticket categories → publish → register as a visitor → view participants → export CSV.

---

## Tech stack and why

| Layer | Choice | Why |
|---|---|---|
| Frontend | **React 19 + Vite + React Router** | Component-based UI fits the builder well (same `EventPage` component renders the live preview and the public page). Vite gives a fast dev server. |
| Styling | **Tailwind CSS v4** | Quick to build a consistent, responsive UI. Container queries (`@3xl:`) let the builder preview show the mobile layout inside a narrow pane. |
| Backend | **Node.js + Express 5** | Small, well-known, and Express 5 forwards errors from async handlers to the error middleware without try/catch everywhere. |
| ORM | **Prisma** | Schema lives in one readable file, migrations are generated, and queries are type-safe. |
| Database | **SQLite** (locally) | Relational data (orgs → events → tickets → registrations) with foreign keys, unique constraints and transactions, and zero setup for a reviewer: no DB server to install. Switching to PostgreSQL for production only needs `provider = "postgresql"` and a new `DATABASE_URL`. |
| Validation | **zod** on the server, plus a **shared rules file** | `shared/formRules.js` is imported by both the API and the React app, so the dynamic form is validated by identical rules in the browser and on the server. |
| Auth | **bcrypt + JWT in an httpOnly cookie** | Passwords are hashed; the token can't be read by JavaScript (protects against XSS token theft) and `SameSite=Lax` blocks cross-site form posts (CSRF). |
| Email | **Nodemailer** (any SMTP: Mailtrap, Gmail, etc.) | Works with any provider. If SMTP isn't configured, the email is logged to the console so the app still works locally. |
| Files | **Local disk via Multer** | Simple for an assignment. Files are renamed and only whitelisted image/PDF types are accepted. |
| QR codes | **qrcode** | Ticket page and confirmation email include a QR code. |

---

## Running locally

### Prerequisites

- **Node.js 20.11 or newer** (tested on 22). Check with `node -v`.
- **npm** (comes with Node.js) and **Git**.
- No database server is needed: SQLite is a file created by the setup script.

### Step-by-step setup

**1. Clone the repository**

```bash
git clone https://github.com/nitesh020202/eventnest.git
cd eventnest
```

**2. Create the environment file**

```bash
# macOS / Linux / Git Bash
cp server/.env.example server/.env

# Windows PowerShell
Copy-Item server\.env.example server\.env
```

Open `server/.env` and replace `JWT_SECRET=change-me` with a long random string. Generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The other values work as they are for local development. SMTP is optional (see [Email](#email)).

**3. Install dependencies, create the database and load demo data**

```bash
npm install
npm run setup
```

`npm run setup` installs the `server` and `client` packages, applies the Prisma migrations (creating `server/prisma/dev.db`) and runs the seed script, which creates the demo organization, the admin account and a sample event.

**4. Start the app**

```bash
npm run dev
```

This starts the API on **http://localhost:4000** and the React app on **http://localhost:5173** together. Open **http://localhost:5173** and log in with the [test credentials](#test-credentials-created-by-the-seed-script) below.

### Troubleshooting

| Problem | Fix |
|---|---|
| `Missing environment variable JWT_SECRET` | `server/.env` doesn't exist or is empty. Repeat step 2. |
| Port `4000` or `5173` already in use | Stop the other process using that port. (The React dev server proxies `/api` to port 4000, so if you change `PORT` in `server/.env`, update the proxy in `client/vite.config.js` too.) |
| Login fails with the demo accounts | The seed didn't run. Run `cd server && npm run db:reset`. |
| Prisma errors after pulling new changes | Run `npm run db:setup` from the project root to apply new migrations. |

Other commands:

| Command | What it does |
|---|---|
| `npm test` | Runs the server unit tests (form validation, registration rules, CSV escaping) |
| `npm run build` then `npm start` | Production build: the API serves the built React app on port 4000 |
| `cd server && npm run db:reset` | Wipes the database and reseeds it |

### Test credentials (created by the seed script)

| Role | Email | Password | URL |
|---|---|---|---|
| Organization | `demo@eventnest.dev` | `Demo@1234` | `/login` |
| Platform admin | `admin@eventnest.dev` | `Admin@1234` | `/admin/login` |

Sample public page: **http://localhost:5173/event/techfest-2027**

### Email

Leave `SMTP_HOST` empty and confirmation emails are printed in the server console. To see real emails, create a free [Mailtrap](https://mailtrap.io) sandbox and fill in `SMTP_HOST=sandbox.smtp.mailtrap.io`, `SMTP_PORT=2525`, `SMTP_USER`, `SMTP_PASS`.

---

## Project structure

```
eventnest/
├── shared/                 code used by both client and server
│   ├── formRules.js        dynamic form validation (one source of truth)
│   └── page.js             templates, fonts, section types, categories
├── server/
│   ├── prisma/             schema.prisma, migrations, seed.js
│   ├── src/
│   │   ├── app.js          express setup, routes, static files
│   │   ├── routes/         auth, events, dashboard, uploads, public, admin
│   │   ├── middleware/     auth (requireOrg/requireAdmin), validation, rate limits, errors
│   │   └── lib/            schemas (zod), eventState, mailer, csv, upload, slug, serialize
│   └── test/               node:test unit tests
└── client/src/
    ├── pages/              Home, Login, Signup, Dashboard, Events, CreateEvent
    │   ├── manage/         Overview, Details, PageBuilder, FormBuilder, Tickets, Participants, Settings
    │   ├── public/         PublicEvent, Ticket
    │   └── admin/          AdminLogin, AdminPanel
    ├── components/
    │   ├── event-page/     EventPage (3 templates), Sections, RegistrationPanel
    │   ├── builder/        SectionEditor, PreviewModal
    │   └── ...             ui kit, DynamicForm, ImageInput, EventFields, BarChart
    └── lib/                api client, useFetch, useDragSort, formatting, url safety
```

---

## Database schema

```mermaid
erDiagram
    Organization ||--o{ Event : creates
    Event ||--o{ FormField : "has form"
    Event ||--o{ TicketCategory : "has tickets"
    Event ||--o{ Registration : receives
    Event ||--o{ EventReport : "reported by visitors"
    TicketCategory ||--o{ Registration : "chosen in"

    Organization {
        string id PK
        string email UK
        string passwordHash
        string name
        string phone
        string logoUrl
        bool isActive
    }
    Admin {
        string id PK
        string email UK
        string passwordHash
    }
    Event {
        string id PK
        string orgId FK
        string slug UK
        string name
        string category
        datetime startsAt
        datetime endsAt
        string mode "ONLINE | OFFLINE"
        string status "DRAFT | PUBLISHED | CANCELLED"
        bool registrationsClosed
        datetime regStartsAt
        datetime regEndsAt
        int maxCapacity "null = no event-wide cap"
        int registeredCount
        json page "landing page config"
        bool takenDown
    }
    FormField {
        string id PK
        string eventId FK
        string label
        string type
        bool required
        json options
        json rules "minLength, maxLength, min, max"
        string role "name | email | phone"
        int position
    }
    TicketCategory {
        string id PK
        string eventId FK
        string name
        int quantity
        int sold
        int position
    }
    Registration {
        string id PK
        string code UK "EVN-XXXXXXXX"
        string eventId FK
        string ticketCategoryId FK
        string name
        string email "unique per event"
        string phone
        json answers "snapshot of the form"
        datetime createdAt
    }
    EventReport {
        string id PK
        string eventId FK
        string reason
        bool resolved
    }
```

### Design decisions

- **Form fields are rows, answers are a snapshot.** Each event has its own `FormField` rows (ordered by `position`). A registration stores its answers as `[{ fieldId, label, type, value }]`, so if the organizer later renames or deletes a field, old registrations still make sense and still export correctly.
- **Name, email and phone are also real columns** on `Registration` (filled from the fields with `role` = name/email/phone). That makes search, the per-event unique email constraint and confirmation emails simple and indexed, instead of digging through JSON.
- **The landing page is one JSON document** (`Event.page`): template, theme, header and an ordered array of sections. Sections differ a lot in shape (schedule items vs. FAQ pairs vs. sponsors) and are always loaded together, so one document is simpler than a table per section type. It is validated with zod on save.
- **Seat counters (`TicketCategory.sold`, `Event.registeredCount`)** are stored instead of counted each time. They are updated with conditional SQL (`SET sold = sold + 1 WHERE sold < quantity`) inside the registration transaction, so two people can't take the last seat at the same moment; if any check fails the whole transaction rolls back.
- **Indexes** on `Event.orgId`, `FormField.eventId`, `TicketCategory.eventId` and `Registration(eventId, createdAt)` match the queries the dashboards run.
- SQLite has no enum/JSON column types in Prisma, so those columns are strings, checked by zod in the API and parsed in `server/src/lib/serialize.js`. On PostgreSQL these could become real enums and `jsonb`.

---

## Security

- Passwords hashed with bcrypt (cost 10); login gives the same error for unknown email and wrong password.
- **Server-side access control between organizations:** every event route loads the event with `findFirst({ where: { id, orgId: req.org.id } })` (`findOwnedEvent` in `routes/events.js`). Another org's event id returns 404, so even its existence isn't revealed. The org is reloaded from the DB on each request, so deactivating an org cuts access immediately.
- Session JWT in an **httpOnly, SameSite=Lax** cookie (`secure` in production). Separate cookies for org and admin sessions.
- Every request body is validated with **zod**; the dynamic registration form is validated server-side with the same shared rules the browser uses.
- Uploads: 5 MB limit, MIME whitelist, random file names with extensions from the whitelist (never the user's), `nosniff` header via Helmet.
- Organizer-entered links are passed through `safeUrl()` (only `http(s)` and `/uploads/`), so `javascript:` links can't be injected into public pages. React escapes all text.
- **CSV injection** is prevented: cells starting with `= + - @` are prefixed with `'`.
- **Rate limiting** on login/signup, public registration, public uploads and reports.
- The online joining link is not included in the public event API; it is only shown on the attendee's ticket. Ticket pages mask the attendee's email.
- No secrets in the repo: `.env` is gitignored, `server/.env.example` documents every variable.

---

## Features

### Completed (core)
1. **Org registration & auth:** sign-up with name, email, phone, password, logo, description; login/logout; server-enforced isolation between orgs.
2. **Org dashboard:** total / active events, total registrations, upcoming and past events, recent registrations, quick "Create event".
3. **Event creation:** 4-step wizard (basics → date & place → organizer → media) with per-step validation; banner and logo upload.
4. **Landing page builder:** 3 templates (Classic, Split, Minimal); edit heading, subheading, button text, banner and highlights; sections About, Schedule, Speakers, Sponsors, Venue (with map), FAQs, Contact, plus Gallery & video and a Custom text block; add / remove / hide / reorder sections (drag-and-drop **and** up/down buttons); colours with presets, 6 fonts, corner style; live preview with desktop/tablet/mobile sizes and a full-screen preview before publishing.
5. **Dynamic form builder:** 10 field types (short text, long text, email, phone, number, dropdown, radio, checkbox, date, file upload); add, remove, reorder (drag-and-drop), required/optional, custom options, min/max length and number range rules, one-click presets (college, course, year, company, gender…); live preview that validates exactly like the public form.
6. **Tickets & capacity:** multiple categories with seat limits, optional event-wide cap, registration open/close dates, remaining seats on the public page, automatic stop when sold out or after the end date.
7. **Publishing:** readable unique URL (`/event/techfest-2027`, editable); publish, unpublish, close/reopen registrations, cancel.
8. **Participant registration:** all fields saved, unique registration ID, ticket category stored, confirmation page, confirmation email with QR code, duplicate email check per event.
9. **Event management:** stats (total, per category, seats remaining), participant list with search (name / email / phone / ID), filter by ticket and date range, pagination, full detail view, CSV export (respects filters), edit details / page / form / tickets, close registrations, publish/unpublish, cancel, delete (type name to confirm).
11. **UI/UX:** responsive on mobile/tablet/desktop, client + server validation, loading/empty/error states, toasts, unsaved-change indicators.

### Bonus
- **Admin panel** (`/admin`): platform stats, all organizations (activate/deactivate), all events (take down / restore with a reason), visitor reports queue ("Report this event" link on public pages).
- **QR tickets:** ticket page with QR code, print / save as PDF, download QR.
- **Drag-and-drop** for sections, list items and form fields.
- **3 templates**, **registrations-over-time chart**, **file upload fields**, **multiple event images + promo video**, **custom validation rules**.
- **Unit tests** (`npm test`): shared form validation, registration open/closed rules, CSV escaping.

### Skipped / known issues
- Uploaded files are stored on local disk. On free hosts with an ephemeral filesystem (Render free tier) uploads and the SQLite file are lost on redeploy; for production I'd use Cloudinary/S3 and PostgreSQL.
- No email verification or password reset for organizations.
- Attendees can't cancel their own registration; organizers can't edit or remove individual registrations yet.
- QR codes link to the ticket page but there is no check-in/scanner screen.
- Times are shown in the visitor's browser timezone; there is no per-event timezone setting.

---

## Assumptions

- An event happens on a single day (date + start time + end time).
- One email can register only once per event.
- If no registration end date is set, registrations close when the event ends. If no start date is set, they open as soon as the event is published.
- Seats are limited by each ticket category's quantity; the optional event-wide maximum applies on top of that.
- Every form keeps a required **Full name** and **Email** field (used for the confirmation email and search). Phone is included by default but can be removed.
- A cancelled event stays visible with a "cancelled" banner so people who registered can see it; a draft is visible only to its organization.
- When the admin takes an event down, the organizer can't republish it until the admin restores it.
- The online joining link is only shown on the attendee's ticket, not on the public page.

---

## Deployment (Render, single service)

1. Push this repo to GitHub and create a **Web Service** on Render from it.
2. Build command: `npm install && npm run build`. Start command: `npm start`.
3. Environment variables: `NODE_ENV=production`, `DATABASE_URL=file:./prod.db`, `JWT_SECRET` (32+ random chars), `APP_URL=https://<your-app>.onrender.com`, plus SMTP values.
4. Open the Render shell once and run `cd server && node prisma/seed.js` to create the admin and demo account.

The API serves the built React app, so there is only one URL and no CORS setup.
