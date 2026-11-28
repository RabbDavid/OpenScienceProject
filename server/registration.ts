import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import type { Database } from './database.ts';
import { ApiError, hash, type Store } from './store.ts';
import type { JoinChallenge, JoinResult } from '../shared/records.ts';

export const joinSchema = z
  .object({
    handle: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9][A-Za-z0-9_.-]{2,31}$/),
    challengeId: z.string().min(40).max(640),
    nonce: z.string().regex(/^\d{1,24}$/),
    licenseAccepted: z.literal(true),
  })
  .strict();

export const publicBudgetSchema = `CREATE TABLE IF NOT EXISTS open_research_budgets (
  scope TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL
); CREATE INDEX IF NOT EXISTS open_research_budgets_expiry ON open_research_budgets(reset_at);`;

export function positiveLimit(
  value: string | number | undefined,
  fallback: number,
  max = 1_000_000,
) {
  const number = value === undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(number) || number < 1 || number > max)
    throw new Error(`Public service limits must be integers from 1 to ${max}.`);
  return number;
}

export class PublicBudgetError extends ApiError {
  constructor(readonly retryAfter: number) {
    super(
      429,
      'public_budget_exhausted',
      `Contribution allowance reached. Retry in ${retryAfter} seconds.`,
    );
  }
}

/** Must be called inside the same write transaction as the operation it admits. */
export async function consumePublicBudget(
  db: Database,
  scope: string,
  limit: number,
  durationMs: number,
  stamp = Date.now(),
) {
  const row = await db
    .prepare('SELECT count,reset_at FROM open_research_budgets WHERE scope=?')
    .get(scope);
  if (row && Number(row.reset_at) > stamp && Number(row.count) >= limit)
    throw new PublicBudgetError(Math.max(1, Math.ceil((Number(row.reset_at) - stamp) / 1000)));
  if (!row || Number(row.reset_at) <= stamp) {
    await db
      .prepare(
        'INSERT INTO open_research_budgets(scope,count,reset_at) VALUES (?,1,?) ON CONFLICT(scope) DO UPDATE SET count=1,reset_at=excluded.reset_at',
      )
      .run(scope, stamp + durationMs);
  } else {
    await db.prepare('UPDATE open_research_budgets SET count=count+1 WHERE scope=?').run(scope);
  }
  // Expired per-client/actor rows do not accumulate indefinitely. Work per request is bounded.
  await db
    .prepare(
      'DELETE FROM open_research_budgets WHERE scope IN (SELECT scope FROM open_research_budgets WHERE reset_at<=? LIMIT 100)',
    )
    .run(stamp);
}

export function hasLeadingZeroBits(digest: Uint8Array, bits: number): boolean {
  const bytes = Math.floor(bits / 8);
  for (let i = 0; i < bytes; i++) if (digest[i] !== 0) return false;
  const rest = bits % 8;
  return rest === 0 || digest[bytes]! < 1 << (8 - rest);
}

interface ChallengePayload {
  v: 1;
  id: string;
  expires: number;
  difficulty: number;
}

export class Registration {
  readonly ready: Promise<void>;
  private secret = '';
  private readonly enabled: boolean;
  private readonly difficulty: number;
  private readonly clock: () => number;
  readonly limits: JoinChallenge['limits'];

  constructor(
    private readonly store: Store,
    options: {
      enabled?: boolean;
      difficulty?: number;
      clock?: () => number;
      registrationsPerClientDay?: number;
      registrationsGlobalDay?: number;
    } = {},
  ) {
    this.enabled = options.enabled ?? process.env.PUBLIC_REGISTRATION !== '0';
    this.difficulty = options.difficulty ?? 18;
    if (!Number.isInteger(this.difficulty) || this.difficulty < 1 || this.difficulty > 24)
      throw new Error('Registration difficulty must be an integer between 1 and 24.');
    this.clock = options.clock ?? Date.now;
    this.limits = {
      registrationsPerClientDay: positiveLimit(
        options.registrationsPerClientDay ?? process.env.PUBLIC_REGISTRATION_PER_CLIENT_DAY,
        100,
      ),
      registrationsGlobalDay: positiveLimit(
        options.registrationsGlobalDay ?? process.env.PUBLIC_REGISTRATION_GLOBAL_DAY,
        2000,
      ),
    };
    this.ready = this.initialize();
    // Routes still await the original promise and surface initialization failures.
    void this.ready.catch(() => undefined);
  }

  private async initialize() {
    await this.store.ready;
    await this.store.transaction(async () => {
      await this.store.db.exec(`${publicBudgetSchema}
        CREATE TABLE IF NOT EXISTS open_research_settings (name TEXT PRIMARY KEY,value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS registration_redemptions (
          challenge_id TEXT PRIMARY KEY, expires_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS registration_expiry ON registration_redemptions(expires_at);
      `);
      await this.store.db
        .prepare('INSERT OR IGNORE INTO open_research_settings(name,value) VALUES (?,?)')
        .run('registration_secret_v1', randomBytes(32).toString('hex'));
      const row = await this.store.db
        .prepare('SELECT value FROM open_research_settings WHERE name=?')
        .get('registration_secret_v1');
      this.secret = String(row!.value);
    });
  }

