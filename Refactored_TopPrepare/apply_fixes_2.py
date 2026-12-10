#!/usr/bin/env python3
"""Round 2 fixes for Refactored_TopPrepare.

 1. Seeded data made consistent (groups / workbooks / leaderboard)
 2. role="progressbar" on every progress bar
 3. Keyboard focus survives list re-renders after booking / cancelling / confirming
 4. Light-mode card edges, form-field borders, small-text contrast
 5. Dark mode moved from navy (blue-tinted slate) to neutral charcoal
Run from the project root:   python3 apply_fixes_2.py
Originals go to _backup_before_fixes_2/. Patches whose anchor text is missing are reported and skipped.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path('.')
if not (ROOT / 'index.html').exists() or not (ROOT / 'js').is_dir():
    sys.exit('Run this from the Refactored_TopPrepare folder (index.html and js/ must be here).')

BACKUP = ROOT / '_backup_before_fixes_2'
texts, originals, failures, softlog = {}, {}, [], {}


def load(p):
    p = str(p)
    if p not in texts:
        path = ROOT / p
        if not path.exists():
            failures.append(f'{p}: file not found')
            texts[p] = None
        else:
            texts[p] = path.read_text(encoding='utf-8')
            originals[p] = texts[p]
    return texts[p]


def rep(p, old, new, count=None):
    t = load(p)
    if t is None:
        return
    n = t.count(old)
    if n == 0 or (count is not None and n != count):
        failures.append(f'{p}: expected {count or ">=1"} x {old[:70]!r}, found {n}')
        return
    texts[p] = t.replace(old, new)


def rre(p, pattern, repl, count=None, flags=0):
    t = load(p)
    if t is None:
        return
    new, n = re.subn(pattern, repl, t, flags=flags)
    if n == 0 or (count is not None and n != count):
        failures.append(f'{p}: expected {count or ">=1"} x /{pattern[:60]}/, found {n}')
        return
    texts[p] = new


def prepend(p, line):
    t = load(p)
    if t is not None and line not in t:
        texts[p] = line + '\n' + t


FILES = ['index.html'] + sorted(str(p.relative_to(ROOT)) for p in (ROOT / 'js').rglob('*.js'))


def soft(label, old, new, files=None, regex=False):
    """Bulk rule: applies wherever it matches, never a failure. Hit count is printed at the end."""
    total = 0
    for p in files or FILES:
        t = load(p)
        if t is None:
            continue
        if regex:
            new_t, n = re.subn(old, new, t)
        else:
            n = t.count(old)
            new_t = t.replace(old, new)
        if n:
            texts[p] = new_t
            total += n
    softlog[label] = total


# =====================================================================================
# 1. DATA CONSISTENCY  (workbooks.js is the source of truth for HW numbers, titles, scores)
# =====================================================================================
G, W, LB = 'js/data/groups.js', 'js/data/workbooks.js', 'js/data/leaderboard.js'

# Math lessons <-> workbooks
rep(G, "title: 'Quadratic Functions & Vertex Form'", "title: 'Quadratic Functions & Intercepts'", 1)
rep(G, "'HW 18 · 100%'", "'HW 18 · 94%'", 1)
rep(G, "'HW 17 · 100%'", "'HW 17 · 86%'", 1)

# Critical Thinking lessons renumbered so HW N = lesson N, with the same titles and scores as the workbooks
rep(G, "{ code: 'L19', module: 'Assumptions & Flaws', date: 'Fri, Dec 4', title: 'Deductive Argument Flaws & Fallacies', hwStatus: 'HW 19 · 100%', hwType: 'done' }",
    "{ code: 'L19', module: 'Argument Analysis', date: 'Fri, Dec 4', title: 'Parallel Reasoning & Sufficient Assumptions', hwStatus: 'HW 19 · Stage 1/3', hwType: 'pending' }", 1)
rep(G, "title: 'Identifying Underlying Assumptions'", "title: 'Identifying Necessary Assumptions'", 1)
rep(G, "{ code: 'L17', module: 'Argument Analysis', date: 'Mon, Nov 30', title: 'Strengthening & Weakening Claims', hwStatus: 'HW 17 · 96%', hwType: 'done' }",
    "{ code: 'L17', module: 'Assumptions & Flaws', date: 'Mon, Nov 30', title: 'Deductive Argument Flaws & Fallacies', hwStatus: 'HW 17 · 96%', hwType: 'done' }", 1)
rep(G, "{ code: 'L16', module: 'Inference & Principle', date: 'Fri, Nov 27', title: 'Main Conclusion & Principle Matching', hwStatus: 'HW 16 · 74% (Late -20%)', hwType: 'late' }",
    "{ code: 'L16', module: 'Argument Analysis', date: 'Fri, Nov 27', title: 'Strengthening & Weakening Claims', hwStatus: 'HW 16 · 74% (Late -20%)', hwType: 'late' }", 1)
rep(G, "{ code: 'L15', module: 'Inference & Principle', date: 'Wed, Nov 25', title: 'Drawing Necessary Inferences', hwStatus: 'HW 15 · 100%', hwType: 'done' }",
    "{ code: 'L15', module: 'Inference & Principle', date: 'Wed, Nov 25', title: 'Main Conclusion & Principle Matching', hwStatus: 'HW 15 · 100%', hwType: 'done' }", 1)
rep(G, "'Next Live Lesson: Parallel Reasoning & Sufficient Assumptions'", "'Next Live Lesson: Drawing Necessary Inferences'", 1)

# Group averages now equal the leaderboard's (Math 114.2, CT 112.8) and the deltas follow from them
rep(G, "groupAvg: '113.5'", "groupAvg: '114.2'", 1)
rep(G, "delta: '(+5.5)'", "delta: '(+4.8)'", 1)
rep(G, "groupAvg: '105.0'", "groupAvg: '112.8'", 1)
rep(G, "delta: '(+13.0)'", "delta: '(+5.2)'", 1)
soft('placeholder group avg', '<span id="stat-group-avg">113.5</span>', '<span id="stat-group-avg">114.2</span>', files=['index.html'])
soft('placeholder delta', '<span id="stat-delta" class="text-[11px] font-bold text-emerald-400">(+5.5)</span>',
     '<span id="stat-delta" class="text-[11px] font-bold text-emerald-400">(+4.8)</span>', files=['index.html'])

# Math lesson L15 had a graded homework that the workbook list did not know about
wb = load(W)
if wb is not None and 'Conditional Probability & Tree Diagrams' not in wb:
    rre(W, r"(action: 'Review' \})(\n  \]\n\};)\s*$",
        r"\1,\n    { code: 'HW 15', subject: 'math', subjectLabel: 'Math', title: 'Conditional Probability & Tree Diagrams', score: '76%', late: true, lateNote: 'Handed in late (-20% penalty)', stage: 3, stageLabel: 'Stage 3 of 3 · Mastered', meta: '76 / 100 pts (95 raw)', action: 'Review' }\2\n", 1)

# David has 3 completed full mocks per subject (data/mocks.js), so the leaderboard says so too
rep(LB, "'98.5% accuracy · 5 mocks'", "'98.5% accuracy · 6 mocks'", 2)
rep(LB, "'99% accuracy · 5 mocks'", "'99% accuracy · 3 mocks'", 2)
rep(LB, "'98% accuracy · 4 mocks'", "'98% accuracy · 3 mocks'", 2)

# =====================================================================================
# 2. PROGRESS BARS
# =====================================================================================
H = 'index.html'
for key, label in (('math', 'Math office hours used this week'), ('crit', 'Critical Thinking office hours used this week')):
    rep(H, f'<div id="quota-{key}-oh-bar" ',
        f'<div id="quota-{key}-oh-bar" role="progressbar" aria-label="{label}" aria-valuemin="0" aria-valuemax="120" aria-valuenow="0" ', 1)
rep(H, '<div class="h-full rounded-full bg-emerald-500" style="width: 100%"></div>',
    '<div role="progressbar" aria-label="Daily drills" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" aria-valuetext="Done" class="h-full rounded-full bg-emerald-500" style="width: 100%"></div>', 1)
rep(H, '<div class="h-full rounded-full bg-blue-600" style="width: 85.7%"></div>',
    '<div role="progressbar" aria-label="Weekly workbooks" aria-valuemin="0" aria-valuemax="7" aria-valuenow="6" aria-valuetext="6 of 7" class="h-full rounded-full bg-blue-600" style="width: 85.7%"></div>', 1)

R = 'js/features/mentor/render.js'
rep(R, '    if (bar) bar.style.width = `${pct}%`;',
    "    if (bar) {\n      bar.style.width = `${pct}%`;\n      bar.setAttribute('aria-valuemax', String(q.max));\n      bar.setAttribute('aria-valuenow', String(q.used));\n    }", 1)

WB = 'js/features/workbooks.js'
rep(WB, '<div class="flex w-36 items-center gap-1">${stagesHtml}</div>',
    '<div role="progressbar" aria-label="Mastery stage" aria-valuemin="1" aria-valuemax="3" aria-valuenow="${isDone ? 3 : wb.stage}" aria-valuetext="${esc(wb.stageLabel)}" class="flex w-36 items-center gap-1">${stagesHtml}</div>', 1)

# =====================================================================================
# 3. KEEP KEYBOARD FOCUS ACROSS RE-RENDERS
# =====================================================================================
FOCUS_JS = r"""// Lists are rebuilt with innerHTML after every booking, cancellation and confirmation, which drops keyboard focus.
// Buttons carry data-focus-key="kind:id"; after a re-render focus goes to the same button, or to the next one of the
// same kind (the clicked one may be gone), or to the list itself when it is now empty.
const kindOf = (el) => el?.dataset?.focusKey?.split(':')[0];

