#!/usr/bin/env python3
"""Applies the web-design-guidelines audit fixes to Refactored_TopPrepare.

Run from the project root:   python3 apply_fixes.py
Originals are copied to _backup_before_fixes/ first. Any patch whose anchor text
is not found is reported at the end and skipped (nothing else is affected).
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path('.')
if not (ROOT / 'index.html').exists() or not (ROOT / 'js').is_dir():
    sys.exit('Run this from the Refactored_TopPrepare folder (index.html and js/ must be here).')

BACKUP = ROOT / '_backup_before_fixes'
texts, originals, failures = {}, {}, []


def load(p):
    p = str(p)
    if p not in texts:
        path = ROOT / p
        if not path.exists():
            failures.append(f'{p}: file not found')
            texts[p] = None
        else:
            texts[p] = path.read_text(encoding='utf-8')
            originals[p] = texts[p]
    return texts[p]


def rep(p, old, new, count=None):
    t = load(p)
    if t is None:
        return
    n = t.count(old)
    if n == 0 or (count is not None and n != count):
        failures.append(f'{p}: expected {count or ">=1"} x {old[:70]!r}, found {n}')
        return
    texts[p] = t.replace(old, new)


def rre(p, pattern, repl, count=None, flags=0):
    t = load(p)
    if t is None:
        return
    new, n = re.subn(pattern, repl, t, flags=flags)
    if n == 0 or (count is not None and n != count):
        failures.append(f'{p}: expected {count or ">=1"} x /{pattern[:60]}/, found {n}')
        return
    texts[p] = new


def prepend(p, line):
    t = load(p)
    if t is not None:
        texts[p] = line + '\n' + t


def esc_exprs(p, exprs):
    for e in exprs:
        rep(p, '${' + e + '}', '${esc(' + e + ')}')


def write_new(p, content):
    path = ROOT / p
    if path.exists() and p not in originals:
        originals[p] = path.read_text(encoding='utf-8')
    texts[p] = content


# ---------------------------------------------------------------- new / rewritten core files
write_new('js/core/escape.js', r"""// Escapes backend strings before they go into innerHTML templates.
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => MAP[c]);
""")

write_new('js/core/toast.js', r"""const toastEl = document.getElementById('mentor-toast');
let toastTimer;

// The live region stays in the DOM (toggling `hidden` makes screen readers miss the message), only its opacity changes
export const showToast = (msg) => {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.remove('opacity-0', 'pointer-events-none');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('opacity-0', 'pointer-events-none'), 5000);
};
""")

write_new('js/core/modal.js', r"""const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// While a dialog is open, everything else on the page is inert (no Tab, no clicks, hidden from screen readers)
const setBackgroundInert = (modal, on) => {
  [...document.body.children].forEach((el) => {
    if (el === modal || el.contains(modal) || el.tagName === 'SCRIPT' || el.id === 'mentor-toast') return;
    el.inert = on;
  });
};

export const openModal = (modalId) => {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.hidden = false;
  modal._returnFocus = document.activeElement;
  setBackgroundInert(modal, true);
  document.body.classList.add('modal-open');
  const firstInput = modal.querySelector('input, select, button:not([data-close-modal])');
  firstInput?.focus();
};

export const closeModal = (modalId) => {
  const modal = document.getElementById(modalId);
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  setBackgroundInert(modal, false);
  const anyOpen = [...document.querySelectorAll('[aria-modal="true"]')].some((m) => !m.hidden);
  if (!anyOpen) document.body.classList.remove('modal-open');
  // The opener may have been re-rendered while the dialog was open
  if (modal._returnFocus?.isConnected) modal._returnFocus.focus();
  else document.getElementById('header-title')?.focus();
};

