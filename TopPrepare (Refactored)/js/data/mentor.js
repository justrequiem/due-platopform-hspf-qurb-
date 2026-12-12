// Sample mentor data for the in-browser mock backend (api/mock.js).
// A real backend returns the same shapes. Times are minutes since midnight.
export const mentors = {
  math: { name: 'Samuel Hartley', label: 'Math' },
  crit: { name: 'Diana Yorke', label: 'Critical Thinking' }
};

// Reference lists used by the booking and cancel menus
export const mentorTopics = {
  math: ['Algebra & Polynomials', 'Combinatorics & Probability', 'Coordinate Geometry'],
  crit: ['Relevant Selection', 'Finding Procedures', 'Identifying Similarity', 'Summarising the Main Conclusion', 'Drawing a Conclusion', 'Identifying an Assumption', 'Assessing the Impact of Additional Evidence', 'Detecting Reasoning Errors', 'Matching Arguments', 'Applying Principles']
};
export const cancelReasons = ['Schedule conflict', 'I feel unwell', 'I no longer need help', 'Booked by mistake', 'Other'];

// Weekly minutes per quota
export const quotaLimits = { 'math-oh': 120, 'crit-oh': 120 };

const hm = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const win = (id, subjectKey, windowTime, blocks) => ({
  id, type: 'Office Hours', subjectKey, windowTime,
  quotaKey: `${subjectKey}-oh`,
  blocks: blocks.map(([s, e]) => [hm(s), hm(e)]),
  bookings: []
});

export const mentorDays = [
  { dayLabel: 'Friday, December 04', windows: [
    win('w-fri-1', 'math', '18:30–21:30', []),
    win('w-fri-2', 'math', '21:30–22:30', [])
  ] },
  { dayLabel: 'Saturday, December 05', windows: [
    win('w-sat-1', 'math', '10:00–15:00', []),
    win('w-sat-2', 'crit', '16:00–21:30', [])
  ] },
  { dayLabel: 'Sunday, December 06', windows: [
    win('w-sun-1', 'crit', '10:00–21:00', [['10:00', '15:00'], ['18:00', '18:30']]),
    win('w-sun-2', 'math', '20:00–22:30', [])
  ] },
  { dayLabel: 'Monday, December 07', windows: [
    win('w-mon-1', 'crit', '13:00–16:30', [['13:00', '16:30']]),
    win('w-mon-2', 'math', '17:30–19:30', [['17:30', '18:00']])
  ] }
];

export const pastSessions = [
  { id: 'past-1', type: 'Office Hours', subjectKey: 'crit', mentor: mentors.crit.name, date: 'Tue, Nov 17', time: '15:00–15:30', duration: 30, confirmed: false },
  { id: 'past-2', type: 'Office Hours', subjectKey: 'math', mentor: mentors.math.name, date: 'Thu, Oct 22', time: '16:00–16:30', duration: 30, confirmed: true }
];
