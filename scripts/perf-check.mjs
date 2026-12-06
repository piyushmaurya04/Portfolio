import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST = path.resolve('dist');
const INDEX_HTML = path.join(DIST, 'index.html');
const ASSETS_DIR = path.join(DIST, 'assets');

if (!fs.existsSync(INDEX_HTML) || !fs.existsSync(ASSETS_DIR)) {
  console.error('dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const html = fs.readFileSync(INDEX_HTML, 'utf8');
const assetFiles = fs.readdirSync(ASSETS_DIR);

const failures = [];

// 1. Verify no desktop-only 3D chunks are modulepreloaded in index.html
const preloadMatches = Array.from(html.matchAll(/<link[^>]+rel=["']modulepreload["'][^>]+href=["']([^"']+)["']/g)).map(
  (m) => m[1],
);
for (const href of preloadMatches) {
  if (/(three|r3f|post|WebGLScene|ProjectModal)/i.test(href)) {
    failures.push(`Unexpected 3D/modal modulepreload in dist/index.html: ${href}`);
  }
}

// 2. Verify only critical latin font files are preloaded (not latin-ext)
const fontPreloads = Array.from(html.matchAll(/<link[^>]+rel=["']preload["'][^>]+as=["']font["'][^>]+href=["']([^"']+)["']/g)).map(
  (m) => m[1],
);
if (fontPreloads.length !== 3) {
  failures.push(`Expected exactly 3 preloaded critical latin font files, found ${fontPreloads.length}: ${fontPreloads.join(', ')}`);
}
for (const href of fontPreloads) {
  if (href.includes('latin-ext')) {
    failures.push(`Unexpected latin-ext font preload: ${href}`);
  }
}

// 3. Verify entry JS bundle has zero static imports of 3D chunks
const entryMatch = html.match(/<script[^>]+type=["']module["'][^>]+src=["']\/assets\/([^"']+)["']/);
if (!entryMatch) {
  failures.push('Entry script tag not found in dist/index.html');
} else {
  const entryPath = path.join(ASSETS_DIR, entryMatch[1]);
  const entryCode = fs.readFileSync(entryPath, 'utf8');
  const topSlice = entryCode.slice(0, 1200);
  if (/from\s*["']\.\/(?:three|r3f|post)-/i.test(topSlice) || /import\s*["']\.\/(?:three|r3f|post)-/i.test(topSlice)) {
    failures.push(`Entry chunk ${entryMatch[1]} statically imports 3D chunks`);
  }
}

// 4. Verify content-hashed GLB asset exists in dist/assets
const glbAssets = assetFiles.filter((f) => /^developer-laptop-.*\.glb$/.test(f));
if (glbAssets.length !== 1) {
  failures.push(`Expected 1 hashed developer-laptop-*.glb in dist/assets, found: ${glbAssets.join(', ')}`);
}

// 5. Verify critical initial JS gzip budget (entry + react + gsap <= 135 KB)
const criticalJs = assetFiles.filter((f) => /^(?:index|react|gsap)-.*\.js$/.test(f));
let criticalRaw = 0;
let criticalGzip = 0;
for (const f of criticalJs) {
  const data = fs.readFileSync(path.join(ASSETS_DIR, f));
  criticalRaw += data.length;
  criticalGzip += zlib.gzipSync(data).length;
}
if (criticalGzip > 135 * 1024) {
  failures.push(`Critical non-3D JS gzip (${(criticalGzip / 1024).toFixed(2)} KB) exceeds 135 KB budget`);
}

console.log('=== Performance Bundle Budget Check ===');
console.log('Modulepreloads:', preloadMatches.join(', '));
console.log('Preloaded fonts:', fontPreloads.join(', '));
console.log('Hashed GLB:', glbAssets.join(', '));
console.log(
  `Critical non-3D JS (index + react + gsap): ${(criticalRaw / 1024).toFixed(2)} KB raw | ${(criticalGzip / 1024).toFixed(2)} KB gzip`,
);

if (failures.length) {
  console.error('\nFAILURES:');
  for (const err of failures) console.error(' -', err);
  process.exit(1);
}
console.log('\nPASS: All bundle isolation, font preload, hashed GLB, and JS budget checks passed.');
