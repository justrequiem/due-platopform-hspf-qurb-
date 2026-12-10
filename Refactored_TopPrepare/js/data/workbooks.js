// Sample workbook data for the in-browser mock backend (api/mock.js).
export const workbooksData = {
  'in-progress': [
    { code: 'HW 20', subject: 'math', subjectLabel: 'Math', title: 'Quadratic Functions & Intercepts', due: 'Due Today, 23:59', urgent: true, late: false, stage: 2, stageLabel: 'Stage 2 of 3 · Guided Drills', meta: '~17 min left', action: 'Continue' },
    { code: 'HW 18', subject: 'crit', subjectLabel: 'Critical Thinking', title: 'Identifying Necessary Assumptions', due: 'Overdue · -20% max score', urgent: true, late: true, stage: 3, stageLabel: 'Stage 3 of 3 · Timed Mastery', meta: '~12 min left', action: 'Continue' },
    { code: 'HW 19', subject: 'crit', subjectLabel: 'Critical Thinking', title: 'Parallel Reasoning & Sufficient Assumptions', due: 'Due Mon, Dec 7', urgent: false, late: false, stage: 1, stageLabel: 'Stage 1 of 3 · Concept Check', meta: '~24 min left', action: 'Start' },
    { code: 'HW 21', subject: 'math', subjectLabel: 'Math', title: 'Advanced Polynomials & Vieta’s Formulas', due: 'Due Tue, Dec 8', urgent: false, late: false, stage: 1, stageLabel: 'Stage 1 of 3 · Concept Check', meta: '~30 min left', action: 'Start' },
    { code: 'HW 16', subject: 'math', subjectLabel: 'Math', title: 'Sequences, Series & Sigma Notation', due: 'Revision', urgent: false, late: false, stage: 2, stageLabel: 'Stage 2 of 3 · Guided Drills', meta: '~15 min left', action: 'Continue' }
  ],
  completed: [
    { code: 'HW 19', subject: 'math', subjectLabel: 'Math', title: 'Linear Inequalities & Absolute Value', score: '100%', late: false, stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '100 / 100 pts', action: 'Review' },
    { code: 'HW 17', subject: 'crit', subjectLabel: 'Critical Thinking', title: 'Deductive Argument Flaws & Fallacies', score: '96%', late: false, stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '96 / 100 pts', action: 'Review' },
    { code: 'HW 18', subject: 'math', subjectLabel: 'Math', title: 'Combinatorics: Permutations & Counting', score: '94%', late: false, stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '94 / 100 pts', action: 'Review' },
    { code: 'HW 16', subject: 'crit', subjectLabel: 'Critical Thinking', title: 'Strengthening & Weakening Claims', score: '74%', late: true, lateNote: 'Handed in late (-20% penalty)', stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '74 / 100 pts (93 raw)', action: 'Review' },
    { code: 'HW 17', subject: 'math', subjectLabel: 'Math', title: 'Coordinate Geometry & Circle Equations', score: '86%', late: false, stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '86 / 100 pts', action: 'Review' },
    { code: 'HW 15', subject: 'crit', subjectLabel: 'Critical Thinking', title: 'Main Conclusion & Principle Matching', score: '100%', late: false, stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '100 / 100 pts', action: 'Review' },
    { code: 'HW 15', subject: 'math', subjectLabel: 'Math', title: 'Conditional Probability & Tree Diagrams', score: '76%', late: true, lateNote: 'Handed in late (-20% penalty)', stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '76 / 100 pts (95 raw)', action: 'Review' }
  ]
};