export function initModals() {
  document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const targetId = trigger.dataset.openModal;
      if (targetId) openModal(targetId);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((closer) => {
    closer.addEventListener('click', () => {
      const targetId = closer.dataset.closeModal;
      if (targetId) closeModal(targetId);
    });
  });

  // Backdrop click closes any dialog, but only if the press also started on the backdrop
  const dialogs = document.querySelectorAll('[aria-modal="true"]');
  dialogs.forEach((modal) => {
    let pressStartedOnBackdrop = false;
    modal.addEventListener('mousedown', (e) => { pressStartedOnBackdrop = e.target === modal; });
    modal.addEventListener('mouseup', (e) => {
      if (pressStartedOnBackdrop && e.target === modal) closeModal(modal.id);
      pressStartedOnBackdrop = false;
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { dialogs.forEach((modal) => closeModal(modal.id)); return; }
    if (e.key !== 'Tab') return;

    // Keep Tab inside the open dialog
    const open = [...dialogs].find((m) => !m.hidden);
    if (!open) return;
    const items = [...open.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}
""")

write_new('js/core/theme.js', r"""const STORAGE_KEY = 'tp-theme';
const THEME_COLORS = { light: '#f8fafc', dark: '#090d16' };

export function initTheme() {
  const themeModes = ['auto', 'light', 'dark'];
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked */ }
  // Default is Auto (follow the system); a saved choice wins
  let currentModeIndex = Math.max(0, themeModes.indexOf(saved));
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.querySelector('#theme-icon use');

  const applyTheme = () => {
    const mode = themeModes[currentModeIndex];
    const resolved = mode === 'auto' ? (systemDarkQuery.matches ? 'dark' : 'light') : mode;
    document.documentElement.setAttribute('data-theme', resolved);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[resolved]);

    if (!themeToggle || !themeIcon) return;
    if (mode === 'auto') {
      themeToggle.setAttribute('aria-label', 'Theme: Auto');
      themeToggle.setAttribute('title', 'Theme: Auto (click to cycle)');
      themeIcon.setAttribute('href', 'icons.svg#ic-monitor');
    } else if (mode === 'light') {
      themeToggle.setAttribute('aria-label', 'Theme: Light');
      themeToggle.setAttribute('title', 'Theme: Light (click to cycle)');
      themeIcon.setAttribute('href', 'icons.svg#ic-sun');
    } else {
      themeToggle.setAttribute('aria-label', 'Theme: Dark');
      themeToggle.setAttribute('title', 'Theme: Dark (click to cycle)');
      themeIcon.setAttribute('href', 'icons.svg#ic-moon');
    }
  };

  systemDarkQuery.addEventListener('change', () => {
    if (themeModes[currentModeIndex] === 'auto') applyTheme();
  });

  themeToggle?.addEventListener('click', () => {
    currentModeIndex = (currentModeIndex + 1) % themeModes.length;
    try { localStorage.setItem(STORAGE_KEY, themeModes[currentModeIndex]); } catch { /* storage blocked */ }
    applyTheme();
  });
  applyTheme();
}
""")

write_new('js/core/navigation.js', r"""import { state } from './state.js';

const allViews = ['dashboard', 'workbooks', 'mocks', 'my-group', 'book-mentor', 'guidelines'];

// Header text per view: [eyebrow, title]. The dashboard title is built from the student's name below.
const headers = {
  workbooks: ['Guided Practice & Mastery', 'Smart Workbooks'],
  mocks: ['Timed Exam Practice', 'Mock Simulator'],
  'my-group': ['Enrolled Study Groups', 'My Group'],
  'book-mentor': ['Office Hours', 'Book Mentor'],
  guidelines: ['Student Handbook', 'Platform Guidelines']
};

// The current view lives in the URL (?view=workbooks) so refresh, back and shared links all work
const viewFromUrl = () => {
  const view = new URLSearchParams(window.location.search).get('view');
  return allViews.includes(view) ? view : 'dashboard';
};

const pushView = (targetView) => {
  try {
    const url = new URL(window.location.href);
    if (targetView === 'dashboard') url.searchParams.delete('view');
    else url.searchParams.set('view', targetView);
    window.history.pushState({ view: targetView }, '', url);
  } catch { /* file:// pages cannot change the URL */ }
};

export const switchView = (targetView, { push = true, focus = true } = {}) => {
  state.activeView = targetView;
  allViews.forEach((v) => {
    const panel = document.getElementById(`view-${v}`);
    if (panel) panel.hidden = v !== targetView;
  });

  const eyebrow = document.getElementById('header-eyebrow');
  const title = document.getElementById('header-title');
  const [eyebrowText, titleText] = headers[targetView] || ['Saturday, Dec 5 · Exam Readiness', `Welcome back, ${state.studentFullName}`];
  if (eyebrow) eyebrow.textContent = eyebrowText;
  if (title) title.textContent = titleText;
  document.title = `${headers[targetView]?.[1] || "Today's Focus"} · TopPrepare`;

  document.querySelectorAll('.nav-view-btn').forEach((btn) => {
    const active = btn.dataset.viewTarget === targetView;
    const isGuidelines = btn.dataset.viewTarget === 'guidelines';
    btn.setAttribute('aria-current', active ? 'page' : 'false');
    if (isGuidelines) {
      btn.className = active
        ? 'nav-view-btn flex min-h-[44px] flex-1 w-full items-center justify-center gap-2 rounded-xl bg-blue-50 dark:bg-blue-950/70 px-2.5 text-sm font-bold text-blue-700 dark:text-blue-300 ring-1 ring-blue-200/70 dark:ring-blue-800/60 transition-colors'
        : 'nav-view-btn flex min-h-[44px] flex-1 w-full items-center justify-center gap-2 rounded-xl px-2.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors';
    } else {
      btn.className = active
        ? 'nav-view-btn flex min-h-[44px] w-full items-center gap-3 rounded-xl bg-blue-50 dark:bg-blue-950/70 px-3 text-left text-sm font-bold text-blue-700 dark:text-blue-300 ring-1 ring-blue-200/70 dark:ring-blue-800/60 transition-colors'
        : 'nav-view-btn flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors';
    }
  });

  document.querySelectorAll('.mobile-view-btn').forEach((btn) => {
    const active = btn.dataset.viewTarget === targetView;
    btn.setAttribute('aria-current', active ? 'page' : 'false');
    btn.className = active
      ? 'mobile-view-btn flex flex-col items-center gap-0.5 px-2.5 py-1 text-blue-600'
      : 'mobile-view-btn flex flex-col items-center gap-0.5 px-2.5 py-1 text-slate-500';
  });

  if (push && viewFromUrl() !== targetView) pushView(targetView);
  window.scrollTo({ top: 0 });
  // Move focus to the new page heading so keyboard and screen reader users know the view changed
  if (focus) title?.focus({ preventScroll: true });
};

export function initNavigation() {
  document.querySelectorAll('[data-view-target]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.dataset.viewTarget;
      if (target) switchView(target);
    });
  });

  window.addEventListener('popstate', () => switchView(viewFromUrl(), { push: false, focus: false }));
  switchView(viewFromUrl(), { push: false, focus: false });
}
""")

# ---------------------------------------------------------------- global class swaps
# Tailwind CDN is pinned to v3.4, which has no shadow-xs / backdrop-blur-xs; transition-all is an anti-pattern
targets = ['index.html'] + [str(p.relative_to(ROOT)) for p in (ROOT / 'js').rglob('*.js')]
for p in targets:
    t = load(p)
    if t is None:
        continue
    t = t.replace('shadow-xs', 'shadow-sm').replace('backdrop-blur-xs', 'backdrop-blur-sm').replace('transition-all', 'transition-colors')
    texts[p] = t

# ---------------------------------------------------------------- contrast (light text on light bg gets a dark: variant)
for p in ['index.html'] + [str(q.relative_to(ROOT)) for q in (ROOT / 'js/features').rglob('*.js')]:
    for color in ('emerald', 'orange'):
        t = load(p)
        if t is None:
            continue
        t = re.sub(rf'(?<![:\w-])text-{color}-600(?= dark:)', f'text-{color}-700', t)
        t = re.sub(rf'(?<![:\w-])text-{color}-600(?! dark:)', f'text-{color}-700 dark:text-{color}-400', t)
        texts[p] = t

rep('index.html', 'bg-emerald-600 px-', 'bg-emerald-700 px-')
rep('index.html', 'bg-amber-600 px-1.5', 'bg-amber-700 px-1.5', 1)
rep('index.html', 'px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400',
    'px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400', 2)
rep('index.html', 'text-[11px] font-semibold text-slate-400"', 'text-[11px] font-semibold text-slate-500 dark:text-slate-400"')
rep('js/features/leaderboard.js', 'text-[11px] font-medium text-slate-400 tabular-nums',
    'text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums', 1)
rep('js/features/leaderboard.js', ": 'text-slate-400'}", ": 'text-slate-500 dark:text-slate-400'}", 1)
rep('js/features/mentor/render.js', 'text-center text-xs font-semibold text-slate-400',
    'text-center text-xs font-semibold text-slate-500 dark:text-slate-400', 2)

# ---------------------------------------------------------------- css/styles.css
rep('css/styles.css', '  --bg-page: #f8fafc;', '  color-scheme: light;\n  --bg-page: #f8fafc;', 1)
rep('css/styles.css', '  --bg-page: #090d16;', '  color-scheme: dark;\n  --bg-page: #090d16;', 1)
rep('css/styles.css', ':where(a, button, input, select, summary, [tabindex]):focus-visible {',
    ':where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {', 1)
t = load('css/styles.css')
if t is not None:
    texts['css/styles.css'] = t.rstrip() + """

