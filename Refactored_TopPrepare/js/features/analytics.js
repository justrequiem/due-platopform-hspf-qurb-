import { esc } from '../core/escape.js';
import { api } from '../api/client.js';
import { setTextContent } from '../core/dom.js';
import { switchView } from '../core/navigation.js';

// Same subject colors as Smart Workbooks and Mock Simulator: math = blue, critical thinking = violet
const TONE = {
  math: {
    line: 'stroke-blue-600 dark:stroke-blue-400',
    solid: 'fill-blue-600 stroke-blue-600 dark:fill-blue-400 dark:stroke-blue-400',
    hollow: 'fill-white dark:fill-slate-900 stroke-blue-600 dark:stroke-blue-400',
    chip: 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300',
    bar: 'bg-blue-600 dark:bg-blue-500'
  },
  crit: {
    line: 'stroke-violet-600 dark:stroke-violet-400',
    solid: 'fill-violet-600 stroke-violet-600 dark:fill-violet-400 dark:stroke-violet-400',
    hollow: 'fill-white dark:fill-slate-900 stroke-violet-600 dark:stroke-violet-400',
    chip: 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300',
    bar: 'bg-violet-600 dark:bg-violet-500'
  }
};

const DAY = 864e5;
const EMPTY = 'rounded-2xl border border-dashed border-slate-400 dark:border-slate-600 py-6 px-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400';

const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const one = (n) => n.toFixed(1);
const trim = (n) => String(Number(n.toFixed(1)));
const ms = (iso) => Date.parse(`${iso}T00:00:00Z`);
const fmtDate = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const scoresOf = (points, kind) => points.filter((p) => p.kind === kind).map((p) => p.score);
const allPoints = (mocks) => Object.entries(mocks).flatMap(([key, s]) => s.points.map((p) => ({ ...p, key, label: s.label })));
const setBar = (id, done, goal) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.width = `${goal ? Math.min(100, Math.round((done / goal) * 100)) : 0}%`;
  el.setAttribute('aria-valuemax', String(goal));
  el.setAttribute('aria-valuenow', String(done));
};

/* ---------- Needs attention ---------- */
const URGENCY = {
  urgent: { label: 'Urgent', rank: 0, card: 'bg-rose-50 dark:bg-rose-950/40 ring-rose-300 dark:ring-rose-800', chip: 'bg-rose-700 text-white' },
  soon: { label: 'This week', rank: 1, card: 'bg-amber-50 dark:bg-amber-950/40 ring-amber-300 dark:ring-amber-800', chip: 'bg-amber-700 text-white' },
  review: { label: 'Review', rank: 2, card: 'bg-slate-50 dark:bg-slate-800/70 ring-slate-300 dark:ring-slate-700', chip: 'bg-slate-700 dark:bg-slate-600 text-white' }
};

const renderAttention = ({ activity, pacing, paceLimit, savedQuestions, mocks }) => {
  const items = [];
  Object.entries(pacing).forEach(([key, p]) => {
    if (p.slowestSeconds < paceLimit * 0.9) return;
    items.push({
      level: p.slowestSeconds > paceLimit ? 'urgent' : 'soon',
      title: `${p.slowestTag} is slow`,
      body: `${mocks[key].label}: ${p.slowestSeconds} s per question against ${paceLimit} s allowed.`,
      action: 'Practice in Mock Simulator', go: 'mocks'
    });
  });
  const oh = activity.officeHours;
  if (oh.done < oh.goal) {
    items.push({ level: 'soon', title: 'Book your office hour', body: `${oh.done} of ${oh.goal} 1-on-1 sessions done this week.`, action: 'Book session', go: 'book-mentor' });
  }
  if (savedQuestions.length) {
    items.push({ level: 'review', title: `${savedQuestions.length} saved questions`, body: 'Revisit the questions you bookmarked before your next mock.', action: 'Open Mock Simulator', go: 'mocks' });
  }
  const top = items.sort((a, b) => URGENCY[a.level].rank - URGENCY[b.level].rank).slice(0, 3);
  const list = document.getElementById('an-attention');
  if (!list) return;
  list.innerHTML = top.length === 0
    ? `<li class="md:col-span-3 ${EMPTY}">Nothing urgent. You are on track this week.</li>`
    : top.map((i) => {
      const u = URGENCY[i.level];
      return `
      <li class="flex flex-col rounded-2xl p-4 ring-1 ${u.card}">
        <span class="self-start rounded-md ${u.chip} px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">${u.label}</span>
        <p class="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">${esc(i.title)}</p>
        <p class="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">${esc(i.body)}</p>
        <button type="button" data-an-go="${esc(i.go)}" class="mt-auto self-start pt-3 text-xs font-extrabold text-blue-700 dark:text-blue-300 hover:underline">${esc(i.action)} →</button>
      </li>`;
    }).join('');
};