export const keepFocus = (render) => {
  const active = document.activeElement;
  const scope = active?.closest?.('[data-focus-scope]');
  if (!scope) { render(); return; }

  const key = active.dataset.focusKey;
  const kind = kindOf(active);
  const sameKind = (el) => kindOf(el) === kind && !el.disabled;
  const index = kind ? [...scope.querySelectorAll('[data-focus-key]')].filter(sameKind).indexOf(active) : -1;
  const scopeId = scope.id;

  render();

  const nextScope = document.getElementById(scopeId);
  if (!nextScope) return;
  const items = kind ? [...nextScope.querySelectorAll('[data-focus-key]')].filter(sameKind) : [];
  const next = items.find((el) => el.dataset.focusKey === key) || items[Math.min(Math.max(index, 0), items.length - 1)];
  if (next) next.focus({ preventScroll: true });
  else { nextScope.tabIndex = -1; nextScope.focus({ preventScroll: true }); }
};
"""
texts['js/core/focus.js'] = FOCUS_JS
originals.setdefault('js/core/focus.js', None)

rep(H, '<div id="booked-sessions-list" class=', '<div id="booked-sessions-list" data-focus-scope class=', 1)
rep(H, '<div id="mentor-schedule-list" class=', '<div id="mentor-schedule-list" data-focus-scope class=', 1)
rep(H, '<div id="confirm-sessions-list" class=', '<div id="confirm-sessions-list" data-focus-scope class=', 1)

prepend(R, "import { keepFocus } from '../../core/focus.js';")
rre(R, r'data-cancel-session="(\$\{[^}]*\})"', r'data-focus-key="cancel:\1" data-cancel-session="\1"', 1)
rre(R, r'data-book-window="(\$\{[^}]*\})"', r'data-focus-key="book:\1:${s}" data-book-window="\1"', 1)
rre(R, r'export const refreshMentorView = \(\) => \{.*?\n\};',
    "export const refreshMentorView = () => {\n  keepFocus(() => {\n    renderMentorQuotas();\n    renderConfirmSessions();\n"
    "    renderBookedSessions();\n    renderMentorSchedules();\n  });\n};", 1, flags=re.S)
rre('js/features/mentor/confirm.js', r'data-confirm-session="(\$\{[^}]*\})"', r'data-focus-key="confirm:\1" data-confirm-session="\1"', 1)

# A dialog's opener is re-rendered while the dialog is open (Book / Cancel buttons), so remember where it lived
M = 'js/core/modal.js'
rep(M, '  modal._returnFocus = document.activeElement;',
    "  modal._returnFocus = document.activeElement;\n"
    "  modal._returnKey = document.activeElement?.dataset?.focusKey;\n"
    "  modal._returnScope = document.activeElement?.closest?.('[data-focus-scope]')?.id;", 1)
rep(M, 'export const closeModal = (modalId) => {',
    "const restoreFocus = (modal) => {\n"
    "  const scope = modal._returnScope ? document.getElementById(modal._returnScope) : null;\n"
    "  const kind = modal._returnKey?.split(':')[0];\n"
    "  const items = scope ? [...scope.querySelectorAll('[data-focus-key]')].filter((el) => el.dataset.focusKey.split(':')[0] === kind && !el.disabled) : [];\n"
    "  const next = items.find((el) => el.dataset.focusKey === modal._returnKey) || items[0];\n"
    "  if (next) next.focus();\n"
    "  else if (scope) { scope.tabIndex = -1; scope.focus(); }\n"
    "  else document.getElementById('header-title')?.focus();\n"
    "};\n\nexport const closeModal = (modalId) => {", 1)
rep(M, "  else document.getElementById('header-title')?.focus();\n};\n\nexport function initModals",
    "  else restoreFocus(modal);\n};\n\nexport function initModals", 1)

# =====================================================================================
# 4 + 5. COLORS: light-mode edges and contrast, neutral (not navy) dark mode
# =====================================================================================
# Tailwind: replace the blue-tinted slate scale with a neutral gray (zinc values) + a 450 step for form-field borders
TW = 'tailwind.config.js'
texts[TW] = r"""// Loaded after the Tailwind CDN script. For production, replace the CDN with Tailwind's CLI build.
tailwind.config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Neutral gray replaces Tailwind's blue-tinted slate, so dark mode is charcoal instead of navy.
        // 450 is for form-field borders (about 3.4:1 on white, as WCAG 1.4.11 asks).
        slate: {
          50: '#fafafa', 100: '#f4f4f5', 200: '#e4e4e7', 300: '#d4d4d8', 400: '#a1a1aa', 450: '#8b8b95',
          500: '#71717a', 600: '#52525b', 700: '#3f3f46', 800: '#27272a', 900: '#18181b', 950: '#09090b'
        }
      }
    }
  }
}
"""
originals.setdefault(TW, load(TW) if (ROOT / TW).exists() else None)

# --- hex values used outside Tailwind
CSS = 'css/styles.css'
for old, new in (('--text-main: #0f172a', '--text-main: #18181b'), ('--text-muted: #475569', '--text-muted: #52525b'),
                 ('--text-muted: #94a3b8', '--text-muted: #a1a1aa'), ('--text-main: #f8fafc', '--text-main: #fafafa'),
                 ('--bg-card: #111827', '--bg-card: #18181b'), ('--bg-subtle: #1e293b', '--bg-subtle: #27272a'),
                 ('--bg-subtle: #f1f5f9', '--bg-subtle: #e4e4e7')):
    rep(CSS, old, new, 1)
soft('page bg light', '#f8fafc', '#f4f4f5', files=[CSS, H, 'js/core/theme.js'])
soft('page bg dark', '#090d16', '#09090b', files=[CSS, H, 'js/core/theme.js'])
t = load(CSS)
if t is not None and 'Containers that receive focus' not in t:
    texts[CSS] = t.rstrip() + """

