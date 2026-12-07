type ThemeMode = 'auto' | 'light' | 'dark';
type ViewTarget = 'dashboard' | 'workbooks' | 'my-group' | 'book-mentor' | 'guidelines';
type Scope = 'group' | 'global';
type Subject = 'total' | 'math' | 'crit';
type WorkbookStatus = 'in-progress' | 'completed';
type WorkbookSubject = 'all' | 'math' | 'crit';
type GroupKey = 'mg14' | 'ctg05';

interface LeaderItem {
rank: number;
name: string;
you: boolean;
meta: string;
val: string;
}

interface WorkbookItem {
code: string;
subject: 'math' | 'crit';
subjectLabel: string;
title: string;
due?: string;
urgent?: boolean;
score?: string;
stage: number;
stageLabel: string;
meta: string;
action: string;
}

interface LessonItem {
code: string;
date: string;
title: string;
hwStatus: string;
hwDone: boolean;
}

interface TeamMember {
initials: string;
color: string;
name: string;
role: string;
email: string;
}

interface RosterMember {
rank: number;
name: string;
you: boolean;
score: string;
streak: string;
}

interface GroupData {
code: string;
badge: string;
schedule: string;
nextTopic: string;
instructor: string;
endTime: string;
yourAvg: string;
groupAvg: string;
delta: string;
attendance: string;
lessonsSubtitle: string;
lessonCount: string;
rosterCount: string;
lessons: LessonItem\[\];
team: TeamMember\[\];
members: RosterMember\[\];
}

let studentFullName = 'David Brooks';

// 1. Auto / Light / Dark Theme Switcher
const themeModes: ThemeMode\[\] = \['auto', 'light', 'dark'\];
let currentModeIndex = 1;
const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const themeToggle = document.getElementById('theme-toggle') as HTMLButtonElement | null;
const themeLabel = document.getElementById('theme-label');
const themeIcon = document.querySelector('#theme-icon use') as SVGUseElement | null;

const applyTheme = (): void => {
const mode = themeModes\[currentModeIndex\];
const resolved = mode === 'auto' ? (systemDarkQuery.matches ? 'dark' : 'light') : mode;
document.documentElement.setAttribute('data-theme', resolved);

if (!themeLabel || !themeIcon) return;
if (mode === 'auto') {
themeLabel.textContent = 'Theme: Auto';
themeIcon.setAttribute('href', '#ic-monitor');
} else if (mode === 'light') {
themeLabel.textContent = 'Theme: Light';
themeIcon.setAttribute('href', '#ic-sun');
} else {
themeLabel.textContent = 'Theme: Dark';
themeIcon.setAttribute('href', '#ic-moon');
}
};

systemDarkQuery.addEventListener('change', () => {
if (themeModes\[currentModeIndex\] === 'auto') applyTheme();
});

themeToggle?.addEventListener('click', () => {
currentModeIndex = (currentModeIndex + 1) % themeModes.length;
applyTheme();
});
applyTheme();

// 2. View Navigation Switcher
let currentActiveView: ViewTarget = 'dashboard';
const allViews: ViewTarget\[\] = \['dashboard', 'workbooks', 'my-group', 'book-mentor', 'guidelines'\];

const switchView = (targetView: ViewTarget): void => {
currentActiveView = targetView;
allViews.forEach((v) => {
const panel = document.getElementById(`view-${v}`) as HTMLElement | null;
if (panel) panel.hidden = v !== targetView;
});

const eyebrow = document.getElementById('header-eyebrow');
const title = document.getElementById('header-title');

if (targetView === 'dashboard') {
if (eyebrow) eyebrow.textContent = 'Saturday, Dec 5 · Exam Readiness';
if (title) title.textContent = `Welcome back, ${studentFullName}`;
} else if (targetView === 'workbooks') {
if (eyebrow) eyebrow.textContent = 'Guided Practice & Mastery';
if (title) title.textContent = 'Smart Workbooks';
} else if (targetView === 'my-group') {
if (eyebrow) eyebrow.textContent = 'Enrolled Study Groups';
if (title) title.textContent = 'My Group';
} else if (targetView === 'book-mentor') {
if (eyebrow) eyebrow.textContent = 'Academic Support';
if (title) title.textContent = 'Book Mentor';
} else if (targetView === 'guidelines') {
if (eyebrow) eyebrow.textContent = 'Student Handbook';
if (title) title.textContent = 'Platform Guidelines';
}

document.querySelectorAll('.nav-view-btn').forEach((btn) => {
const active = btn.dataset.viewTarget === targetView;
const isCompact = btn.dataset.viewTarget === 'guidelines';
btn.setAttribute('aria-current', active ? 'page' : 'false');
if (isCompact) {
btn.className = active
? 'nav-view-btn flex min-h-\[36px\] w-full items-center gap-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/70 px-3 text-left text-xs font-bold text-blue-700 dark:text-blue-300 ring-1 ring-blue-200/70 dark:ring-blue-800/60 transition-colors'
: 'nav-view-btn flex min-h-\[36px\] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors';
} else {
btn.className = active
? 'nav-view-btn flex min-h-\[44px\] w-full items-center gap-3 rounded-xl bg-blue-50 dark:bg-blue-950/70 px-3 text-left text-sm font-bold text-blue-700 dark:text-blue-300 ring-1 ring-blue-200/70 dark:ring-blue-800/60 transition-colors'
: 'nav-view-btn flex min-h-\[44px\] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors';
}
});

document.querySelectorAll('.mobile-view-btn').forEach((btn) => {
const active = btn.dataset.viewTarget === targetView;
btn.setAttribute('aria-current', active ? 'page' : 'false');
btn.className = active
? 'mobile-view-btn flex flex-col items-center gap-0.5 px-2.5 py-1 text-blue-600'
: 'mobile-view-btn flex flex-col items-center gap-0.5 px-2.5 py-1 text-slate-500';
});

window.scrollTo({ top: 0 });
};

