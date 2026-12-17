import snapshot from '../data/youtube.json';
export type Video = { slug: string; id: string; title: string; publishedAt: string; summary: string; html: string; lang: 'de' | 'en'; thumbnail: boolean };
export const youtube = {
  title: 'AzureDevMuc',
  channel: 'https://www.youtube.com/c/AzureDevMuc',
  videos: [...(snapshot.videos as Video[])].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
};
export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
export const videoDate = (value: string) => new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' }).format(new Date(value));
