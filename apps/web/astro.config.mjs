import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import preloadIslands from './preload-islands.mjs';
import thirdPartyNotices from './third-party-notices.mjs';
// Every page needs these: one file instead of five requests and five preload links.
const shared = { name: 'shared', test: /[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]|[\\/]src[\\/]i18n[\\/](?:locale|controls)\.ts$/ };
export default defineConfig({
  output: 'static', integrations: [react(), preloadIslands()],
  vite: { plugins: [thirdPartyNotices()], environments: { client: { build: { rolldownOptions: { output: { codeSplitting: { groups: [shared] } } } } } } }
});
