import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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
console.log('Cloudflare public assets prepared from site/.');
