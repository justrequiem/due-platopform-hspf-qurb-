#!/usr/bin/env python3
"""
TopPrepare: Analytics redesign patcher.
Run:      python apply_analytics_tweaks.py [project_folder]
Undo:     python apply_analytics_tweaks.py --restore [project_folder]
Edits index.html, js/features/analytics.js, js/data/analytics.js,
js/api/mock.js, API.md. Backs up first, aborts without writing if any anchor is missing.
"""
import re
import sys
import shutil
import datetime
from pathlib import Path

# ----------------------------------------------------------------------------
# Config
# ----------------------------------------------------------------------------
# Big hero cards to REMOVE entirely (aria-label of the <section>). All others become gradient.
REMOVE_HEROES = ['Workbooks progress summary']

GRADIENT = ('bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-700 '
            'dark:from-blue-900 dark:via-indigo-900 dark:to-violet-900')

# Lighter text shades so copy stays readable on the gradient
HERO_TEXT_MAP = [
    ('text-sky-300', 'text-sky-100'), ('text-sky-400', 'text-sky-100'),
    ('text-blue-300', 'text-blue-100'), ('text-blue-400', 'text-blue-200'),
    ('text-purple-300', 'text-purple-100'), ('text-emerald-400', 'text-emerald-300'),
    ('text-orange-400', 'text-orange-300'),
    ('text-slate-300', 'text-white/90'), ('text-slate-400', 'text-white/75'),
]

FILES = ['index.html', 'js/features/analytics.js', 'js/data/analytics.js', 'js/api/mock.js', 'API.md']

# ----------------------------------------------------------------------------
# New analytics view (replaces <div id="view-analytics"> ... </div>)
# ----------------------------------------------------------------------------
CARD = 'rounded-3xl bg-white dark:bg-slate-900 p-6 shadow-sm ring-1 ring-slate-900/10 dark:ring-slate-700'
H2 = 'mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400'
BAR_ROW = 'mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800'


def kpi(icon, tone, label, value_html):
    return f'''
        <article class="flex items-center gap-3.5 rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-sm ring-1 ring-slate-900/10 dark:ring-slate-700">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl {tone}">
            <svg class="icon" aria-hidden="true"><use href="icons.svg#{icon}"/></svg>
          </span>
          <div class="min-w-0">
            <p class="text-xs font-bold text-slate-500 dark:text-slate-400">{label}</p>
            {value_html}
          </div>
        </article>'''


