// Liest den öffentlichen Podcast-Feed (Buzzsprout) in ein festes, geprüftes Format.
// Reine Funktionen ohne Netzwerk: Abruf und Dateizugriff liegen in scripts/podcast-sync.mjs.
const AUDIO_HOSTS = ['buzzsprout.com'];
const LINK_PROTOCOLS = new Set(['https:', 'http:']);
const ALLOWED_TAGS = new Set(['p', 'br', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a', 'h3', 'h4', 'blockquote', 'code']);

export function decodeEntities(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => safeChar(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => safeChar(Number(dec)))
    .replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
const safeChar = (code) => (Number.isInteger(code) && code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)) ? String.fromCodePoint(code) : '';

// Inhalt eines Elements; CDATA bleibt unverändert, normaler Text wird entschlüsselt.
export function tagText(xml, name) {
  const match = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(xml);
  if (!match) return '';
  const raw = match[1].trim();
  const cdata = /^<!\[CDATA\[([\s\S]*)\]\]>$/.exec(raw);
  return cdata ? cdata[1].trim() : decodeEntities(raw);
}
export function tagAttr(xml, name, attr) {
  const tag = new RegExp(`<${name}(\\s[^>]*)?/?>`, 'i').exec(xml);
  if (!tag) return '';
  const value = new RegExp(`\\s${attr}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag[1] ?? '');
  return value ? decodeEntities(value[2] ?? value[3] ?? '') : '';
}

export function isAllowedAudioUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && AUDIO_HOSTS.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch { return false; }
}
const safeLink = (value) => { try { const url = new URL(value); return LINK_PROTOCOLS.has(url.protocol) ? url.href : ''; } catch { return ''; } };
const escapeText = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (text) => escapeText(text).replace(/"/g, '&quot;');

// Erlaubt nur eine kleine Menge an Tags ohne Attribute (außer href bei Links). Alles andere wird zu Text oder entfernt.
export function sanitizeHtml(input) {
  const withoutBlocks = input.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|iframe|object|embed|form|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '');
  let out = '';
  let last = 0;
  const tag = /<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let m;
  while ((m = tag.exec(withoutBlocks))) {
    out += escapeText(decodeEntities(withoutBlocks.slice(last, m.index)));
    last = tag.lastIndex;
    const closing = m[1] === '/';
    const name = m[2].toLowerCase();
    if (!ALLOWED_TAGS.has(name)) continue;
    if (closing) { out += name === 'br' ? '' : `</${name}>`; continue; }
    if (name === 'a') {
      const href = /\shref\s*=\s*("([^"]*)"|'([^']*)')/i.exec(m[3]);
      const safe = href ? safeLink(decodeEntities(href[2] ?? href[3] ?? '')) : '';
      out += safe ? `<a href="${escapeAttr(safe)}" rel="noopener noreferrer">` : '<a>';
    } else out += `<${name}>`;
  }
  out += escapeText(decodeEntities(withoutBlocks.slice(last)));
  // Ungeschlossene Tags schließen, damit eine Folge nie das Seitenlayout bricht.
  const stack = [];
  for (const t of out.matchAll(/<(\/?)([a-z0-9]+)>|<a href="[^"]*" rel="noopener noreferrer">/g)) {
    if (t[0].startsWith('<a ')) { stack.push('a'); continue; }
    if (t[2] === 'br') continue;
    if (t[1]) { const i = stack.lastIndexOf(t[2]); if (i >= 0) stack.splice(i, 1); } else stack.push(t[2]);
  }
  return (out + stack.reverse().map(n => `</${n}>`).join('')).trim();
}
export const plainText = (html) => decodeEntities(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

export function parseDuration(value) {
  if (!value) return 0;
  if (/^\d+$/.test(value.trim())) return Number(value);
  const parts = value.trim().split(':').map(Number);
  if (parts.some(n => !Number.isFinite(n)) || parts.length > 3) return 0;
  return parts.reduce((total, n) => total * 60 + n, 0);
}
export const slugify = (text) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/g, '');
// Einfache Sprachvermutung für Titel und Beschreibung. Sie dient nur dem lang-Attribut, nicht der Darstellung.
export function guessLanguage(text) {
  const words = text.toLowerCase().match(/[a-zäöüß]+/g) ?? [];
  const de = new Set(['und', 'der', 'die', 'das', 'nicht', 'ist', 'wir', 'mit', 'für', 'von', 'wie', 'wird', 'auch', 'ein', 'eine', 'zu', 'im', 'den', 'dem', 'auf', 'was', 'aus']);
  const en = new Set(['and', 'the', 'is', 'we', 'with', 'for', 'of', 'how', 'will', 'also', 'a', 'to', 'in', 'on', 'what', 'from', 'this', 'that', 'are']);
  let d = 0, e = 0;
  for (const w of words) { if (de.has(w)) d++; if (en.has(w)) e++; }
  return d >= e ? 'de' : 'en';
}

export function parseFeed(xml) {
  if (!/<rss[\s>]/i.test(xml) || !/<channel[\s>]/i.test(xml)) throw new Error('Der Feed ist kein RSS-Dokument.');
  const channelHead = xml.slice(0, xml.search(/<item[\s>]/i) === -1 ? xml.length : xml.search(/<item[\s>]/i));
  const show = {
    title: tagText(channelHead, 'title'),
    description: plainText(sanitizeHtml(tagText(channelHead, 'description'))),
    link: safeLink(tagText(channelHead, 'link')),
  };
  const episodes = [];
  const skipped = [];
  for (const [, item] of xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)) {
    const title = tagText(item, 'title');
    const guid = tagText(item, 'guid');
    const audioUrl = tagAttr(item, 'enclosure', 'url');
    const published = new Date(tagText(item, 'pubDate'));
    if (!title || !guid || Number.isNaN(published.valueOf())) { skipped.push(`Folge ohne Titel, guid oder Datum: ${title || guid || '(leer)'}`); continue; }
    let html = sanitizeHtml(tagText(item, 'content:encoded') || tagText(item, 'description'));
    if (html && !/^<(p|ul|ol|h3|h4|blockquote)>/.test(html)) html = `<p>${html}</p>`;
    const episodeNumber = Number.parseInt(tagText(item, 'itunes:episode'), 10);
    const season = Number.parseInt(tagText(item, 'itunes:season'), 10);
    const description = plainText(html).replace(/^Send us Fan Mail\s*/i, '');
    episodes.push({
      guid,
      title,
      publishedAt: published.toISOString(),
      durationSeconds: parseDuration(tagText(item, 'itunes:duration')),
      ...(Number.isInteger(episodeNumber) ? { episode: episodeNumber } : {}),
      ...(Number.isInteger(season) ? { season } : {}),
      audioUrl: isAllowedAudioUrl(audioUrl) ? audioUrl : '',
      sourceUrl: safeLink(tagText(item, 'link')),
      summary: description.length > 220 ? `${description.slice(0, 217).replace(/\s+\S*$/, '')}…` : description,
      html,
      lang: guessLanguage(`${title} ${description}`),
    });
    if (audioUrl && !isAllowedAudioUrl(audioUrl)) skipped.push(`Audio-Adresse nicht erlaubt (nur https auf buzzsprout.com): ${title}`);
  }
  return { show, episodes, skipped };
}

// Bestehende Folgen behalten ihre Adresse, auch wenn der Titel später geändert wird.
export function mergeSnapshot(previous, parsed, fetchedAt) {
  const known = new Map((previous?.episodes ?? []).map(e => [e.guid, e]));
  const used = new Set((previous?.episodes ?? []).map(e => e.slug));
  const episodes = parsed.episodes.map(e => {
    let slug = known.get(e.guid)?.slug;
    if (!slug) {
      const base = slugify(e.title) || `folge-${e.episode ?? 'neu'}`;
      slug = base; let n = 2;
      while (used.has(slug)) slug = `${base}-${n++}`;
      used.add(slug);
    }
    return { slug, ...e };
  }).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.guid.localeCompare(b.guid));
  return { show: parsed.show, fetchedAt, episodes };
}
