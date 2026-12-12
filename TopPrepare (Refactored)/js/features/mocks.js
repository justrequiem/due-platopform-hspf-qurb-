import { esc } from '../core/escape.js';
import { api } from '../api/client.js';
import { showToast } from '../core/toast.js';
import { setTextContent } from '../core/dom.js';

const TAB = 'inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[34px] rounded-lg px-3 text-xs transition-all';
const TAB_ON = `${TAB} font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs`;
const TAB_ON_PRIMARY = `${TAB} font-extrabold bg-blue-600 text-white shadow-xs`;
const TAB_OFF = `${TAB} font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white`;

const BTN = 'inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition-colors';
const BTN_PRIMARY = `${BTN} bg-blue-600 text-white hover:bg-blue-700`;
const BTN_SECONDARY = `${BTN} bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 ring-1 ring-slate-300 dark:ring-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700`;
const DISABLED = ' disabled:cursor-not-allowed disabled:opacity-50';

const BOX = 'bg-slate-50 dark:bg-slate-800/70 ring-slate-300 dark:ring-slate-700';
const BOX_NEXT = 'bg-blue-50 dark:bg-blue-950/40 ring-blue-300 dark:ring-blue-800';

// Same subject colors as Smart Workbooks: math = blue, critical thinking = violet
const SUBJECT_TONE = {
  math: 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300',
  crit: 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300'
};
const KIND_LABEL = { full: 'Full Mocks', pre: 'Pre-Mocks' };

const icon = (id) => `<svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#${id}"/></svg>`;

let data = {};
let subject = 'math';
let kind = 'full';
let layout = 'grid';

const findMock = (id) => Object.values(data).flatMap((s) => [...s.full, ...s.pre]).find((m) => m.id === id);

// A Critical Thinking full mock opens only after the Math full mock with the same number is done.
// Returns the Math mock that is still in the way, or null. The server must enforce the same rule.
const lockedBy = (m) => {
  if (!m.id.startsWith('crit-full-') || m.result) return null;
  const math = findMock(m.id.replace('crit', 'math'));
  return math && !math.result ? math : null;
};

const syncTabs = (selector, key, active, onClass, attr = 'aria-selected') => {
  document.querySelectorAll(selector).forEach((el) => {
    const on = el.dataset[key] === active;
    el.setAttribute(attr, String(on));
    el.className = on ? onClass : TAB_OFF;
  });
};

// The dashboard's CT task (Today's Study Plan) follows the same lock
const syncPlan = () => {
  const crit = findMock('crit-full-04');
  const locked = Boolean(crit && lockedBy(crit));
  const btn = document.getElementById('plan-crit-start');
  if (btn) { btn.disabled = locked; btn.textContent = locked ? 'Locked' : 'Start'; }
  const note = document.getElementById('plan-crit-lock');
  if (note) note.hidden = !locked;
};

const statusChip = (m, isNext, blocker) => {
  const base = 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold';
  if (m.result) return `<span class="${base} bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">${icon('ic-check-circle')}Completed</span>`;
  if (blocker) return `<span class="${base} bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300">Locked</span>`;
  if (isNext) return `<span class="${base} bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 ring-1 ring-blue-200 dark:ring-blue-800">Up next</span>`;
  return `<span class="${base} bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Not started</span>`;
};

const card = (m, isNext) => {
  const r = m.result;
  const blocker = lockedBy(m);
  const noteId = `lock-${m.id}`;
  const isList = layout === 'list';
  const grow = isList ? '' : ' flex-1';
  const action = (name, label, ico, cls, locked = false) =>
    `<button type="button" data-mock-action="${name}" data-mock-id="${esc(m.id)}" aria-label="${label} ${esc(m.title)}"${locked ? ` disabled aria-describedby="${noteId}"` : ''} class="${cls}${grow}${locked ? DISABLED : ''}">${icon(ico)}${label}</button>`;

  const actions = r
    ? action('review', 'Review', 'ic-bar-chart', BTN_SECONDARY) + action('retake', 'Retake', 'ic-rotate-ccw', BTN_SECONDARY)
    : action('start', 'Start', 'ic-play-circle', isNext && !blocker ? BTN_PRIMARY : BTN_SECONDARY, Boolean(blocker));

  const score = r ? `
    <div class="mt-3 ${isList ? 'sm:mt-0 sm:text-right' : ''}">
      <p class="tabular-nums"><span class="sr-only">Score: </span><span class="text-3xl font-black text-slate-900 dark:text-white">${esc(r.score)}</span><span class="ml-1 text-xs font-bold text-slate-500 dark:text-slate-400">/ ${data[subject].scoreMax}</span></p>
      <p class="mt-0.5 text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">Raw ${esc(r.raw)} / ${m.questions} · ${esc(r.date)}</p>
    </div>` : '';

  const lockNote = blocker
    ? `<p id="${noteId}" class="mt-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">Finish ${esc(blocker.title)} first.</p>`
    : '';

  return `
    <article class="rounded-2xl p-4 ring-1 ${!r && isNext && !blocker ? BOX_NEXT : BOX} ${isList ? 'flex flex-col sm:flex-row sm:items-center sm:justify-between sm:gap-6' : 'flex flex-col'}">
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-md ${SUBJECT_TONE[subject]} px-2 py-0.5 text-xs font-extrabold">${esc(data[subject].label)}</span>
          ${statusChip(m, isNext, blocker)}
        </div>
        <h3 class="mt-2.5 text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">${esc(m.title)}</h3>
        <p class="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">${icon('ic-clock')}${m.minutes} min · ${m.questions} questions</p>
        ${lockNote}
      </div>
      ${score}
      <div class="${isList ? 'mt-4 flex gap-2 sm:mt-0 sm:shrink-0' : 'mt-auto flex gap-2 pt-4'}">${actions}</div>
    </article>`;
};

