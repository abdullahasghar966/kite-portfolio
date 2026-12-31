import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Fetch the 3D code alongside the page code instead of after it.
const preload3D = {
  name: 'preload-3d',
  transformIndexHtml: { order: 'post', handler: (_, { bundle }) => Object.values(bundle ?? {}).filter(c => c.type === 'chunk' && !c.isEntry)
    .map(c => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${c.fileName}` }, injectTo: 'head' })) }
};
export default defineConfig({ plugins: [react(), preload3D], base: './', build: { chunkSizeWarningLimit: 1200 } });
