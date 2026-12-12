import { api } from '../../api/client.js';
import { showToast } from '../../core/toast.js';
import { setOverview } from './state.js';
import { refreshMentorView } from './render.js';

export const loadOverview = async () => {
  setOverview(await api.getMentorOverview());
  refreshMentorView();
};

// Runs one change on the backend. Success shows the new state. Failure shows the reason and reloads the backend's version.
const run = async (call, successMessage) => {
  try {
    setOverview(await call());
    refreshMentorView();
    showToast(successMessage);
    return true;
  } catch (err) {
    showToast(err.message || 'Something went wrong. Try again.');
    await loadOverview().catch(() => {});
    return false;
  }
};

export const bookSession = (payload, message) => run(() => api.bookSession(payload), message);
export const cancelSession = (id, payload) => run(() => api.cancelSession(id, payload), 'Session cancelled');
export const confirmSession = (id) => run(() => api.confirmSession(id), 'Session confirmed');
