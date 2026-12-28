import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import preloadIslands from './preload-islands.mjs';
import thirdPartyNotices from './third-party-notices.mjs';
export default defineConfig({ output: 'static', integrations: [react(), preloadIslands()], vite: { plugins: [thirdPartyNotices()] } });
