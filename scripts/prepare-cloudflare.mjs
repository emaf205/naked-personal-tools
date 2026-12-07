import { cp, mkdir, rm, stat, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { makeToolZip } from './tool-zip.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const input = join(root, 'site');
const output = join(root, '.cloudflare-public');
await stat(join(input, 'index.html'));
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(input, output, {
  recursive: true,
  filter: path => !basename(path).startsWith('.'),
});
const pdfTool = join(output, 'tools', 'simple-pdf-sign');
await makeToolZip(pdfTool, join(pdfTool, 'simple-pdf-sign.zip'));
const studioTool = join(output, 'tools', 'studio-voce');
await makeToolZip(studioTool, join(studioTool, 'studio-voce.zip'), {
  folder: 'studio-voce',
  extras: [['studio-voce-local.py', await readFile(join(root, 'local', 'studio-voce-local.py'))]],
});
// Count visits to the hosted catalog only; tools and portable ZIPs stay tracker-free.
const catalogPath = join(output, 'index.html');
const catalogHtml = await readFile(catalogPath, 'utf8');
if (!/<\/body\s*>/i.test(catalogHtml)) throw new Error('Public catalog HTML has no body close');
const analytics = "<script defer src=\"https://static.cloudflareinsights.com/beacon.min.js\" data-cf-beacon='{\"token\":\"1bd60dc3c32542f6b5f47a3a7a09d4f3\",\"spa\":false}'></script>";
await writeFile(catalogPath, catalogHtml.replace(/<\/body\s*>/i, tag => analytics + tag));
console.log('Cloudflare public assets prepared from site/.');
