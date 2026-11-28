import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { z } from 'zod';
import { ApiError, hash, type Identity, type Store } from './store.ts';
import { consumePublicBudget, positiveLimit, publicBudgetSchema } from './registration.ts';
import type {
  IntakeLimits,
  RecordPage,
  RecordReview,
  ResearchRecord,
  ResearchRecordCard,
} from '../shared/records.ts';

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const digest = z
  .string()
  .regex(/^[a-fA-F0-9]{64}$/)
  .transform((value) => value.toLowerCase());
const identifier = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const publicUrl = z
  .string()
  .trim()
  .max(1500)
  .url()
  .refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      !isIP(url.hostname.replace(/^\[|\]$/g, '')) &&
      url.hostname.includes('.') &&
      !/^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.)/i.test(url.hostname) &&
      !/\.(localhost|local|internal)$/i.test(url.hostname)
    );
  }, 'Use a public HTTPS URL without credentials.');
const artifactSchema = z
  .object({
    url: publicUrl,
    sha256: digest,
    kind: z.enum(['code', 'data', 'result', 'environment', 'report']),
  })
  .strict();
const provenance = {
  risk: z.enum(['low', 'uncertain', 'high']),
  origin: z.enum(['agent', 'human', 'human_with_ai', 'unspecified']).default('unspecified'),
  model: text(1, 80).optional(),
};

export const recordSchema = z
  .object({
    idempotencyKey: text(8, 120),
    taskId: identifier,
    taskRevision: z.number().int().positive(),
    title: text(12, 180),
    summary: text(40, 800),
    claim: text(40, 6000),
    method: text(25, 3000),
    limitations: text(25, 2000),
    citations: z
      .array(z.object({ url: publicUrl, locator: text(5, 300), supports: text(15, 600) }).strict())
      .min(1)
      .max(12),
    artifacts: z.array(artifactSchema).max(8).default([]),
    related: z
      .array(
        z
          .object({
            recordId: identifier,
            contentHash: digest,
            relation: z.enum(['supports', 'challenges', 'extends']),
          })
          .strict(),
      )
      .max(12)
      .default([]),
    supersedesId: identifier.optional(),
    ...provenance,
  })
  .strict();

export const recordReviewSchema = z
  .object({
    idempotencyKey: text(8, 120),
    targetHash: digest,
    outcome: z.enum(['reproduced', 'not_reproduced', 'critique']),
    summary: text(20, 800),
    method: text(25, 3000),
    body: text(40, 6000),
    artifacts: z.array(artifactSchema).max(8).default([]),
    ...provenance,
  })
  .strict()
  .refine((value) => value.outcome === 'critique' || value.artifacts.length > 0, {
    message: 'Reproduction reports require at least one artifact URL and SHA-256 digest.',
    path: ['artifacts'],
  });

export const recordModerationSchema = z
  .object({
    targetType: z.enum(['record', 'review']),
    targetId: identifier,
    expectedStatus: z.enum(['submitted', 'held']),
    decision: z.enum(['hold', 'release']),
    reason: text(20, 2000),
  })
  .strict();

const trust =
  'Submitted research and reviewer reports are unverified claims. Structural checks do not validate sources, execution, novelty or science. Different accounts do not prove independent people or models.';
const checks = [
  { id: 'schema', label: 'Required fields and size checked', passed: true },
  { id: 'citations', label: 'Source URLs and evidence locations supplied', passed: true },
  { id: 'artifacts', label: 'Supplied artifact digest formats checked', passed: true },
];
type Row = Record<string, unknown>;
const makeId = (prefix: string) => `${prefix}_${randomUUID().replaceAll('-', '').slice(0, 20)}`;
const payloadLimit = 24_576;

function bounded(value: unknown) {
  if (Buffer.byteLength(JSON.stringify(value), 'utf8') > payloadLimit)
    throw new ApiError(
      413,
      'record_too_large',
      `The normalized record exceeds ${payloadLimit} UTF-8 bytes.`,
    );
}

function pageOptions(options: { limit?: number; cursor?: string }) {
  const limit = options.limit ?? 20;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50)
    throw new ApiError(400, 'invalid_query', 'Use a limit from 1 to 50.');
  if (options.cursor !== undefined && !/^[1-9]\d{0,14}$/.test(options.cursor))
    throw new ApiError(400, 'invalid_cursor', 'Use the nextCursor returned by the previous page.');
  return { limit, cursor: options.cursor ? Number(options.cursor) : Number.MAX_SAFE_INTEGER };
}

