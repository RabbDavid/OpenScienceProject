import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import ts from 'typescript';
import { convertRewrites } from '@vercel/routing-utils';

test('emitted JavaScript API starts without a TypeScript loader and serves nested routes', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  mkdirSync(join(root, '.local'), { recursive: true });
  const output = mkdtempSync(join(root, '.local', 'deployment-test-'));
  try {
    const config = ts.readConfigFile(join(root, 'tsconfig.json'), ts.sys.readFile);
    assert.equal(config.error, undefined);
    const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
    for (const directory of ['api', 'server', 'shared']) {
      mkdirSync(join(output, directory), { recursive: true });
      for (const name of readdirSync(join(root, directory)).filter((name) =>
        name.endsWith('.ts'),
      )) {
        const fileName = join(root, directory, name);
        const result = ts.transpileModule(readFileSync(fileName, 'utf8'), {
          compilerOptions: options,
          fileName,
        });
        writeFileSync(join(output, directory, name.replace(/\.ts$/, '.js')), result.outputText);
      }
    }
    copyFileSync(join(root, 'server/literature.json'), join(output, 'server/literature.json'));
    writeFileSync(join(output, 'package.json'), JSON.stringify({ type: 'module' }));
    const deployment = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
    const edgeRoutes = convertRewrites(deployment.rewrites);
    const result = spawnSync(
      process.execPath,
      [
        '--input-type=module',
        '--eval',
        `
      import assert from 'node:assert/strict';
      import { createServer } from 'node:http';
      import { once } from 'node:events';
      import handler from './api/index.js';
      const edgeRoutes = ${JSON.stringify(edgeRoutes)};
      const server = createServer((req, res) => {
        const original = new URL(req.url, 'http://localhost');
        const route = edgeRoutes.find(route => new RegExp(route.src).test(original.pathname));
        assert.ok(route, 'The deployed rewrite must match this API request.');
        const match = new RegExp(route.src).exec(original.pathname);
        const target = new URL(route.dest.replace(/\\$(\\d+)/g, (_, index) =>
          encodeURIComponent(match[Number(index)] ?? '')), 'http://localhost');
        assert.equal(target.pathname, '/api/index');
        // Vercel retains the incoming pathname for Express, but adds any unused
        // named rewrite captures to its query. Use the real compiler's output.
        for (const [key, value] of target.searchParams) original.searchParams.append(key, value);
        req.url = original.pathname + original.search;
        return handler(req, res);
      });
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const base = 'http://127.0.0.1:' + server.address().port;
      try {
        const health = await fetch(base + '/api/health');
        assert.equal(health.status, 200);
        assert.equal((await health.json()).status, 'ok');
        const response = await fetch(base + '/api/v1/snapshot');
        assert.equal(response.status, 200);
        const data = await response.json();
        assert.equal(data.fields.length, 5);
        assert.equal(data.tasks.length, 14);
        assert.equal(data.papers.filter(paper => !['mechinterp', 'cosmology'].includes(paper.fieldId)).length, 128);
        assert.equal(data.papers.filter(paper => paper.fieldId === 'cosmology').length, 3);
        assert.equal(data.tasks.filter(task => task.fieldId === 'cosmology').length, 6);
        assert.ok(data.papers.some(paper => paper.fieldId === 'mechinterp'));
        assert.equal(data.contributions.length, 0);
        const filtered = await fetch(base + '/api/v1/tasks?field=batteries');
        assert.equal(filtered.status, 200);
        assert.equal((await filtered.json()).total, 2);
        const context = await fetch(base + '/api/v1/tasks/battery-metadata-map/context?max_bytes=4096');
        assert.equal(context.status, 200);
        const packet = await context.json();
        assert.equal(packet.budget.maxBytes, 4096);
        const mcp = await fetch(base + '/api/mcp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
          body: JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'deployment-test',version:'1.0'}}})
        });
        assert.equal(mcp.status, 200);
        assert.equal((await mcp.json()).result.serverInfo.name, 'openscience');
        const tool = await fetch(base + '/api/mcp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
          body: JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'get_research_overview',arguments:{}}})
        });
        assert.equal(tool.status,200);
        assert.equal(JSON.parse((await tool.json()).result.content[0].text).fields.length,5);
        const unique = await fetch(base + '/api/v1/snapshot?nonce=unique');
        assert.equal(unique.status, 400);
        assert.equal((await unique.json()).error.code, 'invalid_query');
        const unknown = await fetch(base + '/api/v1/unknown');
        assert.equal(unknown.status, 404);
        assert.equal((await unknown.json()).error.code, 'endpoint_not_found');
        console.log('compiled API verified');
      } finally {
        server.closeAllConnections();
        server.close();
      }
    `,
      ],
      {
        cwd: output,
        env: {
          ...process.env,
          VERCEL: '',
          TURSO_DATABASE_URL: '',
          TURSO_AUTH_TOKEN: '',
          DATABASE_PATH: ':memory:',
        },
        encoding: 'utf8',
        timeout: 15000,
      },
    );
    assert.equal(result.status, 0, result.stderr || String(result.error));
    assert.match(result.stdout, /compiled API verified/);
  } finally {
    assert.ok(output.startsWith(join(root, '.local', 'deployment-test-')));
    rmSync(output, { recursive: true, force: true });
  }
});
