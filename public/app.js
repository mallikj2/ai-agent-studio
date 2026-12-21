const content = document.querySelector('#content');
let state;
let view = 'overview';
let selectedId = null;
let showTrash = false;

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
function notify(message, error = false) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.className = error ? 'error' : '';
  toast.style.display = 'block';
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => { toast.style.display = 'none'; }, 4500);
}
async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json' }, body: options.body ? JSON.stringify(options.body) : undefined });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
async function refresh() { state = await api('/api/state'); render(); }
function navigate(next, id = null) { view = next; selectedId = id; render(); window.scrollTo(0, 0); }
function heading(kicker, title, subtitle, action = '') { return `<div class="heading"><div><span class="kicker">${kicker}</span><h1>${title}</h1><p>${subtitle}</p></div>${action}</div>`; }
function render() {
  document.querySelectorAll('.nav').forEach(n => n.classList.toggle('active', n.id === ({ overview: 'overview-link', project: 'overview-link', new: 'new-link', archetypes: 'archetype-link' })[view]));
  if (view === 'overview') return renderOverview();
  if (view === 'new') return renderNew();
  if (view === 'archetypes') return renderArchetypes();
  renderProject();
}
function renderOverview() {
  const active = state.projects.filter(p => !p.deletedAt);
  const trashed = state.projects.filter(p => p.deletedAt);
  const open = active.reduce((sum, p) => sum + p.decisions.filter(d => d.status === 'open').length, 0);
  const visible = showTrash ? trashed : active;
  content.innerHTML = heading('Your workspace', 'Project overview', 'Track what has been agreed, what is open, and what comes next.', '<button class="button" id="create-top">+ New project</button>') +
    `<div class="cards"><div class="card"><strong>${active.length}</strong><span>Active projects</span></div><div class="card"><strong>${open}</strong><span>Open decisions</span></div><div class="card"><strong>${state.archetypes.length}</strong><span>Archetype presets</span></div></div>` +
    `<div class="panel"><div class="list-heading"><h2>${showTrash ? 'Trash' : 'Projects'}</h2><button class="button secondary small" id="toggle-trash">${showTrash ? ' Active projects' : `Trash (${trashed.length})`}</button></div>${visible.length ? visible.map(p => `<div class="project-row"><button class="project-open" data-project="${p.id}"><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.brief.slice(0, 135))}</small></button>${showTrash ? `<button class="button secondary small" data-restore="${p.id}">Restore</button>` : `<span class="pill">${escapeHtml(p.stage)}</span>`}</div>`).join('') : `<div class="empty"><strong>${showTrash ? 'Trash is empty' : 'Start with a project brief'}</strong>${showTrash ? 'Deleted projects can be restored here.' : 'Choose a type, capture the goal, and make the first decisions visible.'}</div>`}</div>`;
  document.querySelector('#create-top').onclick = () => navigate('new');
  document.querySelector('#toggle-trash').onclick = () => { showTrash = !showTrash; render(); };
  document.querySelectorAll('[data-project]').forEach(button => button.onclick = () => navigate('project', button.dataset.project));
  document.querySelectorAll('[data-restore]').forEach(button => button.onclick = async () => {
    try { await api(`/api/projects/${button.dataset.restore}/restore`, { method: 'POST' }); await refresh(); notify('Project restored'); }
    catch (error) { notify(error.message, true); }
  });
}
function renderNew() {
  content.innerHTML = heading('Start here', 'New project', 'Capture the original idea first. The selected types can be combined and refined later.') +
    `<form id="new-form" class="panel"><div class="grid"><label class="field">Project name<input name="name" maxlength="120" required placeholder="e.g. VRIKSHA lead and quote tracker"></label><label class="field">Business outcome<input name="outcome" maxlength="2000" placeholder="e.g. Reduce time to send a quote"></label></div><label class="field">Original brief<textarea name="brief" required maxlength="10000" placeholder="Who needs it, what should it do, and why?"></textarea></label><label class="field">Current baseline<input name="baseline" maxlength="2000" placeholder="Leave blank if unknown"></label><h2>Pick project type</h2><p class="muted">Select a primary type first, then any additional types involved.</p><div class="choices">${state.archetypes.map(a => `<label class="choice"><input type="checkbox" name="archetype" value="${a.id}"> ${escapeHtml(a.name)} ${a.status === 'draft' ? '<small>(draft)</small>' : ''}</label>`).join('')}</div><p class="tip">Archetypes are discovery presets. They do not certify that a feature combination has been implemented or verified.</p><button class="button" type="submit">Create project </button></form>`;
  document.querySelector('#new-form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const value = name => form.elements.namedItem(name).value;
    const body = { name: value('name'), brief: value('brief'), outcome: value('outcome'), baseline: value('baseline'), archetypeIds: [...form.querySelectorAll('[name=archetype]:checked')].map(input => input.value) };
    try { const project = await api('/api/projects', { method: 'POST', body }); await refresh(); navigate('project', project.id); notify('Project created'); }
    catch (error) { notify(error.message, true); }
  };
}
function renderArchetypes() {
  content.innerHTML = heading('Reusable starting points', 'Archetype presets', 'These project types guide discovery. New entries start as draft.') +
    `<div class="grid"><div class="panel"><h2>Available presets</h2>${state.archetypes.map(a => `<div class="record"><strong>${escapeHtml(a.name)}</strong> <span class="pill">${escapeHtml(a.status)}</span></div>`).join('')}</div><div class="panel"><h2>Add an archetype</h2><p class="muted">A new type becomes a draft preset. Pack questions, evaluation cases, and coverage evidence come in a later slice.</p><form id="archetype-form"><label class="field">Name<input name="name" required maxlength="120" placeholder="e.g. Learning platform"></label><button class="button">Add draft preset</button></form></div></div>`;
  document.querySelector('#archetype-form').onsubmit = async event => {
    event.preventDefault();
    try { await api('/api/archetypes', { method: 'POST', body: { name: event.currentTarget.elements.namedItem('name').value } }); await refresh(); notify('Draft archetype added'); }
    catch (error) { notify(error.message, true); }
  };
}
function renderProject() {
  const p = state.projects.find(item => item.id === selectedId);
  if (!p) return navigate('overview');
  if (p.deletedAt) { showTrash = true; return navigate('overview'); }
  const types = p.archetypeIds.map(id => state.archetypes.find(a => a.id === id)?.name).filter(Boolean);
  content.innerHTML = `<button class="back" id="back"> All projects</button>` + heading('Project workspace', escapeHtml(p.name), `${escapeHtml(types.join(' � '))}`, '<button class="button secondary" id="delete-project">Delete project</button>') +
    `<div class="stage-list">${state.stages.map(s => `<span class="${p.stage === s ? 'current' : ''}">${escapeHtml(s)}</span>`).join('')}</div>` +
    `<div class="grid"><div><div class="panel"><h2>Source & outcome</h2><p>${escapeHtml(p.brief)}</p><p><strong>Intended outcome:</strong> ${escapeHtml(p.outcome || 'To clarify')}</p><p><strong>Baseline:</strong> ${escapeHtml(p.baseline)}</p></div><div class="panel"><h2>Requirement snapshots</h2><p class="muted">Each addition is kept as a numbered snapshot. Review the delta before treating it as approved scope.</p>${p.requirements.map(r => `<div class="record"><small>Version ${r.version} � ${new Date(r.createdAt).toLocaleString()}</small><p>${escapeHtml(r.text)}</p></div>`).join('') || '<p class="muted">No requirements recorded yet.</p>'}<form id="requirement-form"><label class="field">Add requirement snapshot<textarea name="text" required maxlength="10000" placeholder="State the behavior and any acceptance examples"></textarea></label><button class="button">Record snapshot</button></form></div></div>` +
    `<div><div class="panel"><h2>Current stage</h2><p class="tip">Stage changes are manual tracking only. Approval gates and evidence checks are planned.</p><form id="stage-form" class="inline-form"><label class="field">Stage<select name="stage">${state.stages.map(s => `<option ${s === p.stage ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}</select></label><button class="button secondary">Update</button></form></div><div class="panel"><h2>Decision inbox <span class="pill">${p.decisions.filter(d => d.status === 'open').length} open</span></h2>${p.decisions.map(d => `<div class="record"><strong>${escapeHtml(d.question)}</strong><p><small>Owner: ${escapeHtml(d.owner)}${d.consequence ? ` � Consequence: ${escapeHtml(d.consequence)}` : ''}</small></p>${d.status === 'open' ? `<form class="answer-form inline-form" data-decision="${d.id}"><label class="field">Answer<input name="answer" required maxlength="4000" placeholder="Record the decision"></label><button class="button small">Resolve</button></form>` : `<p class="answer">� ${escapeHtml(d.answer)}</p>`}</div>`).join('') || '<p class="muted">No questions yet.</p>'}<form id="decision-form"><label class="field">Open question<input name="question" required maxlength="2000" placeholder="What needs a human decision?"></label><div class="grid"><label class="field">Owner<input name="owner" required maxlength="120" placeholder="Product owner"></label><label class="field">Consequence<input name="consequence" maxlength="2000" placeholder="What does this block?"></label></div><button class="button secondary">Add question</button></form></div></div></div>`;
  document.querySelector('#back').onclick = () => navigate('overview');
  const deleteButton = document.querySelector('#delete-project');
  deleteButton.onclick = async () => {
    if (!window.confirm(`Move "${p.name}" to Trash? You can restore it later.`)) return;
    try { await api(`/api/projects/${p.id}`, { method: 'DELETE' }); showTrash = false; await refresh(); navigate('overview'); notify('Project moved to Trash'); }
    catch (error) { notify(error.message, true); }
  };
  bindForm('#requirement-form', `/api/projects/${p.id}/requirements`, 'Requirement snapshot recorded', f => ({ text: f.elements.namedItem('text').value }));
  bindForm('#decision-form', `/api/projects/${p.id}/decisions`, 'Decision question added', f => ({ question: f.elements.namedItem('question').value, owner: f.elements.namedItem('owner').value, consequence: f.elements.namedItem('consequence').value }));
  bindForm('#stage-form', `/api/projects/${p.id}/stage`, 'Stage updated', f => ({ stage: f.elements.namedItem('stage').value }));
  document.querySelectorAll('.answer-form').forEach(form => bindForm(form, `/api/projects/${p.id}/decisions/${form.dataset.decision}`, 'Decision recorded', f => ({ answer: f.elements.namedItem('answer').value }), 'PATCH'));
}
function bindForm(selector, url, success, payload, method = 'POST') {
  const form = typeof selector === 'string' ? document.querySelector(selector) : selector;
  form.onsubmit = async event => {
    event.preventDefault();
    try { await api(url, { method, body: payload(event.currentTarget) }); await refresh(); notify(success); }
    catch (error) { notify(error.message, true); }
  };
}
document.querySelector('#overview-link').onclick = () => navigate('overview');
document.querySelector('#new-link').onclick = () => navigate('new');
document.querySelector('#archetype-link').onclick = () => navigate('archetypes');
refresh().catch(error => notify(error.message, true));

