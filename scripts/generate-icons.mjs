// Generates the Android icon + splash assets from the owner-supplied cat-Q
// artwork (assets/icon-cat.mjs, base64 PNG produced by scripts/process-cats.mjs).
//
// Distortion guard: the cat is ALWAYS scaled with fit:'inside' (aspect ratio
// preserved) and centred on the canvas - it is never stretched or squashed.
// Run before `npx @capacitor/assets generate`.
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { ICON_CAT_B64 } from '../assets/icon-cat.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cat = Buffer.from(ICON_CAT_B64, 'base64');

// Scale the cat to fit within `box` x `box` (aspect preserved), then centre it
// on a `size` x `size` canvas with the given background.
async function compose(size, boxFraction, background) {
  const box = Math.round(size * boxFraction);
  const scaled = await sharp(cat).resize(box, box, { fit: 'inside', withoutEnlargement: true }).png().toBuffer();
  const meta = await sharp(scaled).metadata();
  return sharp({
    create: { width: size, height: size, channels: 4, background },
  })
    .composite([{
      input: scaled,
      left: Math.round((size - meta.width) / 2),
      top: Math.round((size - meta.height) / 2),
    }])
    .png()
    .toBuffer();
}

const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

// Legacy icon: white square, cat within 84% (8% padding each side).
await sharp(await compose(1024, 0.84, WHITE)).toFile(join(root, 'assets', 'icon.png'));

// Adaptive icon layers: PLAIN white background (no artwork - otherwise the
// launcher draws two overlapping cats at different scales) + transparent
// foreground with the cat inside the central 60% safe zone, so circular masks
// never clip it.
await sharp({
  create: { width: 1024, height: 1024, channels: 4, background: WHITE },
}).png().toFile(join(root, 'assets', 'icon-background.png'));
await sharp(await compose(1024, 0.6, CLEAR)).toFile(join(root, 'assets', 'icon-foreground.png'));

// Splash: white square, cat centred at 46% of the canvas.
await sharp(await compose(2732, 0.46, WHITE)).toFile(join(root, 'assets', 'splash.png'));

console.log('icons generated (cat-Q, aspect ratio preserved, adaptive layers included)');
