import { esc } from '../core/escape.js';
import { api } from '../api/client.js';
import { setTextContent } from '../core/dom.js';

const INITIAL_LESSON_LIMIT = 4;
let activeGroupKey = 'mg14';
let lessonVisibleLimit = INITIAL_LESSON_LIMIT;
let lessonSearchQuery = '';
let lessonModuleSelection = 'all';

let groupsData = {};


const populateModuleSelect = (groupKey) => {
  const select = document.getElementById('lesson-module-filter');
  if (!select) return;
  const modules = groupsData[groupKey].modules;
  select.innerHTML = `<option value="all">All Modules (${groupsData[groupKey].lessons.length})</option>` +
    modules.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join('');
  select.value = lessonModuleSelection;
};

const renderGroupLessons = () => {
  const g = groupsData[activeGroupKey];
  if (!g) return;
  const q = lessonSearchQuery.toLowerCase();

  const filtered = g.lessons.filter((l) => {
    const matchesModule = lessonModuleSelection === 'all' || l.module === lessonModuleSelection;
    const matchesQuery = !q || l.title.toLowerCase().includes(q) || l.code.toLowerCase().includes(q);
    return matchesModule && matchesQuery;
  });

  const visible = filtered.slice(0, lessonVisibleLimit);
  const lessonsList = document.getElementById('group-lessons-list');
  const showingLabel = document.getElementById('lessons-showing-label');
  const loadMoreBtn = document.getElementById('load-more-lessons-btn');
  const showLessBtn = document.getElementById('show-less-lessons-btn');

  if (showingLabel) {
    showingLabel.textContent = `Showing ${visible.length} of ${filtered.length} lessons`;
  }
  if (loadMoreBtn) {
    loadMoreBtn.hidden = visible.length >= filtered.length;
  }
  if (showLessBtn) {
    showLessBtn.hidden = lessonVisibleLimit <= INITIAL_LESSON_LIMIT || filtered.length <= INITIAL_LESSON_LIMIT;
  }

  if (!lessonsList) return;
  if (visible.length === 0) {
    lessonsList.innerHTML = `<p class="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">No lessons match your search filter.</p>`;
    return;
  }

  lessonsList.innerHTML = visible.map((l) => {
    const statusCls = l.hwType === 'done'
      ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
      : l.hwType === 'late'
        ? 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
        : 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300';

    return `
      <article class="min-w-0 rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 ring-1 ring-slate-300 dark:ring-slate-700">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="rounded-md bg-blue-100 dark:bg-blue-950 px-2 py-0.5 text-xs font-extrabold text-blue-700 dark:text-blue-300">${esc(l.code)}</span>
            <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${esc(l.date)} · ${esc(l.module)}</span>
          </div>
          <span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusCls}">
            ${l.hwType === 'done' ? '<svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#ic-check-circle"/></svg>' : ''}
            ${esc(l.hwStatus)}
          </span>
        </div>
        <h3 class="mt-2 truncate text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">${esc(l.title)}</h3>
        <div class="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-label="Recording for ${esc(l.code)}: ${esc(l.title)}" class="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 ring-1 ring-slate-300 dark:ring-slate-600 hover:bg-slate-100 transition-colors">
            <svg class="icon icon-sm text-blue-600 dark:text-blue-400" aria-hidden="true"><use href="icons.svg#ic-play-circle"/></svg> Recording
          </button>
          <button type="button" aria-label="Notes PDF for ${esc(l.code)}: ${esc(l.title)}" class="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 ring-1 ring-slate-300 dark:ring-slate-600 hover:bg-slate-100 transition-colors">
            <svg class="icon icon-sm text-indigo-600 dark:text-indigo-400" aria-hidden="true"><use href="icons.svg#ic-file-text"/></svg> Notes PDF
          </button>
          <button type="button" aria-label="Board for ${esc(l.code)}: ${esc(l.title)}" class="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 ring-1 ring-slate-300 dark:ring-slate-600 hover:bg-slate-100 transition-colors">
            <svg class="icon icon-sm text-violet-600 dark:text-violet-400" aria-hidden="true"><use href="icons.svg#ic-pen-tool"/></svg> Board
          </button>
        </div>
      </article>
    `;
  }).join('');
};

