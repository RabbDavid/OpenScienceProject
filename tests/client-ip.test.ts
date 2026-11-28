import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clientIp } from '../server/client-ip.ts';

const request = {
  ip: '198.51.100.7',
  socket: { remoteAddress: '::ffff:127.0.0.1' },
  headers: {
    'x-vercel-forwarded-for': '203.0.113.8',
    'x-forwarded-for': '203.0.113.9',
  },
};

test('local deployments ignore forged forwarding headers and respect Express proxy policy', () => {
  assert.equal(clientIp(request, {}), '198.51.100.7');
  assert.equal(clientIp(request, { VERCEL: '0' }), '198.51.100.7');
  assert.equal(clientIp({ ...request, ip: undefined }, {}), '127.0.0.1');
});

test('Vercel uses only its trusted single-address header and normalizes mapped IPv4', () => {
  assert.equal(clientIp(request, { VERCEL: '1' }), '203.0.113.8');
  assert.equal(
    clientIp(
      { ...request, headers: { 'x-vercel-forwarded-for': ' ::FFFF:203.0.113.8 ' } },
      { VERCEL: '1' },
    ),
    '203.0.113.8',
  );
  assert.equal(
    clientIp({ ...request, headers: { 'x-vercel-forwarded-for': '2001:DB8::1' } }, { VERCEL: '1' }),
    '2001:db8::1',
  );
});

test('ambiguous or missing forwarded values never choose an arbitrary client-supplied hop', () => {
  for (const header of [undefined, 'not-an-ip', '203.0.113.8, 203.0.113.9', ['203.0.113.8']]) {
    assert.equal(
      clientIp(
        { ...request, headers: { ...request.headers, 'x-vercel-forwarded-for': header } },
        { VERCEL: '1' },
      ),
      '198.51.100.7',
    );
  }
  assert.equal(clientIp({ ip: undefined, headers: {}, socket: {} }, {}), 'unknown');
});
