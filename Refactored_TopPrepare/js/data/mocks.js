// Sample mock-test data for the in-browser mock backend (api/mock.js). A real backend returns the same shape.
// Scores are out of scoreMax; raw is out of the paper's question count.
const SPECS = {
  full: { word: 'Mock Test', count: 7, questions: 30, minutes: 60 },
  pre: { word: 'Pre-Mock Test', count: 4, questions: 15, minutes: 30 }
};

// The first three full mocks of each subject are completed. Averages match the leaderboard (Math 119.0, CT 118.0).
const results = {
  math: [{ raw: 29, score: 118, date: 'Nov 14' }, { raw: 30, score: 120, date: 'Nov 21' }, { raw: 30, score: 119, date: 'Nov 28' }],
  crit: [{ raw: 29, score: 117, date: 'Nov 15' }, { raw: 29, score: 118, date: 'Nov 22' }, { raw: 30, score: 119, date: 'Nov 29' }]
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
      result: (kind === 'full' && results[key][i]) || null
    };
  });
};

export const mocksData = {
  math: { label: 'Math', scoreMax: 120, full: build('math', 'Math', 'full'), pre: build('math', 'Math', 'pre') },
  crit: { label: 'Critical Thinking', scoreMax: 120, full: build('crit', 'CT', 'full'), pre: build('crit', 'CT', 'pre') }
};