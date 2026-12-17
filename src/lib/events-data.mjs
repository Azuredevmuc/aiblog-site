// Prüfung der Termin-Daten (src/data/events.json). Wird beim Build und in den Tests verwendet.
// Texte sind Klartext (Astro escaped sie); Links nur https. Fehlende Angaben bleiben leer und werden nicht erfunden.
export const ROLES = ['speaker', 'organizer'];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(T([01]\d|2[0-3]):[0-5]\d)?$/;
const text = (v, max = 400) => typeof v === 'string' && v.trim() !== '' && v.length <= max;
const paragraphs = v => Array.isArray(v) && v.length > 0 && v.every(x => text(x, 900));
const https = v => { try { return new URL(v).protocol === 'https:'; } catch { return false; } };
const maybe = (v, fn) => v === undefined || fn(v);

export function validateEvents(data) {
  const errors = [];
  if (!data || !Array.isArray(data.events)) return ['events fehlt oder ist keine Liste'];
  const slugs = new Set();
  data.events.forEach((e, i) => {
    const at = `events[${i}]${e && e.slug ? ` (${e.slug})` : ''}`;
    const bad = msg => errors.push(`${at}: ${msg}`);
    if (!e || typeof e !== 'object') return bad('kein Objekt');
    if (!SLUG.test(e.slug ?? '')) bad('slug ungültig');
    else if (slugs.has(e.slug)) bad('slug doppelt'); else slugs.add(e.slug);
    if (!text(e.title, 200)) bad('title fehlt');
    if (!ROLES.includes(e.role)) bad(`role muss ${ROLES.join(' oder ')} sein`);
    if (!DATE.test(e.start ?? '')) bad('start ungültig (YYYY-MM-DD oder YYYY-MM-DDTHH:MM)');
    if (!maybe(e.end, v => DATE.test(v) && v >= e.start && v.length === (e.start ?? '').length)) bad('end ungültig, liegt vor start oder hat anderes Format als start');
    if (!maybe(e.language, v => v === 'de' || v === 'en')) bad('language muss de oder en sein');
    if (!maybe(e.series, v => text(v, 120))) bad('series ungültig');
    if (!maybe(e.summary, v => text(v, 600))) bad('summary ungültig');
    if (!maybe(e.note, v => text(v, 300))) bad('note ungültig');
    if (!maybe(e.description, paragraphs)) bad('description muss eine Liste von Absätzen sein');
    if (!maybe(e.organizer, v => v && typeof v === 'object' && text(v.name, 160) && maybe(v.url, https))) bad('organizer braucht name (und https-url)');
    if (!maybe(e.links, v => Array.isArray(v) && v.every(l => l && text(l.label, 80) && https(l.url ?? '')))) bad('links brauchen label und https-url');
    if (!https(e.url ?? '')) bad('url muss https sein');
    if (e.location !== undefined) {
      const l = e.location;
      if (!l || typeof l !== 'object' || (!l.online && !text(l.name, 160))) bad('location braucht name oder online:true');
      else {
        for (const k of ['name', 'address', 'city']) if (!maybe(l[k], v => text(v, 160))) bad(`location.${k} ungültig`);
        if (!maybe(l.info, v => text(v, 500))) bad('location.info ungültig');
        if (!maybe(l.url, https)) bad('location.url muss https sein');
      }
    }
    for (const k of ['slides', 'recording', 'article']) if (!maybe(e[k], https)) bad(`${k} muss https sein`);
    if (e.registration !== undefined && !(https(e.registration?.url ?? ''))) bad('registration.url muss https sein');
    if (e.sessions !== undefined) {
      if (!Array.isArray(e.sessions)) bad('sessions muss eine Liste sein');
      else e.sessions.forEach((s, j) => {
        if (!s || !text(s.title, 300)) bad(`sessions[${j}].title fehlt`);
        if (s && !maybe(s.url, https)) bad(`sessions[${j}].url muss https sein`);
        if (s && !maybe(s.start, v => DATE.test(v) && v.includes('T'))) bad(`sessions[${j}].start ungültig`);
        if (s && !maybe(s.abstract, paragraphs)) bad(`sessions[${j}].abstract muss eine Liste von Absätzen sein`);
        if (s && !maybe(s.kind, v => text(v, 60))) bad(`sessions[${j}].kind ungültig`);
        if (s && !maybe(s.language, v => v === 'de' || v === 'en')) bad(`sessions[${j}].language ungültig`);
        if (s && !maybe(s.speakers, v => Array.isArray(v) && v.every(x => text(x, 120)))) bad(`sessions[${j}].speakers ungültig`);
      });
    }
  });
  return errors;
}

// Datum und Uhrzeit stammen als Berliner Ortszeit aus den Daten; keine Zeitzonenumrechnung nötig.
export const dayOf = value => value.slice(0, 10);
export const timeOf = value => (value.length > 10 ? value.slice(11, 16) : null);
export const isPast = (event, today) => dayOf(event.end ?? event.start) < today;
