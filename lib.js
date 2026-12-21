const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const STAGES = ['Intake', 'Shape', 'Clarify', 'Spec', 'Design', 'Plan', 'Build', 'Verify', 'Release', 'Maintain'];
const DEFAULT_ARCHETYPES = [
  'Marketing/content site with CMS', 'Internal admin tool or dashboard',
  'Multi-tenant SaaS with subscriptions', 'E-commerce',
  'Two-sided marketplace and payouts', 'Booking and scheduling',
  'Workflow and approvals', 'Real-time chat or collaboration',
  'Reporting and BI', 'Public API or integration service',
  'AI-powered application (RAG/LLM)'
];

function initialState() {
  return { schemaVersion: 3, archetypes: DEFAULT_ARCHETYPES.map(name => ({ id: crypto.randomUUID(), name, status: 'candidate' })), projects: [] };
}

function createStore(file) {
  let state;
  if (fs.existsSync(file)) {
    state = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (state.schemaVersion < 3 && !fs.existsSync(`${file}.pre-v3.bak`)) fs.copyFileSync(file, `${file}.pre-v3.bak`);
    if (state.schemaVersion < 2) {
      for (const project of state.projects) {
        project.artifacts ||= [];
        project.primaryArchetypeId ||= project.archetypeIds[0];
        for (const decision of project.decisions) {
          decision.blocking ??= true;
          decision.history ||= [];
          if (decision.status === 'answered') decision.status = 'assumption';
        }
      }
      state.schemaVersion = 2;
      save();
    }
    if (state.schemaVersion < 3) {
      for (const project of state.projects) {
        project.sources ||= [{ id: crypto.randomUUID(), label: 'Original brief', kind: 'brief', content: project.brief, createdAt: project.createdAt || new Date().toISOString() }];
        project.rules ||= [];
        project.changeRequests ||= [];
      }
      state.schemaVersion = 3;
      save();
    }
  }
  else { state = initialState(); save(); }

  function save() {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const temporary = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(temporary, JSON.stringify(state, null, 2), { mode: 0o600 });
    fs.renameSync(temporary, file);
  }
  function read() { return structuredClone(state); }
  function update(mutator) {
    const next = structuredClone(state);
    const result = mutator(next);
    state = next;
    save();
    return structuredClone(result);
  }
  return { read, update };
}

function cleanText(value, name, max = 10000, required = true) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    throw Object.assign(new Error(`${name} must be ${required ? 'a non-empty' : 'a'} text field (max ${max} characters)`), { status: 400 });
  }
  return value.trim();
}

function getProject(state, id) {
  const project = state.projects.find(item => item.id === id);
  if (!project) throw Object.assign(new Error('Project not found'), { status: 404 });
  return project;
}

function createProject(state, body, documentSource = null) {
  const name = cleanText(body.name, 'Name', 120);
  const typedBrief = cleanText(body.brief || '', 'Brief', 10000, false);
  if (!typedBrief && !documentSource) throw Object.assign(new Error('Enter a brief or upload a document'), { status: 400 });
  const brief = typedBrief || documentSource.text.slice(0, 10000);
  const ids = body.archetypeIds;
  if (!Array.isArray(ids) || !ids.length || !ids.every(id => typeof id === 'string' && state.archetypes.some(a => a.id === id))) {
    throw Object.assign(new Error('Select at least one valid archetype'), { status: 400 });
  }
  if (body.primaryArchetypeId !== undefined && !ids.includes(body.primaryArchetypeId)) {
    throw Object.assign(new Error('Primary archetype must be selected'), { status: 400 });
  }
  const now = new Date().toISOString();
  const project = {
    id: crypto.randomUUID(), name, brief, archetypeIds: [...new Set(ids)], primaryArchetypeId: body.primaryArchetypeId && ids.includes(body.primaryArchetypeId) ? body.primaryArchetypeId : ids[0],
    outcome: cleanText(body.outcome || '', 'Outcome', 2000, false),
    baseline: cleanText(body.baseline || '', 'Baseline', 2000, false) || 'Unknown',
    stage: STAGES[0], requirements: [], artifacts: [], decisions: [],
    sources: [
      ...(typedBrief ? [{ id: crypto.randomUUID(), label: 'Original brief', kind: 'brief', content: typedBrief, createdAt: now }] : []),
      ...(documentSource ? [{ id: crypto.randomUUID(), label: documentSource.name, kind: 'document', content: documentSource.text,
        file: documentSource.file, sha256: documentSource.sha256, createdAt: now }] : [])
    ], rules: [], changeRequests: [], evidence: [],
    createdAt: now, updatedAt: now
  };
  state.projects.unshift(project);
  return project;
}

