const express = require('express');
const db = require('../db');
const { requireTeacher } = require('../auth');
const { slugify, progressPercent } = require('../util');

const router = express.Router();

const LEVELS = ['Эхлэл', 'Дунд', 'Дэвшилтэт'];
const COVERS = ['indigo', 'emerald', 'amber', 'rose', 'sky', 'violet'];
const CATEGORIES = ['Хөгжүүлэлт', 'Өгөгдөл', 'Дизайн', 'Хөгжил', 'Бизнес'];

function notFound(res, message = 'Хуудас олдсонгүй.') {
  return res.status(404).render('error', {
    title: 'Олдсонгүй',
    status: 404,
    message
  });
}

function ownedCourse(teacherId, courseId) {
  return db.prepare('SELECT * FROM courses WHERE id = ? AND teacher_id = ?')
    .get(Number(courseId), teacherId);
}

function uniqueSlug(base) {
  let slug = slugify(base);
  let index = 2;
  while (db.prepare('SELECT 1 FROM courses WHERE slug = ?').get(slug)) {
    slug = `${slugify(base)}-${index}`;
    index += 1;
  }
  return slug;
}

function readCourseForm(body) {
  const values = {
    title: String(body.title || '').trim().slice(0, 100),
    summary: String(body.summary || '').trim().slice(0, 200),
    description: String(body.description || '').trim().slice(0, 4000),
    category: CATEGORIES.includes(body.category) ? body.category : CATEGORIES[0],
    level: LEVELS.includes(body.level) ? body.level : LEVELS[0],
    hours: Number(body.hours) || 0,
    price: Math.max(0, Math.round(Number(body.price) || 0)),
    cover: COVERS.includes(body.cover) ? body.cover : COVERS[0]
  };

  if (values.title.length < 3) {
    return { values, error: 'Сургалтын нэр хамгийн багадаа 3 тэмдэгт байх ёстой.' };
  }
  if (values.summary.length < 10) {
    return { values, error: 'Товч тайлбар хамгийн багадаа 10 тэмдэгт байх ёстой.' };
  }
  if (values.hours < 0 || values.hours > 500) {
    return { values, error: 'Хичээлийн цаг 0-500 хооронд байх ёстой.' };
  }
  if (values.price > 10000000) {
    return { values, error: 'Үнэ хэт өндөр байна.' };
  }
  return { values, error: null };
}

function studentsOf(teacherId, courseId) {
  const params = [teacherId];
  let filter = '';
  if (courseId) {
    filter = 'AND e.course_id = ?';
    params.push(courseId);
  }

  return db.prepare(`
    SELECT e.course_id, e.id AS enrollment_id, e.created_at AS enrolled_at,
           u.id AS student_id, u.name, u.email, u.avatar_color,
           c.title AS course_title, c.slug AS course_slug,
           (SELECT COUNT(*) FROM lesson_completions lc WHERE lc.enrollment_id = e.id) AS completed,
           (SELECT COUNT(*) FROM lessons l WHERE l.course_id = e.course_id) AS total,
           g.score, g.feedback, g.graded_at
    FROM enrollments e
    JOIN users u ON u.id = e.student_id
    JOIN courses c ON c.id = e.course_id
    LEFT JOIN grades g ON g.course_id = e.course_id AND g.student_id = e.student_id
    WHERE c.teacher_id = ? ${filter}
    ORDER BY e.created_at DESC
  `).all(...params).map((row) => ({
    ...row,
    percent: progressPercent(row.completed, row.total),
    pending: row.score === null || row.score === undefined
  }));
}

function summarize(students) {
  return {
    studentCount: students.length,
    averageProgress: students.length
      ? Math.round(students.reduce((sum, row) => sum + row.percent, 0) / students.length)
      : 0,
    pendingGrades: students.filter((row) => row.pending).length,
    gradedCount: students.filter((row) => !row.pending).length,
    averageGrade: students.some((row) => !row.pending)
      ? Math.round(
        students.filter((row) => !row.pending).reduce((sum, row) => sum + row.score, 0) /
        students.filter((row) => !row.pending).length
      )
      : null
  };
}

router.get('/teacher', requireTeacher, (req, res) => {
  const courses = db.prepare(`
    SELECT c.id, c.title, c.slug, c.summary, c.level, c.cover, c.price, c.published, c.created_at,
           (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count
    FROM courses c
    WHERE c.teacher_id = ?
    ORDER BY c.created_at DESC
  `).all(req.user.id);

  const students = studentsOf(req.user.id);
  const byCourse = new Map();
  for (const student of students) {
    if (!byCourse.has(student.course_id)) byCourse.set(student.course_id, []);
    byCourse.get(student.course_id).push(student);
  }

  const enrichedCourses = courses.map((course) => ({
    ...course,
    ...summarize(byCourse.get(course.id) || [])
  }));

  const stats = {
    courses: courses.length,
    published: courses.filter((course) => course.published).length,
    students: new Set(students.map((row) => row.student_id)).size,
    lessons: db.prepare(`
      SELECT COUNT(*) AS n FROM lessons l JOIN courses c ON c.id = l.course_id WHERE c.teacher_id = ?
    `).get(req.user.id).n,
    pendingGrades: students.filter((row) => row.pending).length,
    averageProgress: students.length
      ? Math.round(students.reduce((sum, row) => sum + row.percent, 0) / students.length)
      : 0
  };

  const recentStudents = students.slice(0, 5);

  res.render('teacher/dashboard', {
    title: 'Багшийн самбар',
    courses: enrichedCourses,
    stats,
    recentStudents
  });
});

