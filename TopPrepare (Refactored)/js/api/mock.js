// In-browser stand-in for the backend. It owns the data and enforces the rules, exactly like the real server will.
// The UI never imports this file directly; api/client.js loads it only while API_BASE is empty.
import { leaderboardData } from '../data/leaderboard.js';
import { workbooksData } from '../data/workbooks.js';
import { groupsData } from '../data/groups.js';
import { mentors, mentorDays, pastSessions, quotaLimits } from '../data/mentor.js';
import { SLOT_STEP, fmtMin, freeSegments } from '../shared/mentor-rules.js';
import { mocksData } from '../data/mocks.js';
import { analyticsData } from '../data/analytics.js';

// Demo clock matching the dashboard date (Sat, Dec 5). A real server uses its own clock.
const NOW = new Date(2026, 11, 5, 12, 0).getTime();
const LOCK_HOURS = 24;
const DURATIONS = [30, 60];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const db = {
  days: structuredClone(mentorDays),
  past: structuredClone(pastSessions),
  upcoming: [],
  quotas: Object.fromEntries(Object.entries(quotaLimits).map(([key, max]) => [key, { used: 0, max }])),
  cancellations: []
};
let nextId = 1;

const findWindow = (id) => {
  for (const day of db.days) {
    const w = day.windows.find((item) => item.id === id);
    if (w) return { day, w };
  }
  return {};
};

const startAtOf = (dayLabel, startMin) => {
  const [, month, day] = dayLabel.match(/(\w+) (\d+)$/);
  return new Date(2026, MONTHS.indexOf(month), Number(day), 0, startMin).getTime();
};

const overview = () => structuredClone({
  serverNow: NOW, quotas: db.quotas, days: db.days, upcoming: db.upcoming, past: db.past
});

// Demo only: turns "Nov 14" into an ISO date. A real backend sends the ISO date itself.
const toIso = (label) => {
  const [mon, day] = label.split(' ');
  const m = MONTHS.findIndex((n) => n.startsWith(mon));
  return new Date(Date.UTC(2026, m, Number(day))).toISOString().slice(0, 10);
};

export const getLeaderboard = async () => structuredClone(leaderboardData);
export const getWorkbooks = async () => structuredClone(workbooksData);
export const getGroups = async () => structuredClone(groupsData);
export const getMocks = async () => structuredClone(mocksData);
// Mock scores come from mocksData so Analytics and the Mock Simulator always agree. Pre-mocks come first: they happened first.
export const getAnalytics = async () => structuredClone({
  ...analyticsData,
  scoreMax: mocksData.math.scoreMax, // both subjects are out of 120
  mocks: Object.fromEntries(Object.entries(mocksData).map(([key, s]) => [key, {
    label: s.label,
    fullTotal: s.full.length,
    points: [...s.pre.map((m) => ({ ...m, kind: 'pre' })), ...s.full.map((m) => ({ ...m, kind: 'full' }))]
      .filter((m) => m.result)
      .map((m) => ({ title: m.title, kind: m.kind, score: m.result.score, raw: m.result.raw, questions: m.questions, date: m.result.date, iso: toIso(m.result.date) }))
  }]))
});
export const getMentorOverview = async () => overview();

export const bookSession = async ({ windowId, start, duration, focus, topic }) => {
  const { day, w } = findWindow(windowId);
  if (!w) throw new Error('That window no longer exists.');
  if (!DURATIONS.includes(duration) || start % SLOT_STEP !== 0) throw new Error('Choose a 30 or 60 minute session on the half hour.');

  const end = start + duration;
  const quota = db.quotas[w.quotaKey];
  if (quota.used + duration > quota.max) throw new Error('Your weekly quota does not cover that session.');
  if (!freeSegments(w).some(([s, e]) => start >= s && end <= e)) throw new Error('That time was just taken. Pick another slot.');

  const id = `booked-${nextId++}`;
  w.bookings.push({ id, start, end });
  quota.used += duration;
  db.upcoming.unshift({
    id, windowId: w.id, quotaKey: w.quotaKey, type: w.type, subjectKey: w.subjectKey,
    mentor: mentors[w.subjectKey].name,
    date: day.dayLabel.replace(/^[A-Za-z]+,\s*/, ''),
    time: `${fmtMin(start)}–${fmtMin(end)}`,
    duration, focus, topic,
    startAt: startAtOf(day.dayLabel, start)
  });
  return overview();
};

export const cancelSession = async (id, { reason, note }) => {
  const idx = db.upcoming.findIndex((s) => s.id === id);
  if (idx === -1) throw new Error('That session was already cancelled.');
  if (!reason) throw new Error('Choose a reason for cancelling.');

  const [session] = db.upcoming.splice(idx, 1);
  const { w } = findWindow(session.windowId);
  if (w) w.bookings = w.bookings.filter((b) => b.id !== id);

  // The time reopens for others; minutes come back only when cancelling at least a day ahead
  const insideLock = (session.startAt - NOW) / 36e5 < LOCK_HOURS;
  if (!insideLock) {
    const quota = db.quotas[session.quotaKey];
    quota.used = Math.max(0, quota.used - session.duration);
  }
  db.cancellations.push({ id, reason, note: note || '', insideLock });
  return overview();
};

export const confirmSession = async (id) => {
  const session = db.past.find((s) => s.id === id);
  if (!session) throw new Error('Session not found.');
  session.confirmed = true;
  return overview();
};
