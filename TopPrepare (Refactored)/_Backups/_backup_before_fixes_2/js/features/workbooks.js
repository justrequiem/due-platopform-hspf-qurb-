import { setTextContent } from '../core/dom.js';
import { esc } from '../core/escape.js';
import { api } from '../api/client.js';
let activeWbStatus = 'in-progress';
let activeWbSubject = 'all';

let workbooksData = {};

const filterBySubject = (items) =>
  items.filter((item) => (activeWbSubject === 'all' ? true : item.subject === activeWbSubject));

const renderWorkbooks = () => {
  if (!workbooksData['in-progress']) return;
  const isDone = activeWbStatus === 'completed';
  const inProgressFiltered = filterBySubject(workbooksData['in-progress']);
  const completedFiltered = filterBySubject(workbooksData['completed']);
  const list = isDone ? completedFiltered : inProgressFiltered;

  const inProgressTab = document.querySelector('.wb-tab[data-wb-tab="in-progress"]');
  const completedTab = document.querySelector('.wb-tab[data-wb-tab="completed"]');
  if (inProgressTab) inProgressTab.textContent = `In Progress (${inProgressFiltered.length})`;
  if (completedTab) completedTab.textContent = `Completed (${completedFiltered.length})`;

  const heroTitle = document.getElementById('wb-hero-title');
  const heroDoneCount = document.getElementById('wb-hero-done-count');
  const statActive = document.getElementById('wb-stat-active');
  const statDone = document.getElementById('wb-stat-done');
  const subtitle = document.getElementById('workbooks-subtitle');
  const listEl = document.getElementById('workbooks-list');

  if (heroTitle) {
    heroTitle.textContent = isDone
      ? `${completedFiltered.length} Workbooks Completed`
      : `${inProgressFiltered.length} Workbooks In Progress`;
  }
  if (heroDoneCount) heroDoneCount.textContent = `${completedFiltered.length} Workbooks`;
  if (statActive) statActive.textContent = String(inProgressFiltered.length);
  if (statDone) statDone.textContent = String(completedFiltered.length);
  const scored = completedFiltered.map((wb) => parseFloat(wb.score)).filter((n) => !Number.isNaN(n));
  setTextContent('wb-stat-avg', scored.length ? `${Math.round(scored.reduce((a, b) => a + b, 0) / scored.length)}%` : '–');

  if (subtitle) {
    subtitle.textContent = isDone
      ? 'Completed · All 3 mastery stages finished (-20% applied to late submissions)'
      : 'In Progress · 3-stage mastery progression (Late submissions incur -20%)';
  }
  if (!listEl) return;

  if (list.length === 0) {
    listEl.innerHTML = '<p class="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">No workbooks match this filter.</p>';
    return;
  }
  listEl.innerHTML = list.map((wb) => {
    const stagesHtml = [1, 2, 3].map((n) => {
      const filled = isDone || n < wb.stage;
      const current = !isDone && n === wb.stage;
      const cls = filled
        ? 'bg-emerald-500'
        : current
          ? 'bg-blue-600'
          : 'bg-slate-200 dark:bg-slate-700';
      return `<span class="h-1.5 flex-1 rounded-full ${cls}"></span>`;
    }).join('');

    let badgeRight = '';
    if (isDone) {
      badgeRight = wb.late
        ? `<div class="flex items-center gap-1.5">
             <span class="rounded-full bg-amber-50 dark:bg-amber-950 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:text-amber-300 ring-1 ring-amber-200/80 dark:ring-amber-800">${esc(wb.lateNote)}</span>
             <span class="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-extrabold text-slate-800 dark:text-slate-200 tabular-nums">${esc(wb.score)}</span>
           </div>`
        : `<span class="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">${esc(wb.score || '')}</span>`;
    } else {
      badgeRight = wb.late
        ? `<span class="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-700 dark:text-rose-300 ring-1 ring-rose-200/80 dark:ring-rose-800">${esc(wb.due)}</span>`
        : `<span class="text-[11px] font-bold ${wb.urgent ? 'text-rose-600' : 'text-slate-500 dark:text-slate-400'}">${esc(wb.due || '')}</span>`;
    }

    return `
      <article class="rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 p-4 ring-1 ring-slate-200/60 dark:ring-slate-800">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="rounded-md ${wb.subject === 'math' ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300' : 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300'} px-2 py-0.5 text-xs font-extrabold">${esc(wb.code)}</span>
            <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${esc(wb.subjectLabel)}</span>
          </div>
          ${badgeRight}
        </div>

        <div class="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <h3 class="truncate text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">${esc(wb.title)}</h3>
            <div class="mt-2 flex items-center gap-3">
              <div role="progressbar" aria-label="Mastery stage" aria-valuemin="1" aria-valuemax="3" aria-valuenow="${isDone ? 3 : wb.stage}" aria-valuetext="${esc(wb.stageLabel)}" class="flex w-36 items-center gap-1">${stagesHtml}</div>
              <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${esc(wb.stageLabel)}</span>
            </div>
          </div>

          <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">${esc(wb.meta)}</span>
            <button type="button" aria-label="${esc(wb.action)} ${esc(wb.code)}: ${esc(wb.title)}" class="min-h-[38px] rounded-xl ${!isDone && wb.urgent ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-slate-50'} px-3.5 text-xs font-extrabold transition-colors">
              ${esc(wb.action)}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');
};

export async function initWorkbooks() {
  const wbList = document.getElementById('workbooks-list');
  if (wbList) wbList.textContent = 'Loading…';

  document.querySelectorAll('.wb-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const status = tab.dataset.wbTab;
      if (!status) return;
      activeWbStatus = status;
      document.querySelectorAll('.wb-tab').forEach((t) => {
        const isSelected = t.dataset.wbTab === activeWbStatus;
        t.setAttribute('aria-selected', String(isSelected));
        t.className = isSelected
          ? 'wb-tab inline-flex items-center justify-center whitespace-nowrap min-h-[34px] rounded-lg px-3 text-xs font-extrabold bg-blue-600 text-white shadow-xs transition-all tabular-nums'
          : 'wb-tab inline-flex items-center justify-center whitespace-nowrap min-h-[34px] rounded-lg px-3 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all tabular-nums';
      });
      renderWorkbooks();
    });
  });

  document.querySelectorAll('.wb-subj-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const subj = tab.dataset.wbSubject;
      if (!subj) return;
      activeWbSubject = subj;
      document.querySelectorAll('.wb-subj-tab').forEach((t) => {
        const isSelected = t.dataset.wbSubject === activeWbSubject;
        t.setAttribute('aria-selected', String(isSelected));
        t.className = isSelected
          ? 'wb-subj-tab inline-flex items-center justify-center whitespace-nowrap min-h-[34px] rounded-lg px-3 text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all'
          : 'wb-subj-tab inline-flex items-center justify-center whitespace-nowrap min-h-[34px] rounded-lg px-3 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 transition-all';
      });
      renderWorkbooks();
    });
  });

  workbooksData = await api.getWorkbooks();
  renderWorkbooks();
}
