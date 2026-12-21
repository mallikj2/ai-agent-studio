const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const block = (name,body) => 'FILE: '+name+'.md\n~~~~\n'+body+'\n~~~~\n';
const sample = block('SHAPE','Summary') + block('Q-001',`---
id: Q-001
type: question
title: Scope?
version: 1
lifecycle: recorded
owner: owner
blocking: true
default: none
consequence: Changes scope
status: open
links:
  - references: SRC-001
---
What is in scope?`) + block('DEC-001',`---
id: DEC-001
type: decision
title: Scope assumption
kind: assumption
version: 1
lifecycle: recorded
links:
  - derives_from: Q-001
---
Owner to confirm before spec.`);

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'studio-import-'));
  t.after(() => fs.rmSync(cwd,{recursive:true,force:true}));
  fs.mkdirSync(path.join(cwd,'art'));
  fs.writeFileSync(path.join(cwd,'art/SRC-001.md'),'---\nid: SRC-001\ntype: source\ntitle: Brief\nversion: 1\nlifecycle: recorded\n---\nBrief');
  const run = (raw,...args) => {
    fs.writeFileSync(path.join(cwd,'raw'),raw);
    return spawnSync(process.execPath,[path.join(__dirname,'split-agent-output.js'),'raw',...args],{cwd,encoding:'utf8'});
  };
  return {cwd,run};
}
test('preview, import linked files, refuse overwrite', t => {
  const {cwd,run} = fixture(t);
  const preview = run(sample,'art','notes','--dry-run');
  assert.equal(preview.status,0,preview.stderr);
  assert.equal(fs.existsSync(path.join(cwd,'notes')),false);
  const result = run(sample,'art','notes');
  assert.equal(result.status,0,result.stderr);
  assert.deepEqual(fs.readdirSync(path.join(cwd,'art')).sort(),['DEC-001.md','Q-001.md','SRC-001.md']);
  assert.equal(run(sample,'art','notes').status,1);
});
test('reject entire invalid batches', t => {
  const {cwd,run} = fixture(t);
  for (const bad of [sample+sample, sample+'INCOMPLETE',sample+'FILE: bad.md\n~~~~',
    sample+block('SRC-002','source'),sample+block('../other','x'),sample+block('REQ-001','x'),
    sample.replace('id: Q-001','id: Q-002'), sample.replace('owner: owner','approved_by: me'),
    sample.replace('SRC-001','SRC-099'),sample.replace('kind: assumption','kind: confirmed'),
    sample.replace('status: open','status: open\nstatus: open'),sample.replace('default: none','')]) {
    assert.equal(run(bad,'art','notes').status,1,bad);
    assert.deepEqual(fs.readdirSync(path.join(cwd,'art')),['SRC-001.md']);
    assert.equal(fs.existsSync(path.join(cwd,'notes')),false);
  }
});
test('preserve plain response including line endings', t => {
  const {cwd,run} = fixture(t);
  const raw = '# Spec\r\nOpen questions\r\n';
  assert.equal(run(raw,'--plain','B1').status,0);
  assert.equal(run('replacement','--plain','B1').status,1);
  assert.equal(fs.readFileSync(path.join(cwd,'B1/SPEC.md'),'utf8'),raw);
});