document.querySelectorAll('\[data-view-target\]').forEach((el) => {
el.addEventListener('click', () => {
const target = el.dataset.viewTarget as ViewTarget | undefined;
if (target) switchView(target);
});
});

// 3. Compact Profile Settings Modal (Auto-Closes on Save)
const openModal = (modalId: string): void => {
const modal = document.getElementById(modalId);
if (!modal) return;
modal.hidden = false;
const firstInput = modal.querySelector('input, select, button:not(\[data-close-modal\])');
firstInput?.focus();
};

const closeModal = (modalId: string): void => {
const modal = document.getElementById(modalId);
if (modal) modal.hidden = true;
};

document.querySelectorAll('\[data-open-modal\]').forEach((trigger) => {
trigger.addEventListener('click', () => {
const targetId = trigger.dataset.openModal;
if (targetId) openModal(targetId);
});
});

document.querySelectorAll('\[data-close-modal\]').forEach((closer) => {
closer.addEventListener('click', () => {
const targetId = closer.dataset.closeModal;
if (targetId) closeModal(targetId);
});
});

const settingsModal = document.getElementById('settings-modal');
settingsModal?.addEventListener('click', (e: MouseEvent) => {
if (e.target === settingsModal) closeModal('settings-modal');
});

document.addEventListener('keydown', (e: KeyboardEvent) => {
if (e.key === 'Escape') closeModal('settings-modal');
});

const settingsForm = document.getElementById('profile-settings-form') as HTMLFormElement | null;
settingsForm?.addEventListener('submit', (e: SubmitEvent) => {
e.preventDefault();
const nameInput = document.getElementById('settings-name') as HTMLInputElement | null;
const targetInput = document.getElementById('settings-target') as HTMLInputElement | null;
const nextName = nameInput?.value.trim() || 'David Brooks';
const nextTarget = targetInput?.value.trim() || '240';

studentFullName = nextName;
const initials = nextName
.split(/\\s+/)
.map((part) => part\[0\]?.toUpperCase() ?? '')
.slice(0, 2)
.join('') || 'DB';

const sidebarName = document.getElementById('sidebar-user-name');
const sidebarAvatar = document.getElementById('sidebar-avatar');
const sidebarTarget = document.getElementById('sidebar-user-target');
const headerTitle = document.getElementById('header-title');

if (sidebarName) sidebarName.textContent = studentFullName;
if (sidebarAvatar) sidebarAvatar.textContent = initials;
if (sidebarTarget) sidebarTarget.textContent = `Score: 237 / ${nextTarget}`;
if (headerTitle && currentActiveView === 'dashboard') {
headerTitle.textContent = `Welcome back, ${studentFullName}`;
}

closeModal('settings-modal');
});

// 4. Live Workshops Dropdown
const workshopsBtn = document.getElementById('workshops-btn') as HTMLButtonElement | null;
const workshopsMenu = document.getElementById('workshops-menu') as HTMLElement | null;
const workshopsWrapper = document.getElementById('workshops-wrapper');

workshopsBtn?.addEventListener('click', (e: MouseEvent) => {
e.stopPropagation();
if (!workshopsMenu) return;
const isOpen = !workshopsMenu.hidden;
workshopsMenu.hidden = isOpen;
workshopsBtn.setAttribute('aria-expanded', String(!isOpen));
});

