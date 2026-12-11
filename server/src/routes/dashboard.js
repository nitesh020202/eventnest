import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireOrg } from '../middleware/auth.js';

const router = Router();

router.get('/', requireOrg, async (req, res) => {
  const now = new Date();

  const events = await prisma.event.findMany({
    where: { orgId: req.org.id },
    orderBy: { startsAt: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      category: true,
      startsAt: true,
      endsAt: true,
      mode: true,
      venue: true,
      registeredCount: true,
      registrationsClosed: true,
      takenDown: true,
    },
  });

  const recentRegistrations = await prisma.registration.findMany({
    where: { event: { orgId: req.org.id } },
    orderBy: { createdAt: 'desc' },
    take: 8,
    select: {
      id: true,
      code: true,
      name: true,
      email: true,
      createdAt: true,
      event: { select: { id: true, name: true } },
      ticketCategory: { select: { name: true } },
    },
  });

  const isActive = (e) => e.status === 'PUBLISHED' && !e.takenDown && e.endsAt >= now;

  res.json({
    stats: {
      totalEvents: events.length,
      activeEvents: events.filter(isActive).length,
      totalRegistrations: events.reduce((sum, e) => sum + e.registeredCount, 0),
    },
    upcoming: events.filter((e) => e.endsAt >= now).slice(0, 6),
    past: events
      .filter((e) => e.endsAt < now)
      .reverse()
      .slice(0, 6),
    recentRegistrations,
  });
});

export default router;
