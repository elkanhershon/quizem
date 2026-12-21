// Replaces em dashes with en dashes across src and content.
const fs = require('fs');
const path = require('path');
const root = process.argv[2];

const targets = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', 'dist', 'android', '.git'].includes(e.name)) continue;
      walk(p);
    } else if (/\.(tsx?|css|html|json|md)$/.test(e.name)) {
      targets.push(p);
    }
  }
})(root);

let changed = 0;
for (const f of targets) {
  const before = fs.readFileSync(f, 'utf8');
  const after = before.replace(/\u2014/g, '\u2013');
  if (after !== before) {
    fs.writeFileSync(f, after);
    changed++;
    console.log('fixed:', path.relative(root, f));
  }
}
console.log(`done – ${changed} files updated`);
