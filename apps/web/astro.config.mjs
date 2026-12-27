import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import preloadIslands from './preload-islands.mjs';
export default defineConfig({ output: 'static', integrations: [react(), preloadIslands()] });
