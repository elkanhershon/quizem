// Generates assets/icon.png (1024) and assets/splash.png (2732) from assets/icon.svg.
// Run before `npx @capacitor/assets generate`.
import sharp from 'sharp';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = join(root, 'assets', 'icon.svg');

await sharp(svg).resize(1024, 1024).png().toFile(join(root, 'assets', 'icon.png'));

const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732">
  <rect width="2732" height="2732" fill="#f6f1e7"/>
  <rect x="491" y="1974" width="1750" height="90" fill="#a97e2f"/>
  <text x="1366" y="1120" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="1120" fill="#5e1224" text-anchor="middle">Q&#8217;Em</text>
</svg>`;
await sharp(Buffer.from(splashSvg)).png().toFile(join(root, 'assets', 'splash.png'));

console.log('icons generated');
