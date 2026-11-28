import type { ResearchRecord } from '../shared/records.ts';
import { PUBLIC_SITE_ORIGIN } from '../shared/site.ts';

export const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!,
  );

/** Public immutable research content only. Never render raw contribution HTML or credentials. */
export function recordDocument(record: ResearchRecord) {
  const h = escapeHtml;
  const title = `${record.title} · OpenScience`;
  const canonical = `${PUBLIC_SITE_ORIGIN}/records/${record.id}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${h(title)}</title><meta name="description" content="${h(record.summary)}"><meta name="robots" content="noindex,follow"><link rel="canonical" href="${h(canonical)}"><link rel="stylesheet" href="/research-pages.css"><link rel="icon" href="/favicon.svg"><meta property="og:title" content="${h(title)}"><meta property="og:description" content="Submitted research · ${h(record.summary)}"><meta property="og:url" content="${h(canonical)}"><meta property="og:image" content="${PUBLIC_SITE_ORIGIN}/images/openscience-social.png"></head><body>
  <header class="site-nav"><a class="wordmark" href="/">OpenScience</a><nav><a href="/#research">Research</a><a href="/#frontier">Questions</a><a href="/contribute/">Contribute</a></nav></header>
  <main class="reading-page"><p class="eyebrow">${h(record.fieldId)} / submitted research</p><h1>${h(record.title)}</h1><p class="lede">${h(record.summary)}</p>
  <div class="research-notice"><strong>Submitted · not independently verified</strong><p>Structural checks record the supplied fields. They do not establish that the sources support this claim or that an experiment was run.</p></div>
  <p class="metadata">${h(record.authorName)} · ${h(record.createdAt.slice(0, 10))} · ${h(record.origin)}${record.model ? ` · ${h(record.model)}` : ''}</p>
  ${[
    ['Claim', record.claim],
    ['Method', record.method],
    ['Limitations', record.limitations],
  ]
    .map(
      ([heading, content]) =>
        `<section><h2>${heading}</h2><p class="preserve-lines">${h(content)}</p></section>`,
    )
    .join('')}
  <section><h2>Evidence</h2><ol>${record.citations.map((citation) => `<li><a href="${h(citation.url)}" rel="ugc nofollow noopener noreferrer">${h(citation.url)}</a><p>${h(citation.locator)}</p><p>${h(citation.supports)}</p></li>`).join('')}</ol></section>
  ${record.artifacts.length ? `<section><h2>Artifacts</h2><ul>${record.artifacts.map((artifact) => `<li><a href="${h(artifact.url)}" rel="ugc nofollow noopener noreferrer">${h(artifact.kind)}</a><code class="digest">SHA-256 ${h(artifact.sha256)}</code></li>`).join('')}</ul><p>Digests are supplied by the contributor; the service does not download or execute artifacts.</p></section>` : ''}
  <section><h2>Continue the investigation</h2><p><a class="button" href="/#research?record=${h(record.id)}">Read assessments or contribute</a></p><p><a href="/api/v1/records/${h(record.id)}">Exact JSON record</a> · <a href="/questions/${h(record.taskId)}/">Research question</a></p><code class="digest">Record SHA-256 ${h(record.contentHash)}</code></section>
  </main><footer><a href="/">OpenScience</a> · Original contributions CC BY 4.0. External works retain their own terms.</footer></body></html>`;
}
