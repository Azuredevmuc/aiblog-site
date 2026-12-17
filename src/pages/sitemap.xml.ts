import type { APIRoute } from 'astro';
import { visibleArticles, absolute, xml } from '../lib/site';
import { podcast } from '../lib/podcast';
export const GET: APIRoute = async () => {
 const articles = (await visibleArticles()).filter(a=>a.data.status==='published');
 const staticPaths = ['', 'artikel/', 'podcast/', 'themen/', 'ueber/'].map(path=>`<url><loc>${xml(absolute(path))}</loc></url>`);
 const articlePaths = articles.map(a=>`<url><loc>${xml(absolute(`artikel/${a.id}/`))}</loc><lastmod>${(a.data.updatedAt || a.data.publishedAt).toISOString()}</lastmod></url>`);
 const podcastPaths = podcast.episodes.map(e=>`<url><loc>${xml(absolute(`podcast/${e.slug}/`))}</loc><lastmod>${e.publishedAt}</lastmod></url>`);
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...staticPaths,...articlePaths,...podcastPaths].join('')}</urlset>`, {headers:{'Content-Type':'application/xml; charset=utf-8'}});
};
