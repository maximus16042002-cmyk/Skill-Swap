/**
 * Checks built Vite assets in dist/assets against generous regression thresholds.
 * Run after `npm run build` via `npm run check:bundle`.
 */
import fs from 'node:fs';
import path from 'node:path';

const DIST_ASSETS = path.resolve('dist/assets');
const MAX_SINGLE_CHUNK_KB = 650; // Matches vite.config.js chunkSizeWarningLimit (Firebase SDK chunk)
const MAX_TOTAL_JS_KB = 1600;

if (!fs.existsSync(DIST_ASSETS)) {
  console.error('❌ dist/assets not found. Run `npm run build` first.');
  process.exit(1);
}

const files = fs.readdirSync(DIST_ASSETS);
let totalJsBytes = 0;
let failed = false;

for (const file of files) {
  const fullPath = path.join(DIST_ASSETS, file);
  const { size } = fs.statSync(fullPath);
  const kb = size / 1024;
  if (file.endsWith('.js')) {
    totalJsBytes += size;
    if (kb > MAX_SINGLE_CHUNK_KB) {
      console.error(`❌ Chunk exceeds ${MAX_SINGLE_CHUNK_KB} KB: ${file} (${kb.toFixed(1)} KB)`);
      failed = true;
    }
  }
}

const totalKb = totalJsBytes / 1024;
console.log(`📦 Total JS bundle size: ${totalKb.toFixed(1)} KB across ${files.filter((f) => f.endsWith('.js')).length} chunks`);
if (totalKb > MAX_TOTAL_JS_KB) {
  console.error(`❌ Total JS size exceeds ${MAX_TOTAL_JS_KB} KB`);
  failed = true;
}

if (failed) process.exit(1);
console.log('✅ Bundle size check passed.');
