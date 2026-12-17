import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { mediaBasePlugin } from './src/lib/media.mjs';
import { designPlugin } from './src/lib/markdown-design.mjs';
const base=process.env.PUBLIC_BASE_PATH || '/aiblog-site';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://azuredevmuc.github.io',
  base,
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  markdown: { syntaxHighlight: 'shiki', shikiConfig: { themes: { light: 'vitesse-light', dark: 'vitesse-dark' }, defaultColor: false }, processor: satteri({hastPlugins:[mediaBasePlugin(base),designPlugin()]}) },
  vite: { build: { sourcemap: false } },
});
