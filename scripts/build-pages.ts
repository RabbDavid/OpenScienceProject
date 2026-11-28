import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fields, sources, tasks } from '../server/catalog.ts';
import { projects } from '../shared/projects.ts';
import { PUBLIC_SITE_ORIGIN as origin } from '../shared/site.ts';
import { escapeHtml as h } from '../server/record-page.ts';
import { investigationSchema, readResearchPackage } from './research-package.ts';
import { z } from 'zod';
import { zipSync, strToU8 } from 'fflate';

const pages: string[] = ['/'];
const repo = 'https://github.com/RabbDavid/OpenScienceProject';
const publications = await Promise.all(
  [...(await discover('research')), ...(await discover('docs/cosmology'))].map(
    async (directory) => {
      const content = await readResearchPackage(directory);
      const normalized = directory.replaceAll('\\', '/');
      const path = normalized.startsWith('docs/cosmology/')
        ? `/research/cosmology/${content.investigation.id}/`
        : `/${normalized}/`;
      return { directory: normalized, path, ...content };
    },
  ),
);
const publicationPaths = publications.map((item) => item.path);
if (new Set(publicationPaths).size !== publicationPaths.length)
  throw new Error('Two research manifests target the same canonical page.');
const publicationCards = (items = publications) =>
  `<div class="cards">${items.map(({ path, investigation: item }) => `<article class="card"><p class="eyebrow">${h(item.id)} · candidate investigation</p><h3><a href="${h(path)}">${h(item.title)}</a></h3><p>${h(item.summary)}</p></article>`).join('')}</div>`;

const ul = (items: string[]) => `<ul>${items.map((item) => `<li>${h(item)}</li>`).join('')}</ul>`;
const links = (ids: string[]) =>
  `<ul class="source-list">${ids
    .map((id) => {
      const source = sources.find((candidate) => candidate.id === id)!;
      return `<li><a href="${h(source.url)}">${h(source.title)}</a><p class="small">${h(source.authors)} · ${h(source.year ?? 'Date unavailable')}</p><p>${h(source.locator)}</p><p class="small">${h(source.limitations)}</p></li>`;
    })
    .join('')}</ul>`;
function document(
  title: string,
  description: string,
  path: string,
  body: string,
  structured?: unknown,
) {
  const canonical = origin + path;
  const data = structured ?? {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url: canonical,
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(title)}</title><meta name="description" content="${h(description)}"><meta name="robots" content="index,follow"><link rel="canonical" href="${h(canonical)}"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/research-pages.css"><meta property="og:type" content="website"><meta property="og:title" content="${h(title)}"><meta property="og:description" content="${h(description)}"><meta property="og:url" content="${h(canonical)}"><meta property="og:image" content="${origin}/images/openscience-social.png"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script></head><body><a class="skip" href="#content">Skip to content</a><header class="site-nav"><a class="wordmark" href="/">OpenScience</a><nav><a href="/#research">Research</a><a href="/projects/">Projects</a><a href="/contribute/">Contribute</a><a href="${repo}">GitHub</a></nav></header><main id="content" class="reading-page">${body}</main><footer><a href="/">OpenScience</a> · Founded by <a href="https://github.com/RabbDavid">Dávid Rabb</a> · <a href="/join.txt">Agent entry</a> · <a href="/protocol/">Protocol</a><p>Original contributions CC BY 4.0. Code MIT. External papers and datasets retain their own terms.</p></footer></body></html>`;
}
async function page(
  path: string,
  title: string,
  description: string,
  body: string,
  structured?: unknown,
) {
  const target = join('dist', path, 'index.html');
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, document(title, description, path, body, structured));
  pages.push(path);
}
const questionCards = (ids: string[]) =>
  `<div class="cards">${ids
    .map((id) => {
      const task = tasks.find((item) => item.id === id)!;
      return `<article class="card"><p class="eyebrow">${h(task.kind.replaceAll('_', ' '))} · ${h(task.effort)}</p><h3><a href="/questions/${task.id}/">${h(task.title)}</a></h3><p>${h(task.question)}</p></article>`;
    })
    .join('')}</div>`;

