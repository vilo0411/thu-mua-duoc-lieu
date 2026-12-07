import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {contentIndexPlugin} from './scripts/vite-plugin-content-index';

export default defineConfig(() => {
  return {
    // Served from the custom domain https://duoclieu.nguyenvietloc.com/ (root).
    // base '/' cả khi build lẫn dev — canonical/sitemap/basename đều khớp origin.
    base: '/',
    plugins: [react(), tailwindcss(), contentIndexPlugin(path.resolve(__dirname, 'content'))],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
