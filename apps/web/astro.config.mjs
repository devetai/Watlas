import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import preloadIslands from './preload-islands.mjs';
import thirdPartyNotices from './third-party-notices.mjs';
// Scripts that pages share, joined by who needs them: fewer requests and preload links, and the number of files has a limit.
const src = files => new RegExp(String.raw`[\\/]apps[\\/]web[\\/]src[\\/](?:${files.replaceAll('/', String.raw`[\\/]`)})\.tsx?$`);
const groups = [
  // Every page.
  { name: 'shared', priority: 4, test: /[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]|[\\/]@astrojs[\\/]react[\\/]dist[\\/]client|[\\/]src[\\/]i18n[\\/](?:locale|controls)\.ts$|[\\/]src[\\/]lib[\\/]language-link\.ts$/ },
  // What this browser keeps, as far as pages without the engine read it. A group takes along what its files import, so nothing here may import the engine.
  { name: 'reader', priority: 2, test: src('lib/(?:stored-progress|bookmark-list|recent)|i18n/storage|components/site/(?:unfinished|resume)') },
  // The search and its data.
  { name: 'find', priority: 3, test: src('lib/data-client|components/useDiscoverySearch') },
  // Parts of the design system and words that more than one interactive part uses.
  { name: 'parts', priority: 1, minShareCount: 2, test: /[\\/]packages[\\/]design-system[\\/]src[\\/]|[\\/]src[\\/]i18n[\\/](?:search|site)\.ts$/ }
];
export default defineConfig({
  output: 'static',
  // Style sheets stay files: a page packs them together, and its limit counts what stands in the HTML as well (ADR-025).
  build: { inlineStylesheets: 'never' },
  integrations: [react(), preloadIslands()],
  vite: { plugins: [thirdPartyNotices()], environments: { client: { build: { rolldownOptions: { output: { codeSplitting: { groups } } } } } } }
});
