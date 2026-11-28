import { lstat, readFile } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { z } from 'zod';

const text = (max: number) => z.string().trim().min(1).max(max);
const httpsUrl = z
  .string()
  .url()
  .max(1500)
  .refine((value) => {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  });
export const investigationSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]{2,79}$/),
    title: text(180),
    summary: text(1600),
    status: z.literal('candidate'),
    authors: z.array(text(120)).min(1).max(30),
    assumptions: z.array(text(1000)).min(1).max(25),
    claims: z
      .array(z.object({ id: text(80), statement: text(3000) }).strict())
      .min(1)
      .max(30),
    limitations: z.array(text(1000)).min(1).max(25),
    sources: z
      .array(z.object({ label: text(300), url: httpsUrl }).strict())
      .min(1)
      .max(40),
    artifacts: z
      .array(
        z
          .object({
            path: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_./-]{0,199}$/),
            kind: z.enum(['code', 'data', 'report', 'result', 'environment']),
            sha256: z.string().regex(/^[a-f0-9]{64}$/),
          })
          .strict(),
      )
      .max(100),
    reproduce: z.array(text(500)).max(12),
  })
  .strict();

/** Build-time integrity checks only. Research code is copied as inert text, never executed. */
export async function readResearchPackage(directory: string) {
  const root = resolve(directory);
  const manifestPath = resolve(root, 'investigation.json');
  const manifestStat = await lstat(manifestPath);
  if (!manifestStat.isFile() || manifestStat.isSymbolicLink() || manifestStat.size > 65_536)
    throw new Error('Research manifest must be a regular file no larger than 64 KiB.');
  const source = await readFile(manifestPath, 'utf8');
  if (Buffer.byteLength(source) > 65_536) throw new Error('Research manifest exceeds 64 KiB.');
  const investigation = investigationSchema.parse(JSON.parse(source));
  const seen = new Set<string>();
  let totalBytes = 0;
  const artifacts = [];
  for (const artifact of investigation.artifacts) {
    if (seen.has(artifact.path)) throw new Error('Duplicate artifact path.');
    seen.add(artifact.path);
    const segments = artifact.path.split('/');
    if (
      segments.some(
        (segment) =>
          !segment ||
          segment === '.' ||
          segment === '..' ||
          segment.startsWith('.') ||
          /^(node_modules|data-private)$/i.test(segment),
      )
    )
      throw new Error('Artifact path must remain inside the public research package.');
    const path = resolve(root, artifact.path);
    if (relative(root, path).startsWith(`..${sep}`))
      throw new Error('Artifact path escapes its package.');
    let parent = root;
    for (const segment of segments) {
      parent = resolve(parent, segment);
      if ((await lstat(parent)).isSymbolicLink())
        throw new Error('Research artifacts cannot be symbolic links.');
    }
    const stat = await lstat(path);
    if (!stat.isFile() || stat.size > 25_000_000)
      throw new Error(
        'Research artifacts must be files no larger than 25 MB; link larger data externally.',
      );
    totalBytes += stat.size;
    if (totalBytes > 75_000_000)
      throw new Error('Research package exceeds the 75 MB publication budget.');
    const data = await readFile(path);
    if (createHash('sha256').update(data).digest('hex') !== artifact.sha256)
      throw new Error(`Artifact digest mismatch: ${artifact.path}`);
    artifacts.push({ ...artifact, data });
  }
  return { investigation, artifacts };
}