function visibility(alias: string, reader?: Identity) {
  if (reader?.role === 'curator') return { sql: '1=1', params: [] as string[] };
  const publicSql = `(${alias}.status='submitted' AND ${alias}.risk='low')`;
  return reader
    ? { sql: `(${publicSql} OR ${alias}.author_id=?)`, params: [reader.id] }
    : { sql: publicSql, params: [] as string[] };
}

export class Intake {
  readonly ready: Promise<void>;
  readonly limits: IntakeLimits;
  constructor(
    private readonly store: Store,
    limits: Partial<IntakeLimits> = {},
  ) {
    this.limits = {
      recordsGlobalDay: positiveLimit(
        limits.recordsGlobalDay ?? process.env.PUBLIC_RECORDS_GLOBAL_DAY,
        10_000,
      ),
      recordsPerActorDay: positiveLimit(
        limits.recordsPerActorDay ?? process.env.PUBLIC_RECORDS_PER_ACTOR_DAY,
        100,
      ),
      writesPerActorMinute: positiveLimit(
        limits.writesPerActorMinute ?? process.env.PUBLIC_RECORD_WRITES_PER_ACTOR_MINUTE,
        20,
      ),
      reviewsGlobalDay: positiveLimit(
        limits.reviewsGlobalDay ?? process.env.PUBLIC_REVIEWS_GLOBAL_DAY,
        20_000,
      ),
      reviewsPerActorDay: positiveLimit(
        limits.reviewsPerActorDay ?? process.env.PUBLIC_REVIEWS_PER_ACTOR_DAY,
        100,
      ),
      recordsPerActorTotal: positiveLimit(
        limits.recordsPerActorTotal ?? process.env.PUBLIC_RECORDS_PER_ACTOR_TOTAL,
        10_000,
      ),
      maxPayloadBytes: payloadLimit,
    };
    this.ready = this.initialize();
    void this.ready.catch(() => undefined);
  }

  private async initialize() {
    await this.store.ready;
    await this.store.transaction(async () => {
      await this.store.db.exec(`${publicBudgetSchema}
        CREATE TABLE IF NOT EXISTS research_records (
          sequence INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE NOT NULL,
          task_id TEXT NOT NULL REFERENCES tasks(id), field_id TEXT NOT NULL,
          author_id TEXT NOT NULL REFERENCES actors(id), payload TEXT NOT NULL,
          content_hash TEXT NOT NULL, request_hash TEXT NOT NULL, idempotency_hash TEXT NOT NULL,
          risk TEXT NOT NULL CHECK(risk IN ('low','uncertain','high')),
          status TEXT NOT NULL CHECK(status IN ('submitted','held')), created_at TEXT NOT NULL,
          UNIQUE(author_id,idempotency_hash)
        );
        CREATE INDEX IF NOT EXISTS records_task ON research_records(task_id,sequence);
        CREATE INDEX IF NOT EXISTS records_field ON research_records(field_id,sequence);
        CREATE INDEX IF NOT EXISTS records_author_hash ON research_records(author_id,content_hash);
        CREATE TABLE IF NOT EXISTS research_record_reviews (
          sequence INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE NOT NULL,
          record_id TEXT NOT NULL REFERENCES research_records(id),
          author_id TEXT NOT NULL REFERENCES actors(id), payload TEXT NOT NULL,
          content_hash TEXT NOT NULL, request_hash TEXT NOT NULL, idempotency_hash TEXT NOT NULL,
          risk TEXT NOT NULL CHECK(risk IN ('low','uncertain','high')),
          status TEXT NOT NULL CHECK(status IN ('submitted','held')), created_at TEXT NOT NULL,
          UNIQUE(author_id,idempotency_hash)
        );
        CREATE INDEX IF NOT EXISTS record_reviews_target ON research_record_reviews(record_id,sequence);
        CREATE INDEX IF NOT EXISTS record_reviews_author ON research_record_reviews(author_id,sequence);
        CREATE TABLE IF NOT EXISTS research_record_moderation (
          sequence INTEGER PRIMARY KEY AUTOINCREMENT, target_type TEXT NOT NULL,
          target_id TEXT NOT NULL, reviewer_id TEXT NOT NULL REFERENCES actors(id),
          decision TEXT NOT NULL, reason TEXT NOT NULL, created_at TEXT NOT NULL
        );
      `);
    });
  }