NEW_VIEW = f'''<div id="view-analytics" class="view-panel" hidden>

        <!-- 1 · NEEDS ATTENTION (most urgent first) -->
        <section aria-labelledby="an-attention-heading" class="animate-stagger-1 mb-8">
          <h2 id="an-attention-heading" class="{H2}">Needs attention</h2>
          <ul id="an-attention" class="grid grid-cols-1 gap-3 md:grid-cols-3"></ul>
        </section>

        <!-- 2 · PERFORMANCE -->
        <section aria-labelledby="an-perf-heading" class="animate-stagger-2 mb-8">
          <h2 id="an-perf-heading" class="{H2}">Performance</h2>
          <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">{kpi('ic-trophy', 'bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300', 'Overall average', '<p class="text-2xl font-black tabular-nums text-slate-900 dark:text-white"><span id="an-overall-avg">–</span> <span class="text-xs font-bold text-slate-500 dark:text-slate-400">/ <span id="an-overall-max">240</span></span></p>')}{kpi('ic-crosshair', 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300', 'Accuracy', '<p id="an-accuracy" class="text-2xl font-black tabular-nums text-slate-900 dark:text-white">–</p>')}{kpi('ic-file-check', 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300', 'Tests taken', '<p class="text-2xl font-black tabular-nums text-slate-900 dark:text-white"><span id="an-tests-taken">–</span></p><p id="an-tests-sub" class="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums"></p>')}{kpi('ic-flame', 'bg-orange-50 dark:bg-orange-950 text-orange-600 dark:text-orange-400', 'Study streak', '<p class="text-2xl font-black tabular-nums text-slate-900 dark:text-white"><span id="an-streak">–</span> <span class="text-xs font-bold text-slate-500 dark:text-slate-400">days</span></p>')}
          </div>

          <div class="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <section aria-labelledby="trajectory-heading" class="min-w-0 lg:col-span-7 {CARD}">
              <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-4">
                <div>
                  <h3 id="trajectory-heading" class="text-lg font-extrabold text-slate-900 dark:text-white">Score trajectory</h3>
                  <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Scores out of 120 by test date. Hollow dots are pre-mocks. Hover or focus a dot for details.</p>
                </div>
                <div class="flex items-center gap-4 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-blue-600 dark:bg-blue-400" aria-hidden="true"></span>Math</span>
                  <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-violet-600 dark:bg-violet-400" aria-hidden="true"></span>Critical Thinking</span>
                </div>
              </div>
              <div id="an-chart" class="relative mt-4"></div>
            </section>

            <section aria-labelledby="breakdown-heading" class="min-w-0 lg:col-span-5 {CARD}">
              <h3 id="breakdown-heading" class="text-lg font-extrabold text-slate-900 dark:text-white">Subject breakdown</h3>
              <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Full mock results, growth since pre-mocks and time per question</p>
              <div id="an-breakdown" class="mt-4 space-y-3"></div>
            </section>
          </div>
        </section>

        <!-- 3 · STUDY HABITS -->
        <section aria-labelledby="an-habits-heading" class="animate-stagger-3 mb-8">
          <h2 id="an-habits-heading" class="{H2}">Study habits</h2>
          <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section aria-labelledby="week-heading" class="{CARD}">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <h3 id="week-heading" class="text-lg font-extrabold text-slate-900 dark:text-white">This week</h3>
                  <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Time on platform and weekly goals</p>
                </div>
                <p class="text-right text-2xl font-black tabular-nums text-blue-700 dark:text-blue-300"><span id="an-stat-minutes">–</span> <span class="text-xs font-bold text-slate-500 dark:text-slate-400">min</span></p>
              </div>
              <div class="mt-5 space-y-4">
                <div>
                  <div class="flex justify-between text-xs font-bold"><span class="text-slate-600 dark:text-slate-300">Daily drills</span><span id="an-stat-drills" class="tabular-nums text-slate-700 dark:text-slate-200">–</span></div>
                  <div class="{BAR_ROW}"><div id="an-bar-drills" role="progressbar" aria-label="Daily drills this week" aria-valuemin="0" aria-valuemax="7" aria-valuenow="0" class="h-full rounded-full bg-emerald-500" style="width:0%"></div></div>
                </div>
                <div>
                  <div class="flex justify-between text-xs font-bold"><span class="text-slate-600 dark:text-slate-300">1-on-1 office hours</span><span id="an-stat-oh" class="tabular-nums text-slate-700 dark:text-slate-200">–</span></div>
                  <div class="{BAR_ROW}"><div id="an-bar-oh" role="progressbar" aria-label="Office hours this week" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0" class="h-full rounded-full bg-blue-600" style="width:0%"></div></div>
                  <button type="button" data-an-go="book-mentor" class="mt-2 text-xs font-extrabold text-blue-700 dark:text-blue-300 hover:underline">Book session →</button>
                </div>
              </div>
            </section>

            <section aria-labelledby="attendance-heading" class="{CARD}">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <h3 id="attendance-heading" class="text-lg font-extrabold text-slate-900 dark:text-white">Live class attendance</h3>
                  <p id="an-attendance-sub" class="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums"></p>
                </div>
                <span id="an-attendance-pct" class="rounded-full bg-emerald-50 dark:bg-emerald-950 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">–</span>
              </div>
              <ul id="an-attendance-list" class="mt-4 space-y-4"></ul>
              <dl class="mt-5 grid grid-cols-2 gap-2.5 text-center">
                <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-2 py-2.5 ring-1 ring-slate-300 dark:ring-slate-700">
                  <dd id="an-present" class="text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300">–</dd>
                  <dt class="text-xs font-semibold text-slate-500 dark:text-slate-400">Present</dt>
                </div>
                <div class="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-2 py-2.5 ring-1 ring-slate-300 dark:ring-slate-700">
                  <dd id="an-absent" class="text-lg font-black tabular-nums text-rose-700 dark:text-rose-300">–</dd>
                  <dt class="text-xs font-semibold text-slate-500 dark:text-slate-400">Absent</dt>
                </div>
              </dl>
            </section>
          </div>
        </section>

        <!-- 4 · PRACTICE HISTORY -->
        <section aria-labelledby="an-history-heading" class="mb-8">
          <h2 id="an-history-heading" class="{H2}">Practice history</h2>
          <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <section aria-labelledby="recent-heading" class="min-w-0 lg:col-span-7 {CARD}">
              <h3 id="recent-heading" class="text-lg font-extrabold text-slate-900 dark:text-white">Recent test history</h3>
              <p id="an-recent-sub" class="text-xs font-medium text-slate-500 dark:text-slate-400"></p>
              <ol id="an-recent" class="mt-4 space-y-2"></ol>
            </section>
            <section aria-labelledby="saved-heading" class="min-w-0 lg:col-span-5 {CARD}">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <h3 id="saved-heading" class="text-lg font-extrabold text-slate-900 dark:text-white">Saved questions</h3>
                  <p class="text-xs font-medium text-slate-500 dark:text-slate-400">Questions you bookmarked to revisit</p>
                </div>
                <span id="an-saved-count" class="rounded-full bg-blue-50 dark:bg-blue-950 px-3 py-1 text-xs font-extrabold text-blue-700 dark:text-blue-300 tabular-nums">0</span>
              </div>
              <ul id="an-saved" class="mt-4 space-y-2"></ul>
            </section>
          </div>
        </section>

        <!-- 5 · STANDING -->
        <section aria-labelledby="global-leaderboard-heading" class="mb-6 {CARD}">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <svg class="icon text-blue-600 dark:text-blue-400" aria-hidden="true"><use href="icons.svg#ic-globe"/></svg>
              <h2 id="global-leaderboard-heading" class="text-base font-extrabold text-slate-900 dark:text-white">Global leaderboard</h2>
            </div>
            <span class="text-xs font-bold text-slate-500 dark:text-slate-400">Platform Top 5</span>
          </div>
          <div role="group" aria-label="Filter global scores by subject" class="mt-3.5 grid max-w-md grid-cols-3 gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
            <button type="button" aria-pressed="true" data-global-tab="total" class="global-lb-tab min-h-[34px] rounded-lg text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all">Total (/240)</button>
            <button type="button" aria-pressed="false" data-global-tab="math" class="global-lb-tab min-h-[34px] rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all">Math (/120)</button>
            <button type="button" aria-pressed="false" data-global-tab="crit" class="global-lb-tab min-h-[34px] rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all">Crit (/120)</button>
          </div>
          <ol id="global-leaderboard-list" class="mt-3 space-y-2"></ol>
        </section>
      </div>

      '''

