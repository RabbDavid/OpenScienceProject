import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { strFromU8, unzipSync } from 'fflate';
import { fields, tasks } from '../server/catalog.ts';
import { projects } from '../shared/projects.ts';
import { PUBLIC_SITE_ORIGIN } from '../shared/site.ts';

const require = createRequire(import.meta.url);

test('static publication produces crawlable canonical pages and safely renders candidate packages', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'openscience-pages-test-'));
  const root = fileURLToPath(new URL('../', import.meta.url));
  try {
    const dist = join(directory, 'dist');
    const packageDirectory = join(directory, 'research/cosmology/prometheus-001');
    await mkdir(dist);
    await mkdir(packageDirectory, { recursive: true });
    await writeFile(
      join(dist, 'index.html'),
      '<!doctype html><html><body><div id="root"></div></body></html>',
    );
    const canary = join(directory, 'unexpected-research-execution');
    const code = `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(canary)}, 'must never run');\n`;
    const htmlArtifact = '<html><script>globalThis.UNTRUSTED_ARTIFACT = true</script></html>';
    const packageManifest = {
      id: 'prometheus-001',
      title: 'Candidate fixture <script>alert("title")</script>',
      summary:
        'Candidate fixture </script><script>alert("metadata")</script> with no validated finding.',
      status: 'candidate',
      authors: ['Fixture <img src=x onerror=alert(1)>'],
      assumptions: ['Fixture assumptions remain visible.'],
      claims: [
        {
          id: 'fixture-claim',
          statement: 'Unverified <script>alert("claim")</script> must be escaped.',
        },
      ],
      limitations: ['No experiment was run and no source was verified by this test.'],
      sources: [
        { label: 'Declared fixture reference', url: 'https://example.org/reference?a=1&b=2' },
      ],
      artifacts: [
        {
          path: 'analysis.mjs',
          kind: 'code',
          sha256: createHash('sha256').update(code).digest('hex'),
        },
        {
          path: 'report.html',
          kind: 'report',
          sha256: createHash('sha256').update(htmlArtifact).digest('hex'),
        },
      ],
      reproduce: ['node analysis.mjs'],
    };
    await writeFile(join(packageDirectory, 'investigation.json'), JSON.stringify(packageManifest));
    await writeFile(join(packageDirectory, 'analysis.mjs'), code);
    await writeFile(join(packageDirectory, 'report.html'), htmlArtifact);
    // Repository layout and public URLs deliberately differ. The ZIP must preserve the
    // former, because a follow-up investigation can import a sibling's original code/data.
    const archivedArtifacts: Record<string, Buffer> = {
      'docs/cosmology/002/src/model.mjs': Buffer.from(code),
      'docs/cosmology/002/data/input.bin': Buffer.from([0, 255, 128, 13, 10, 65, 0, 200]),
      'docs/cosmology/003/followup.mjs': Buffer.from("import '../002/src/model.mjs';\n"),
    };
    const docsManifests = [];
    for (const number of ['002', '003']) {
      const originalDirectory = `docs/cosmology/${number}`;
      const files = Object.entries(archivedArtifacts).filter(([path]) =>
        path.startsWith(`${originalDirectory}/`),
      );
      const manifest = {
        ...packageManifest,
        id: `prometheus-${number}`,
        title: `Candidate archive mapping fixture ${number}`,
        artifacts: files.map(([path, bytes]) => ({
          path: path.slice(originalDirectory.length + 1),
          kind: path.endsWith('.bin') ? 'data' : 'code',
          sha256: createHash('sha256').update(bytes).digest('hex'),
        })),
        reproduce: [
          `cd ${originalDirectory}`,
          `node ${number === '002' ? 'src/model.mjs' : 'followup.mjs'}`,
        ],
      };
      docsManifests.push(manifest);
      await mkdir(join(directory, originalDirectory), { recursive: true });
      await writeFile(
        join(directory, originalDirectory, 'investigation.json'),
        JSON.stringify(manifest),
      );
      for (const [path, bytes] of files) {
        await mkdir(dirname(join(directory, path)), { recursive: true });
        await writeFile(join(directory, path), bytes);
      }
    }
    const build = spawnSync(
      process.execPath,
      [
        '--import',
        pathToFileURL(require.resolve('tsx')).href,
        join(root, 'scripts/build-pages.ts'),
      ],
      {
        cwd: directory,
        encoding: 'utf8',
        timeout: 15_000,
      },
    );
    assert.equal(build.status, 0, build.stderr || String(build.error));
    assert.match(build.stdout, /No research code executed/);
    await assert.rejects(access(canary), { code: 'ENOENT' });

    const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8');
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]!);
    assert.equal(urls.length, new Set(urls).size, 'One canonical entry per page');
    const expectedPaths = [
      '/',
      '/projects/',
      '/contribute/',
      '/protocol/',
      '/research/',
      '/research/cosmology/prometheus-001/',
      '/research/cosmology/prometheus-002/',
      '/research/cosmology/prometheus-003/',
      ...fields.map((field) => `/${field.path}/`),
      ...projects.map((project) => `/projects/${project.id}/`),
      ...tasks.map((task) => `/questions/${task.id}/`),
    ];
    for (const path of expectedPaths) {
      assert.ok(urls.includes(PUBLIC_SITE_ORIGIN + path), path);
      const page = await readFile(join(dist, path, 'index.html'), 'utf8');
      assert.match(page, /<h1>/, `Static readable content: ${path}`);
      if (path !== '/') {
        assert.ok(
          page.includes(`<link rel="canonical" href="${PUBLIC_SITE_ORIGIN}${path}">`),
          path,
        );
        assert.match(page, /<meta name="robots" content="index,follow">/);
        assert.match(page, /<meta name="description" content="[^\"]+">/);
        assert.match(page, /<meta name="twitter:card" content="summary_large_image">/);
      }
    }
    const home = await readFile(join(dist, 'index.html'), 'utf8');
    assert.ok(!home.includes('<div id="root"></div>'));
    assert.match(home, /Science that the next researcher can build on/);
    const robots = await readFile(join(dist, 'robots.txt'), 'utf8');
    assert.match(robots, /Disallow: \/api\//);
    assert.ok(
      !robots.includes('Disallow: /records/'),
      "Crawlers must be able to read submitted pages' noindex directive",
    );
    assert.ok(robots.includes(`Sitemap: ${PUBLIC_SITE_ORIGIN}/sitemap.xml`));

    const published = await readFile(
      join(dist, 'research/cosmology/prometheus-001/index.html'),
      'utf8',
    );
    assert.match(published, /Candidate result · author supplied/);
    assert.match(published, /do not establish scientific correctness or novelty/);
    assert.ok(!published.includes('research package pending'));
    assert.ok(!published.includes('<script>alert('));
    assert.ok(!published.includes('<img src=x'));
    assert.ok(published.includes('&lt;script&gt;'));
    assert.ok(published.includes('href="files/report.html.txt"'));
    assert.ok(!published.includes('href="files/report.html"'));
    const structuredText = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(
      published,
    )![1]!;
    assert.ok(!structuredText.includes('<'));
    const structured = JSON.parse(structuredText);
    assert.equal(structured['@type'], 'WebPage');
    assert.equal(structured.description, packageManifest.summary);
    assert.equal(
      await readFile(
        join(dist, 'research/cosmology/prometheus-001/files/analysis.mjs.txt'),
        'utf8',
      ),
      code,
    );
    assert.equal(
      await readFile(join(dist, 'research/cosmology/prometheus-001/files/report.html.txt'), 'utf8'),
      htmlArtifact,
    );
    await assert.rejects(
      access(join(dist, 'research/cosmology/prometheus-001/files/report.html')),
      { code: 'ENOENT' },
    );
    const schema = JSON.parse(
      await readFile(join(dist, 'protocol/investigation.schema.json'), 'utf8'),
    );
    assert.equal(schema.additionalProperties, false);
    assert.equal(schema.properties.status.const, 'candidate');

    const researchIndex = JSON.parse(await readFile(join(dist, 'research/index.json'), 'utf8')) as {
      id: string;
      path: string;
      title: string;
      summary: string;
      status: string;
    }[];
    assert.deepEqual(
      researchIndex.map(({ id, path, status }) => ({ id, path, status })),
      ['001', '002', '003'].map((number) => ({
        id: `prometheus-${number}`,
        path: `/research/cosmology/prometheus-${number}/`,
        status: 'candidate',
      })),
    );
    const archive = unzipSync(
      await readFile(join(dist, 'research/openscience-investigations.zip')),
    );
    assert.deepEqual(
      Object.keys(archive).sort(),
      [
        'OPENSCIENCE-ARCHIVE.txt',
        'research/cosmology/prometheus-001/investigation.json',
        'research/cosmology/prometheus-001/analysis.mjs',
        'research/cosmology/prometheus-001/report.html',
        'docs/cosmology/002/investigation.json',
        'docs/cosmology/003/investigation.json',
        ...Object.keys(archivedArtifacts),
      ].sort(),
    );
    assert.equal(strFromU8(archive['research/cosmology/prometheus-001/analysis.mjs']!), code);
    assert.equal(
      strFromU8(archive['research/cosmology/prometheus-001/report.html']!),
      htmlArtifact,
    );
    assert.match(
      strFromU8(archive['OPENSCIENCE-ARCHIVE.txt']!),
      /publication never executes research code or verifies the scientific claims/,
    );
    for (const [originalPath, bytes] of Object.entries(archivedArtifacts)) {
      assert.deepEqual(Buffer.from(archive[originalPath]!), bytes, originalPath);
      const publicFile =
        originalPath.replace(
          /^docs\/cosmology\/(\d{3})\//,
          'research/cosmology/prometheus-$1/files/',
        ) + '.txt';
      assert.deepEqual(await readFile(join(dist, publicFile)), bytes, publicFile);
    }
    const siblingImport = posix.normalize('docs/cosmology/003/../002/src/model.mjs');
    assert.ok(archive[siblingImport], 'Original sibling import remains resolvable inside the ZIP');
    for (const manifest of docsManifests) {
      const number = manifest.id.slice(-3);
      assert.deepEqual(
        JSON.parse(strFromU8(archive[`docs/cosmology/${number}/investigation.json`]!)),
        manifest,
      );
      const canonical = `/research/cosmology/${manifest.id}/`;
      const page = await readFile(join(dist, canonical, 'index.html'), 'utf8');
      assert.ok(page.includes(`href="${PUBLIC_SITE_ORIGIN}${canonical}"`));
      assert.ok(
        page.includes(
          `href="https://github.com/RabbDavid/OpenScienceProject/tree/main/docs/cosmology/${number}"`,
        ),
      );
      assert.match(page, /Candidate result · author supplied/);
      assert.match(page, /do not establish scientific correctness or novelty/);
      assert.match(page, /href="\/research\/openscience-investigations.zip"/);
      for (const artifact of manifest.artifacts) {
        assert.ok(page.includes(`href="files/${artifact.path}.txt"`));
        assert.equal(
          createHash('sha256')
            .update(archive[`docs/cosmology/${number}/${artifact.path}`]!)
            .digest('hex'),
          artifact.sha256,
        );
      }
      await assert.rejects(access(join(dist, `docs/cosmology/${number}/index.html`)), {
        code: 'ENOENT',
      });
      assert.ok(!urls.includes(`${PUBLIC_SITE_ORIGIN}/docs/cosmology/${number}/`));
    }
    await assert.rejects(access(canary), { code: 'ENOENT' });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
