import { readFile, readdir } from 'node:fs/promises';
import { strict as assert } from 'node:assert';
import { collection } from '../src/studio/collection.js';

const root = new URL('../dist/', import.meta.url);
const files = await readdir(root, { recursive: true, withFileTypes: true });
const html = await readFile(new URL('index.html', root), 'utf8');
assert.match(html, /name="robots" content="noindex, nofollow"/);
if (process.env.GITHUB_ACTIONS) assert.match(html, /src="\/bg-fashion-deals\/assets\//);
for (const file of files) {
  assert.ok(!file.isSymbolicLink());
  if (!file.isFile()) continue;
  assert.match(file.name, /^(index\.html|NOTICE\.txt|favicon\.svg|.+\.(?:webp|woff2|js|css))$/, file.name);
}
const images = files.filter(f => /^\d{3}-.*\.webp$/.test(f.name));
const codes = collection.map((_, i) => String(i + 1).padStart(3, '0'));
assert.deepEqual(images.map(f => f.name.slice(0, 3)).sort(), codes, 'One local packshot per SKU');
console.log('Verified the static demo with', images.length, 'local packshots.');
