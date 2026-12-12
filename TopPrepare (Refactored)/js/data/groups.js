// Sample group data for the in-browser mock backend (api/mock.js).
export const groupsData = {
  mg14: {
    code: 'MG-14',
    badge: 'MG-14 · Math',
    schedule: 'Tue, Thu, Sat · 15:00 – 16:00',
    nextTopic: 'Next Live Lesson: Advanced Polynomials & Roots',
    instructor: 'Arthur Pendelton',
    endTime: 'Today, 15:00 – Ends at 16:00',
    yourAvg: '119.0',
    groupAvg: '114.2',
    delta: '(+4.8)',
    attendance: '20/20',
    lessonsSubtitle: 'Math · Completed sessions & board PDFs',
    modules: ['Algebra & Polynomials', 'Combinatorics & Probability', 'Coordinate Geometry'],
    lessons: [
      { code: 'L20', module: 'Algebra & Polynomials', date: 'Thu, Dec 3', title: 'Quadratic Functions & Intercepts', hwStatus: 'HW 20 · Stage 2/3', hwType: 'pending' },
      { code: 'L19', module: 'Algebra & Polynomials', date: 'Tue, Dec 1', title: 'Linear Inequalities & Absolute Value', hwStatus: 'HW 19 · 100%', hwType: 'done' },
      { code: 'L18', module: 'Combinatorics & Probability', date: 'Sat, Nov 28', title: 'Combinatorics: Permutations & Counting', hwStatus: 'HW 18 · 94%', hwType: 'done' },
      { code: 'L17', module: 'Coordinate Geometry', date: 'Thu, Nov 26', title: 'Coordinate Geometry & Circle Equations', hwStatus: 'HW 17 · 86%', hwType: 'done' },
      { code: 'L16', module: 'Algebra & Polynomials', date: 'Tue, Nov 24', title: 'Sequences, Series & Sigma Notation', hwStatus: 'HW 16 · Stage 2/3', hwType: 'pending' },
      { code: 'L15', module: 'Combinatorics & Probability', date: 'Sat, Nov 21', title: 'Conditional Probability & Tree Diagrams', hwStatus: 'HW 15 · 76% (Late -20%)', hwType: 'late' }
    ],
    team: [
      { initials: 'AP', color: 'bg-blue-600', name: 'Arthur Pendelton', role: 'Math Instructor', email: 'arthur.pendelton@topprepare.edu' },
      { initials: 'SH', color: 'bg-purple-600', name: 'Samuel Hartley', role: 'Math Mentor', email: 'samuel.hartley@topprepare.edu' }
    ]
  },
  ctg05: {
    code: 'CTG-05',
    badge: 'CTG-05 · Critical Thinking',
    schedule: 'Mon, Wed, Fri · 16:30 – 18:00',
    nextTopic: 'Next Live Lesson: Drawing Necessary Inferences',
    instructor: 'Claire Vance',
    endTime: 'Mon, Dec 7 · 16:30 – Ends at 18:00',
    yourAvg: '118.0',
    groupAvg: '112.8',
    delta: '(+5.2)',
    attendance: '19/19',
    lessonsSubtitle: 'Critical Thinking · Completed seminars & logic guides',
    modules: ['Argument Analysis', 'Assumptions & Flaws', 'Inference & Principle'],
    lessons: [
      { code: 'L19', module: 'Argument Analysis', date: 'Fri, Dec 4', title: 'Parallel Reasoning & Sufficient Assumptions', hwStatus: 'HW 19 · Stage 1/3', hwType: 'pending' },
      { code: 'L18', module: 'Assumptions & Flaws', date: 'Wed, Dec 2', title: 'Identifying Necessary Assumptions', hwStatus: 'HW 18 · Overdue (-20%)', hwType: 'late' },
      { code: 'L17', module: 'Assumptions & Flaws', date: 'Mon, Nov 30', title: 'Deductive Argument Flaws & Fallacies', hwStatus: 'HW 17 · 96%', hwType: 'done' },
      { code: 'L16', module: 'Argument Analysis', date: 'Fri, Nov 27', title: 'Strengthening & Weakening Claims', hwStatus: 'HW 16 · 74% (Late -20%)', hwType: 'late' },
      { code: 'L15', module: 'Inference & Principle', date: 'Wed, Nov 25', title: 'Main Conclusion & Principle Matching', hwStatus: 'HW 15 · 100%', hwType: 'done' }
    ],
    team: [
      { initials: 'CV', color: 'bg-violet-600', name: 'Claire Vance', role: 'Critical Thinking Instructor', email: 'claire.vance@topprepare.edu' },
      { initials: 'DY', color: 'bg-blue-600', name: 'Diana Yorke', role: 'Critical Thinking Mentor', email: 'diana.yorke@topprepare.edu' }
    ]
  }
};
