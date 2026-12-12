import { initTheme } from './core/theme.js';
import { initNavigation } from './core/navigation.js';
import { initModals } from './core/modal.js';
import { createDropdown } from './core/dropdown.js';
import { showToast } from './core/toast.js';
import { initProfile } from './features/profile.js';
import { initLeaderboard } from './features/leaderboard.js';
import { initWorkbooks } from './features/workbooks.js';
import { initMocks } from './features/mocks.js';
import { initGroup } from './features/group.js';
import { initMentor } from './features/mentor/index.js';
import { initAnalytics } from './features/analytics.js';

initTheme();
initNavigation();
initModals();
initProfile();
createDropdown('workshops-wrapper', 'workshops-btn', 'workshops-menu');

// Each feature loads its own data, so one failure does not block the others
+Promise.all([initLeaderboard(), initWorkbooks(), initMocks(), initGroup(), initMentor(), initAnalytics()]).catch((err) => {
  console.error(err);
  showToast('Some data could not be loaded. Refresh to try again.');
});