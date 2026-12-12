import { esc } from '../../core/escape.js';
import { setTextContent } from '../../core/dom.js';
import { openModal, closeModal } from '../../core/modal.js';
import { bookSession } from './actions.js';
import { setSessionTab } from './render.js';
import { MENTORS, quotaLeft, findWindow } from './state.js';
import { mentorTopics } from '../../data/mentor.js';
import { SLOT_STEP, fmtMin } from '../../shared/mentor-rules.js';

let bookDraft = null;
const chipOn = 'bg-blue-600 text-white shadow-xs';
const chipOff = 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700';

const syncBookMenu = () => {
  const { w, seg, start } = bookDraft;
  const left = quotaLeft(w.quotaKey);

  // Duration choices that fit the open piece and the weekly quota
  const options = [30, 60].filter((d) => start + d <= seg[1] && d <= left);
  if (!options.includes(bookDraft.duration)) bookDraft.duration = options[0];
  const durationEl = document.getElementById('book-duration');
  durationEl.innerHTML = options.map((d) => `<option value="${d}" ${d === bookDraft.duration ? 'selected' : ''}>${d} min · ends ${fmtMin(start + d)}</option>`).join('');

  document.querySelectorAll('#book-start-grid [data-start]').forEach((chip) => {
    const on = Number(chip.dataset.start) === start;
    chip.setAttribute('aria-pressed', String(on));
    chip.className = `min-h-[42px] rounded-xl px-2 text-sm font-bold tabular-nums transition-colors ${on ? chipOn : chipOff}`;
  });

  setTextContent('book-warning', `You can cancel any time. If you cancel less than 24 hours before the start, your ${bookDraft.duration} min will stay used in this week's quota.`);
  setTextContent('book-confirm', `Confirm · ${bookDraft.duration} min`);
};

export const openBookMenu = (dayLabel, windowId, segStart, segEnd) => {
  const { w } = findWindow(windowId);
  if (!w || quotaLeft(w.quotaKey) < SLOT_STEP) return;
  bookDraft = { dayLabel, w, seg: [segStart, segEnd], start: segStart, duration: SLOT_STEP };

  const m = MENTORS[w.subjectKey];
  setTextContent('book-modal-sub', `${dayLabel} · ${m.name}`);

  const starts = [];
  for (let t = segStart; t + SLOT_STEP <= segEnd; t += SLOT_STEP) starts.push(t);
  document.getElementById('book-start-grid').innerHTML = starts
    .map((t) => `<button type="button" data-start="${t}" aria-pressed="false">${fmtMin(t)}</button>`)
    .join('');
  document.querySelectorAll('#book-start-grid [data-start]').forEach((chip) => {
    chip.addEventListener('click', () => { bookDraft.start = Number(chip.dataset.start); syncBookMenu(); });
  });

  setTextContent('book-topic-label', `Specific topic · ${m.label} (optional)`);
  document.getElementById('book-topic').innerHTML = `<option value="">Select a topic…</option>` + mentorTopics[w.subjectKey].map((t) => `<option>${esc(t)}</option>`).join('');
  document.getElementById('book-shot').value = '';
  setTextContent('book-shot-name', 'Attach a screenshot of your problem');

  syncBookMenu();
  openModal('book-modal');
};

export function initBookMenu() {
  document.getElementById('book-duration')?.addEventListener('change', (e) => {
    bookDraft.duration = Number(e.target.value);
    syncBookMenu();
  });

  document.getElementById('book-shot')?.addEventListener('change', (e) => {
    setTextContent('book-shot-name', e.target.files[0]?.name || 'Attach a screenshot of your problem');
  });

  document.getElementById('book-confirm')?.addEventListener('click', async (e) => {
    if (!bookDraft) return;
    const button = e.currentTarget;
    const { w, dayLabel, start, duration } = bookDraft;
    const payload = {
      windowId: w.id, start, duration,
      focus: document.getElementById('book-focus').value,
      topic: document.getElementById('book-topic').value
    };

    button.disabled = true;
    button.textContent = 'Booking…';
    const ok = await bookSession(payload, `Booked · ${dayLabel.split(', ')[1]} ${fmtMin(start)}–${fmtMin(start + duration)}`);
    button.disabled = false;

    closeModal('book-modal');
    if (ok) setSessionTab('upcoming');
  });
}
