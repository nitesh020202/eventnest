import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { validateAnswers, EMAIL_RE } from '../../../shared/formRules.js';
import { prisma } from '../lib/prisma.js';
import { HttpError, notFound } from '../lib/httpError.js';
import { serializeEvent, serializeField } from '../lib/serialize.js';
import { registrationState } from '../lib/eventState.js';
import { attachmentUpload, fileUrl } from '../lib/upload.js';
import { sendRegistrationEmail } from '../lib/mailer.js';
import { validateBody } from '../middleware/validate.js';
import { registerLimiter, publicUploadLimiter, reportLimiter } from '../middleware/rateLimit.js';

const router = Router();

// Only published (or cancelled) events of active orgs that weren't taken down
async function findPublicEvent(slug) {
  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      org: { select: { name: true, logoUrl: true, isActive: true } },
      formFields: { orderBy: { position: 'asc' } },
      ticketCategories: { orderBy: { position: 'asc' } },
    },
  });
  if (!event || event.status === 'DRAFT' || event.takenDown || !event.org.isActive) {
    throw notFound('Event');
  }
  return event;
}

function publicView(event) {
  const { orgId, takenDown, takedownReason, registeredCount, onlineUrl, ...data } = serializeEvent(event);
  return {
    ...data,
    org: { name: event.org.name, logoUrl: event.org.logoUrl },
    state: registrationState(event, event.ticketCategories),
  };
}

router.get('/events/:slug', async (req, res) => {
  const event = await findPublicEvent(req.params.slug);
  res.json({ event: publicView(event) });
});

// Registration ID like "EVN-7K3M9QX2". No 0/O or 1/I so it's easy to read out.
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function registrationCode() {
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (const b of bytes) code += CODE_CHARS[b % CODE_CHARS.length];
  return `EVN-${code}`;
}

const registerSchema = z.object({
  ticketCategoryId: z.string({ required_error: 'Choose a ticket' }).min(1, 'Choose a ticket'),
  answers: z.record(z.string(), z.any()).default({}),
});

router.post('/events/:slug/register', registerLimiter, validateBody(registerSchema), async (req, res) => {
  const event = await findPublicEvent(req.params.slug);
  const fields = event.formFields.map(serializeField);

  const state = registrationState(event, event.ticketCategories);
  if (!state.open) throw new HttpError(409, state.message);

  const ticket = event.ticketCategories.find((t) => t.id === req.body.ticketCategoryId);
  if (!ticket) throw new HttpError(400, 'Choose a valid ticket', { ticketCategoryId: 'Choose a ticket' });

  // Same validation function the browser runs, so the rules can't be skipped
  const { ok, errors, values } = validateAnswers(fields, req.body.answers);
  if (!ok) throw new HttpError(400, 'Please fix the highlighted fields', errors);

  const valueOf = (role) => {
    const field = fields.find((f) => f.role === role);
    return field ? String(values[field.id] ?? '') : '';
  };
  const answers = fields.map((f) => ({ fieldId: f.id, label: f.label, type: f.type, value: values[f.id] }));

  const registration = await prisma.$transaction(async (tx) => {
    // Seat counting uses conditional updates: "add one if sold < quantity".
    // The check and the increment are a single SQL statement, so two people
    // submitting at the same moment can't both take the last seat.
    const seat = await tx.$executeRaw`
      UPDATE "TicketCategory" SET "sold" = "sold" + 1
      WHERE "id" = ${ticket.id} AND "sold" < "quantity"`;
    if (seat === 0) throw new HttpError(409, `"${ticket.name}" tickets are sold out. Please pick another ticket.`);

    const slot = await tx.$executeRaw`
      UPDATE "Event" SET "registeredCount" = "registeredCount" + 1
      WHERE "id" = ${event.id} AND ("maxCapacity" IS NULL OR "registeredCount" < "maxCapacity")`;
    if (slot === 0) throw new HttpError(409, 'This event is full.');

    // Throwing inside the transaction rolls back both counters above
    const email = valueOf('email');
    const duplicate = await tx.registration.findUnique({ where: { eventId_email: { eventId: event.id, email } } });
    if (duplicate) {
      throw new HttpError(409, 'This email is already registered for this event.', {
        [fields.find((f) => f.role === 'email').id]: 'Already registered with this email',
      });
    }

    return tx.registration.create({
      data: {
        code: registrationCode(),
        eventId: event.id,
        ticketCategoryId: ticket.id,
        name: valueOf('name'),
        email,
        phone: valueOf('phone'),
        answers: JSON.stringify(answers),
      },
    });
  });

  // The registration is saved either way; a mail failure shouldn't fail the request
  sendRegistrationEmail({ event, registration, ticketName: ticket.name }).catch((err) =>
    console.error('[mail] failed to send confirmation:', err.message),
  );

  res.status(201).json({ registration: { code: registration.code } });
});

// For "file upload" form fields. Only allowed when the event actually has one.
router.post('/events/:slug/upload', publicUploadLimiter, async (req, res, next) => {
  const event = await findPublicEvent(req.params.slug);
  if (!event.formFields.some((f) => f.type === 'file')) throw new HttpError(400, 'This form does not accept files');
  attachmentUpload.single('file')(req, res, (err) => {
    if (err) return next(err);
    if (!req.file) return next(new HttpError(400, 'No file was uploaded'));
    res.status(201).json({ url: fileUrl(req.file) });
  });
});

const reportSchema = z.object({
  reason: z.string().trim().min(10, 'Tell us a bit more (at least 10 characters)').max(1000),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || EMAIL_RE.test(v), 'Enter a valid email')
    .default(''),
});

router.post('/events/:slug/report', reportLimiter, validateBody(reportSchema), async (req, res) => {
  const event = await findPublicEvent(req.params.slug);
  await prisma.eventReport.create({ data: { eventId: event.id, ...req.body } });
  res.status(201).json({ ok: true });
});

// Ticket page. The code is random and hard to guess, but we still mask the
// email in case a ticket link gets shared around.
router.get('/registrations/:code', async (req, res) => {
  const registration = await prisma.registration.findUnique({
    where: { code: req.params.code.toUpperCase() },
    include: {
      ticketCategory: { select: { name: true } },
      event: {
        select: {
          name: true,
          slug: true,
          startsAt: true,
          endsAt: true,
          mode: true,
          venue: true,
          onlineUrl: true,
          status: true,
          logoUrl: true,
          page: true,
          org: { select: { name: true } },
        },
      },
    },
  });
  if (!registration) throw notFound('Ticket');

  const [user, domain] = registration.email.split('@');
  const { page, ...event } = registration.event;
  let primary = '#4f46e5';
  try {
    primary = JSON.parse(page).theme.primary;
  } catch {
    /* keep default */
  }

  res.json({
    ticket: {
      code: registration.code,
      name: registration.name,
      email: `${user.slice(0, 2)}${'*'.repeat(Math.max(1, user.length - 2))}@${domain}`,
      ticketName: registration.ticketCategory.name,
      createdAt: registration.createdAt,
      event: { ...event, primary },
    },
  });
});

export default router;
