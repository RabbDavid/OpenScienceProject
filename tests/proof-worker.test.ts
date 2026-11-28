import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, Script } from 'node:vm';
import ts from 'typescript';

const origin = 'https://openscience.example';
const worker = new Script(
  ts.transpileModule(readFileSync(new URL('../src/proof.worker.ts', import.meta.url), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.CommonJS },
  }).outputText,
  { filename: 'proof.worker.js' },
);
const dispatch = new Script('self.onmessage(event)');
type WorkerOutput = { nonce: string } | { attempts: number } | { error: string };

function fixture() {
  const messages: WorkerOutput[] = [];
  const context = createContext({
    TextEncoder,
    exports: {},
    self: {
      location: { origin },
      postMessage: (message: WorkerOutput) => messages.push(structuredClone(message)),
    },
  });
  worker.runInContext(context, { timeout: 2000 });
  return {
    context,
    send(data: unknown, messageOrigin = '') {
      messages.length = 0;
      context.event = { data, origin: messageOrigin };
      dispatch.runInContext(context, { timeout: 2000 });
      return [...messages];
    },
  };
}

const challenge = {
  prefix: 'registration-proof-fixture:',
  difficulty: 12,
  expiresAt: '2999-01-01T00:00:00.000Z',
};

test('worker SHA-256 matches native crypto across padding boundaries and UTF-8', () => {
  const { context } = fixture();
  const inputs = [
    '',
    'abc',
    ...[55, 56, 63, 64, 65, 128].map((n) => 'a'.repeat(n)),
    '研究🌌'.repeat(32),
  ];
  for (const input of inputs) {
    context.input = input;
    const words = new Script('digest(input)').runInContext(context, {
      timeout: 2000,
    }) as Uint32Array;
    const actual = Array.from(words, (word) => word.toString(16).padStart(8, '0')).join('');
    assert.equal(actual, createHash('sha256').update(input).digest('hex'), `UTF-8 input: ${input}`);
  }
});

test('same-origin and empty-origin challenges produce a native-crypto-verifiable nonce', () => {
  for (const messageOrigin of [origin, '']) {
    const messages = fixture().send(challenge, messageOrigin);
    assert.equal(messages.filter((message) => 'nonce' in message || 'error' in message).length, 1);
    const result = messages.at(-1);
    assert.ok(result && 'nonce' in result, JSON.stringify(messages));
    assert.match(result.nonce, /^(0|[1-9][0-9]*)$/);
    assert.ok(Number.isSafeInteger(Number(result.nonce)));
    const hash = createHash('sha256')
      .update(challenge.prefix + result.nonce)
      .digest('hex');
    // Compare the complete native digest with the numeric target, independently
    // of the worker's SHA implementation and leading-zero-word check.
    assert.ok(BigInt(`0x${hash}`) < 1n << BigInt(256 - challenge.difficulty));
  }
});

test('foreign origins are ignored before processing even malformed challenges', () => {
  const worker = fixture();
  for (const messageOrigin of [
    'https://unrelated.example',
    `${origin}.unrelated.example`,
    origin.replace('https:', 'http:'),
    'null',
  ]) {
    assert.deepEqual(worker.send(challenge, messageOrigin), []);
    assert.deepEqual(worker.send(null, messageOrigin), []);
  }
  assert.ok(worker.send(challenge).some((message) => 'nonce' in message));
});

test('malformed worker input produces one controlled error and no proof', () => {
  const invalid = [
    null,
    undefined,
    42,
    'challenge',
    [],
    {},
    { ...challenge, prefix: 42 },
    { ...challenge, prefix: 'x'.repeat(513) },
    ...[0, 25, 1.5, NaN, Infinity, '12'].map((difficulty) => ({ ...challenge, difficulty })),
    { ...challenge, expiresAt: null },
    { ...challenge, expiresAt: 'invalid-date' },
  ];
  const worker = fixture();
  for (const input of invalid) {
    const messages = worker.send(input);
    assert.equal(messages.length, 1, JSON.stringify(input));
    assert.ok('error' in messages[0], JSON.stringify(messages));
    assert.match(messages[0].error, /invalid/i);
  }
});

test('expired challenges are refused even when nonce zero already meets the target', () => {
  const prefix = 'expired-fixture-2:';
  assert.ok(
    createHash('sha256')
      .update(prefix + '0')
      .digest()[0] < 128,
  );
  const messages = fixture().send({
    prefix,
    difficulty: 1,
    expiresAt: '2000-01-01T00:00:00.000Z',
  });
  assert.equal(messages.length, 1);
  assert.ok('error' in messages[0], JSON.stringify(messages));
  assert.match(messages[0].error, /expired|timed out/i);
});
