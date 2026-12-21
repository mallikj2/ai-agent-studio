const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { STAGES, createStore, cleanText, getProject, createProject, addRequirement, addDecision, latestArtifact, blockers, addArtifact, approveArtifact, recordDecision, addSource, addRule, proposeChange, reviewChange, addEvidence, evidenceCurrent } = require('./lib');
const { extractDocument } = require('./document');

const root = __dirname;
const store = createStore(process.env.STUDIO_DATA_FILE || path.join(root, 'data', 'studio.json'));
const port = Number(process.env.STUDIO_PORT || 4173);
const staticFiles = { '/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/style.css': ['style.css', 'text/css; charset=utf-8'] };

function respond(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(payload));
}

async function bodyOf(req, limit = 25000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Request too large'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
  catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}
const allowedHostnames = new Set(['127.0.0.1', 'localhost', '[::1]']);
// The studio has no login, so the only protection against other web pages is the browser's same-origin
// rules. Reject unexpected Host headers (DNS rebinding), foreign Origins (cross-site writes), and bodies
// that are not declared as JSON (cross-site "simple" requests that skip the CORS preflight).
function guardRequest(req) {
  const host = req.headers.host || '';
  let parsedHost;
  try { parsedHost = new URL(`http://${host}`); } catch { /* rejected below */ }
  if (!parsedHost || !allowedHostnames.has(parsedHost.hostname) || parsedHost.host.toLowerCase() !== host.toLowerCase() ||
      parsedHost.pathname !== '/' || parsedHost.username || parsedHost.password || parsedHost.search || parsedHost.hash) {
    throw Object.assign(new Error('Forbidden host'), { status: 403 });
  }
  if (req.headers.origin !== undefined) {
    let origin;
    try { origin = new URL(req.headers.origin); } catch { /* rejected below */ }
    if (!origin || origin.protocol !== 'http:' || origin.host.toLowerCase() !== host.toLowerCase() ||
        origin.origin !== req.headers.origin) throw Object.assign(new Error('Forbidden origin'), { status: 403 });
  }
  const hasBody = Number(req.headers['content-length'] || 0) > 0 || req.headers['transfer-encoding'] !== undefined;
  if (['POST', 'PATCH', 'PUT'].includes(req.method) && hasBody && !/^application\/json\s*(;|$)/i.test(req.headers['content-type'] || '')) {
    throw Object.assign(new Error('Content-Type must be application/json'), { status: 415 });
  }
}

