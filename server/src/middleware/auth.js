import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/httpError.js';

const ORG_COOKIE = 'org_session';
const ADMIN_COOKIE = 'admin_session';
const SESSION_DAYS = 7;

function cookieOptions() {
  return {
    httpOnly: true, // not readable from JavaScript, so XSS can't steal it
    sameSite: 'lax', // not sent on cross-site POSTs, which blocks CSRF
    secure: config.isProd,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  };
}

function setSession(res, cookieName, payload) {
  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: `${SESSION_DAYS}d` });
  res.cookie(cookieName, token, cookieOptions());
}

function readSession(req, cookieName, role) {
  const token = req.cookies?.[cookieName];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    return payload.role === role ? payload : null;
  } catch {
    return null;
  }
}

export const setOrgSession = (res, orgId) => setSession(res, ORG_COOKIE, { sub: orgId, role: 'org' });
export const setAdminSession = (res, adminId) => setSession(res, ADMIN_COOKIE, { sub: adminId, role: 'admin' });
export const clearOrgSession = (res) => res.clearCookie(ORG_COOKIE, { ...cookieOptions(), maxAge: undefined });
export const clearAdminSession = (res) => res.clearCookie(ADMIN_COOKIE, { ...cookieOptions(), maxAge: undefined });

export async function currentOrg(req) {
  const session = readSession(req, ORG_COOKIE, 'org');
  if (!session) return null;
  return prisma.organization.findUnique({ where: { id: session.sub } });
}

// Every /api/events and /api/dashboard route goes through this. The org is
// loaded from the database on each request, so a deactivated org loses access
// immediately even if its cookie hasn't expired.
export async function requireOrg(req, res, next) {
  const org = await currentOrg(req);
  if (!org) throw new HttpError(401, 'Please log in to continue');
  if (!org.isActive) throw new HttpError(403, 'Your organization has been deactivated. Contact support.');
  req.org = org;
  next();
}

export async function requireAdmin(req, res, next) {
  const session = readSession(req, ADMIN_COOKIE, 'admin');
  const admin = session && (await prisma.admin.findUnique({ where: { id: session.sub } }));
  if (!admin) throw new HttpError(401, 'Admin login required');
  req.admin = admin;
  next();
}
