// Sample leaderboard data for the in-browser mock backend (api/mock.js).
export const leaderboardData = {
  group: {
    label: 'Average Scores · Top 5',
    avgBySubject: {
      total: 'Group Avg: 227.0',
      math: 'Group Avg: 114.2',
      crit: 'Group Avg: 112.8'
    },
    total: [
      { rank: 1, name: 'David Brooks', you: true, meta: '98.5% accuracy · 5 mocks', val: '237.0' },
      { rank: 2, name: 'Emily Dawson', you: false, meta: '96% accuracy · 6 mocks', val: '231.0' },
      { rank: 3, name: 'Lucas Mitchell', you: false, meta: '94% accuracy · 5 mocks', val: '226.0' },
      { rank: 4, name: 'Grace Whitaker', you: false, meta: '92.5% accuracy · 5 mocks', val: '223.0' },
      { rank: 5, name: 'Noah Gallagher', you: false, meta: '90.5% accuracy · 5 mocks', val: '218.0' }
    ],
    math: [
      { rank: 1, name: 'David Brooks', you: true, meta: '99% accuracy · 5 mocks', val: '119.0' },
      { rank: 2, name: 'Emily Dawson', you: false, meta: '97% accuracy · 6 mocks', val: '116.5' },
      { rank: 3, name: 'Lucas Mitchell', you: false, meta: '95% accuracy · 5 mocks', val: '114.0' },
      { rank: 4, name: 'Grace Whitaker', you: false, meta: '93% accuracy · 5 mocks', val: '111.5' },
      { rank: 5, name: 'Noah Gallagher', you: false, meta: '91% accuracy · 5 mocks', val: '110.0' }
    ],
    crit: [
      { rank: 1, name: 'David Brooks', you: true, meta: '98% accuracy · 4 mocks', val: '118.0' },
      { rank: 2, name: 'Emily Dawson', you: false, meta: '95% accuracy · 4 mocks', val: '114.5' },
      { rank: 3, name: 'Lucas Mitchell', you: false, meta: '93% accuracy · 4 mocks', val: '112.0' },
      { rank: 4, name: 'Grace Whitaker', you: false, meta: '92% accuracy · 5 mocks', val: '111.5' },
      { rank: 5, name: 'Noah Gallagher', you: false, meta: '90% accuracy · 5 mocks', val: '108.0' }
    ]
  },
  global: {
    label: 'Global Averages · Top 5',
    avgBySubject: {
      total: 'Global Avg: 236.8',
      math: 'Global Avg: 118.8',
      crit: 'Global Avg: 118.0'
    },
    total: [
      { rank: 1, name: 'Hannah Abbott', you: false, meta: '99.5% accuracy · 6 mocks', val: '239.0' },
      { rank: 2, name: 'Oliver Bennett', you: false, meta: '99% accuracy · 6 mocks', val: '238.0' },
      { rank: 3, name: 'David Brooks', you: true, meta: '98.5% accuracy · 5 mocks', val: '237.0' },
      { rank: 4, name: 'Charlotte Reid', you: false, meta: '98% accuracy · 5 mocks', val: '235.5' },
      { rank: 5, name: 'Sophia Turner', you: false, meta: '97.5% accuracy · 5 mocks', val: '234.5' }
    ],
    math: [
      { rank: 1, name: 'Hannah Abbott', you: false, meta: '100% accuracy · 6 mocks', val: '120.0' },
      { rank: 2, name: 'Oliver Bennett', you: false, meta: '99.5% accuracy · 6 mocks', val: '119.5' },
      { rank: 3, name: 'David Brooks', you: true, meta: '99% accuracy · 5 mocks', val: '119.0' },
      { rank: 4, name: 'Charlotte Reid', you: false, meta: '98% accuracy · 5 mocks', val: '118.0' },
      { rank: 5, name: 'Sophia Turner', you: false, meta: '97.5% accuracy · 5 mocks', val: '117.5' }
    ],
    crit: [
      { rank: 1, name: 'Hannah Abbott', you: false, meta: '99% accuracy · 6 mocks', val: '119.0' },
      { rank: 2, name: 'Oliver Bennett', you: false, meta: '98.5% accuracy · 6 mocks', val: '118.5' },
      { rank: 3, name: 'David Brooks', you: true, meta: '98% accuracy · 4 mocks', val: '118.0' },
      { rank: 4, name: 'Charlotte Reid', you: false, meta: '97.5% accuracy · 5 mocks', val: '117.5' },
      { rank: 5, name: 'Sophia Turner', you: false, meta: '97% accuracy · 5 mocks', val: '117.0' }
    ]
  }
};