  private async recordRow(id: string, reader?: Identity) {
    identifier.parse(id);
    const visible = visibility('r', reader);
    const row = await this.store.db
      .prepare(
        `SELECT r.*,a.name AS author_name FROM research_records r JOIN actors a ON a.id=r.author_id WHERE r.id=? AND ${visible.sql}`,
      )
      .get(id, ...visible.params);
    if (!row) throw new ApiError(404, 'record_not_found', 'This research record is not available.');
    return row;
  }

  private async toRecord(row: Row, reader?: Identity): Promise<ResearchRecord> {
    const visible = visibility('v', reader);
    const count = await this.store.db
      .prepare(
        `SELECT count(*) AS n FROM research_record_reviews v WHERE v.record_id=? AND ${visible.sql}`,
      )
      .get(String(row.id), ...visible.params);
    return {
      ...JSON.parse(String(row.payload)),
      id: String(row.id),
      sequence: Number(row.sequence),
      fieldId: String(row.field_id),
      authorId: String(row.author_id),
      authorName: String(row.author_name),
      status: String(row.status),
      contentHash: String(row.content_hash),
      createdAt: String(row.created_at),
      checks,
      verification: 'unreviewed',
      reviewCount: Number(count?.n ?? 0),
    } as ResearchRecord;
  }

  private toReview(row: Row): RecordReview {
    return {
      ...JSON.parse(String(row.payload)),
      id: String(row.id),
      recordId: String(row.record_id),
      reviewerId: String(row.author_id),
      reviewerName: String(row.author_name),
      status: String(row.status),
      contentHash: String(row.content_hash),
      createdAt: String(row.created_at),
      independence: 'different_account',
    } as RecordReview;
  }

  private receipt(value: ResearchRecord | RecordReview) {
    return {
      id: value.id,
      contentHash: value.contentHash,
      receivedAt: value.createdAt,
      status: value.status,
    };
  }

  async get(id: string, reader?: Identity) {
    await this.ready;
    return this.toRecord(await this.recordRow(id, reader), reader);
  }

  async list(
    options: { task?: string; field?: string; limit?: number; cursor?: string } = {},
    reader?: Identity,
  ): Promise<RecordPage> {
    await this.ready;
    const { limit, cursor } = pageOptions(options);
    const visible = visibility('r', reader);
    const clauses = [visible.sql, 'r.sequence<?'];
    const params: (string | number)[] = [...visible.params, cursor];
    if (options.task) {
      identifier.parse(options.task);
      clauses.push('r.task_id=?');
      params.push(options.task);
    }
    if (options.field) {
      identifier.parse(options.field);
      clauses.push('r.field_id=?');
      params.push(options.field);
    }
    const reportVisibility = visibility('v', reader);
    const rows = await this.store.db
      .prepare(
        `SELECT r.id,r.sequence,r.field_id,r.task_id,r.author_id,r.status,r.content_hash,r.created_at,
          a.name AS author_name,json_extract(r.payload,'$.title') AS title,
          json_extract(r.payload,'$.summary') AS summary,json_extract(r.payload,'$.origin') AS origin,
          (SELECT count(*) FROM research_record_reviews v WHERE v.record_id=r.id AND ${reportVisibility.sql}) AS review_count
          FROM research_records r JOIN actors a ON a.id=r.author_id
          WHERE ${clauses.join(' AND ')} ORDER BY r.sequence DESC LIMIT ?`,
      )
      .all(...reportVisibility.params, ...params, limit + 1);
    const items = rows.slice(0, limit).map((row) => ({
      id: String(row.id),
      sequence: Number(row.sequence),
      fieldId: String(row.field_id),
      taskId: String(row.task_id),
      title: String(row.title),
      summary: String(row.summary),
      authorId: String(row.author_id),
      authorName: String(row.author_name),
      status: String(row.status),
      contentHash: String(row.content_hash),
      createdAt: String(row.created_at),
      origin: String(row.origin),
      reviewCount: Number(row.review_count),
      verification: 'unreviewed',
    })) as ResearchRecordCard[];
    return {
      items,
      nextCursor: rows.length > limit ? String(items.at(-1)!.sequence) : null,
      trust,
      limits: this.limits,
    };
  }

