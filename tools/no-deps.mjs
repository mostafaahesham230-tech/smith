#!/usr/bin/env node
/* The site ships plain files: no bundler, no framework, no npm packages.
   This fails if a dependency ever appears, so the dependency surface stays empty
   and the dependency review / Dependabot / audit gates have nothing to miss. */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}), ...(pkg.optionalDependencies || {}), ...(pkg.peerDependencies || {}) };
const names = Object.keys(deps);
let bad = 0;

if (names.length) { console.log('FAIL npm dependencies present: ' + names.join(', ')); bad++; }
else console.log('ok   package.json declares no dependencies');

for (const p of ['node_modules', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']) {
  if (existsSync(resolve(root, p))) { console.log('FAIL ' + p + ' exists'); bad++; }
  else console.log('ok   no ' + p);
}

if (bad) process.exit(1);
console.log('nothing third-party ships: the dependency surface is empty');
