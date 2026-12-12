// The only file that talks to the backend. Features call these functions and never use fetch directly.
//
// API_BASE empty  -> runs on the in-browser mock (api/mock.js), no server needed.
// API_BASE set    -> calls the real backend, e.g. <script>window.API_BASE = 'http://localhost:3000'</script> before main.js
const API_BASE = window.API_BASE || '';

async function request(method, path, body) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include'
  });

  if (!res.ok) {
    // The backend explains a refusal as { "error": "message" }
    const detail = await res.json().catch(() => ({}));
    throw new Error(detail.error || `Request failed (${res.status}). Try again.`);
  }
  return res.json();
}

const mock = () => import('./mock.js');

export const api = {
  getLeaderboard: () => (API_BASE ? request('GET', '/api/leaderboard') : mock().then((m) => m.getLeaderboard())),
  getWorkbooks: () => (API_BASE ? request('GET', '/api/workbooks') : mock().then((m) => m.getWorkbooks())),
  getGroups: () => (API_BASE ? request('GET', '/api/groups') : mock().then((m) => m.getGroups())),
  getMocks: () => (API_BASE ? request('GET', '/api/mocks') : mock().then((m) => m.getMocks())),
  getAnalytics: () => (API_BASE ? request('GET', '/api/analytics') : mock().then((m) => m.getAnalytics())),

  // Every mentor call answers with the fresh overview, so the page never has to guess the new state
  getMentorOverview: () => (API_BASE ? request('GET', '/api/mentor/overview') : mock().then((m) => m.getMentorOverview())),
  bookSession: (payload) => (API_BASE ? request('POST', '/api/mentor/bookings', payload) : mock().then((m) => m.bookSession(payload))),
  cancelSession: (id, payload) => (API_BASE
    ? request('POST', `/api/mentor/sessions/${encodeURIComponent(id)}/cancel`, payload)
    : mock().then((m) => m.cancelSession(id, payload))),
  confirmSession: (id) => (API_BASE
    ? request('POST', `/api/mentor/sessions/${encodeURIComponent(id)}/confirm`)
    : mock().then((m) => m.confirmSession(id)))
};
