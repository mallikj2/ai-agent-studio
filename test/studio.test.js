const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStore, createProject, addRequirement, addDecision, addArtifact, approveArtifact, recordDecision, addSource, addRule, proposeChange, reviewChange, addEvidence, evidenceCurrent } = require('../lib');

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

test('a document can supply the initial brief while retaining its source', () => {
  const state = { archetypes: [{ id: 'a' }], projects: [] };
  const project = createProject(state, { name: 'From document', brief: '', archetypeIds: ['a'] },
    { name: 'requirements.doc', text: 'Customers can request a quote.', file: '12345678-1234-1234-1234-123456789abc.doc', sha256: 'digest' });
  assert.equal(project.brief, 'Customers can request a quote.');
  assert.equal(project.sources.length, 1);
  assert.equal(project.sources[0].kind, 'document');
  assert.equal(project.sources[0].file, '12345678-1234-1234-1234-123456789abc.doc');
  assert.equal(project.sources[0].content, project.brief);
  assert.throws(() => createProject(state, { name: 'Empty', brief: '', archetypeIds: ['a'] }), /brief or upload/);
});

test('v1 data migrates without turning legacy answers into confirmed policy', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'studio-migrate-'));
  try {
    const file = path.join(directory, 'studio.json');
    fs.writeFileSync(file, JSON.stringify({ schemaVersion: 1, archetypes: [{ id: 'a', name: 'Admin' }], projects: [{ id: 'p', archetypeIds: ['a'], requirements: [{ text: 'Old note' }], decisions: [{ id: 'd', status: 'answered', answer: 'Maybe' }] }] }));
    const project = createStore(file).read().projects[0];
    assert.equal(project.primaryArchetypeId, 'a');
    assert.deepEqual(project.artifacts, []);
    assert.equal(project.decisions[0].status, 'assumption');
    assert.equal(project.requirements[0].text, 'Old note');
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('new Shape version invalidates reviewed Spec and older versions cannot be approved', () => {
  const state = { archetypes: [{ id: 'a' }], projects: [] };
  const project = createProject(state, { name: 'P', brief: 'Brief', archetypeIds: ['a'] });
  const question = addDecision(project, { question: 'Policy?', owner: 'Owner' });
  const shape = addArtifact(project, { type: 'shape', sourceRef: 'Brief', content: 'Shape one' });
  approveArtifact(project, shape.id, { approver: 'Reviewer' });
  recordDecision(project, question.id, { answer: 'Policy A', answeredBy: 'Owner', status: 'confirmed' });
  const spec = addArtifact(project, { type: 'spec', sourceRef: 'Shape v1', content: 'Spec one' });
  approveArtifact(project, spec.id, { approver: 'Reviewer' });
  assert.equal(spec.status, 'approved');
  addArtifact(project, { type: 'shape', sourceRef: 'Change', content: 'Shape two' });
  assert.equal(spec.status, 'stale');
  assert.throws(() => approveArtifact(project, shape.id, { approver: 'Reviewer' }), /latest version/);
});

test('source-linked rule change needs review and a new Spec version', () => {
  const state = { archetypes: [{ id: 'a' }], projects: [] };
  const p = createProject(state, { name: 'Pilot', brief: 'Original brief', archetypeIds: ['a'] });
  const note = addSource(p, { label: 'Interview', content: 'Reviewer approves' });
  const rule = addRule(p, { title: 'Review', statement: 'One reviewer approves', sourceIds: [note.id], acceptanceExamples: ['Given submitted, when reviewed, then approved'] });
  const shape = addArtifact(p, { type: 'shape', sourceRef: 'Original brief', content: 'Review flow' });
  approveArtifact(p, shape.id, { approver: 'Owner' });
  const spec = addArtifact(p, { type: 'spec', sourceRef: 'Shape v1', content: 'Review rule', ruleIds: [rule.id] });
  approveArtifact(p, spec.id, { approver: 'Owner' });
  const change = proposeChange(p, rule.id, { title: 'Two reviewers', statement: 'Two reviewers approve', sourceIds: [note.id], acceptanceExamples: ['Given submitted, when two approve, then approved'], reason: 'New policy', requestedBy: 'Owner' });
  assert.equal(change.impact.specLinked, true);
  assert.equal(rule.version, 1);
  reviewChange(p, change.id, { reviewer: 'Owner', decision: 'approved' });
  assert.equal(rule.version, 2);
  assert.equal(rule.history[0].version, 1);
  assert.equal(spec.status, 'stale');
  assert.throws(() => approveArtifact(p, spec.id, { approver: 'Owner' }), /new Spec version/);
  const revised = addArtifact(p, { type: 'spec', sourceRef: 'Change request', content: 'Two approvals', ruleIds: [rule.id] });
  approveArtifact(p, revised.id, { approver: 'Owner' });
  assert.equal(revised.status, 'approved');
});

test('acceptance observation pins inputs, remains historical, and cannot bypass review', () => {
  const state = { archetypes: [{ id: 'a' }], projects: [] };
  const p = createProject(state, { name: 'P', brief: 'Quote revisions', archetypeIds: ['a'] });
  const rule = addRule(p, { title: 'Approved revision', statement: 'Send only approved revisions', sourceIds: [p.sources[0].id], acceptanceExamples: ['Given a revised quote, sending needs approval'] });
  assert.throws(() => addEvidence(p, { ruleId: rule.id }), /Review the latest Spec/);
  const shape = addArtifact(p, { type: 'shape', sourceRef: 'Brief', content: 'Quote flow' });
  approveArtifact(p, shape.id, { approver: 'Owner' });
  const spec = addArtifact(p, { type: 'spec', sourceRef: 'Shape v1', content: 'Quote rule', ruleIds: [rule.id] });
  approveArtifact(p, spec.id, { approver: 'Owner' });
  const entry = { ruleId: rule.id, exampleIndex: 0, result: 'failed', method: 'Manual scenario', observed: 'Revision 3 sent without approval', reference: 'test-log-1', recordedBy: 'Tester' };
  assert.throws(() => addEvidence(p, { ...entry, exampleIndex: 1 }), /valid acceptance example/);
  assert.throws(() => addEvidence(p, { ...entry, result: 'success' }), /Choose passed/);
  const observation = addEvidence(p, entry);
  assert.equal(evidenceCurrent(p, observation), true);
  assert.equal(spec.status, 'approved'); // Evidence does not grant or revoke review.
  const change = proposeChange(p, rule.id, { title: 'New rule', statement: 'Two approvals', sourceIds: [p.sources[0].id], acceptanceExamples: ['Given submitted, require two approvals'], reason: 'Policy', requestedBy: 'Owner' });
  reviewChange(p, change.id, { reviewer: 'Owner', decision: 'approved' });
  assert.equal(evidenceCurrent(p, observation), false);
  assert.equal(observation.example, 'Given a revised quote, sending needs approval');
  assert.equal(observation.ruleVersion, 1);
  assert.equal(p.evidence.length, 1);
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
    const invalidUpload = await fetch(`${base}/api/projects`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bad document', archetypeIds: [state.archetypes[1].id], document: { name: 'requirements.pdf', data: Buffer.from('not a PDF').toString('base64') } })
    });
    assert.equal(invalidUpload.status, 400);
    assert.match((await invalidUpload.json()).error, /not a PDF/);
    const createdResponse = await fetch(`${base}/api/projects`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Pilot', brief: 'Track leads', archetypeIds: [state.archetypes[1].id] })
    });
    assert.equal(createdResponse.status, 201);
    const project = await createdResponse.json();
    const post = (route, body) => fetch(`${base}${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const sourceResponse = await post(`/api/projects/${project.id}/sources`, { label: 'Interview', content: 'Reviewer approves' });
    assert.equal(sourceResponse.status, 201);
    const source = await sourceResponse.json();
    const ruleResponse = await post(`/api/projects/${project.id}/rules`, { title: 'Review rule', statement: 'Reviewer approves', sourceIds: [source.id], acceptanceExamples: ['Given submitted, when approved, then done'] });
    assert.equal(ruleResponse.status, 201);
    const rule = await ruleResponse.json();
    const decisionResponse = await fetch(`${base}/api/projects/${project.id}/decisions`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Who approves quotes?', owner: 'Product' })
    });
    assert.equal(decisionResponse.status, 201);
    const decision = await decisionResponse.json();
    assert.equal(decision.status, 'open');
    const shape = await (await post(`/api/projects/${project.id}/artifacts`, { type: 'shape', sourceRef: 'Original brief', content: 'Journey and states' })).json();
    const spec = await (await post(`/api/projects/${project.id}/artifacts`, { type: 'spec', sourceRef: 'Shape v1', content: 'Rule and acceptance example', ruleIds: [rule.id] })).json();
    const earlyApproval = await post(`/api/projects/${project.id}/artifacts/${spec.id}/approve`, { approver: 'Reviewer' });
    assert.equal(earlyApproval.status, 409);
    assert.equal((await post(`/api/projects/${project.id}/artifacts/${shape.id}/approve`, { approver: 'Reviewer' })).status, 200);
    const assumption = await fetch(`${base}/api/projects/${project.id}/decisions/${decision.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: 'Manager decides', answeredBy: 'Owner', status: 'assumption' }) });
    assert.equal(assumption.status, 200);
    assert.equal((await post(`/api/projects/${project.id}/artifacts/${spec.id}/approve`, { approver: 'Reviewer' })).status, 409);
    const confirmed = await fetch(`${base}/api/projects/${project.id}/decisions/${decision.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ answer: 'Manager decides', answeredBy: 'Owner', status: 'confirmed' }) });
    assert.equal(confirmed.status, 200);
    const approval = await post(`/api/projects/${project.id}/artifacts/${spec.id}/approve`, { approver: 'Reviewer' });
    assert.equal(approval.status, 200);
    assert.equal((await approval.json()).approval.digest.length, 64);
    const evidenceRoute = `/api/projects/${project.id}/evidence`;
    const evidenceBody = { ruleId: rule.id, exampleIndex: 0, result: 'passed', method: 'Manual browser', observed: 'Approval shown', recordedBy: 'Tester' };
    assert.equal((await post(evidenceRoute, { ...evidenceBody, ruleId: 'missing' })).status, 400);
    assert.equal((await post(evidenceRoute, evidenceBody)).status, 201);
    let observedState = await (await fetch(`${base}/api/state`)).json();
    assert.equal(observedState.projects[0].evidence[0].current, true);
    assert.equal(createStore(process.env.STUDIO_DATA_FILE).read().projects[0].evidence[0].current, undefined);
    const proposalResponse = await post(`/api/projects/${project.id}/rules/${rule.id}/changes`, { title: 'Revised rule', statement: 'Two reviewers approve', sourceIds: [source.id], acceptanceExamples: ['Given submitted, when two approve, then done'], reason: 'Proposed adjustment', requestedBy: 'Owner' });
    assert.equal(proposalResponse.status, 201);
    const proposal = await proposalResponse.json();
    assert.equal(proposal.impact.specLinked, true);
    assert.equal((await post(`/api/projects/${project.id}/changes/${proposal.id}/review`, { reviewer: 'Owner', decision: 'rejected' })).status, 200);
    assert.equal((await post(`/api/projects/${project.id}/stage`, { stage: 'Build' })).status, 200);
    await post(`/api/projects/${project.id}/decisions`, { question: 'New policy?', owner: 'Owner' });
    assert.equal((await post(`/api/projects/${project.id}/stage`, { stage: 'Verify' })).status, 409);
    const snapshot = await (await fetch(`${base}/api/state`)).json();
    assert.equal(snapshot.projects[0].artifacts.at(-1).status, 'stale');
    assert.equal(snapshot.projects[0].evidence[0].current, false);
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

