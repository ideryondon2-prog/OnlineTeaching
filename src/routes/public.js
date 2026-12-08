const express = require('express');
const db = require('../db');

const router = express.Router();

const COURSE_CARD = `
  SELECT c.id, c.slug, c.title, c.summary, c.description, c.category, c.level, c.hours, c.price, c.cover,
         u.id AS teacher_id, u.name AS teacher_name, u.avatar_color AS teacher_color,
         (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
         (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS student_count
  FROM courses c
  JOIN users u ON u.id = c.teacher_id
`;

const LEVELS = ['Эхлэл', 'Дунд', 'Дэвшилтэт'];

function notFound(res, message = 'Сургалт олдсонгүй.') {
  return res.status(404).render('error', {
    title: 'Олдсонгүй',
    status: 404,
    message
  });
}

function likeTerm(value) {
  return `%${String(value).replace(/[%_]/g, (ch) => `\\${ch}`)}%`;
}

router.get('/', (req, res) => {
  const stats = {
    courses: db.prepare('SELECT COUNT(*) AS n FROM courses WHERE published = 1').get().n,
    lessons: db.prepare('SELECT COUNT(*) AS n FROM lessons').get().n,
    students: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'student'").get().n,
    teachers: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'teacher'").get().n
  };

  const courses = db.prepare(`
    ${COURSE_CARD}
    WHERE c.published = 1
    ORDER BY c.created_at DESC
    LIMIT 6
  `).all();

  const teachers = db.prepare(`
    SELECT u.id, u.name, u.title, u.bio, u.avatar_color,
           (SELECT COUNT(*) FROM courses c WHERE c.teacher_id = u.id AND c.published = 1) AS course_count,
           (SELECT COUNT(*) FROM enrollments e JOIN courses c ON c.id = e.course_id
             WHERE c.teacher_id = u.id) AS student_count
    FROM users u
    WHERE u.role = 'teacher'
    ORDER BY course_count DESC, u.name
    LIMIT 3
  `).all();

  res.render('index', {
    title: 'Онлайн сургалтын платформ',
    stats,
    courses,
    teachers
  });
});

router.get('/courses', (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 80);
  const level = LEVELS.includes(req.query.level) ? req.query.level : '';
  const category = String(req.query.category || '').trim().slice(0, 40);

  const where = ['c.published = 1'];
  const params = [];

  if (q) {
    where.push('(c.title LIKE ? ESCAPE \'\\\' OR c.summary LIKE ? ESCAPE \'\\\' OR u.name LIKE ? ESCAPE \'\\\')');
    params.push(likeTerm(q), likeTerm(q), likeTerm(q));
  }
  if (level) {
    where.push('c.level = ?');
    params.push(level);
  }
  if (category) {
    where.push('c.category = ?');
    params.push(category);
  }

  const courses = db.prepare(`
    ${COURSE_CARD}
    WHERE ${where.join(' AND ')}
    ORDER BY c.created_at DESC
  `).all(...params);

  const categories = db.prepare(
    'SELECT DISTINCT category FROM courses WHERE published = 1 ORDER BY category'
  ).all().map((row) => row.category);

  res.render('courses', {
    title: 'Сургалтууд',
    courses,
    categories,
    levels: LEVELS,
    filters: { q, level, category }
  });
});

router.get('/courses/:slug', (req, res) => {
  const course = db.prepare(`
    ${COURSE_CARD}
    WHERE c.slug = ? AND c.published = 1
  `).get(req.params.slug);

  if (!course) return notFound(res);

  const lessons = db.prepare(`
    SELECT id, position, title, summary, duration_min
    FROM lessons WHERE course_id = ? ORDER BY position
  `).all(course.id);

  const teacher = db.prepare(`
    SELECT u.id, u.name, u.title, u.bio, u.avatar_color,
           (SELECT COUNT(*) FROM courses c WHERE c.teacher_id = u.id AND c.published = 1) AS course_count,
           (SELECT COUNT(*) FROM enrollments e JOIN courses c ON c.id = e.course_id
             WHERE c.teacher_id = u.id) AS student_count
    FROM users u WHERE u.id = ?
  `).get(course.teacher_id);

  const otherCourses = db.prepare(`
    ${COURSE_CARD}
    WHERE c.teacher_id = ? AND c.id != ? AND c.published = 1
    ORDER BY c.created_at DESC LIMIT 2
  `).all(course.teacher_id, course.id);

  let enrollment = null;
  let completedIds = new Set();
  let grade = null;

  if (req.user && req.user.role === 'student') {
    enrollment = db.prepare(
      'SELECT id FROM enrollments WHERE course_id = ? AND student_id = ?'
    ).get(course.id, req.user.id);

    if (enrollment) {
      completedIds = new Set(
        db.prepare('SELECT lesson_id FROM lesson_completions WHERE enrollment_id = ?')
          .all(enrollment.id)
          .map((row) => row.lesson_id)
      );
      grade = db.prepare(
        'SELECT score, feedback, graded_at FROM grades WHERE course_id = ? AND student_id = ?'
      ).get(course.id, req.user.id);
    }
  }

  const totalMinutes = lessons.reduce((sum, lesson) => sum + lesson.duration_min, 0);

  res.render('course', {
    title: course.title,
    course,
    lessons,
    teacher,
    otherCourses,
    enrollment,
    completedIds,
    grade,
    totalMinutes
  });
});

router.get('/teachers', (req, res) => {
  const teachers = db.prepare(`
    SELECT u.id, u.name, u.title, u.bio, u.avatar_color,
           (SELECT COUNT(*) FROM courses c WHERE c.teacher_id = u.id AND c.published = 1) AS course_count,
           (SELECT COUNT(*) FROM enrollments e JOIN courses c ON c.id = e.course_id
             WHERE c.teacher_id = u.id) AS student_count,
           (SELECT COUNT(*) FROM lessons l JOIN courses c ON c.id = l.course_id
             WHERE c.teacher_id = u.id) AS lesson_count
    FROM users u
    WHERE u.role = 'teacher'
    ORDER BY course_count DESC, u.name
  `).all();

  res.render('teachers', { title: 'Багш нар', teachers });
});

router.get('/teachers/:id', (req, res) => {
  const teacherId = Number(req.params.id);
  if (!Number.isInteger(teacherId)) return notFound(res, 'Багш олдсонгүй.');

  const teacher = db.prepare(`
    SELECT u.id, u.name, u.title, u.bio, u.avatar_color, u.created_at,
           (SELECT COUNT(*) FROM enrollments e JOIN courses c ON c.id = e.course_id
             WHERE c.teacher_id = u.id) AS student_count,
           (SELECT COUNT(*) FROM lessons l JOIN courses c ON c.id = l.course_id
             WHERE c.teacher_id = u.id) AS lesson_count
    FROM users u
    WHERE u.id = ? AND u.role = 'teacher'
  `).get(teacherId);

  if (!teacher) return notFound(res, 'Багш олдсонгүй.');

  const courses = db.prepare(`
    ${COURSE_CARD}
    WHERE c.teacher_id = ? AND c.published = 1
    ORDER BY c.created_at DESC
  `).all(teacherId);

  res.render('teacher-profile', { title: teacher.name, teacher, courses });
});

router.get('/health', (req, res) => {
  res.json({ ok: true, app: 'bilig', time: new Date().toISOString() });
});

module.exports = router;