/* ---------- Score trajectory (x axis = date, tooltip on hover/focus) ---------- */
const W = 640, H = 300, L = 40, R = 16, T = 16, B = 36;
let dots = [];
let chartMax = 120;

const renderChart = ({ mocks, scoreMax }) => {
  const box = document.getElementById('an-chart');
  if (!box) return;
  const pts = allPoints(mocks);
  if (pts.length < 2) {
    box.innerHTML = `<p class="${EMPTY}">Complete two mocks to see your score trajectory.</p>`;
    return;
  }
  chartMax = scoreMax;
  const times = pts.map((p) => ms(p.iso));
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const x0 = L + 10, x1 = W - R - 10;
  const x = (t) => x0 + ((t - t0) / Math.max(t1 - t0, DAY)) * (x1 - x0);
  const y = (v) => T + (1 - v / scoreMax) * (H - T - B);

  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = Math.round(scoreMax * f);
    return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke-dasharray="3 4" class="stroke-slate-200 dark:stroke-slate-700"/>
      <text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" class="fill-slate-500 dark:fill-slate-400 font-semibold">${v}</text>`;
  }).join('');

  // One tick a week, starting at the first test
  let ticks = '';
  for (let t = t0; t <= t1; t += 7 * DAY) {
    ticks += `<line x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="${T}" y2="${H - B}" class="stroke-slate-100 dark:stroke-slate-800"/>
      <text x="${x(t).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" class="fill-slate-500 dark:fill-slate-400 font-semibold">${fmtDate(t)}</text>`;
  }

  dots = [];
  const series = Object.keys(mocks).map((k) => {
    const tone = TONE[k];
    const sorted = [...mocks[k].points].sort((a, b) => ms(a.iso) - ms(b.iso));
    const d = sorted.map((p, i) => `${i ? 'L' : 'M'}${x(ms(p.iso)).toFixed(1)},${y(p.score).toFixed(1)}`).join(' ');
    const marks = sorted.map((p) => {
      const cx = x(ms(p.iso)), cy = y(p.score);
      const i = dots.push({ p, cx, cy }) - 1;
      return `
      <g class="an-dot" data-dot="${i}" tabindex="0" role="img" style="cursor:pointer" aria-label="${esc(p.title)}: ${p.score} of ${scoreMax}, ${esc(fmtDate(ms(p.iso)))}">
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="14" fill="transparent" pointer-events="all"/>
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" stroke-width="2" class="${p.kind === 'full' ? tone.solid : tone.hollow}"/>
      </g>`;
    }).join('');
    return `<path d="${d}" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="${tone.line}"/>${marks}`;
  }).join('');

  // The svg is a picture; the list gives screen readers the same numbers
  const textList = Object.keys(mocks).map((k) => `
    <li>${esc(mocks[k].label)}: ${mocks[k].points.map((p) => `${esc(p.title)} ${p.score} of ${scoreMax} on ${esc(fmtDate(ms(p.iso)))}`).join(', ')}.</li>`).join('');

  box.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Line chart of mock scores out of ${scoreMax} by test date, for each subject" class="h-auto w-full">
      ${grid}${ticks}${series}
    </svg>
    <div id="an-tip" role="tooltip" hidden class="pointer-events-none absolute z-10 whitespace-nowrap rounded-xl bg-slate-900 dark:bg-slate-100 px-3 py-2 text-xs font-semibold text-white dark:text-slate-900 shadow-lg"></div>
    <ul class="sr-only">${textList}</ul>`;
};

const showTip = (g) => {
  const tip = document.getElementById('an-tip');
  const d = dots[Number(g.dataset.dot)];
  if (!tip || !d) return;
  const { p } = d;
  tip.innerHTML = `<p class="font-extrabold">${esc(p.title)}</p>
    <p class="tabular-nums">${esc(p.score)} / ${chartMax} · Raw ${esc(p.raw)} / ${esc(p.questions)}</p>
    <p class="opacity-75">${esc(fmtDate(ms(p.iso)))}</p>`;
  const top = (d.cy / H) * 100;
  tip.style.left = `${Math.min(86, Math.max(14, (d.cx / W) * 100))}%`;
  tip.style.top = `${top}%`;
  tip.style.transform = top < 30 ? 'translate(-50%, 16px)' : 'translate(-50%, calc(-100% - 12px))';
  tip.hidden = false;
};
const hideTip = () => { const tip = document.getElementById('an-tip'); if (tip) tip.hidden = true; };

/* ---------- Subject breakdown ---------- */
const renderBreakdown = ({ mocks, scoreMax, pacing, paceLimit }) => {
  const box = document.getElementById('an-breakdown');
  if (!box) return;
  box.innerHTML = Object.entries(mocks).map(([key, s]) => {
    const tone = TONE[key];
    const full = scoresOf(s.points, 'full');
    const pre = scoresOf(s.points, 'pre');
    const fullAvg = full.length ? avg(full) : null;
    const preAvg = pre.length ? avg(pre) : null;
    const delta = fullAvg !== null && preAvg !== null ? fullAvg - preAvg : null;
    const pct = fullAvg === null ? 0 : Math.round((fullAvg / scoreMax) * 100);
    const pace = pacing[key];
    const paceOver = pace.slowestSeconds > paceLimit;
    const stat = (label, value, sub = '') => `
      <div class="rounded-xl bg-white dark:bg-slate-900 p-3 ring-1 ring-slate-200 dark:ring-slate-700">
        <dt class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${label}</dt>
        <dd class="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">${value}${sub ? `<span class="ml-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">${sub}</span>` : ''}</dd>
      </div>`;
    return `
      <article class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 ring-1 ring-slate-300 dark:ring-slate-700">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="rounded-md ${tone.chip} px-2 py-0.5 text-xs font-extrabold">${esc(s.label)}</span>
          <span class="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">${full.length} of ${s.fullTotal} full mocks</span>
        </div>
        <div class="mt-3 flex flex-wrap items-end justify-between gap-2">
          <p class="tabular-nums"><span class="sr-only">Full mock average: </span><span class="text-3xl font-black text-slate-900 dark:text-white">${fullAvg === null ? '–' : one(fullAvg)}</span><span class="ml-1 text-xs font-bold text-slate-500 dark:text-slate-400">/ ${scoreMax}</span></p>
          ${delta === null ? '' : `<span class="rounded-full ${delta >= 0 ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300'} px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums">${delta >= 0 ? '+' : '−'}${one(Math.abs(delta))} vs pre-mocks</span>`}
        </div>
        <div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div role="progressbar" aria-label="${esc(s.label)} full mock average" aria-valuemin="0" aria-valuemax="${scoreMax}" aria-valuenow="${fullAvg === null ? 0 : Math.round(fullAvg)}" class="h-full rounded-full ${tone.bar}" style="width:${pct}%"></div>
        </div>
        <dl class="mt-3 grid grid-cols-2 gap-2.5">
          ${stat('Best full mock', full.length ? Math.max(...full) : '–')}
          ${stat('Pre-mock average', pre.length ? one(avg(pre)) : '–', pre.length ? `${Math.min(...pre)}–${Math.max(...pre)}` : '')}
        </dl>
        <div class="mt-3 rounded-xl bg-white dark:bg-slate-900 p-3 ring-1 ring-slate-200 dark:ring-slate-700">
          <div class="flex items-center justify-between text-xs font-bold">
            <span class="text-slate-600 dark:text-slate-300">Time per question</span>
            <span class="tabular-nums text-slate-900 dark:text-white">${pace.perQuestion} s <span class="font-semibold text-slate-500 dark:text-slate-400">of ${paceLimit} s</span></span>
          </div>
          <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div role="progressbar" aria-label="${esc(s.label)} time per question" aria-valuemin="0" aria-valuemax="${paceLimit}" aria-valuenow="${pace.perQuestion}" aria-valuetext="${pace.perQuestion} seconds of ${paceLimit} allowed" class="h-full rounded-full ${tone.bar}" style="width:${Math.min(100, Math.round((pace.perQuestion / paceLimit) * 100))}%"></div>
          </div>
          <p class="mt-2 text-xs text-slate-600 dark:text-slate-300">Slowest topic: <strong class="font-bold text-slate-900 dark:text-white">${esc(pace.slowestTag)}</strong> <span class="font-bold tabular-nums ${paceOver ? 'text-rose-700 dark:text-rose-300' : 'text-slate-500 dark:text-slate-400'}">${pace.slowestSeconds} s${paceOver ? ' · over limit' : ''}</span></p>
        </div>
      </article>`;
  }).join('');
};

/* ---------- Recent history + saved questions ---------- */
const renderHistory = ({ mocks, scoreMax }) => {
  const all = allPoints(mocks);
  const rows = all.sort((a, b) => ms(b.iso) - ms(a.iso)).slice(0, 6);
  setTextContent('an-recent-sub', `Latest ${rows.length} of ${all.length} tests`);
  const list = document.getElementById('an-recent');
  if (!list) return;
  list.innerHTML = rows.length === 0 ? `<li class="${EMPTY}">No tests taken yet.</li>` : rows.map((p) => `
    <li class="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 ring-1 ring-slate-300 dark:ring-slate-700">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="rounded-md ${TONE[p.key].chip} px-2 py-0.5 text-[11px] font-extrabold">${esc(p.label)}</span>
          <span class="rounded-md bg-slate-200/70 dark:bg-slate-700 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">${p.kind === 'full' ? 'Full mock' : 'Pre-mock'}</span>
        </div>
        <p class="mt-1 truncate text-sm font-extrabold text-slate-900 dark:text-white">${esc(p.title)}</p>
        <p class="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">${esc(fmtDate(ms(p.iso)))} · Raw ${esc(p.raw)} / ${esc(p.questions)}</p>
      </div>
      <p class="shrink-0 tabular-nums"><span class="sr-only">Score: </span><span class="text-xl font-black text-slate-900 dark:text-white">${esc(p.score)}</span><span class="ml-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">/ ${scoreMax}</span></p>
    </li>`).join('');
};

const renderSaved = ({ savedQuestions, mocks }) => {
  setTextContent('an-saved-count', String(savedQuestions.length));
  const list = document.getElementById('an-saved');
  if (!list) return;
  const rows = [...savedQuestions].sort((a, b) => ms(b.savedOn) - ms(a.savedOn)).slice(0, 4);
  list.innerHTML = rows.length === 0 ? `<li class="${EMPTY}">No saved questions yet.</li>` : rows.map((q) => `
    <li class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 ring-1 ring-slate-300 dark:ring-slate-700">
      <div class="flex items-center justify-between gap-2">
        <span class="rounded-md ${TONE[q.subjectKey].chip} px-2 py-0.5 text-[11px] font-extrabold">${esc(mocks[q.subjectKey].label)}</span>
        <span class="text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">Saved ${esc(fmtDate(ms(q.savedOn)))}</span>
      </div>
      <p class="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white">${esc(q.topic)}</p>
      <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">${esc(q.source)}</p>
    </li>`).join('');
};

/* ---------- Attendance ---------- */
const renderAttendance = ({ attendance }) => {
  const rows = Object.values(attendance);
  const present = rows.reduce((sum, a) => sum + a.present, 0);
  const total = rows.reduce((sum, a) => sum + a.total, 0);
  setTextContent('an-attendance-pct', total ? `${Math.round((present / total) * 100)}%` : '–');
  setTextContent('an-attendance-sub', `${present} of ${total} live classes attended`);
  setTextContent('an-present', String(present));
  setTextContent('an-absent', String(total - present));
  const list = document.getElementById('an-attendance-list');
  if (!list) return;
  list.innerHTML = rows.map((a) => `
    <li>
      <div class="flex items-center justify-between gap-2 text-xs font-bold">
        <span class="truncate text-slate-700 dark:text-slate-200">${esc(a.label)}</span>
        <span class="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">${a.present} / ${a.total}</span>
      </div>
      <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div role="progressbar" aria-label="${esc(a.label)} attendance" aria-valuemin="0" aria-valuemax="${a.total}" aria-valuenow="${a.present}" class="h-full rounded-full bg-emerald-500" style="width:${a.total ? Math.round((a.present / a.total) * 100) : 0}%"></div>
      </div>
    </li>`).join('');
};

/* ---------- Global leaderboard (the dashboard script only renders the group one) ---------- */
let lb = null;
let lbTab = 'total';
const GTAB_ON = 'global-lb-tab min-h-[34px] rounded-lg text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all';
const GTAB_OFF = 'global-lb-tab min-h-[34px] rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all';
const rankCls = (r) => (r === 1 ? 'bg-amber-400 text-slate-950'
  : r === 2 ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
    : r === 3 ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
      : 'text-slate-500 dark:text-slate-400');

const renderGlobal = () => {
  const list = document.getElementById('global-leaderboard-list');
  if (!list || !lb) return;
  list.innerHTML = lb.global[lbTab].map((item) => `
    <li class="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${item.you ? 'bg-blue-50/90 dark:bg-blue-950/50 ring-1 ring-blue-200 dark:ring-blue-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}">
      <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full ${rankCls(item.rank)} text-xs font-extrabold tabular-nums">${item.rank}</span>
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm ${item.you ? 'font-extrabold text-blue-950 dark:text-blue-100' : 'font-bold text-slate-800 dark:text-slate-100'}">${esc(item.name)} ${item.you ? '<span class="ml-1 text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">(You)</span>' : ''}</p>
        <p class="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">${esc(item.meta)}</p>
      </div>
      <span class="shrink-0 text-sm font-black ${item.you ? 'text-blue-950 dark:text-white' : 'text-slate-800 dark:text-slate-200'} tabular-nums">${esc(item.val)}</span>
    </li>`).join('');
};

/* ---------- Init ---------- */
export async function initAnalytics() {
  const chart = document.getElementById('an-chart');
  if (chart) chart.textContent = 'Loading…';

  // Buttons are re-rendered, so one delegated listener handles every "go to view" action
  document.getElementById('view-analytics')?.addEventListener('click', (e) => {
    const go = e.target.closest('[data-an-go]');
    if (go) switchView(go.dataset.anGo);
  });
  if (chart) {
    ['mouseover', 'focusin'].forEach((ev) => chart.addEventListener(ev, (e) => { const g = e.target.closest?.('.an-dot'); if (g) showTip(g); }));
    ['mouseout', 'focusout'].forEach((ev) => chart.addEventListener(ev, (e) => { if (e.target.closest?.('.an-dot')) hideTip(); }));
    chart.addEventListener('click', (e) => { const g = e.target.closest?.('.an-dot'); if (g) showTip(g); }); // touch
    chart.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  }
  document.querySelectorAll('.global-lb-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      lbTab = tab.dataset.globalTab;
      document.querySelectorAll('.global-lb-tab').forEach((t) => {
        const on = t.dataset.globalTab === lbTab;
        t.setAttribute('aria-pressed', String(on));
        t.className = on ? GTAB_ON : GTAB_OFF;
      });
      renderGlobal();
    });
  });
  api.getLeaderboard().then((d) => { lb = d; renderGlobal(); }).catch(() => {
    const list = document.getElementById('global-leaderboard-list');
    if (list) list.innerHTML = `<li class="${EMPTY}">Leaderboard could not be loaded.</li>`;
  });

  const data = await api.getAnalytics();
  const { activity, mocks, scoreMax } = data;
  const keys = Object.keys(mocks);
  const pts = allPoints(mocks);
  const overall = keys.reduce((sum, k) => { const f = scoresOf(mocks[k].points, 'full'); return sum + (f.length ? avg(f) : 0); }, 0);

  setTextContent('an-overall-avg', trim(overall));
  setTextContent('an-overall-max', String(scoreMax * keys.length));
  setTextContent('an-accuracy', `${data.accuracy}%`);
  setTextContent('an-tests-taken', String(pts.length));
  setTextContent('an-tests-sub', `${pts.filter((p) => p.kind === 'full').length} full · ${pts.filter((p) => p.kind === 'pre').length} pre-mocks`);
  setTextContent('an-streak', String(data.streakDays));
  setTextContent('an-stat-minutes', String(activity.platformMinutes));
  setTextContent('an-stat-drills', `${activity.drills.done} / ${activity.drills.goal}`);
  setTextContent('an-stat-oh', `${activity.officeHours.done} / ${activity.officeHours.goal}`);
  setBar('an-bar-drills', activity.drills.done, activity.drills.goal);
  setBar('an-bar-oh', activity.officeHours.done, activity.officeHours.goal);

  renderAttention(data);
  renderChart(data);
  renderBreakdown(data);
  renderHistory(data);
  renderSaved(data);
  renderAttendance(data);
}