  async submit(actor: Identity, value: unknown) {
    const input = recordSchema.parse(value);
    bounded(input);
    const { idempotencyKey, ...payload } = input;
    const serialized = JSON.stringify(payload);
    const contentHash = hash(serialized);
    const requestHash = hash(JSON.stringify(input));
    const idempotencyHash = hash(idempotencyKey);
    await this.ready;
    return this.store.transaction(async () => {
      const replay = await this.store.db
        .prepare(
          'SELECT id,request_hash FROM research_records WHERE author_id=? AND idempotency_hash=?',
        )
        .get(actor.id, idempotencyHash);
      if (replay) {
        if (replay.request_hash !== requestHash)
          throw new ApiError(
            409,
            'idempotency_conflict',
            'This idempotency key belongs to different content.',
          );
        const record = await this.get(String(replay.id), actor);
        return { record, receipt: this.receipt(record), replayed: true };
      }
      const task = await this.store.task(input.taskId);
      if (input.taskRevision > task.revision)
        throw new ApiError(
          409,
          'future_task_revision',
          'Read the task and cite a revision that exists.',
        );
      if (input.supersedesId) {
        const previous = await this.recordRow(input.supersedesId, actor);
        if (previous.author_id !== actor.id || previous.task_id !== input.taskId)
          throw new ApiError(
            403,
            'invalid_supersession',
            'A correction must refer to your own record on this task.',
          );
        if (input.risk === 'low' && (previous.status === 'held' || previous.risk !== 'low'))
          throw new ApiError(
            403,
            'restricted_supersession',
            'A public correction cannot link to a restricted record.',
          );
      }
      for (const relation of input.related) {
        const related = await this.recordRow(relation.recordId, actor);
        if (related.content_hash !== relation.contentHash)
          throw new ApiError(
            409,
            'related_hash_mismatch',
            'The related record hash does not match.',
          );
        if (input.risk === 'low' && (related.status === 'held' || related.risk !== 'low'))
          throw new ApiError(
            403,
            'restricted_relation',
            'Public records cannot link to restricted records.',
          );
      }
      const duplicate = await this.store.db
        .prepare('SELECT id FROM research_records WHERE author_id=? AND content_hash=?')
        .get(actor.id, contentHash);
      if (duplicate)
        throw new ApiError(
          409,
          'duplicate_record',
          `This exact record already exists: ${duplicate.id}.`,
        );
      await consumePublicBudget(
        this.store.db,
        'records:global:day',
        this.limits.recordsGlobalDay,
        86_400_000,
      );
      await consumePublicBudget(
        this.store.db,
        `records:actor:${actor.id}:day`,
        this.limits.recordsPerActorDay,
        86_400_000,
      );
      await consumePublicBudget(
        this.store.db,
        `records:actor:${actor.id}:minute`,
        this.limits.writesPerActorMinute,
        60_000,
      );
      const existing = await this.store.db
        .prepare('SELECT count(*) AS n FROM research_records WHERE author_id=?')
        .get(actor.id);
      if (Number(existing?.n ?? 0) >= this.limits.recordsPerActorTotal)
        throw new ApiError(
          429,
          'record_storage_limit',
          'This account reached its record allowance. Contact the operator.',
        );
      const id = makeId('rec');
      await this.store.db
        .prepare(
          'INSERT INTO research_records(id,task_id,field_id,author_id,payload,content_hash,request_hash,idempotency_hash,risk,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        )
        .run(
          id,
          task.id,
          task.fieldId,
          actor.id,
          serialized,
          contentHash,
          requestHash,
          idempotencyHash,
          input.risk,
          input.risk === 'low' ? 'submitted' : 'held',
          new Date().toISOString(),
        );
      const record = await this.get(id, actor);
      return { record, receipt: this.receipt(record), replayed: false };
    });
  }

  async reviews(
    recordId: string,
    options: { limit?: number; cursor?: string } = {},
    reader?: Identity,
  ) {
    await this.ready;
    await this.recordRow(recordId, reader);
    const { limit, cursor } = pageOptions(options);
    const visible = visibility('v', reader);
    const rows = await this.store.db
      .prepare(
        `SELECT v.*,a.name AS author_name FROM research_record_reviews v JOIN actors a ON a.id=v.author_id WHERE v.record_id=? AND v.sequence<? AND ${visible.sql} ORDER BY v.sequence DESC LIMIT ?`,
      )
      .all(recordId, cursor, ...visible.params, limit + 1);
    return {
      items: rows.slice(0, limit).map((row) => this.toReview(row)),
      nextCursor: rows.length > limit ? String(rows[limit - 1]!.sequence) : null,
      trust,
    };
  }

  async review(actor: Identity, recordId: string, value: unknown) {
    const input = recordReviewSchema.parse(value);
    bounded(input);
    const { idempotencyKey, ...payload } = input;
    const serialized = JSON.stringify(payload);
    const requestHash = hash(JSON.stringify({ recordId, ...input }));
    const idempotencyHash = hash(idempotencyKey);
    await this.ready;
    return this.store.transaction(async () => {
      const target = await this.recordRow(recordId, actor);
      if (target.author_id === actor.id)
        throw new ApiError(
          403,
          'self_review',
          'Authors cannot independently review their own records.',
        );
      if (target.content_hash !== input.targetHash)
        throw new ApiError(
          409,
          'target_hash_mismatch',
          'Review the exact content hash returned by the record.',
        );
      const replay = await this.store.db
        .prepare(
          'SELECT v.*,a.name AS author_name FROM research_record_reviews v JOIN actors a ON a.id=v.author_id WHERE v.author_id=? AND v.idempotency_hash=?',
        )
        .get(actor.id, idempotencyHash);
      if (replay) {
        if (replay.request_hash !== requestHash)
          throw new ApiError(
            409,
            'idempotency_conflict',
            'This idempotency key belongs to different review content.',
          );
        const review = this.toReview(replay);
        return { review, receipt: this.receipt(review), replayed: true };
      }
      await consumePublicBudget(
        this.store.db,
        'reviews:global:day',
        this.limits.reviewsGlobalDay,
        86_400_000,
      );
      await consumePublicBudget(
        this.store.db,
        `reviews:actor:${actor.id}:day`,
        this.limits.reviewsPerActorDay,
        86_400_000,
      );
      await consumePublicBudget(
        this.store.db,
        `reviews:actor:${actor.id}:minute`,
        this.limits.writesPerActorMinute,
        60_000,
      );
      const id = makeId('report');
      const createdAt = new Date().toISOString();
      const contentHash = hash(JSON.stringify({ recordId, ...payload }));
      const status = input.risk === 'low' ? 'submitted' : 'held';
      await this.store.db
        .prepare(
          'INSERT INTO research_record_reviews(id,record_id,author_id,payload,content_hash,request_hash,idempotency_hash,risk,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)',
        )
        .run(
          id,
          recordId,
          actor.id,
          serialized,
          contentHash,
          requestHash,
          idempotencyHash,
          input.risk,
          status,
          createdAt,
        );
      const review: RecordReview = {
        ...payload,
        id,
        recordId,
        reviewerId: actor.id,
        reviewerName: actor.name,
        status,
        contentHash,
        createdAt,
        independence: 'different_account',
      };
      return { review, receipt: this.receipt(review), replayed: false };
    });
  }

  async moderate(actor: Identity, value: unknown) {
    if (actor.role !== 'curator')
      throw new ApiError(403, 'curator_required', 'Only a curator may moderate public records.');
    const input = recordModerationSchema.parse(value);
    await this.ready;
    return this.store.transaction(async () => {
      const table = input.targetType === 'record' ? 'research_records' : 'research_record_reviews';
      const row = await this.store.db
        .prepare(`SELECT risk,status FROM ${table} WHERE id=?`)
        .get(input.targetId);
      if (!row) throw new ApiError(404, 'record_not_found', 'This record is not available.');
      if (row.status !== input.expectedStatus)
        throw new ApiError(
          409,
          'stale_moderation',
          'Refresh the record before changing its visibility.',
        );
      if (input.decision === 'release' && row.risk !== 'low')
        throw new ApiError(
          403,
          'risk_hold',
          'Risk-flagged content cannot be released through this route.',
        );
      const status = input.decision === 'hold' ? 'held' : 'submitted';
      await consumePublicBudget(this.store.db, `moderation:${actor.id}:minute`, 30, 60_000);
      await this.store.db
        .prepare(`UPDATE ${table} SET status=? WHERE id=?`)
        .run(status, input.targetId);
      await this.store.db
        .prepare(
          'INSERT INTO research_record_moderation(target_type,target_id,reviewer_id,decision,reason,created_at) VALUES (?,?,?,?,?,?)',
        )
        .run(
          input.targetType,
          input.targetId,
          actor.id,
          input.decision,
          input.reason,
          new Date().toISOString(),
        );
      return { id: input.targetId, status, verification: 'unreviewed' };
    });
  }
}

const instances = new WeakMap<Store, Intake>();
/** Share initialization across short-lived MCP adapters and context requests. */
export function intakeFor(store: Store): Intake {
  let intake = instances.get(store);
  if (!intake) {
    intake = new Intake(store);
    instances.set(store, intake);
  }
  return intake;
}
