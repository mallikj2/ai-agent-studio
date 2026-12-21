const crypto = require('node:crypto');
const path = require('node:path');

const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const MAX_EXTRACTED_CHARACTERS = 100000;

function bad(message) { return Object.assign(new Error(message), { status: 400 }); }

async function extractDocument(input) {
  if (!input || typeof input !== 'object' || typeof input.name !== 'string' ||
      typeof input.data !== 'string' || input.name.length > 255) throw bad('Choose a PDF or Word document');
  const name = path.basename(input.name.replace(/\\/g, '/'));
  const extension = path.extname(name).toLowerCase();
  if (!['.pdf', '.doc', '.docx'].includes(extension)) throw bad('Choose a PDF, .doc, or .docx file');
  if (!input.data || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(input.data)) throw bad('Invalid document data');
  const bytes = Buffer.from(input.data, 'base64');
  if (!bytes.length || bytes.length > MAX_DOCUMENT_BYTES) throw bad('Document must be 5 MB or smaller');
  if (extension === '.pdf' && bytes.subarray(0, 5).toString() !== '%PDF-') throw bad('File is not a PDF');
  if (extension === '.doc' && bytes.subarray(0, 8).toString('hex') !== 'd0cf11e0a1b11ae1') throw bad('File is not a .doc document');
  if (extension === '.docx' && bytes.subarray(0, 2).toString() !== 'PK') throw bad('File is not a .docx document');

  let text;
  try {
    if (extension === '.pdf') {
      const { PDFParse } = require('pdf-parse');
      const parser = new PDFParse({ data: bytes });
      try { text = (await parser.getText()).text; }
      finally { await parser.destroy(); }
    } else {
      const WordExtractor = require('word-extractor');
      text = (await new WordExtractor().extract(bytes)).getBody();
    }
  } catch (error) {
    if (error.code === 'MODULE_NOT_FOUND') throw Object.assign(new Error('Document extraction is unavailable; run npm install'), { status: 503 });
    throw bad('Could not read this document. Check that it is not password protected or damaged.');
  }
  text = String(text || '').replace(/\0/g, '').trim();
  if (!text) throw bad('No selectable text found. Scanned documents need OCR before upload.');
  if (text.length > MAX_EXTRACTED_CHARACTERS) throw bad('Document text is too long (max 100,000 characters)');
  return { name, extension, bytes, text, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
}

module.exports = { extractDocument, MAX_DOCUMENT_BYTES };
