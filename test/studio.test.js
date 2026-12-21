const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStore, createProject, addRequirement, addDecision } = require('../lib');

test('project data persists and requirements retain versions', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-test-'));
  try {
    const file = path.join(directory, 'studio.json');
    const store = createStore(file);
    const archetypeId = store.read().archetypes[0].id;
    const project = store.update(state => createProject(state, { name: 'Pilot', brief: 'Build a simple tracker', archetypeIds: [archetypeId] }));
    assert.equal(project.baseline, 'Unknown');
    store.update(state => addRequirement(state.projects[0], { text: 'Users can enter leads' }));
    store.update(state => addRequirement(state.projects[0], { text: 'Users can revise quotes' }));
    store.update(state => addDecision(state.projects[0], { question: 'Who approves?', owner: 'Product', consequence: 'Blocks spec' }));
    const reloaded = createStore(file).read().projects[0];
    assert.deepEqual(reloaded.requirements.map(r => r.version), [1, 2]);
    assert.equal(reloaded.decisions[0].status, 'open');
    assert.equal(reloaded.archetypeIds[0], archetypeId);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('unknown archetype cannot be selected', () => {
  const state = { archetypes: [], projects: [] };
  assert.throws(() => createProject(state, { name: 'X', brief: 'Y', archetypeIds: ['missing'] }), /valid archetype/);
});

test('HTTP workflow creates a project and decision', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-http-test-'));
  const previousFile = process.env.STUDIO_DATA_FILE;
  process.env.STUDIO_DATA_FILE = path.join(directory, 'studio.json');
  const server = require('../server');
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const state = await (await fetch(`${base}/api/state`)).json();
    const createdResponse = await fetch(`${base}/api/projects`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Pilot', brief: 'Track leads', archetypeIds: [state.archetypes[1].id] })
    });
    assert.equal(createdResponse.status, 201);
    const project = await createdResponse.json();
    const decisionResponse = await fetch(`${base}/api/projects/${project.id}/decisions`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Who approves quotes?', owner: 'Product' })
    });
    assert.equal(decisionResponse.status, 201);
    assert.equal((await decisionResponse.json()).status, 'open');
    const deletedResponse = await fetch(`${base}/api/projects/${project.id}`, { method: 'DELETE' });
    assert.equal(deletedResponse.status, 200);
    assert.ok((await deletedResponse.json()).deletedAt);
    const blockedResponse = await fetch(`${base}/api/projects/${project.id}/stage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stage: 'Spec' })
    });
    assert.equal(blockedResponse.status, 409);
    const restoredResponse = await fetch(`${base}/api/projects/${project.id}/restore`, { method: 'POST' });
    assert.equal(restoredResponse.status, 200);
    assert.equal((await restoredResponse.json()).deletedAt, undefined);
    assert.equal((await (await fetch(`${base}/api/state`)).json()).projects[0].deletedAt, undefined);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previousFile === undefined) delete process.env.STUDIO_DATA_FILE;
    else process.env.STUDIO_DATA_FILE = previousFile;
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

