// Process the owner-supplied cat artwork:
//   - knock out white backgrounds to transparency (alpha = 255 - luminance,
//     art forced to pure black, anti-aliased edges preserved)
//   - trim transparent borders, resize, palette-optimize
//   - detect enclosed "holes" (eye whites, letter counters) in the header
//     so the masthead cat can blink via eyelid overlays
//   - emit src/cats/catImages.ts (base64 data URIs, split into short lines)
//   - emit assets/icon-cat.mjs (base64 source for CI icon generation)
//   - emit a labelled contact sheet for visual verification
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ATT = 'C:/Users/elkan/AppData/Roaming/le-chat-desktop/code-attachments/33a52cce-e894-44a8-f91b-52a3fad7abed';
const DIR_H = `${ATT}/729370ac-e6a8-49db-b3bf-1efd790f733c`;
const DIR_C = `${ATT}/76d29d7f-2c95-4291-a271-733851e48fad`;

const SOURCES = {
  header: `${DIR_H}/cb68d3e9-1efc-4ee0-96b6-339ea0744a4c-1.png`,
  icon: `${DIR_H}/b48973ed-c648-4f94-836a-8fe269bfb0ca-2.png`,
  sitSide: `${DIR_C}/3c6ca2bc-9246-491c-a6f5-a2be5beb4bb6-4.png`,
  loaf: `${DIR_C}/028f9223-8cb8-4998-9e09-6a3f1644e3b7-3.png`,
  strut: `${DIR_C}/38f3d7f7-941b-4e1f-9220-63d5d0138c8a-5.png`,
  sitFront: `${DIR_C}/63cf54a1-bc9c-42a9-90fd-b0bae45b5ffa-6.png`,
  bellyUp: `${DIR_C}/e9a226c1-ac1a-4b3a-99a1-15cadca16250-8.png`,
  tailUp: `${DIR_C}/aa81851b-8a9c-44b6-ab1a-072d34a6a70e-7.png`,
  stretch: `${DIR_C}/f29f5879-9b87-4d6a-b8f7-c9c32c8b40d5-9.png`,
  face: `${DIR_C}/5f2380eb-d258-4890-b9d4-d6beb2b06700-10.png`,
};

const MAX = { header: 1200, icon: 1024, cat: 512 };

async function knockout(src) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = Buffer.from(data);
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2], a = px[i + 3];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const ink = Math.max(0, Math.min(255, Math.round(255 - lum)));
    px[i] = 0; px[i + 1] = 0; px[i + 2] = 0;
    px[i + 3] = Math.round((a * ink) / 255);
  }
  return { px, info };
}

async function process(key, src) {
  const { px, info } = await knockout(src);
  const max = key === 'header' ? MAX.header : key === 'icon' ? MAX.icon : MAX.cat;
  const png = await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } })
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 10 })
    .resize(max, max, { fit: 'inside', withoutEnlargement: true })
    .png({ compressionLevel: 9, palette: true, quality: 95 })
    .toBuffer();
  return png;
}

// Find enclosed transparent holes (not connected to the image border).
function findHoles(png) {
  return sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true }).then(({ data, info }) => {
    const W = info.width, H = info.height;
    const alpha = (x, y) => data[(y * W + x) * 4 + 3];
    const outside = new Uint8Array(W * H);
    const queue = [];
    for (let x = 0; x < W; x++) { queue.push([x, 0], [x, H - 1]); }
    for (let y = 0; y < H; y++) { queue.push([0, y], [W - 1, y]); }
    while (queue.length) {
      const [x, y] = queue.pop();
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = y * W + x;
      if (outside[i] || alpha(x, y) >= 16) continue;
      outside[i] = 1;
      queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    const seen = new Uint8Array(W * H);
    const holes = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (seen[i] || outside[i] || alpha(x, y) >= 16) continue;
        // BFS this enclosed component
        let area = 0, minX = x, maxX = x, minY = y, maxY = y, sx = 0, sy = 0;
        const q = [[x, y]];
        seen[i] = 1;
        while (q.length) {
          const [cx, cy] = q.pop();
          area++; sx += cx; sy += cy;
          if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
          for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const j = ny * W + nx;
            if (seen[j] || outside[j] || alpha(nx, ny) >= 16) continue;
            seen[j] = 1;
            q.push([nx, ny]);
          }
        }
        holes.push({ area, minX, maxX, minY, maxY, cx: sx / area, cy: sy / area, W, H });
      }
    }
    return holes;
  });
}

const outDir = join(root, 'src/cats/png');
mkdirSync(outDir, { recursive: true });

const processed = {};
for (const [key, src] of Object.entries(SOURCES)) {
  const png = await process(key, src);
  processed[key] = png;
  writeFileSync(join(outDir, `${key}.png`), png);
  const meta = await sharp(png).metadata();
  console.log(`${key}: ${meta.width}x${meta.height} ${png.length}b`);
}

// --- stretch cat: restore white eyes ---
// The background knockout turned the artwork's white eye pixels transparent,
// which made them show the gold Statistics card through them. Fill the large
// enclosed holes in the head (the eyes) with opaque white; the black pupils
// and all other gaps (under the chin, near the tail) stay untouched.
{
  const holes = await findHoles(processed.stretch);
  const eyes = holes.filter((h) => h.area >= 500);
  if (eyes.length > 0) {
    const { data, info } = await sharp(processed.stretch).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const px = Buffer.from(data);
    const W = info.width;
    for (const h of eyes) {
      for (let y = h.minY; y <= h.maxY; y++) {
        for (let x = h.minX; x <= h.maxX; x++) {
          const i = (y * W + x) * 4;
          if (px[i + 3] < 16) { px[i] = 255; px[i + 1] = 255; px[i + 2] = 255; px[i + 3] = 255; }
        }
      }
    }
    processed.stretch = await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } })
      .png({ compressionLevel: 9, palette: true, quality: 95 }).toBuffer();
    writeFileSync(join(outDir, 'stretch.png'), processed.stretch);
    console.log(`stretch: filled ${eyes.length} eye holes with opaque white`);
  }
}

