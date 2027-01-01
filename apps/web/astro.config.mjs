import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import preloadIslands from './preload-islands.mjs';
import thirdPartyNotices from './third-party-notices.mjs';
// Scripts that pages share, joined by who needs them: fewer requests and preload links, and the number of files has a limit.
const src = files => new RegExp(String.raw`[\\/]apps[\\/]web[\\/]src[\\/](?:${files.replaceAll('/', String.raw`[\\/]`)})\.tsx?$`);
const groups = [
  // Every page.
  { name: 'shared', priority: 4, test: /[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]|[\\/]@astrojs[\\/]react[\\/]dist[\\/]client|[\\/]src[\\/]i18n[\\/](?:locale|controls)\.ts$|[\\/]src[\\/]lib[\\/]step-back\.ts$|[\\/]src[\\/]lib[\\/]language-link\.ts$|vite[\\/]preload-helper/ },
  // What this browser keeps, as far as pages without the engine read it. A group takes along what its files import, so nothing here may import the engine.
  { name: 'reader', priority: 2, test: src('lib/(?:stored-progress|bookmark-list|recent)|i18n/storage|components/(?:useBookmarks|site/unfinished|site/resume)') },
  // The search and its data.
  { name: 'find', priority: 3, test: /[\\/]apps[\\/]web[\\/]src[\\/](?:lib[\\/]data-client|components[\\/]useDiscoverySearch)\.ts$|[\\/]packages[\\/]search[\\/]src[\\/](?:query|locale|metadata|taxonomy)\b/ },
  // The engine with the saved session: only pages that show or change progress.
  { name: 'session', priority: 1, test: /[\\/]packages[\\/]workflow-core[\\/]src[\\/]|[\\/]apps[\\/]web[\\/]src[\\/](?:lib[\\/]progress|components[\\/]home[\\/]find-latest)\.ts$/ },
  // Parts of the design system and words that more than one interactive part uses. A text field comes with the button that copies an address: no other page has one.
  { name: 'parts', priority: 1, minShareCount: 2, test: /[\\/]packages[\\/]design-system[\\/]src[\\/](?!primitives[\\/](?:text-field|confirm-dialog)\.|cartography[\\/])|[\\/]src[\\/]i18n[\\/](?:search|site)\.ts$/ },
  // Drawings of a session: My workflows and the home page load them only for a reader with progress.
  { name: 'map', priority: 1, minShareCount: 2, test: /[\\/]packages[\\/](?:diagram[\\/]src|design-system[\\/]src[\\/]cartography)[\\/]/ },
  // What else only a workflow and My workflows use, as questions before something is lost. Other pages must not carry it.
  { name: 'work', priority: 0, minShareCount: 2, test: /[\\/]packages[\\/](?:diagram|design-system)[\\/]src[\\/]/ }
];
export default defineConfig({
  output: 'static',
  // Style sheets stay files: a page packs them together, and its limit counts what stands in the HTML as well (ADR-025).
  build: { inlineStylesheets: 'never' },
  integrations: [react(), preloadIslands()],
  // Pictures stay files: the security policy allows those of the site and no data: addresses.
  vite: { build: { assetsInlineLimit: file => file.endsWith('.svg') ? false : undefined }, plugins: [thirdPartyNotices()], environments: { client: { build: { rolldownOptions: { output: { codeSplitting: { groups } } } } } } }
});
