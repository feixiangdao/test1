const assert = require('node:assert/strict');
const { once } = require('node:events');
const test = require('node:test');
const app = require('../cinejoy-stremio/index');
const { encodeConfig } = require('../cinejoy-stremio/lib/config');

const cfg = encodeConfig({ tmdbKey: 'a'.repeat(32) });
for (const title of ['100% Wolf', 'Tom & Jerry', '%20+A=B.json']) {
  test(`catalog search preserves ${title}`, async t => {
    const request = global.fetch;
    const calls = [];
    t.mock.method(global, 'fetch', async url => {
      const { pathname, searchParams } = new URL(url);
      calls.push([pathname, searchParams.get('query'), searchParams.get('page')]);
      return Response.json({ results: [] });
    });
    const server = app.listen(0, '127.0.0.1');
    t.after(() => server.close());
    await once(server, 'listening');
    const extra = `skip=20&search=${encodeURIComponent(title).replace('%2B', '+')}`;
    const res = await request(`http://127.0.0.1:${server.address().port}/${cfg}/catalog/movie/cinejoy_movies/${extra}.json/?client=test`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { metas: [] });
    assert.deepEqual(calls, [['/3/search/movie', title, '2']]);
  });
}
