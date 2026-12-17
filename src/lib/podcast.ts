import snapshot from '../data/podcast.json';
export type Episode = {
  slug: string; guid: string; title: string; publishedAt: string; durationSeconds: number;
  episode?: number; season?: number; audioUrl: string; sourceUrl: string; summary: string; html: string; lang: 'de' | 'en';
};
export const podcast = {
  title: 'Decode AI',
  hosts: ['Michael Plettner', 'Ralf Richter'],
  buzzsprout: 'https://www.buzzsprout.com/2327274',
  rss: 'https://feeds.buzzsprout.com/2327274.rss',
  apple: 'https://podcasts.apple.com/podcast/id1740269105',
  site: 'https://www.decodeai.de/',
  episodes: (snapshot.episodes as Episode[]).map(e => ({ ...e, summary: e.summary.replace(/^Send us Fan Mail\s*/i, '') })).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
};
export const episodeDate = (value: string) => new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' }).format(new Date(value));
export const durationLabel = (seconds: number) => {
  if (!seconds) return '';
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60);
  return h ? `${h} Std. ${m} Min.` : `${Math.max(1, m)} Min.`;
};
export const isoDuration = (seconds: number) => `PT${Math.floor(seconds / 3600)}H${Math.floor((seconds % 3600) / 60)}M${seconds % 60}S`;
