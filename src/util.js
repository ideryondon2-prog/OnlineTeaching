const TRANSLIT = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'ye', ё: 'yo', ж: 'j', з: 'z',
  и: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', ө: 'u', п: 'p',
  р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch',
  ш: 'sh', щ: 'sh', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya'
};

const IOTATED = { е: 'ye', ё: 'yo', ю: 'yu', я: 'ya' };
const UNIOTATED = { е: 'e', ё: 'o', ю: 'u', я: 'a' };
const VOWELS = 'аеёиоөуүыэюя';

function slugify(text) {
  const lower = String(text).toLowerCase();
  const slug = lower
    .split('')
    .map((ch, index) => {
      if (ch in IOTATED) {
        const prev = lower[index - 1] || '';
        const startsSyllable = !prev || VOWELS.includes(prev) || /[ьъ\s-]/.test(prev);
        return startsSyllable ? IOTATED[ch] : UNIOTATED[ch];
      }
      return ch in TRANSLIT ? TRANSLIT[ch] : ch;
    })
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return slug || 'course';
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function inlineMarkdown(text) {
  return text
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
}

/**
 * Small, dependency-free renderer for lesson bodies.
 * Supports headings (##, ###), lists, quotes, paragraphs and inline bold/italic/code.
 */
function renderContent(text) {
  if (!text) return '';
  const lines = escapeHtml(text).split(/\r?\n/);
  const out = [];
  let paragraph = [];
  let listType = null;
  let quote = [];
  let code = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      out.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`);
      paragraph = [];
    }
  };
  const flushList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };
  const flushQuote = () => {
    if (quote.length) {
      out.push(`<blockquote>${inlineMarkdown(quote.join(' '))}</blockquote>`);
      quote = [];
    }
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (code !== null) {
      if (line.startsWith('```')) {
        out.push(`<pre><code>${code.join('\n')}</code></pre>`);
        code = null;
      } else {
        code.push(rawLine);
      }
      continue;
    }

    if (line.startsWith('```')) {
      flushAll();
      code = [];
      continue;
    }

    if (!line) {
      flushAll();
      continue;
    }
    if (line.startsWith('### ')) {
      flushAll();
      out.push(`<h3>${inlineMarkdown(line.slice(4))}</h3>`);
      continue;
    }
    if (line.startsWith('## ')) {
      flushAll();
      out.push(`<h2>${inlineMarkdown(line.slice(3))}</h2>`);
      continue;
    }
    if (line.startsWith('> ')) {
      flushParagraph();
      flushList();
      quote.push(line.slice(2));
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      flushQuote();
      if (listType !== 'ul') {
        flushList();
        out.push('<ul>');
        listType = 'ul';
      }
      out.push(`<li>${inlineMarkdown(line.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      flushQuote();
      if (listType !== 'ol') {
        flushList();
        out.push('<ol>');
        listType = 'ol';
      }
      out.push(`<li>${inlineMarkdown(line.replace(/^\d+\.\s+/, ''))}</li>`);
      continue;
    }
    if (listType) flushList();
    if (quote.length) flushQuote();
    paragraph.push(line);
  }

  flushAll();
  if (code !== null) out.push(`<pre><code>${code.join('\n')}</code></pre>`);
  return out.join('\n');
}

function initials(name) {
  return String(name)
    .replace(/[^\p{L}\s.]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

function clampPercent(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function progressPercent(completed, total) {
  if (!total) return 0;
  return clampPercent((completed / total) * 100);
}

function formatPrice(price) {
  const value = Number(price) || 0;
  return value === 0 ? 'Үнэгүй' : `${value.toLocaleString('en-US')}₮`;
}

function formatDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}.${m}.${d}`;
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

module.exports = {
  slugify,
  escapeHtml,
  renderContent,
  initials,
  progressPercent,
  clampPercent,
  formatPrice,
  formatDate,
  normalizeEmail,
  isValidEmail
};
