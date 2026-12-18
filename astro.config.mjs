import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { mediaBasePlugin } from './src/lib/media.mjs';
import { designPlugin } from './src/lib/markdown-design.mjs';
import { readSiteConfig } from './src/lib/site-config.mjs';
const { site, base } = readSiteConfig();

export default defineConfig({
  site,
  base,
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  markdown: { syntaxHighlight: 'shiki', shikiConfig: { themes: { light: 'vitesse-light', dark: 'vitesse-dark' }, defaultColor: false }, processor: satteri({hastPlugins:[mediaBasePlugin(base),designPlugin()]}) },
  vite: { build: { sourcemap: false } },
});
