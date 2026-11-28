import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boundedRequestStore } from '../server/admission.ts';

test('request store bounds unfamiliar-client cardinality and resets the fixed window', async () => {
  let now = 1000;
  const store = boundedRequestStore(() => now);
  for (let index = 0; index < 10_000; index++) {
    const result = await store.increment(`known-client-${index}`);
    assert.equal(result.totalHits, 1);
    assert.equal(result.resetTime!.getTime(), 61_000);
  }
  assert.equal((await store.increment('overflow-client-one')).totalHits, 1);
  assert.equal((await store.increment('overflow-client-two')).totalHits, 2);
  assert.equal((await store.increment('known-client-0')).totalHits, 2);
  now = 61_000;
  const renewed = await store.increment('overflow-client-two');
  assert.equal(renewed.totalHits, 1);
  assert.equal(renewed.resetTime!.getTime(), 121_000);
  assert.equal((await store.increment('new-client-after-reset')).totalHits, 1);
});
