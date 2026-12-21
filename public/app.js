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
function field(form, name) { return form.elements.namedItem(name).value; }
async function documentPayload(file) {
  if (!file) return null;
  if (!/\.(pdf|doc|docx)$/i.test(file.name)) throw new Error('Choose a PDF, .doc, or .docx file');
  if (file.size > 5 * 1024 * 1024) throw new Error('Document must be 5 MB or smaller');
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
  return { name: file.name, data: btoa(binary) };
}
function latest(p, type) { return (p.artifacts || []).filter(a => a.type === type).at(-1); }
function blocking(p) { return p.decisions.filter(d => d.blocking !== false && d.status !== 'confirmed'); }
function specReady(p) { return latest(p, 'spec')?.status === 'approved' && latest(p, 'shape')?.status === 'approved' && !blocking(p).length; }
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
  const open = active.reduce((sum, p) => sum + blocking(p).length, 0);
  const visible = showTrash ? trashed : active;
  content.innerHTML = heading('Your workspace', 'Project overview', 'Track what has been agreed, what is open, and what comes next.', '<button class="button" id="create-top">+ New project</button>') +
    `<div class="cards"><div class="card"><strong>${active.length}</strong><span>Active projects</span></div><div class="card"><strong>${open}</strong><span>Blocking decisions</span></div><div class="card"><strong>${state.archetypes.length}</strong><span>Archetype presets</span></div></div>` +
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
  content.innerHTML = heading('Start here', 'New project', 'Capture the original idea first. Combine project types when needed.') +
    `<form id="new-form" class="panel"><div class="grid"><label class="field">Project name<input name="name" maxlength="120" required placeholder="e.g. Lead and quote tracker"></label><label class="field">Business outcome<input name="outcome" maxlength="2000" placeholder="e.g. Reduce time to send a quote"></label></div><label class="field">Original brief or additional notes<textarea name="brief" maxlength="10000" placeholder="Who needs it, what should it do, and why?"></textarea></label><label class="field">Requirements document (PDF, .doc, or .docx; max 5 MB)<input type="file" name="document" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label><p class="muted">Provide a brief, a document, or both. Text is extracted from the document and kept as a source; scanned PDFs need OCR first.</p><label class="field">Current baseline<input name="baseline" maxlength="2000" placeholder="Leave blank if unknown"></label><h2>Pick project type</h2><label class="field">Primary archetype<select name="primary" required><option value="">Choose a starting point</option>${state.archetypes.map(a => `<option value="${a.id}">${escapeHtml(a.name)}${a.status === 'draft' ? ' (draft)' : ''}</option>`).join('')}</select></label><p class="muted">Add any other types involved:</p><div class="choices">${state.archetypes.map(a => `<label class="choice"><input type="checkbox" name="archetype" value="${a.id}"> ${escapeHtml(a.name)}</label>`).join('')}</div><p class="tip">These are discovery presets, not proof that a combination has been built or verified.</p><button class="button" type="submit">Create project</button></form>`;
  document.querySelector('#new-form').onsubmit = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const primary = field(form, 'primary');
    const body = { name: field(form, 'name'), brief: field(form, 'brief'), outcome: field(form, 'outcome'), baseline: field(form, 'baseline'), primaryArchetypeId: primary, archetypeIds: [primary, ...[...form.querySelectorAll('[name=archetype]:checked')].map(input => input.value)] };
    try {
      body.document = await documentPayload(form.elements.namedItem('document').files[0]);
      if (!body.brief.trim() && !body.document) throw new Error('Enter a brief or upload a document');
      const project = await api('/api/projects', { method: 'POST', body }); await refresh(); navigate('project', project.id); notify('Project created');
    } catch (error) { notify(error.message, true); }
  };
}
function renderArchetypes() {
  content.innerHTML = heading('Reusable starting points', 'Archetype presets', 'These project types guide discovery. New entries start as draft.') +
    `<div class="grid"><div class="panel"><h2>Available presets</h2>${state.archetypes.map(a => `<div class="record"><strong>${escapeHtml(a.name)}</strong> <span class="pill">${escapeHtml(a.status)}</span></div>`).join('')}</div><div class="panel"><h2>Add an archetype</h2><p class="muted">A new type becomes a draft preset. Pack questions and coverage evidence come later.</p><form id="archetype-form"><label class="field">Name<input name="name" required maxlength="120" placeholder="e.g. Learning platform"></label><button class="button">Add draft preset</button></form></div></div>`;
  document.querySelector('#archetype-form').onsubmit = async event => {
    event.preventDefault();
    try { await api('/api/archetypes', { method: 'POST', body: { name: field(event.currentTarget, 'name') } }); await refresh(); notify('Draft archetype added'); }
    catch (error) { notify(error.message, true); }
  };
}
function sourcePanel(p) {
  return `<div class="panel"><h2>Sources</h2><p class="muted">Keep the original brief, documents, and later notes visible. Rules must point to at least one source.</p>${(p.sources || []).map(s => `<div class="record"><strong>${escapeHtml(s.label)}</strong><small> · ${escapeHtml(s.kind)} · ${new Date(s.createdAt).toLocaleString()}</small>${s.kind === 'document' && s.file ? `<p><a href="/api/projects/${encodeURIComponent(p.id)}/sources/${encodeURIComponent(s.id)}/file">Download original document</a></p>` : ''}<p>${escapeHtml(s.content)}</p></div>`).join('')}<form id="source-form"><label class="field">Source label<input name="label" required maxlength="120" placeholder="e.g. Product interview 1"></label><label class="field">What did the source say?<textarea name="content" required maxlength="10000"></textarea></label><button class="button secondary">Add source note</button></form></div>`;
}
function rulePanel(p) {
  const sources = p.sources || [];
  return `<div class="panel"><h2>Rules & acceptance</h2><p class="muted">Each rule has a stable ID, source links and examples. A material edit goes through Change center.</p>${(p.rules || []).map(r => `<div class="record"><strong>${escapeHtml(r.code)} � ${escapeHtml(r.title)} � v${r.version}</strong><p>${escapeHtml(r.statement)}</p><small>Sources: ${r.sourceIds.map(id => escapeHtml(sources.find(s => s.id === id)?.label || 'Missing source')).join(', ')}</small><ul>${r.acceptanceExamples.map(e => `<li>${escapeHtml(e)}</li>`).join('')}</ul>${r.history.length ? `<small>${r.history.length} earlier version(s) retained</small>` : ''}</div>`).join('') || '<p class="muted">No structured rules yet.</p>'}<form id="rule-form"><label class="field">Rule title<input name="title" required maxlength="160" placeholder="e.g. Only approved quote revision can be sent"></label><label class="field">Rule statement<textarea name="statement" required maxlength="4000"></textarea></label><label class="field">Acceptance examples (one per line)<textarea name="examples" required placeholder="Given ..., when ..., then ..."></textarea></label><fieldset><legend>Source links</legend>${sources.map(s => `<label class="choice"><input type="checkbox" name="source" value="${s.id}"> ${escapeHtml(s.label)}</label>`).join('')}</fieldset><button class="button secondary">Add rule</button></form></div>`;
}
function evidencePanel(p) {
  const spec = latest(p, 'spec');
  const options = (p.rules || []).filter(r => spec?.ruleIds?.includes(r.id)).flatMap(r => r.acceptanceExamples.map((example, index) =>
    `<option value="${escapeHtml(r.id)}:${index}">${escapeHtml(r.code)} v${r.version} / ${index + 1}: ${escapeHtml(example)}</option>`));
  return `<div class="panel"><h2>Acceptance observations</h2><p class="muted">Manual observations are tied to an exact Spec, rule version and acceptance example. A reported pass is not an independent verification or release approval. Earlier records remain visible when inputs change.</p>${(p.evidence || []).map(e => `<div class="record"><strong>${escapeHtml(e.ruleCode)} v${e.ruleVersion} / example ${e.exampleIndex + 1} · ${escapeHtml(e.result.replace('_', ' '))}</strong> <span class="pill ${e.current ? '' : 'neutral'}">${e.current ? 'Current inputs' : 'Stale inputs'}</span><p>${escapeHtml(e.example)}</p><small>Spec v${e.specVersion} · ${escapeHtml(e.method)} · ${escapeHtml(e.recordedBy)} · ${new Date(e.at).toLocaleString()}</small><p>${escapeHtml(e.observed)}</p>${e.reference ? `<small>Reference: ${escapeHtml(e.reference)}</small>` : ''}</div>`).join('') || '<p class="muted">No observations recorded.</p>'}${spec?.status === 'approved' && options.length ? `<form id="evidence-form"><label class="field">Acceptance example<select name="example">${options.join('')}</select></label><div class="grid"><label class="field">Result<select name="result"><option value="not_run">Not run</option><option value="passed">Passed (reported)</option><option value="failed">Failed (reported)</option></select></label><label class="field">Method<input name="method" required maxlength="500" placeholder="e.g. Manual browser scenario"></label></div><label class="field">What happened?<textarea name="observed" required maxlength="4000"></textarea></label><label class="field">Evidence reference (optional)<input name="reference" maxlength="1000" placeholder="e.g. local test log or screenshot name"></label><label class="field">Recorded by<input name="recordedBy" required maxlength="120"></label><button class="button secondary">Record observation</button></form>` : '<p class="muted">Review a Spec with linked rules to record observations.</p>'}</div>`;
}
function baseChangePanel(p) {
  const rules = p.rules || [];
  const sources = p.sources || [];
  const currentSpec = latest(p, 'spec');
  return `<div class="panel"><h2>Change center</h2><p class="muted">A proposal records the old rule version and possible impact. Approval updates the rule and makes the reviewed Spec stale. Design, code and test impact still need manual review.</p>${(p.changeRequests || []).map(c => `<div class="record"><strong>${escapeHtml(rules.find(r => r.id === c.ruleId)?.code || 'Rule')} � ${escapeHtml(c.status)}</strong><p>${escapeHtml(c.reason)}</p><p><small>v${c.baseVersion}  ${escapeHtml(c.title)}: ${escapeHtml(c.statement)}</small></p><small>Impact at proposal: Spec ${c.impact.specVersion ? `v${c.impact.specVersion}` : 'not started'}${c.impact.specLinked ? ' linked' : ' not linked'}; stage ${escapeHtml(c.impact.stage)}. ${escapeHtml(c.impact.note)}</small>${c.status === 'proposed' ? `<form class="change-review-form inline-form" data-change="${c.id}"><label class="field">Human reviewer<input name="reviewer" required maxlength="120"></label><label class="field">Decision<select name="decision"><option value="approved">Approve change</option><option value="rejected">Reject change</option></select></label><button class="button small secondary">Record review</button></form>` : `<p class="review-note">${escapeHtml(c.status)} by ${escapeHtml(c.reviewedBy)} � ${new Date(c.reviewedAt).toLocaleString()}</p>`}</div>`).join('') || '<p class="muted">No change proposals yet.</p>'}${rules.length ? `<form id="change-form"><label class="field">Rule to change<select name="ruleId">${rules.map(r => `<option value="${r.id}">${escapeHtml(r.code)} � ${escapeHtml(r.title)}</option>`).join('')}</select></label><div class="tip" id="impact-preview">${currentSpec ? `Current Spec v${currentSpec.version} will need re-review if this change is approved.` : 'No Spec version exists yet.'}</div><label class="field">Proposed title<input name="title" required maxlength="160"></label><label class="field">Proposed statement<textarea name="statement" required maxlength="4000"></textarea></label><label class="field">Proposed acceptance examples (one per line)<textarea name="examples" required></textarea></label><fieldset><legend>Sources for proposed rule</legend>${sources.map(s => `<label class="choice"><input type="checkbox" name="source" value="${s.id}"> ${escapeHtml(s.label)}</label>`).join('')}</fieldset><div class="grid"><label class="field">Reason<input name="reason" required maxlength="2000"></label><label class="field">Requested by<input name="requestedBy" required maxlength="120"></label></div><button class="button secondary">Propose change</button></form>` : '<p class="muted">Add a rule before proposing a change.</p>'}</div>`;
}
function changePanel(p) {
  let html = baseChangePanel(p);
  for (const change of p.changeRequests || []) {
    if (change.status !== 'proposed') continue;
    const rule = p.rules.find(r => r.id === change.ruleId);
    const before = `<div class="change-delta"><strong>Current ${escapeHtml(rule.code)} v${rule.version}</strong><p>${escapeHtml(rule.statement)}</p><small>Examples: ${rule.acceptanceExamples.map(escapeHtml).join(' | ')}</small></div>`;
    const after = `<div class="change-delta"><strong>Proposed</strong><p>${escapeHtml(change.statement)}</p><small>Examples: ${change.acceptanceExamples.map(escapeHtml).join(' | ')} � Sources: ${change.sourceIds.map(id => escapeHtml(p.sources.find(s => s.id === id)?.label || 'Missing source')).join(', ')}</small></div>`;
    const marker = `<form class="change-review-form inline-form" data-change="${change.id}">`;
    html = html.replace(marker, before + after + marker);
  }
  return html;
}
function baseArtifactPanel(p, type) {
  const versions = (p.artifacts || []).filter(a => a.type === type);
  const current = versions.at(-1);
  return `<div class="panel"><div class="list-heading"><h2>${type === 'shape' ? 'Shape' : 'Spec'} drafts</h2><span class="pill ${current?.status === 'approved' ? '' : 'neutral'}">${current ? `v${current.version} � ${escapeHtml(current.status)}` : 'Not started'}</span></div><p class="muted">${type === 'shape' ? 'Users, journeys, states, data, boundaries and unknowns.' : 'Rules, acceptance examples, exclusions, nonfunctional needs and open conditions.'}</p>${versions.map(a => `<div class="record"><strong>v${a.version} � ${escapeHtml(a.status)}</strong><small> � Source: ${escapeHtml(a.sourceRef)} � ${new Date(a.createdAt).toLocaleString()}</small><p>${escapeHtml(a.content)}</p>${a.approval ? `<p class="review-note">Reviewed by ${escapeHtml(a.approval.reviewer)} at ${new Date(a.approval.at).toLocaleString()} � content SHA-256 ${escapeHtml(a.approval.digest.slice(0, 12))}.${a.status === 'stale' ? ' � review is stale' : ''}</p>` : ''}${current?.id === a.id && a.status !== 'approved' ? `<form class="approve-form inline-form" data-artifact="${a.id}"><label class="field">Reviewer name<input name="approver" maxlength="120" required placeholder="Name of human reviewer"></label><button class="button small secondary">Record review</button></form>` : ''}</div>`).join('') || '<p class="muted">No typed draft yet.</p>'}<form class="artifact-form" data-type="${type}"><label class="field">Source reference<input name="sourceRef" required maxlength="500" placeholder="e.g. Original brief + decision D-2"></label><label class="field">New ${type === 'shape' ? 'Shape' : 'Spec'} version<textarea name="content" required maxlength="15000" placeholder="Write the reviewable draft here"></textarea></label><button class="button secondary">Save draft version</button></form></div>`;
}
function artifactPanel(p, type) {
  let html = baseArtifactPanel(p, type);
  if (type === 'spec' && (p.rules || []).length) {
    const choices = `<fieldset><legend>Rules covered by this Spec</legend>${p.rules.map(r => `<label class="choice"><input type="checkbox" name="rule" value="${r.id}"> ${escapeHtml(r.code)} � ${escapeHtml(r.title)} (v${r.version})</label>`).join('')}</fieldset>`;
    html = html.replace('<button class="button secondary">Save draft version</button>', `${choices}<button class="button secondary">Save draft version</button>`);
    const current = latest(p, 'spec');
    if (current) html = html.replace('<p class="muted">Rules, acceptance examples, exclusions, nonfunctional needs and open conditions.</p>', `<p class="muted">Rules, acceptance examples, exclusions, nonfunctional needs and open conditions. Current draft links ${(current.ruleIds || []).length} of ${p.rules.length} rules.</p>`);
  }
  return html;
}
function decisionPanel(p) {
  return `<div class="panel"><h2>Decision inbox <span class="pill">${blocking(p).length} blocking</span></h2><p class="muted">Assumptions and older answers are not confirmed decisions. Record who answered and whether the business owner confirmed it.</p>${p.decisions.map(d => `<div class="record"><strong>${escapeHtml(d.question)}</strong><p><small>Owner: ${escapeHtml(d.owner)}${d.consequence ? ` � Consequence: ${escapeHtml(d.consequence)}` : ''} � ${d.blocking === false ? 'Nonblocking' : 'Blocks review'}</small></p><span class="pill ${d.status === 'confirmed' ? '' : 'neutral'}">${escapeHtml(d.status === 'answered' ? 'legacy answer, unconfirmed' : d.status)}</span>${d.answer ? `<p>${escapeHtml(d.answer)}${d.answeredBy ? ` - ${escapeHtml(d.answeredBy)}` : ''}</p>` : ''}<form class="answer-form" data-decision="${d.id}"><label class="field">Answer<input name="answer" required maxlength="4000" value="${escapeHtml(d.answer)}" placeholder="Record the decision"></label><div class="grid"><label class="field">Answered by<input name="answeredBy" required maxlength="120" value="${escapeHtml(d.answeredBy || '')}" placeholder="Human decision owner"></label><label class="field">Classification<select name="status"><option value="assumption" ${d.status === 'assumption' ? 'selected' : ''}>Assumption, needs confirmation</option><option value="confirmed" ${d.status === 'confirmed' ? 'selected' : ''}>Confirmed business decision</option></select></label></div><button class="button small secondary">${d.status === 'open' ? 'Record answer' : 'Update decision'}</button></form></div>`).join('') || '<p class="muted">No questions yet.</p>'}<form id="decision-form"><label class="field">Open question<input name="question" required maxlength="2000" placeholder="What needs a human decision?"></label><div class="grid"><label class="field">Owner<input name="owner" required maxlength="120" placeholder="Product owner"></label><label class="field">Consequence<input name="consequence" maxlength="2000" placeholder="What does this block?"></label></div><button class="button secondary">Add blocking question</button></form></div>`;
}
function renderProject() {
  const p = state.projects.find(item => item.id === selectedId);
  if (!p) return navigate('overview');
  if (p.deletedAt) { showTrash = true; return navigate('overview'); }
  const primary = state.archetypes.find(a => a.id === (p.primaryArchetypeId || p.archetypeIds[0]))?.name || 'Unknown';
  const additional = p.archetypeIds.filter(id => id !== (p.primaryArchetypeId || p.archetypeIds[0])).map(id => state.archetypes.find(a => a.id === id)?.name).filter(Boolean);
  const ready = specReady(p);
  const pending = blocking(p).length;
  const paused = !ready && state.stages.indexOf(p.stage) >= state.stages.indexOf('Build');
  content.innerHTML = `<button class="back" id="back"> All projects</button>` + heading('Project workspace', escapeHtml(p.name), `Primary: ${escapeHtml(primary)}${additional.length ? ` � Also: ${escapeHtml(additional.join(', '))}` : ''}`, '<button class="button secondary" id="delete-project">Delete project</button>') +
    `<div class="stage-list">${state.stages.map(s => `<span class="${p.stage === s ? (paused ? 'paused' : 'current') : ''}">${escapeHtml(s)}${p.stage === s && paused ? ' � paused' : ''}</span>`).join('')}</div><div class="tip gate">${ready ? `Latest Spec v${latest(p, 'spec').version} has a recorded human review. This is a planning gate, not proof of implementation.` : `${paused ? `${escapeHtml(p.stage)} paused. ` : ''}Build blocked: ${pending} unconfirmed blocking decision(s); Shape and latest Spec both need recorded human review.`}</div>` +
    `<div class="grid"><div><div class="panel"><h2>Source & outcome</h2><p>${escapeHtml(p.brief)}</p><p><strong>Intended outcome:</strong> ${escapeHtml(p.outcome || 'To clarify')}</p><p><strong>Baseline:</strong> ${escapeHtml(p.baseline)}</p></div>${artifactPanel(p, 'shape')}${artifactPanel(p, 'spec')}<div class="panel"><h2>Legacy requirement snapshots</h2><p class="muted">Earlier entries remain readable but have no typed review or approval. Copy relevant content into a new Shape or Spec draft to review it.</p>${p.requirements.map(r => `<div class="record"><small>Snapshot ${r.version} � ${new Date(r.createdAt).toLocaleString()}</small><p>${escapeHtml(r.text)}</p></div>`).join('') || '<p class="muted">None.</p>'}<form id="requirement-form"><label class="field">Add legacy note<textarea name="text" required maxlength="10000"></textarea></label><button class="button secondary">Record note</button></form></div></div>` +
    `<div><div class="panel"><h2>Current working stage</h2><p class="muted">A stage label tracks work in progress. Build and later stages require the latest approved Spec and confirmed blocking decisions; deployment and release evidence are not automated yet.</p><form id="stage-form" class="inline-form"><label class="field">Stage<select name="stage">${state.stages.map(s => `<option ${s === p.stage ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}</select></label><button class="button secondary">Update</button></form></div>${decisionPanel(p)}</div></div>`;
  const columns = content.querySelector('.grid');
  columns.children[0].children[0].insertAdjacentHTML('afterend', sourcePanel(p) + rulePanel(p) + evidencePanel(p));
  columns.children[1].insertAdjacentHTML('beforeend', changePanel(p));
  document.querySelector('#back').onclick = () => navigate('overview');
  document.querySelector('#delete-project').onclick = async () => {
    if (!window.confirm(`Move "${p.name}" to Trash? You can restore it later.`)) return;
    try { await api(`/api/projects/${p.id}`, { method: 'DELETE' }); showTrash = false; await refresh(); navigate('overview'); notify('Project moved to Trash'); }
    catch (error) { notify(error.message, true); }
  };
  bindForm('#requirement-form', `/api/projects/${p.id}/requirements`, 'Note recorded', f => ({ text: field(f, 'text') }));
  bindForm('#source-form', `/api/projects/${p.id}/sources`, 'Source added', f => ({ label: field(f, 'label'), content: field(f, 'content') }));
  bindForm('#rule-form', `/api/projects/${p.id}/rules`, 'Rule added', f => ({ title: field(f, 'title'), statement: field(f, 'statement'), acceptanceExamples: field(f, 'examples').split('\n').map(s => s.trim()).filter(Boolean), sourceIds: [...f.querySelectorAll('[name=source]:checked')].map(input => input.value) }));
  if (document.querySelector('#evidence-form')) bindForm('#evidence-form', `/api/projects/${p.id}/evidence`, 'Observation recorded', f => { const [ruleId, index] = field(f, 'example').split(':'); return { ruleId, exampleIndex: Number(index), result: field(f, 'result'), method: field(f, 'method'), observed: field(f, 'observed'), reference: field(f, 'reference'), recordedBy: field(f, 'recordedBy') }; });
  bindForm('#decision-form', `/api/projects/${p.id}/decisions`, 'Question added', f => ({ question: field(f, 'question'), owner: field(f, 'owner'), consequence: field(f, 'consequence') }));
  bindForm('#stage-form', `/api/projects/${p.id}/stage`, 'Stage updated', f => ({ stage: field(f, 'stage') }));
  document.querySelectorAll('.artifact-form').forEach(form => bindForm(form, `/api/projects/${p.id}/artifacts`, 'Draft version saved', f => ({ type: f.dataset.type, sourceRef: field(f, 'sourceRef'), content: field(f, 'content'), ruleIds: [...f.querySelectorAll('[name=rule]:checked')].map(input => input.value) })));
  document.querySelectorAll('.approve-form').forEach(form => bindForm(form, `/api/projects/${p.id}/artifacts/${form.dataset.artifact}/approve`, 'Review recorded', f => ({ approver: field(f, 'approver') })));
  document.querySelectorAll('.answer-form').forEach(form => bindForm(form, `/api/projects/${p.id}/decisions/${form.dataset.decision}`, 'Decision updated', f => ({ answer: field(f, 'answer'), answeredBy: field(f, 'answeredBy'), status: field(f, 'status') }), 'PATCH'));
  document.querySelectorAll('.change-review-form').forEach(form => bindForm(form, `/api/projects/${p.id}/changes/${form.dataset.change}/review`, 'Change reviewed', f => ({ reviewer: field(f, 'reviewer'), decision: field(f, 'decision') })));
  const changeForm = document.querySelector('#change-form');
  if (changeForm) {
    const prefill = () => {
      const rule = p.rules.find(r => r.id === field(changeForm, 'ruleId'));
      changeForm.elements.namedItem('title').value = rule.title;
      changeForm.elements.namedItem('statement').value = rule.statement;
      changeForm.elements.namedItem('examples').value = rule.acceptanceExamples.join('\n');
      changeForm.querySelectorAll('[name=source]').forEach(input => { input.checked = rule.sourceIds.includes(input.value); });
      const spec = latest(p, 'spec');
      document.querySelector('#impact-preview').textContent = spec ? `Spec v${spec.version} ${spec.ruleIds?.includes(rule.id) ? 'links this rule' : 'does not link this rule'}; approving a change will make its review stale. Other impacts need manual review.` : 'No Spec version exists yet.';
    };
    changeForm.elements.namedItem('ruleId').onchange = prefill;
    prefill();
    bindForm(changeForm, f => `/api/projects/${p.id}/rules/${field(f, 'ruleId')}/changes`, 'Change proposed', f => ({ title: field(f, 'title'), statement: field(f, 'statement'), acceptanceExamples: field(f, 'examples').split('\n').map(s => s.trim()).filter(Boolean), sourceIds: [...f.querySelectorAll('[name=source]:checked')].map(input => input.value), reason: field(f, 'reason'), requestedBy: field(f, 'requestedBy') }));
  }
}
function bindForm(selector, url, success, payload, method = 'POST') {
  const form = typeof selector === 'string' ? document.querySelector(selector) : selector;
  form.onsubmit = async event => {
    event.preventDefault();
    try { await api(typeof url === 'function' ? url(event.currentTarget) : url, { method, body: payload(event.currentTarget) }); await refresh(); notify(success); }
    catch (error) { notify(error.message, true); }
  };
}
document.querySelector('#overview-link').onclick = () => navigate('overview');
document.querySelector('#new-link').onclick = () => navigate('new');
document.querySelector('#archetype-link').onclick = () => navigate('archetypes');
refresh().catch(error => notify(error.message, true));

