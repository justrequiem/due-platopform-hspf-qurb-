export const openModal = (modalId) => {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.hidden = false;
  modal._returnFocus = document.activeElement;
  const firstInput = modal.querySelector('input, select, button:not([data-close-modal])');
  firstInput?.focus();
};

export const closeModal = (modalId) => {
  const modal = document.getElementById(modalId);
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  modal._returnFocus?.focus();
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
    if (e.key === 'Escape') dialogs.forEach((modal) => closeModal(modal.id));
  });
}