function addRequirement(project, body) {
  const text = cleanText(body.text, 'Requirement');
  const requirement = { id: crypto.randomUUID(), version: project.requirements.length + 1, text, createdAt: new Date().toISOString() };
  project.requirements.push(requirement);
  markSpecStale(project);
  project.updatedAt = requirement.createdAt;
  return requirement;
}

function addDecision(project, body) {
  const question = cleanText(body.question, 'Question', 2000);
  const owner = cleanText(body.owner, 'Owner', 120);
  const consequence = cleanText(body.consequence || '', 'Consequence', 2000, false);
  const decision = { id: crypto.randomUUID(), question, owner, consequence, blocking: body.blocking !== false, answer: '', status: 'open', history: [], createdAt: new Date().toISOString() };
  project.decisions.push(decision);
  markSpecStale(project);
  project.updatedAt = decision.createdAt;
  return decision;
}

function latestArtifact(project, type) {
  return (project.artifacts || []).filter(a => a.type === type).at(-1);
}

function markSpecStale(project) {
  const spec = latestArtifact(project, 'spec');
  if (spec?.status === 'approved') spec.status = 'stale';
}

function blockers(project) {
  return project.decisions.filter(d => d.blocking !== false && d.status !== 'confirmed');
}

function addArtifact(project, body) {
  if (!['shape', 'spec'].includes(body.type)) throw Object.assign(new Error('Invalid artifact type'), { status: 400 });
  const content = cleanText(body.content, 'Content', 15000);
  const sourceRef = cleanText(body.sourceRef, 'Source reference', 500);
  const ruleIds = body.type === 'spec' ? validateRuleIds(project, body.ruleIds || []) : [];
  const now = new Date().toISOString();
  const artifact = { id: crypto.randomUUID(), type: body.type, version: (latestArtifact(project, body.type)?.version || 0) + 1, content, sourceRef, ruleIds,
    ruleVersions: Object.fromEntries(ruleIds.map(id => [id, project.rules.find(rule => rule.id === id).version])),
    shapeVersion: body.type === 'spec' ? latestArtifact(project, 'shape')?.version || null : null,
    status: 'draft', createdAt: now };
  (project.artifacts ||= []).push(artifact);
  if (body.type === 'shape') markSpecStale(project);
  project.updatedAt = now;
  return artifact;
}

function approveArtifact(project, id, body) {
  const artifact = (project.artifacts || []).find(a => a.id === id);
  if (!artifact) throw Object.assign(new Error('Artifact not found'), { status: 404 });
  if (latestArtifact(project, artifact.type)?.id !== id) throw Object.assign(new Error('Only the latest version can be approved'), { status: 409 });
  if (artifact.status === 'approved') throw Object.assign(new Error('Already approved'), { status: 409 });
  if (artifact.type === 'spec') {
    if (latestArtifact(project, 'shape')?.status !== 'approved') throw Object.assign(new Error('Approve the latest Shape draft first'), { status: 409 });
    if (blockers(project).length) throw Object.assign(new Error(`${blockers(project).length} blocking decision(s) need confirmation`), { status: 409 });
    if ((project.rules || []).some(rule => !(artifact.ruleIds || []).includes(rule.id))) throw Object.assign(new Error('Link every current rule to this Spec version before review'), { status: 409 });
    if (artifact.shapeVersion !== latestArtifact(project, 'shape')?.version || (project.rules || []).some(rule => artifact.ruleVersions?.[rule.id] !== rule.version)) throw Object.assign(new Error('Shape or linked rules changed; create a new Spec version'), { status: 409 });
  }
  const approver = cleanText(body.approver, 'Reviewer', 120);
  artifact.status = 'approved';
  artifact.approval = { reviewer: approver, at: new Date().toISOString(), digest: crypto.createHash('sha256').update(JSON.stringify({ content: artifact.content, sourceRef: artifact.sourceRef, shapeVersion: artifact.shapeVersion, ruleVersions: artifact.ruleVersions })).digest('hex') };
  project.updatedAt = artifact.approval.at;
  return artifact;
}

