const express = require('express');
const db = require('../db');
const { hashPassword, verifyPassword, createSession, destroySession } = require('../auth');
const { normalizeEmail, isValidEmail } = require('../util');

const router = express.Router();

function safeNext(value) {
  if (typeof value !== 'string') return null;
  if (!value.startsWith('/') || value.startsWith('//')) return null;
  return value;
}

function homeFor(user) {
  return user.role === 'teacher' ? '/teacher' : '/dashboard';
}

router.get('/register', (req, res) => {
  if (req.user) return res.redirect(homeFor(req.user));
  res.render('register', {
    title: 'Бүртгүүлэх',
    error: null,
    values: { name: '', email: '', role: 'student' }
  });
});

router.post('/register', (req, res) => {
  if (req.user) return res.redirect(homeFor(req.user));

  const name = String(req.body.name || '').trim().slice(0, 80);
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  const role = req.body.role === 'teacher' ? 'teacher' : 'student';
  const values = { name, email, role };

  const fail = (status, error) => res.status(status).render('register', {
    title: 'Бүртгүүлэх',
    error,
    values
  });

  if (name.length < 2) return fail(422, 'Нэрээ бүтэн бичнэ үү (хамгийн багадаа 2 тэмдэгт).');
  if (!isValidEmail(email)) return fail(422, 'Зөв и-мэйл хаяг оруулна уу.');
  if (password.length < 6) return fail(422, 'Нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой.');

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return fail(409, 'Энэ и-мэйл хаягаар бүртгүүлсэн хэрэглэгч байна. Нэвтэрч ороорой.');

  const avatarColors = ['#4f46e5', '#0d9488', '#db2777', '#ea580c', '#7c3aed', '#059669'];
  const avatarColor = avatarColors[Math.floor(Math.random() * avatarColors.length)];

  const info = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, avatar_color)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, email, hashPassword(password), role, avatarColor);

  const user = db.prepare('SELECT id, role FROM users WHERE id = ?').get(info.lastInsertRowid);
  createSession(res, req, user.id);
  res.redirect(safeNext(req.body.next) || homeFor(user));
});

router.get('/login', (req, res) => {
  if (req.user) return res.redirect(homeFor(req.user));
  res.render('login', {
    title: 'Нэвтрэх',
    error: null,
    values: { email: '' },
    next: safeNext(req.query.next) || ''
  });
});

router.post('/login', (req, res) => {
  if (req.user) return res.redirect(homeFor(req.user));

  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  const next = safeNext(req.body.next) || '';

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).render('login', {
      title: 'Нэвтрэх',
      error: 'И-мэйл эсвэл нууц үг буруу байна.',
      values: { email },
      next
    });
  }

  createSession(res, req, user.id);
  res.redirect(next || homeFor(user));
});

router.post('/logout', (req, res) => {
  destroySession(req, res);
  res.redirect('/?msg=logged-out');
});

module.exports = router;
