(function () {
  'use strict';

  // Демо бүртгэлийг нэвтрэх формд бөглөх
  document.querySelectorAll('[data-demo-email]').forEach((button) => {
    button.addEventListener('click', () => {
      const form = document.querySelector('form[action="/login"]');
      if (!form) return;
      const email = form.querySelector('input[name="email"]');
      const password = form.querySelector('input[name="password"]');
      if (email) email.value = button.dataset.demoEmail;
      if (password) password.value = button.dataset.demoPassword;
      if (password) password.focus();
    });
  });

  // Устгах зэрэг эрсдэлтэй үйлдэлд баталгаажуулалт
  document.querySelectorAll('form[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      if (!window.confirm(form.dataset.confirm)) event.preventDefault();
    });
  });

  // Хичээлийг дуусгах төлөвийг хуудас дахин ачаалахгүйгээр шинэчлэх
  document.querySelectorAll('form.js-complete').forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = form.querySelector('button');
      if (!button || button.disabled) return;

      button.disabled = true;
      try {
        const response = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          credentials: 'same-origin'
        });
        if (!response.ok) throw new Error('request failed');

        const data = await response.json();
        updateCompleteState(form, button, data);
      } catch {
        window.location.reload();
      } finally {
        button.disabled = false;
      }
    });
  });

  function updateCompleteState(form, button, data) {
    const label = button.querySelector('span');
    button.classList.toggle('btn-primary', !data.completed);
    button.classList.toggle('btn-soft', data.completed);
    if (label) {
      label.textContent = data.completed
        ? 'Дууссан төлөвөөс буцаах'
        : 'Хичээлийг дуусгасан';
    }

    const nav = document.querySelector(
      '[data-lesson-nav="' + form.dataset.lessonId + '"]'
    );
    if (nav) nav.classList.toggle('done', data.completed);

    const progress = document.getElementById('course-progress');
    if (progress) progress.style.width = data.percent + '%';

    const progressLabel = document.getElementById('course-progress-label');
    if (progressLabel) {
      progressLabel.textContent = data.completedCount + '/' + data.total + ' хичээл';
    }
  }

  // Мобайл цэсийн нээх/хаах
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.getElementById('main-nav');

  if (menuToggle && mainNav) {
    const setMenu = (open) => {
      mainNav.classList.toggle('is-open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? 'Цэс хаах' : 'Цэс нээх');
    };

    menuToggle.addEventListener('click', () => {
      setMenu(!mainNav.classList.contains('is-open'));
    });

    mainNav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setMenu(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setMenu(false);
    });

    document.addEventListener('click', (event) => {
      if (!mainNav.contains(event.target) && !menuToggle.contains(event.target)) {
        setMenu(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) setMenu(false);
    });
  }
})();
