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
  return { schemaVersion: 1, archetypes: DEFAULT_ARCHETYPES.map(name => ({ id: crypto.randomUUID(), name, status: 'candidate' })), projects: [] };
}

function createStore(file) {
  let state;
  if (fs.existsSync(file)) state = JSON.parse(fs.readFileSync(file, 'utf8'));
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

function createProject(state, body) {
  const name = cleanText(body.name, 'Name', 120);
  const brief = cleanText(body.brief, 'Brief');
  const ids = body.archetypeIds;
  if (!Array.isArray(ids) || !ids.length || !ids.every(id => typeof id === 'string' && state.archetypes.some(a => a.id === id))) {
    throw Object.assign(new Error('Select at least one valid archetype'), { status: 400 });
  }
  const now = new Date().toISOString();
  const project = {
    id: crypto.randomUUID(), name, brief, archetypeIds: [...new Set(ids)],
    outcome: cleanText(body.outcome || '', 'Outcome', 2000, false),
    baseline: cleanText(body.baseline || '', 'Baseline', 2000, false) || 'Unknown',
    stage: STAGES[0], requirements: [], decisions: [], createdAt: now, updatedAt: now
  };
  state.projects.unshift(project);
  return project;
}

function addRequirement(project, body) {
  const text = cleanText(body.text, 'Requirement');
  const requirement = { id: crypto.randomUUID(), version: project.requirements.length + 1, text, createdAt: new Date().toISOString() };
  project.requirements.push(requirement);
  project.updatedAt = requirement.createdAt;
  return requirement;
}

function addDecision(project, body) {
  const question = cleanText(body.question, 'Question', 2000);
  const owner = cleanText(body.owner, 'Owner', 120);
  const consequence = cleanText(body.consequence || '', 'Consequence', 2000, false);
  const decision = { id: crypto.randomUUID(), question, owner, consequence, answer: '', status: 'open', createdAt: new Date().toISOString() };
  project.decisions.push(decision);
  project.updatedAt = decision.createdAt;
  return decision;
}

module.exports = { STAGES, createStore, cleanText, getProject, createProject, addRequirement, addDecision };

