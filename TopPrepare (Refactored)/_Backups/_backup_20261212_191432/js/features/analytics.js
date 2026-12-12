import { esc } from '../core/escape.js';
import { api } from '../api/client.js';
import { setTextContent } from '../core/dom.js';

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

const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const one = (n) => n.toFixed(1);
const scores = (points, kind) => points.filter((p) => p.kind === kind).map((p) => p.score);

const W = 640, H = 300, L = 40, R = 16, T = 16, B = 36;

const renderChart = ({ mocks, scoreMax }) => {
  const box = document.getElementById('an-chart');
  if (!box) return;
  const keys = Object.keys(mocks);
  const n = Math.max(...keys.map((k) => mocks[k].points.length));
  if (n < 2) {
    box.innerHTML = '<p class="rounded-2xl border border-dashed border-slate-400 dark:border-slate-600 py-8 px-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">Complete two mocks to see your score trajectory.</p>';
    return;
  }

  const x = (i) => L + (i * (W - L - R)) / (n - 1);
  const y = (v) => T + (1 - v / scoreMax) * (H - T - B);

  // shortcut: both subjects share one x axis (same order of pre-mocks, then full mocks); upgrade if the sequences ever differ
  let pre = 0, full = 0;
  const labels = mocks[keys[0]].points.map((p) => (p.kind === 'pre' ? `Pre ${++pre}` : `Full ${++full}`));
  const firstFull = mocks[keys[0]].points.findIndex((p) => p.kind === 'full');

  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = Math.round(scoreMax * f);
    return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke-dasharray="3 4" class="stroke-slate-200 dark:stroke-slate-700"/>
      <text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" class="fill-slate-500 dark:fill-slate-400 font-semibold">${v}</text>`;
  }).join('');

  const mid = firstFull > 0 ? (x(firstFull - 1) + x(firstFull)) / 2 : null;
  const divider = mid === null ? '' : `<line x1="${mid}" x2="${mid}" y1="${T}" y2="${H - B}" stroke-dasharray="2 4" class="stroke-slate-300 dark:stroke-slate-600"/>`;

  const xLabels = labels.map((t, i) => `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" font-size="11" class="fill-slate-500 dark:fill-slate-400 font-semibold">${t}</text>`).join('');

  const series = keys.map((k) => {
    const tone = TONE[k];
    const pts = mocks[k].points;
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`).join(' ');
    const dots = pts.map((p, i) => `
      <circle cx="${x(i).toFixed(1)}" cy="${y(p.score).toFixed(1)}" r="4.5" stroke-width="2" class="${p.kind === 'full' ? tone.solid : tone.hollow}">
        <title>${esc(p.title)}: ${p.score} / ${scoreMax} · ${esc(p.date)}</title>
      </circle>`).join('');
    return `<path d="${d}" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="${tone.line}"/>${dots}`;
  }).join('');

  // The svg is a picture; the list gives screen readers the same numbers
  const textList = keys.map((k) => `
    <li>${esc(mocks[k].label)}: ${mocks[k].points.map((p) => `${esc(p.title)} ${p.score} of ${scoreMax}`).join(', ')}.</li>`).join('');

  box.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of mock scores out of ${scoreMax}, pre-mocks then full mocks, for each subject" class="h-auto w-full">
      ${grid}${divider}${xLabels}${series}
    </svg>
    <ul class="sr-only">${textList}</ul>`;
};

const renderBreakdown = ({ mocks, scoreMax }) => {
  const box = document.getElementById('an-breakdown');
  if (!box) return;
  box.innerHTML = Object.entries(mocks).map(([key, s]) => {
    const tone = TONE[key];
    const fullScores = scores(s.points, 'full');
    const preScores = scores(s.points, 'pre');
    const fullAvg = fullScores.length ? avg(fullScores) : null;
    const pct = fullAvg === null ? 0 : Math.round((fullAvg / scoreMax) * 100);
    return `
      <article class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 ring-1 ring-slate-300 dark:ring-slate-700">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="rounded-md ${tone.chip} px-2 py-0.5 text-xs font-extrabold">${esc(s.label)}</span>
          <span class="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">${fullScores.length} of ${s.fullTotal} full mocks</span>
        </div>
        <p class="mt-3 tabular-nums"><span class="sr-only">Full mock average: </span><span class="text-3xl font-black text-slate-900 dark:text-white">${fullAvg === null ? '–' : one(fullAvg)}</span><span class="ml-1 text-xs font-bold text-slate-500 dark:text-slate-400">/ ${scoreMax}</span></p>
        <div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div role="progressbar" aria-label="${esc(s.label)} full mock average" aria-valuemin="0" aria-valuemax="${scoreMax}" aria-valuenow="${fullAvg === null ? 0 : Math.round(fullAvg)}" class="h-full rounded-full ${tone.bar}" style="width:${pct}%"></div>
        </div>
        <dl class="mt-3 grid grid-cols-2 gap-3 text-xs">
          <div>
            <dt class="font-semibold text-slate-500 dark:text-slate-400">Best full mock</dt>
            <dd class="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">${fullScores.length ? Math.max(...fullScores) : '–'}</dd>
          </div>
          <div>
            <dt class="font-semibold text-slate-500 dark:text-slate-400">Pre-mock average</dt>
            <dd class="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">${preScores.length ? one(avg(preScores)) : '–'}
              ${preScores.length ? `<span class="ml-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">range ${Math.min(...preScores)}–${Math.max(...preScores)}</span>` : ''}</dd>
          </div>
        </dl>
      </article>`;
  }).join('');
};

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
    </li>
  `).join('');
};

export async function initAnalytics() {
  const chart = document.getElementById('an-chart');
  if (chart) chart.textContent = 'Loading…';

  const data = await api.getAnalytics();
  const { activity } = data;
  setTextContent('an-stat-minutes', String(activity.platformMinutes));
  setTextContent('an-stat-drills', `${activity.drills.done} / ${activity.drills.goal}`);
  setTextContent('an-stat-oh', `${activity.officeHours.done} / ${activity.officeHours.goal}`);
  setTextContent('an-accuracy', `${data.accuracy}%`);
  setTextContent('an-pace', `${data.pace} s`);
  setTextContent('an-streak', String(data.streakDays));

  renderChart(data);
  renderBreakdown(data);
  renderAttendance(data);
}