const render = () => {
  const s = data[subject];
  if (!s) return; // data not loaded yet
  syncPlan();
  const list = s[kind];
  const next = list.find((m) => !m.result);

  syncTabs('[data-mock-subject]', 'mockSubject', subject, TAB_ON);
  syncTabs('[data-mock-kind]', 'mockKind', kind, TAB_ON_PRIMARY);
  syncTabs('[data-mock-layout]', 'mockLayout', layout, TAB_ON, 'aria-pressed');
  document.querySelectorAll('[data-mock-kind]').forEach((el) => {
    el.textContent = `${KIND_LABEL[el.dataset.mockKind]} (${s[el.dataset.mockKind].length})`;
  });

  // Hero always summarises the full mocks of the selected subject
  const done = s.full.filter((m) => m.result);
  const heroNext = s.full.find((m) => !m.result);
  const heroBlocker = heroNext && lockedBy(heroNext);
  const scores = done.map((m) => m.result.score);
  const avg = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '–';
  const best = scores.length ? String(Math.max(...scores)) : '–';
  const startBtn = document.getElementById('mocks-hero-start');
  if (startBtn) {
    startBtn.hidden = !heroNext;
    startBtn.disabled = Boolean(heroBlocker);
    startBtn.dataset.mockId = heroNext?.id ?? '';
  }
  const heroNote = document.getElementById('mocks-hero-note');
  if (heroNote) {
    heroNote.hidden = !heroBlocker;
    heroNote.textContent = heroBlocker ? `Finish ${heroBlocker.title} first to unlock this exam.` : '';
  }
  setTextContent('mocks-hero-title', heroNext ? `Up next: ${heroNext.title}` : 'All full mocks completed');
  setTextContent('mocks-stat-done', String(done.length));
  setTextContent('mocks-stat-done-sub', `of ${s.full.length} full mocks`);
  setTextContent('mocks-stat-avg', avg);
  setTextContent('mocks-stat-best', best);
  setTextContent('mocks-stat-avg-sub', `out of ${s.scoreMax}`);
  setTextContent('mocks-stat-best-sub', `out of ${s.scoreMax}`);

  setTextContent('mocks-list-subtitle', list[0] ? `${KIND_LABEL[kind]} · ${list[0].questions} questions · ${list[0].minutes} min each` : KIND_LABEL[kind]);
  const listEl = document.getElementById('mocks-list');
  if (!listEl) return;
  listEl.className = layout === 'grid' ? 'mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3' : 'mt-4 space-y-3';
  listEl.innerHTML = list.map((m) => card(m, m === next)).join('');
};

export async function initMocks() {
  // Dashboard shortcuts (e.g. the Math and CT mock tasks) open this view on the right subject
  document.addEventListener('click', (e) => {
    const jump = e.target.closest('[data-mock-jump]');
    if (!jump) return;
    subject = jump.dataset.mockJump;
    kind = 'full';
    render();
  });

  document.getElementById('view-mocks')?.addEventListener('click', (e) => {
    const el = e.target.closest('[data-mock-subject], [data-mock-kind], [data-mock-layout], [data-mock-action]');
    if (!el) return;
    const { mockSubject, mockKind, mockLayout, mockAction, mockId } = el.dataset;
    if (mockSubject) subject = mockSubject;
    else if (mockKind) kind = mockKind;
    else if (mockLayout) layout = mockLayout;
    else if (mockAction) {
      // shortcut: the exam player, answer review and retakes have no backend yet, so this only confirms the tap
      const m = findMock(mockId);
      if (m) showToast(`${esc(m.title)}: the exam player isn't connected yet.`);
      return;
    }
    render();
  });

  data = await api.getMocks();
  render();
}