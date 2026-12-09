import { state } from './state.js';

const allViews = ['dashboard', 'workbooks', 'my-group', 'book-mentor', 'guidelines'];

export const switchView = (targetView) => {
  state.activeView = targetView;
  allViews.forEach((v) => {
    const panel = document.getElementById(`view-${v}`);
    if (panel) panel.hidden = v !== targetView;
  });

  const eyebrow = document.getElementById('header-eyebrow');
  const title = document.getElementById('header-title');

  if (targetView === 'dashboard') {
    if (eyebrow) eyebrow.textContent = 'Saturday, Dec 5 · Exam Readiness';
    if (title) title.textContent = `Welcome back, ${state.studentFullName}`;
  } else if (targetView === 'workbooks') {
    if (eyebrow) eyebrow.textContent = 'Guided Practice & Mastery';
    if (title) title.textContent = 'Smart Workbooks';
  } else if (targetView === 'my-group') {
    if (eyebrow) eyebrow.textContent = 'Enrolled Study Groups';
    if (title) title.textContent = 'My Group';
  } else if (targetView === 'book-mentor') {
    if (eyebrow) eyebrow.textContent = 'Office Hours';
    if (title) title.textContent = 'Book Mentor';
  } else if (targetView === 'guidelines') {
    if (eyebrow) eyebrow.textContent = 'Student Handbook';
    if (title) title.textContent = 'Platform Guidelines';
  }

  document.querySelectorAll('.nav-view-btn').forEach((btn) => {
    const active = btn.dataset.viewTarget === targetView;
    const isGuidelines = btn.dataset.viewTarget === 'guidelines';
    btn.setAttribute('aria-current', active ? 'page' : 'false');
    if (isGuidelines) {
      btn.className = active
        ? 'nav-view-btn flex min-h-[44px] flex-1 w-full items-center justify-center gap-2 rounded-xl bg-blue-50 dark:bg-blue-950/70 px-2.5 text-sm font-bold text-blue-700 dark:text-blue-300 ring-1 ring-blue-200/70 dark:ring-blue-800/60 transition-colors'
        : 'nav-view-btn flex min-h-[44px] flex-1 w-full items-center justify-center gap-2 rounded-xl px-2.5 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors';
    } else {
      btn.className = active
        ? 'nav-view-btn flex min-h-[44px] w-full items-center gap-3 rounded-xl bg-blue-50 dark:bg-blue-950/70 px-3 text-left text-sm font-bold text-blue-700 dark:text-blue-300 ring-1 ring-blue-200/70 dark:ring-blue-800/60 transition-colors'
        : 'nav-view-btn flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors';
    }
  });

  document.querySelectorAll('.mobile-view-btn').forEach((btn) => {
    const active = btn.dataset.viewTarget === targetView;
    btn.setAttribute('aria-current', active ? 'page' : 'false');
    btn.className = active
      ? 'mobile-view-btn flex flex-col items-center gap-0.5 px-2.5 py-1 text-blue-600'
      : 'mobile-view-btn flex flex-col items-center gap-0.5 px-2.5 py-1 text-slate-500';
  });

  window.scrollTo({ top: 0 });
};

export function initNavigation() {
  document.querySelectorAll('[data-view-target]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.dataset.viewTarget;
      if (target) switchView(target);
    });
  });
}
