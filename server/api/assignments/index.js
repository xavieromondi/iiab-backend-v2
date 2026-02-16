import {readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync} from 'fs';
import {join} from 'path';

const baseDir = './server/api/assignments';
const dataDir = join(baseDir, 'assignments-data');
const configPath = join(baseDir, 'assignments-config.json');

const ensureDirs = () => {
  if (!existsSync(baseDir)) mkdirSync(baseDir, {recursive: true});
  if (!existsSync(dataDir)) mkdirSync(dataDir, {recursive: true});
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

const listAssignments = () => {
  ensureDirs();
  const files = readdirSync(dataDir).filter(f => f.endsWith('.json'));
  return files.map(f => {
    const filePath = join(dataDir, f);
    return JSON.parse(readFileSync(filePath, 'utf8'));
  });
};

const saveAssignment = (assignment) => {
  ensureDirs();
  const filePath = join(dataDir, `${assignment.id}.json`);
  writeFileSync(filePath, JSON.stringify(assignment, null, 2));
};

const loadAssignmentById = (id) => {
  ensureDirs();
  const filePath = join(dataDir, `${id}.json`);
  if (!existsSync(filePath)) return null;
  return JSON.parse(readFileSync(filePath, 'utf8'));
};

const generateCode = (existingCodes) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  } while (existingCodes.has(code));
  return code;
};

export default defineEventHandler(async (event) => {
  ensureDirs();
  const query = getQuery(event);
  const teacherCode = getTeacherCode();

  if (event.method === 'GET') {
    if (query.validate) {
      return {valid: String(query.code || '') === String(teacherCode)};
    }

    const assignments = listAssignments();

    if (query.code) {
      const match = assignments.find(a => String(a.code).toLowerCase() === String(query.code).toLowerCase());
      return match || {error: 'Assignment not found'};
    }

    if (query.id) {
      const match = assignments.find(a => String(a.id) === String(query.id));
      return match || {error: 'Assignment not found'};
    }

    if (query.teacher_code && String(query.teacher_code) === String(teacherCode)) {
      return assignments.sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
    }

    return {error: 'Unauthorized'};
  }

  if (event.method === 'POST') {
    const body = await readBody(event);
    if (!body || String(body.teacher_code || '') !== String(teacherCode)) {
      return {error: 'Unauthorized'};
    }

    if (!body.title) return {error: 'Missing title'};

    const existing = new Set(listAssignments().map(a => a.code));
    const assignment = {
      id: `${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      code: generateCode(existing),
      title: body.title,
      instructions: body.instructions || '',
      due_date: body.due_date || '',
      links: Array.isArray(body.links) ? body.links : (body.links || '').toString().split(/\n|,/).map(s => s.trim()).filter(Boolean),
      questions: Array.isArray(body.questions) ? body.questions : [],
      attachments: Array.isArray(body.attachments) ? body.attachments : [],
      created_at: Date.now()
    };

    saveAssignment(assignment);
    return {success: 'Assignment created', data: assignment};
  }

  if (event.method === 'PUT') {
    const body = await readBody(event);
    if (!body || String(body.teacher_code || '') !== String(teacherCode)) {
      return {error: 'Unauthorized'};
    }
    if (!body.id) return {error: 'Missing assignment id'};

    const existing = loadAssignmentById(body.id);
    if (!existing) return {error: 'Assignment not found'};

    const updated = {
      ...existing,
      title: body.title ?? existing.title,
      instructions: body.instructions ?? existing.instructions,
      due_date: body.due_date ?? existing.due_date,
      links: Array.isArray(body.links) ? body.links : (body.links || '').toString().split(/\n|,/).map(s => s.trim()).filter(Boolean),
      questions: Array.isArray(body.questions) ? body.questions : existing.questions,
      attachments: Array.isArray(body.attachments) ? body.attachments : existing.attachments,
      updated_at: Date.now()
    };

    saveAssignment(updated);
    return {success: 'Assignment updated', data: updated};
  }

  if (event.method === 'DELETE') {
    const body = await readBody(event);
    if (!body || String(body.teacher_code || '') !== String(teacherCode)) {
      return {error: 'Unauthorized'};
    }
    if (!body.id) return {error: 'Missing assignment id'};

    const filePath = join(dataDir, `${body.id}.json`);
    if (!existsSync(filePath)) return {error: 'Assignment not found'};
    try {
      unlinkSync(filePath);
      return {success: 'Assignment deleted'};
    }
    catch (e) {
      return {error: 'Unable to delete assignment'};
    }
  }

  return {error: 'Unsupported method'};
});
