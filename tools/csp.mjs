// Builds the Content-Security-Policy header for web/index.html.
//
// The app is a single HTML file, so its JavaScript is inline. Instead of
// allowing 'unsafe-inline' (which would let any injected <script> run), this
// hashes every inline script at build time and allows exactly those bytes.
// Edit the script and the hash changes with it on the next image build.
//
//   node tools/csp.mjs web/index.html > csp.conf
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const file = process.argv[2] || 'web/index.html';
const html = readFileSync(file, 'utf8');

const hashes = [];
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
  hashes.push(`'sha256-${createHash('sha256').update(m[1], 'utf8').digest('base64')}'`);
}
if (!hashes.length) {
  console.error(`csp.mjs: no inline <script> found in ${file}`);
  process.exit(1);
}

const policy = [
  "default-src 'none'",
  `script-src 'self' ${hashes.join(' ')}`,
  // Inline style attributes carry each player's colour; styles can't run code.
  "style-src 'self' 'unsafe-inline'",
  // data: and blob: are the generated scoreboard image and its download link.
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ');

process.stdout.write(`add_header Content-Security-Policy "${policy}" always;\n`);
console.error(`csp.mjs: ${hashes.length} inline script(s) hashed`);
