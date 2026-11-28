import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { SOURCE_FILES, buildUserscript } from './userscript-builder.mjs';

const root = new URL('../', import.meta.url);
const outFile = new URL('dist/lazy-pickpocket.user.js', root);

const packageJson = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
const output = buildUserscript({
  version: packageJson.version,
  sources: await Promise.all(SOURCE_FILES.map((file) => readFile(new URL(file, root), 'utf8'))),
});

await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(outFile, output, 'utf8');
console.log(`Built dist/lazy-pickpocket.user.js (${output.length} bytes, v${packageJson.version})`);
