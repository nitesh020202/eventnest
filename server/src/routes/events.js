import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { HttpError, notFound } from '../lib/httpError.js';
import { uniqueSlug, slugTaken } from '../lib/slug.js';
import { DEFAULT_FIELDS, defaultPage } from '../lib/defaults.js';
import { serializeEvent, serializeRegistration, seatsLeft } from '../lib/serialize.js';
import { registrationState } from '../lib/eventState.js';
import { toCsv } from '../lib/csv.js';
import { config } from '../config.js';
import {
  eventSchema,
  pageSchema,
  formSchema,
  ticketsSchema,
  statusSchema,
  slugSchema,
  registrationQuerySchema,
} from '../lib/schemas.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import { requireOrg } from '../middleware/auth.js';

const router = Router();
router.use(requireOrg);

const fullInclude = {
  formFields: { orderBy: { position: 'asc' } },
  ticketCategories: { orderBy: { position: 'asc' } },
};

// The only way routes in this file load an event. Filtering by orgId as well
// as id means one organization can never read or change another's event,
// whatever id is put in the URL. It answers 404 rather than 403 so it doesn't
// reveal that the event exists.
async function findOwnedEvent(req, include) {
  const event = await prisma.event.findFirst({
    where: { id: req.params.id, orgId: req.org.id },
    include,
  });
  if (!event) throw notFound('Event');
  return event;
}

function withState(event) {
  return { ...serializeEvent(event), state: registrationState(event, event.ticketCategories ?? []) };
}

// ---------- list / create ----------

router.get('/', async (req, res) => {
  const events = await prisma.event.findMany({
    where: { orgId: req.org.id },
    orderBy: { createdAt: 'desc' },
    include: { ticketCategories: true },
  });
  res.json({
    events: events.map((e) => {
      const { page, ...rest } = withState(e);
      const capacity = e.maxCapacity ?? e.ticketCategories.reduce((sum, t) => sum + t.quantity, 0);
      return { ...rest, capacity, bannerUrl: e.bannerUrl ?? page?.hero?.bannerUrl ?? null };
    }),
  });
});

router.post('/', validateBody(eventSchema), async (req, res) => {
  const data = req.body;
  const event = await prisma.event.create({
    data: {
      ...data,
      gallery: JSON.stringify(data.gallery),
      orgId: req.org.id,
      slug: await uniqueSlug(data.name),
      page: JSON.stringify(defaultPage(data)),
      formFields: {
        create: DEFAULT_FIELDS.map((f, position) => ({ ...f, position })),
      },
      ticketCategories: {
        create: [{ name: 'General', description: 'Standard entry', quantity: 100, position: 0 }],
      },
    },
    include: fullInclude,
  });
  res.status(201).json({ event: withState(event) });
});

// ---------- single event ----------

router.get('/:id', async (req, res) => {
  const event = await findOwnedEvent(req, fullInclude);
  res.json({ event: withState(event) });
});

router.put('/:id', validateBody(eventSchema), async (req, res) => {
  await findOwnedEvent(req);
  const data = req.body;
  const event = await prisma.event.update({
    where: { id: req.params.id },
    data: { ...data, gallery: JSON.stringify(data.gallery) },
    include: fullInclude,
  });
  res.json({ event: withState(event) });
});

