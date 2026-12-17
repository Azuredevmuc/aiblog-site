import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseFeed, mergeSnapshot, descriptionToHtml } from '../src/lib/youtube-feed.mjs';
import { sync, feedUrl } from '../scripts/youtube-sync.mjs';

const xml = await readFile(new URL('./fixtures/youtube-feed.xml', import.meta.url), 'utf8');

test('Kanal-Feed wird in ein festes Format überführt', () => {
  const { channel, videos, skipped } = parseFeed(xml);
  assert.equal(channel.title, 'AzureDevMuc');
  assert.equal(videos.length, 2);
  assert.equal(skipped.length, 1);
  const first = videos.find(v => v.id === 'abcdefghijk');
  assert.equal(first.title, 'Azure Container Apps in der Praxis & Kosten');
  assert.equal(first.publishedAt, '2026-11-02T10:00:00.000Z');
  assert.equal(first.lang, 'de');
  assert.equal(videos.find(v => v.id === 'lmnopqrstuv').lang, 'en');
});

test('Beschreibung wird zu sicherem HTML', () => {
  const html = parseFeed(xml).videos.find(v => v.id === 'abcdefghijk').html;
  assert.match(html, /<a href="https:\/\/example\.org\/doku\?a=1&amp;b=2" rel="noopener noreferrer">https:\/\/example\.org\/doku\?a=1&amp;b=2<\/a>\./);
  assert.doesNotMatch(html, /<script|javascript:\s*<|onerror/i);
  assert.match(html, /&lt;script&gt;/);
  assert.equal(descriptionToHtml(''), '');
  assert.doesNotMatch(descriptionToHtml('javascript:alert(1) und data:text/html,x'), /<a /);
});

test('Bekannte Videos bleiben erhalten und behalten ihre Adresse', () => {
  const parsed = parseFeed(xml);
  const first = mergeSnapshot(null, parsed, 'a');
  const onlyOne = { ...parsed, videos: [{ ...parsed.videos[0], title: 'Neuer Titel' }] };
  const second = mergeSnapshot(first, onlyOne, 'b');
  assert.equal(second.videos.length, 2, 'Videos, die aus dem Feed gefallen sind, bleiben');
  assert.equal(second.videos.find(v => v.id === 'abcdefghijk').slug, first.videos.find(v => v.id === 'abcdefghijk').slug);
  assert.equal(second.videos.find(v => v.id === 'abcdefghijk').title, 'Neuer Titel');
});

test('Kanal-ID wird geprüft', () => {
  assert.throws(() => feedUrl(''), /YOUTUBE_CHANNEL_ID/);
  assert.throws(() => feedUrl('UC123'), /ungültig/);
  assert.match(feedUrl('UCabcdefghijklmnopqrstuv'), /^https:\/\/www\.youtube\.com\/feeds\/videos\.xml\?channel_id=UCabcdefghijklmnopqrstuv$/);
});

test('Synchronisation: Bilder nur einmal laden, Fehler bei einem Bild stoppen nicht, leerer Feed ändert nichts', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'youtube-'));
  try {
    const file = path.join(dir, 'youtube.json'), thumbs = path.join(dir, 'thumbs');
    const calls = [];
    const getThumbnail = async (id) => { calls.push(id); if (id === 'lmnopqrstuv') throw new Error('Netzwerk'); return Buffer.from('jpeg'); };
    const makeThumbnail = async (bytes) => Buffer.concat([Buffer.from('webp:'), bytes]);
    const first = await sync({ xml, file, dir: thumbs, getThumbnail, makeThumbnail });
    assert.equal(first.changed, true);
    assert.equal(first.newThumbs, 1);
    assert.ok(first.skipped.some(line => /lmnopqrstuv/.test(line)));
    assert.deepEqual(await readdir(thumbs), ['abcdefghijk.webp']);
    const snapshot = JSON.parse(await readFile(file, 'utf8'));
    assert.equal(snapshot.videos.find(v => v.id === 'abcdefghijk').thumbnail, true);
    assert.equal(snapshot.videos.find(v => v.id === 'lmnopqrstuv').thumbnail, false);
    calls.length = 0;
    const again = await sync({ xml, file, dir: thumbs, getThumbnail, makeThumbnail, now: new Date('2031-01-01') });
    assert.deepEqual(calls, ['lmnopqrstuv'], 'nur das fehlende Bild wird erneut versucht');
    assert.equal(again.changed, false);
    const before = await readFile(file, 'utf8');
    await assert.rejects(sync({ xml: '<feed xmlns="http://www.w3.org/2005/Atom"><title>x</title></feed>', file, dir: thumbs, getThumbnail, makeThumbnail }), /keine verwertbaren Videos/);
    await assert.rejects(sync({ xml: '<html></html>', file, dir: thumbs }), /kein Atom/);
    assert.equal(await readFile(file, 'utf8'), before);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('Vorschaubild: mittlerer 16:9-Ausschnitt als WebP', async () => {
  const { default: sharp } = await import('sharp');
  const { processThumbnail } = await import('../scripts/youtube-sync.mjs');
  const source = await sharp({ create: { width: 480, height: 360, channels: 3, background: '#000' } }).composite([{ input: await sharp({ create: { width: 480, height: 270, channels: 3, background: '#d9906d' } }).png().toBuffer(), top: 45, left: 0 }]).jpeg().toBuffer();
  const out = await processThumbnail(source);
  const meta = await sharp(out).metadata();
  assert.equal(meta.format, 'webp');
  assert.deepEqual([meta.width, meta.height], [480, 270]);
  const { data } = await sharp(out).raw().toBuffer({ resolveWithObject: true });
  assert.ok(data[0] > 150, 'keine schwarzen Balken mehr am oberen Rand');
  await assert.rejects(processThumbnail(Buffer.from('kein bild')));
});