document.addEventListener('click', (e: MouseEvent) => {
if (workshopsMenu && e.target instanceof Node && !workshopsWrapper?.contains(e.target)) {
workshopsMenu.hidden = true;
workshopsBtn?.setAttribute('aria-expanded', 'false');
}
});

// 5. Dashboard Checklist Toggle
const updateBadge = (): void => {
const rows = document.querySelectorAll('#study-tasks .task-row').length;
const done = document.querySelectorAll('#study-tasks .task-toggle.bg-emerald-500').length;
const badge = document.getElementById('completion-badge');
if (badge) badge.textContent = `${done} / ${rows} Done`;
};

document.querySelectorAll('.task-toggle').forEach((btn) => {
btn.addEventListener('click', () => {
const row = btn.closest('.task-row');
const title = row?.querySelector('.task-title');
const isDone = btn.classList.contains('bg-emerald-500');
if (isDone) {
btn.classList.remove('bg-emerald-500', 'text-white');
btn.classList.add('border-2', 'border-slate-300', 'text-transparent');
row?.classList.remove('opacity-65');
title?.classList.remove('line-through', 'text-slate-600');
} else {
btn.classList.add('bg-emerald-500', 'text-white');
btn.classList.remove('border-2', 'border-slate-300', 'text-transparent');
row?.classList.add('opacity-65');
title?.classList.add('line-through', 'text-slate-600');
}
updateBadge();
});
});

// 6. Dashboard Leaderboard
let activeScope: Scope = 'group';
let activeSubject: Subject = 'total';

const leaderboardData: Record<Scope, { label: string; avg: string } & Record<Subject, LeaderItem\[\]>> = {
group: {
label: 'NUET MG-14 Top 5',
avg: 'Group Avg: 227',
total: \[
{ rank: 1, name: 'David Brooks', you: true, meta: 'Math 119.0 · Crit 118.0 · 28d streak', val: '237' },
{ rank: 2, name: 'Emily Dawson', you: false, meta: 'Math 116.5 · Crit 114.5 · 60d streak', val: '231' },
{ rank: 3, name: 'Lucas Mitchell', you: false, meta: 'Math 114.0 · Crit 112.0 · 57d streak', val: '226' },
{ rank: 4, name: 'Grace Whitaker', you: false, meta: 'Math 111.5 · Crit 111.5 · 56d streak', val: '223' },
{ rank: 5, name: 'Noah Gallagher', you: false, meta: 'Math 110.0 · Crit 108.0 · 55d streak', val: '218' },
\],
math: \[
{ rank: 1, name: 'David Brooks', you: true, meta: '99% accuracy · 5 official mocks', val: '119.0' },
{ rank: 2, name: 'Emily Dawson', you: false, meta: '97% accuracy · 6 official mocks', val: '116.5' },
{ rank: 3, name: 'Lucas Mitchell', you: false, meta: '95% accuracy · 5 official mocks', val: '114.0' },
{ rank: 4, name: 'Grace Whitaker', you: false, meta: '93% accuracy · 5 official mocks', val: '111.5' },
{ rank: 5, name: 'Noah Gallagher', you: false, meta: '91% accuracy · 5 official mocks', val: '110.0' },
\],
crit: \[
{ rank: 1, name: 'David Brooks', you: true, meta: '98% accuracy · 4 official mocks', val: '118.0' },
{ rank: 2, name: 'Emily Dawson', you: false, meta: '95% accuracy · 4 official mocks', val: '114.5' },
{ rank: 3, name: 'Lucas Mitchell', you: false, meta: '93% accuracy · 4 official mocks', val: '112.0' },
{ rank: 4, name: 'Grace Whitaker', you: false, meta: '92% accuracy · 5 official mocks', val: '111.5' },
{ rank: 5, name: 'Noah Gallagher', you: false, meta: '90% accuracy · 5 official mocks', val: '108.0' },
\],
},
global: {
label: 'All Groups · Top 5 Globally',
avg: 'Global Avg: 214',
total: \[
{ rank: 1, name: 'Hannah Abbott', you: false, meta: 'NUET MG-04 · Math 120.0 · Crit 119.0', val: '239' },
{ rank: 2, name: 'Oliver Bennett', you: false, meta: 'NUET MG-09 · Math 119.5 · Crit 118.5', val: '238' },
{ rank: 3, name: 'David Brooks', you: true, meta: 'NUET MG-14 · Math 119.0 · Crit 118.0', val: '237' },
{ rank: 4, name: 'Charlotte Reid', you: false, meta: 'NUET MG-02 · Math 118.0 · Crit 117.5', val: '235.5' },
{ rank: 5, name: 'Sophia Turner', you: false, meta: 'NUET MG-11 · Math 117.5 · Crit 117.0', val: '234.5' },
\],
math: \[
{ rank: 1, name: 'Hannah Abbott', you: false, meta: 'NUET MG-04 · 100% accuracy', val: '120.0' },
{ rank: 2, name: 'Oliver Bennett', you: false, meta: 'NUET MG-09 · 99.5% accuracy', val: '119.5' },
{ rank: 3, name: 'David Brooks', you: true, meta: 'NUET MG-14 · 99% accuracy', val: '119.0' },
{ rank: 4, name: 'Charlotte Reid', you: false, meta: 'NUET MG-02 · 98% accuracy', val: '118.0' },
{ rank: 5, name: 'Sophia Turner', you: false, meta: 'NUET MG-11 · 97.5% accuracy', val: '117.5' },
\],
crit: \[
{ rank: 1, name: 'Hannah Abbott', you: false, meta: 'CTG-01 · 99% accuracy', val: '119.0' },
{ rank: 2, name: 'Oliver Bennett', you: false, meta: 'CTG-03 · 98.5% accuracy', val: '118.5' },
{ rank: 3, name: 'David Brooks', you: true, meta: 'CTG-05 · 98% accuracy', val: '118.0' },
{ rank: 4, name: 'Charlotte Reid', you: false, meta: 'CTG-02 · 97.5% accuracy', val: '117.5' },
{ rank: 5, name: 'Sophia Turner', you: false, meta: 'CTG-04 · 97% accuracy', val: '117.0' },
\],
},
};

