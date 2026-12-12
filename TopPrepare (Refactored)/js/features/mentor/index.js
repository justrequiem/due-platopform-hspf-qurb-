import { loadOverview, confirmSession } from './actions.js';
import { setMentorSubject, setSessionTab } from './render.js';
import { openBookMenu, initBookMenu } from './book-menu.js';
import { openCancelMenu, initCancelMenu } from './cancel-menu.js';

export async function initMentor() {
  document.querySelectorAll('.mentor-subj-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      if (tab.dataset.mentorSubject) setMentorSubject(tab.dataset.mentorSubject);
    });
  });

  document.querySelectorAll('.session-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      if (tab.dataset.sessionTab) setSessionTab(tab.dataset.sessionTab);
    });
  });

  // One delegated listener: the buttons are re-rendered often, so they carry data attributes instead of their own handlers
  document.addEventListener('click', (e) => {
    const book = e.target.closest('[data-book-window]');
    if (book) {
      const { bookDay, bookWindow, segStart, segEnd } = book.dataset;
      openBookMenu(bookDay, bookWindow, Number(segStart), Number(segEnd));
      return;
    }

    const cancel = e.target.closest('[data-cancel-session]');
    if (cancel) {
      openCancelMenu(cancel.dataset.cancelSession);
      return;
    }

    const confirm = e.target.closest('[data-confirm-session]');
    if (confirm) confirmSession(confirm.dataset.confirmSession);
  });

  initBookMenu();
  initCancelMenu();
  await loadOverview();
}
