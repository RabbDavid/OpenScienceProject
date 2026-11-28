import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store, ApiError } from '../server/store.ts';
import { Registration, hasLeadingZeroBits, positiveLimit } from '../server/registration.ts';
import type { JoinChallenge } from '../shared/records.ts';

const cleanup: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const close of cleanup.splice(0).reverse()) await close();
});

function solve(challenge: JoinChallenge) {
  for (let nonce = 0; ; nonce++) {
    const digest = createHash('sha256')
      .update(challenge.prefix + nonce)
      .digest();
    if (hasLeadingZeroBits(digest, challenge.difficulty)) return String(nonce);
  }
}

async function fixture(options: ConstructorParameters<typeof Registration>[1] = {}) {
  const store = new Store(':memory:');
  const registration = new Registration(store, { difficulty: 4, ...options });
  await registration.ready;
  cleanup.push(() => store.close());
  const input = async (client = '198.51.100.8', handle = 'Researcher') => {
    const challenge = await registration.challenge(client);
    return {
      handle,
      challengeId: challenge.challengeId,
      nonce: solve(challenge),
      licenseAccepted: true as const,
    };
  };
  return { store, registration, input };
}

test('public identities cannot impersonate or acquire a curator with the same name', async () => {
  const f = await fixture();
  const curator = await f.store.createKey('Researcher', 'curator');
  const result = await f.registration.register(await f.input(), '198.51.100.8');
  const identity = await f.store.authenticate(result.key);
  assert.equal(identity.role, 'contributor');
  assert.notEqual(identity.id, curator.actorId);
  assert.match(identity.name, /^Researcher · [a-f0-9]{6}$/);
  assert.equal(result.identity, 'pseudonymous');
  const row = await f.store.db
    .prepare('SELECT normalized_name FROM actors WHERE id=?')
    .get(identity.id);
  assert.equal(row?.normalized_name, `public:${identity.id}`);
  const keys = await f.store.db.prepare('SELECT key_hash FROM api_keys').all();
  assert.ok(keys.every((row) => row.key_hash !== result.key));
  const elevated = await f.input();
  await assert.rejects(() => f.registration.register({ ...elevated, role: 'curator' }, 'client'));
});

test('concurrent redemption issues exactly one key and retry never reveals it', async () => {
  const f = await fixture();
  const input = await f.input();
  const results = await Promise.allSettled([
    f.registration.register(input, '198.51.100.8'),
    f.registration.register(input, '198.51.100.8'),
    f.registration.register(input, '198.51.100.8'),
  ]);
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 1);
  assert.ok(
    results
      .filter((result) => result.status === 'rejected')
      .every((result) => result.reason.code === 'challenge_used'),
  );
  assert.equal((await f.store.db.prepare('SELECT count(*) AS n FROM api_keys').get())?.n, 1);
  assert.equal(
    (
      await f.store.db
        .prepare("SELECT count FROM open_research_budgets WHERE scope='registration:global'")
        .get()
    )?.count,
    1,
  );
});

test('invalid, altered and expired proofs cannot allocate identities', async () => {
  let stamp = Date.now();
  const f = await fixture({ clock: () => stamp });
  const input = await f.input();
  await assert.rejects(
    () => f.registration.register({ ...input, challengeId: `${input.challengeId}..x` }, 'client'),
    { code: 'invalid_challenge' },
  );
  await assert.rejects(
    () =>
      f.registration.register(
        {
          ...input,
          challengeId: (input.challengeId.startsWith('A') ? 'B' : 'A') + input.challengeId.slice(1),
        },
        'client',
      ),
    ApiError,
  );
  const challenge = await f.registration.challenge('client');
  let wrong = 0;
  while (
    hasLeadingZeroBits(
      createHash('sha256')
        .update(challenge.prefix + wrong)
        .digest(),
      challenge.difficulty,
    )
  )
    wrong++;
  await assert.rejects(
    () =>
      f.registration.register(
        { ...input, challengeId: challenge.challengeId, nonce: String(wrong) },
        'client',
      ),
    { code: 'invalid_proof' },
  );
  stamp += 601_000;
  await assert.rejects(() => f.registration.register(input, 'client'), {
    code: 'expired_challenge',
  });
  assert.equal((await f.store.db.prepare('SELECT count(*) AS n FROM actors').get())?.n, 0);
});

test('proof remains usable across hosted-agent egress changes; quotas apply at redemption', async () => {
  const f = await fixture({ registrationsPerClientDay: 1 });
  const first = await f.input('egress-A');
  await f.registration.register(first, 'egress-B');
  await assert.rejects(() => f.registration.register(first, 'egress-C'), {
    code: 'challenge_used',
  });
  const second = await f.input('egress-C');
  await assert.rejects(() => f.registration.register(second, 'egress-B'), {
    code: 'public_budget_exhausted',
  });
  await f.registration.register(second, 'egress-C');
  const scopes = await f.store.db.prepare('SELECT scope FROM open_research_budgets').all();
  assert.ok(scopes.every((row) => !String(row.scope).includes('egress')));
});

test('global quota is transactional, persistent and expires; challenges do not create rows', async () => {
  let stamp = Date.now();
  const f = await fixture({ registrationsGlobalDay: 1, clock: () => stamp });
  await Promise.all(Array.from({ length: 25 }, () => f.registration.challenge('visitor')));
  assert.equal(
    (await f.store.db.prepare('SELECT count(*) AS n FROM registration_redemptions').get())?.n,
    0,
  );
  await f.registration.register(await f.input(), 'first');
  const second = await f.input();
  await assert.rejects(() => f.registration.register(second, 'second'), {
    code: 'public_budget_exhausted',
  });
  assert.equal((await f.store.db.prepare('SELECT count(*) AS n FROM actors').get())?.n, 1);
  stamp += 86_401_000;
  await f.registration.register(await f.input(), 'second');
  assert.equal((await f.store.db.prepare('SELECT count(*) AS n FROM actors').get())?.n, 2);
});

test('server restarts preserve challenge signing and one-time redemptions', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'osc-registration-'));
  cleanup.push(async () => {
    rmSync(directory, { recursive: true, force: true });
  });
  const path = join(directory, 'fixture.sqlite');
  let store = new Store(path);
  let registration = new Registration(store, { difficulty: 4 });
  const challenge = await registration.challenge('client');
  const input = {
    handle: 'Persistent',
    challengeId: challenge.challengeId,
    nonce: solve(challenge),
    licenseAccepted: true,
  };
  await store.close();
  store = new Store(path);
  registration = new Registration(store, { difficulty: 4 });
  await registration.register(input, 'client');
  await store.close();
  store = new Store(path);
  registration = new Registration(store, { difficulty: 4 });
  cleanup.push(() => store.close());
  await assert.rejects(() => registration.register(input, 'client'), { code: 'challenge_used' });
});

test('disabled registration and invalid limits fail closed', async () => {
  const f = await fixture({ enabled: false });
  await assert.rejects(() => f.registration.challenge('client'), { code: 'registration_closed' });
  await assert.rejects(() => f.registration.register({}, 'client'), {
    code: 'registration_closed',
  });
  assert.throws(() => positiveLimit('0', 20));
  assert.throws(() => positiveLimit('1.5', 20));
  assert.throws(() => positiveLimit('infinity', 20));
});

test('small serverless clock skew does not invalidate a correctly signed challenge', async () => {
  let stamp = Date.now();
  const f = await fixture({ clock: () => stamp });
  const input = await f.input();
  stamp -= 30_000;
  const result = await f.registration.register(input, 'client');
  assert.equal((await f.store.authenticate(result.key)).role, 'contributor');
});
