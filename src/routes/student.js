const express = require('express');
const db = require('../db');
const { requireStudent } = require('../auth');
const { progressPercent } = require('../util');

const router = express.Router();

function notFound(res, message = 'Хуудас олдсонгүй.') {
  return res.status(404).render('error', {
    title: 'Олдсонгүй',
    status: 404,
    message
  });
}

function getEnrollment(studentId, slug) {
  return db.prepare(`
    SELECT e.id AS enrollment_id, c.id AS course_id, c.*, u.name AS teacher_name, u.title AS teacher_title
    FROM enrollments e
    JOIN courses c ON c.id = e.course_id
    JOIN users u ON u.id = c.teacher_id
    WHERE e.student_id = ? AND c.slug = ?
  `).get(studentId, slug);
}

function getCourseLessons(courseId, enrollmentId) {
  const lessons = db.prepare(`
    SELECT l.id, l.position, l.title, l.summary, l.content, l.duration_min,
           lc.completed_at
    FROM lessons l
    LEFT JOIN lesson_completions lc
      ON lc.lesson_id = l.id AND lc.enrollment_id = ?
    WHERE l.course_id = ?
    ORDER BY l.position
  `).all(enrollmentId, courseId);

  return lessons.map((lesson) => ({ ...lesson, completed: Boolean(lesson.completed_at) }));
}

router.get('/dashboard', requireStudent, (req, res) => {
  const enrollments = db.prepare(`
    SELECT c.id AS course_id, c.slug, c.title, c.summary, c.level, c.cover, c.hours,
           u.name AS teacher_name, u.avatar_color AS teacher_color,
           e.created_at AS enrolled_at,
           (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS total_lessons,
           (SELECT COUNT(*) FROM lesson_completions lc WHERE lc.enrollment_id = e.id) AS completed_lessons,
           g.score, g.graded_at
    FROM enrollments e
    JOIN courses c ON c.id = e.course_id
    JOIN users u ON u.id = c.teacher_id
    LEFT JOIN grades g ON g.course_id = c.id AND g.student_id = e.student_id
    WHERE e.student_id = ?
    ORDER BY e.created_at DESC
  `).all(req.user.id);

  const enriched = enrollments.map((row) => ({
    ...row,
    percent: progressPercent(row.completed_lessons, row.total_lessons)
  }));

  const graded = enriched.filter((row) => row.score !== null && row.score !== undefined);
  const stats = {
    activeCourses: enriched.length,
    completedLessons: enriched.reduce((sum, row) => sum + row.completed_lessons, 0),
    averageProgress: enriched.length
      ? Math.round(enriched.reduce((sum, row) => sum + row.percent, 0) / enriched.length)
      : 0,
    averageGrade: graded.length
      ? Math.round(graded.reduce((sum, row) => sum + row.score, 0) / graded.length)
      : null
  };

  const recommended = db.prepare(`
    SELECT c.id, c.slug, c.title, c.summary, c.category, c.level, c.hours, c.price, c.cover,
           u.id AS teacher_id, u.name AS teacher_name, u.avatar_color AS teacher_color,
           (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
           (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS student_count
    FROM courses c
    JOIN users u ON u.id = c.teacher_id
    WHERE c.published = 1
      AND c.id NOT IN (SELECT course_id FROM enrollments WHERE student_id = ?)
    ORDER BY (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) DESC, c.created_at DESC
    LIMIT 3
  `).all(req.user.id);

  res.render('student/dashboard', {
    title: 'Миний самбар',
    enrollments: enriched,
    stats,
    recommended
  });
});

router.get('/grades', requireStudent, (req, res) => {
  const rows = db.prepare(`
    SELECT c.id AS course_id, c.slug, c.title, c.level, c.cover,
           u.name AS teacher_name, u.avatar_color AS teacher_color,
           (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS total_lessons,
           (SELECT COUNT(*) FROM lesson_completions lc WHERE lc.enrollment_id = e.id) AS completed_lessons,
           g.score, g.feedback, g.graded_at
    FROM enrollments e
    JOIN courses c ON c.id = e.course_id
    JOIN users u ON u.id = c.teacher_id
    LEFT JOIN grades g ON g.course_id = c.id AND g.student_id = e.student_id
    WHERE e.student_id = ?
    ORDER BY g.graded_at DESC, c.title
  `).all(req.user.id);

  const grades = rows.map((row) => ({
    ...row,
    percent: progressPercent(row.completed_lessons, row.total_lessons)
  }));
  const graded = grades.filter((row) => row.score !== null);
  const average = graded.length
    ? Math.round(graded.reduce((sum, row) => sum + row.score, 0) / graded.length)
    : null;

  res.render('student/grades', {
    title: 'Миний дүн',
    grades,
    average,
    gradedCount: graded.length
  });
});

