#!/usr/bin/env node
// Import a saved Shaper reply or preserve a plain baseline verbatim.
const fs = require('node:fs');
const path = require('node:path');
const { parseArtifact, checkArtifacts, loadDirectory } = require('./trace');

function shape(raw, dir, notes) {
  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/);
  const FILE_LINE = /^\s*(?:\*\*|`)?FILE:\s*`?([^`*\s]+)`?(?:\*\*|`)?\s*$/i;
  const OPEN_FENCE = /^\s*(`{3,}|~{3,})[\w-]*\s*$/;
  const ARTIFACT = /^(Q|DEC|RISK)-\d{3,}\.md$/;

  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const m = FILE_LINE.exec(lines[i]);
    if (!m) {
      if (/^\s*(?:[*#` ]*FILE\s*:|INCOMPLETE\b)/i.test(lines[i])) throw Error('Malformed file header or incomplete reply');
      continue;
    }
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === '') j++;
    const open = j < lines.length ? OPEN_FENCE.exec(lines[j]) : null;
    if (!open) { blocks.push({ name: m[1], error: 'no fenced block after FILE line' }); continue; }
    const fence = open[1];
    const content = [];
    let k = j + 1;
    for (; k < lines.length; k++) {
      const t = lines[k].trim();
      if (t.length >= fence.length && t === fence[0].repeat(t.length)) break;
      content.push(lines[k]);
    }
    if (k >= lines.length) { blocks.push({ name: m[1], error: 'fence never closed (reply may be cut off)' }); continue; }
    blocks.push({ name: m[1], text: content.join('\n').replace(/\s+$/, '') + '\n' });
    i = k;
  }


  const parsed = loadDirectory(dir);
  const seen = new Set();
  const files = [];
  for (const {name, text, error} of blocks) {
    if (error) throw Error(name + ': ' + error);
    if (seen.has(name)) throw Error('Duplicate ' + name);
    seen.add(name);
    if (!text.trim()) throw Error('Empty ' + name);
    if (name === 'SHAPE.md') {
      if (/^---\s*\n/.test(text)) throw Error('SHAPE.md must not have metadata');
      files.push([path.join(notes, name), text]);
      continue;
    }
    if (!ARTIFACT.test(name)) throw Error('Unexpected file ' + name);
    const item = parseArtifact(text, name);
    if (item.error) throw Error(name + ': ' + item.error);
    const m = item.meta;
    const keys = [...text.split('\n---')[0].matchAll(/^([A-Za-z_]+):/gm)].map(x => x[1]);
    const allowed = ['id','type','title','version','lifecycle','links'];
    if (name.startsWith('Q-')) allowed.push('status','blocking','owner','consequence','default');
    if (name.startsWith('DEC-')) allowed.push('kind');
    const filled = v => typeof v === 'string' && v.trim() && !/^<.*>$/.test(v.trim());
    if (new Set(keys).size !== keys.length || keys.some(k => !allowed.includes(k)) ||
        !filled(m.title) || !item.body.trim() || m.version !== 1 || m.lifecycle !== 'recorded')
      throw Error(name + ': invalid metadata, duplicate field, approval or missing body');
    const decision = name.startsWith('DEC-');
    if (decision && m.kind !== 'assumption') throw Error(name + ': only assumptions allowed');
    if (name.startsWith('Q-') && (m.status !== 'open' || typeof m.blocking !== 'boolean' ||
        !filled(m.owner) || !filled(m.consequence) || !Object.hasOwn(m,'default') ||
        !(filled(m.default) || ['number','boolean'].includes(typeof m.default))))
      throw Error(name + ': incomplete open question');
    if (!Array.isArray(m.links) || !m.links.length || m.links.some(link =>
        !/^references: SRC-\d{3,}$/.test(link) && !(decision && /^derives_from: Q-\d{3,}$/.test(link))))
      throw Error(name + ': invalid or missing links');
    parsed.push(item);
    files.push([path.join(dir,name), text]);
  }
  if (!seen.has('SHAPE.md') || ![...seen].some(n => n.startsWith('Q-')))
    throw Error('Expected SHAPE.md and at least one Q file');
  const result = checkArtifacts(parsed);
  if (result.errors.length) throw Error(result.errors.join('\n'));
  for (const w of result.warnings) console.warn(w);
  return files;
}

function main(args) {
  const dry = args.includes('--dry-run');
  const plain = args.includes('--plain');
  const paths = args.filter(a => !['--dry-run','--plain'].includes(a));
  if (paths.length !== (plain ? 2 : 3) || paths.some(a => a.startsWith('--')))
    throw Error('Usage: [--dry-run] raw artifacts notes OR [--dry-run] --plain raw run-dir');
  const [input, dir, notes] = paths;
  const raw = fs.readFileSync(input,'utf8');
  if (!raw.trim()) throw Error('Empty response');
  const files = plain ? [[path.join(dir,'SPEC.md'),raw]] : shape(raw,dir,notes);
  for (const [target] of files) {
    if (fs.existsSync(target)) throw Error('Refusing to overwrite ' + target);
  }
  const created = [];
  try {
    for (const [target,text] of files) {
      if (dry) continue;
      fs.mkdirSync(path.dirname(target),{recursive:true});
      const fd = fs.openSync(target,'wx');
      created.push(target);
      try { fs.writeFileSync(fd,text); } finally { fs.closeSync(fd); }
    }
  } catch (err) {
    for (const target of created) fs.unlinkSync(target);
    throw err;
  }
  for (const [target] of files) console.log(dry ? 'Would write' : 'Wrote', target);
}
try { main(process.argv.slice(2)); }
catch (e) { console.error(e.message); process.exitCode = 1; }
