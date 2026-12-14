import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const execFileAsync = promisify(execFile);
const normalizeMrz = (line) => line.toUpperCase().replace(/[^A-Z0-9<]/g, '').replace(/O(?=[0-9<])/g, '0').replace(/[IL](?=[0-9<])/g, '1');
const mrzCheck = (value, check) => {
  if (!/^\d$/.test(check || '')) return false;
  const weights = [7, 3, 1];
  const sum = [...value].reduce((total, char, index) => total + ((char === '<' ? 0 : /^\d$/.test(char) ? Number(char) : char.charCodeAt(0) - 55) * weights[index % 3]), 0);
  return sum % 10 === Number(check);
};
const dateFromMrz = (value, future = false) => {
  if (!/^\d{6}$/.test(value || '')) return null;
  const yy = Number(value.slice(0, 2));
  const year = future ? (yy < 50 ? 2000 + yy : 1900 + yy) : (yy > 30 ? 1900 + yy : 2000 + yy);
  return `${year}-${value.slice(2, 4)}-${value.slice(4, 6)}`;
};

function extractMrz(text, suppliedNumber) {
  const lines = text.split(/\r?\n/).map(normalizeMrz).filter((line) => line.length >= 25 && line.includes('<'));
  let fields = {};
  let validChecks = [];
  if (lines.length >= 2 && lines.some((line) => line.startsWith('P<'))) {
    const firstIndex = lines.findIndex((line) => line.startsWith('P<'));
    const first = lines[firstIndex].padEnd(44, '<');
    const second = lines.slice(firstIndex + 1).find((line) => line.length >= 40)?.padEnd(44, '<');
    if (second) {
      const [surname = '', ...given] = first.slice(5).split('<<');
      fields = { full_name: `${surname.replace(/</g, ' ').trim()} ${given.join(' ').replace(/</g, ' ').trim()}`.trim(), nationality: second.slice(10,13), date_of_birth: dateFromMrz(second.slice(13,19)), expiry_date: dateFromMrz(second.slice(21,27), true), document_number: second.slice(0,9).replace(/</g,'') };
      validChecks = [mrzCheck(second.slice(0,9),second[9]), mrzCheck(second.slice(13,19),second[19]), mrzCheck(second.slice(21,27),second[27])];
    }
  } else {
    const firstIndex = lines.findIndex((line) => /^[IAC]</.test(line) && line.length >= 28);
    const first = firstIndex >= 0 ? lines[firstIndex].padEnd(30,'<') : null;
    const second = first && lines[firstIndex + 1]?.padEnd(30,'<');
    const third = first && lines[firstIndex + 2];
    if (first && second) {
      fields = { document_number: first.slice(5,14).replace(/</g,''), date_of_birth: dateFromMrz(second.slice(0,6)), nationality: second.slice(15,18), expiry_date: dateFromMrz(second.slice(8,14),true) };
      if (third) { const [surname='',...given] = third.split('<<'); fields.full_name = `${surname.replace(/</g,' ').trim()} ${given.join(' ').replace(/</g,' ').trim()}`.trim(); }
      validChecks = [mrzCheck(first.slice(5,14),first[14]), mrzCheck(second.slice(0,6),second[6]), mrzCheck(second.slice(8,14),second[14])];
    }
  }
  const cleanText = text.replace(/\r/g, '').replace(/[ \t]+/g, ' ');
  const capture = (...labels) => {
    const match = cleanText.match(new RegExp(`(?:${labels.join('|')})\\s*[:#-]?\\s*([^\\n]{2,80})`, 'i'));
    return match?.[1]?.trim().replace(/\s{2,}/g, ' ') || null;
  };
  const dateValue = capture('date of birth','birth date','DOB');
  const expiryValue = capture('date of expiry','expiry date','expiration date');
  const parseDate = (value) => {
    if (!value) return null;
    const iso = value.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
    if (iso) return `${iso[1]}-${iso[2].padStart(2,'0')}-${iso[3].padStart(2,'0')}`;
    const dmy = value.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/);
    if (dmy) return `${dmy[3]}-${dmy[2].padStart(2,'0')}-${dmy[1].padStart(2,'0')}`;
    return null;
  };
  fields.full_name ||= capture('full name','name');
  fields.date_of_birth ||= parseDate(dateValue);
  fields.nationality ||= capture('nationality','country');
  fields.expiry_date ||= parseDate(expiryValue);
  fields.document_number ||= capture('passport no','passport number','document no','document number','ID number');
  const normalized = (value) => (value || '').toUpperCase().replace(/[\s-]/g,'');
  const documentNumberMatches = fields.document_number && suppliedNumber ? normalized(fields.document_number) === normalized(suppliedNumber) : null;
  const populated = Object.values(fields).filter(Boolean).length;
  const checksValid = validChecks.length > 0 && validChecks.every(Boolean);
  return { fields, mrzChecksumValid: validChecks.length ? checksValid : null, documentNumberMatches, fieldCount: populated };
}

export async function analyzeIdentityDocument(buffer, mimeType, suppliedNumber) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'athlolink-ocr-'));
  try {
    let input = path.join(tempDir, mimeType === 'application/pdf' ? 'document.pdf' : `document.${mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'}`);
    await fs.writeFile(input, buffer);
    if (mimeType === 'application/pdf') {
      const prefix = path.join(tempDir, 'page');
      await execFileAsync(process.env.PDFTOPPM_BINARY || 'pdftoppm', ['-f','1','-l','1','-singlefile','-png',input,prefix], { timeout: 15000, maxBuffer: 1024 * 1024 });
      input = `${prefix}.png`;
    }
    const { stdout } = await execFileAsync(process.env.TESSERACT_BINARY || 'tesseract', [input,'stdout','-l',process.env.TESSERACT_LANG || 'eng','--psm','6'], { timeout: 20000, maxBuffer: 256 * 1024, windowsHide: true });
    const parsed = extractMrz(stdout, suppliedNumber);
    return { ...parsed, status: parsed.fieldCount > 0 ? 'complete' : 'no_text', provider: 'local_tesseract' };
  } catch (error) {
    const unavailable = error.code === 'ENOENT' || error.code === 'ENOENT';
    if (unavailable) return { status: 'unavailable', provider: 'local_tesseract', reason: 'OCR engine is not installed on this server.' };
    console.error('Local identity OCR failed:', error.message);
    return { status: 'failed', provider: 'local_tesseract', reason: 'The document could not be processed.' };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}
