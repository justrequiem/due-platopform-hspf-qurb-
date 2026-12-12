import { setTextContent } from '../../core/dom.js';
import { createDropdown } from '../../core/dropdown.js';
import { MENTORS, store } from './state.js';

// Header dropdown: lists only unconfirmed past sessions; the button disappears when none are left.
// The Confirm clicks are handled in index.js.
const confirmWrapper = document.getElementById('confirm-wrapper');
const confirmDropdown = createDropdown('confirm-wrapper', 'confirm-btn', 'confirm-menu');

export const renderConfirmSessions = () => {
  const listEl = document.getElementById('confirm-sessions-list');
  const pending = store.past.filter((s) => !s.confirmed);

  if (confirmWrapper) confirmWrapper.hidden = pending.length === 0;
  if (pending.length === 0) confirmDropdown.close();
  setTextContent('confirm-count', String(pending.length));
  if (!listEl) return;

  listEl.innerHTML = pending.map((s) => `
    <div class="flex items-center justify-between gap-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 p-3 ring-1 ring-slate-200/60 dark:ring-slate-800">
      <div class="min-w-0">
        <p class="truncate text-xs font-extrabold text-slate-900 dark:text-white">${MENTORS[s.subjectKey].label} with ${s.mentor}</p>
        <p class="mt-0.5 text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">${s.date} · ${s.time}</p>
      </div>
      <button type="button" data-confirm-session="${s.id}" class="min-h-[36px] shrink-0 rounded-xl bg-blue-600 px-3.5 text-xs font-extrabold text-white hover:bg-blue-700 transition-colors touch-manipulation">Confirm</button>
    </div>
  `).join('');

};
