// SQLite stores some columns as JSON strings. These helpers turn database
// rows into the shapes the frontend works with.

function parseJson(text, fallback) {
  try {
    return text ? JSON.parse(text) : fallback;
  } catch {
    return fallback;
  }
}

export function serializeField(field) {
  return {
    id: field.id,
    label: field.label,
    type: field.type,
    required: field.required,
    placeholder: field.placeholder,
    options: parseJson(field.options, []),
    rules: parseJson(field.rules, {}),
    role: field.role,
  };
}

export function seatsLeft(event, ticket) {
  const inCategory = ticket.quantity - ticket.sold;
  if (event.maxCapacity == null) return Math.max(0, inCategory);
  return Math.max(0, Math.min(inCategory, event.maxCapacity - event.registeredCount));
}

export function serializeTicket(ticket, event) {
  return {
    id: ticket.id,
    name: ticket.name,
    description: ticket.description,
    quantity: ticket.quantity,
    sold: ticket.sold,
    remaining: seatsLeft(event, ticket),
  };
}

export function serializeEvent(event) {
  const { page, gallery, formFields, ticketCategories, org, ...rest } = event;
  const result = { ...rest, page: parseJson(page, null), gallery: parseJson(gallery, []) };
  if (formFields) result.formFields = formFields.map(serializeField);
  if (ticketCategories) result.ticketCategories = ticketCategories.map((t) => serializeTicket(t, event));
  if (org) result.org = org;
  return result;
}

export function serializeRegistration(reg) {
  const { answers, ...rest } = reg;
  return { ...rest, answers: parseJson(answers, []) };
}

export function publicOrg(org) {
  return {
    id: org.id,
    name: org.name,
    email: org.email,
    phone: org.phone,
    logoUrl: org.logoUrl,
    description: org.description,
    createdAt: org.createdAt,
  };
}
