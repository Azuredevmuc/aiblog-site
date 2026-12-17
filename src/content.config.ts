import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { globSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// A new site legitimately has no approved articles. An explicit empty loader avoids
// asking the glob loader to treat that expected state as a configuration warning.
const hasArticles = globSync('**/*.md', { cwd: fileURLToPath(new URL('./content/articles/', import.meta.url)) }).length > 0;
const articles = defineCollection({
  loader: hasArticles ? glob({ pattern: '**/*.md', base: './src/content/articles' }) : async () => [],
  schema: z.object({
    title: z.string().min(1), description: z.string().min(1), author: z.literal('Ralf Richter'),
    publishedAt: z.coerce.date(), updatedAt: z.coerce.date().optional(),
    topics: z.array(z.string()).min(1), audience: z.string(), takeaway: z.string(),
    status: z.enum(['draft', 'published']),
    lang: z.enum(['de', 'en']).default('de'),
  }),
});
export const collections = { articles };
