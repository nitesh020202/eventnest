import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateAnswers, checkField } from '../../shared/formRules.js';

const fields = [
  { id: 'name', label: 'Full name', type: 'text', required: true },
  { id: 'email', label: 'Email', type: 'email', required: true },
  { id: 'phone', label: 'Phone', type: 'phone', required: false },
  { id: 'age', label: 'Age', type: 'number', required: false, rules: { min: 16, max: 60 } },
  { id: 'year', label: 'Year', type: 'select', required: true, options: ['1st', '2nd'] },
  { id: 'topics', label: 'Topics', type: 'checkbox', required: false, options: ['Web', 'AI'] },
];

test('accepts a valid submission and cleans values', () => {
  const result = validateAnswers(fields, {
    name: '  Asha  ',
    email: 'Asha@Example.com',
    age: '21',
    year: '2nd',
    topics: ['AI', 'Web'],
  });
  assert.equal(result.ok, true);
  assert.equal(result.values.name, 'Asha');
  assert.equal(result.values.email, 'asha@example.com');
  assert.equal(result.values.age, 21);
  assert.deepEqual(result.values.topics, ['Web', 'AI']); // kept in option order
  assert.equal(result.values.phone, '');
});

test('reports missing required fields', () => {
  const result = validateAnswers(fields, {});
  assert.equal(result.ok, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.email);
  assert.ok(result.errors.year);
  assert.equal(result.errors.phone, undefined);
});

test('rejects bad email, phone and out-of-range numbers', () => {
  const result = validateAnswers(fields, { name: 'A', email: 'nope', phone: '12', age: 70, year: '1st' });
  assert.match(result.errors.email, /valid email/);
  assert.match(result.errors.phone, /valid phone/);
  assert.match(result.errors.age, /60 or less/);
});

test('rejects options that are not in the list', () => {
  assert.ok(checkField(fields[4], '5th').error);
  assert.ok(checkField(fields[5], ['Web', 'Blockchain']).error);
});

test('applies min/max length rules', () => {
  const field = { id: 'bio', label: 'Bio', type: 'textarea', required: true, rules: { minLength: 5, maxLength: 10 } };
  assert.ok(checkField(field, 'abc').error);
  assert.ok(checkField(field, 'abcdefghijk').error);
  assert.equal(checkField(field, 'abcdef').value, 'abcdef');
});

test('accepts common phone formats', () => {
  const phone = { id: 'p', label: 'Phone', type: 'phone', required: true };
  for (const value of ['+91 98765 43210', '9876543210', '020-2567-1234']) {
    assert.equal(checkField(phone, value).error, undefined, value);
  }
});