const renderGroup = (groupKey) => {
  if (!groupsData[groupKey]) return;
  activeGroupKey = groupKey;
  lessonVisibleLimit = INITIAL_LESSON_LIMIT;
  lessonSearchQuery = '';
  lessonModuleSelection = 'all';

  const searchInput = document.getElementById('lesson-search-input');
  if (searchInput) searchInput.value = '';

  const g = groupsData[groupKey];
  setTextContent('group-badge', g.badge);
  setTextContent('group-schedule', g.schedule);
  setTextContent('next-topic', g.nextTopic);
  setTextContent('group-instructor', g.instructor);
  setTextContent('group-endtime', g.endTime);
  setTextContent('stat-your-avg', g.yourAvg);
  setTextContent('stat-group-avg', g.groupAvg);
  setTextContent('stat-delta', g.delta);
  setTextContent('stat-attendance', g.attendance);
  setTextContent('lessons-subtitle', g.lessonsSubtitle);
  setTextContent('lesson-count-badge', `${g.lessons.length} Lessons`);
  setTextContent('team-group-name', g.code);

  populateModuleSelect(groupKey);
  renderGroupLessons();

  const teamList = document.getElementById('group-team-list');
  if (teamList) {
    teamList.innerHTML = g.team.map((m) => `
      <li class="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3.5 ring-1 ring-slate-300 dark:ring-slate-700">
        <div class="flex items-center gap-3 min-w-0">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full ${esc(m.color)} text-xs font-extrabold text-white">${esc(m.initials)}</span>
          <div class="min-w-0">
            <p class="truncate text-sm font-extrabold text-slate-900 dark:text-white">${esc(m.name)}</p>
            <p class="truncate text-xs text-slate-500 dark:text-slate-400">${esc(m.role)}</p>
          </div>
        </div>
        <a href="mailto:${esc(m.email)}" aria-label="Email ${esc(m.name)}" class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 ring-1 ring-slate-300 dark:ring-slate-600 hover:text-blue-600 transition-colors">
          <svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#ic-mail"/></svg>
        </a>
      </li>
    `).join('');
  }
};

export async function initGroup() {

  document.getElementById('lesson-search-input')?.addEventListener('input', (e) => {
    lessonSearchQuery = e.target.value.trim();
    lessonVisibleLimit = INITIAL_LESSON_LIMIT;
    renderGroupLessons();
  });

  document.getElementById('lesson-module-filter')?.addEventListener('change', (e) => {
    lessonModuleSelection = e.target.value;
    lessonVisibleLimit = INITIAL_LESSON_LIMIT;
    renderGroupLessons();
  });

  document.getElementById('load-more-lessons-btn')?.addEventListener('click', () => {
    lessonVisibleLimit += 5;
    renderGroupLessons();
  });

  document.getElementById('show-less-lessons-btn')?.addEventListener('click', () => {
    lessonVisibleLimit = INITIAL_LESSON_LIMIT;
    renderGroupLessons();
  });

  document.querySelectorAll('.group-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const selectedGroup = tab.dataset.group;
      if (!selectedGroup) return;
      document.querySelectorAll('.group-tab').forEach((t) => {
        const isSelected = t.dataset.group === selectedGroup;
        t.setAttribute('aria-selected', String(isSelected));
        t.className = isSelected
          ? 'group-tab min-h-[36px] rounded-lg px-3.5 text-xs sm:text-sm font-extrabold bg-blue-600 text-white shadow-xs transition-all'
          : 'group-tab min-h-[36px] rounded-lg px-3.5 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all';
      });
      renderGroup(selectedGroup);
    });
  });

  groupsData = await api.getGroups();
  renderGroup('mg14');
}