function recordDecision(project, id, body) {
  const decision = project.decisions.find(d => d.id === id);
  if (!decision) throw Object.assign(new Error('Decision not found'), { status: 404 });
  if (!['assumption', 'confirmed'].includes(body.status)) throw Object.assign(new Error('Choose assumption or confirmed'), { status: 400 });
  const answer = cleanText(body.answer, 'Answer', 4000);
  const answeredBy = cleanText(body.answeredBy, 'Answered by', 120);
  const at = new Date().toISOString();
  (decision.history ||= []).push({ status: decision.status, answer: decision.answer, answeredBy: decision.answeredBy || '', at: decision.answeredAt || decision.createdAt });
  Object.assign(decision, { answer, answeredBy, status: body.status, answeredAt: at });
  markSpecStale(project);
  project.updatedAt = at;
  return decision;
}

function validateRuleIds(project, ids) {
  if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string' || !(project.rules || []).some(rule => rule.id === id))) throw Object.assign(new Error('Invalid rule link'), { status: 400 });
  return [...new Set(ids)];
}

function validateSourceIds(project, ids) {
  if (!Array.isArray(ids) || !ids.length || ids.some(id => typeof id !== 'string' || !(project.sources || []).some(source => source.id === id))) throw Object.assign(new Error('Select at least one valid source'), { status: 400 });
  return [...new Set(ids)];
}

function examplesOf(value) {
  if (!Array.isArray(value) || !value.length || value.length > 12) throw Object.assign(new Error('Add 1 to 12 acceptance examples'), { status: 400 });
  return value.map((item, i) => cleanText(item, `Acceptance example ${i + 1}`, 2000));
}

function addSource(project, body) {
  const source = { id: crypto.randomUUID(), label: cleanText(body.label, 'Source label', 120), kind: 'note', content: cleanText(body.content, 'Source content', 10000), createdAt: new Date().toISOString() };
  (project.sources ||= []).push(source);
  project.updatedAt = source.createdAt;
  return source;
}

function addRule(project, body) {
  const now = new Date().toISOString();
  const rule = { id: crypto.randomUUID(), code: `R-${String((project.rules || []).length + 1).padStart(3, '0')}`, version: 1, title: cleanText(body.title, 'Rule title', 160), statement: cleanText(body.statement, 'Rule statement', 4000), sourceIds: validateSourceIds(project, body.sourceIds), acceptanceExamples: examplesOf(body.acceptanceExamples), history: [], createdAt: now, updatedAt: now };
  (project.rules ||= []).push(rule);
  markSpecStale(project);
  project.updatedAt = now;
  return rule;
}

function proposeChange(project, ruleId, body) {
  const rule = (project.rules || []).find(item => item.id === ruleId);
  if (!rule) throw Object.assign(new Error('Rule not found'), { status: 404 });
  if ((project.changeRequests || []).some(item => item.ruleId === ruleId && item.status === 'proposed')) throw Object.assign(new Error('Review the existing proposal for this rule first'), { status: 409 });
  const latestSpec = latestArtifact(project, 'spec');
  const change = { id: crypto.randomUUID(), ruleId, baseVersion: rule.version, title: cleanText(body.title, 'Proposed title', 160), statement: cleanText(body.statement, 'Proposed statement', 4000), sourceIds: validateSourceIds(project, body.sourceIds), acceptanceExamples: examplesOf(body.acceptanceExamples), reason: cleanText(body.reason, 'Change reason', 2000), requestedBy: cleanText(body.requestedBy, 'Requested by', 120), status: 'proposed', impact: { specVersion: latestSpec?.version || null, specLinked: !!latestSpec?.ruleIds?.includes(ruleId), stage: project.stage, note: 'Review affected design, code, tests, milestones and approvals manually; links beyond the Spec are not tracked yet.' }, createdAt: new Date().toISOString() };
  (project.changeRequests ||= []).push(change);
  project.updatedAt = change.createdAt;
  return change;
}