// --- header holes (eyes + letter counters) ---
const holes = await findHoles(processed.header);
console.log('--- header enclosed holes ---');
for (const h of holes.sort((a, b) => a.area - b.area)) {
  console.log(`area=${h.area} bbox=(${h.minX},${h.minY})-(${h.maxX},${h.maxY}) centroid=(${h.cx.toFixed(0)},${h.cy.toFixed(0)}) img=${h.W}x${h.H} cx%=${(h.cx / h.W * 100).toFixed(1)} cy%=${(h.cy / h.H * 100).toFixed(1)}`);
}
// eyes = the two holes in the cat-head region (top-left of the wordmark)
const eyes = holes
  .filter((h) => h.cx / h.W < 0.15 && h.cy / h.H < 0.6)
  .sort((a, b) => a.area - b.area)
  .slice(0, 2)
  .map((h) => ({
    x: +((h.minX + h.maxX) / 2 / h.W * 100).toFixed(2),
    y: +((h.minY + h.maxY) / 2 / h.H * 100).toFixed(2),
    rx: +((h.maxX - h.minX) / 2 / h.W * 100 * 1.3).toFixed(2),
    ry: +((h.maxY - h.minY) / 2 / h.H * 100 * 1.3).toFixed(2),
  }));
console.log('selected eyes:', JSON.stringify(eyes));

// --- favicon (64px icon) ---
const favicon = await sharp(processed.icon).resize(64, 64, { fit: 'inside' })
  .png({ compressionLevel: 9, palette: true, quality: 95 }).toBuffer();
console.log('FAVICON_DATA_URI=' + 'data:image/png;base64,' + favicon.toString('base64'));

// --- emit TS module ---
const b64lines = (b64) => {
  const lines = [];
  for (let i = 0; i < b64.length; i += 96) lines.push(b64.slice(i, i + 96));
  return lines;
};
const emitConst = (name, b64) => {
  const lines = [`const ${name}: string = 'data:image/png;base64,'`];
  const chunks = b64lines(b64);
  chunks.forEach((c, i) => lines.push(`  + '${c}'${i === chunks.length - 1 ? ';' : ''}`));
  return lines;
};

const ts = [
  '// Generated by scripts/process-cats.mjs - do not edit by hand.',
  '// Cat artwork supplied by the site owner; white backgrounds knocked out to',
  '// transparency, trimmed and optimized. Embedded as data URIs because the',
  '// GitHub push tool is text-only.',
  '',
  ...emitConst('HEADER_IMAGE', processed.header.toString('base64')),
  '',
];
const poseKeys = ['sitSide', 'loaf', 'strut', 'sitFront', 'bellyUp', 'tailUp', 'stretch', 'face'];
for (const k of poseKeys) {
  ts.push(...emitConst(`CAT_${k}`, processed[k].toString('base64')), '');
}
ts.push('export const CAT_IMAGES = {');
for (const k of poseKeys) ts.push(`  ${k}: CAT_${k},`);
ts.push('};', '');
ts.push('export type CatPose = keyof typeof CAT_IMAGES;', '');
ts.push('export { HEADER_IMAGE };', '');
ts.push('// Eye positions in the header image, as % of image width/height.');
ts.push('// x/y = eyelid centre, rx/ry = eyelid half-size (already padded to cover the eye).');
ts.push(`export const HEADER_EYES = ${JSON.stringify(eyes)};`);
ts.push('');
writeFileSync(join(root, 'src/cats/catImages.ts'), ts.join('\n'));
console.log('wrote src/cats/catImages.ts');

// --- emit assets/icon-cat.mjs for CI ---
const iconB64 = processed.icon.toString('base64');
const mjs = [
  '// Generated by scripts/process-cats.mjs - cat-Q app icon source (base64 PNG).',
  '// Used by scripts/generate-icons.mjs in CI to build assets/icon.png + splash.png.',
  'export const ICON_CAT_B64 =',
  ...b64lines(iconB64).map((c, i, arr) => `  '${c}'${i === arr.length - 1 ? ';' : ' +'}`),
  '',
];
writeFileSync(join(root, 'assets/icon-cat.mjs'), mjs.join('\n'));
console.log('wrote assets/icon-cat.mjs');

// --- contact sheet for verification ---
const cells = [...poseKeys.map((k) => ['cat: ' + k, processed[k]]), ['HEADER', processed.header], ['ICON', processed.icon]];
const cellW = 400, cellH = 300, cols = 2;
let y = 0;
const parts = [];
for (let i = 0; i < cells.length; i += cols) {
  for (let j = 0; j < cols && i + j < cells.length; j++) {
    const [label, buf] = cells[i + j];
    const b64 = buf.toString('base64');
    const x = j * cellW;
    parts.push(`<text x="${x + 10}" y="${y + 24}" font-family="sans-serif" font-size="20" fill="#c00">${label}</text>`);
    parts.push(`<image x="${x + 10}" y="${y + 34}" width="${cellW - 20}" height="${cellH - 44}" href="data:image/png;base64,${b64}" preserveAspectRatio="xMidYMid meet"/>`);
    parts.push(`<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" fill="none" stroke="#ddd"/>`);
  }
  y += cellH;
}
const rows = Math.ceil(cells.length / cols);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cellW}" height="${rows * cellH}">${parts.join('')}</svg>`;
await sharp(Buffer.from(svg)).png().toFile(join(outDir, 'contact-sheet.png'));
console.log('wrote contact sheet');
