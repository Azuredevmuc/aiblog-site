import type { APIRoute } from 'astro';
import { absolute, isDraftPreview } from '../lib/site';
export const GET: APIRoute = () => new Response(isDraftPreview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${absolute('sitemap.xml')}\n`, {headers:{'Content-Type':'text/plain; charset=utf-8'}});