router.post('/courses/:slug/enroll', requireStudent, (req, res) => {
  const course = db.prepare('SELECT id, slug FROM courses WHERE slug = ? AND published = 1')
    .get(req.params.slug);
  if (!course) return notFound(res, 'Сургалт олдсонгүй.');

  const already = db.prepare(
    'SELECT id FROM enrollments WHERE course_id = ? AND student_id = ?'
  ).get(course.id, req.user.id);

  if (!already) {
    db.prepare('INSERT INTO enrollments (course_id, student_id) VALUES (?, ?)')
      .run(course.id, req.user.id);
  }

  res.redirect(`/learn/${course.slug}?msg=enrolled`);
});

router.get('/learn/:slug', requireStudent, (req, res) => {
  const enrollment = getEnrollment(req.user.id, req.params.slug);
  if (!enrollment) return res.redirect(`/courses/${req.params.slug}`);

  const lessons = getCourseLessons(enrollment.course_id, enrollment.enrollment_id);
  const next = lessons.find((lesson) => !lesson.completed) || lessons[0];

  if (!next) return res.redirect(`/courses/${enrollment.slug}`);
  res.redirect(`/learn/${enrollment.slug}/lessons/${next.id}`);
});

router.get('/learn/:slug/lessons/:lessonId', requireStudent, (req, res) => {
  const enrollment = getEnrollment(req.user.id, req.params.slug);
  if (!enrollment) return res.redirect(`/courses/${req.params.slug}`);

  const lessons = getCourseLessons(enrollment.course_id, enrollment.enrollment_id);
  const lessonId = Number(req.params.lessonId);
  const index = lessons.findIndex((lesson) => lesson.id === lessonId);
  if (index === -1) return notFound(res, 'Хичээл олдсонгүй.');

  const lesson = lessons[index];
  const completedCount = lessons.filter((item) => item.completed).length;

  const grade = db.prepare(
    'SELECT score, feedback, graded_at FROM grades WHERE course_id = ? AND student_id = ?'
  ).get(enrollment.course_id, req.user.id);

  res.render('learn', {
    title: `${lesson.title} · ${enrollment.title}`,
    course: enrollment,
    lessons,
    lesson,
    index,
    prev: lessons[index - 1] || null,
    next: lessons[index + 1] || null,
    completedCount,
    percent: progressPercent(completedCount, lessons.length),
    total: lessons.length,
    grade
  });
});

router.post('/learn/:slug/lessons/:lessonId/complete', requireStudent, (req, res) => {
  const enrollment = getEnrollment(req.user.id, req.params.slug);
  if (!enrollment) return notFound(res, 'Сургалтад бүртгэлгүй байна.');

  const lesson = db.prepare(
    'SELECT id FROM lessons WHERE id = ? AND course_id = ?'
  ).get(Number(req.params.lessonId), enrollment.course_id);
  if (!lesson) return notFound(res, 'Хичээл олдсонгүй.');

  const existing = db.prepare(
    'SELECT 1 FROM lesson_completions WHERE enrollment_id = ? AND lesson_id = ?'
  ).get(enrollment.enrollment_id, lesson.id);

  let completed;
  if (existing) {
    db.prepare('DELETE FROM lesson_completions WHERE enrollment_id = ? AND lesson_id = ?')
      .run(enrollment.enrollment_id, lesson.id);
    completed = false;
  } else {
    db.prepare('INSERT INTO lesson_completions (enrollment_id, lesson_id) VALUES (?, ?)')
      .run(enrollment.enrollment_id, lesson.id);
    completed = true;
  }

  const total = db.prepare('SELECT COUNT(*) AS n FROM lessons WHERE course_id = ?')
    .get(enrollment.course_id).n;
  const completedCount = db.prepare(
    'SELECT COUNT(*) AS n FROM lesson_completions WHERE enrollment_id = ?'
  ).get(enrollment.enrollment_id).n;

  if (req.is('application/json') || req.get('accept')?.includes('application/json')) {
    return res.json({
      completed,
      completedCount,
      total,
      percent: progressPercent(completedCount, total)
    });
  }

  return res.redirect(`/learn/${enrollment.slug}/lessons/${lesson.id}`);
});

module.exports = router;
