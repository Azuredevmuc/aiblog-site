import type { APIRoute } from 'astro';
import { visibleArticles, absolute, xml } from '../lib/site';
import { podcast } from '../lib/podcast';
import { youtube } from '../lib/videos';
import { events } from '../lib/events';
export const GET: APIRoute = async () => {
 const articles = (await visibleArticles()).filter(a=>a.data.status==='published');
 const staticPaths = ['', 'artikel/', 'podcast/', 'videos/', 'termine/', 'themen/', 'ueber/'].map(path=>`<url><loc>${xml(absolute(path))}</loc></url>`);
 const articlePaths = articles.map(a=>`<url><loc>${xml(absolute(`artikel/${a.id}/`))}</loc><lastmod>${(a.data.updatedAt || a.data.publishedAt).toISOString()}</lastmod></url>`);
 const podcastPaths = podcast.episodes.map(e=>`<url><loc>${xml(absolute(`podcast/${e.slug}/`))}</loc><lastmod>${e.publishedAt}</lastmod></url>`);
 const videoPaths = youtube.videos.map(v=>`<url><loc>${xml(absolute(`videos/${v.slug}/`))}</loc><lastmod>${v.publishedAt}</lastmod></url>`);
 const eventPaths = events.all.map(e=>`<url><loc>${xml(absolute(`termine/${e.slug}/`))}</loc></url>`);
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...staticPaths,...articlePaths,...podcastPaths,...videoPaths,...eventPaths].join('')}</urlset>`, {headers:{'Content-Type':'application/xml; charset=utf-8'}});
};
