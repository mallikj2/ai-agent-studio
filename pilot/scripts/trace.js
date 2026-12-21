#!/usr/bin/env node
// Level 1 trace check: reads one Markdown file per artifact (front matter + body), reports broken
// links, missing approvals, stale pins and unverified criteria, and prints a trace matrix.
// Usage: node pilot/scripts/trace.js <artifacts-dir>      (exit code 1 when there are errors)
const fs = require('node:fs');
const path = require('node:path');

const TYPES = { SRC: 'source', Q: 'question', DEC: 'decision', REQ: 'requirement', RULE: 'rule', AC: 'criterion', MS: 'milestone', EV: 'evidence', CR: 'change-request', RISK: 'risk' };
const APPROVAL_TYPES = new Set(['REQ', 'RULE', 'AC', 'MS', 'CR']); // need a named human approval
const LIFECYCLE = { approval: ['draft', 'proposed', 'approved', 'superseded', 'withdrawn'], record: ['recorded', 'withdrawn'] };
const RESULTS = ['passed', 'failed', 'not_run'];
const DEC_KINDS = ['assumption', 'confirmed', 'deferral'];
const LINK = /^([a-z_]+)\s*:\s*([A-Z]+-\d{3,})(?:@(\d+))?$/;

function scalar(raw) {
  const v = raw.trim().replace(/^(["'])(.*)\1$/, '$2');
  if (/^\d+$/.test(v)) return Number(v);
  if (v === 'true') return true;
  if (v === 'false') return false;
  return v;
}

// Minimal front-matter parser: "key: value", inline lists "[a, b]", and block lists ("key:" then "  - item").
function parseArtifact(text, file) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) return { file, error: 'missing front matter' };
  const meta = {};
  let listKey = null;
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = /^\s+-\s+(.*)$/.exec(line);
    if (item && listKey) { meta[listKey].push(scalar(item[1])); continue; }
    const pair = /^([A-Za-z_]+):\s*(.*)$/.exec(line);
    if (!pair) return { file, error: `cannot read front matter line: ${line}` };
    const [, key, value] = pair;
    if (value === '') { meta[key] = []; listKey = key; }
    else if (value.startsWith('[') && value.endsWith(']')) { meta[key] = value.slice(1, -1).split(',').map(s => s.trim()).filter(Boolean).map(scalar); listKey = null; }
    else { meta[key] = scalar(value); listKey = null; }
  }
  return { file, meta, body: match[2] };
}

