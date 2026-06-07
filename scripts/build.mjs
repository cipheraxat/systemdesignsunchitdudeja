import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { glob } from 'glob';
import { marked } from 'marked';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const CONTENT = path.join(ROOT, 'content');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const TOPIC_BY_DAY = {
  1: 'Foundations', 2: 'Foundations', 3: 'Foundations', 4: 'Foundations',
  5: 'Foundations', 6: 'Foundations', 7: 'Foundations', 8: 'Foundations',
  9: 'Caching & Redis', 10: 'Caching & Redis',
  11: 'Patterns & Resilience', 12: 'Patterns & Resilience', 13: 'Patterns & Resilience', 14: 'Patterns & Resilience',
  15: 'Caching & Redis', 16: 'Caching & Redis', 17: 'Architecture & HLD', 18: 'Caching & Redis', 19: 'Caching & Redis',
  20: 'Architecture & HLD',
  21: 'Patterns & Resilience', 22: 'Architecture & HLD', 23: 'Databases', 24: 'Architecture & HLD',
  25: 'Deployment & Ops', 26: 'Deployment & Ops', 27: 'Patterns & Resilience',
  28: 'Hashing & Routing', 29: 'Hashing & Routing', 30: 'Databases',
  31: 'Messaging', 32: 'Patterns & Resilience', 33: 'Architecture & HLD',
  34: 'Messaging', 35: 'Architecture & HLD', 36: 'Messaging', 37: 'Caching & Redis', 38: 'Databases', 39: 'Patterns & Resilience',
  40: 'Architecture & HLD', 41: 'Databases', 42: 'Deployment & Ops', 43: 'Caching & Redis',
  44: 'Architecture & HLD', 45: 'Patterns & Resilience', 46: 'Messaging', 47: 'Databases', 48: 'Patterns & Resilience',
  49: 'Messaging', 50: 'Architecture & HLD', 51: 'Deployment & Ops', 52: 'Deployment & Ops', 53: 'Patterns & Resilience',
  54: 'Hashing & Routing', 55: 'Real-World Systems', 56: 'Security & Abuse', 57: 'Security & Abuse', 58: 'Security & Abuse',
  59: 'Deployment & Ops', 60: 'Architecture & HLD', 61: 'Deployment & Ops', 62: 'Real-World Systems',
};

const TOPIC_ORDER = [
  'Foundations', 'Caching & Redis', 'Patterns & Resilience', 'Architecture & HLD',
  'Databases', 'Messaging', 'Deployment & Ops', 'Hashing & Routing',
  'Security & Abuse', 'Real-World Systems',
];

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function parseReadmeTitles() {
  const readme = fs.readFileSync(path.join(CONTENT, 'README.md'), 'utf8');
  const titles = {};
  const regex = /\|\s*(\d+)\s*\|\s*([^|]+)\s*\|/g;
  let match;
  while ((match = regex.exec(readme)) !== null) {
    titles[parseInt(match[1], 10)] = match[2].trim();
  }
  return titles;
}

function extractTitleFromMd(content) {
  const m = content.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : 'Untitled';
}

function countWords(text) {
  return text.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length;
}

function extractHeadings(html) {
  const headings = [];
  const regex = /<h([23])\s+id="([^"]+)"[^>]*>(.*?)<\/h\1>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    headings.push({
      level: parseInt(match[1], 10),
      id: match[2],
      text: match[3].replace(/<[^>]+>/g, ''),
    });
  }
  return headings;
}

function buildTocHtml(headings) {
  if (!headings.length) return '<p class="toc-empty">No sections</p>';
  return headings.map((h) => {
    const cls = h.level === 3 ? ' class="toc-h3"' : '';
    return `<a href="#${h.id}"${cls}>${h.text}</a>`;
  }).join('\n');
}

function setupMarked() {
  const renderer = new marked.Renderer();

  renderer.heading = function ({ text, depth }) {
    const id = slugify(text.replace(/<[^>]+>/g, ''));
    return `<h${depth} id="${id}">${text}</h${depth}>\n`;
  };

  renderer.code = function ({ text, lang }) {
    if (lang === 'mermaid') {
      return `<pre class="mermaid">${text}</pre>\n`;
    }
    const langClass = lang ? ` class="language-${lang}"` : '';
    return `<pre><code${langClass}>${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>\n`;
  };

  renderer.link = function ({ href, title, text }) {
    let resolved = href;
    if (href.endsWith('.excalidraw')) {
      const filename = path.basename(href);
      resolved = `assets/diagrams/${filename}`;
      const excalidrawUrl = `https://excalidraw.com/#url=${encodeURIComponent(resolved)}`;
      return `<a href="${resolved}" download class="excalidraw-link">📐 Download diagram</a> ` +
        `<a href="${excalidrawUrl}" target="_blank" rel="noopener">Open in Excalidraw</a>`;
    }
    const dayMatch = href.match(/Day(\d+)_/i);
    if (dayMatch) {
      const day = parseInt(dayMatch[1], 10);
      resolved = `day-${String(day).padStart(2, '0')}.html`;
    }
    const titleAttr = title ? ` title="${title}"` : '';
    return `<a href="${resolved}"${titleAttr}>${text}</a>`;
  };

  marked.setOptions({ renderer, gfm: true, breaks: false });
}

