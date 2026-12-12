// Sample analytics for the in-browser mock backend (api/mock.js). A real backend returns the same shape.
// Mock scores are not stored here: api/mock.js reads them from data/mocks.js so the two views cannot disagree.
export const analyticsData = {
  activity: {
    platformMinutes: 767,
    drills: { done: 7, goal: 7 },
    officeHours: { done: 0, goal: 1 }
  },
  accuracy: 98.5,
  streakDays: 28,
  paceLimit: 120, // seconds per question a 60 min / 30 question paper allows
  // Average seconds per question for each subject, and its slowest topic
  pacing: {
    math: { perQuestion: 84, slowestTag: 'Parametric Roots', slowestSeconds: 118 },
    crit: { perQuestion: 92, slowestTag: 'Parallel Reasoning', slowestSeconds: 124 }
  },
  // shortcut: duplicates the totals in data/groups.js, the real API should count them from attendance records
  attendance: {
    math: { label: 'Math · MG-14', present: 20, total: 20 },
    crit: { label: 'Critical Thinking · CTG-05', present: 19, total: 19 }
  },
  // Questions the student bookmarked. savedOn is an ISO date.
  savedQuestions: [
    { id: 'sq-1', subjectKey: 'crit', topic: 'Necessary vs. Sufficient Assumption', source: 'CT Mock Test #03 · Q19', savedOn: '2026-11-29' },
    { id: 'sq-2', subjectKey: 'math', topic: 'Parametric Discriminant Bounds', source: 'Math Mock Test #03 · Q24', savedOn: '2026-11-28' },
    { id: 'sq-3', subjectKey: 'crit', topic: 'Parallel Reasoning', source: 'CT Pre-Mock Test #04 · Q8', savedOn: '2026-11-13' },
    { id: 'sq-4', subjectKey: 'math', topic: "Vieta's Formulas with Parameters", source: 'Math Pre-Mock Test #04 · Q27', savedOn: '2026-11-12' },
    { id: 'sq-5', subjectKey: 'math', topic: 'Conditional Probability Trees', source: 'Math Pre-Mock Test #03 · Q15', savedOn: '2026-11-07' }
  ]
};
