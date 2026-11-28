import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';
import { Script } from 'node:vm';
import {
  SOURCE_FILES,
  buildHeader,
  INSTALL_URL,
  buildUserscript,
  stripExports,
  stripImports,
} from '../scripts/userscript-builder.mjs';

const root = new URL('../', import.meta.url);
const readSource = (path) => readFile(new URL(path, root), 'utf8');

describe('userscript builder', () => {
  it('removes single and multi-line imports', () => {
    const source =
      "import { a } from './a.js';\nimport {\n  b,\n  c,\n} from './b.js';\nconst x = 1;\n";
    assert.equal(stripImports(source), 'const x = 1;\n');
  });

  it('removes export keywords but keeps the declarations', () => {
    assert.equal(stripExports('export function go() {}'), 'function go() {}');
    assert.equal(stripExports('export const A = 1;'), 'const A = 1;');
    assert.equal(stripExports('const exported = 1;'), 'const exported = 1;');
  });

  it('rejects a bad version', () => {
    assert.throws(() => buildHeader('1.0'), /Invalid version/);
  });

  it('rejects a body that still has a module export', () => {
    assert.throws(
      () => buildUserscript({ version: '1.0.0', sources: ['export default 1;'] }),
      /left in the userscript body/,
    );
  });

  it('rejects an empty source list', () => {
    assert.throws(() => buildUserscript({ version: '1.0.0', sources: [] }), /No source files/);
  });

  it('has every imported name declared by an earlier source file', async () => {
    const sources = await Promise.all(SOURCE_FILES.map(readSource));
    sources.forEach((source, index) => {
      const earlier = sources.slice(0, index).join('\n');
      for (const block of source.matchAll(/^import\s*\{([^}]*)\}\s*from/gm)) {
        const names = block[1]
          .split(',')
          .map((n) => n.trim())
          .filter(Boolean);
        for (const name of names) {
          const declaration = `^export (?:async )?(?:function|const|let|class) ${name}\\b`;
          assert.match(earlier, new RegExp(declaration, 'm'), `${SOURCE_FILES[index]}: ${name}`);
        }
      }
    });
  });

  it('builds the real sources into one script that parses as a classic script', async () => {
    const output = buildUserscript({
      version: '9.9.9',
      sources: await Promise.all(SOURCE_FILES.map(readSource)),
    });
    assert.match(output, /^\/\/ ==UserScript==/);
    assert.match(output, /@version {6}9\.9\.9/);
    assert.match(output, /@grant {8}GM_registerMenuCommand/);
    // Torn PDA fills in its key only if this exact placeholder is in the built file.
    assert.ok(output.includes("'###PDA-APIKEY###'"));
    assert.ok(output.includes('// @match        https://www.torn.com/item.php*'));
    assert.ok(output.includes('// @connect      api.torn.com'));
    // Tampermonkey auto-update points at the committed build on main.
    assert.ok(output.includes(`// @updateURL    ${INSTALL_URL}`));
    assert.ok(output.includes(`// @downloadURL  ${INSTALL_URL}`));
    assert.match(output, /startLazyPickpocket\(\);\n\}\)\(\);\n$/);
    // Compiles only; nothing is run. Userscripts are classic scripts, so this catches stray modules.
    assert.doesNotThrow(() => new Script(output, { filename: 'lazy-pickpocket.user.js' }));
  });
});
