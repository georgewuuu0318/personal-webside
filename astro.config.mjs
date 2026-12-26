import { defineConfig } from 'astro/config';
import tailwind from '@tailwindcss/vite';
import { portfolioMarkdown } from './src/config/media.mjs';

const base = (process.env.PORTFOLIO_BASE || '/').replace(/\/$/, '');

export default defineConfig({
  site: process.env.PORTFOLIO_SITE || undefined,
  base: base || '/',
  markdown: { rehypePlugins: [[portfolioMarkdown, { base }]] },
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'ignore',
  vite: { plugins: [tailwind()] },
});