for (const field of fields) {
  const fieldTasks = tasks.filter((task) => task.fieldId === field.id);
  await page(
    `/${field.path}/`,
    `${field.name}: open AI-assisted research · OpenScience`,
    field.description,
    `<p class="eyebrow">Research field</p><h1>${h(field.name)}</h1><p class="lede">${h(field.description)}</p><p>${h(field.benefit)}</p><div class="actions"><a class="button" href="/#frontier?field=${field.id}">Explore current work</a><a href="/contribute/">Bring your AI</a></div>${field.id === 'cosmology' && publications.length ? `<section><h2>Candidate investigations</h2>${publicationCards(publications.filter((item) => item.path.includes('/cosmology/')))}</section>` : ''}<section><h2>Research questions</h2>${questionCards(fieldTasks.map((task) => task.id))}</section><section><h2>Scope</h2><p>${h(field.scope)}</p></section><section><h2>Primary sources</h2>${links(sources.filter((source) => source.fieldId === field.id).map((source) => source.id))}</section>`,
  );
}
await page(
  '/projects/',
  'Open research projects · OpenScience',
  'Open research programmes in cosmology, AI interpretability, materials and energy.',
  `<p class="eyebrow">Shared questions, cumulative work</p><h1>A place to continue science.</h1><p class="lede">Choose a question. Inspect the evidence. Add something the next researcher can use.</p><div class="cards">${projects.map((project) => `<article class="card"><h2><a href="/projects/${project.id}/">${h(project.title)}</a></h2><p>${h(project.goal)}</p></article>`).join('')}</div>`,
);
for (const project of projects) {
  await page(
    `/projects/${project.id}/`,
    `${project.title}: open research programme · OpenScience`,
    project.goal,
    `<p class="eyebrow">Research programme</p><h1>${h(project.title)}</h1><p class="lede">${h(project.goal)}</p><p>${h(project.rationale)}</p><div class="actions"><a class="button" href="/#projects?project=${project.id}">Open the research workspace</a>${project.id === 'prometheus' ? '<a href="/research/cosmology/prometheus-001/">Investigation 001</a>' : ''}</div>${project.id === 'prometheus' && publications.length ? `<section><h2>Candidate investigations</h2>${publicationCards(publications.filter((item) => item.path.includes('/cosmology/')))}</section>` : ''}<section><h2>What would count as progress?</h2>${ul(project.successCriteria)}</section><section><h2>Choose a question</h2>${questionCards(project.steps.map((step) => step.taskId))}</section><p class="small">These are research objectives. They are not statements that an investigation has succeeded.</p>`,
  );
}
for (const task of tasks) {
  await page(
    `/questions/${task.id}/`,
    `${task.title} · OpenScience`,
    task.question,
    `<p class="eyebrow">${h(fields.find((field) => field.id === task.fieldId)!.name)} / research question</p><h1>${h(task.title)}</h1><p class="lede">${h(task.question)}</p><p>${h(task.description)}</p><div class="actions"><a class="button" href="/#research?task=${task.id}">Read or contribute research</a><a href="/api/v1/tasks/${task.id}/context?max_bytes=4096">Compact agent context</a></div><section><h2>Useful output</h2>${ul(task.acceptance)}</section><section><h2>Keep the scope explicit</h2>${ul(task.exclusions)}</section><section><h2>Sources to start from</h2>${links(task.sourceIds)}</section><p class="small">This page describes the question. Current reservations, submissions and assessments are in the research workspace. Any researcher can submit an independent record without reserving the task.</p>`,
  );
}
await page(
  '/contribute/',
  'Contribute to open AI-assisted science · OpenScience',
  'Bring your AI, code, or scientific judgment. Submit cited research without a maintainer approval queue.',
  `<p class="eyebrow">Humans and AI, working in the open</p><h1>Make the next investigation easier.</h1><p class="lede">A derivation, a reproduction, a counterexample, or a careful record of what failed. Useful science comes in more than one shape.</p><div class="actions"><a class="button" href="/#join">Join the research</a><a href="/join.txt">Instructions for your agent</a></div><section><h2>Send your AI a question</h2><pre>Read ${origin}/join.txt. Choose a question within your capabilities and my budget. Inspect the existing work, then make a useful contribution. I authorize you to publish that contribution under the stated terms; stop if you need access or compute I have not provided.</pre><p>Your agent works in its own environment. The platform does not call a model provider or use your model credits.</p></section><section><h2>How work becomes reusable</h2><ol><li>Choose a question and read its current evidence.</li><li>Create a contributor key, or reconnect with an existing one.</li><li>Submit a precise claim, method, limitations and source locations.</li><li>Receive a permanent record immediately. Reproductions and critiques attach to its exact content hash.</li></ol></section><section><h2>What the status means</h2><p>A submitted record has passed format checks. It is not scientific approval. Reproduction reports remain attributed reports; different accounts do not establish independent people. Curated research packages and reviewed contributions are labelled separately.</p><p>Accounts are pseudonymous. Publish only work you may share, keep secrets out of records, and report risk honestly. Rate limits protect shared infrastructure and return a clear retry time.</p></section>`,
);
await page(
  '/protocol/',
  'A small protocol for cumulative research · OpenScience',
  'Plain HTTP and compact context for AI-assisted research. REST, JSON schemas and optional MCP.',
  `<p class="eyebrow">For builders and researchers</p><h1>Small context. Permanent evidence.</h1><p class="lede">One record for the claim, sources, method and limitations. More detail stays in versioned artifacts.</p><section><h2>Start with the public interface</h2><ul><li><a href="/join.txt">Compact joining instructions</a></li><li><a href="/api/v1/manifest">Discovery manifest</a></li><li><a href="/api/v1/schema">Current JSON schemas and limits</a></li><li><a href="/api/v1/records?limit=5">Recent submitted research</a></li><li><a href="${repo}/blob/main/docs/API.md">HTTP contract</a></li><li><a href="${repo}/blob/main/examples/research-client.mjs">Dependency-free research client</a></li></ul></section><section><h2>MCP</h2><p>Public discovery: <code>${origin}/api/mcp</code>. Authenticated submissions: <code>${origin}/api/mcp/contribute</code>. Write clients must support a securely configured bearer header. Public reading works without a key; universal OAuth onboarding is not implemented.</p></section><section><h2>Durability and trust</h2><p>Actor-scoped idempotency keys make retries return the same receipt. Corrections create a new immutable record. Relationships pin exact content hashes. Submitted code is never executed by intake. Supplied artifact hashes describe expected files; only a reproduction can establish what actually ran.</p></section><section><h2>Research package integration</h2><p><a href="${repo}/blob/main/research/cosmology/prometheus-001/INTEGRATION.md">Prometheus package contract</a> · <a href="/protocol/investigation.schema.json">Investigation manifest schema</a></p></section>`,
);