function reviewChange(project, changeId, body) {
  const change = (project.changeRequests || []).find(item => item.id === changeId);
  if (!change) throw Object.assign(new Error('Change proposal not found'), { status: 404 });
  if (change.status !== 'proposed') throw Object.assign(new Error('Proposal already reviewed'), { status: 409 });
  if (!['approved', 'rejected'].includes(body.decision)) throw Object.assign(new Error('Choose approved or rejected'), { status: 400 });
  const rule = project.rules.find(item => item.id === change.ruleId);
  if (rule.version !== change.baseVersion) throw Object.assign(new Error('Rule changed since this proposal; review it again'), { status: 409 });
  const reviewer = cleanText(body.reviewer, 'Reviewer', 120);
  const at = new Date().toISOString();
  Object.assign(change, { status: body.decision, reviewedBy: reviewer, reviewedAt: at });
  if (body.decision === 'approved') {
    rule.history.push({ version: rule.version, title: rule.title, statement: rule.statement, sourceIds: rule.sourceIds, acceptanceExamples: rule.acceptanceExamples, supersededAt: at, changeId });
    Object.assign(rule, { version: rule.version + 1, title: change.title, statement: change.statement, sourceIds: change.sourceIds, acceptanceExamples: change.acceptanceExamples, updatedAt: at });
    markSpecStale(project);
  }
  project.updatedAt = at;
  return change;
}

function evidenceCurrent(project, item) {
  const spec = latestArtifact(project, 'spec');
  const rule = (project.rules || []).find(r => r.id === item.ruleId);
  return spec?.id === item.specId && spec.status === 'approved' &&
    rule?.version === item.ruleVersion && spec.ruleVersions?.[rule.id] === rule.version &&
    rule.acceptanceExamples[item.exampleIndex] === item.example;
}

function addEvidence(project, body) {
  const spec = latestArtifact(project, 'spec');
  if (spec?.status !== 'approved') throw Object.assign(new Error('Review the latest Spec before recording acceptance observations'), { status: 409 });
  const rule = (project.rules || []).find(r => r.id === body.ruleId && spec.ruleIds?.includes(r.id));
  if (!rule || spec.ruleVersions?.[rule.id] !== rule.version) throw Object.assign(new Error('Choose a rule linked to the current Spec'), { status: 400 });
  if (!Number.isInteger(body.exampleIndex) || body.exampleIndex < 0 || body.exampleIndex >= rule.acceptanceExamples.length) {
    throw Object.assign(new Error('Choose a valid acceptance example'), { status: 400 });
  }
  if (!['passed', 'failed', 'not_run'].includes(body.result)) throw Object.assign(new Error('Choose passed, failed, or not run'), { status: 400 });
  const at = new Date().toISOString();
  const item = {
    id: crypto.randomUUID(), specId: spec.id, specVersion: spec.version, ruleId: rule.id, ruleCode: rule.code,
    ruleVersion: rule.version, exampleIndex: body.exampleIndex, example: rule.acceptanceExamples[body.exampleIndex],
    result: body.result, method: cleanText(body.method, 'Verification method', 500),
    observed: cleanText(body.observed, 'Observed result', 4000),
    reference: cleanText(body.reference || '', 'Evidence reference', 1000, false),
    recordedBy: cleanText(body.recordedBy, 'Recorded by', 120), at
  };
  (project.evidence ||= []).push(item);
  project.updatedAt = at;
  return item;
}

module.exports = { STAGES, createStore, cleanText, getProject, createProject, addRequirement, addDecision, latestArtifact, blockers, addArtifact, approveArtifact, recordDecision, addSource, addRule, proposeChange, reviewChange, addEvidence, evidenceCurrent };

