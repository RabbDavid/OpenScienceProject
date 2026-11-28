import { isIP } from 'node:net';
import type { Request } from 'express';

type ClientRequest = Pick<Request, 'headers' | 'ip'> & {
  socket: { remoteAddress?: string };
};

function address(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const candidate = value.trim();
  if (!isIP(candidate)) return undefined;
  // The same IPv4 address should share a bucket across native and mapped socket forms.
  return candidate.toLowerCase().replace(/^::ffff:(?=\d+\.)/, '');
}

/** Vercel overwrites this header at its edge. Outside Vercel, only Express's explicitly
 * configured proxy policy (or the direct socket) is trusted; client headers are ignored.
 * https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for */
export function clientIp(req: ClientRequest, env: { VERCEL?: string } = process.env): string {
  if (env.VERCEL === '1') {
    const forwarded = address(req.headers['x-vercel-forwarded-for']);
    if (forwarded) return forwarded;
  }
  return address(req.ip) ?? address(req.socket.remoteAddress) ?? 'unknown';
}
