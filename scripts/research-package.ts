import { constants } from 'node:fs';
import { lstat, open } from 'node:fs/promises';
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

/** Read and size-check one opened object, rather than checking a path and reopening it. */
async function packageFile(root: string, name: string, maxBytes: number, message: string) {
  const path = resolve(root, name);
  const handle = await open(
    path,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0),
  ).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ELOOP')
      throw new Error(`${message} Research artifacts cannot be symbolic links.`);
    throw error;
  });
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > maxBytes) throw new Error(message);
    const paths = [root];
    for (const segment of name.split('/')) paths.push(resolve(paths.at(-1)!, segment));
    const inspect = async () => {
      const entries = await Promise.all(paths.map((entry) => lstat(entry)));
      if (entries.some((entry) => entry.isSymbolicLink()))
        throw new Error(`${message} Research artifacts cannot be symbolic links.`);
      if (entries.slice(0, -1).some((entry) => !entry.isDirectory())) throw new Error(message);
      const leaf = entries.at(-1)!;
      if (leaf.dev !== stat.dev || leaf.ino !== stat.ino)
        throw new Error('Research package path changed while reading.');
      return entries;
    };
    // O_NOFOLLOW is a final-component guard. Check root/ancestors too, and fail closed
    // on detected replacements; these checks are not an atomic openat directory walk.
    const before = await inspect();
    const bytes = Buffer.allocUnsafe(stat.size + 1);
    let length = 0;
    while (length < bytes.length) {
      const { bytesRead } = await handle.read(bytes, length, bytes.length - length, null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    const after = await handle.stat();
    const afterPaths = await inspect();
    if (
      length !== stat.size ||
      after.size !== stat.size ||
      after.mtimeMs !== stat.mtimeMs ||
      after.ctimeMs !== stat.ctimeMs ||
      before.some(
        (entry, index) =>
          entry.dev !== afterPaths[index]!.dev || entry.ino !== afterPaths[index]!.ino,
      )
    )
      throw new Error('Research package changed while reading.');
    return bytes.subarray(0, length);
  } finally {
    await handle.close();
  }
}

/** Build-time integrity checks only. Research code is copied as inert text, never executed. */
export async function readResearchPackage(directory: string) {
  const root = resolve(directory);
  const source = await packageFile(
    root,
    'investigation.json',
    65_536,
    'Research manifest must be a regular file no larger than 64 KiB.',
  );
  const investigation = investigationSchema.parse(JSON.parse(source.toString('utf8')));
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
    const data = await packageFile(
      root,
      artifact.path,
      Math.min(25_000_000, 75_000_000 - totalBytes),
      'Research artifacts must be regular files no larger than 25 MB and the package no larger than 75 MB.',
    );
    totalBytes += data.length;
    if (totalBytes > 75_000_000)
      throw new Error('Research package exceeds the 75 MB publication budget.');
    if (createHash('sha256').update(data).digest('hex') !== artifact.sha256)
      throw new Error(`Artifact digest mismatch: ${artifact.path}`);
    artifacts.push({ ...artifact, data });
  }
  return { investigation, artifacts };
}
