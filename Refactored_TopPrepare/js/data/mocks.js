// Sample mock-test data for the in-browser mock backend (api/mock.js). A real backend returns the same shape.
// Scores are out of scoreMax; raw is out of the paper's question count.
// Full mocks and pre-mocks share one format: 30 questions, 60 minutes.
const SPECS = {
  full: { word: 'Mock Test', count: 4, questions: 30, minutes: 60 },
  pre: { word: 'Pre-Mock Test', count: 4, questions: 30, minutes: 60 }
};

// Full mocks #01–#03 of each subject are completed. Averages match the leaderboard (Math 119.0, CT 118.0).
// Pre-mocks are all completed, with deliberately uneven scores.
const results = {
  full: {
    math: [{ raw: 29, score: 118, date: 'Nov 14' }, { raw: 30, score: 120, date: 'Nov 21' }, { raw: 30, score: 119, date: 'Nov 28' }],
    crit: [{ raw: 29, score: 117, date: 'Nov 15' }, { raw: 29, score: 118, date: 'Nov 22' }, { raw: 30, score: 119, date: 'Nov 29' }]
  },
  pre: {
    math: [{ raw: 14, score: 52, date: 'Oct 24' }, { raw: 20, score: 78, date: 'Nov 1' }, { raw: 24, score: 95, date: 'Nov 7' }, { raw: 28, score: 111, date: 'Nov 12' }],
    crit: [{ raw: 27, score: 104, date: 'Oct 25' }, { raw: 16, score: 61, date: 'Nov 2' }, { raw: 22, score: 88, date: 'Nov 8' }, { raw: 12, score: 43, date: 'Nov 13' }]
  }
};

const build = (key, short, kind) => {
  const spec = SPECS[kind];
  return Array.from({ length: spec.count }, (_, i) => {
    const nn = String(i + 1).padStart(2, '0');
    return {
      id: `${key}-${kind}-${nn}`,
      title: `${short} ${spec.word} #${nn}`,
      questions: spec.questions,
      minutes: spec.minutes,
      result: results[kind][key][i] || null
    };
  });
};

export const mocksData = {
  math: { label: 'Math', scoreMax: 120, full: build('math', 'Math', 'full'), pre: build('math', 'Math', 'pre') },
  crit: { label: 'Critical Thinking', scoreMax: 120, full: build('crit', 'CT', 'full'), pre: build('crit', 'CT', 'pre') }
};