// Encoding guard: fails the build if mojibake (double-encoded UTF-8) is
// detected in any source file. Mojibake always shows a lead byte decoded as
// Â (U+00C2) or â (U+00E2) followed by another non-ASCII character, e.g.
// "Todayâ€™s" instead of "Today’s". Legitimate non-ASCII (French accents,
// curly quotes) never matches this pattern.
// Run: node scripts/check-encoding.cjs   (exits 1 on detection)
const fs = require('fs');
const path = require('path');

const files = ['index.html', 'builder.html'];
const roots = ['src', 'content', 'public', 'scripts'];
const SKIP_DIRS = ['node_modules', 'dist', 'android', '.git', 'png'];

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.includes(e.name)) continue;
      walk(p);
    } else if (/\.(tsx?|css|html|json|md|mjs|cjs|js)$/.test(e.name)) {
      files.push(p);
    }
  }
}
for (const r of roots) {
  if (fs.existsSync(r)) walk(r);
}

// Skip this guard script itself (it contains the pattern as literals).
const SELF = __filename;

const MOJIBAKE = /[\u00c2\u00e2][^\x00-\x7f]/;
let found = 0;
for (const f of files) {
  if (path.resolve(f) === path.resolve(SELF)) continue;
  const text = fs.readFileSync(f, 'utf8');
  text.split('\n').forEach((line, i) => {
    if (MOJIBAKE.test(line)) {
      found++;
      console.error('MOJIBAKE ' + f + ':' + (i + 1) + ': ' + line.trim().slice(0, 100));
    }
  });
}

if (found > 0) {
  console.error('Encoding check FAILED: ' + found + ' mojibake line(s) found.');
  process.exit(1);
}
console.log('Encoding check OK: ' + files.length + ' files scanned, no mojibake.');
