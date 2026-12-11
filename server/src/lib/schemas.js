import { z } from 'zod';
import { EMAIL_RE, PHONE_RE, FIELD_TYPES, OPTION_TYPES } from '../../../shared/formRules.js';
import { TEMPLATES, FONTS, RADII, SECTION_TYPES } from '../../../shared/page.js';
import { SLUG_RE } from './slug.js';

const uploadUrl = z.string().regex(/^\/uploads\/[\w.-]+$/, 'Invalid file');
const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^https?:\/\/\S+$/.test(v), 'Must be a link starting with http:// or https://');
const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex color like #4f46e5');

// ---- Event details ----

export const eventSchema = z
  .object({
    name: z.string().trim().min(3, 'Event name must be at least 3 characters').max(120),
    description: z.string().trim().max(5000).default(''),
    category: z.string().trim().min(2, 'Choose a category').max(60),
    startsAt: z.coerce.date({ errorMap: () => ({ message: 'Choose a valid date and start time' }) }),
    endsAt: z.coerce.date({ errorMap: () => ({ message: 'Choose a valid end time' }) }),
    mode: z.enum(['ONLINE', 'OFFLINE']),
    venue: z.string().trim().max(300).default(''),
    onlineUrl: httpUrl.default(''),
    organizerName: z.string().trim().min(2, 'Organizer name is required').max(120),
    contactEmail: z.string().trim().toLowerCase().regex(EMAIL_RE, 'Enter a valid email address'),
    contactPhone: z
      .string()
      .trim()
      .refine((v) => v === '' || PHONE_RE.test(v), 'Enter a valid phone number')
      .default(''),
    bannerUrl: uploadUrl.nullable().default(null),
    logoUrl: uploadUrl.nullable().default(null),
    gallery: z.array(uploadUrl).max(12, 'Up to 12 images').default([]),
    videoUrl: httpUrl.default(''),
  })
  .superRefine((data, ctx) => {
    if (data.endsAt <= data.startsAt) {
      ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'End time must be after the start time' });
    }
    if (data.mode === 'OFFLINE' && !data.venue) {
      ctx.addIssue({ code: 'custom', path: ['venue'], message: 'Venue is required for an offline event' });
    }
  });

// ---- Landing page ----

const sectionSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.enum(SECTION_TYPES),
  title: z.string().trim().max(120),
  visible: z.boolean().default(true),
  // section content differs per type; React escapes all of it when rendering
  // and links are checked with safeUrl() on the client
  data: z.record(z.string(), z.any()).default({}),
});

export const pageSchema = z.object({
  template: z.enum(TEMPLATES),
  theme: z.object({
    primary: hexColor,
    background: hexColor,
    text: hexColor,
    font: z.enum(FONTS),
    radius: z.enum(RADII),
  }),
  hero: z.object({
    heading: z.string().trim().min(1, 'Page heading is required').max(150),
    subheading: z.string().trim().max(300).default(''),
    bannerUrl: uploadUrl.nullable().default(null),
    ctaText: z.string().trim().max(40).default('Register now'),
  }),
  highlights: z.array(z.string().trim().min(1).max(120)).max(8).default([]),
  sections: z.array(sectionSchema).max(25, 'Up to 25 sections'),
});

// ---- Registration form ----

const fieldSchema = z
  .object({
    id: z.string().max(40).optional(),
    label: z.string().trim().min(1, 'Every field needs a label').max(100),
    type: z.enum(Object.keys(FIELD_TYPES)),
    required: z.boolean(),
    placeholder: z.string().trim().max(120).default(''),
    options: z.array(z.string().trim().min(1, 'Options cannot be empty').max(100)).max(50).default([]),
    rules: z
      .object({
        minLength: z.number().int().min(0).nullish(),
        maxLength: z.number().int().min(1).nullish(),
        min: z.number().nullish(),
        max: z.number().nullish(),
      })
      .default({}),
    role: z.enum(['name', 'email', 'phone']).nullish(),
  })
  .superRefine((field, ctx) => {
    if (OPTION_TYPES.includes(field.type)) {
      if (field.options.length === 0) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: `"${field.label}" needs at least one option` });
      }
      if (new Set(field.options).size !== field.options.length) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: `"${field.label}" has duplicate options` });
      }
    }
    const { minLength, maxLength, min, max } = field.rules;
    if (minLength != null && maxLength != null && minLength > maxLength) {
      ctx.addIssue({ code: 'custom', path: ['rules'], message: `"${field.label}": min length is above max length` });
    }
    if (min != null && max != null && min > max) {
      ctx.addIssue({ code: 'custom', path: ['rules'], message: `"${field.label}": minimum is above maximum` });
    }
  });

const ROLE_TYPES = { name: 'text', email: 'email', phone: 'phone' };

export const formSchema = z
  .object({ fields: z.array(fieldSchema).min(1).max(40, 'Up to 40 fields') })
  .superRefine(({ fields }, ctx) => {
    for (const role of ['name', 'email']) {
      const matches = fields.filter((f) => f.role === role);
      if (matches.length !== 1 || !matches[0].required) {
        ctx.addIssue({ code: 'custom', path: ['fields'], message: `The form must keep one required ${role} field` });
      }
    }
    for (const f of fields) {
      if (f.role && f.type !== ROLE_TYPES[f.role]) {
        ctx.addIssue({ code: 'custom', path: ['fields'], message: `The ${f.role} field must stay a ${ROLE_TYPES[f.role]} field` });
      }
    }
    if (fields.filter((f) => f.role === 'phone').length > 1) {
      ctx.addIssue({ code: 'custom', path: ['fields'], message: 'Only one field can be the main phone number' });
    }
  });

// ---- Tickets & capacity ----

export const ticketsSchema = z
  .object({
    maxCapacity: z.number().int().min(1).max(100000).nullable(),
    regStartsAt: z.coerce.date().nullable(),
    regEndsAt: z.coerce.date().nullable(),
    categories: z
      .array(
        z.object({
          id: z.string().max(40).optional(),
          name: z.string().trim().min(1, 'Ticket name is required').max(60),
          description: z.string().trim().max(200).default(''),
          quantity: z.number().int().min(1, 'Quantity must be at least 1').max(100000),
        }),
      )
      .min(1, 'Add at least one ticket category')
      .max(20),
  })
  .superRefine((data, ctx) => {
    if (data.regStartsAt && data.regEndsAt && data.regEndsAt <= data.regStartsAt) {
      ctx.addIssue({ code: 'custom', path: ['regEndsAt'], message: 'Registration end must be after the start' });
    }
    const names = data.categories.map((c) => c.name.toLowerCase());
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: 'custom', path: ['categories'], message: 'Ticket names must be unique' });
    }
  });

export const statusSchema = z.object({
  action: z.enum(['publish', 'unpublish', 'close', 'reopen', 'cancel']),
});

export const slugSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'At least 3 characters')
    .max(60)
    .regex(SLUG_RE, 'Use lowercase letters, numbers and single dashes'),
});

const dateParam = z.coerce.date().optional().or(z.literal('').transform(() => undefined));

export const registrationQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  ticket: z.string().max(40).optional(),
  from: dateParam,
  to: dateParam,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