function postProcessHtml(html, lesson) {
  html = html.replace(/Day\s*(\d+)/gi, (full, num) => {
    const day = parseInt(num, 10);
    if (day >= 1 && day <= 62 && full !== `Day ${day}`) {
      return `<a href="day-${String(day).padStart(2, '0')}.html">${full}</a>`;
    }
    return full;
  });

  return html;
}

function loadTemplate() {
  return fs.readFileSync(path.join(SRC, 'template.html'), 'utf8');
}

function renderPage(template, vars) {
  let html = template;
  for (const [key, value] of Object.entries(vars)) {
    html = html.replaceAll(`{{${key}}}`, value);
  }
  return html;
}

function buildLessonPage(template, lesson, contentHtml, headings, curriculum, assetPrefix = '') {
  const toc = buildTocHtml(headings);
  const idx = curriculum.lessons.findIndex((l) => l.day === lesson.day);
  const prev = idx > 0 ? curriculum.lessons[idx - 1] : null;
  const next = idx < curriculum.lessons.length - 1 ? curriculum.lessons[idx + 1] : null;

  const prevLink = prev
    ? `<a class="nav-link prev" href="${assetPrefix}${prev.slug}.html"><span class="nav-label">← Previous</span><span class="nav-title">Day ${prev.day}: ${prev.shortTitle}</span></a>`
    : '<span></span>';
  const nextLink = next
    ? `<a class="nav-link next" href="${assetPrefix}${next.slug}.html"><span class="nav-label">Next →</span><span class="nav-title">Day ${next.day}: ${next.shortTitle}</span></a>`
    : '<span></span>';

  const headerMeta = `
    <span class="meta-badge">Day ${lesson.day} / ${curriculum.lessons.length}</span>
    <span class="meta-badge topic">${lesson.topic}</span>
    <span class="meta-badge">~${lesson.readingMinutes} min read</span>
  `;

  const completeCheckbox = `
    <label class="complete-label">
      <input type="checkbox" id="markComplete" aria-label="Mark day complete">
      Mark complete
    </label>
  `;

  return renderPage(template, {
    pageTitle: `Day ${lesson.day}: ${lesson.title} | System Design Series`,
    assetPrefix,
    bodyClass: 'lesson-page',
    dayNumber: String(lesson.day),
    dayNumberJson: String(lesson.day),
    headerMeta,
    completeCheckbox,
    content: contentHtml,
    toc,
    prevLink,
    nextLink,
    curriculumJson: JSON.stringify(curriculum),
  });
}

