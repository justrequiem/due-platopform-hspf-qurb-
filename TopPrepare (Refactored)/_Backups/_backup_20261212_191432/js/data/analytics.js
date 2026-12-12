// Sample analytics for the in-browser mock backend (api/mock.js). A real backend returns the same shape.
// Mock scores are not stored here: api/mock.js reads them from data/mocks.js so the two views cannot disagree.
export const analyticsData = {
  activity: {
    platformMinutes: 767,
    drills: { done: 7, goal: 7 },
    officeHours: { done: 0, goal: 1 }
  },
  accuracy: 98.5,
  pace: 88,        // seconds per question; a 60 min / 30 question paper allows 120
  streakDays: 28,
  // shortcut: duplicates the totals in data/groups.js, the real API should count them from attendance records
  attendance: {
    math: { label: 'Math · MG-14', present: 20, total: 20 },
    crit: { label: 'Critical Thinking · CTG-05', present: 19, total: 19 }
  }
};