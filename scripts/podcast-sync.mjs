// Holt den Buzzsprout-Feed und schreibt src/data/podcast.json.
// Sicherheitsregeln: nur der feste Feed, nur https, Zeit- und Größenlimit; bei jedem Fehler oder leerem Ergebnis
// bleibt die bisherige Datei unverändert und der Lauf endet mit Fehler (kein stilles Leeren der Seite).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFeed, mergeSnapshot } from '../src/lib/podcast-feed.mjs';

export const FEED_URL = 'https://feeds.buzzsprout.com/2327274.rss';
const target = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/podcast.json');
const MAX_BYTES = 8 * 1024 * 1024;

export async function fetchFeed(url = FEED_URL) {
  if (new URL(url).protocol !== 'https:') throw new Error('Der Feed muss per https abgerufen werden.');
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000), headers: { accept: 'application/rss+xml, application/xml;q=0.9' } });
  if (!response.ok) throw new Error(`Feed-Abruf fehlgeschlagen: HTTP ${response.status}`);
  const text = await response.text();
  if (Buffer.byteLength(text) > MAX_BYTES) throw new Error('Der Feed ist größer als erlaubt.');
  return text;
}

export async function sync({ xml, file = target, now = new Date() } = {}) {
  const parsed = parseFeed(xml ?? await fetchFeed());
  if (parsed.episodes.length === 0) throw new Error('Der Feed enthält keine verwertbaren Folgen; die bisherige Datei bleibt unverändert.');
  let previous = null;
  try { previous = JSON.parse(await readFile(file, 'utf8')); } catch { /* erste Synchronisation */ }
  const next = mergeSnapshot(previous, parsed, now.toISOString());
  // Der Abrufzeitpunkt allein ist keine Änderung, sonst gäbe es täglich einen leeren PR.
  const same = previous && JSON.stringify({ ...previous, fetchedAt: '' }) === JSON.stringify({ ...next, fetchedAt: '' });
  if (same) return { changed: false, episodes: next.episodes.length, skipped: parsed.skipped };
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(next, null, 2)}\n`);
  return { changed: true, episodes: next.episodes.length, skipped: parsed.skipped };
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  try {
    const result = await sync();
    for (const line of result.skipped) console.warn(`Hinweis: ${line}`);
    console.log(result.changed ? `Podcast-Daten aktualisiert (${result.episodes} Folgen).` : `Keine Änderung (${result.episodes} Folgen).`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
