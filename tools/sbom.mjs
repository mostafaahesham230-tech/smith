#!/usr/bin/env node
/* CycloneDX 1.5 inventory of every file the site serves, with SHA-256 hashes.
   The site has no npm dependencies, so this records the bytes that are actually
   published: pages, scripts, styles, fonts and photos. */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'docs');
const out = process.argv[2] || 'sbom.files.cyclonedx.json';
const skipDirs = new Set(['.git', 'node_modules']);
const skipFiles = new Set([out, 'sbom.files.cyclonedx.json', 'sbom.dependencies.cyclonedx.json']);
const media = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain', '.md': 'text/markdown',
};

const components = [];
(function walk(dir) {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const d of entries) {
    const name = d.name;
    const full = join(dir, name);
    const rel = relative(root, full);
    if (skipFiles.has(rel)) continue;
    if (d.isDirectory()) { if (!skipDirs.has(name)) walk(full); continue; }
    const bytes = readFileSync(full);
    components.push({
      type: 'file',
      'bom-ref': rel,
      name: rel,
      version: createHash('sha256').update(bytes).digest('hex').slice(0, 12),
      hashes: [{ alg: 'SHA-256', content: createHash('sha256').update(bytes).digest('hex') }],
      properties: [
        { name: 'size:bytes', value: String(bytes.length) },
        { name: 'media:type', value: media[extname(name).toLowerCase()] || 'application/octet-stream' },
      ],
    });
  }
})(root);

const bom = {
  bomFormat: 'CycloneDX',
  specVersion: '1.5',
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    tools: [{ vendor: 'the-smith-site', name: 'tools/sbom.mjs', version: '1.0.0' }],
    component: { type: 'application', name: 'the-smith-site', version: '3.0.0' },
    properties: [
      { name: 'npm:dependencies', value: 'none' },
      { name: 'files:count', value: String(components.length) },
    ],
  },
  components,
};
/* the report belongs in the repo root, never inside the served folder */
writeFileSync(resolve(process.cwd(), out), JSON.stringify(bom, null, 2) + '\n');
console.log('wrote ' + out + ' with ' + components.length + ' file components');
