const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseArtifact, checkArtifacts, loadDirectory, formatMatrix } = require('./trace');

const art = (id, extra = '', body = 'x') => parseArtifact(`---\nid: ${id}\n${extra}\n---\n${body}`, `${id}.md`);
const approval = 'approved_by: A\napprover_role: supervisor\napproved_version: 1';
const approvedReq = (links = '') => art('REQ-001', `type: requirement\ntitle: T\nversion: 1\nlifecycle: approved\n${approval}\n${links}`);
const ac = (extra = '') => art('AC-001', `type: criterion\ntitle: T\nversion: 1\nlifecycle: approved\n${approval}\nparent: REQ-001\nparent_version: 1\n${extra}`);
const ev = (extra = '') => art('EV-001', `type: evidence\ntitle: T\nversion: 1\nlifecycle: recorded\ncriterion: AC-001\ncriterion_version: 1\nresult: passed\nmethod: m\nrecorded_by: R\n${extra}`);

test('example project has no errors and flags the one unverified criterion', () => {
  const result = checkArtifacts(loadDirectory(path.join(__dirname, '..', 'example', 'artifacts')));
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, ['AC-002: approved criterion has no evidence']);
  assert.match(formatMatrix(result.matrix), /AC-001 \| approved \| EV-001 \| reported pass/);
  assert.match(formatMatrix(result.matrix), /AC-002 \| approved \| - \| unverified/);
});

test('structural errors are reported', () => {
  assert.match(checkArtifacts([parseArtifact('no front matter', 'a.md')]).errors[0], /missing front matter/);
  assert.match(checkArtifacts([art('REQ-001', 'type: rule\ntitle: T\nversion: 1\nlifecycle: draft')]).errors.join(), /type must be "requirement"/);
  assert.match(checkArtifacts([art('REQ-001', 'type: requirement\ntitle: T\nversion: 1\nlifecycle: recorded')]).errors.join(), /lifecycle must be one of/);
  assert.match(checkArtifacts([approvedReq(), approvedReq()]).errors.join(), /duplicate id/);
  assert.match(checkArtifacts([parseArtifact('---\nid: BAD\ntype: x\n---\n', 'BAD.md')]).errors.join(), /invalid or unknown id/);
});

test('approval must name a human, a role, and match the version', () => {
  const bad = art('REQ-001', 'type: requirement\ntitle: T\nversion: 2\nlifecycle: approved\napproved_by: A\napprover_role: supervisor\napproved_version: 1');
  assert.match(checkArtifacts([bad]).errors.join(), /approved_version \(1\) does not match version \(2\)/);
  const anonymous = art('REQ-001', 'type: requirement\ntitle: T\nversion: 1\nlifecycle: approved\napproved_version: 1');
  assert.match(checkArtifacts([anonymous]).errors.join(), /approved_by and approver_role/);
});

test('broken links, unconfirmed assumptions and stale pins are caught', () => {
  assert.match(checkArtifacts([approvedReq('links:\n  - derives_from: DEC-009')]).errors.join(), /DEC-009 does not exist/);
  const dec = art('DEC-001', 'type: decision\ntitle: T\nversion: 2\nlifecycle: recorded\nkind: assumption');
  const stale = checkArtifacts([dec, approvedReq('links:\n  - derives_from: DEC-001@1')]);
  assert.match(stale.warnings.join(), /STALE: pinned to DEC-001@1 but it is now v2/);
  assert.match(stale.errors.join(), /rests on unconfirmed assumption DEC-001/);
  const confirmedNoName = art('DEC-001', 'type: decision\ntitle: T\nversion: 1\nlifecycle: recorded\nkind: confirmed');
  assert.match(checkArtifacts([confirmedNoName]).errors.join(), /needs answered_by/);
  assert.match(checkArtifacts([approvedReq('links:\n  - derives_from: DEC-001'), confirmedNoName]).errors.join(), /needs a version pin/);
});

test('an open blocking question prevents approval of what it blocks', () => {
  const q = art('Q-001', 'type: question\ntitle: T\nversion: 1\nlifecycle: recorded\nstatus: open\nblocking: true\nlinks:\n  - blocks: REQ-001');
  assert.match(checkArtifacts([q, approvedReq()]).errors.join(), /blocking question is open but REQ-001 is approved/);
});

test('evidence goes stale when its criterion changes, and failures show in the matrix', () => {
  const changed = art('AC-001', `type: criterion\ntitle: T\nversion: 2\nlifecycle: approved\napproved_by: A\napprover_role: supervisor\napproved_version: 2\nparent: REQ-001\nparent_version: 1`);
  const stale = checkArtifacts([approvedReq(), changed, ev()]);
  assert.match(stale.warnings.join(), /STALE: recorded against AC-001@1, now v2/);
  assert.equal(stale.matrix[0].status, 'stale');
  const failed = checkArtifacts([approvedReq(), ac(), ev().meta ? art('EV-001', 'type: evidence\ntitle: T\nversion: 1\nlifecycle: recorded\ncriterion: AC-001\ncriterion_version: 1\nresult: failed\nmethod: m\nrecorded_by: R') : null]);
  assert.equal(failed.matrix[0].status, 'reported failure');
});

test('approved requirement without criteria is flagged', () => {
  assert.match(checkArtifacts([approvedReq()]).warnings.join(), /no acceptance criteria/);
});

test('parent requirement change makes criterion and evidence stale', () => {
  const changedParent = art('REQ-001', 'type: requirement\ntitle: T\nversion: 2\nlifecycle: approved\napproved_by: A\napprover_role: supervisor\napproved_version: 2');
  const result = checkArtifacts([changedParent, ac(), ev()]);
  assert.match(result.warnings.join(), /STALE: parent REQ-001@1 is now v2/);
  assert.equal(result.matrix[0].status, 'stale');
});

test('approved criterion needs a parent pin and latest active evidence uses numeric IDs', () => {
  const unpinned = art('AC-001', `type: criterion\ntitle: T\nversion: 1\nlifecycle: approved\n${approval}\nparent: REQ-001`);
  assert.match(checkArtifacts([approvedReq(), unpinned]).errors.join(), /needs parent_version/);
  const evidence999 = art('EV-999', 'type: evidence\ntitle: Older\nversion: 1\nlifecycle: recorded\ncriterion: AC-001\ncriterion_version: 1\nresult: failed\nmethod: m\nrecorded_by: R');
  const evidence1000 = art('EV-1000', 'type: evidence\ntitle: Newer\nversion: 1\nlifecycle: recorded\ncriterion: AC-001\ncriterion_version: 1\nresult: passed\nmethod: m\nrecorded_by: R');
  const result = checkArtifacts([approvedReq(), ac(), evidence999, evidence1000]);
  assert.equal(result.matrix[0].evidence, 'EV-1000');
  assert.equal(result.matrix[0].status, 'reported pass');
});

test('template front matter keeps guidance out of scalar values', () => {
  const template = name => parseArtifact(fs.readFileSync(path.join(__dirname, '..', 'templates', `${name}.md`), 'utf8'), `${name}.md`).meta;
  assert.equal(template('criterion').parent_version, 1);
  assert.equal(template('decision').kind, 'assumption');
  assert.equal(template('evidence').criterion_version, 1);
  assert.equal(template('evidence').result, 'passed');
  assert.equal(template('question').blocking, true);
  assert.equal(template('source').provenance, 'client-stated');
});