router.delete('/:id', async (req, res) => {
  await findOwnedEvent(req);
  // form fields, tickets and registrations are removed by onDelete: Cascade
  await prisma.event.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

// ---------- landing page ----------

router.put('/:id/page', validateBody(pageSchema), async (req, res) => {
  await findOwnedEvent(req);
  const json = JSON.stringify(req.body);
  if (json.length > 200_000) throw new HttpError(413, 'The page has too much content. Remove some sections.');
  const event = await prisma.event.update({
    where: { id: req.params.id },
    data: { page: json },
    include: fullInclude,
  });
  res.json({ event: withState(event) });
});

// ---------- registration form ----------

// The client always sends the whole form. We replace all fields in one
// transaction, keeping ids of fields that already existed. Past registrations
// keep a snapshot of the labels, so deleting a field doesn't break old data.
router.put('/:id/form', validateBody(formSchema), async (req, res) => {
  const event = await findOwnedEvent(req, { formFields: true });
  const existingIds = new Set(event.formFields.map((f) => f.id));

  const rows = req.body.fields.map((f, position) => ({
    id: f.id && existingIds.has(f.id) ? f.id : undefined,
    eventId: event.id,
    label: f.label,
    type: f.type,
    required: f.required,
    placeholder: f.placeholder,
    options: JSON.stringify(['select', 'radio', 'checkbox'].includes(f.type) ? f.options : []),
    rules: JSON.stringify(f.rules),
    role: f.role ?? null,
    position,
  }));

  await prisma.$transaction([
    prisma.formField.deleteMany({ where: { eventId: event.id } }),
    prisma.formField.createMany({ data: rows }),
  ]);

  const updated = await findOwnedEvent(req, fullInclude);
  res.json({ event: withState(updated) });
});

// ---------- tickets & capacity ----------

router.put('/:id/tickets', validateBody(ticketsSchema), async (req, res) => {
  const event = await findOwnedEvent(req, { ticketCategories: true });
  const { categories, maxCapacity, regStartsAt, regEndsAt } = req.body;
  const existing = new Map(event.ticketCategories.map((t) => [t.id, t]));
  const keptIds = new Set();

  for (const cat of categories) {
    if (!cat.id) continue;
    const current = existing.get(cat.id);
    if (!current) throw new HttpError(400, 'Unknown ticket category');
    if (cat.quantity < current.sold) {
      throw new HttpError(400, `"${cat.name}" already has ${current.sold} registrations, so its quantity can't go below that`);
    }
    keptIds.add(cat.id);
  }

  const removed = event.ticketCategories.filter((t) => !keptIds.has(t.id));
  const removedWithSales = removed.find((t) => t.sold > 0);
  if (removedWithSales) {
    throw new HttpError(400, `"${removedWithSales.name}" has registrations and can't be removed`);
  }
  if (maxCapacity != null && maxCapacity < event.registeredCount) {
    throw new HttpError(400, `The event already has ${event.registeredCount} registrations`);
  }

  await prisma.$transaction([
    prisma.ticketCategory.deleteMany({ where: { id: { in: removed.map((t) => t.id) } } }),
    ...categories.map((cat, position) => {
      const data = { name: cat.name, description: cat.description, quantity: cat.quantity, position };
      return cat.id
        ? prisma.ticketCategory.update({ where: { id: cat.id }, data })
        : prisma.ticketCategory.create({ data: { ...data, eventId: event.id } });
    }),
    prisma.event.update({ where: { id: event.id }, data: { maxCapacity, regStartsAt, regEndsAt } }),
  ]);

  const updated = await findOwnedEvent(req, fullInclude);
  res.json({ event: withState(updated) });
});

// ---------- publishing ----------

router.post('/:id/status', validateBody(statusSchema), async (req, res) => {
  const event = await findOwnedEvent(req, { ticketCategories: true });
  const { action } = req.body;

  if (event.takenDown && (action === 'publish' || action === 'reopen')) {
    throw new HttpError(403, `This event was taken down by the platform admin${event.takedownReason ? `: ${event.takedownReason}` : ''}`);
  }
  if (event.status === 'CANCELLED' && action !== 'cancel') {
    throw new HttpError(400, 'A cancelled event cannot be changed');
  }

  const changes = {
    publish: { status: 'PUBLISHED' },
    unpublish: { status: 'DRAFT' },
    close: { registrationsClosed: true },
    reopen: { registrationsClosed: false },
    cancel: { status: 'CANCELLED', registrationsClosed: true },
  }[action];

  const updated = await prisma.event.update({ where: { id: event.id }, data: changes, include: fullInclude });
  res.json({ event: withState(updated) });
});

router.put('/:id/slug', validateBody(slugSchema), async (req, res) => {
  await findOwnedEvent(req);
  const { slug } = req.body;
  if (await slugTaken(slug, req.params.id)) {
    throw new HttpError(409, 'This link is already used by another event', { slug: 'Already taken' });
  }
  const event = await prisma.event.update({ where: { id: req.params.id }, data: { slug }, include: fullInclude });
  res.json({ event: withState(event) });
});

// ---------- stats ----------

router.get('/:id/stats', async (req, res) => {
  const event = await findOwnedEvent(req, { ticketCategories: { orderBy: { position: 'asc' } } });
  const registrations = await prisma.registration.findMany({
    where: { eventId: event.id },
    select: { createdAt: true },
    orderBy: { createdAt: 'asc' },
  });

  // registrations per day for the last 30 days
  const days = 30;
  const counts = new Map();
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    counts.set(d.toISOString().slice(0, 10), 0);
  }
  for (const r of registrations) {
    const key = r.createdAt.toISOString().slice(0, 10);
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
  }

  const ticketTotal = event.ticketCategories.reduce((sum, t) => sum + t.quantity, 0);
  const capacity = event.maxCapacity == null ? ticketTotal : Math.min(event.maxCapacity, ticketTotal);
  const byCategory = event.ticketCategories.map((t) => ({
    id: t.id,
    name: t.name,
    quantity: t.quantity,
    sold: t.sold,
    remaining: seatsLeft(event, t),
  }));

  res.json({
    total: event.registeredCount,
    capacity,
    remaining: Math.max(0, capacity - event.registeredCount),
    byCategory,
    daily: [...counts].map(([date, count]) => ({ date, count })),
  });
});

// ---------- participants ----------

function registrationFilter(eventId, { q, ticket, from, to }) {
  const where = { eventId };
  if (q) {
    // SQLite's LIKE (used by contains) is case-insensitive for ASCII
    where.OR = [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }, { code: { contains: q } }];
  }
  if (ticket) where.ticketCategoryId = ticket;
  if (from || to) where.createdAt = { ...(from && { gte: from }), ...(to && { lte: to }) };
  return where;
}