# ----------------------------------------------------------------------------
# js/data/analytics.js (full replacement)
# ----------------------------------------------------------------------------
DATA_JS = r'''// Sample analytics for the in-browser mock backend (api/mock.js). A real backend returns the same shape.
// Mock scores are not stored here: api/mock.js reads them from data/mocks.js so the two views cannot disagree.
export const analyticsData = {
  activity: {
    platformMinutes: 767,
    drills: { done: 7, goal: 7 },
    officeHours: { done: 0, goal: 1 }
  },
  accuracy: 98.5,
  streakDays: 28,
  paceLimit: 120, // seconds per question a 60 min / 30 question paper allows
  // Average seconds per question for each subject, and its slowest topic
  pacing: {
    math: { perQuestion: 84, slowestTag: 'Parametric Roots', slowestSeconds: 118 },
    crit: { perQuestion: 92, slowestTag: 'Parallel Reasoning', slowestSeconds: 124 }
  },
  // shortcut: duplicates the totals in data/groups.js, the real API should count them from attendance records
  attendance: {
    math: { label: 'Math · MG-14', present: 20, total: 20 },
    crit: { label: 'Critical Thinking · CTG-05', present: 19, total: 19 }
  },
  // Questions the student bookmarked. savedOn is an ISO date.
  savedQuestions: [
    { id: 'sq-1', subjectKey: 'crit', topic: 'Necessary vs. Sufficient Assumption', source: 'CT Mock Test #03 · Q19', savedOn: '2026-11-29' },
    { id: 'sq-2', subjectKey: 'math', topic: 'Parametric Discriminant Bounds', source: 'Math Mock Test #03 · Q24', savedOn: '2026-11-28' },
    { id: 'sq-3', subjectKey: 'crit', topic: 'Parallel Reasoning', source: 'CT Pre-Mock Test #04 · Q8', savedOn: '2026-11-13' },
    { id: 'sq-4', subjectKey: 'math', topic: "Vieta's Formulas with Parameters", source: 'Math Pre-Mock Test #04 · Q27', savedOn: '2026-11-12' },
    { id: 'sq-5', subjectKey: 'math', topic: 'Conditional Probability Trees', source: 'Math Pre-Mock Test #03 · Q15', savedOn: '2026-11-07' }
  ]
};
'''

