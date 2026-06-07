(function () {
  'use strict';

  const STORAGE_KEY = 'sd-series-progress';

  function getProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { completed: [], lastReadDay: null };
    } catch {
      return { completed: [], lastReadDay: null };
    }
  }

  function saveProgress(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function isCompleted(day) {
    return getProgress().completed.includes(day);
  }

  function setCompleted(day, value) {
    const progress = getProgress();
    if (value && !progress.completed.includes(day)) {
      progress.completed.push(day);
      progress.completed.sort((a, b) => a - b);
    } else if (!value) {
      progress.completed = progress.completed.filter((d) => d !== day);
    }
    saveProgress(progress);
    updateProgressUI();
    refreshSidebarChecks();
  }

  function setLastRead(day) {
    const progress = getProgress();
    progress.lastReadDay = day;
    saveProgress(progress);
  }

  function updateProgressUI() {
    const progress = getProgress();
    const total = window.__CURRICULUM__?.lessons?.length || 62;
    const count = progress.completed.length;
    const pct = Math.round((count / total) * 100);

    const fill = document.getElementById('progressBarFill');
    const stats = document.getElementById('progressStats');
    if (fill) fill.style.width = pct + '%';
    if (stats) stats.textContent = count + ' / ' + total + ' days complete (' + pct + '%)';

    const resumeBtn = document.getElementById('resumeBtn');
    if (resumeBtn && progress.lastReadDay) {
      const lesson = window.__CURRICULUM__.lessons.find((l) => l.day === progress.lastReadDay);
      if (lesson) {
        resumeBtn.href = window.__ASSET_PREFIX__ + lesson.slug + '.html';
        resumeBtn.style.display = 'inline-block';
        resumeBtn.textContent = 'Resume Day ' + lesson.day + ': ' + lesson.shortTitle;
      }
    }

    document.querySelectorAll('[data-day-link]').forEach((el) => {
      const day = parseInt(el.dataset.dayLink, 10);
      const check = el.querySelector('.lesson-check');
      if (check) check.textContent = isCompleted(day) ? '✓' : '';
    });
  }

  function buildSidebar() {
    const nav = document.getElementById('sidebarNav');
    const curriculum = window.__CURRICULUM__;
    if (!nav || !curriculum) return;

    const topics = curriculum.topics;
    const lessonsByTopic = {};
    curriculum.lessons.forEach((l) => {
      if (!lessonsByTopic[l.topic]) lessonsByTopic[l.topic] = [];
      lessonsByTopic[l.topic].push(l);
    });

    topics.forEach((topic, i) => {
      const lessons = lessonsByTopic[topic] || [];
      if (!lessons.length) return;

      const group = document.createElement('div');
      group.className = 'topic-group' + (i < 3 ? ' open' : '');

      const toggle = document.createElement('button');
      toggle.className = 'topic-toggle';
      toggle.innerHTML = '<span>' + topic + '</span><span class="chevron">▶</span>';
      toggle.addEventListener('click', () => group.classList.toggle('open'));

      const ul = document.createElement('ul');
      ul.className = 'topic-lessons';

      lessons.forEach((lesson) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = window.__ASSET_PREFIX__ + lesson.slug + '.html';
        a.textContent = 'Day ' + lesson.day + ': ' + lesson.shortTitle;
        if (window.__CURRENT_DAY__ === lesson.day) a.classList.add('active');
        if (isCompleted(lesson.day)) a.classList.add('completed');
        li.appendChild(a);
        ul.appendChild(li);
      });

      group.appendChild(toggle);
      group.appendChild(ul);
      nav.appendChild(group);
    });
  }

  function refreshSidebarChecks() {
    document.querySelectorAll('.topic-lessons a').forEach((a) => {
      const match = a.textContent.match(/^Day (\d+)/);
      if (match) {
        const day = parseInt(match[1], 10);
        a.classList.toggle('completed', isCompleted(day));
      }
    });
  }

  function initCompleteCheckbox() {
    const cb = document.getElementById('markComplete');
    const day = window.__CURRENT_DAY__;
    if (!cb || !day) return;

    cb.checked = isCompleted(day);
    cb.addEventListener('change', () => setCompleted(day, cb.checked));
    setLastRead(day);
  }

  function initThemeToggle() {
    const saved = localStorage.getItem('sd-theme') || 'dark';
    document.documentElement.dataset.theme = saved;

    let btn = document.getElementById('themeToggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'themeToggle';
      btn.className = 'theme-toggle';
      btn.textContent = saved === 'dark' ? '☀ Light' : '☾ Dark';
      const header = document.querySelector('.page-header');
      if (header) header.appendChild(btn);
    }

    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      localStorage.setItem('sd-theme', next);
      btn.textContent = next === 'dark' ? '☀ Light' : '☾ Dark';
    });
  }

  function initSidebarToggle() {
    const btn = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('sidebar');
    if (!btn || !sidebar) return;
    btn.addEventListener('click', () => sidebar.classList.toggle('open'));
    document.addEventListener('click', (e) => {
      if (window.innerWidth <= 768 && sidebar.classList.contains('open') &&
          !sidebar.contains(e.target) && e.target !== btn) {
        sidebar.classList.remove('open');
      }
    });
  }

  function initTocScrollSpy() {
    const tocLinks = document.querySelectorAll('.toc-nav a');
    const headings = [];
    tocLinks.forEach((link) => {
      const id = link.getAttribute('href')?.slice(1);
      if (id) {
        const el = document.getElementById(id);
        if (el) headings.push({ el, link });
      }
    });

    if (!headings.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const match = headings.find((h) => h.el === entry.target);
            if (match) {
              tocLinks.forEach((l) => l.classList.remove('active'));
              match.link.classList.add('active');
            }
          }
        });
      },
      { rootMargin: '-80px 0px -60% 0px', threshold: 0 }
    );

    headings.forEach((h) => observer.observe(h.el));
  }

  function wrapActionItems() {
    const content = document.getElementById('lessonContent');
    if (!content) return;

    content.querySelectorAll('h2, h3').forEach((heading) => {
      const text = heading.textContent.toLowerCase();
      if (text.includes('action item') || text.includes('your action')) {
        const wrapper = document.createElement('div');
        wrapper.className = 'callout-action-items';
        heading.parentNode.insertBefore(wrapper, heading);
        let sibling = heading;
        while (sibling) {
          const next = sibling.nextElementSibling;
          wrapper.appendChild(sibling);
          if (next && (next.tagName === 'H2' || next.tagName === 'HR')) break;
          sibling = next;
        }
      }
    });
  }

  function initMermaid() {
    if (typeof mermaid === 'undefined') return;
    mermaid.initialize({ startOnLoad: false, theme: 'dark', securityLevel: 'loose' });
    const nodes = document.querySelectorAll('pre.mermaid, code.language-mermaid');
    nodes.forEach((node) => {
      if (node.tagName === 'CODE' && node.parentElement?.tagName === 'PRE') {
        const pre = node.parentElement;
        pre.className = 'mermaid';
        pre.textContent = node.textContent;
      }
    });
    mermaid.run({ querySelector: '.mermaid' });
  }

  function initHighlight() {
    if (typeof hljs !== 'undefined') {
      document.querySelectorAll('pre code:not(.language-mermaid)').forEach((block) => {
        hljs.highlightElement(block);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    buildSidebar();
    initCompleteCheckbox();
    initThemeToggle();
    initSidebarToggle();
    initTocScrollSpy();
    wrapActionItems();
    initHighlight();
    initMermaid();
    updateProgressUI();
  });
})();
