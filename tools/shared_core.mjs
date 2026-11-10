#!/usr/bin/env node
// SC01: deterministic, data-only Web -> World catalogue. Never import/evaluate Web code.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const COLUMNS = ['id','species','name','diet','role','skill','ability','rarity'];
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const CATALOG = 'shared/core/catalog.v1.json';
export const PAYLOAD = 'scripts/shared_core/catalog_payload.gd';
const SOURCE_PATH = 'web/src/game.js';
const exact = (value, keys) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).sort().join('|') === [...keys].sort().join('|');
const requireThat = (condition, message) => { if (!condition) throw new Error(message); };
const printable = value => typeof value === 'string' && value.trim().length > 0
  && value.length <= 120 && !/[\u0000-\u001f\u007f]/.test(value);

export function validateCatalog(value) {
  requireThat(exact(value, ['schema_version','content_version','source','scope','columns','creatures']), 'Unexpected catalogue fields');
  requireThat(value.schema_version === 1, 'Unsupported schema version');
  requireThat(typeof value.content_version === 'string' && /^\d+\.\d+\.\d+$/.test(value.content_version), 'Invalid content version');
  requireThat(value.scope === 'base-species-metadata-only', 'Unsupported catalogue scope');
  requireThat(JSON.stringify(value.columns) === JSON.stringify(COLUMNS), 'Unexpected columns (player data/stats are forbidden)');
  requireThat(exact(value.source, ['repository','commit','path','base_rows_sha256']), 'Invalid source fields');
  requireThat(value.source.repository === 'Goofylagaming/primalbound' && value.source.path === SOURCE_PATH, 'Unexpected source');
  requireThat(typeof value.source.commit === 'string' && /^[a-f0-9]{40}$/.test(value.source.commit), 'Source must be a pinned commit');
  requireThat(typeof value.source.base_rows_sha256 === 'string' && /^[a-f0-9]{64}$/.test(value.source.base_rows_sha256), 'Invalid source digest');
  requireThat(Array.isArray(value.creatures) && value.creatures.length > 0 && value.creatures.length <= 500, 'Invalid creature count');
  const ids = new Set();
  for (const row of value.creatures) {
    requireThat(Array.isArray(row) && row.length === COLUMNS.length && row.every(printable), 'Invalid creature row');
    requireThat(/^[a-z][a-z0-9_-]{0,63}$/.test(row[0]) && !ids.has(row[0]), 'Invalid or duplicate creature ID');
    ids.add(row[0]);
  }
  requireThat(JSON.stringify(value).length <= 131072, 'Catalogue too large');
  return value;
}

export function extractBaseRows(text) {
  requireThat(typeof text === 'string' && text.length <= 4194304, 'Invalid Web source');
  const start = /export\s+const\s+species\s*=\s*\[/.exec(text);
  requireThat(start, 'Web species declaration changed; review the adapter');
  const first = start.index + start[0].length - 1;
  let depth = 0, quoted = false, escaped = false;
  for (let i = first; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') quoted = false;
      continue;
    }
    if (char === '"') quoted = true;
    else if (char === '[') depth++;
    else if (char === ']' && --depth === 0) {
      requireThat(/^\s*\.map\(/.test(text.slice(i + 1)), 'Web species mapping changed; review the adapter');
      const rows = JSON.parse(text.slice(first, i + 1));
      requireThat(Array.isArray(rows) && rows.length > 0 && rows.length <= 500, 'Invalid source row count');
      for (const row of rows) {
        requireThat(Array.isArray(row) && row.length === 11, 'Web row layout changed');
        requireThat([0,1,2,3,4,5,6,10].every(n => printable(row[n])), 'Invalid source metadata');
        requireThat([7,8,9].every(n => Number.isFinite(row[n]) && row[n] >= 0), 'Invalid source stat layout');
      }
      return rows;
    }
  }
  throw new Error('Unclosed species array');
}

export function buildCatalog(text, commit, version = '0.1.0') {
  const rows = extractBaseRows(text);
  return validateCatalog({schema_version: 1, content_version: version,
    source: {repository: 'Goofylagaming/primalbound', commit, path: SOURCE_PATH,
      base_rows_sha256: createHash('sha256').update(JSON.stringify(rows)).digest('hex')},
    scope: 'base-species-metadata-only', columns: COLUMNS,
    creatures: rows.map(row => [0,1,2,3,4,5,6,10].map(n => row[n]))
      .sort((a,b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)});
}

export function catalogText(catalog) {
  validateCatalog(catalog);
  return JSON.stringify(catalog, null, 2) + '\n';
}
export function payloadText(catalog) {
  validateCatalog(catalog);
  // Escape the JSON string as a GDScript string; never concatenate unquoted code.
  return '# Generated by tools/shared_core.mjs; do not hand-edit. Bundled for offline exports.\n'
    + 'extends RefCounted\nconst TEXT: String = ' + JSON.stringify(JSON.stringify(catalog)) + '\n';
}
export function writeCatalog(root, catalog) {
  for (const [path, text] of [[CATALOG,catalogText(catalog)],[PAYLOAD,payloadText(catalog)]]) {
    mkdirSync(dirname(resolve(root,path)), {recursive:true});
    writeFileSync(resolve(root,path),text);
  }
}

function main(args) {
  const command = args[0] || 'check';
  if (command === 'import') {
    requireThat(args.length === 3 && /^[a-f0-9]{40}$/.test(args[1]), 'Usage: import <full Web commit SHA> <content version>');
    const text = execFileSync('git',['show',`${args[1]}:${SOURCE_PATH}`], {cwd:ROOT,encoding:'utf8',maxBuffer:4194304});
    const catalog = buildCatalog(text,args[1],args[2]);
    writeCatalog(ROOT,catalog);
    console.log(`Staged ${catalog.creatures.length} metadata entries. Review the diff; nothing was published.`);
    return;
  }
  const catalog = validateCatalog(JSON.parse(readFileSync(resolve(ROOT,CATALOG),'utf8')));
  if (command === 'generate') writeCatalog(ROOT,catalog);
  else if (command === 'check') {
    requireThat(readFileSync(resolve(ROOT,PAYLOAD),'utf8') === payloadText(catalog), 'Stale Godot payload; run generate');
    requireThat(readFileSync(resolve(ROOT,CATALOG),'utf8') === catalogText(catalog), 'Non-canonical catalogue');
    if (args.includes('--verify-source')) {
      const text = execFileSync('git',['show',`${catalog.source.commit}:${catalog.source.path}`], {cwd:ROOT,encoding:'utf8',maxBuffer:4194304});
      requireThat(JSON.stringify(buildCatalog(text,catalog.source.commit,catalog.content_version)) === JSON.stringify(catalog), 'Catalogue differs from pinned Web source');
    }
  } else throw new Error('Use check [--verify-source], generate, or import <SHA> <version>');
  console.log(`SC01 OK: ${catalog.creatures.length} entries; schema ${catalog.schema_version}; content ${catalog.content_version}`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(`SC01: ${error.message}`); process.exitCode = 1; }
}