function checkArtifacts(parsed) {
  const errors = [];
  const warnings = [];
  const error = (id, msg) => errors.push(`${id}: ${msg}`);
  const warn = (id, msg) => warnings.push(`${id}: ${msg}`);
  const byId = new Map();

  for (const item of parsed) {
    if (item.error) { error(item.file, item.error); continue; }
    const { meta, file } = item;
    const id = meta.id;
    const m = /^([A-Z]+)-(\d{3,})$/.exec(id || '');
    if (!m || !TYPES[m[1]]) { error(file, `invalid or unknown id "${id}"`); continue; }
    if (byId.has(id)) { error(id, `duplicate id (${byId.get(id).file} and ${file})`); continue; }
    item.prefix = m[1];
    byId.set(id, item);
    if (path.basename(file) !== `${id}.md`) error(id, `file name must be ${id}.md`);
    if (meta.type !== TYPES[m[1]]) error(id, `type must be "${TYPES[m[1]]}" for prefix ${m[1]}`);
    if (!meta.title) error(id, 'missing title');
    if (!Number.isInteger(meta.version) || meta.version < 1) error(id, 'version must be a whole number from 1');
    const allowed = APPROVAL_TYPES.has(m[1]) ? LIFECYCLE.approval : LIFECYCLE.record;
    if (!allowed.includes(meta.lifecycle)) error(id, `lifecycle must be one of: ${allowed.join(', ')}`);
    item.links = [];
    for (const raw of meta.links || []) {
      const l = LINK.exec(String(raw));
      if (!l) error(id, `unreadable link "${raw}" (expected rel: ID or rel: ID@version)`);
      else item.links.push({ rel: l[1], to: l[2], pin: l[3] ? Number(l[3]) : null });
    }
  }

  const items = [...byId.values()];
  for (const item of items) {
    const { meta } = item;
    const id = meta.id;
    const approved = meta.lifecycle === 'approved';

    if (approved) {
      if (!meta.approved_by || !meta.approver_role) error(id, 'approved without approved_by and approver_role');
      if (meta.approved_version !== meta.version) error(id, `approved_version (${meta.approved_version}) does not match version (${meta.version})`);
    }
    for (const link of item.links) {
      const target = byId.get(link.to);
      if (!target) { error(id, `link ${link.rel} -> ${link.to} does not exist`); continue; }
      if (approved && ['derives_from', 'references', 'constrains'].includes(link.rel) && link.pin === null) error(id, `approved ${link.rel} link to ${link.to} needs a version pin`);
      if (link.pin !== null && target.meta.version !== link.pin && approved) warn(id, `STALE: pinned to ${link.to}@${link.pin} but it is now v${target.meta.version}`);
      if (approved && ['superseded', 'withdrawn'].includes(target.meta.lifecycle) && link.rel !== 'supersedes') warn(id, `links to ${link.to}, which is ${target.meta.lifecycle}`);
      if (link.rel === 'derives_from' && approved && target.prefix === 'DEC' && target.meta.kind === 'assumption') error(id, `rests on unconfirmed assumption ${link.to}; confirm it before approval`);
    }
    if (item.prefix === 'DEC') {
      if (!DEC_KINDS.includes(meta.kind)) error(id, `kind must be one of: ${DEC_KINDS.join(', ')}`);
      if (meta.kind === 'confirmed' && !meta.answered_by) error(id, 'confirmed decision needs answered_by');
    }
    if (item.prefix === 'Q') {
      if (meta.status === 'open' && meta.blocking === true) {
        for (const link of item.links.filter(l => l.rel === 'blocks')) {
          if (byId.get(link.to)?.meta.lifecycle === 'approved') error(id, `blocking question is open but ${link.to} is approved`);
        }
      }
      if (meta.status === 'answered' && !items.some(o => o.prefix === 'DEC' && o.links.some(l => l.rel === 'derives_from' && l.to === id))) warn(id, 'answered but no decision records the answer');
    }
    if (item.prefix === 'AC') {
      const parent = byId.get(meta.parent);
      if (!parent || !['REQ', 'RULE'].includes(parent.prefix)) error(id, 'parent must be an existing REQ or RULE');
      else if (approved && (!Number.isInteger(meta.parent_version) || meta.parent_version < 1)) error(id, 'approved criterion needs parent_version');
      else if (approved && meta.parent_version !== parent.meta.version) warn(id, `STALE: parent ${meta.parent}@${meta.parent_version} is now v${parent.meta.version}`);
    }
    if (item.prefix === 'EV') {
      const ac = byId.get(meta.criterion);
      if (!ac || ac.prefix !== 'AC') error(id, 'criterion must be an existing AC');
      if (!RESULTS.includes(meta.result)) error(id, `result must be one of: ${RESULTS.join(', ')}`);
      if (!meta.method || !meta.recorded_by) error(id, 'evidence needs method and recorded_by');
      if (ac && meta.criterion_version !== ac.meta.version) warn(id, `STALE: recorded against ${meta.criterion}@${meta.criterion_version}, now v${ac.meta.version}`);
    }
    if (item.prefix === 'REQ' && approved && !items.some(o => o.prefix === 'AC' && o.meta.parent === id && o.meta.lifecycle !== 'withdrawn')) warn(id, 'approved requirement has no acceptance criteria');
  }

  // Trace matrix: requirement/rule -> criterion -> latest evidence.
  const matrix = [];
  for (const parent of items.filter(i => ['REQ', 'RULE'].includes(i.prefix))) {
    const criteria = items.filter(i => i.prefix === 'AC' && i.meta.parent === parent.meta.id && i.meta.lifecycle !== 'withdrawn');
    for (const ac of criteria) {
      const evidence = items.filter(i => i.prefix === 'EV' && i.meta.criterion === ac.meta.id && i.meta.lifecycle !== 'withdrawn')
        .sort((a, b) => Number(a.meta.id.split('-')[1]) - Number(b.meta.id.split('-')[1])).at(-1);
      let status = 'unverified';
      if (evidence) {
        if (ac.meta.parent_version !== parent.meta.version || evidence.meta.criterion_version !== ac.meta.version) status = 'stale';
        else status = { passed: 'reported pass', failed: 'reported failure', not_run: 'not run' }[evidence.meta.result] || 'invalid';
      }
      if (status === 'unverified' && ac.meta.lifecycle === 'approved') warn(ac.meta.id, 'approved criterion has no evidence');
      matrix.push({ requirement: parent.meta.id, criterion: ac.meta.id, criterionState: ac.meta.lifecycle, evidence: evidence?.meta.id || '-', status });
    }
  }
  return { errors, warnings, matrix };
}

function loadDirectory(dir) {
  return fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort().map(f => parseArtifact(fs.readFileSync(path.join(dir, f), 'utf8'), f));
}

function formatMatrix(matrix) {
  if (!matrix.length) return '(no requirement or rule has acceptance criteria yet)';
  const rows = matrix.map(r => `| ${r.requirement} | ${r.criterion} | ${r.criterionState} | ${r.evidence} | ${r.status} |`);
  return ['| Requirement | Criterion | Criterion state | Latest evidence | Status |', '| --- | --- | --- | --- | --- |', ...rows].join('\n');
}

if (require.main === module) {
  const dir = process.argv[2];
  if (!dir || !fs.existsSync(dir)) { console.error('Usage: node pilot/scripts/trace.js <artifacts-dir>'); process.exit(2); }
  const result = checkArtifacts(loadDirectory(dir));
  console.log(formatMatrix(result.matrix));
  for (const w of result.warnings) console.log(`WARN  ${w}`);
  for (const e of result.errors) console.log(`ERROR ${e}`);
  console.log(`\n${result.errors.length} error(s), ${result.warnings.length} warning(s)`);
  process.exit(result.errors.length ? 1 : 0);
}

module.exports = { parseArtifact, checkArtifacts, loadDirectory, formatMatrix };
