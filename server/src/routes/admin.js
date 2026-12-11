import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { HttpError, notFound } from '../lib/httpError.js';
import { validateBody } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { requireAdmin, setAdminSession, clearAdminSession } from '../middleware/auth.js';

const router = Router();

router.post(
  '/login',
  authLimiter,
  validateBody(z.object({ email: z.string().trim().toLowerCase(), password: z.string().min(1) })),
  async (req, res) => {
    const admin = await prisma.admin.findUnique({ where: { email: req.body.email } });
    const valid = admin && (await bcrypt.compare(req.body.password, admin.passwordHash));
    if (!valid) throw new HttpError(401, 'Incorrect email or password');
    setAdminSession(res, admin.id);
    res.json({ admin: { id: admin.id, email: admin.email } });
  },
);

router.post('/logout', (req, res) => {
  clearAdminSession(res);
  res.status(204).end();
});

router.use(requireAdmin);

router.get('/me', (req, res) => {
  res.json({ admin: { id: req.admin.id, email: req.admin.email } });
});

router.get('/stats', async (req, res) => {
  const [organizations, activeOrganizations, events, publishedEvents, registrations, openReports] = await Promise.all([
    prisma.organization.count(),
    prisma.organization.count({ where: { isActive: true } }),
    prisma.event.count(),
    prisma.event.count({ where: { status: 'PUBLISHED', takenDown: false } }),
    prisma.registration.count(),
    prisma.eventReport.count({ where: { resolved: false } }),
  ]);
  res.json({ organizations, activeOrganizations, events, publishedEvents, registrations, openReports });
});

router.get('/organizations', async (req, res) => {
  const orgs = await prisma.organization.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      logoUrl: true,
      isActive: true,
      createdAt: true,
      events: { select: { registeredCount: true } },
    },
  });
  res.json({
    organizations: orgs.map(({ events, ...org }) => ({
      ...org,
      eventCount: events.length,
      registrationCount: events.reduce((sum, e) => sum + e.registeredCount, 0),
    })),
  });
});

router.patch('/organizations/:id', validateBody(z.object({ isActive: z.boolean() })), async (req, res) => {
  const org = await prisma.organization.findUnique({ where: { id: req.params.id } });
  if (!org) throw notFound('Organization');
  const updated = await prisma.organization.update({
    where: { id: org.id },
    data: { isActive: req.body.isActive },
    select: { id: true, isActive: true },
  });
  res.json({ organization: updated });
});

router.get('/events', async (req, res) => {
  const events = await prisma.event.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      startsAt: true,
      registeredCount: true,
      takenDown: true,
      takedownReason: true,
      createdAt: true,
      org: { select: { id: true, name: true } },
      reports: { where: { resolved: false }, select: { id: true } },
    },
  });
  res.json({ events: events.map(({ reports, ...e }) => ({ ...e, openReports: reports.length })) });
});

router.patch(
  '/events/:id',
  validateBody(z.object({ takenDown: z.boolean(), reason: z.string().trim().max(300).default('') })),
  async (req, res) => {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) throw notFound('Event');
    const { takenDown, reason } = req.body;
    const updated = await prisma.event.update({
      where: { id: event.id },
      data: { takenDown, takedownReason: takenDown ? reason : '' },
      select: { id: true, takenDown: true, takedownReason: true },
    });
    // taking an event down also resolves the reports about it
    if (takenDown) await prisma.eventReport.updateMany({ where: { eventId: event.id }, data: { resolved: true } });
    res.json({ event: updated });
  },
);

router.get('/reports', async (req, res) => {
  const reports = await prisma.eventReport.findMany({
    where: { resolved: false },
    orderBy: { createdAt: 'desc' },
    include: { event: { select: { id: true, name: true, slug: true, takenDown: true, org: { select: { name: true } } } } },
  });
  res.json({ reports });
});

router.patch('/reports/:id', async (req, res) => {
  const report = await prisma.eventReport.findUnique({ where: { id: req.params.id } });
  if (!report) throw notFound('Report');
  await prisma.eventReport.update({ where: { id: report.id }, data: { resolved: true } });
  res.json({ ok: true });
});

export default router;
