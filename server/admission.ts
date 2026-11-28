import type { RequestHandler } from 'express';
import type { Store as RateLimitStore } from 'express-rate-limit';
import { ApiError } from './store.ts';

const queries: Record<string, readonly string[]> = {
  '/api/v1/skills': ['ids'],
  '/api/v1/sources': ['field'],
  '/api/v1/papers': ['field', 'q', 'limit', 'offset'],
  '/api/v1/projects': ['field'],
  '/api/v1/tasks': ['field', 'project', 'status', 'q', 'limit', 'offset'],
  '/api/v1/contributions': ['task', 'status', 'limit', 'offset'],
  '/api/v1/events': ['after', 'limit'],
  '/api/v1/records': ['task', 'field', 'limit', 'cursor'],
};

export function limitedRequestPath(value: string) {
  const path = value.toLowerCase().replace(/\/+$/, '') || '/';
  return (
    path !== '/api/health' &&
    (path === '/api' ||
      path.startsWith('/api/') ||
      path.startsWith('/records/') ||
      path === '/.well-known/openscience.json')
  );
}

/** Fixed process-local window with bounded memory, including unfamiliar-client floods.
 * Persistent research budgets remain separate; this does not limit CDN invocations. */
export function boundedRequestStore(clock = Date.now): RateLimitStore {
  let windowMs = 60_000;
  let resetAt = clock() + windowMs;
  const counts = new Map<string, number>();
  const refresh = () => {
    if (clock() >= resetAt) {
      counts.clear();
      resetAt = clock() + windowMs;
    }
  };
  const bucket = (client: string) =>
    counts.has(client) || counts.size < 10_000 ? client : 'overflow';
  return {
    localKeys: true,
    init(options) {
      windowMs = options.windowMs;
      resetAt = clock() + windowMs;
      counts.clear();
    },
    increment(client) {
      refresh();
      const key = bucket(client);
      const totalHits = (counts.get(key) ?? 0) + 1;
      counts.set(key, totalHits);
      return { totalHits, resetTime: new Date(resetAt) };
    },
    decrement(client) {
      refresh();
      const key = bucket(client);
      if (counts.has(key)) counts.set(key, Math.max(0, counts.get(key)! - 1));
    },
    resetKey(client) {
      refresh();
      counts.delete(bucket(client));
    },
    resetAll() {
      counts.clear();
      resetAt = clock() + windowMs;
    },
  };
}

/** URL/query admission follows the standard limiter, before body parsing or database work. */
export function requestAdmission(): RequestHandler {
  return (req, _res, next) => {
    const path = req.path.toLowerCase().replace(/\/+$/, '') || '/';
    if (!limitedRequestPath(path)) {
      next();
      return;
    }
    if (Buffer.byteLength(req.originalUrl, 'utf8') > 2048) {
      next(new ApiError(414, 'request_target_too_long', 'Request URL exceeds 2048 UTF-8 bytes.'));
      return;
    }
    const allowed =
      req.method === 'GET' || req.method === 'HEAD'
        ? (queries[path] ??
          (/^\/api\/v1\/tasks\/[^/]+\/context$/.test(path) ||
          /^\/api\/v1\/projects\/[^/]+$/.test(path) ||
          /^\/api\/v1\/notes\/[^/]+$/.test(path)
            ? ['max_bytes']
            : /^\/api\/v1\/records\/[^/]+\/reviews$/.test(path)
              ? ['limit', 'cursor']
              : /^\/api\/v1\/tasks\/[^/]+\/notes$/.test(path)
                ? ['limit', 'offset']
                : /^\/api\/v1\/contributions\/[^/]+$/.test(path)
                  ? ['revision']
                  : []))
        : [];
    for (const [key, value] of Object.entries(req.query)) {
      if (!allowed.includes(key) || typeof value !== 'string' || value.length > 200) {
        next(
          new ApiError(
            400,
            'invalid_query',
            'Use only the documented query parameters, once each, with values at most 200 characters.',
          ),
        );
        return;
      }
    }
    next();
  };
}