const renderLeaderboard = (): void => {
const scopeObj = leaderboardData\[activeScope\];
const rows = scopeObj\[activeSubject\];
const scopeLabel = document.getElementById('lb-scope-label');
const avgLabel = document.getElementById('lb-avg-label');
const listEl = document.getElementById('leaderboard-list');
if (scopeLabel) scopeLabel.textContent = scopeObj.label;
if (avgLabel) avgLabel.textContent = scopeObj.avg;
if (!listEl) return;

listEl.innerHTML = rows
.map(
(item) => `<li class="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${item.you ? 'bg-blue-50/90 dark:bg-blue-950/50 ring-1 ring-blue-200 dark:ring-blue-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}"> <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full ${item.rank === 1 ? 'bg-amber-400 text-slate-950' : item.rank === 2 ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200' : item.rank === 3 ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300' : 'text-slate-400'} text-xs font-extrabold tabular-nums">${item.rank}</span> <div class="min-w-0 flex-1"> <p class="truncate text-sm ${item.you ? 'font-extrabold text-blue-950 dark:text-blue-100' : 'font-bold text-slate-800 dark:text-slate-100'}"> ${item.name} ${item.you ? '<span class="ml-1 text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">(You)</span>' : ''} </p> <p class="truncate text-[11px] font-medium text-slate-400 tabular-nums">${item.meta}</p> </div> <span class="shrink-0 text-sm font-black ${item.you ? 'text-blue-950 dark:text-white' : 'text-slate-800 dark:text-slate-200'} tabular-nums">${item.val}</span> </li>`
)
.join('');
};

document.querySelectorAll('.scope-btn').forEach((btn) => {
btn.addEventListener('click', () => {
const scope = btn.dataset.scope as Scope | undefined;
if (!scope) return;
activeScope = scope;
document.querySelectorAll('.scope-btn').forEach((b) => {
const isSelected = b.dataset.scope === activeScope;
b.setAttribute('aria-pressed', String(isSelected));
b.className = isSelected
? 'scope-btn inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-extrabold text-white shadow-xs transition-all'
: 'scope-btn inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 transition-all';
});
renderLeaderboard();
});
});

document.querySelectorAll('.lb-tab').forEach((tab) => {
tab.addEventListener('click', () => {
const subject = tab.dataset.tab as Subject | undefined;
if (!subject) return;
activeSubject = subject;
document.querySelectorAll('.lb-tab').forEach((t) => {
const isSelected = t.dataset.tab === activeSubject;
t.setAttribute('aria-selected', String(isSelected));
t.className = isSelected
? 'lb-tab min-h-\[34px\] rounded-lg text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all'
: 'lb-tab min-h-\[34px\] rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 transition-all';
});
renderLeaderboard();
});
});

renderLeaderboard();

// 7. Smart Workbooks with Dynamic Filter Counts
let activeWbStatus: WorkbookStatus = 'in-progress';
let activeWbSubject: WorkbookSubject = 'all';

