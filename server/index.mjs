import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import pg from 'pg';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const PORT = Number(process.env.PORT) || 3000;
const DATABASE_URL = (process.env.DATABASE_URL || '').trim();
const APP_PIN = (process.env.APP_PIN || '').trim();
const AUTH_COOKIE = 'omsu_tracker_auth';

function createAuthToken(pin) {
  const secret = process.env.SESSION_SECRET || `omsu-pin-secret:${pin}`;
  return crypto.createHmac('sha256', secret).update('authorized').digest('hex');
}

function safeEqual(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

function createPool() {
  if (!DATABASE_URL) return null;
  const isLocal =
    DATABASE_URL.includes('localhost') ||
    DATABASE_URL.includes('127.0.0.1') ||
    DATABASE_URL.includes('sslmode=disable');

  return new Pool({
    connectionString: DATABASE_URL,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });
}

const pool = createPool();
let schemaReadyPromise = null;

async function ensureSchema() {
  if (!pool) return false;
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS tasks (
          id TEXT PRIMARY KEY,
          subject_id TEXT NOT NULL,
          title TEXT NOT NULL,
          type TEXT NOT NULL,
          status TEXT NOT NULL,
          deadline TEXT,
          note TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS app_settings (
          id TEXT PRIMARY KEY,
          subgroup TEXT NOT NULL DEFAULT 'all',
          hide_nir_blocks BOOLEAN NOT NULL DEFAULT FALSE,
          theme TEXT NOT NULL DEFAULT 'dark',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      return true;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

function mapTaskRow(row) {
  return {
    id: row.id,
    subjectId: row.subject_id,
    title: row.title,
    type: row.type,
    status: row.status,
    deadline: row.deadline || undefined,
    note: row.note || undefined,
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

function isAuthorized(req) {
  if (!APP_PIN) return true;
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[AUTH_COOKIE] || '';
  if (!token) return false;
  return safeEqual(token, createAuthToken(APP_PIN));
}

function requireAuth(req, res, next) {
  if (isAuthorized(req)) return next();
  res.status(401).json({ error: 'Требуется PIN-код доступа' });
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Health check for Render
app.get('/api/health', async (_req, res) => {
  if (!pool) {
    return res.json({ ok: true, dbConfigured: false, dbConnected: false });
  }
  try {
    await ensureSchema();
    await pool.query('SELECT 1');
    return res.json({ ok: true, dbConfigured: true, dbConnected: true });
  } catch (err) {
    return res.status(503).json({
      ok: false,
      dbConfigured: true,
      dbConnected: false,
      error: err instanceof Error ? err.message : 'Database connection error',
    });
  }
});

// Auth endpoints
app.get('/api/auth/status', (req, res) => {
  res.json({
    pinRequired: Boolean(APP_PIN),
    authorized: isAuthorized(req),
  });
});

app.post('/api/auth/verify', (req, res) => {
  if (!APP_PIN) {
    return res.json({ ok: true, authorized: true });
  }
  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (!safeEqual(pin, APP_PIN)) {
    return res.status(401).json({ ok: false, error: 'Неверный PIN-код' });
  }

  const isProd = process.env.NODE_ENV === 'production' || req.secure;
  res.cookie(AUTH_COOKIE, createAuthToken(APP_PIN), {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 24 * 90, // 90 days
    path: '/',
  });
  return res.json({ ok: true, authorized: true });
});

// Bootstrap tasks + settings from PostgreSQL
app.get('/api/bootstrap', requireAuth, async (_req, res) => {
  if (!pool) {
    return res.json({ dbConnected: false, tasks: [], settings: null });
  }
  try {
    await ensureSchema();
    const [tasksResult, settingsResult] = await Promise.all([
      pool.query('SELECT * FROM tasks ORDER BY created_at DESC'),
      pool.query('SELECT * FROM app_settings WHERE id = $1', ['default']),
    ]);

    const settingsRow = settingsResult.rows[0];
    const settings = settingsRow
      ? {
          subgroup: settingsRow.subgroup,
          hideNirBlocks: Boolean(settingsRow.hide_nir_blocks),
          theme: settingsRow.theme,
        }
      : null;

    return res.json({
      dbConnected: true,
      tasks: tasksResult.rows.map(mapTaskRow),
      settings,
    });
  } catch (err) {
    console.error('GET /api/bootstrap failed:', err);
    return res.status(500).json({ error: 'Ошибка чтения базы данных' });
  }
});

// Create single or batch tasks
app.post('/api/tasks', requireAuth, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'База данных не настроена' });

  const incoming = Array.isArray(req.body?.tasks) ? req.body.tasks : [req.body];
  if (incoming.length === 0) {
    return res.status(400).json({ error: 'Список задач пуст' });
  }

  try {
    await ensureSchema();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const inserted = [];
      for (const item of incoming) {
        if (!item?.id || !item?.subjectId || !item?.title) continue;
        const result = await client.query(
          `INSERT INTO tasks (id, subject_id, title, type, status, deadline, note, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             type = EXCLUDED.type,
             status = EXCLUDED.status,
             deadline = EXCLUDED.deadline,
             note = EXCLUDED.note,
             updated_at = EXCLUDED.updated_at
           RETURNING *`,
          [
            String(item.id),
            String(item.subjectId),
            String(item.title),
            String(item.type || 'Лаб'),
            String(item.status || 'todo'),
            item.deadline ? String(item.deadline) : null,
            item.note ? String(item.note) : null,
            item.createdAt || new Date().toISOString(),
            item.updatedAt || new Date().toISOString(),
          ]
        );
        inserted.push(mapTaskRow(result.rows[0]));
      }
      await client.query('COMMIT');
      return res.status(201).json({ tasks: inserted });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('POST /api/tasks failed:', err);
    return res.status(500).json({ error: 'Не удалось сохранить задачу в БД' });
  }
});

// Update task status or fields
app.patch('/api/tasks/:id', requireAuth, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'База данных не настроена' });

  const taskId = req.params.id;
  const { status, title, deadline, note } = req.body || {};

  try {
    await ensureSchema();
    const result = await pool.query(
      `UPDATE tasks
       SET
         status = COALESCE($2, status),
         title = COALESCE($3, title),
         deadline = COALESCE($4, deadline),
         note = COALESCE($5, note),
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        taskId,
        status !== undefined ? String(status) : null,
        title !== undefined ? String(title) : null,
        deadline !== undefined ? (deadline ? String(deadline) : null) : null,
        note !== undefined ? (note ? String(note) : null) : null,
      ]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Задача не найдена' });
    }
    return res.json({ task: mapTaskRow(result.rows[0]) });
  } catch (err) {
    console.error('PATCH /api/tasks/:id failed:', err);
    return res.status(500).json({ error: 'Не удалось обновить задачу' });
  }
});

// Delete task
app.delete('/api/tasks/:id', requireAuth, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'База данных не настроена' });
  try {
    await ensureSchema();
    await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
    return res.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/tasks/:id failed:', err);
    return res.status(500).json({ error: 'Не удалось удалить задачу' });
  }
});

// Save settings
app.put('/api/settings', requireAuth, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'База данных не настроена' });
  const { subgroup = 'all', hideNirBlocks = false, theme = 'dark' } = req.body || {};
  try {
    await ensureSchema();
    await pool.query(
      `INSERT INTO app_settings (id, subgroup, hide_nir_blocks, theme, updated_at)
       VALUES ('default', $1, $2, $3, NOW())
       ON CONFLICT (id) DO UPDATE SET
         subgroup = EXCLUDED.subgroup,
         hide_nir_blocks = EXCLUDED.hide_nir_blocks,
         theme = EXCLUDED.theme,
         updated_at = NOW()`,
      [String(subgroup), Boolean(hideNirBlocks), String(theme)]
    );
    return res.json({ ok: true });
  } catch (err) {
    console.error('PUT /api/settings failed:', err);
    return res.status(500).json({ error: 'Не удалось сохранить настройки' });
  }
});

// Import backup JSON into PostgreSQL
app.post('/api/import', requireAuth, async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'База данных не настроена' });
  const tasks = Array.isArray(req.body?.tasks) ? req.body.tasks : [];
  const settings = req.body?.settings;

  try {
    await ensureSchema();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM tasks');
      for (const item of tasks) {
        if (!item?.id || !item?.subjectId || !item?.title) continue;
        await client.query(
          `INSERT INTO tasks (id, subject_id, title, type, status, deadline, note, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [
            String(item.id),
            String(item.subjectId),
            String(item.title),
            String(item.type || 'Лаб'),
            String(item.status || 'todo'),
            item.deadline ? String(item.deadline) : null,
            item.note ? String(item.note) : null,
            item.createdAt || new Date().toISOString(),
            item.updatedAt || new Date().toISOString(),
          ]
        );
      }
      if (settings) {
        await client.query(
          `INSERT INTO app_settings (id, subgroup, hide_nir_blocks, theme, updated_at)
           VALUES ('default', $1, $2, $3, NOW())
           ON CONFLICT (id) DO UPDATE SET
             subgroup = EXCLUDED.subgroup,
             hide_nir_blocks = EXCLUDED.hide_nir_blocks,
             theme = EXCLUDED.theme,
             updated_at = NOW()`,
          [
            String(settings.subgroup || 'all'),
            Boolean(settings.hideNirBlocks),
            String(settings.theme || 'dark'),
          ]
        );
      }
      await client.query('COMMIT');
      return res.json({ ok: true, count: tasks.length });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('POST /api/import failed:', err);
    return res.status(500).json({ error: 'Не удалось импортировать данные в БД' });
  }
});

// Live OMSU schedule proxy (avoids CORS in production browser & iPhone PWA)
app.get('/omsu-schedule-api/schedule/group/:groupId', async (req, res) => {
  const groupId = String(req.params.groupId || '').replace(/[^0-9]/g, '');
  if (!groupId) {
    return res.status(400).json({ success: false, error: 'Некорректный ID группы' });
  }
  try {
    const upstream = await fetch(
      `https://eservice.omsu.ru/schedule/backend/schedule/group/${groupId}`,
      {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!upstream.ok) {
      return res.status(upstream.status).json({ success: false });
    }
    const data = await upstream.json();
    return res.json(data);
  } catch {
    return res.status(502).json({ success: false, error: 'Сервер ОмГУ временно недоступен' });
  }
});

// Serve built frontend in production
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/omsu-schedule-api/')) {
      return next();
    }
    return res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`OMSU Tracker server running on http://0.0.0.0:${PORT}`);
});