# ----------------------------------------------------------------------------
# js/features/analytics.js (full replacement)
# ----------------------------------------------------------------------------
ANALYTICS_JS = r'''import { esc } from '../core/escape.js';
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
'''

# ----------------------------------------------------------------------------
# Patch logic
# ----------------------------------------------------------------------------
TO_ISO = r'''// Demo only: turns "Nov 14" into an ISO date. A real backend sends the ISO date itself.
const toIso = (label) => {
  const [mon, day] = label.split(' ');
  const m = MONTHS.findIndex((n) => n.startsWith(mon));
  return new Date(Date.UTC(2026, m, Number(day))).toISOString().slice(0, 10);
};

'''


class PatchError(Exception):
    pass


def must_replace(text, old, new, label):
    if old not in text:
        raise PatchError(f'Anchor not found: {label}')
    return text.replace(old, new, 1)


def streak_block():
    days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    lit_until, today = 3, 6  # flames Sunday..Wednesday, Saturday is today
    cells = []
    for i, d in enumerate(days):
        lit = i <= lit_until
        is_today = i == today
        ring = ' ring-2 ring-orange-300' if is_today else ''
        if lit:
            dot = (f'<span class="mx-auto grid h-7 w-7 place-items-center rounded-full bg-orange-500 text-white{ring}">'
                   '<svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#ic-flame"/></svg></span>')
            note = 'streak kept'
        else:
            dot = (f'<span class="mx-auto grid h-7 w-7 place-items-center rounded-full bg-slate-200/80 dark:bg-slate-800{ring}"></span>')
            note = 'no streak yet'
        label_cls = ('text-orange-700 dark:text-orange-400 font-extrabold' if is_today
                     else 'text-slate-500 dark:text-slate-400 font-bold')
        cells.append(f'                <div>\n                  {dot}\n'
                     f'                  <span class="mt-1 block text-[10px] {label_cls}">{d}</span>\n'
                     f'                  <span class="sr-only">{note}{", today" if is_today else ""}</span>\n'
                     '                </div>')
    return ('<div class="mt-4 grid grid-cols-7 gap-1.5 rounded-2xl bg-orange-50/70 dark:bg-orange-950/30 p-3 text-center">\n'
            + '\n'.join(cells) + '\n              </div>\n\n              ')


def patch_index(html):
    if 'an-attention-heading' in html:
        raise PatchError('Already applied (index.html already has the new analytics view).')

    # 1. Replace the whole analytics view
    a0 = html.find('<div id="view-analytics"')
    mentor = html.find('<div id="view-book-mentor"')
    if a0 < 0 or mentor < 0:
        raise PatchError('Could not find view-analytics / view-book-mentor in index.html')
    a1 = html.rfind('<!--', a0, mentor)  # the VIEW 6 banner comment
    html = html[:a0] + NEW_VIEW + html[a1:]

    # 2. Dashboard streak: flames only up to Wednesday
    s0 = html.find('<div class="mt-4 grid grid-cols-7 gap-1.5')
    s1 = html.find('<div class="mt-4 space-y-3">', s0)
    if s0 < 0 or s1 < 0:
        raise PatchError('Could not find the weekly streak block')
    html = html[:s0] + streak_block() + html[s1:]

    # 3. Dashboard: remove "Weekly Workbooks" row
    w = html.find('Weekly Workbooks</span>')
    if w < 0:
        raise PatchError('Could not find "Weekly Workbooks"')
    a = html.rfind('<div>', 0, w)
    b = html.find('<div class="flex items-center justify-between pt-1">', w)
    if a < 0 or b < 0:
        raise PatchError('Could not delimit the Weekly Workbooks row')
    html = html[:a] + html[b:]

    # 4. Hero cards: remove on chosen pages, gradient everywhere else
    hero = re.compile(r'<section[^>]*bg-slate-900 dark:bg-slate-900/95[^>]*>.*?</section>', re.S)

    def restyle(m):
        s = m.group(0)
        if any(f'aria-label="{name}"' in s for name in REMOVE_HEROES):
            return ''
        s = s.replace('bg-slate-900 dark:bg-slate-900/95', GRADIENT, 1)
        for old, new in HERO_TEXT_MAP:
            s = s.replace(old, new)
        return s

    html, n = hero.subn(restyle, html)
    if n == 0:
        raise PatchError('No hero cards found to restyle')
    return html


