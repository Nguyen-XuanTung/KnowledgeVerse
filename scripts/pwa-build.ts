import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const REQUIRED_PUBLIC = [
  'manifest.webmanifest',
  'theme-init.js',
  'fonts/fonts.css',
  'icons/logo.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'content/v2/index.json',
  'content/v2/anthologies.json',
];
const BUILD_MARKER = '/* __KV_BUILD__ */ null';

// Keep the worker and its cache key tied to the files actually shipped by this build.
export function pwaBuild(): Plugin {
  let publicDir: string;
  return {
    name: 'knowledgeverse-pwa',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle(_options, bundle) {
      const worker = readFileSync(join(publicDir, 'sw.js'), 'utf8');
      if (!worker.includes(BUILD_MARKER)) throw new Error('Missing KnowledgeVerse PWA build marker.');
      const hash = createHash('sha256').update(worker);
      const files: string[] = [];
      const add = (url: string, source: string | Uint8Array) => {
        files.push(url);
        hash.update(url).update('\0').update(source);
      };
      const fontCss = readFileSync(join(publicDir, 'fonts/fonts.css'), 'utf8');
      const fonts = readdirSync(join(publicDir, 'fonts'))
        .filter((name) => name.endsWith('.woff2') && fontCss.includes(name))
        .map((name) => `fonts/${name}`);
      for (const file of [...REQUIRED_PUBLIC, ...fonts].sort()) {
        add(`/${file}`, readFileSync(join(publicDir, file)));
      }
      for (const fileName of Object.keys(bundle).sort()) {
        const output = bundle[fileName];
        if (!output) continue;
        if (output.type === 'chunk') add(`/${fileName}`, output.code);
        else if (fileName === 'index.html') add('/', output.source);
        else if (/\.(js|css|woff2)$/.test(fileName)) add(`/${fileName}`, output.source);
      }
      if (!files.includes('/')) throw new Error('No HTML entry for KnowledgeVerse PWA.');
      const entry = Object.values(bundle).find((output) => output.type === 'chunk' && output.isEntry);
      if (!entry) throw new Error('No JavaScript entry for KnowledgeVerse PWA.');
      const build = { id: hash.digest('hex').slice(0, 20), main: `/${entry.fileName}`, files };
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker.replace(BUILD_MARKER, JSON.stringify(build)) });
    },
  };
}