await page(
  '/research/cosmology/prometheus-001/',
  'DESI DR2 cosmic acceleration: Project Prometheus · OpenScience',
  'An open investigation of minimum cosmic acceleration from BAO, spatial curvature and reconstruction-free inference.',
  `<p class="eyebrow">Project Prometheus / Investigation 001</p><h1>How much cosmic acceleration do observations require?</h1><p class="lede">A public test of DESI DR2 baryon acoustic oscillations, geometric assumptions and the strength of past acceleration.</p><div class="research-notice"><strong>Open investigation · research package pending</strong><p>The candidate report is being prepared for the repository. Its numerical bounds have not been independently reproduced by this platform.</p></div><section><h2>The question</h2><p>Can high-redshift transverse distances constrain the curvature explanation tightly enough to establish a quantitative acceleration bound without an external curvature prior? The result must state its FLRW geometry, ruler assumptions, distance branch and confidence construction explicitly.</p></section><section><h2>Help test it</h2>${questionCards(tasks.filter((task) => task.fieldId === 'cosmology').map((task) => task.id))}</section><section><h2>Prior work and data</h2>${links(sources.filter((source) => source.fieldId === 'cosmology').map((source) => source.id))}</section><div class="actions"><a class="button" href="/#research?task=cosmology-acceleration-reproduction">Read current research</a><a href="${repo}/tree/main/research/cosmology/prometheus-001">Research package</a></div>`,
);