const workbooksData: Record<WorkbookStatus, WorkbookItem\[\]> = {
'in-progress': \[
{ code: 'HW 20', subject: 'math', subjectLabel: 'Math · NUET MG-14', title: 'Quadratic Functions & Intercepts', due: 'Due Today, 23:59', urgent: true, stage: 2, stageLabel: 'Stage 2 of 3 · Guided Drills', meta: '\~17 min left', action: 'Continue' },
{ code: 'HW 19', subject: 'crit', subjectLabel: 'Critical Thinking · CTG-05', title: 'Parallel Reasoning & Sufficient Assumptions', due: 'Due Mon, Dec 7', urgent: false, stage: 1, stageLabel: 'Stage 1 of 3 · Concept Check', meta: '\~24 min left', action: 'Start' },
{ code: 'HW 21', subject: 'math', subjectLabel: 'Math · NUET MG-14', title: 'Advanced Polynomials & Vieta’s Formulas', due: 'Due Tue, Dec 8', urgent: false, stage: 1, stageLabel: 'Stage 1 of 3 · Concept Check', meta: '\~30 min left', action: 'Start' },
{ code: 'HW 18', subject: 'crit', subjectLabel: 'Critical Thinking · CTG-05', title: 'Identifying Necessary Assumptions', due: 'Due Wed, Dec 9', urgent: false, stage: 3, stageLabel: 'Stage 3 of 3 · Timed Mastery', meta: '\~12 min left', action: 'Continue' },
{ code: 'HW 16', subject: 'math', subjectLabel: 'Math · NUET MG-14', title: 'Sequences, Series & Sigma Notation', due: 'Revision', urgent: false, stage: 2, stageLabel: 'Stage 2 of 3 · Guided Drills', meta: '\~15 min left', action: 'Continue' },
\],
completed: \[
{ code: 'HW 19', subject: 'math', subjectLabel: 'Math · NUET MG-14', title: 'Linear Inequalities & Absolute Value', score: '100%', stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '100 / 100 pts', action: 'Review' },
{ code: 'HW 17', subject: 'crit', subjectLabel: 'Critical Thinking · CTG-05', title: 'Deductive Argument Flaws & Fallacies', score: '96%', stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '96 / 100 pts', action: 'Review' },
{ code: 'HW 18', subject: 'math', subjectLabel: 'Math · NUET MG-14', title: 'Combinatorics: Permutations & Counting', score: '94%', stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '94 / 100 pts', action: 'Review' },
{ code: 'HW 16', subject: 'crit', subjectLabel: 'Critical Thinking · CTG-05', title: 'Strengthening & Weakening Claims', score: '93%', stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '93 / 100 pts', action: 'Review' },
{ code: 'HW 17', subject: 'math', subjectLabel: 'Math · NUET MG-14', title: 'Coordinate Geometry & Circle Equations', score: '86%', stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '86 / 100 pts', action: 'Review' },
{ code: 'HW 15', subject: 'crit', subjectLabel: 'Critical Thinking · CTG-05', title: 'Main Conclusion & Principle Matching', score: '100%', stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '100 / 100 pts', action: 'Review' },
\],
};

const filterBySubject = (items: WorkbookItem\[\]): WorkbookItem\[\] =>
items.filter((item) => (activeWbSubject === 'all' ? true : item.subject === activeWbSubject));

