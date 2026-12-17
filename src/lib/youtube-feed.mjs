// Liest den öffentlichen YouTube-Kanal-Feed (Atom) in ein festes, geprüftes Format. Reine Funktionen ohne Netzwerk.
import { tagText, decodeEntities, slugify, guessLanguage } from './podcast-feed.mjs';

export const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
export const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const escapeText = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (text) => escapeText(text).replace(/"/g, '&quot;');

// Beschreibung (reiner Text) -> sicheres HTML: Absätze, Zeilenumbrüche und https-Links, sonst nichts.
export function descriptionToHtml(text) {
  const clean = text.replace(/\r\n?/g, '\n').slice(0, 6000).trim();
  if (!clean) return '';
  const linkify = (line) => {
    let out = '', last = 0;
    for (const m of line.matchAll(/https?:\/\/[^\s<>"']+/g)) {
      let url = m[0], trailing = '';
      while (/[.,;:!?)\]]$/.test(url)) { trailing = url.slice(-1) + trailing; url = url.slice(0, -1); }
      let safe = '';
      try { const u = new URL(url); if (u.protocol === 'https:' || u.protocol === 'http:') safe = u.href; } catch { /* kein gültiger Link */ }
      out += escapeText(line.slice(last, m.index));
      out += safe ? `<a href="${escapeAttr(safe)}" rel="noopener noreferrer">${escapeText(url)}</a>${escapeText(trailing)}` : escapeText(m[0]);
      last = m.index + m[0].length;
    }
    return out + escapeText(line.slice(last));
  };
  return clean.split(/\n{2,}/).map(par => `<p>${par.split('\n').map(linkify).join('<br>')}</p>`).join('');
}
const summaryOf = (text) => { const flat = text.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim(); return flat.length > 220 ? `${flat.slice(0, 217).replace(/\s+\S*$/, '')}…` : flat; };

export function parseFeed(xml) {
  if (!/<feed[\s>]/i.test(xml)) throw new Error('Der Feed ist kein Atom-Dokument.');
  const firstEntry = xml.search(/<entry[\s>]/i);
  const head = firstEntry === -1 ? xml : xml.slice(0, firstEntry);
  const channel = { title: tagText(head, 'title') };
  const videos = [], skipped = [];
  for (const [, entry] of xml.matchAll(/<entry[\s>]([\s\S]*?)<\/entry>/gi)) {
    const id = tagText(entry, 'yt:videoId');
    const title = tagText(entry, 'title');
    const published = new Date(tagText(entry, 'published'));
    if (!VIDEO_ID.test(id) || !title || Number.isNaN(published.valueOf())) { skipped.push(`Eintrag ohne gültige Video-ID, Titel oder Datum: ${title || id || '(leer)'}`); continue; }
    const description = decodeEntities(tagText(entry, 'media:description'));
    videos.push({ id, title, publishedAt: published.toISOString(), summary: summaryOf(description), html: descriptionToHtml(description), lang: guessLanguage(`${title} ${description}`), thumbnail: false });
  }
  return { channel, videos, skipped };
}

// Der Feed zeigt nur die neuesten Videos. Bereits bekannte Videos bleiben deshalb erhalten und behalten ihre Adresse.
export function mergeSnapshot(previous, parsed, fetchedAt) {
  const known = new Map((previous?.videos ?? []).map(v => [v.id, v]));
  const incoming = new Map(parsed.videos.map(v => [v.id, v]));
  const used = new Set((previous?.videos ?? []).map(v => v.slug));
  const merged = [];
  for (const old of known.values()) merged.push(incoming.has(old.id) ? { ...old, ...incoming.get(old.id), slug: old.slug, thumbnail: old.thumbnail } : old);
  for (const v of incoming.values()) {
    if (known.has(v.id)) continue;
    const base = slugify(v.title) || `video-${v.id.toLowerCase()}`;
    let slug = base, n = 2;
    while (used.has(slug)) slug = `${base}-${n++}`;
    used.add(slug);
    merged.push({ slug, ...v });
  }
  merged.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  return { channel: parsed.channel, fetchedAt, videos: merged.map(({ slug, ...rest }) => ({ slug, ...rest })) };
}
