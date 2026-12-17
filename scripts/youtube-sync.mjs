// Holt den öffentlichen Kanal-Feed und die Vorschaubilder und schreibt src/data/youtube.json und public/videos/thumbs/*.webp.
// Sicherheitsregeln: nur der Feed des konfigurierten Kanals, nur https, Zeit- und Größenlimits, Bilder nur von i.ytimg.com und nur JPEG;
// bei jedem Fehler oder leerem Ergebnis bleibt der bisherige Stand unverändert und der Lauf endet mit Fehler.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFeed, mergeSnapshot, CHANNEL_ID, VIDEO_ID } from '../src/lib/youtube-feed.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, 'src/data/youtube.json');
const thumbDir = path.join(root, 'public/videos/thumbs');
const MAX_FEED = 4 * 1024 * 1024, MAX_IMAGE = 1024 * 1024;
const exists = (file) => access(file).then(() => true, () => false);

export const feedUrl = (channelId) => {
  if (!CHANNEL_ID.test(channelId ?? '')) throw new Error('YOUTUBE_CHANNEL_ID fehlt oder ist ungültig (erwartet: UC und 22 Zeichen).');
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
};
async function get(url, limit, accept) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000), headers: { accept } });
  if (!response.ok) throw new Error(`Abruf fehlgeschlagen (HTTP ${response.status}): ${new URL(url).hostname}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > limit) throw new Error('Die Antwort ist größer als erlaubt.');
  return { bytes, type: response.headers.get('content-type') ?? '' };
}
export async function fetchThumbnail(id) {
  if (!VIDEO_ID.test(id)) throw new Error('Ungültige Video-ID.');
  const { bytes, type } = await get(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, MAX_IMAGE, 'image/jpeg');
  if (!/^image\/jpeg/i.test(type)) throw new Error('Das Vorschaubild ist kein JPEG.');
  return bytes;
}
// hqdefault ist 480x360 mit schwarzen Balken oben und unten; der mittlere 16:9-Ausschnitt wird als WebP gespeichert.
export async function processThumbnail(bytes) {
  const { default: sharp } = await import('sharp');
  const meta = await sharp(bytes).metadata();
  if (meta.format !== 'jpeg' || !meta.width || !meta.height) throw new Error('Unerwartetes Bildformat.');
  const height = Math.round(meta.width * 9 / 16);
  const top = Math.max(0, Math.round((meta.height - height) / 2));
  return sharp(bytes).extract({ left: 0, top, width: meta.width, height: Math.min(height, meta.height - top) }).resize({ width: 480, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
}

export async function sync({ xml, file = target, dir = thumbDir, now = new Date(), channelId = process.env.YOUTUBE_CHANNEL_ID, getThumbnail = fetchThumbnail, makeThumbnail = processThumbnail } = {}) {
  const parsed = parseFeed(xml ?? (await get(feedUrl(channelId), MAX_FEED, 'application/atom+xml, application/xml;q=0.9')).bytes.toString('utf8'));
  if (parsed.videos.length === 0) throw new Error('Der Feed enthält keine verwertbaren Videos; der bisherige Stand bleibt unverändert.');
  let previous = null;
  try { previous = JSON.parse(await readFile(file, 'utf8')); } catch { /* erste Synchronisation */ }
  const next = mergeSnapshot(previous, parsed, now.toISOString());
  const warnings = [...parsed.skipped];
  await mkdir(dir, { recursive: true });
  let newThumbs = 0;
  for (const video of next.videos) {
    const out = path.join(dir, `${video.id}.webp`);
    if (await exists(out)) { video.thumbnail = true; continue; }
    try { await writeFile(out, await makeThumbnail(await getThumbnail(video.id))); video.thumbnail = true; newThumbs++; }
    catch (error) { video.thumbnail = false; warnings.push(`Vorschaubild für ${video.id} fehlt: ${error.message}`); }
  }
  const same = previous && JSON.stringify({ ...previous, fetchedAt: '' }) === JSON.stringify({ ...next, fetchedAt: '' });
  if (!same) { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, `${JSON.stringify(next, null, 2)}\n`); }
  return { changed: !same || newThumbs > 0, videos: next.videos.length, newThumbs, skipped: warnings };
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file://').href) {
  try {
    const result = await sync();
    for (const line of result.skipped) console.warn(`Hinweis: ${line}`);
    console.log(result.changed ? `Videodaten aktualisiert (${result.videos} Videos, ${result.newThumbs} neue Vorschaubilder).` : `Keine Änderung (${result.videos} Videos).`);
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
