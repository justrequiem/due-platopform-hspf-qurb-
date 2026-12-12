const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// While a dialog is open, everything else on the page is inert (no Tab, no clicks, hidden from screen readers)
const setBackgroundInert = (modal, on) => {
  [...document.body.children].forEach((el) => {
    if (el === modal || el.contains(modal) || el.tagName === 'SCRIPT' || el.id === 'mentor-toast') return;
    el.inert = on;
  });
};

export const openModal = (modalId) => {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.hidden = false;
  modal._returnFocus = document.activeElement;
  modal._returnKey = document.activeElement?.dataset?.focusKey;
  modal._returnScope = document.activeElement?.closest?.('[data-focus-scope]')?.id;
  setBackgroundInert(modal, true);
  document.body.classList.add('modal-open');
  const firstInput = modal.querySelector('input, select, button:not([data-close-modal])');
  firstInput?.focus();
};

const restoreFocus = (modal) => {
  const scope = modal._returnScope ? document.getElementById(modal._returnScope) : null;
  const kind = modal._returnKey?.split(':')[0];
  const items = scope ? [...scope.querySelectorAll('[data-focus-key]')].filter((el) => el.dataset.focusKey.split(':')[0] === kind && !el.disabled) : [];
  const next = items.find((el) => el.dataset.focusKey === modal._returnKey) || items[0];
  if (next) next.focus();
  else if (scope) { scope.tabIndex = -1; scope.focus(); }
  else document.getElementById('header-title')?.focus();
};

export const closeModal = (modalId) => {
  const modal = document.getElementById(modalId);
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  setBackgroundInert(modal, false);
  const anyOpen = [...document.querySelectorAll('[aria-modal="true"]')].some((m) => !m.hidden);
  if (!anyOpen) document.body.classList.remove('modal-open');
  // The opener may have been re-rendered while the dialog was open
  if (modal._returnFocus?.isConnected) modal._returnFocus.focus();
  else restoreFocus(modal);
};

export function initModals() {
  document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const targetId = trigger.dataset.openModal;
      if (targetId) openModal(targetId);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((closer) => {
    closer.addEventListener('click', () => {
      const targetId = closer.dataset.closeModal;
      if (targetId) closeModal(targetId);
    });
  });

  // Backdrop click closes any dialog, but only if the press also started on the backdrop
  const dialogs = document.querySelectorAll('[aria-modal="true"]');
  dialogs.forEach((modal) => {
    let pressStartedOnBackdrop = false;
    modal.addEventListener('mousedown', (e) => { pressStartedOnBackdrop = e.target === modal; });
    modal.addEventListener('mouseup', (e) => {
      if (pressStartedOnBackdrop && e.target === modal) closeModal(modal.id);
      pressStartedOnBackdrop = false;
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { dialogs.forEach((modal) => closeModal(modal.id)); return; }
    if (e.key !== 'Tab') return;

    // Keep Tab inside the open dialog
    const open = [...dialogs].find((m) => !m.hidden);
    if (!open) return;
    const items = [...open.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}
