import type { APIRoute } from 'astro';
import { renderShareImage } from '../../lib/share-image.mjs';
import { visibleArticles, date } from '../../lib/site';
import { podcast, episodeDate } from '../../lib/podcast';
import { youtube, videoDate } from '../../lib/videos';
import { events, eventDate, placeLabel, roleLabel } from '../../lib/events';

type Card = Parameters<typeof renderShareImage>[0];
const cards = new Map<string, Card>();
cards.set('default', { title: 'A slightly different perspective.', accentWords: 2, meta: ['Ralf Richter · Azure, AI und Softwarearchitektur', 'Podcast, Videos, Artikel'], portrait: true });

export async function getStaticPaths() {
  for (const a of await visibleArticles()) {
    const d = a.data;
    cards.set(`artikel/${a.id}`, { tag: `${d.lang === 'de' ? 'Artikel' : 'Article'} · ${d.topics.slice(0, 2).join(' · ')}`, title: d.title, meta: [`${d.author} · ${date(d.publishedAt, d.lang)}`], portrait: true });
  }
  for (const e of podcast.episodes) {
    cards.set(`podcast/${e.slug}`, { tag: `Podcast${e.episode ? ` · Folge ${String(e.episode).padStart(3, '0')}` : ''}`, title: e.title, meta: ['Decode AI · Michael Plettner und Ralf Richter', episodeDate(e.publishedAt)] });
  }
  for (const v of youtube.videos) {
    cards.set(`videos/${v.slug}`, { tag: 'Video', title: v.title, meta: ['AzureDevMuc auf YouTube', videoDate(v.publishedAt)] });
  }
  for (const e of events.all) {
    const first = e.sessions?.[0]?.title;
    cards.set(`termine/${e.slug}`, { tag: `${roleLabel(e.role)} · ${eventDate(e)}`, title: e.title, meta: [...(first && e.role === 'speaker' ? [first] : []), ...(e.series ? [e.series] : []), placeLabel(e)].filter(Boolean) });
  }
  return [...cards.keys()].map(card => ({ params: { card } }));
}

export const GET: APIRoute = async ({ params }) => {
  const card = cards.get(params.card as string);
  if (!card) return new Response('Not found', { status: 404 });
  // Fußzeile aus der konfigurierten Adresse (site.config.json), z. B. „somewhatelse.de“.
  const footer = new URL(import.meta.env.BASE_URL, import.meta.env.SITE).href.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return new Response(new Uint8Array(await renderShareImage({ ...card, footer })), { headers: { 'Content-Type': 'image/png' } });
};