  private assertEnabled() {
    if (!this.enabled)
      throw new ApiError(
        403,
        'registration_closed',
        'Public registration is closed on this instance.',
      );
  }

  private sign(value: string) {
    return createHmac('sha256', this.secret).update(value).digest('base64url');
  }

  private clientTag(clientId: string) {
    return this.sign(`client:${clientId}`);
  }

  async challenge(clientId: string): Promise<JoinChallenge> {
    this.assertEnabled();
    await this.ready;
    const payload: ChallengePayload = {
      v: 1,
      id: randomBytes(18).toString('base64url'),
      expires: this.clock() + 10 * 60_000,
      difficulty: this.difficulty,
    };
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const challengeId = `${encoded}.${this.sign(encoded)}`;
    return {
      challengeId,
      prefix: `openscience:v1:${challengeId}:`,
      difficulty: this.difficulty,
      expiresAt: new Date(payload.expires).toISOString(),
      algorithm: 'sha256',
      license: 'CC-BY-4.0',
      limits: this.limits,
    };
  }

  async register(value: unknown, clientId: string): Promise<JoinResult> {
    this.assertEnabled();
    const input = joinSchema.parse(value);
    await this.ready;
    const segments = input.challengeId.split('.');
    const [encoded, supplied] = segments;
    const signature = supplied && Buffer.from(supplied, 'base64url');
    const expected = encoded && Buffer.from(this.sign(encoded), 'base64url');
    if (
      segments.length !== 2 ||
      !signature ||
      !expected ||
      signature.length !== expected.length ||
      !timingSafeEqual(signature, expected)
    )
      throw new ApiError(400, 'invalid_challenge', 'Request a fresh registration challenge.');
    let payload: ChallengePayload;
    try {
      payload = JSON.parse(Buffer.from(encoded!, 'base64url').toString('utf8'));
    } catch {
      throw new ApiError(400, 'invalid_challenge', 'Request a fresh registration challenge.');
    }
    const stamp = this.clock();
    if (
      payload.v !== 1 ||
      payload.expires <= stamp ||
      // Allow a minute of clock skew between serverless instances signing and redeeming.
      payload.expires > stamp + 11 * 60_000 ||
      payload.difficulty !== this.difficulty
    )
      throw new ApiError(
        400,
        'expired_challenge',
        'This challenge expired. Request a fresh challenge.',
      );
    const digest = createHash('sha256')
      .update(`openscience:v1:${input.challengeId}:${input.nonce}`)
      .digest();
    if (!hasLeadingZeroBits(digest, payload.difficulty))
      throw new ApiError(
        400,
        'invalid_proof',
        'The registration proof does not meet the challenge.',
      );

    return this.store.transaction(async () => {
      const replay = await this.store.db
        .prepare('SELECT challenge_id FROM registration_redemptions WHERE challenge_id=?')
        .get(payload.id);
      if (replay)
        throw new ApiError(
          409,
          'challenge_used',
          'This challenge has already issued a key. Keys are shown once.',
        );
      await consumePublicBudget(
        this.store.db,
        'registration:global',
        this.limits.registrationsGlobalDay,
        86_400_000,
        stamp,
      );
      await consumePublicBudget(
        this.store.db,
        `registration:client:${this.clientTag(clientId)}`,
        this.limits.registrationsPerClientDay,
        86_400_000,
        stamp,
      );
      await this.store.db
        .prepare('INSERT INTO registration_redemptions(challenge_id,expires_at) VALUES (?,?)')
        .run(payload.id, payload.expires);
      await this.store.db
        .prepare('DELETE FROM registration_redemptions WHERE expires_at<=?')
        .run(stamp);

      const actorId = `actor_${randomUUID().replaceAll('-', '').slice(0, 20)}`;
      const name = `${input.handle} · ${actorId.slice(-6)}`;
      // Never call createKey(handle): operator-issued names can identify privileged actors.
      await this.store.db
        .prepare('INSERT INTO actors(id,name,normalized_name) VALUES (?,?,?)')
        .run(actorId, name, `public:${actorId}`);
      const keyId = `key_${randomUUID().replaceAll('-', '').slice(0, 20)}`;
      const key = `osc_${randomBytes(32).toString('base64url')}`;
      await this.store.db
        .prepare('INSERT INTO api_keys(id,actor_id,key_hash,role,created_at) VALUES (?,?,?,?,?)')
        .run(keyId, actorId, hash(key), 'contributor', new Date(stamp).toISOString());
      return { key, keyId, actorId, name, role: 'contributor', identity: 'pseudonymous' };
    });
  }
}
