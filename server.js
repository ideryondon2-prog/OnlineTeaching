const path = require('path');
const express = require('express');
const { attachUser } = require('./src/auth');
const { seed } = require('./src/seed');
const { getDemoPassword } = require('./src/demo-password');
const util = require('./src/util');

const app = express();

// Жишээ өгөгдөл зөвхөн хоосон сан дээр автоматаар орно.
seed();

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const FLASH = {
  enrolled: 'Та сургалтад амжилттай бүртгүүллээ. Хичээлээ эхлээрэй!',
  'lesson-added': 'Шинэ хичээл нэмэгдлээ.',
  'lesson-deleted': 'Хичээл устгагдлаа.',
  'grade-saved': 'Дүн амжилттай хадгалагдлаа.',
  'course-created': 'Сургалт үүслээ. Одоо хичээлүүдээ нэмээрэй.',
  'course-updated': 'Сургалтын мэдээлэл шинэчлэгдлээ.',
  'course-deleted': 'Сургалт устгагдлаа.',
  'course-published': 'Сургалт нийтлэгдлээ.',
  'course-unpublished': 'Сургалт ноорог төлөвт шилжлээ.',
  'logged-out': 'Та амжилттай гарлаа.'
};

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '7d' : 0
}));

app.use(attachUser);

app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  res.locals.query = req.query;
  res.locals.flash = typeof req.query.msg === 'string' ? FLASH[req.query.msg] || null : null;
  res.locals.h = util;
  res.locals.demoLoginEnabled = process.env.NODE_ENV !== 'production';
  res.locals.demoPassword = res.locals.demoLoginEnabled ? getDemoPassword() : null;
  next();
});

app.use((req, res, next) => {
  if (req.method !== 'POST') return next();
  const origin = req.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== req.get('host')) {
        return res.status(403).render('error', {
          title: 'Хүсэлт хориглогдлоо',
          status: 403,
          message: 'Хүсэлтийн эх сурвалж зөвшөөрөгдөөгүй байна.'
        });
      }
    } catch {
      return res.status(400).render('error', {
        title: 'Буруу хүсэлт',
        status: 400,
        message: 'Хүсэлтийн эх сурвалжийг таньж чадсангүй.'
      });
    }
  }
  return next();
});

app.use('/', require('./src/routes/public'));
app.use('/', require('./src/routes/auth'));
app.use('/', require('./src/routes/student'));
app.use('/', require('./src/routes/teacher'));

app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Хуудас олдсонгүй',
    status: 404,
    message: 'Уучлаарай, таны хайсан хуудас олдсонгүй эсвэл шилжүүлэгдсэн байна.'
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.locals.currentPath = res.locals.currentPath || req.path || '/';
  res.locals.user = res.locals.user || null;
  res.locals.h = res.locals.h || util;
  res.locals.flash = res.locals.flash || null;
  res.locals.query = res.locals.query || {};
  res.status(500).render('error', {
    title: 'Серверийн алдаа',
    status: 500,
    message: 'Уучлаарай, ямар нэгэн алдаа гарлаа. Дахин оролдоно уу.'
  });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`Билиг сервер ажиллаж байна: http://localhost:${PORT}`);
});

module.exports = app;