/* Touch: no double-tap zoom delay, intentional tap highlight */
a, button, input, select, textarea, summary, label {
  touch-action: manipulation;
  -webkit-tap-highlight-color: rgba(37, 99, 235, 0.12);
}

/* Keep focused elements clear of the fixed bottom nav */
html {
  scroll-padding-bottom: 6rem;
}

/* Balanced headings avoid one-word last lines */
h1, h2, h3 {
  text-wrap: balance;
}

/* Programmatic focus targets (page heading, main) are not interactive, so no ring */
#header-title:focus,
#main-content:focus {
  outline: none;
}

/* Scroll lock while a dialog is open */
body.modal-open {
  overflow: hidden;
}
"""

# ---------------------------------------------------------------- index.html
H = 'index.html'
rep(H, '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">', 1)
rep(H, '<meta name="theme-color" content="#0f172a">',
    '<meta name="theme-color" content="#f8fafc">\n'
    '  <script>try{var m=localStorage.getItem("tp-theme");var d=m==="dark"||((!m||m==="auto")&&matchMedia("(prefers-color-scheme: dark)").matches);'
    'document.documentElement.setAttribute("data-theme",d?"dark":"light");'
    'document.querySelector(\'meta[name="theme-color"]\').setAttribute("content",d?"#090d16":"#f8fafc")}catch(e){}</script>', 1)
rep(H, '<script src="https://cdn.tailwindcss.com"></script>', '<script src="https://cdn.tailwindcss.com/3.4.17"></script>', 1)
rep(H, '<div class="flex min-h-screen">',
    '<a href="#main-content" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] '
    'focus:rounded-xl focus:bg-blue-600 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white">Skip to main content</a>\n\n'
    '  <div class="flex min-h-screen">', 1)
rep(H, '<main id="main-content" class="flex-1', '<main id="main-content" tabindex="-1" class="flex-1', 1)
rep(H, '<h1 id="header-title" class=', '<h1 id="header-title" tabindex="-1" class=', 1)
# nav labels stay available to screen readers in the md icon rail
rep(H, 'class="hidden lg:inline truncate"', 'class="sr-only lg:not-sr-only truncate"')
rep(H, 'backdrop-blur-md py-1.5">', 'backdrop-blur-md py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]">', 1)
rep(H, '<span class="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">TopPrepare</span>',
    '<span translate="no" class="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">TopPrepare</span>', 1)
rep(H, '<svg class="icon icon-sm"><use href="icons.svg#ic-flame"/></svg>',
    '<svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#ic-flame"/></svg>')
# workshops dropdown
rep(H, 'id="workshops-btn" aria-expanded="false" aria-haspopup="true"',
    'id="workshops-btn" aria-expanded="false" aria-haspopup="true" aria-controls="workshops-menu"', 1)
rep(H, 'class="absolute right-0 mt-2 w-80 sm:w-96 origin-top-right',
    'class="fixed inset-x-4 sm:absolute sm:inset-x-auto sm:right-0 mt-2 sm:w-96 origin-top-right', 1)
# filters are toggle buttons, not a full tabs pattern
rep(H, 'role="tab" aria-selected=', 'aria-pressed=')
rep(H, 'role="tablist"', 'role="group"')
# forms
rep(H, '<div id="settings-modal-card" class="w-full max-w-md',
    '<div id="settings-modal-card" class="max-h-[90vh] overflow-y-auto overscroll-contain w-full max-w-md', 1)
rep(H, '<input id="settings-name" type="text" value="David Brooks" required',
    '<input id="settings-name" name="name" autocomplete="name" type="text" value="David Brooks" required', 1)
rep(H, '<input id="settings-target" type="number" min="120" max="240" value="240" required',
    '<input id="settings-target" name="target" autocomplete="off" inputmode="numeric" type="number" min="120" max="240" value="240" required', 1)
rep(H, '<input id="lesson-search-input" type="search" placeholder="Search by lesson code (L20) or topic..."',
    '<input id="lesson-search-input" name="lesson-search" autocomplete="off" aria-label="Search lessons" type="search" placeholder="Search by lesson code (L20) or topic…"', 1)
rep(H, '<span class="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">Problem screenshot (optional)</span>',
    '<span id="book-shot-label" class="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">Problem screenshot (optional)</span>', 1)
rep(H, '<input id="book-shot" name="book-shot" type="file"', '<input id="book-shot" name="book-shot" aria-labelledby="book-shot-label book-shot-name" type="file"', 1)
rep(H, '<p id="cancel-status" class="rounded-xl p-3.5 text-xs font-bold leading-relaxed"></p>',
    '<p id="cancel-status" class="rounded-xl p-3.5 text-xs font-bold leading-relaxed"></p>\n'
    '        <p id="cancel-hint" class="text-[11px] font-semibold text-slate-500 dark:text-slate-400"></p>', 1)
rep(H, 'id="cancel-confirm" disabled class=', 'id="cancel-confirm" disabled aria-describedby="cancel-hint" class=', 1)
# toast: always rendered, opacity toggled
rep(H, '<div id="mentor-toast" role="status" aria-live="polite" hidden class="fixed',
    '<div id="mentor-toast" role="status" aria-live="polite" class="pointer-events-none opacity-0 transition-opacity fixed', 1)
# Title Case
rep(H, 'Show more lessons', 'Show More Lessons', 1)
rep(H, 'Show less', 'Show Less', 1)
rep(H, 'Start exam', 'Start Exam', 1)
rep(H, 'Fix now →', 'Fix Now →', 1)
rep(H, 'Book session →', 'Book Session →', 1)

# ---------------------------------------------------------------- aria-pressed in JS (matches the HTML change)
for p in targets:
    if p.endswith('.js') and p != 'js/core/navigation.js':
        t = load(p)
        if t is not None and "'aria-selected'" in t:
            texts[p] = t.replace("'aria-selected'", "'aria-pressed'")

# ---------------------------------------------------------------- escape backend strings + labels
imp2 = "import { esc } from '../core/escape.js';"
imp3 = "import { esc } from '../../core/escape.js';"

L = 'js/features/leaderboard.js'
prepend(L, imp2)
esc_exprs(L, ['item.name', 'item.meta', 'item.val'])
rep(L, 'const syncHeroStanding = () => {', "const syncHeroStanding = () => {\n  if (!leaderboardData.group) return;", 1)
rep(L, 'const renderLeaderboard = () => {', "const renderLeaderboard = () => {\n  if (!leaderboardData.group) return;", 1)
rep(L, "  leaderboardData = await api.getLeaderboard();\n", "", 1)
rre(L, r'(?m)^  syncHeroStanding\(\);$', "  leaderboardData = await api.getLeaderboard();\n  syncHeroStanding();", 1)

W = 'js/features/workbooks.js'
prepend(W, imp2)
prepend(W, "import { setTextContent } from '../core/dom.js';")
rep(W, '<button type="button" class="min-h-[38px] rounded-xl ${!isDone && wb.urgent',
    '<button type="button" aria-label="${wb.action} ${wb.code}: ${wb.title}" class="min-h-[38px] rounded-xl ${!isDone && wb.urgent', 1)
esc_exprs(W, ['wb.lateNote', 'wb.score', "wb.score || ''", 'wb.due', "wb.due || ''", 'wb.code',
              'wb.subjectLabel', 'wb.title', 'wb.stageLabel', 'wb.meta', 'wb.action'])
rep(W, 'const renderWorkbooks = () => {', "const renderWorkbooks = () => {\n  if (!workbooksData['in-progress']) return;", 1)
rep(W, '  if (statDone) statDone.textContent = String(completedFiltered.length);',
    "  if (statDone) statDone.textContent = String(completedFiltered.length);\n"
    "  const scored = completedFiltered.map((wb) => parseFloat(wb.score)).filter((n) => !Number.isNaN(n));\n"
    "  setTextContent('wb-stat-avg', scored.length ? `${Math.round(scored.reduce((a, b) => a + b, 0) / scored.length)}%` : '–');", 1)
rep(W, '  listEl.innerHTML = list.map((wb) => {',
    "  if (list.length === 0) {\n"
    "    listEl.innerHTML = '<p class=\"rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 text-center text-xs font-semibold text-slate-500 dark:text-slate-400\">No workbooks match this filter.</p>';\n"
    "    return;\n  }\n  listEl.innerHTML = list.map((wb) => {", 1)
rep(W, '  workbooksData = await api.getWorkbooks();',
    "  const wbList = document.getElementById('workbooks-list');\n  if (wbList) wbList.textContent = 'Loading…';", 1)
rre(W, r'(?m)^  renderWorkbooks\(\);$', "  workbooksData = await api.getWorkbooks();\n  renderWorkbooks();", 1)

G = 'js/features/group.js'
prepend(G, imp2)
labels = iter(['Recording', 'Notes PDF', 'Board'])
rre(G, r'<button type="button" class="inline-flex min-h-\[36px\] items-center gap-1\.5 rounded-xl bg-white',
    lambda m: m.group(0).replace('<button type="button"',
                                 '<button type="button" aria-label="' + next(labels) + ' for ${l.code}: ${l.title}"', 1), 3)
esc_exprs(G, ['l.hwStatus', 'l.code', 'l.date', 'l.module', 'l.title', 'm.initials', 'm.name', 'm.role', 'm.email', 'm.color', 'm'])
rep(G, 'const renderGroup = (groupKey) => {', "const renderGroup = (groupKey) => {\n  if (!groupsData[groupKey]) return;", 1)
rep(G, '  const g = groupsData[activeGroupKey];', '  const g = groupsData[activeGroupKey];\n  if (!g) return;', 1)
rep(G, '  groupsData = await api.getGroups();\n', '', 1)
rre(G, r"(?m)^  renderGroup\('mg14'\);$", "  groupsData = await api.getGroups();\n  renderGroup('mg14');", 1)

M = 'js/features/mocks.js'
prepend(M, imp2)
esc_exprs(M, ['m.title', 'm.id', 'r.date', 'r.score', 'r.raw', 'data[subject].label'])
rep(M, "setTextContent('mocks-list-subtitle', `${KIND_LABEL[kind]} · ${list[0].questions} questions · ${list[0].minutes} min each`);",
    "setTextContent('mocks-list-subtitle', list[0] ? `${KIND_LABEL[kind]} · ${list[0].questions} questions · ${list[0].minutes} min each` : KIND_LABEL[kind]);", 1)

R = 'js/features/mentor/render.js'
prepend(R, imp3)
rep(R, 'data-seg-end="${e}" ${full ?',
    'data-seg-end="${e}" aria-label="Book ${fmtMin(s)}–${fmtMin(e)} with ${MENTORS[w.subjectKey].name}, ${day.dayLabel}" ${full ?', 1)
rep(R, 'data-cancel-session="${s.id}" class=',
    'data-cancel-session="${s.id}" aria-label="Cancel ${s.type} with ${s.mentor}, ${s.date} ${s.time}" class=', 1)
esc_exprs(R, ['s.id', 's.type', 's.mentor', 's.date', 's.time', 'w.id', 'day.dayLabel', 'w.windowTime'])
rep(R, '">Fully booked</p>', '">${w.blocks.length ? \'Fully booked\' : \'No open time\'}</p>', 1)

C = 'js/features/mentor/confirm.js'
prepend(C, imp3)
rep(C, 'data-confirm-session="${s.id}" class=',
    'data-confirm-session="${s.id}" aria-label="Confirm ${MENTORS[s.subjectKey].label} session with ${s.mentor}, ${s.date}" class=', 1)
esc_exprs(C, ['s.mentor', 's.date', 's.time', 's.id'])
rep(C, '  if (pending.length === 0) confirmDropdown.close();',
    "  if (pending.length === 0) {\n"
    "    // The button disappears, so move focus out of the closing menu\n"
    "    if (confirmWrapper?.contains(document.activeElement)) document.getElementById('header-title')?.focus();\n"
    "    confirmDropdown.close();\n  }", 1)

B = 'js/features/mentor/book-menu.js'
prepend(B, imp3)
rep(B, '`<option>${t}</option>`', '`<option>${esc(t)}</option>`', 1)
rep(B, 'your ${bookDraft.duration} min stay used in', 'your ${bookDraft.duration} min will stay used in', 1)

K = 'js/features/mentor/cancel-menu.js'
prepend(K, imp3)
esc_exprs(K, ['r'])
rep(K, 'I understand my ${session.duration} min stay used this week.', 'I understand my ${session.duration} min will stay used this week.', 1)
rep(K, "  document.getElementById('cancel-confirm').disabled = !(reasonOk && acked);",
    "  const ready = reasonOk && acked;\n"
    "  document.getElementById('cancel-confirm').disabled = !ready;\n"
    "  setTextContent('cancel-hint', ready ? '' : !reasonOk\n"
    "    ? (reason === 'Other' ? 'Describe your reason to continue.' : 'Choose a reason to continue.')\n"
    "    : 'Tick the box above to continue.');", 1)

D = 'js/core/dropdown.js'
rep(D, '  return { close };',
    "  // Tabbing out of the menu closes it\n"
    "  wrapper?.addEventListener('focusout', (e) => {\n"
    "    if (e.relatedTarget && !wrapper.contains(e.relatedTarget)) close();\n"
    "  });\n\n  return { close };", 1)

# ---------------------------------------------------------------- write out
changed = [p for p, t in texts.items() if t is not None and t != originals.get(p)]
for p in changed:
    if p in originals and (ROOT / p).exists():
        dest = BACKUP / p
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / p, dest)
    (ROOT / p).parent.mkdir(parents=True, exist_ok=True)
    (ROOT / p).write_text(texts[p], encoding='utf-8')

print(f'Updated {len(changed)} files (originals in {BACKUP}/):')
for p in sorted(changed):
    print('  ', p)
if failures:
    print(f'\n{len(failures)} patch(es) skipped (anchor text not found, file may have been edited):')
    for f in failures:
        print('  -', f)
    sys.exit(1)
print('\nAll patches applied.')
