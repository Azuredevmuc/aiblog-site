import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { mediaBasePlugin } from './src/lib/media.mjs';
const base=process.env.PUBLIC_BASE_PATH || '/aiblog-site';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://azuredevmuc.github.io',
  base,
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  markdown: { syntaxHighlight: 'shiki', processor: satteri({hastPlugins:[mediaBasePlugin(base)]}) },
  vite: { build: { sourcemap: false } },
});
