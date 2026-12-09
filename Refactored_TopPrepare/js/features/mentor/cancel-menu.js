import { esc } from '../../core/escape.js';
import { setTextContent } from '../../core/dom.js';
import { openModal, closeModal } from '../../core/modal.js';
import { cancelSession } from './actions.js';
import { store } from './state.js';
import { cancelReasons } from '../../data/mentor.js';

let cancelDraft = null;
const humanizeHours = (h) => (h < 1 ? 'less than an hour' : h < 24 ? `${Math.floor(h)} h` : `${Math.floor(h / 24)} days`);

const syncCancelMenu = () => {
  const { hoursLeft } = cancelDraft;
  const within24 = hoursLeft < 24;
  const reason = document.querySelector('input[name="cancel-reason"]:checked')?.value;
  const note = document.getElementById('cancel-note').value.trim();
  const reasonOk = Boolean(reason) && (reason !== 'Other' || note.length > 0);
  const acked = !within24 || document.getElementById('cancel-ack').checked;

  document.getElementById('cancel-note-wrap').hidden = reason !== 'Other';
  document.getElementById('cancel-ack-wrap').hidden = !within24;
  const ready = reasonOk && acked;
  document.getElementById('cancel-confirm').disabled = !ready;
  setTextContent('cancel-hint', ready ? '' : !reasonOk
    ? (reason === 'Other' ? 'Describe your reason to continue.' : 'Choose a reason to continue.')
    : 'Tick the box above to continue.');
};

export function openCancelMenu(sessionId) {
  const session = store.upcoming.find((s) => s.id === sessionId);
  if (!session) return;
  const hoursLeft = (session.startAt - store.serverNow) / 36e5;
  cancelDraft = { session, hoursLeft };

  setTextContent('cancel-modal-sub', `${session.type} · ${session.mentor} · ${session.date}, ${session.time}`);
  document.getElementById('cancel-reasons').innerHTML = cancelReasons.map((r) => `
    <label class="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 text-sm font-semibold text-slate-800 dark:text-slate-200 ring-1 ring-slate-200/70 dark:ring-slate-700">
      <input type="radio" name="cancel-reason" value="${esc(r)}" class="h-4 w-4 accent-blue-600">
      ${esc(r)}
    </label>
  `).join('');
  document.getElementById('cancel-note').value = '';
  document.getElementById('cancel-ack').checked = false;

  const within24 = hoursLeft < 24;
  const status = document.getElementById('cancel-status');
  status.className = `rounded-xl p-3.5 text-xs font-bold leading-relaxed ${within24
    ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 ring-1 ring-rose-200 dark:ring-rose-900'
    : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-200 dark:ring-emerald-900'}`;
  status.textContent = within24
    ? `Starts in ${humanizeHours(hoursLeft)}. Your ${session.duration} min will stay used this week.`
    : `Starts in ${humanizeHours(hoursLeft)}. Your ${session.duration} min will return to this week's quota.`;
  setTextContent('cancel-ack-text', `I understand my ${session.duration} min will stay used this week.`);

  document.querySelectorAll('input[name="cancel-reason"]').forEach((r) => r.addEventListener('change', syncCancelMenu));
  syncCancelMenu();
  openModal('cancel-modal');
}

export function initCancelMenu() {
  document.getElementById('cancel-note')?.addEventListener('input', () => cancelDraft && syncCancelMenu());
  document.getElementById('cancel-ack')?.addEventListener('change', () => cancelDraft && syncCancelMenu());

  document.getElementById('cancel-confirm')?.addEventListener('click', async (e) => {
    if (!cancelDraft) return;
    const button = e.currentTarget;
    const { session } = cancelDraft;
    const reason = document.querySelector('input[name="cancel-reason"]:checked')?.value;
    const note = document.getElementById('cancel-note').value.trim();

    button.disabled = true;
    button.textContent = 'Cancelling…';
    await cancelSession(session.id, { reason, note: reason === 'Other' ? note : '' });
    button.textContent = 'Cancel Session';

    cancelDraft = null;
    closeModal('cancel-modal');
  });
}
