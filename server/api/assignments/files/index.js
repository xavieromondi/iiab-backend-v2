import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'fs';
import {join, extname} from 'path';

const baseDir = './server/api/assignments';
const filesDir = join(baseDir, 'files-data');
const dataDir = join(baseDir, 'assignments-data');

const ensureDirs = () => {
  if (!existsSync(baseDir)) mkdirSync(baseDir, {recursive: true});
  if (!existsSync(filesDir)) mkdirSync(filesDir, {recursive: true});
};

const mimeFor = (filename) => {
  const ext = extname(filename).toLowerCase();
  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.txt') return 'text/plain';
  if (ext === '.doc' || ext === '.docx') return 'application/msword';
  if (ext === '.ppt' || ext === '.pptx') return 'application/vnd.ms-powerpoint';
  if (ext === '.xls' || ext === '.xlsx') return 'application/vnd.ms-excel';
  return 'application/octet-stream';
};

const loadAssignment = (id) => {
  const filePath = join(dataDir, `${id}.json`);
  if (!existsSync(filePath)) return null;
  return JSON.parse(readFileSync(filePath, 'utf8'));
};

const saveAssignment = (assignment) => {
  const filePath = join(dataDir, `${assignment.id}.json`);
  writeFileSync(filePath, JSON.stringify(assignment, null, 2));
};

export default defineEventHandler(async (event) => {
  ensureDirs();

  if (event.method === 'GET') {
    const filename = getQuery(event).file;
    if (!filename) return {error: 'Missing file'};
    const filePath = join(filesDir, filename);
    if (!existsSync(filePath)) {
      throw createError({statusCode: 404, statusMessage: 'File not found'});
    }
    const file = readFileSync(filePath);
    setResponseHeaders(event, {
      'Content-Type': mimeFor(filename),
      'Content-Length': file.length,
      'Cache-Control': 'public, max-age=31536000'
    });
    return file;
  }

  if (event.method === 'POST') {
    const formData = await readMultipartFormData(event);
    if (!formData || !formData.length) return {error: 'No file selected'};

    let assignmentId = '';
    const files = [];
    for (const part of formData) {
      if (part.name === 'assignment_id') {
        assignmentId = part.data.toString();
      }
      if (part.filename) files.push(part);
    }

    if (!assignmentId) return {error: 'Missing assignment_id'};
    const assignment = loadAssignment(assignmentId);
    if (!assignment) return {error: 'Assignment not found'};

    const attachments = assignment.attachments || [];

    for (const filePart of files) {
      let filename = filePart.filename.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const stored = `${assignmentId}_${Date.now()}_${filename}`;
      const filePath = join(filesDir, stored);
      writeFileSync(filePath, filePart.data);
      attachments.push({
        name: filename,
        url: `/api/assignments/files?file=${encodeURIComponent(stored)}`
      });
    }

    assignment.attachments = attachments;
    saveAssignment(assignment);

    return {success: 'Files uploaded', attachments};
  }

  return {error: 'Unsupported method'};
});