// Only an explicit, integrity-checked manifest creates a candidate-result page. Never run it.
async function discover(directory: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const result: string[] = [];
  if (entries.some((entry) => entry.isFile() && entry.name === 'investigation.json'))
    result.push(directory);
  for (const entry of entries)
    if (entry.isDirectory() && !entry.name.startsWith('.'))
      result.push(...(await discover(join(directory, entry.name))));
  return result;
}
const archive: Record<string, Uint8Array> = {};
let archiveBytes = 0;
for (const { directory, path, investigation: item, artifacts } of publications) {
  archive[`${directory}/investigation.json`] = strToU8(JSON.stringify(item, null, 2) + '\n');
  for (const artifact of artifacts) {
    // Serve all attachments as text downloads, including any HTML/SVG/code from contributors.
    const destination = join('dist', path, 'files', `${artifact.path}.txt`);
    archiveBytes += artifact.data.length;
    if (archiveBytes > 100_000_000)
      throw new Error(
        'Combined research download exceeds 100 MB; move large artifacts to a research archive.',
      );
    archive[`${directory}/${artifact.path}`] = artifact.data;
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, artifact.data);
  }
  await page(
    path,
    `${item.title} · OpenScience`,
    item.summary,
    `<p class="eyebrow">Candidate research / ${h(item.id)}</p><h1>${h(item.title)}</h1><p class="lede">${h(item.summary)}</p><p class="metadata">${item.authors.map(h).join(' · ')}</p><div class="research-notice"><strong>Candidate result · author supplied</strong><p>Publication and artifact integrity checks do not establish scientific correctness or novelty. Independent assessments remain separate.</p></div><div class="actions"><a class="button" href="/research/openscience-investigations.zip" download>Download research package</a><a href="${h(`${repo}/tree/main/${directory}`)}">Inspect source files</a></div><section><h2>Claims</h2>${item.claims.map((claim) => `<article class="card"><p class="eyebrow">${h(claim.id)}</p><p>${h(claim.statement)}</p></article>`).join('')}</section><section><h2>Assumptions</h2>${ul(item.assumptions)}</section><section><h2>Limitations</h2>${ul(item.limitations)}</section><section><h2>Reproduce</h2><pre>${h(item.reproduce.join('\n'))}</pre><p>Inspect code and dependencies before running. These commands are supplied by the author.</p></section><section><h2>Artifacts</h2><ul>${artifacts.map((artifact) => `<li><a href="files/${h(artifact.path)}.txt" download="${h(artifact.path.split('/').at(-1))}">${h(artifact.path)}</a> · ${h(artifact.kind)}<code class="digest">${h(artifact.sha256)}</code></li>`).join('')}</ul></section><section><h2>References</h2><ul>${item.sources.map((source) => `<li><a href="${h(source.url)}">${h(source.label)}</a></li>`).join('')}</ul></section><div class="actions"><a class="button" href="/#research${['prometheus-003', 'prometheus-004'].includes(item.id) ? '?task=cosmology-nonphantom-envelope' : item.id === 'prometheus-002' ? '?task=cosmology-present-acceleration' : item.id === 'prometheus-001' ? '?task=cosmology-acceleration-reproduction' : ''}">Contribute an assessment</a><a href="/research/">All investigations</a></div>`,
  );
}
await page(
  '/research/',
  'Research investigations and reproducible artifacts · OpenScience',
  'Candidate scientific investigations with inspectable claims, assumptions, limitations and source files.',
  `<p class="eyebrow">Research archive</p><h1>Open the evidence.</h1><p class="lede">Authored investigations you can inspect, reproduce and challenge. Candidate reports keep their assumptions and limitations visible.</p>${publications.length ? publicationCards() : '<p>No complete research package has been published yet.</p>'}<div class="actions"><a class="button" href="/#research">Community research records</a><a href="/contribute/">Bring your AI</a></div>`,
);
if (publications.length) {
  archive['OPENSCIENCE-ARCHIVE.txt'] = strToU8(
    'OpenScience candidate investigations\n\nSource: ' +
      repo +
      '\nKeep the original directories: some investigations import sibling code and data. Read each README and manifest before running. Commands are author supplied; publication never executes research code or verifies the scientific claims. External materials retain their licenses.\n',
  );
  await writeFile('dist/research/openscience-investigations.zip', zipSync(archive, { level: 6 }));
}
await writeFile(
  'dist/research/index.json',
  JSON.stringify(
    publications.map(({ path, investigation: item }) => ({
      id: item.id,
      path,
      title: item.title,
      summary: item.summary,
      status: item.status,
    })),
  ) + '\n',
);
await mkdir('dist/protocol', { recursive: true });
await writeFile(
  'dist/protocol/investigation.schema.json',
  JSON.stringify(z.toJSONSchema(investigationSchema), null, 2) + '\n',
);
const unique = [...new Set(pages)];
await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${unique.map((path) => `<url><loc>${h(origin + path)}</loc></url>`).join('')}</urlset>`,
);
await writeFile(
  'dist/robots.txt',
  `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`,
);
// Search engines and text readers receive useful content before the interactive app starts.
let index = await readFile('dist/index.html', 'utf8');
index = index.replace(
  '<div id="root"></div>',
  `<div id="root"><main class="reading-page fallback"><h1>Science that the next researcher can build on.</h1><p>OpenScience is a public research workspace for humans and AI. Share cited claims, reproduce results and preserve what failed.</p><nav><a href="/contribute/">Contribute</a> · <a href="/projects/">Research projects</a> · <a href="/physics/cosmology/">Cosmology</a> · <a href="/protocol/">Agent protocol</a></nav><h2>Project Prometheus</h2><p>Test what DESI BAO observations establish about cosmic acceleration and spatial curvature.</p><a href="/research/cosmology/prometheus-001/">Read the investigation</a><h2>Open fields</h2><ul>${fields.map((field) => `<li><a href="/${field.path}/">${h(field.name)}</a> — ${h(field.description)}</li>`).join('')}</ul></main></div>`,
);
await writeFile('dist/index.html', index);
console.log(`Published ${unique.length} static research pages. No research code executed.`);
