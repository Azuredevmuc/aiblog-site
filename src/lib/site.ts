import { getCollection } from 'astro:content';
export const site = {
  title: 'AI in Wirkung', author: 'Ralf Richter',
  description: 'AI in Unternehmen wirksam machen. Perspektiven auf Strategie, Change, Azure, Foundry und DevOps von Ralf Richter.',
};
export const isDraftPreview = import.meta.env.DEV && import.meta.env.PREVIEW_DRAFTS === 'true';
export const href = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
export const absolute = (path = '') => new URL(href(path), import.meta.env.SITE).href;
export const date = (value: Date) => new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' }).format(value);
const articleSources = import.meta.glob('/src/content/articles/**/*.md');
export async function visibleArticles() {
  if (Object.keys(articleSources).length === 0) return [];
  const articles = await getCollection('articles', ({ data }) => data.status === 'published' || isDraftPreview);
  return articles.sort((a,b) => b.data.publishedAt.valueOf() - a.data.publishedAt.valueOf());
}
export const topicGroups = [
  { id: 'entscheiden', name: 'Entscheiden & ausrichten', label: 'Strategie', text: 'Was lohnt sich? Welche Entscheidung bringt uns weiter – auch wenn noch nicht alles feststeht?', tags: ['Strategie', 'Entscheidungen'] },
  { id: 'veraendern', name: 'Verändern & befähigen', label: 'Change', text: 'Wie wird aus einem verfügbaren Werkzeug ein wirksamer Teil der täglichen Arbeit?', tags: ['Change', 'Wirkung'] },
  { id: 'bauen', name: 'Bauen & betreiben', label: 'Technologie', text: 'Wie tragen Azure, Foundry und DevOps eine Lösung vom ersten Versuch in den Betrieb?', tags: ['Azure', 'Foundry', 'DevOps'] },
];
export function xml(value: string) { return value.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!); }
