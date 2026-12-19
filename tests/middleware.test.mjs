import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/_middleware.ts';

test('Cloudflare substitutes Spanish assets only for missing /es/ URLs and keeps 404', async () => {
  const origin = 'https://arkansaspropertybuyers.com';
  const calls = [];
  for (const [path, status, expected] of [
    ['/es/contacto/', 200, 'original'], ['/missing/', 404, 'original'], ['/es/missing/', 404, 'es'],
  ]) {
    const response = await onRequest({
      request: new Request(origin + path),
      next: () => new Response('original', { status }),
      env: { ASSETS: { fetch(url) { calls.push(String(url)); return new Response('es'); } } },
    });
    assert.equal(response.status, status);
    assert.equal(await response.text(), expected);
  }
  assert.deepEqual(calls, [origin + '/es/404/']);
});
