import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registrationState } from '../src/lib/eventState.js';
import { toCsv } from '../src/lib/csv.js';

const now = new Date('2027-01-10T10:00:00Z');
const base = {
  status: 'PUBLISHED',
  registrationsClosed: false,
  regStartsAt: new Date('2027-01-01T00:00:00Z'),
  regEndsAt: new Date('2027-01-20T00:00:00Z'),
  endsAt: new Date('2027-01-21T00:00:00Z'),
  maxCapacity: 100,
  registeredCount: 10,
};
const tickets = [{ quantity: 50, sold: 10 }];

test('open when published, inside the window and seats left', () => {
  assert.equal(registrationState(base, tickets, now).open, true);
});

test('closed for drafts, cancelled and manually closed events', () => {
  assert.equal(registrationState({ ...base, status: 'DRAFT' }, tickets, now).reason, 'DRAFT');
  assert.equal(registrationState({ ...base, status: 'CANCELLED' }, tickets, now).reason, 'CANCELLED');
  assert.equal(registrationState({ ...base, registrationsClosed: true }, tickets, now).reason, 'CLOSED');
});

test('respects the registration window', () => {
  assert.equal(registrationState(base, tickets, new Date('2026-12-31T00:00:00Z')).reason, 'NOT_STARTED');
  assert.equal(registrationState(base, tickets, new Date('2027-01-20T00:00:01Z')).reason, 'ENDED');
});

test('falls back to the event end when there is no registration end date', () => {
  const event = { ...base, regEndsAt: null };
  assert.equal(registrationState(event, tickets, new Date('2027-01-20T12:00:00Z')).open, true);
  assert.equal(registrationState(event, tickets, new Date('2027-01-21T00:00:01Z')).reason, 'ENDED');
});

test('sold out when the event cap or every ticket is used up', () => {
  assert.equal(registrationState({ ...base, registeredCount: 100 }, tickets, now).reason, 'SOLD_OUT');
  assert.equal(registrationState(base, [{ quantity: 5, sold: 5 }], now).reason, 'SOLD_OUT');
});

test('csv escapes quotes, commas and formula injection', () => {
  const csv = toCsv([['a,b', 'say "hi"', '=HYPERLINK("x")', '+91 98765 43210']]);
  assert.equal(csv, '"a,b","say ""hi""","\'=HYPERLINK(""x"")",+91 98765 43210');
});