router.get('/:id/registrations', validateQuery(registrationQuerySchema), async (req, res) => {
  const event = await findOwnedEvent(req);
  const { page, pageSize } = req.validQuery;
  const where = registrationFilter(event.id, req.validQuery);

  const [total, items] = await Promise.all([
    prisma.registration.count({ where }),
    prisma.registration.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { ticketCategory: { select: { id: true, name: true } } },
    }),
  ]);

  res.json({
    items: items.map(serializeRegistration),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

router.get('/:id/registrations/export', validateQuery(registrationQuerySchema), async (req, res) => {
  const event = await findOwnedEvent(req, { formFields: { orderBy: { position: 'asc' } } });
  const registrations = await prisma.registration.findMany({
    where: registrationFilter(event.id, req.validQuery),
    orderBy: { createdAt: 'asc' },
    include: { ticketCategory: { select: { name: true } } },
  });

  // One column per current form field, plus columns for fields that were
  // deleted after people had already answered them.
  const labels = event.formFields.map((f) => f.label);
  const rows = registrations.map(serializeRegistration);
  for (const r of rows) {
    for (const a of r.answers) if (!labels.includes(a.label)) labels.push(a.label);
  }

  const formatValue = (a) => {
    if (a == null) return '';
    if (Array.isArray(a.value)) return a.value.join('; ');
    if (a.type === 'file' && a.value) return `${config.appUrl}${a.value}`;
    return a.value;
  };

  const csv = toCsv([
    ['Registration ID', 'Registered at', 'Ticket', ...labels],
    ...rows.map((r) => [
      r.code,
      r.createdAt.toISOString(),
      r.ticketCategory.name,
      ...labels.map((label) => formatValue(r.answers.find((a) => a.label === label))),
    ]),
  ]);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-participants.csv"`);
  res.send('﻿' + csv); // BOM so Excel reads UTF-8 names correctly
});

router.get('/:id/registrations/:regId', async (req, res) => {
  const event = await findOwnedEvent(req);
  const registration = await prisma.registration.findFirst({
    where: { id: req.params.regId, eventId: event.id },
    include: { ticketCategory: { select: { id: true, name: true } } },
  });
  if (!registration) throw notFound('Registration');
  res.json({ registration: serializeRegistration(registration) });
});

export default router;
