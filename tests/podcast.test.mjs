import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseFeed, sanitizeHtml, mergeSnapshot, slugify, parseDuration, isAllowedAudioUrl } from '../src/lib/podcast-feed.mjs';
import { sync } from '../scripts/podcast-sync.mjs';

const xml = await readFile(new URL('./fixtures/podcast-feed.xml', import.meta.url), 'utf8');

test('Feed wird in ein festes Format überführt', () => {
  const { show, episodes, skipped } = parseFeed(xml);
  assert.equal(show.title, 'Decode AI');
  assert.equal(episodes.length, 2);
  const first = episodes.find(e => e.guid === 'Buzzsprout-12345');
  assert.equal(first.durationSeconds, 52 * 60 + 24);
  assert.equal(first.episode, 17);
  assert.equal(first.lang, 'de');
  assert.equal(first.publishedAt, '2026-08-31T05:00:00.000Z');
  assert.match(first.audioUrl, /^https:\/\/www\.buzzsprout\.com\//);
  assert.equal(episodes.find(e => e.guid === 'x-2').audioUrl, '', 'fremde Audio-Hosts werden nicht übernommen');
  assert.ok(skipped.some(line => /nicht erlaubt/.test(line)));
});

test('HTML aus dem Feed wird bereinigt', () => {
  const out = sanitizeHtml('<p onclick="x()">Hi <a href="javascript:alert(1)">x</a> <a href="https://a.example/?q=1&b=2" onclick="y()">ok</a><script>bad()</script><img src=x onerror=z()><iframe src="https://e"></iframe></p>');
  assert.doesNotMatch(out, /script|onclick|onerror|iframe|javascript:|<img/i);
  assert.match(out, /<a href="https:\/\/a\.example\/\?q=1&amp;b=2" rel="noopener noreferrer">ok<\/a>/);
  assert.equal(sanitizeHtml('<p>offen <b>fett'), '<p>offen <b>fett</b></p>');
  assert.equal(sanitizeHtml('1 < 2 & 3'), '1 &lt; 2 &amp; 3');
});

test('Hilfsfunktionen', () => {
  assert.equal(parseDuration('1:02:03'), 3723);
  assert.equal(parseDuration('90'), 90);
  assert.equal(parseDuration('x'), 0);
  assert.equal(slugify('Größe & Wirkung: AI!'), 'grosse-wirkung-ai');
  assert.ok(isAllowedAudioUrl('https://www.buzzsprout.com/1/a.mp3'));
  assert.ok(!isAllowedAudioUrl('http://www.buzzsprout.com/1/a.mp3'));
  assert.ok(!isAllowedAudioUrl('https://buzzsprout.com.evil.example/a.mp3'));
});

test('Bestehende Folgen behalten ihre Adresse, neue bekommen eindeutige', () => {
  const parsed = parseFeed(xml);
  const first = mergeSnapshot(null, parsed, '2026-12-17T00:00:00Z');
  const renamed = { ...parsed, episodes: parsed.episodes.map(e => e.guid === 'Buzzsprout-12345' ? { ...e, title: 'Neuer Titel' } : e) };
  const second = mergeSnapshot(first, renamed, '2026-12-18T00:00:00Z');
  assert.equal(second.episodes.find(e => e.guid === 'Buzzsprout-12345').slug, first.episodes.find(e => e.guid === 'Buzzsprout-12345').slug);
  const dup = mergeSnapshot(null, { ...parsed, episodes: [parsed.episodes[0], { ...parsed.episodes[1], title: parsed.episodes[0].title }] }, 'x');
  assert.equal(new Set(dup.episodes.map(e => e.slug)).size, 2);
});

test('Synchronisation: nur echte Änderungen schreiben, leerer Feed lässt die Datei unverändert', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'podcast-'));
  try {
    const file = path.join(dir, 'podcast.json');
    assert.equal((await sync({ xml, file })).changed, true);
    const written = await readFile(file, 'utf8');
    assert.equal((await sync({ xml, file, now: new Date('2030-01-01') })).changed, false, 'nur der Abrufzeitpunkt ist keine Änderung');
    assert.equal(await readFile(file, 'utf8'), written);
    await assert.rejects(sync({ xml: '<rss><channel><title>x</title></channel></rss>', file }), /keine verwertbaren Folgen/);
    await assert.rejects(sync({ xml: '<html></html>', file }), /kein RSS/);
    assert.equal(await readFile(file, 'utf8'), written);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
