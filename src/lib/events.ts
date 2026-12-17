import snapshot from '../data/events.json';
import { validateEvents, dayOf, timeOf, isPast } from './events-data.mjs';
export type EventSession = { title: string; kind?: string; language?: 'de' | 'en'; abstract?: string[]; url?: string; start?: string; speakers?: string[] };
export type SiteEvent = {
  slug: string; title: string; role: 'speaker' | 'organizer'; series?: string; start: string; end?: string; language?: 'de' | 'en';
  location?: { name?: string; address?: string; city?: string; country?: string; online?: boolean; info?: string; url?: string };
  description?: string[]; organizer?: { name: string; url?: string }; links?: { label: string; url: string }[];
  summary?: string; note?: string; url: string; slides?: string; recording?: string; article?: string;
  registration?: { url: string; required?: boolean; free?: boolean; label?: string };
  sessions?: EventSession[];
};
const errors = validateEvents(snapshot);
if (errors.length) throw new Error(`src/data/events.json ist ungültig:\n- ${errors.join('\n- ')}`);
// "Heute" gilt zum Zeitpunkt des Builds (Berliner Zeit). Die Seite wird beim Release gebaut.
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
const all = snapshot.events as SiteEvent[];
export const events = {
  today,
  updatedAt: snapshot.updatedAt,
  upcoming: all.filter(e => !isPast(e, today)).sort((a, b) => a.start.localeCompare(b.start)),
  past: all.filter(e => isPast(e, today)).sort((a, b) => b.start.localeCompare(a.start)),
  all,
};
export const roleLabel = (role: SiteEvent['role']) => role === 'speaker' ? 'Speaker' : 'Veranstalter';
const fmt = (day: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', ...opts }).format(new Date(`${day}T12:00:00Z`));
export function eventDate(e: Pick<SiteEvent, 'start' | 'end'>) {
  const s = dayOf(e.start), f = e.end ? dayOf(e.end) : s;
  if (s === f) return fmt(s, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
  const sameMonth = s.slice(0, 7) === f.slice(0, 7);
  return sameMonth ? `${fmt(s, { day: 'numeric' })}.–${fmt(f, { day: 'numeric', month: 'long', year: 'numeric' })}` : `${fmt(s, { day: 'numeric', month: 'long' })} – ${fmt(f, { day: 'numeric', month: 'long', year: 'numeric' })}`;
}
export const eventTime = (e: Pick<SiteEvent, 'start' | 'end'>) => {
  const a = timeOf(e.start), b = e.end ? timeOf(e.end) : null;
  return a ? (b && dayOf(e.end!) === dayOf(e.start) ? `${a}–${b}\u00a0Uhr` : `${a}\u00a0Uhr`) : null;
};
export const placeLabel = (e: SiteEvent) => e.location ? (e.location.online ? 'Online' : [e.location.name, e.location.city].filter(Boolean).join(', ')) : '';
export const yearOf = (e: SiteEvent) => dayOf(e.start).slice(0, 4);