def patch_mock(js):
    js = must_replace(js, 'export const getLeaderboard', TO_ISO + 'export const getLeaderboard', 'mock.js getLeaderboard')
    return must_replace(
        js,
        '.map((m) => ({ title: m.title, kind: m.kind, score: m.result.score, raw: m.result.raw, date: m.result.date }))',
        '.map((m) => ({ title: m.title, kind: m.kind, score: m.result.score, raw: m.result.raw, questions: m.questions, date: m.result.date, iso: toIso(m.result.date) }))',
        'mock.js analytics points')


def patch_api_md(md):
    # Docs only: warn instead of failing when the text has changed
    pairs = [
        ('"accuracy": 98.5, "pace": 88, "streakDays": 28, "scoreMax": 120,',
         '"accuracy": 98.5, "streakDays": 28, "scoreMax": 120, "paceLimit": 120,\n'
         '  "pacing": { "math": { "perQuestion": 84, "slowestTag": "Parametric Roots", "slowestSeconds": 118 } },\n'
         '  "savedQuestions": [ { "id": "sq-1", "subjectKey": "crit", "topic": "Parallel Reasoning", "source": "CT Pre-Mock Test #04 · Q8", "savedOn": "2026-11-13" } ],'),
        ('"score": 52, "raw": 14, "date": "Oct 24" }',
         '"score": 52, "raw": 14, "questions": 30, "date": "Oct 24", "iso": "2026-10-24" }'),
    ]
    for old, new in pairs:
        if old in md:
            md = md.replace(old, new, 1)
        else:
            print('  note: API.md text not found, skipped one doc edit')
    return md


def find_root(args):
    base = Path(args[0]) if args else Path(__file__).resolve().parent
    for cand in (base, base / 'Refactored_TopPrepare'):
        if (cand / 'index.html').exists():
            return cand
    raise SystemExit(f'index.html not found in {base}. Put this script in the project folder or pass the path.')


def restore(root):
    backups = sorted(root.glob('_backup_*'))
    if not backups:
        raise SystemExit('No backup folder found.')
    last = backups[-1]
    for f in FILES:
        src = last / f
        if src.exists():
            shutil.copy2(src, root / f)
            print(f'restored {f}')
    print(f'Restored from {last.name}')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    root = find_root(args)
    if '--restore' in sys.argv:
        return restore(root)

    try:
        new = {
            'index.html': patch_index((root / 'index.html').read_text(encoding='utf-8')),
            'js/features/analytics.js': ANALYTICS_JS,
            'js/data/analytics.js': DATA_JS,
            'js/api/mock.js': patch_mock((root / 'js/api/mock.js').read_text(encoding='utf-8')),
        }
        if (root / 'API.md').exists():
            new['API.md'] = patch_api_md((root / 'API.md').read_text(encoding='utf-8'))
    except (PatchError, FileNotFoundError) as err:
        raise SystemExit(f'Nothing was changed. {err}')

    backup = root / f'_backup_{datetime.datetime.now():%Y%m%d_%H%M%S}'
    for rel in new:
        src = root / rel
        if src.exists():
            (backup / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, backup / rel)
    for rel, text in new.items():
        (root / rel).write_text(text, encoding='utf-8', newline='\n')
        print(f'patched  {rel}')
    print(f'\nBackup saved in {backup.name}\nUndo with: python {Path(__file__).name} --restore')


if __name__ == '__main__':
    try:
        main()
    finally:
        if sys.stdin and sys.stdin.isatty():
            input('\nPress Enter to close...')