const renderWorkbooks = (): void => {
const isDone = activeWbStatus === 'completed';
const inProgressFiltered = filterBySubject(workbooksData\['in-progress'\]);
const completedFiltered = filterBySubject(workbooksData\['completed'\]);
const list = isDone ? completedFiltered : inProgressFiltered;

const inProgressTab = document.querySelector('.wb-tab\[data-wb-tab="in-progress"\]');
const completedTab = document.querySelector('.wb-tab\[data-wb-tab="completed"\]');
if (inProgressTab) inProgressTab.textContent = `In Progress (${inProgressFiltered.length})`;
if (completedTab) completedTab.textContent = `Completed (${completedFiltered.length})`;

const heroTitle = document.getElementById('wb-hero-title');
const heroDoneCount = document.getElementById('wb-hero-done-count');
const statActive = document.getElementById('wb-stat-active');
const statDone = document.getElementById('wb-stat-done');
const subtitle = document.getElementById('workbooks-subtitle');
const listEl = document.getElementById('workbooks-list');

if (heroTitle) {
heroTitle.textContent = isDone
? `${completedFiltered.length} Workbooks Completed`
: `${inProgressFiltered.length} Workbooks In Progress`;
}
if (heroDoneCount) heroDoneCount.textContent = `${completedFiltered.length} Workbooks`;
if (statActive) statActive.textContent = String(inProgressFiltered.length);
if (statDone) statDone.textContent = String(completedFiltered.length);

if (subtitle) {
subtitle.textContent = isDone
? 'Completed · All 3 mastery stages finished'
: 'In Progress · 3-stage mastery progression';
}
if (!listEl) return;

listEl.innerHTML = list
.map((wb) => {
const stagesHtml = \[1, 2, 3\]
.map((n) => {
const filled = isDone || n < wb.stage;
const current = !isDone && n === wb.stage;
const cls = filled
? 'bg-emerald-500'
: current
? 'bg-blue-600'
: 'bg-slate-200 dark:bg-slate-700';
return `<span class="h-1.5 flex-1 rounded-full ${cls}"></span>`;
})
.join('');

```
  const badgeRight = isDone
    ? `<span class="rounded-full bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">${wb.score ?? ''}</span>`
    : `<span class="text-[11px] font-bold ${wb.urgent ? 'text-rose-600' : 'text-slate-500 dark:text-slate-400'}">${wb.due ?? ''}</span>`;

  return `
    <article class="rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 p-4 ring-1 ring-slate-200/60 dark:ring-slate-800">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="rounded-md ${wb.subject === 'math' ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300' : 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300'} px-2 py-0.5 text-xs font-extrabold">${wb.code}</span>
          <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${wb.subjectLabel}</span>
        </div>
        ${badgeRight}
      </div>

      <div class="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <h3 class="truncate text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">${wb.title}</h3>
          <div class="mt-2 flex items-center gap-3">
            <div class="flex w-36 items-center gap-1">${stagesHtml}</div>
            <span class="text-xs font-semibold text-slate-500 dark:text-slate-400">${wb.stageLabel}</span>
          </div>
        </div>

        <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <span class="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">${wb.meta}</span>
          <button type="button" class="min-h-[38px] rounded-xl ${!isDone && wb.urgent ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-slate-50'} px-3.5 text-xs font-extrabold transition-colors">
            ${wb.action}
          </button>
        </div>
      </div>
    </article>
  `;
})
.join('');

```

};

document.querySelectorAll('.wb-tab').forEach((tab) => {
tab.addEventListener('click', () => {
const status = tab.dataset.wbTab as WorkbookStatus | undefined;
if (!status) return;
activeWbStatus = status;
document.querySelectorAll('.wb-tab').forEach((t) => {
const isSelected = t.dataset.wbTab === activeWbStatus;
t.setAttribute('aria-selected', String(isSelected));
t.className = isSelected
? 'wb-tab min-h-\[34px\] rounded-lg px-3 text-xs font-extrabold bg-blue-600 text-white shadow-xs transition-all tabular-nums'
: 'wb-tab min-h-\[34px\] rounded-lg px-3 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all tabular-nums';
});
renderWorkbooks();
});
});

document.querySelectorAll('.wb-subj-tab').forEach((tab) => {
tab.addEventListener('click', () => {
const subj = tab.dataset.wbSubject as WorkbookSubject | undefined;
if (!subj) return;
activeWbSubject = subj;
document.querySelectorAll('.wb-subj-tab').forEach((t) => {
const isSelected = t.dataset.wbSubject === activeWbSubject;
t.setAttribute('aria-selected', String(isSelected));
t.className = isSelected
? 'wb-subj-tab min-h-\[34px\] rounded-lg px-3 text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all'
: 'wb-subj-tab min-h-\[34px\] rounded-lg px-3 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 transition-all';
});
renderWorkbooks();
});
});

renderWorkbooks();

// 8. My Group Data & Switcher (NUET MG-14 / CTG-05)
const groupsData: Record<GroupKey, GroupData> = {
mg14: {
code: 'NUET MG-14',
badge: 'NUET MG-14 · Mathematics',
schedule: 'Tue, Thu, Sat · 15:00 – 16:00',
nextTopic: 'Next Live Lesson: Advanced Polynomials & Roots',
instructor: 'Arthur Pendelton',
endTime: 'Today, 15:00 – Ends at 16:00',
yourAvg: '119.0',
groupAvg: '113.5',
delta: '+5.5 pts',
attendance: '20/20',
lessonsSubtitle: 'Math · Completed sessions & board PDFs',
lessonCount: '20 Lessons',
rosterCount: '12 Students',
lessons: \[
{ code: 'L20', date: 'Thu, Dec 3', title: 'Quadratic Functions & Vertex Form', hwStatus: 'HW 20 · Stage 2/3', hwDone: false },
{ code: 'L19', date: 'Tue, Dec 1', title: 'Linear Inequalities & Absolute Value', hwStatus: 'HW 19 · 100%', hwDone: true },
{ code: 'L18', date: 'Sat, Nov 28', title: 'Combinatorics: Permutations & Counting', hwStatus: 'HW 18 · 100%', hwDone: true },
{ code: 'L17', date: 'Thu, Nov 26', title: 'Coordinate Geometry & Circle Equations', hwStatus: 'HW 17 · 100%', hwDone: true },
\],
team: \[
{ initials: 'AP', color: 'bg-blue-600', name: 'Arthur Pendelton', role: 'Lead Math Instructor · NUET MG-14', email: 'arthur.pendelton@topprepare.edu' },
{ initials: 'EC', color: 'bg-emerald-600', name: 'Eleanor Chambers', role: 'Personal Study Mentor', email: 'eleanor.chambers@topprepare.edu' },
\],
members: \[
{ rank: 1, name: 'David Brooks', you: true, score: '119.0', streak: '28d' },
{ rank: 2, name: 'Emily Dawson', you: false, score: '116.5', streak: '60d' },
{ rank: 3, name: 'Lucas Mitchell', you: false, score: '114.0', streak: '57d' },
{ rank: 4, name: 'Grace Whitaker', you: false, score: '111.5', streak: '56d' },
{ rank: 5, name: 'Noah Gallagher', you: false, score: '110.0', streak: '55d' },
\],
},
ctg05: {
code: 'CTG-05',
badge: 'CTG-05 · Critical Thinking',
schedule: 'Mon, Wed, Fri · 16:30 – 18:00',
nextTopic: 'Next Live Lesson: Parallel Reasoning & Sufficient Assumptions',
instructor: 'Claire Vance',
endTime: 'Mon, Dec 7 · 16:30 – Ends at 18:00',
yourAvg: '118.0',
groupAvg: '113.5',
delta: '+4.5 pts',
attendance: '19/19',
lessonsSubtitle: 'Critical Thinking · Completed seminars & logic guides',
lessonCount: '19 Lessons',
rosterCount: '10 Students',
lessons: \[
{ code: 'L19', date: 'Fri, Dec 4', title: 'Deductive Argument Flaws & Fallacies', hwStatus: 'HW 19 · 100%', hwDone: true },
{ code: 'L18', date: 'Wed, Dec 2', title: 'Identifying Underlying Assumptions', hwStatus: 'HW 18 · 100%', hwDone: true },
{ code: 'L17', date: 'Mon, Nov 30', title: 'Strengthening & Weakening Claims', hwStatus: 'HW 17 · 100%', hwDone: true },
{ code: 'L16', date: 'Fri, Nov 27', title: 'Main Conclusion & Principle Matching', hwStatus: 'HW 16 · 100%', hwDone: true },
\],
team: \[
{ initials: 'CV', color: 'bg-violet-600', name: 'Claire Vance', role: 'Critical Thinking Instructor · CTG-05', email: 'claire.vance@topprepare.edu' },
{ initials: 'EC', color: 'bg-emerald-600', name: 'Eleanor Chambers', role: 'Personal Study Mentor', email: 'eleanor.chambers@topprepare.edu' },
\],
members: \[
{ rank: 1, name: 'David Brooks', you: true, score: '118.0', streak: '28d' },
{ rank: 2, name: 'Hannah Abbott', you: false, score: '116.0', streak: '60d' },
{ rank: 3, name: 'Emily Dawson', you: false, score: '114.5', streak: '60d' },
{ rank: 4, name: 'Lucas Mitchell', you: false, score: '112.0', streak: '57d' },
{ rank: 5, name: 'Grace Whitaker', you: false, score: '111.5', streak: '56d' },
\],
},
};

const setTextContent = (id: string, value: string): void => {
const el = document.getElementById(id);
if (el) el.textContent = value;
};

const renderGroup = (groupKey: GroupKey): void => {
const g = groupsData\[groupKey\];
setTextContent('group-badge', g.badge);
setTextContent('group-schedule', g.schedule);
setTextContent('next-topic', g.nextTopic);
setTextContent('group-instructor', g.instructor);
setTextContent('group-endtime', g.endTime);
setTextContent('stat-your-avg', g.yourAvg);
setTextContent('stat-group-avg', g.groupAvg);
setTextContent('stat-delta', g.delta);
setTextContent('stat-attendance', g.attendance);
setTextContent('lessons-subtitle', g.lessonsSubtitle);
setTextContent('lesson-count-badge', g.lessonCount);
setTextContent('team-group-name', g.code);
setTextContent('roster-count', g.rosterCount);

const lessonsList = document.getElementById('group-lessons-list');
if (lessonsList) {
lessonsList.innerHTML = g.lessons
.map(
(l) => `<article class="min-w-0 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 p-4 ring-1 ring-slate-200/60 dark:ring-slate-800"> <div class="flex flex-wrap items-center justify-between gap-2"> <div class="flex items-center gap-2 min-w-0"> <span class="rounded-md bg-blue-100 dark:bg-blue-950 px-2 py-0.5 text-xs font-extrabold text-blue-700 dark:text-blue-300">${l.code}</span> <span class="text-xs font-semibold text-slate-500">${l.date}</span> </div> <span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${l.hwDone ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' : 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300'}"> ${l.hwDone ? '<svg class="icon icon-sm" aria-hidden="true"><use href="#ic-check-circle"/></svg>' : ''} ${l.hwStatus} </span> </div> <h3 class="mt-2 truncate text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">${l.title}</h3> <div class="mt-3 flex flex-wrap gap-2"> <button type="button" class="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-slate-100 transition-colors"> <svg class="icon icon-sm text-blue-600" aria-hidden="true"><use href="#ic-play-circle"/></svg> Recording </button> <button type="button" class="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-slate-100 transition-colors"> <svg class="icon icon-sm text-indigo-600" aria-hidden="true"><use href="#ic-file-text"/></svg> Notes PDF </button> <button type="button" class="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 ring-1 ring-slate-200 dark:ring-slate-700 hover:bg-slate-100 transition-colors"> <svg class="icon icon-sm text-violet-600" aria-hidden="true"><use href="#ic-pen-tool"/></svg> Board </button> </div> </article>`
)
.join('');
}

const teamList = document.getElementById('group-team-list');
if (teamList) {
teamList.innerHTML = g.team
.map(
(m) => `<li class="flex items-center justify-between gap-3 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 p-3.5 ring-1 ring-slate-200/60 dark:ring-slate-800"> <div class="flex items-center gap-3 min-w-0"> <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full ${m.color} text-xs font-extrabold text-white">${m.initials}</span> <div class="min-w-0"> <p class="truncate text-sm font-extrabold text-slate-900 dark:text-white">${m.name}</p> <p class="truncate text-xs text-slate-500 dark:text-slate-400">${m.role}</p> </div> </div> <a href="mailto:${m.email}" aria-label="Email ${m.name}" class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 ring-1 ring-slate-200 dark:ring-slate-700 hover:text-blue-600 transition-colors"> <svg class="icon icon-sm" aria-hidden="true"><use href="#ic-mail"/></svg> </a> </li>`
)
.join('');
}

const rosterList = document.getElementById('group-roster-list');
if (rosterList) {
rosterList.innerHTML = g.members
.map(
(st) => `<li class="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${st.you ? 'bg-blue-50/90 dark:bg-blue-950/50 ring-1 ring-blue-200 dark:ring-blue-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}"> <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full ${st.rank === 1 ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'} text-xs font-extrabold tabular-nums">${st.rank}</span> <div class="min-w-0 flex-1"> <p class="truncate text-sm ${st.you ? 'font-extrabold text-blue-950 dark:text-blue-100' : 'font-bold text-slate-800 dark:text-slate-100'}"> ${st.name} ${st.you ? '<span class="ml-1 text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">(You)</span>' : ''} </p> <p class="text-[11px] font-medium text-slate-400 tabular-nums">${st.streak} active streak</p> </div> <span class="shrink-0 text-sm font-black ${st.you ? 'text-blue-950 dark:text-white' : 'text-slate-800 dark:text-slate-200'} tabular-nums">${st.score}<span class="text-[10px] font-bold text-slate-400">/120</span></span> </li>`
)
.join('');
}
};

document.querySelectorAll('.group-tab').forEach((tab) => {
tab.addEventListener('click', () => {
const selectedGroup = tab.dataset.group as GroupKey | undefined;
if (!selectedGroup) return;
document.querySelectorAll('.group-tab').forEach((t) => {
const isSelected = t.dataset.group === selectedGroup;
t.setAttribute('aria-selected', String(isSelected));
t.className = isSelected
? 'group-tab min-h-\[36px\] rounded-lg px-3.5 text-xs sm:text-sm font-extrabold bg-blue-600 text-white shadow-xs transition-all'
: 'group-tab min-h-\[36px\] rounded-lg px-3.5 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all';
});
renderGroup(selectedGroup);
});
});

renderGroup('mg14');