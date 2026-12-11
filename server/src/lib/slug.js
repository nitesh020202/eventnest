import { prisma } from './prisma.js';

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(text) {
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return slug || 'event';
}

// "TechFest 2027" -> "techfest-2027", or "techfest-2027-2" if that's taken
export async function uniqueSlug(text, excludeEventId) {
  const base = slugify(text);
  let slug = base;
  let n = 2;
  while (await slugTaken(slug, excludeEventId)) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

export async function slugTaken(slug, excludeEventId) {
  const existing = await prisma.event.findUnique({ where: { slug }, select: { id: true } });
  return Boolean(existing && existing.id !== excludeEventId);
}
