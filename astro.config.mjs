import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://azuredevmuc.github.io',
  base: process.env.PUBLIC_BASE_PATH || '/aiblog-site',
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  markdown: { syntaxHighlight: 'shiki' },
  vite: { build: { sourcemap: false } },
});
