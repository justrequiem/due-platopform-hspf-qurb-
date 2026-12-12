import { mentors } from '../../data/mentor.js';

// Which filters are selected in the Book Mentor view
export const ui = { subject: 'all', sessionTab: 'upcoming' };

// Mentor colors are shared by the hero, Available Mentor Windows and Your Booked Sessions: math = purple, crit = blue
export const MENTORS = {
  math: { ...mentors.math, tone: 'bg-purple-50 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300' },
  crit: { ...mentors.crit, tone: 'bg-blue-50 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300' }
};

// Latest snapshot from the backend, replaced as a whole by setOverview after every load or change
export const store = { days: [], upcoming: [], past: [], quotas: {}, serverNow: 0 };
export const setOverview = (overview) => Object.assign(store, overview);

export const quotaLeft = (key) => store.quotas[key].max - store.quotas[key].used;
export const findWindow = (id) => {
  for (const day of store.days) {
    const w = day.windows.find((item) => item.id === id);
    if (w) return { day, w };
  }
  return {};
};
