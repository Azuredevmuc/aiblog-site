import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateEvents, isPast, dayOf, timeOf } from '../src/lib/events-data.mjs';

const data = JSON.parse(await readFile(new URL('../src/data/events.json', import.meta.url), 'utf8'));
const base = { slug: 'a-b', title: 'T', role: 'speaker', start: '2027-01-29', url: 'https://example.org/x' };
const errs = patch => validateEvents({ events: [{ ...base, ...patch }] });

test('die echten Termin-Daten sind gültig', () => {
  assert.deepEqual(validateEvents(data), []);
});
test('Pflichtfelder und Formate werden geprüft', () => {
  assert.deepEqual(errs({}), []);
  assert.ok(errs({ slug: 'Groß Schreibung' }).length);
  assert.ok(errs({ role: 'gast' }).length);
  assert.ok(errs({ start: '29.01.2027' }).length);
  assert.ok(errs({ start: '2027-13-01' }).length);
  assert.ok(errs({ end: '2027-01-28' }).length, 'Ende vor Beginn');
  assert.ok(errs({ end: '2027-01-30T10:00' }).length, 'Zeitformat von start und end muss gleich sein');
  assert.ok(errs({ url: 'http://example.org' }).length, 'nur https');
  assert.ok(errs({ url: 'javascript:alert(1)' }).length);
  assert.ok(errs({ registration: { url: 'http://example.org' } }).length);
  assert.ok(errs({ sessions: [{ title: '' }] }).length);
  assert.ok(errs({ language: 'fr' }).length);
  assert.ok(validateEvents({ events: [base, base] }).some(e => /doppelt/.test(e)));
});
test('Beschreibung, Veranstalter, Links und Session-Abstract werden geprüft', () => {
  assert.deepEqual(errs({ description: ['Absatz'], organizer: { name: 'X', url: 'https://example.org' }, links: [{ label: 'A', url: 'https://example.org' }], location: { name: 'Halle', info: 'Text', url: 'https://example.org' }, sessions: [{ title: 'S', kind: 'Breakout', language: 'de', abstract: ['A'] }] }), []);
  assert.ok(errs({ description: 'kein Array' }).length);
  assert.ok(errs({ description: [] }).length);
  assert.ok(errs({ organizer: { name: '' } }).length);
  assert.ok(errs({ organizer: { name: 'X', url: 'http://example.org' } }).length);
  assert.ok(errs({ links: [{ label: 'A', url: 'javascript:alert(1)' }] }).length);
  assert.ok(errs({ location: { name: 'Halle', url: 'http://example.org' } }).length);
  assert.ok(errs({ sessions: [{ title: 'S', abstract: 'kein Array' }] }).length);
});
test('Vergangen heißt: Ende (sonst Beginn) liegt vor heute', () => {
  assert.equal(isPast({ start: '2026-12-03T17:30' }, '2026-12-17'), true);
  assert.equal(isPast({ start: '2027-01-29', end: '2027-01-30' }, '2027-01-30'), false, 'am letzten Tag noch kommend');
  assert.equal(isPast({ start: '2027-01-29', end: '2027-01-30' }, '2027-01-31'), true);
  assert.equal(dayOf('2026-12-03T17:30'), '2026-12-03');
  assert.equal(timeOf('2026-12-03T17:30'), '17:30');
  assert.equal(timeOf('2026-12-03'), null);
});
