import {readFileSync, existsSync} from 'fs';
import {join, extname} from 'path';

const filesDir = './server/api/assignments/submissions-files';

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

export default defineEventHandler(async (event) => {
  if (event.method !== 'GET') return {error: 'Unsupported method'};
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
});