const server = http.createServer(async (req, res) => {
  try {
    guardRequest(req);
    const url = new URL(req.url, 'http://127.0.0.1');
    const segments = url.pathname.split('/').filter(Boolean);
    if (req.method === 'GET' && staticFiles[url.pathname]) {
      const [file, type] = staticFiles[url.pathname];
      res.writeHead(200, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
      fs.createReadStream(path.join(root, 'public', file)).pipe(res);
      return;
    }
    if (req.method === 'GET' && url.pathname === '/api/state') {
      const state = store.read();
      return respond(res, 200, { ...state, projects: state.projects.map(project => ({ ...project, evidence: (project.evidence || []).map(item => ({ ...item, current: !!evidenceCurrent(project, item) })) })), stages: STAGES });
    }
    if (req.method === 'POST' && url.pathname === '/api/projects') {
      const body = await bodyOf(req, 7 * 1024 * 1024);
      const document = body.document ? await extractDocument(body.document) : null;
      if (!document) return respond(res, 201, store.update(state => createProject(state, body)));
      const file = `${crypto.randomUUID()}${document.extension}`;
      const directory = path.join(path.dirname(process.env.STUDIO_DATA_FILE || path.join(root, 'data', 'studio.json')), 'uploads');
      // Validate all project fields before writing the original file.
      createProject(store.read(), body, { ...document, file });
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, file), document.bytes, { flag: 'wx', mode: 0o600 });
      try { return respond(res, 201, store.update(state => createProject(state, body, { ...document, file }))); }
      catch (error) { fs.unlinkSync(path.join(directory, file)); throw error; }
    }
    if (segments[0] === 'api' && segments[1] === 'projects' && segments[3] === 'sources' && segments[5] === 'file' && segments.length === 6 && req.method === 'GET') {
      const project = getProject(store.read(), segments[2]);
      if (project.deletedAt) throw Object.assign(new Error('Restore this project to view its document'), { status: 409 });
      const source = project.sources.find(item => item.id === segments[4] && item.kind === 'document');
      if (!source || !/^[a-f0-9-]{36}\.(pdf|doc|docx)$/.test(source.file || '')) throw Object.assign(new Error('Document not found'), { status: 404 });
      const directory = path.join(path.dirname(process.env.STUDIO_DATA_FILE || path.join(root, 'data', 'studio.json')), 'uploads');
      const filepath = path.join(directory, source.file);
      if (!fs.existsSync(filepath)) throw Object.assign(new Error('Original document is missing'), { status: 404 });
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="document${path.extname(source.file)}"; filename*=UTF-8''${encodeURIComponent(source.label)}`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
      fs.createReadStream(filepath).pipe(res);
      return;
    }
    if (segments[0] === 'api' && segments[1] === 'projects' && segments.length === 3 && req.method === 'DELETE') {
      return respond(res, 200, store.update(state => {
        const project = getProject(state, segments[2]);
        if (project.deletedAt) throw Object.assign(new Error('Project is already in Trash'), { status: 409 });
        project.deletedAt = new Date().toISOString();
        project.updatedAt = project.deletedAt;
        return project;
      }));
    }
    if (segments[0] === 'api' && segments[1] === 'projects' && segments.length === 4 && segments[3] === 'restore' && req.method === 'POST') {
      return respond(res, 200, store.update(state => {
        const project = getProject(state, segments[2]);
        if (!project.deletedAt) throw Object.assign(new Error('Project is not in Trash'), { status: 409 });
        delete project.deletedAt;
        project.updatedAt = new Date().toISOString();
        return project;
      }));
    }
    if (req.method === 'POST' && url.pathname === '/api/archetypes') {
      const body = await bodyOf(req);
      return respond(res, 201, store.update(state => {
        const name = cleanText(body.name, 'Archetype name', 120);
        if (state.archetypes.some(a => a.name.toLowerCase() === name.toLowerCase())) throw Object.assign(new Error('Archetype already exists'), { status: 409 });
        const archetype = { id: require('node:crypto').randomUUID(), name, status: 'draft' };
        state.archetypes.push(archetype);
        return archetype;
      }));
    }
    if (segments[0] === 'api' && segments[1] === 'projects' && segments.length === 4 && req.method === 'POST') {
      const body = await bodyOf(req);
      const id = segments[2];
      if (getProject(store.read(), id).deletedAt) throw Object.assign(new Error('Restore this project before editing it'), { status: 409 });
      if (segments[3] === 'requirements') return respond(res, 201, store.update(state => addRequirement(getProject(state, id), body)));
      if (segments[3] === 'decisions') return respond(res, 201, store.update(state => addDecision(getProject(state, id), body)));
      if (segments[3] === 'sources') return respond(res, 201, store.update(state => addSource(getProject(state, id), body)));
      if (segments[3] === 'rules') return respond(res, 201, store.update(state => addRule(getProject(state, id), body)));
      if (segments[3] === 'evidence') return respond(res, 201, store.update(state => addEvidence(getProject(state, id), body)));
      if (segments[3] === 'artifacts') return respond(res, 201, store.update(state => addArtifact(getProject(state, id), body)));
      if (segments[3] === 'stage') return respond(res, 200, store.update(state => {
        const project = getProject(state, id);
        if (!STAGES.includes(body.stage)) throw Object.assign(new Error('Invalid stage'), { status: 400 });
        if (STAGES.indexOf(body.stage) >= STAGES.indexOf('Build') && (latestArtifact(project, 'spec')?.status !== 'approved' || blockers(project).length)) {
          throw Object.assign(new Error('Build and later stages require the latest Spec approval and confirmed blocking decisions'), { status: 409 });
        }
        project.stage = body.stage;
        project.updatedAt = new Date().toISOString();
        return project;
      }));
    }
    if (segments[0] === 'api' && segments[1] === 'projects' && segments[3] === 'rules' && segments[5] === 'changes' && segments.length === 6 && req.method === 'POST') {
      const body = await bodyOf(req);
      return respond(res, 201, store.update(state => {
        const project = getProject(state, segments[2]);
        if (project.deletedAt) throw Object.assign(new Error('Restore this project before editing it'), { status: 409 });
        return proposeChange(project, segments[4], body);
      }));
    }
    if (segments[0] === 'api' && segments[1] === 'projects' && segments[3] === 'changes' && segments[5] === 'review' && segments.length === 6 && req.method === 'POST') {
      const body = await bodyOf(req);
      return respond(res, 200, store.update(state => {
        const project = getProject(state, segments[2]);
        if (project.deletedAt) throw Object.assign(new Error('Restore this project before editing it'), { status: 409 });
        return reviewChange(project, segments[4], body);
      }));
    }
    if (segments[0] === 'api' && segments[1] === 'projects' && segments[3] === 'artifacts' && segments[5] === 'approve' && segments.length === 6 && req.method === 'POST') {
      const body = await bodyOf(req);
      return respond(res, 200, store.update(state => {
        const project = getProject(state, segments[2]);
        if (project.deletedAt) throw Object.assign(new Error('Restore this project before editing it'), { status: 409 });
        return approveArtifact(project, segments[4], body);
      }));
    }
    if (segments[0] === 'api' && segments[1] === 'projects' && segments[3] === 'decisions' && segments.length === 5 && req.method === 'PATCH') {
      const body = await bodyOf(req);
      return respond(res, 200, store.update(state => {
        const project = getProject(state, segments[2]);
        if (project.deletedAt) throw Object.assign(new Error('Restore this project before editing it'), { status: 409 });
        return recordDecision(project, segments[4], body);
      }));
    }
    respond(res, 404, { error: 'Not found' });
  } catch (error) {
    respond(res, error.status || 500, { error: error.status ? error.message : 'Internal error' });
    if (!error.status) console.error(error);
  }
});

if (require.main === module) server.listen(port, '127.0.0.1', () => console.log(`AI Agent Studio: http://127.0.0.1:${port}`));
module.exports = server;

