import { keepFocus } from '../../core/focus.js';
import { esc } from '../../core/escape.js';
import { setTextContent } from '../../core/dom.js';
import { renderConfirmSessions } from './confirm.js';
import { ui, store, MENTORS, quotaLeft } from './state.js';
import { SLOT_STEP, fmtMin, freeSegments } from '../../shared/mentor-rules.js';

export const renderMentorQuotas = () => {
  Object.entries(store.quotas).forEach(([key, q]) => {
    const pct = Math.min(100, Math.round((q.used / q.max) * 100));
    setTextContent(`quota-${key}-val`, `${q.used} / ${q.max} min`);
    setTextContent(`quota-${key}-left`, `${Math.max(0, q.max - q.used)} min left this week`);
    const bar = document.getElementById(`quota-${key}-bar`);
    if (bar) {
      bar.style.width = `${pct}%`;
      bar.setAttribute('aria-valuemax', String(q.max));
      bar.setAttribute('aria-valuenow', String(q.used));
    }
  });
};

export const renderBookedSessions = () => {
  const listEl = document.getElementById('booked-sessions-list');
  setTextContent('upcoming-sessions-count', String(store.upcoming.length));
  setTextContent('past-sessions-count', String(store.past.length));
  if (!listEl) return;

  const rows = store[ui.sessionTab];
  if (rows.length === 0) {
    listEl.innerHTML = `
      <p class="lg:col-span-2 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 py-5 px-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
        ${ui.sessionTab === 'upcoming' ? 'No upcoming sessions — select an open slot to book.' : 'No past sessions yet.'}
      </p>
    `;
    return;
  }

  listEl.innerHTML = rows.map((s) => `
    <div class="flex items-center justify-between gap-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 p-3.5 ring-1 ring-slate-200/60 dark:ring-slate-800">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="rounded-md ${MENTORS[s.subjectKey].tone} px-2 py-0.5 text-[11px] font-extrabold">${esc(s.type)}</span>
          <span class="rounded-md bg-slate-200/70 dark:bg-slate-700 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">${MENTORS[s.subjectKey].label}</span>
        </div>
        <p class="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">${esc(s.mentor)}</p>
        <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">${esc(s.date)} · ${esc(s.time)}</p>
      </div>
      ${ui.sessionTab === 'upcoming'
        ? `<button type="button" data-focus-key="cancel:${esc(s.id)}" data-cancel-session="${esc(s.id)}" aria-label="Cancel ${esc(s.type)} with ${esc(s.mentor)}, ${esc(s.date)} ${esc(s.time)}" class="min-h-[34px] shrink-0 rounded-xl bg-white dark:bg-slate-800 px-3 text-xs font-bold text-rose-600 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors">Cancel</button>`
        : s.confirmed
          ? `<span class="shrink-0 rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Conducted</span>`
          : `<span class="shrink-0 rounded-full bg-amber-50 dark:bg-amber-950 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">Awaiting your response</span>`
      }
    </div>
  `).join('');

};

export const renderMentorSchedules = () => {
  const container = document.getElementById('mentor-schedule-list');
  if (!container) return;

  container.innerHTML = store.days.map((day) => {
    const windows = day.windows.filter((w) => ui.subject === 'all' || w.subjectKey === ui.subject);
    if (windows.length === 0) return '';

    const windowsHtml = windows.map((w) => {
      const segs = freeSegments(w);
      const full = quotaLeft(w.quotaKey) < SLOT_STEP;
      const slotsHtml = segs.length === 0
        ? `<p class="mt-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 py-2.5 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">${w.blocks.length ? 'Fully booked' : 'No open time'}</p>`
        : `<div class="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            ${segs.map(([s, e]) => `
              <div class="flex items-center justify-between gap-2.5 rounded-xl bg-white dark:bg-slate-900 p-3 ring-1 ring-slate-200/80 dark:ring-slate-700">
                <div class="flex min-w-0 items-center gap-2.5">
                  <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                    <svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#ic-clock"/></svg>
                  </span>
                  <div class="min-w-0">
                    <p class="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">${fmtMin(s)}–${fmtMin(e)}</p>
                    <p class="truncate text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">${e - s} min open</p>
                  </div>
                </div>
                <button type="button" data-focus-key="book:${esc(w.id)}:${s}" data-book-window="${esc(w.id)}" data-book-day="${esc(day.dayLabel)}" data-seg-start="${s}" data-seg-end="${e}" aria-label="Book ${fmtMin(s)}–${fmtMin(e)} with ${MENTORS[w.subjectKey].name}, ${esc(day.dayLabel)}" ${full ? 'disabled' : ''}
                  class="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-xl px-3.5 text-xs font-extrabold transition-colors ${full ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed' : 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'}">
                  ${full ? 'Quota used' : 'Book'}
                </button>
              </div>
            `).join('')}
          </div>`;

      return `
        <article class="rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 p-4 ring-1 ring-slate-200/60 dark:ring-slate-800">
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded-md bg-slate-200/70 dark:bg-slate-700 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">${MENTORS[w.subjectKey].label}</span>
            <span class="inline-flex items-center gap-1 rounded-md ${MENTORS[w.subjectKey].tone} px-2 py-0.5 text-[11px] font-bold">
              <svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#ic-user"/></svg>
              ${MENTORS[w.subjectKey].name}
            </span>
            <span class="ml-auto text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">${esc(w.windowTime)}</span>
          </div>
          ${slotsHtml}
        </article>
      `;
    }).join('');

    return `
      <section class="min-w-0">
        <h3 class="mb-2.5 text-sm font-extrabold tracking-tight text-slate-800 dark:text-slate-200">${esc(day.dayLabel)}</h3>
        <div class="space-y-3">${windowsHtml}</div>
      </section>
    `;
  }).join('');

};

const SESSION_TAB_ON = 'session-tab inline-flex items-center gap-1.5 min-h-[32px] rounded-lg px-2.5 text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all';
const SESSION_TAB_OFF = 'session-tab inline-flex items-center gap-1.5 min-h-[32px] rounded-lg px-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 transition-all';
const SUBJECT_TAB_ON = 'mentor-subj-tab min-h-[34px] rounded-lg px-3 text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all';
const SUBJECT_TAB_OFF = 'mentor-subj-tab min-h-[34px] rounded-lg px-3 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 transition-all';

export const setSessionTab = (mode) => {
  ui.sessionTab = mode;
  document.querySelectorAll('.session-tab').forEach((t) => {
    const isSelected = t.dataset.sessionTab === mode;
    t.setAttribute('aria-selected', String(isSelected));
    t.className = isSelected ? SESSION_TAB_ON : SESSION_TAB_OFF;
  });
  renderBookedSessions();
};

export const setMentorSubject = (subject) => {
  ui.subject = subject;
  document.querySelectorAll('.mentor-subj-tab').forEach((t) => {
    const isSelected = t.dataset.mentorSubject === subject;
    t.setAttribute('aria-selected', String(isSelected));
    t.className = isSelected ? SUBJECT_TAB_ON : SUBJECT_TAB_OFF;
  });
  renderMentorSchedules();
};

export const refreshMentorView = () => {
  keepFocus(() => {
    renderMentorQuotas();
    renderConfirmSessions();
    renderBookedSessions();
    renderMentorSchedules();
  });
};
