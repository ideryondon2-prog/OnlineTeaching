const crypto = require('crypto');
const db = require('./db');

const COOKIE_NAME = 'bilig_sid';
const SESSION_MS = 1000 * 60 * 60 * 24 * 30;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const chunk of header.split(';')) {
    const index = chunk.indexOf('=');
    if (index === -1) continue;
    if (chunk.slice(0, index).trim() === name) {
      return decodeURIComponent(chunk.slice(index + 1).trim());
    }
  }
  return null;
}

function createSession(res, req, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_MS;
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
    .run(token, userId, expiresAt);
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    path: '/',
    maxAge: SESSION_MS
  });
  return token;
}

function destroySession(req, res) {
  if (req.sessionToken) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(req.sessionToken);
  }
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

function attachUser(req, res, next) {
  const token = readCookie(req, COOKIE_NAME);
  if (token) {
    const row = db.prepare(`
      SELECT u.id, u.name, u.email, u.role, u.title, u.bio, u.avatar_color, s.expires_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token = ?
    `).get(token);

    if (row && row.expires_at > Date.now()) {
      req.user = row;
      req.sessionToken = token;
    } else if (row) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    }
  }
  res.locals.user = req.user || null;
  next();
}

function requireAuth(req, res, next) {
  if (req.user) return next();
  const nextUrl = req.method === 'GET' ? req.originalUrl : '/dashboard';
  return res.redirect(`/login?next=${encodeURIComponent(nextUrl)}`);
}

function requireStudent(req, res, next) {
  if (!req.user) return requireAuth(req, res, next);
  if (req.user.role !== 'student') return res.status(403).render('error', {
    title: 'Хандах эрхгүй',
    status: 403,
    message: 'Энэ хуудсыг зөвхөн сурагч үзэх боломжтой.'
  });
  return next();
}

function requireTeacher(req, res, next) {
  if (!req.user) return requireAuth(req, res, next);
  if (req.user.role !== 'teacher') return res.status(403).render('error', {
    title: 'Хандах эрхгүй',
    status: 403,
    message: 'Энэ хуудсыг зөвхөн багш үзэх боломжтой.'
  });
  return next();
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSession,
  destroySession,
  attachUser,
  requireAuth,
  requireStudent,
  requireTeacher
};
