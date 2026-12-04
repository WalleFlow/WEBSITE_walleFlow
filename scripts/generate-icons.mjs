// One-off generator: brand/logo/walle-logo-icono-redondeado.png -> src/app icons.
// Run with `node scripts/generate-icons.mjs` (needs the `sharp` and `png-to-ico` dev dependencies).
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';

const source = fileURLToPath(
  new URL('../brand/logo/walle-logo-icono-redondeado.png', import.meta.url),
);
const outDir = fileURLToPath(new URL('../src/app/', import.meta.url));

const resize = (size) => sharp(source).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

await mkdir(outDir, { recursive: true });
await writeFile(`${outDir}icon.png`, await resize(512));
await writeFile(`${outDir}apple-icon.png`, await resize(180));
await writeFile(
  `${outDir}favicon.ico`,
  await pngToIco([await resize(16), await resize(32), await resize(48)]),
);

console.log('Icons written to src/app/');
