import type { APIRoute } from 'astro';
import { visibleArticles, absolute } from '../../lib/site';
export async function getStaticPaths() { return (await visibleArticles()).map(article => ({ params: { id: article.id }, props: { article } })); }
export const GET: APIRoute = ({ props }) => {
 const { article } = props; const d = article.data;
 const text = `# ${d.title}\n\n${d.description}\n\nAutor: ${d.author}\nDatum: ${d.publishedAt.toISOString()}\n${d.updatedAt ? `Aktualisiert: ${d.updatedAt.toISOString()}\n` : ''}Kanonische Quelle: ${absolute(`artikel/${article.id}/`)}\nStatus: ${d.status === 'published' ? 'Veröffentlicht' : 'Entwurf – nicht freigegeben'}\n\n## Das nimmst du mit\n\n${d.takeaway}\n\n${article.body}\n`;
 return new Response(text, {headers:{'Content-Type':'text/markdown; charset=utf-8'}});
};
