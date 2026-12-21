// Verify the generated base64 modules decode to valid binary payloads.
const fs = require('fs');

function loadModule(file, exportName) {
  let s = fs.readFileSync(file, 'utf8');
  s = s.replace(/^import.*$/gm, '')
    .replace(/: string/g, '')
    .replace(/: \[string, string\]\[\]/g, '')
    .replace(/: CatPose/g, '')
    .replace(/export type[^;]+;/g, '')
    .replace(/export \{[^}]+\};?/g, '')
    .replace(/export const/g, 'const')
    .replace(/export async function/g, 'async function');
  return new Function(s + `; return { ${exportName} };`)();
}

// --- cats ---
const cats = loadModule('src/cats/catImages.ts', 'CAT_IMAGES, HEADER_IMAGE, HEADER_EYES');
const poses = Object.keys(cats.CAT_IMAGES);
console.log('poses:', poses.join(','));
let ok = poses.length === 8;
for (const k of poses) {
  const buf = Buffer.from(cats.CAT_IMAGES[k].split(',')[1], 'base64');
  const good = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (!good) ok = false;
  console.log('cat', k, buf.length + 'b', good ? 'PNG-OK' : 'BAD');
}
const hb = Buffer.from(cats.HEADER_IMAGE.split(',')[1], 'base64');
console.log('header', hb.length + 'b', hb[0] === 0x89 && hb[1] === 0x50 ? 'PNG-OK' : 'BAD');
console.log('eyes:', JSON.stringify(cats.HEADER_EYES));

// --- fonts ---
let cs = fs.readFileSync('src/cooper.ts', 'utf8');
cs = cs.replace(/: string/g, '').replace(/: \[string, string\]\[\]/g, '')
  .replace(/: Promise<void>/g, '')
  .replace(/export async function/g, 'async function');
const mod = new Function(cs + '; return { FACES };')();
for (const [weight, src] of mod.FACES) {
  const buf = Buffer.from(src.split(',')[1], 'base64');
  const magic = buf.slice(0, 4).toString('latin1');
  console.log('font weight', weight, buf.length + 'b', magic === 'wOF2' ? 'WOFF2-OK' : 'BAD:' + magic);
}

// --- icon source for CI ---
let ic = fs.readFileSync('assets/icon-cat.mjs', 'utf8');
ic = ic.replace('export const', 'const');
const iconMod = new Function(ic + '; return { ICON_CAT_B64 };')();
const ib = Buffer.from(iconMod.ICON_CAT_B64, 'base64');
console.log('icon-cat', ib.length + 'b', ib[0] === 0x89 && ib[1] === 0x50 ? 'PNG-OK' : 'BAD');

console.log(ok ? 'ALL OK' : 'FAILURES');
