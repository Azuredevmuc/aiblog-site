import type { APIRoute } from 'astro';
import { visibleArticles, absolute, site, xml } from '../lib/site';
export const GET: APIRoute = async () => {
 const articles = (await visibleArticles()).filter(a=>a.data.status==='published');
 const items = articles.map(a=>`<item><title>${xml(a.data.title)}</title><link>${xml(absolute(`artikel/${a.id}/`))}</link><guid isPermaLink="true">${xml(absolute(`artikel/${a.id}/`))}</guid><pubDate>${a.data.publishedAt.toUTCString()}</pubDate><description>${xml(a.data.description)}</description><dc:creator>${xml(a.data.author)}</dc:creator></item>`).join('');
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>${xml(site.title)}</title><link>${xml(absolute())}</link><description>${xml(site.description)}</description><language>de</language>${items}</channel></rss>`,{headers:{'Content-Type':'application/rss+xml; charset=utf-8'}});
};
