import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Fetch the 3D code alongside the page code instead of after it.
const preload3D = {
  name: 'preload-3d',
  transformIndexHtml: { order: 'post', handler: (_, { bundle }) => Object.values(bundle ?? {}).filter(c => c.type === 'chunk' && !c.isEntry)
    .map(c => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${c.fileName}` }, injectTo: 'head' })) }
};
// The stylesheet is small, so ship it inside the page and save a round trip before the first paint.
const inlineCss = {
  name: 'inline-css', enforce: 'post',
  generateBundle: { order: 'post', handler(_, bundle) {
    const html = bundle['index.html'], css = Object.values(bundle).find(f => f.fileName.endsWith('.css')); if (!html || !css) return;
    html.source = String(html.source).replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${String(css.source).replaceAll('../', './')}</style>`); delete bundle[css.fileName];
  } }
};
export default defineConfig({ plugins: [react(), preload3D, inlineCss], base: './', build: { sourcemap: true, chunkSizeWarningLimit: 1200 } });