function buildIndexPage(curriculum) {
  const lessonsByTopic = {};
  curriculum.lessons.forEach((l) => {
    if (!lessonsByTopic[l.topic]) lessonsByTopic[l.topic] = [];
    lessonsByTopic[l.topic].push(l);
  });

  const topicCards = TOPIC_ORDER.map((topic) => {
    const lessons = lessonsByTopic[topic] || [];
    if (!lessons.length) return '';
    const items = lessons.map((l) => `
      <li>
        <a href="${l.slug}.html" data-day-link="${l.day}">
          <span><span class="lesson-day-badge">Day ${l.day}</span> ${l.title}</span>
          <span class="lesson-check"></span>
        </a>
      </li>
    `).join('');
    return `
      <div class="topic-card">
        <div class="topic-card-header">
          <span>${topic}</span>
          <span class="topic-card-count">${lessons.length} lessons</span>
        </div>
        <ul class="topic-card-lessons">${items}</ul>
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>System Design Interview Preparation Series</title>
  <link rel="stylesheet" href="assets/styles.css">
</head>
<body class="index-page">
  <button class="sidebar-toggle" id="sidebarToggle" aria-label="Toggle navigation">☰</button>

  <aside class="sidebar" id="sidebar">
    <div class="sidebar-header">
      <a href="index.html" class="site-title">System Design Series</a>
      <p class="site-subtitle">By Sunchit Dudeja</p>
    </div>
    <nav class="sidebar-nav" id="sidebarNav"></nav>
  </aside>

  <div class="layout">
    <div class="index-hero">
      <h1>System Design Interview Preparation Series</h1>
      <p>A 62-day journey to master system design for tech interviews — from fundamentals to real-world architectures at Google, Amazon, Netflix, and more.</p>

      <div class="progress-dashboard">
        <strong>Your Progress</strong>
        <div class="progress-bar-track"><div class="progress-bar-fill" id="progressBarFill"></div></div>
        <div class="progress-stats" id="progressStats">0 / ${curriculum.lessons.length} days complete (0%)</div>
        <a href="#" class="resume-btn" id="resumeBtn" style="display:none">Resume learning</a>
      </div>
    </div>

    <div class="topic-cards">${topicCards}</div>

    <div class="connect-links">
      <p>Original series by <strong>Sunchit Dudeja</strong> —
        <a href="https://github.com/Sunchit/SystemDesignInterviewPreparationSeries" target="_blank" rel="noopener">GitHub</a>
        <a href="https://www.linkedin.com/in/sunchitdudeja/" target="_blank" rel="noopener">LinkedIn</a>
        <a href="https://www.youtube.com/@CodeWithSunchitDudeja" target="_blank" rel="noopener">YouTube</a>
      </p>
    </div>
  </div>

  <script>
    window.__CURRICULUM__ = ${JSON.stringify(curriculum)};
    window.__CURRENT_DAY__ = null;
    window.__ASSET_PREFIX__ = "";
  </script>
  <script src="assets/app.js"></script>
</body>
</html>`;
}

async function main() {
  if (!fs.existsSync(CONTENT)) {
    console.error('content/ not found. Clone the upstream repo first.');
    process.exit(1);
  }

  setupMarked();

  const readmeTitles = parseReadmeTitles();
  const mdFiles = await glob('Day*.md', { cwd: CONTENT });
  mdFiles.sort((a, b) => {
    const dayA = parseInt(a.match(/Day(\d+)/)[1], 10);
    const dayB = parseInt(b.match(/Day(\d+)/)[1], 10);
    return dayA - dayB;
  });

  const lessons = [];
  const lessonHtmlMap = new Map();

  for (const file of mdFiles) {
    const day = parseInt(file.match(/Day(\d+)/)[1], 10);
    const raw = fs.readFileSync(path.join(CONTENT, file), 'utf8');
    const h1Title = extractTitleFromMd(raw);
    const title = readmeTitles[day] || h1Title;
    const shortTitle = title.length > 42 ? title.slice(0, 42) + '…' : title;
    const words = countWords(raw);
    const readingMinutes = Math.max(1, Math.round(words / 200));

    lessons.push({
      day,
      slug: `day-${String(day).padStart(2, '0')}`,
      title,
      shortTitle,
      topic: TOPIC_BY_DAY[day] || 'General',
      readingMinutes,
      sourceFile: file,
    });

    let html = marked.parse(raw);
    html = postProcessHtml(html, { day });
    lessonHtmlMap.set(day, { html, headings: extractHeadings(html) });
  }

  const curriculum = { topics: TOPIC_ORDER, lessons };

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIST, 'assets', 'diagrams'), { recursive: true });
  fs.mkdirSync(path.join(DIST, 'data'), { recursive: true });

  fs.copyFileSync(path.join(SRC, 'styles.css'), path.join(DIST, 'assets', 'styles.css'));
  fs.copyFileSync(path.join(SRC, 'app.js'), path.join(DIST, 'assets', 'app.js'));
  fs.writeFileSync(path.join(DIST, 'data', 'curriculum.json'), JSON.stringify(curriculum, null, 2));

  const excalidrawFiles = await glob('*.excalidraw', { cwd: CONTENT });
  for (const f of excalidrawFiles) {
    fs.copyFileSync(path.join(CONTENT, f), path.join(DIST, 'assets', 'diagrams', f));
  }

  const template = loadTemplate();

  for (const lesson of lessons) {
    const { html, headings } = lessonHtmlMap.get(lesson.day);
    const page = buildLessonPage(template, lesson, html, headings, curriculum);
    fs.writeFileSync(path.join(DIST, `${lesson.slug}.html`), page);
  }

  fs.writeFileSync(path.join(DIST, 'index.html'), buildIndexPage(curriculum));
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

  console.log(`Built ${lessons.length} lesson pages + index`);
  console.log(`Copied ${excalidrawFiles.length} Excalidraw diagrams`);
  console.log(`Output: ${DIST}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
