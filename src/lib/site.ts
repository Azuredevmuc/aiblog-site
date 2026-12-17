import { getCollection } from 'astro:content';
export const site = {
  title: 'somewhat[else]', author: 'Ralf Richter', tagline: 'A slightly different perspective.',
  description: 'A slightly different perspective. Unabhängige Notizen zu Technologie, Azure, AI, Softwarearchitektur und Ideen von Ralf Richter.',
};
export const isDraftPreview = import.meta.env.DEV && import.meta.env.PREVIEW_DRAFTS === 'true';
export const href = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
export const absolute = (path = '') => new URL(href(path), import.meta.env.SITE).href;
// Datum nach der Sprache des Inhalts: Artikel können deutsch bleiben, auch wenn die Oberfläche englisch ist.
export const date = (value: Date, lang: string = 'en') => new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' }).format(value);
export const readingMinutes = (body: string | undefined) => Math.max(1, Math.round((body ?? '').split(/\s+/).filter(Boolean).length / 200));
export const readingLabel = (minutes: number, lang: string = 'en') => lang === 'de' ? `${minutes} Min. Lesezeit` : `${minutes} min read`;
export const topicSlug = (topic: string) => topic.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'topic';
const articleSources = import.meta.glob('/src/content/articles/**/*.md');
export async function visibleArticles() {
  if (Object.keys(articleSources).length === 0) return [];
  const articles = await getCollection('articles', ({ data }) => data.status === 'published' || isDraftPreview);
  return articles.sort((a,b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf());
}
// Themen ergeben sich aus den Artikeln und sind für alle Inhaltstypen wiederverwendbar (Style Guide, Abschnitt 13).
export function topicsOf(articles: Awaited<ReturnType<typeof visibleArticles>>) {
  const map = new Map<string, { slug: string; name: string; articles: typeof articles }>();
  for (const article of articles) for (const name of article.data.topics) {
    const slug = topicSlug(name);
    const entry = map.get(slug) ?? { slug, name: name.toLowerCase(), articles: [] };
    entry.articles.push(article);
    map.set(slug, entry);
  }
  return [...map.values()].sort((a, b) => b.articles.length - a.articles.length || a.name.localeCompare(b.name));
}
export function xml(value: string) { return value.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!); }