/* Containers that receive focus after a re-render are not interactive, so no ring */
#booked-sessions-list:focus,
#mentor-schedule-list:focus,
#confirm-sessions-list:focus {
  outline: none;
}
"""

# --- form fields: 3:1 borders (inputs, selects, textareas only)
soft('form-field borders', r'<(?:input|select|textarea)\b[^>]*>',
     lambda m: m.group(0).replace('ring-slate-200 dark:ring-slate-700', 'ring-slate-450 dark:ring-slate-500'),
     files=[H], regex=True)
soft('dropzone', 'border-2 border-dashed border-slate-200 dark:border-slate-700', 'border-2 border-dashed border-slate-450 dark:border-slate-500')

# --- card edges: this is the "card blends into the page" fix (mock cards, workbooks, lessons, mentor windows, sessions)
soft('dashed empty states', 'border-dashed border-slate-200 dark:border-slate-700', 'border-dashed border-slate-400 dark:border-slate-600')
soft('inner card fill', 'bg-slate-50/80 dark:bg-slate-800/50', 'bg-slate-50 dark:bg-slate-800/70')
soft('inner card fill 2', 'bg-slate-50/70 dark:bg-slate-800/40', 'bg-slate-50 dark:bg-slate-800/70')
soft('inner card ring', 'ring-slate-200/60 dark:ring-slate-800', 'ring-slate-300 dark:ring-slate-700')
soft('checkbox/radio rows ring', 'ring-slate-200/70 dark:ring-slate-700', 'ring-slate-300 dark:ring-slate-600')
soft('icon-button ring', 'ring-slate-200/80 dark:ring-slate-800', 'ring-slate-300 dark:ring-slate-700')
soft('section ring', 'ring-slate-900/5 dark:ring-slate-800', 'ring-slate-900/10 dark:ring-slate-700')
soft('secondary buttons ring', 'ring-slate-200 dark:ring-slate-700', 'ring-slate-300 dark:ring-slate-600')
soft('dividers', 'border-slate-100 dark:border-slate-800', 'border-slate-200 dark:border-slate-700')
soft('sidebar border', 'border-slate-200/80 dark:border-slate-800', 'border-slate-200 dark:border-slate-700')
soft('"up next" card', 'bg-blue-50/50 dark:bg-blue-950/20', 'bg-blue-50 dark:bg-blue-950/40')
soft('"up next" ring', 'ring-blue-200/70 dark:ring-blue-900/50', 'ring-blue-300 dark:ring-blue-800')

# --- small-text contrast. Light text on light bg gets a dark: variant so dark mode keeps its own colors.
soft('slate-500 text needs dark variant', r'(?<![:\w-])text-slate-500(?! dark:)', 'text-slate-500 dark:text-slate-400', regex=True)
for color in ('rose',):
    soft(f'{color}-600 text', rf'(?<![:\w-])text-{color}-600(?! dark:)', f'text-{color}-700 dark:text-{color}-400', regex=True)
for color in ('blue', 'indigo', 'violet', 'purple'):
    soft(f'{color}-600 text dark variant', rf'(?<![:\w-])text-{color}-600(?! dark:)', f'text-{color}-600 dark:text-{color}-400', regex=True)
soft('low-contrast icons (x, search, sign-out)', 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800',
     'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800')
soft('search icon', 'icon icon-sm text-slate-400 absolute', 'icon icon-sm text-slate-500 dark:text-slate-400 absolute')
soft('placeholders', 'placeholder:text-slate-400', 'placeholder:text-slate-500 dark:placeholder:text-slate-400')
soft('sign-out icon', 'text-slate-400 hover:bg-rose-50', 'text-slate-500 dark:text-slate-400 hover:bg-rose-50')
soft('score denominator', 'ml-1 text-xs font-bold text-slate-400', 'ml-1 text-xs font-bold text-slate-500 dark:text-slate-400')
# the hero panels are dark in both themes, so their muted text must stay light
soft('hero muted text', 'text-[11px] font-semibold text-slate-500 dark:text-slate-400">/ 120</span>',
     'text-[11px] font-semibold text-slate-400">/ 120</span>', files=[H])
soft('hero mentor labels', 'text-slate-500 dark:text-slate-400">Math · MG-14</p>', 'text-slate-400">Math · MG-14</p>', files=[H])
soft('hero mentor labels 2', 'text-slate-500 dark:text-slate-400">Critical Thinking · CTG-05</p>', 'text-slate-400">Critical Thinking · CTG-05</p>', files=[H])

# ---------------------------------------------------------------- write out
changed = [p for p, t in texts.items() if t is not None and t != originals.get(p)]
for p in changed:
    if originals.get(p) is not None and (ROOT / p).exists():
        dest = BACKUP / p
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / p, dest)
    (ROOT / p).parent.mkdir(parents=True, exist_ok=True)
    (ROOT / p).write_text(texts[p], encoding='utf-8')

print(f'Updated {len(changed)} files (originals in {BACKUP}/):')
for p in sorted(changed):
    print('  ', p)
print('\nBulk color/class rules (hits):')
for k, v in softlog.items():
    print(f'  {v:4d}  {k}')
if failures:
    print(f'\n{len(failures)} patch(es) skipped (anchor text not found, file may have been edited):')
    for f in failures:
        print('  -', f)
    sys.exit(1)
print('\nAll patches applied.')
