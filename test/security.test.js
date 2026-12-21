const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Separate file so this test gets its own process and its own temporary data file.
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-security-test-'));
process.env.STUDIO_DATA_FILE = path.join(directory, 'studio.json');
const server = require('../server');

function send(port, { method = 'GET', url = '/api/state', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const request = http.request({ host: '127.0.0.1', port, method, path: url, headers }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, text: Buffer.concat(chunks).toString('utf8') }));
    });
    request.on('error', reject);
    if (body !== undefined) request.write(body);
    request.end();
  });
}

test('local server rejects foreign hosts, foreign origins, and non-JSON bodies', async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const own = `127.0.0.1:${port}`;
  const json = JSON.stringify({ name: 'Draft preset' });
  try {
    // Normal same-origin use still works, with and without an Origin header.
    assert.equal((await send(port, { headers: { Host: own } })).status, 200);
    assert.equal((await send(port, { method: 'POST', url: '/api/archetypes', headers: { Host: own, Origin: `http://${own}`, 'Content-Type': 'application/json' }, body: json })).status, 201);
    assert.equal((await send(port, { method: 'POST', url: '/api/archetypes', headers: { Host: own, 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ name: 'Second preset' }) })).status, 201);

    // DNS rebinding: a different Host name must not be served, even for reads.
    assert.equal((await send(port, { headers: { Host: `evil.example:${port}` } })).status, 403);
    assert.equal((await send(port, { headers: { Host: `127.0.0.1:${port}/other` } })).status, 403);

    // Cross-site writes: a foreign or opaque Origin is refused before any state changes.
    for (const origin of ['http://evil.example', 'null', `https://${own}`, `http://${own}/other`]) {
      const response = await send(port, { method: 'POST', url: '/api/archetypes', headers: { Host: own, Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Injected' }) });
      assert.equal(response.status, 403);
    }

    // "Simple" cross-site requests use text/plain to skip the CORS preflight; refuse them even without an Origin.
    const plain = await send(port, { method: 'POST', url: '/api/archetypes', headers: { Host: own, 'Content-Type': 'text/plain' }, body: JSON.stringify({ name: 'Injected' }) });
    assert.equal(plain.status, 415);

    const state = JSON.parse((await send(port, { headers: { Host: own } })).text);
    assert.deepEqual(state.archetypes.filter(a => /Injected/.test(a.name)), []);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
