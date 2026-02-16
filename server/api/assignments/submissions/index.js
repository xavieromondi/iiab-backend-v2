import {readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync} from 'fs';
import {join} from 'path';

const baseDir = './server/api/assignments';
const dataDir = join(baseDir, 'submissions-data');
const filesDir = join(baseDir, 'submissions-files');
const configPath = join(baseDir, 'assignments-config.json');

const ensureDirs = () => {
  if (!existsSync(baseDir)) mkdirSync(baseDir, {recursive: true});
  if (!existsSync(dataDir)) mkdirSync(dataDir, {recursive: true});
  if (!existsSync(filesDir)) mkdirSync(filesDir, {recursive: true});
};

const loadConfig = () => {
  try {
    if (existsSync(configPath)) return JSON.parse(readFileSync(configPath, 'utf8'));
  } catch (e) {
    //ignore
  }
  return {teacher_code: 'teacher123'};
};

const getTeacherCode = () => process.env.ASSIGNMENT_TEACHER_CODE || loadConfig().teacher_code || 'teacher123';

export default defineEventHandler(async (event) => {
  ensureDirs();
  const query = getQuery(event);
  const teacherCode = getTeacherCode();

  if (event.method === 'GET') {
    if (!query.assignment_id) return {error: 'Missing assignment_id'};
    if (!query.teacher_code || String(query.teacher_code) !== String(teacherCode)) return {error: 'Unauthorized'};

    const files = readdirSync(dataDir).filter(f => f.endsWith('.json'));
    const submissions = files.map(f => JSON.parse(readFileSync(join(dataDir, f), 'utf8')))
      .filter(s => String(s.assignment_id) === String(query.assignment_id))
      .sort((a, b) => (b.submitted_at || 0) - (a.submitted_at || 0));

    return submissions;
  }

  if (event.method === 'POST') {
    const formData = await readMultipartFormData(event);
    if (!formData || !formData.length) return {error: 'No data'};

    let meta = null;
    const files = [];
    for (const part of formData) {
      if (part.name === 'meta') {
        try {
          meta = JSON.parse(part.data.toString());
        } catch (e) {
          return {error: 'Invalid meta'};
        }
      }
      if (part.filename) files.push(part);
    }

    if (!meta || !meta.assignment_id) return {error: 'Missing assignment_id'};

    const submissionId = `${meta.assignment_id}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const uploaded = [];

    for (const filePart of files) {
      let filename = filePart.filename.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const stored = `${submissionId}_${filename}`;
      const filePath = join(filesDir, stored);
      writeFileSync(filePath, filePart.data);
      uploaded.push({
        name: filename,
        url: `/api/assignments/submission-files?file=${encodeURIComponent(stored)}`
      });
    }

    const submission = {
      id: submissionId,
      assignment_id: meta.assignment_id,
      school: meta.school || '',
      class_: meta.class_ || '',
      group: meta.group || '',
      answers: meta.answers || [],
      score: meta.score || 0,
      total: meta.total || 0,
      manual: {
        score: 0,
        total: 0,
        feedback: '',
        scores: {}
      },
      text: meta.text || '',
      files: uploaded,
      submitted_at: Date.now()
    };

    writeFileSync(join(dataDir, `${submissionId}.json`), JSON.stringify(submission, null, 2));
    return {success: 'Submission saved', data: submission};
  }

  if (event.method === 'PUT') {
    const body = await readBody(event);
    if (!body || String(body.teacher_code || '') !== String(teacherCode)) {
      return {error: 'Unauthorized'};
    }
    if (!body.id) return {error: 'Missing submission id'};

    const filePath = join(dataDir, `${body.id}.json`);
    if (!existsSync(filePath)) return {error: 'Submission not found'};

    const existing = JSON.parse(readFileSync(filePath, 'utf8'));
    const manual = {
      score: Number(body.manual?.score || 0),
      total: Number(body.manual?.total || 0),
      feedback: body.manual?.feedback || '',
      scores: body.manual?.scores || {}
    };
    const updated = {
      ...existing,
      manual,
      graded_at: Date.now()
    };

    writeFileSync(filePath, JSON.stringify(updated, null, 2));
    return {success: 'Submission graded', data: updated};
  }

  return {error: 'Unsupported method'};
});