router.get('/teacher/courses/new', requireTeacher, (req, res) => {
  res.render('teacher/course-form', {
    title: 'Шинэ сургалт',
    formAction: '/teacher/courses',
    submitLabel: 'Сургалт үүсгэх',
    cancelHref: '/teacher',
    values: {
      title: '', summary: '', description: '',
      category: CATEGORIES[0], level: LEVELS[0], hours: 10, price: 0, cover: COVERS[0]
    },
    categories: CATEGORIES,
    levels: LEVELS,
    covers: COVERS,
    error: null
  });
});

router.post('/teacher/courses', requireTeacher, (req, res) => {
  const { values, error } = readCourseForm(req.body);
  if (error) {
    return res.status(422).render('teacher/course-form', {
      title: 'Шинэ сургалт',
      formAction: '/teacher/courses',
      submitLabel: 'Сургалт үүсгэх',
      cancelHref: '/teacher',
      values,
      categories: CATEGORIES,
      levels: LEVELS,
      covers: COVERS,
      error
    });
  }

  const info = db.prepare(`
    INSERT INTO courses (teacher_id, title, slug, summary, description, category, level, hours, price, cover)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    req.user.id, values.title, uniqueSlug(values.title), values.summary, values.description,
    values.category, values.level, values.hours, values.price, values.cover
  );

  res.redirect(`/teacher/courses/${info.lastInsertRowid}?msg=course-created`);
});

router.get('/teacher/courses/:id', requireTeacher, (req, res) => {
  const course = ownedCourse(req.user.id, req.params.id);
  if (!course) return notFound(res, 'Сургалт олдсонгүй.');

  const lessons = db.prepare(
    'SELECT * FROM lessons WHERE course_id = ? ORDER BY position'
  ).all(course.id);

  const students = studentsOf(req.user.id, course.id);
  const stats = summarize(students);
  const gradeRows = students.filter((row) => !row.pending);
  const courseAverageGrade = stats.averageGrade;

  res.render('teacher/course', {
    title: course.title,
    course,
    lessons,
    students,
    stats,
    courseAverageGrade,
    gradedCount: gradeRows.length
  });
});

router.get('/teacher/courses/:id/edit', requireTeacher, (req, res) => {
  const course = ownedCourse(req.user.id, req.params.id);
  if (!course) return notFound(res, 'Сургалт олдсонгүй.');

  res.render('teacher/course-form', {
    title: 'Сургалт засах',
    formAction: `/teacher/courses/${course.id}/update`,
    submitLabel: 'Хадгалах',
    cancelHref: `/teacher/courses/${course.id}`,
    values: course,
    categories: CATEGORIES,
    levels: LEVELS,
    covers: COVERS,
    error: null
  });
});

router.post('/teacher/courses/:id/update', requireTeacher, (req, res) => {
  const course = ownedCourse(req.user.id, req.params.id);
  if (!course) return notFound(res, 'Сургалт олдсонгүй.');

  const { values, error } = readCourseForm(req.body);
  if (error) {
    return res.status(422).render('teacher/course-form', {
      title: 'Сургалт засах',
      formAction: `/teacher/courses/${course.id}/update`,
      submitLabel: 'Хадгалах',
      cancelHref: `/teacher/courses/${course.id}`,
      values,
      categories: CATEGORIES,
      levels: LEVELS,
      covers: COVERS,
      error
    });
  }

  db.prepare(`
    UPDATE courses
    SET title = ?, summary = ?, description = ?, category = ?, level = ?, hours = ?, price = ?, cover = ?
    WHERE id = ? AND teacher_id = ?
  `).run(
    values.title, values.summary, values.description, values.category, values.level,
    values.hours, values.price, values.cover, course.id, req.user.id
  );

  res.redirect(`/teacher/courses/${course.id}?msg=course-updated`);
});

router.post('/teacher/courses/:id/publish', requireTeacher, (req, res) => {
  const course = ownedCourse(req.user.id, req.params.id);
  if (!course) return notFound(res, 'Сургалт олдсонгүй.');

  const published = course.published ? 0 : 1;
  db.prepare('UPDATE courses SET published = ? WHERE id = ? AND teacher_id = ?')
    .run(published, course.id, req.user.id);

  res.redirect(`/teacher/courses/${course.id}?msg=${published ? 'course-published' : 'course-unpublished'}`);
});

router.post('/teacher/courses/:id/delete', requireTeacher, (req, res) => {
  const course = ownedCourse(req.user.id, req.params.id);
  if (!course) return notFound(res, 'Сургалт олдсонгүй.');

  db.prepare('DELETE FROM courses WHERE id = ? AND teacher_id = ?').run(course.id, req.user.id);
  res.redirect('/teacher?msg=course-deleted');
});

router.post('/teacher/courses/:id/lessons', requireTeacher, (req, res) => {
  const course = ownedCourse(req.user.id, req.params.id);
  if (!course) return notFound(res, 'Сургалт олдсонгүй.');

  const title = String(req.body.title || '').trim().slice(0, 120);
  const summary = String(req.body.summary || '').trim().slice(0, 240);
  const content = String(req.body.content || '').trim().slice(0, 12000);
  const duration = Math.min(600, Math.max(1, Math.round(Number(req.body.duration_min) || 15)));

  if (title.length < 3) {
    return res.redirect(`/teacher/courses/${course.id}?err=lesson-title`);
  }

  const position = db.prepare(
    'SELECT COALESCE(MAX(position), 0) + 1 AS next FROM lessons WHERE course_id = ?'
  ).get(course.id).next;

  db.prepare(`
    INSERT INTO lessons (course_id, position, title, summary, content, duration_min)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(course.id, position, title, summary, content, duration);

  res.redirect(`/teacher/courses/${course.id}?msg=lesson-added`);
});

router.post('/teacher/lessons/:id/delete', requireTeacher, (req, res) => {
  const lesson = db.prepare(`
    SELECT l.id, l.course_id FROM lessons l
    JOIN courses c ON c.id = l.course_id
    WHERE l.id = ? AND c.teacher_id = ?
  `).get(Number(req.params.id), req.user.id);

  if (!lesson) return notFound(res, 'Хичээл олдсонгүй.');

  db.prepare('DELETE FROM lessons WHERE id = ?').run(lesson.id);
  res.redirect(`/teacher/courses/${lesson.course_id}?msg=lesson-deleted`);
});

router.get('/teacher/courses/:id/students/:studentId', requireTeacher, (req, res) => {
  const course = ownedCourse(req.user.id, req.params.id);
  if (!course) return notFound(res, 'Сургалт олдсонгүй.');

  const studentId = Number(req.params.studentId);
  const student = db.prepare(`
    SELECT u.id, u.name, u.email, u.avatar_color, e.id AS enrollment_id, e.created_at AS enrolled_at
    FROM enrollments e
    JOIN users u ON u.id = e.student_id
    WHERE e.course_id = ? AND e.student_id = ?
  `).get(course.id, studentId);

  if (!student) return notFound(res, 'Сурагч энэ сургалтад бүртгэлгүй байна.');

  const lessons = db.prepare(`
    SELECT l.id, l.position, l.title, l.duration_min, lc.completed_at
    FROM lessons l
    LEFT JOIN lesson_completions lc
      ON lc.lesson_id = l.id AND lc.enrollment_id = ?
    WHERE l.course_id = ?
    ORDER BY l.position
  `).all(student.enrollment_id, course.id);

  const completedCount = lessons.filter((lesson) => lesson.completed_at).length;
  const grade = db.prepare(
    'SELECT score, feedback, graded_at FROM grades WHERE course_id = ? AND student_id = ?'
  ).get(course.id, studentId);

  res.render('teacher/student', {
    title: `${student.name} · ${course.title}`,
    course,
    student,
    lessons,
    completedCount,
    percent: progressPercent(completedCount, lessons.length),
    grade,
    error: typeof req.query.err === 'string' && req.query.err === 'grade-invalid'
      ? 'Дүн 0-100 хооронд бүхэл тоо байх ёстой.'
      : null
  });
});

router.post('/teacher/courses/:id/students/:studentId/grade', requireTeacher, (req, res) => {
  const course = ownedCourse(req.user.id, req.params.id);
  if (!course) return notFound(res, 'Сургалт олдсонгүй.');

  const studentId = Number(req.params.studentId);
  const enrollment = db.prepare(
    'SELECT id FROM enrollments WHERE course_id = ? AND student_id = ?'
  ).get(course.id, studentId);
  if (!enrollment) return notFound(res, 'Сурагч энэ сургалтад бүртгэлгүй байна.');

  const rawScore = String(req.body.score ?? '').trim();
  const score = Number(rawScore);
  if (!rawScore || !Number.isInteger(score) || score < 0 || score > 100) {
    return res.redirect(`/teacher/courses/${course.id}/students/${studentId}?err=grade-invalid`);
  }

  const feedback = String(req.body.feedback || '').trim().slice(0, 1000);

  db.prepare(`
    INSERT INTO grades (course_id, student_id, score, feedback)
    VALUES (?, ?, ?, ?)
    ON CONFLICT (course_id, student_id)
    DO UPDATE SET score = excluded.score, feedback = excluded.feedback,
                  graded_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  `).run(course.id, studentId, score, feedback);

  res.redirect(`/teacher/courses/${course.id}/students/${studentId}?msg=grade-saved`);
});

module.exports = router;
