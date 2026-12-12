#!/usr/bin/env python3
"""
TopPrepare: round 2 patcher (run AFTER apply_analytics_tweaks.py).
Run:   python apply_round2.py [project_folder]
Undo:  python apply_round2.py --restore [project_folder]
Backs up first. If any anchor is missing, nothing is written.
"""
import re
import sys
import shutil
import datetime
from pathlib import Path


class PatchError(Exception):
    pass


def rep(text, old, new, label, all_=False):
    if old not in text:
        raise PatchError(f'Anchor not found: {label}')
    return text.replace(old, new) if all_ else text.replace(old, new, 1)


def rx(text, pattern, repl, label, flags=0):
    fn = repl if callable(repl) else (lambda m: repl)
    out, n = re.subn(pattern, fn, text, flags=flags)
    if n == 0:
        raise PatchError(f'Anchor not found: {label}')
    return out


def soft(text, old, new):
    if old in text:
        return text.replace(old, new, 1)
    print(f'  note: optional text not found, skipped: {old[:50]}')
    return text


# =============================================================================
# index.html
# =============================================================================
GRADIENT_OLD = ('bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-700 '
                'dark:from-blue-900 dark:via-indigo-900 dark:to-violet-900')
GRADIENT_NEW = ('bg-gradient-to-br from-slate-900 via-indigo-900 to-violet-800 '
                'dark:from-slate-950 dark:via-indigo-950 dark:to-violet-900')
BTN_OLD = 'bg-blue-600 px-5 text-sm font-extrabold text-white shadow-md shadow-blue-600/25 hover:bg-blue-500'
BTN_NEW = 'bg-white px-5 text-sm font-extrabold text-indigo-950 shadow-md hover:bg-slate-100'
HERO_FIX = [
    ('text-sky-100', 'text-sky-300'),
    ('text-blue-200', 'text-sky-300'),
    ('bg-white/5 ', 'bg-white/10 '),
    ('ring-white/10', 'ring-white/20'),
    (BTN_OLD, BTN_NEW),
]

NEW_STANDING = '''<section aria-labelledby="global-leaderboard-heading" class="mb-6 rounded-3xl bg-white dark:bg-slate-900 p-5 shadow-sm ring-1 ring-slate-900/10 dark:ring-slate-700">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <svg class="icon text-blue-600 dark:text-blue-400" aria-hidden="true"><use href="icons.svg#ic-globe"/></svg>
              <h2 id="global-leaderboard-heading" class="text-base font-extrabold text-slate-900 dark:text-white">Global leaderboard</h2>
              <span class="text-xs font-bold text-slate-500 dark:text-slate-400">Platform Top 5 · your rank included</span>
            </div>
            <div role="group" aria-label="Filter global scores by subject" class="grid w-full max-w-xs grid-cols-3 gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
              <button type="button" aria-pressed="true" data-global-tab="total" class="global-lb-tab min-h-[34px] rounded-lg text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all">Total</button>
              <button type="button" aria-pressed="false" data-global-tab="math" class="global-lb-tab min-h-[34px] rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all">Math</button>
              <button type="button" aria-pressed="false" data-global-tab="crit" class="global-lb-tab min-h-[34px] rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all">Crit</button>
            </div>
          </div>
          <ol id="global-leaderboard-list" class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"></ol>
        </section>'''

WB_LAYOUT = '''
              <!-- Layout -->
              <div role="group" aria-label="Layout" class="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                <button type="button" aria-pressed="false" aria-label="Grid layout" title="Grid layout" data-wb-layout="grid" class="inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[34px] rounded-lg px-3 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#ic-dashboard"/></svg>
                </button>
                <button type="button" aria-pressed="true" aria-label="List layout" title="List layout" data-wb-layout="list" class="inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[34px] rounded-lg px-3 text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all">
                  <svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#ic-list"/></svg>
                </button>
              </div>'''

PAGER_BTN = ('inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 px-3.5 text-xs '
             'font-extrabold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors '
             'aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-slate-100 '
             'dark:aria-disabled:hover:bg-slate-800')
NEW_PAGER = f'''<div class="flex items-center gap-2">
                  <button type="button" id="lessons-prev-btn" aria-label="Previous lessons" class="{PAGER_BTN}"><span aria-hidden="true">←</span> Previous</button>
                  <button type="button" id="lessons-next-btn" aria-label="Next lessons" class="{PAGER_BTN}">Next <span aria-hidden="true">→</span></button>
                </div>'''


def streak_block():
    # Week starts Monday. Today is Tuesday (index 1): flames Monday..today, the rest are dimmed flames.
    days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    today = 1
    cells = []
    for i, d in enumerate(days):
        lit, is_today = i <= today, i == today
        ring = ' ring-2 ring-orange-300' if is_today else ''
        if lit:
            dot = (f'<span class="mx-auto grid h-7 w-7 place-items-center rounded-full bg-orange-500 text-white{ring}">'
                   '<svg class="icon icon-sm" aria-hidden="true"><use href="icons.svg#ic-flame"/></svg></span>')
            note = 'streak kept'
        else:
            dot = (f'<span class="mx-auto grid h-7 w-7 place-items-center rounded-full bg-slate-200/80 dark:bg-slate-800{ring}">'
                   '<svg class="icon icon-sm text-slate-400 dark:text-slate-500" aria-hidden="true"><use href="icons.svg#ic-flame"/></svg></span>')
            note = 'not reached yet'
        cls = ('text-orange-700 dark:text-orange-400 font-extrabold' if is_today
               else 'text-slate-500 dark:text-slate-400 font-bold')
        cells.append(f'                <div>\n                  {dot}\n'
                     f'                  <span class="mt-1 block text-[10px] {cls}">{d}</span>\n'
                     f'                  <span class="sr-only">{note}{", today" if is_today else ""}</span>\n'
                     '                </div>')
    return ('<div class="mt-4 grid grid-cols-7 gap-1.5 rounded-2xl bg-orange-50/70 dark:bg-orange-950/30 p-3 text-center">\n'
            + '\n'.join(cells) + '\n              </div>\n\n              ')


def patch_index(html):
    if 'an-attention-heading' not in html:
        raise PatchError('Run apply_analytics_tweaks.py first (new analytics view not found).')
    if GRADIENT_OLD not in html:
        raise PatchError('Gradient from round 1 not found. Round 2 may already be applied.')

    # 1. Gradient hero: deeper base, bright accents, white primary button
    hero = re.compile(r'<section[^>]*' + re.escape(GRADIENT_OLD) + r'[^>]*>.*?</section>', re.S)

    def restyle(m):
        s = m.group(0).replace(GRADIENT_OLD, GRADIENT_NEW)
        for a, b in HERO_FIX:
            s = s.replace(a, b)
        return s
    html = rx(html, hero, restyle, 'hero cards', re.S)

    # 2. Performance: both cards stretch, chart fills the card
    html = rep(html, '<div class="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">',
               '<div class="mt-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">', 'performance grid')
    html = rep(html, 'aria-labelledby="trajectory-heading" class="min-w-0 lg:col-span-7 ',
               'aria-labelledby="trajectory-heading" class="flex min-w-0 flex-col lg:col-span-7 ', 'trajectory card')
    html = rep(html, '<div id="an-chart" class="relative mt-4"></div>',
               '<div id="an-chart" class="relative mt-4 min-h-[300px] flex-1"></div>', 'chart box')

    # 8. Compact global leaderboard
    html = rx(html, r'(<!-- 5 · STANDING -->\s*)<section.*?</section>',
              lambda m: m.group(1) + NEW_STANDING, 'standing section', re.S)

    # 6. Streak: week starts Monday, unlit days keep a dim flame
    s0 = html.find('<div class="mt-4 grid grid-cols-7 gap-1.5')
    s1 = html.find('<div class="mt-4 space-y-3">', s0)
    if s0 < 0 or s1 < 0:
        raise PatchError('streak block')
    html = html[:s0] + streak_block() + html[s1:]

    # 12. Dashboard numbers
    html = rep(html, 'Saturday, Dec 5 · Exam Readiness', 'Tuesday, Dec 8 · Exam Readiness', 'eyebrow', True)
    html = rep(html, '767 min', '389 min', '767 min', True)
    html = rep(html, '28 days', '37 days', '28 days', True)
    html = rep(html, '<span class="text-emerald-700 dark:text-emerald-400 tabular-nums">Done</span>',
               '<span class="text-slate-700 dark:text-slate-200 tabular-nums">2 / 7</span>', 'drills label')
    html = rep(html, 'aria-label="Daily drills" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" aria-valuetext="Done" class="h-full rounded-full bg-emerald-500" style="width: 100%"',
               'aria-label="Daily drills" aria-valuemin="0" aria-valuemax="7" aria-valuenow="2" aria-valuetext="2 of 7" class="h-full rounded-full bg-emerald-500" style="width: 28.6%"', 'drills bar')
    html = rx(html, r'<span class="([^"]*)">\(100%\)</span>',
              lambda m: f'<span id="stat-attendance-pct" class="{m.group(1)}">(79%)</span>', 'attendance pct')

    # 3. "Go to the exact card" targets
    for old, goto, label in [
        ('data-view-target="book-mentor" class="text-xs font-extrabold text-blue-600', '#mentor-slots-section', 'Book Session'),
        ('data-view-target="mocks" class="shrink-0 text-xs font-extrabold text-rose-700', '#mistake-lab-section', 'Fix Now'),
        ('data-view-target="mocks" data-mock-jump="math"', '#mocks-list [data-up-next]', 'Math start'),
        ('data-view-target="mocks" data-mock-jump="crit"', '#mocks-list [data-up-next]', 'CT start'),
        ('data-view-target="workbooks" class="min-h-[38px] shrink-0 rounded-xl bg-white', '#workbooks-list article', 'Workbook continue'),
    ]:
        head, tail = old.split(' ', 1)
        html = rep(html, old, f'{head} data-goto="{goto}" {tail}', label)
    html = rep(html, 'data-an-go="book-mentor" class="mt-2',
               'data-an-go="book-mentor" data-an-target="#mentor-slots-section" class="mt-2', 'analytics book button')

    # 9. Workbooks layout toggle
    html = rx(html, r'(data-wb-subject="crit"[^>]*>\s*Critical Thinking\s*</button>\s*</div>)',
              lambda m: m.group(1) + WB_LAYOUT, 'workbooks subject filter', re.S)

    # 10. Lessons: previous / next
    html = rx(html, r'<div class="flex items-center gap-2">\s*<button type="button" id="show-less-lessons-btn".*?id="load-more-lessons-btn".*?</button>\s*</div>',
              lambda m: NEW_PAGER, 'lessons pager', re.S)

    # 4 + 5. Cancel modal: drop the status line, move the hint under the checkbox
    html = rx(html, r'\s*<p id="cancel-status"[^>]*></p>', '', 'cancel-status')
    html = rx(html, r'\s*<p id="cancel-hint"[^>]*></p>', '', 'cancel-hint')
    html = rx(html, r'(<label id="cancel-ack-wrap".*?</label>)',
              lambda m: m.group(1) + '\n\n        <p id="cancel-hint" class="text-xs font-semibold text-slate-500 dark:text-slate-400"></p>',
              'cancel ack', re.S)
    return html


# =============================================================================
# CSS
# =============================================================================
CSS_ADD = '''
/* Keep the scrollbar's space while a dialog locks scrolling, so the page does not jump sideways */
html {
  scrollbar-gutter: stable;
}

/* Targets focused by a "go to this card" jump are not interactive, so no ring */
[tabindex="-1"]:focus {
  outline: none;
}
'''

SCROLL_JS = '''// After a button switches the view, bring the exact card into view and move keyboard focus there.
export const scrollToTarget = (selector) => {
  const el = document.querySelector(selector);
  if (!el) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
  el.focus({ preventScroll: true });
};
'''


# =============================================================================
# JS patches
# =============================================================================
def patch_navigation(js):
    js = rep(js, "import { state } from './state.js';",
             "import { state } from './state.js';\nimport { scrollToTarget } from './scroll.js';", 'navigation import')
    return rep(js, "if (target) switchView(target);",
               "if (!target) return;\n"
               "      const goto = el.dataset.goto;\n"
               "      switchView(target, { focus: !goto });\n"
               "      // setTimeout lets other click handlers (e.g. the mock subject jump) re-render first\n"
               "      if (goto) setTimeout(() => scrollToTarget(goto), 0);", 'navigation click')


def patch_mocks_js(js):
    return rep(js, '<article class="rounded-2xl p-4 ring-1 ${!r && isNext',
               '<article${!r && isNext ? \' data-up-next\' : \'\'} class="rounded-2xl p-4 ring-1 ${!r && isNext', 'mock card')


def patch_book_menu(js):
    js = rep(js, "import { setSessionTab } from './render.js';",
             "import { setSessionTab } from './render.js';\nimport { scrollToTarget } from '../../core/scroll.js';", 'book import')
    return rep(js, "if (ok) setSessionTab('upcoming');",
               "if (ok) {\n      setSessionTab('upcoming');\n      scrollToTarget('#booked-sessions-section');\n    }", 'book success')


def patch_cancel_menu(js):
    js = rx(js, r'^const humanizeHours = .*\n', '', 'humanizeHours', re.M)
    js = rx(js, r"  const within24 = hoursLeft < 24;\n  const status = .*?will return to this week's quota\.`;\n", '', 'status block', re.S)
    js = rep(js, 'let cancelDraft = null;', 'let cancelDraft = null;\nconst MIN_WORDS = 5;', 'cancelDraft')
    js = rep(js,
             "  const note = document.getElementById('cancel-note').value.trim();\n"
             "  const reasonOk = Boolean(reason) && (reason !== 'Other' || note.length > 0);",
             "  const note = document.getElementById('cancel-note').value.trim();\n"
             "  const words = note.split(/\\s+/).filter(Boolean).length;\n"
             "  const reasonOk = Boolean(reason) && (reason !== 'Other' || words >= MIN_WORDS);", 'reasonOk')
    return rep(js, "'Describe your reason to continue.'",
               "`Write at least ${MIN_WORDS} words (${words} so far).`", 'hint text')


def patch_group_js(js):
    js = js.replace("'load-more-lessons-btn'", "'lessons-next-btn'").replace("'show-less-lessons-btn'", "'lessons-prev-btn'")
    js = js.replace('loadMoreBtn', 'nextBtn').replace('showLessBtn', 'prevBtn')
    js = rep(js, 'const visible = filtered.slice(0, lessonVisibleLimit);',
             'const pages = Math.max(1, Math.ceil(filtered.length / INITIAL_LESSON_LIMIT));\n'
             '  lessonPage = Math.min(lessonPage, pages - 1);\n'
             '  const start = lessonPage * INITIAL_LESSON_LIMIT;\n'
             '  const visible = filtered.slice(start, start + INITIAL_LESSON_LIMIT);', 'visible slice')
    js = rep(js, 'showingLabel.textContent = `Showing ${visible.length} of ${filtered.length} lessons`;',
             'showingLabel.textContent = `Showing ${filtered.length ? start + 1 : 0}–${start + visible.length} of ${filtered.length} lessons · Page ${lessonPage + 1} of ${pages}`;', 'label')
    # aria-disabled keeps keyboard focus on the button at the first/last page
    js = rx(js, r"if \(nextBtn\) \{\s*nextBtn\.hidden = [^;]*;\s*\}",
            "if (nextBtn) nextBtn.setAttribute('aria-disabled', String(lessonPage >= pages - 1));", 'next state')
    js = rx(js, r"if \(prevBtn\) \{\s*prevBtn\.hidden = [^;]*;\s*\}",
            "if (prevBtn) prevBtn.setAttribute('aria-disabled', String(lessonPage === 0));", 'prev state')
    js = rx(js, r"(document\.getElementById\('lessons-prev-btn'\)\?\.addEventListener\('click', \(\) => \{\s*)lessonVisibleLimit = INITIAL_LESSON_LIMIT;",
            lambda m: m.group(1) + 'lessonPage = Math.max(0, lessonPage - 1);', 'prev handler', re.S)
    js = rep(js, 'lessonVisibleLimit += 5;', 'lessonPage += 1;', 'next handler')
    js = rx(js, r'lessonVisibleLimit = INITIAL_LESSON_LIMIT;', 'lessonPage = 0;', 'page resets')
    if 'lessonVisibleLimit' in js:
        raise PatchError('group.js: leftover lessonVisibleLimit')
    # Delta colour follows the sign, attendance percent follows the data
    return rep(js, "setTextContent('stat-delta', g.delta);",
               "setTextContent('stat-delta', g.delta);\n"
               "  const behind = /[−-]/.test(g.delta);\n"
               "  const deltaEl = document.getElementById('stat-delta');\n"
               "  deltaEl?.classList.remove('text-emerald-400');\n"
               "  deltaEl?.classList.toggle('text-rose-300', behind);\n"
               "  deltaEl?.classList.toggle('text-emerald-300', !behind);\n"
               "  const [here, all] = g.attendance.split('/').map(Number);\n"
               "  setTextContent('stat-attendance-pct', `(${Math.round((here / all) * 100)}%)`);", 'group delta')


def patch_workbooks_js(js):
    js = rep(js, "let activeWbSubject = 'all';", "let activeWbSubject = 'all';\nlet layout = 'list';", 'layout var')
    js = rep(js, 'const list = isDone ? completedFiltered : inProgressFiltered;',
             "const list = isDone ? completedFiltered : inProgressFiltered;\n  const isGrid = layout === 'grid';", 'isGrid')
    js = rep(js, 'if (list.length === 0) {',
             "listEl.className = isGrid ? 'mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3' : 'mt-4 space-y-3';\n"
             "  if (list.length === 0) {", 'list class')
    js = rep(js, '<p class="rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6',
             '<p class="col-span-full rounded-2xl bg-slate-50 dark:bg-slate-800/50 p-6', 'empty message')
    js = rep(js, '<article class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 ring-1 ring-slate-300 dark:ring-slate-700">',
             "<article class=\"rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 ring-1 ring-slate-300 dark:ring-slate-700 ${isGrid ? 'flex flex-col' : ''}\">", 'article')
    js = rep(js, '<div class="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">',
             "<div class=\"mt-2 flex flex-col ${isGrid ? 'flex-1 justify-between' : 'sm:flex-row sm:items-center justify-between'} gap-3\">", 'body row')
    js = rep(js, '<h3 class="truncate text-sm sm:text-base',
             "<h3 class=\"${isGrid ? 'line-clamp-2' : 'truncate'} text-sm sm:text-base", 'title')
    js = rep(js, '<div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">',
             "<div class=\"flex items-center justify-between ${isGrid ? '' : 'sm:justify-end'} gap-3 shrink-0\">", 'action row')
    return rep(js, 'workbooksData = await api.getWorkbooks();',
               """const LAYOUT_ON = 'inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[34px] rounded-lg px-3 text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all';
  const LAYOUT_OFF = 'inline-flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[34px] rounded-lg px-3 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all';
  document.querySelectorAll('[data-wb-layout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      layout = btn.dataset.wbLayout;
      document.querySelectorAll('[data-wb-layout]').forEach((b) => {
        const on = b.dataset.wbLayout === layout;
        b.setAttribute('aria-pressed', String(on));
        b.className = on ? LAYOUT_ON : LAYOUT_OFF;
      });
      renderWorkbooks();
    });
  });

  workbooksData = await api.getWorkbooks();""", 'workbooks init')


def patch_mock(js):
    js = rep(js, 'new Date(2026, 11, 5, 12, 0)', 'new Date(2026, 11, 8, 12, 0)', 'demo clock')
    js = soft(js, '(Sat, Dec 5)', '(Tue, Dec 8)')
    return rep(js, "if (!reason) throw new Error('Choose a reason for cancelling.');",
               "if (!reason) throw new Error('Choose a reason for cancelling.');\n"
               "  if (reason === 'Other' && (note || '').trim().split(/\\s+/).filter(Boolean).length < 5) throw new Error('Describe your reason in at least 5 words.');",
               'cancel validation')


# =============================================================================
# Data (tweak 12: today is Tuesday Dec 8, 2026)
# =============================================================================
def patch_mentor_data(js):
    for old, new in [('Friday, December 04', 'Tuesday, December 08'), ('Saturday, December 05', 'Wednesday, December 09'),
                     ('Sunday, December 06', 'Thursday, December 10'), ('Monday, December 07', 'Friday, December 11')]:
        js = rep(js, old, new, old)
    return js


def patch_mocks_data(js):
    js = rep(js, "{ raw: 29, score: 118, date: 'Nov 14' }, { raw: 30, score: 120, date: 'Nov 21' }, { raw: 30, score: 119, date: 'Nov 28' }",
             "{ raw: 26, score: 102, date: 'Nov 14' }, { raw: 26, score: 104, date: 'Nov 21' }, { raw: 27, score: 109, date: 'Nov 28' }", 'math full')
    js = rep(js, "{ raw: 29, score: 117, date: 'Nov 15' }, { raw: 29, score: 118, date: 'Nov 22' }, { raw: 30, score: 119, date: 'Nov 29' }",
             "{ raw: 29, score: 115, date: 'Nov 15' }, { raw: 29, score: 116, date: 'Nov 22' }, { raw: 30, score: 120, date: 'Nov 29' }", 'crit full')
    return soft(js, 'Averages match the leaderboard (Math 119.0, CT 118.0).', 'Averages match the leaderboard (Math 105.0, CT 117.0).')


def patch_groups_data(js):
    for old, new in [("yourAvg: '119.0',", "yourAvg: '105.0',"), ("delta: '(+4.8)',", "delta: '(−9.2)',"),
                     ("attendance: '20/20',", "attendance: '15/19',"), ("yourAvg: '118.0',", "yourAvg: '117.0',"),
                     ("delta: '(+5.2)',", "delta: '(+4.2)',"), ("attendance: '19/19',", "attendance: '8/11',")]:
        js = rep(js, old, new, old)
    return soft(js, "endTime: 'Mon, Dec 7 · 16:30 – Ends at 18:00'", "endTime: 'Wed, Dec 9 · 16:30 – Ends at 18:00'")


def patch_workbooks_data(js):
    js = soft(js, "'Due Tue, Dec 8'", "'Due Thu, Dec 10'")
    return soft(js, "'Due Mon, Dec 7'", "'Due Wed, Dec 9'")


def patch_navigation_date(js):
    return soft(js, 'Saturday, Dec 5 · Exam Readiness', 'Tuesday, Dec 8 · Exam Readiness')


def patch_api_md(md):
    return soft(md, '- Only past sessions can be confirmed.',
                '- Only past sessions can be confirmed.\n- Cancelling with the reason "Other" needs a note of at least 5 words.')


DATA_ANALYTICS = r"""// Sample analytics for the in-browser mock backend (api/mock.js). A real backend returns the same shape.
// Mock scores are not stored here: api/mock.js reads them from data/mocks.js so the two views cannot disagree.
export const analyticsData = {
  activity: {
    platformMinutes: 389,
    drills: { done: 2, goal: 7 },
    officeHours: { done: 0, goal: 1 }
  },
  // Stated by the student. Math 105 + CT 117 = 222, so this does not add up: delete the line to compute it from the mocks.
  overallAverage: 228,
  accuracy: 92.8,
  streakDays: 37,
  paceLimit: 120, // seconds per question a 60 min / 30 question paper allows
  // Average seconds per question for each subject, and its slowest topic
  pacing: {
    math: { perQuestion: 84, slowestTag: 'Parametric Roots', slowestSeconds: 118 },
    crit: { perQuestion: 92, slowestTag: 'Parallel Reasoning', slowestSeconds: 124 }
  },
  // shortcut: duplicates the totals in data/groups.js, the real API should count them from attendance records
  attendance: {
    math: { label: 'Math · MG-14', present: 15, total: 19 },
    crit: { label: 'Critical Thinking · CTG-05', present: 8, total: 11 }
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
"""

DATA_LEADERBOARD = r"""// Sample leaderboard data for the in-browser mock backend (api/mock.js).
// "you" rows match the Mock Simulator (Math 105, CT 117, total 228).
// Global lists hold the top 5 and, when you are outside it, your own row last.
const row = (rank, name, acc, mocks, val, you = false) => ({ rank, name, you, meta: `${acc}% accuracy · ${mocks} mocks`, val });

export const leaderboardData = {
  group: {
    label: 'Average Scores · Top 5',
    avgBySubject: {
      total: 'Group Avg: 227.0',
      math: 'Group Avg: 114.2',
      crit: 'Group Avg: 112.8'
    },
    total: [
      row(1, 'Emily Dawson', 96, 6, '231.0'),
      row(2, 'David Brooks', 92.8, 6, '228.0', true),
      row(3, 'Lucas Mitchell', 94, 5, '226.0'),
      row(4, 'Grace Whitaker', 92.5, 5, '223.0'),
      row(5, 'Noah Gallagher', 90.5, 5, '218.0')
    ],
    math: [
      row(1, 'Emily Dawson', 97, 6, '116.5'),
      row(2, 'Lucas Mitchell', 95, 5, '114.0'),
      row(3, 'Grace Whitaker', 93, 5, '111.5'),
      row(4, 'Noah Gallagher', 91, 5, '110.0'),
      row(5, 'David Brooks', 87.8, 3, '105.0', true)
    ],
    crit: [
      row(1, 'David Brooks', 97.8, 3, '117.0', true),
      row(2, 'Emily Dawson', 95, 4, '114.5'),
      row(3, 'Lucas Mitchell', 93, 4, '112.0'),
      row(4, 'Grace Whitaker', 92, 5, '111.5'),
      row(5, 'Noah Gallagher', 90, 5, '108.0')
    ]
  },
  global: {
    label: 'Average Scores · Global Top 5',
    total: [
      row(1, 'Hannah Abbott', 99.5, 6, '239.0'),
      row(2, 'Oliver Bennett', 99, 6, '238.0'),
      row(3, 'Charlotte Reid', 98, 5, '235.5'),
      row(4, 'Sophia Turner', 97.5, 5, '234.5'),
      row(5, 'Ethan Parker', 97, 5, '233.0'),
      row(11, 'David Brooks', 92.8, 6, '228.0', true)
    ],
    math: [
      row(1, 'Hannah Abbott', 100, 6, '120.0'),
      row(2, 'Oliver Bennett', 99.5, 6, '119.5'),
      row(3, 'Charlotte Reid', 98, 5, '118.0'),
      row(4, 'Sophia Turner', 97.5, 5, '117.5'),
      row(5, 'Ethan Parker', 96.5, 5, '117.0'),
      row(18, 'David Brooks', 87.8, 3, '105.0', true)
    ],
    crit: [
      row(1, 'Hannah Abbott', 99, 6, '119.0'),
      row(2, 'Oliver Bennett', 98.5, 6, '118.5'),
      row(3, 'Charlotte Reid', 97.5, 5, '117.5'),
      row(4, 'David Brooks', 97.8, 3, '117.0', true),
      row(5, 'Sophia Turner', 97, 5, '116.5')
    ]
  }
};
"""

FEATURE_ANALYTICS = r"""import { esc } from '../core/escape.js';
import { api } from '../api/client.js';
import { setTextContent } from '../core/dom.js';
import { switchView } from '../core/navigation.js';
import { scrollToTarget } from '../core/scroll.js';

// Same subject colors as Smart Workbooks and Mock Simulator: math = blue, critical thinking = violet
const TONE = {
  math: {
    line: 'stroke-blue-600 dark:stroke-blue-400',
    solid: 'fill-blue-600 stroke-blue-600 dark:fill-blue-400 dark:stroke-blue-400',
    hollow: 'fill-white dark:fill-slate-900 stroke-blue-600 dark:stroke-blue-400',
    chip: 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300',
    bar: 'bg-blue-600 dark:bg-blue-500'
  },
  crit: {
    line: 'stroke-violet-600 dark:stroke-violet-400',
    solid: 'fill-violet-600 stroke-violet-600 dark:fill-violet-400 dark:stroke-violet-400',
    hollow: 'fill-white dark:fill-slate-900 stroke-violet-600 dark:stroke-violet-400',
    chip: 'bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300',
    bar: 'bg-violet-600 dark:bg-violet-500'
  }
};

const DAY = 864e5;
const EMPTY = 'rounded-2xl border border-dashed border-slate-400 dark:border-slate-600 py-6 px-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400';

const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const one = (n) => n.toFixed(1);
const trim = (n) => String(Number(n.toFixed(1)));
const ms = (iso) => Date.parse(`${iso}T00:00:00Z`);
const fmtDate = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const scoresOf = (points, kind) => points.filter((p) => p.kind === kind).map((p) => p.score);
const allPoints = (mocks) => Object.entries(mocks).flatMap(([key, s]) => s.points.map((p) => ({ ...p, key, label: s.label })));
const setBar = (id, done, goal) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.width = `${goal ? Math.min(100, Math.round((done / goal) * 100)) : 0}%`;
  el.setAttribute('aria-valuemax', String(goal));
  el.setAttribute('aria-valuenow', String(done));
};

/* ---------- Needs attention ---------- */
const URGENCY = {
  urgent: { label: 'Urgent', rank: 0, card: 'bg-rose-50 dark:bg-rose-950/40 ring-rose-300 dark:ring-rose-800', chip: 'bg-rose-700 text-white' },
  soon: { label: 'This week', rank: 1, card: 'bg-amber-50 dark:bg-amber-950/40 ring-amber-300 dark:ring-amber-800', chip: 'bg-amber-700 text-white' },
  review: { label: 'Review', rank: 2, card: 'bg-slate-50 dark:bg-slate-800/70 ring-slate-300 dark:ring-slate-700', chip: 'bg-slate-700 dark:bg-slate-600 text-white' }
};

const renderAttention = ({ activity, pacing, paceLimit, savedQuestions, mocks }) => {
  const items = [];
  Object.entries(pacing).forEach(([key, p]) => {
    if (p.slowestSeconds < paceLimit * 0.9) return;
    items.push({
      level: p.slowestSeconds > paceLimit ? 'urgent' : 'soon',
      title: `${p.slowestTag} is slow`,
      body: `${mocks[key].label}: ${p.slowestSeconds} s per question against ${paceLimit} s allowed.`,
      action: 'Practice in Mock Simulator', go: 'mocks', target: '#mocks-list'
    });
  });
  const oh = activity.officeHours;
  if (oh.done < oh.goal) {
    items.push({ level: 'soon', title: 'Book your office hour', body: `${oh.done} of ${oh.goal} 1-on-1 sessions done this week.`, action: 'Book session', go: 'book-mentor', target: '#mentor-slots-section' });
  }
  if (savedQuestions.length) {
    items.push({ level: 'review', title: `${savedQuestions.length} saved questions`, body: 'Revisit the questions you bookmarked before your next mock.', action: 'Open Mistake Lab', go: 'mocks', target: '#mistake-lab-section' });
  }
  const top = items.sort((a, b) => URGENCY[a.level].rank - URGENCY[b.level].rank).slice(0, 3);
  const list = document.getElementById('an-attention');
  if (!list) return;
  list.innerHTML = top.length === 0
    ? `<li class="md:col-span-3 ${EMPTY}">Nothing urgent. You are on track this week.</li>`
    : top.map((i) => {
      const u = URGENCY[i.level];
      return `
      <li class="flex flex-col rounded-2xl p-4 ring-1 ${u.card}">
        <span class="self-start rounded-md ${u.chip} px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">${u.label}</span>
        <p class="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">${esc(i.title)}</p>
        <p class="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">${esc(i.body)}</p>
        <button type="button" data-an-go="${esc(i.go)}" data-an-target="${esc(i.target)}" class="mt-auto self-start pt-3 text-xs font-extrabold text-blue-700 dark:text-blue-300 hover:underline">${esc(i.action)} →</button>
      </li>`;
    }).join('');
};

/* ---------- Score trajectory ----------
   The chart is drawn at the pixel size of its box, so it fills the card whatever height the layout gives it.
   The box is hidden while another view is open, so a ResizeObserver draws it when it becomes visible. */
let chartData = null;
let dots = [];

const drawChart = () => {
  const box = document.getElementById('an-chart');
  if (!box || !chartData) return;
  const { mocks, scoreMax } = chartData;
  const pts = allPoints(mocks);
  if (pts.length < 2) {
    box.innerHTML = `<p class="${EMPTY}">Complete two mocks to see your score trajectory.</p>`;
    return;
  }
  const W = box.clientWidth, H = box.clientHeight;
  if (W < 120 || H < 120) return; // not laid out yet
  const L = 40, R = 16, T = 16, B = 36;
  const times = pts.map((p) => ms(p.iso));
  const t0 = Math.min(...times), t1 = Math.max(...times);
  const x0 = L + 12, x1 = W - R - 12;
  const span = Math.max(t1 - t0, DAY);
  const x = (t) => x0 + ((t - t0) / span) * (x1 - x0);
  const y = (v) => T + (1 - v / scoreMax) * (H - T - B);

  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = Math.round(scoreMax * f);
    return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke-dasharray="3 4" class="stroke-slate-200 dark:stroke-slate-700"/>
      <text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" class="fill-slate-500 dark:fill-slate-400 font-semibold">${v}</text>`;
  }).join('');

  // A tick every N weeks from the first test, spaced so the labels never overlap
  const stepWeeks = Math.max(1, Math.ceil(64 / (((x1 - x0) * 7 * DAY) / span)));
  let ticks = '';
  for (let t = t0; t <= t1; t += stepWeeks * 7 * DAY) {
    ticks += `<line x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="${T}" y2="${H - B}" class="stroke-slate-100 dark:stroke-slate-800"/>
      <text x="${x(t).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" class="fill-slate-500 dark:fill-slate-400 font-semibold">${fmtDate(t)}</text>`;
  }

  dots = [];
  const series = Object.keys(mocks).map((k) => {
    const tone = TONE[k];
    const sorted = [...mocks[k].points].sort((a, b) => ms(a.iso) - ms(b.iso));
    const d = sorted.map((p, i) => `${i ? 'L' : 'M'}${x(ms(p.iso)).toFixed(1)},${y(p.score).toFixed(1)}`).join(' ');
    const marks = sorted.map((p) => {
      const cx = x(ms(p.iso)), cy = y(p.score);
      const i = dots.push({ p, left: (cx / W) * 100, top: (cy / H) * 100 }) - 1;
      return `
      <g class="an-dot" data-dot="${i}" tabindex="0" role="img" style="cursor:pointer" aria-label="${esc(p.title)}: ${p.score} of ${scoreMax}, ${esc(fmtDate(ms(p.iso)))}">
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="14" fill="transparent" pointer-events="all"/>
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" stroke-width="2" class="${p.kind === 'full' ? tone.solid : tone.hollow}"/>
      </g>`;
    }).join('');
    return `<path d="${d}" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="${tone.line}"/>${marks}`;
  }).join('');

  // The svg is a picture; the list gives screen readers the same numbers
  const textList = Object.keys(mocks).map((k) => `
    <li>${esc(mocks[k].label)}: ${mocks[k].points.map((p) => `${esc(p.title)} ${p.score} of ${scoreMax} on ${esc(fmtDate(ms(p.iso)))}`).join(', ')}.</li>`).join('');

  box.innerHTML = `
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="Line chart of mock scores out of ${scoreMax} by test date, for each subject" class="absolute inset-0">
      ${grid}${ticks}${series}
    </svg>
    <div id="an-tip" role="tooltip" hidden class="pointer-events-none absolute z-10 whitespace-nowrap rounded-xl bg-slate-900 dark:bg-slate-100 px-3 py-2 text-xs font-semibold text-white dark:text-slate-900 shadow-lg"></div>
    <ul class="sr-only">${textList}</ul>`;
};

const showTip = (g) => {
  const tip = document.getElementById('an-tip');
  const d = dots[Number(g.dataset.dot)];
  if (!tip || !d) return;
  const { p } = d;
  tip.innerHTML = `<p class="font-extrabold">${esc(p.title)}</p>
    <p class="tabular-nums">${esc(p.score)} / ${chartData.scoreMax} · Raw ${esc(p.raw)} / ${esc(p.questions)}</p>
    <p class="opacity-75">${esc(fmtDate(ms(p.iso)))}</p>`;
  tip.style.left = `${Math.min(88, Math.max(12, d.left))}%`;
  tip.style.top = `${d.top}%`;
  tip.style.transform = d.top < 30 ? 'translate(-50%, 16px)' : 'translate(-50%, calc(-100% - 12px))';
  tip.hidden = false;
};
const hideTip = () => { const tip = document.getElementById('an-tip'); if (tip) tip.hidden = true; };

/* ---------- Subject breakdown ---------- */
const renderBreakdown = ({ mocks, scoreMax, pacing, paceLimit }) => {
  const box = document.getElementById('an-breakdown');
  if (!box) return;
  box.innerHTML = Object.entries(mocks).map(([key, s]) => {
    const tone = TONE[key];
    const full = scoresOf(s.points, 'full');
    const pre = scoresOf(s.points, 'pre');
    const fullAvg = full.length ? avg(full) : null;
    const preAvg = pre.length ? avg(pre) : null;
    const delta = fullAvg !== null && preAvg !== null ? fullAvg - preAvg : null;
    const pct = fullAvg === null ? 0 : Math.round((fullAvg / scoreMax) * 100);
    const pace = pacing[key];
    const paceOver = pace.slowestSeconds > paceLimit;
    const stat = (label, value, sub = '') => `
      <div class="rounded-xl bg-white dark:bg-slate-900 p-3 ring-1 ring-slate-200 dark:ring-slate-700">
        <dt class="text-[11px] font-semibold text-slate-500 dark:text-slate-400">${label}</dt>
        <dd class="mt-0.5 text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">${value}${sub ? `<span class="ml-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">${sub}</span>` : ''}</dd>
      </div>`;
    return `
      <article class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-4 ring-1 ring-slate-300 dark:ring-slate-700">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="rounded-md ${tone.chip} px-2 py-0.5 text-xs font-extrabold">${esc(s.label)}</span>
          <span class="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">${full.length} of ${s.fullTotal} full mocks</span>
        </div>
        <div class="mt-3 flex flex-wrap items-end justify-between gap-2">
          <p class="tabular-nums"><span class="sr-only">Full mock average: </span><span class="text-3xl font-black text-slate-900 dark:text-white">${fullAvg === null ? '–' : one(fullAvg)}</span><span class="ml-1 text-xs font-bold text-slate-500 dark:text-slate-400">/ ${scoreMax}</span></p>
          ${delta === null ? '' : `<span class="rounded-full ${delta >= 0 ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300'} px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums">${delta >= 0 ? '+' : '−'}${one(Math.abs(delta))} vs pre-mocks</span>`}
        </div>
        <div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div role="progressbar" aria-label="${esc(s.label)} full mock average" aria-valuemin="0" aria-valuemax="${scoreMax}" aria-valuenow="${fullAvg === null ? 0 : Math.round(fullAvg)}" class="h-full rounded-full ${tone.bar}" style="width:${pct}%"></div>
        </div>
        <dl class="mt-3 grid grid-cols-2 gap-2.5">
          ${stat('Best full mock', full.length ? Math.max(...full) : '–')}
          ${stat('Pre-mock average', pre.length ? one(avg(pre)) : '–', pre.length ? `${Math.min(...pre)}–${Math.max(...pre)}` : '')}
        </dl>
        <div class="mt-3 rounded-xl bg-white dark:bg-slate-900 p-3 ring-1 ring-slate-200 dark:ring-slate-700">
          <div class="flex items-center justify-between text-xs font-bold">
            <span class="text-slate-600 dark:text-slate-300">Time per question</span>
            <span class="tabular-nums text-slate-900 dark:text-white">${pace.perQuestion} s <span class="font-semibold text-slate-500 dark:text-slate-400">of ${paceLimit} s</span></span>
          </div>
          <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div role="progressbar" aria-label="${esc(s.label)} time per question" aria-valuemin="0" aria-valuemax="${paceLimit}" aria-valuenow="${pace.perQuestion}" aria-valuetext="${pace.perQuestion} seconds of ${paceLimit} allowed" class="h-full rounded-full ${tone.bar}" style="width:${Math.min(100, Math.round((pace.perQuestion / paceLimit) * 100))}%"></div>
          </div>
          <p class="mt-2 text-xs text-slate-600 dark:text-slate-300">Slowest topic: <strong class="font-bold text-slate-900 dark:text-white">${esc(pace.slowestTag)}</strong> <span class="font-bold tabular-nums ${paceOver ? 'text-rose-700 dark:text-rose-300' : 'text-slate-500 dark:text-slate-400'}">${pace.slowestSeconds} s${paceOver ? ' · over limit' : ''}</span></p>
        </div>
      </article>`;
  }).join('');
};

/* ---------- Recent history + saved questions ---------- */
const renderHistory = ({ mocks, scoreMax }) => {
  const all = allPoints(mocks);
  const rows = all.sort((a, b) => ms(b.iso) - ms(a.iso)).slice(0, 6);
  setTextContent('an-recent-sub', `Latest ${rows.length} of ${all.length} tests`);
  const list = document.getElementById('an-recent');
  if (!list) return;
  list.innerHTML = rows.length === 0 ? `<li class="${EMPTY}">No tests taken yet.</li>` : rows.map((p) => `
    <li class="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 ring-1 ring-slate-300 dark:ring-slate-700">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="rounded-md ${TONE[p.key].chip} px-2 py-0.5 text-[11px] font-extrabold">${esc(p.label)}</span>
          <span class="rounded-md bg-slate-200/70 dark:bg-slate-700 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">${p.kind === 'full' ? 'Full mock' : 'Pre-mock'}</span>
        </div>
        <p class="mt-1 truncate text-sm font-extrabold text-slate-900 dark:text-white">${esc(p.title)}</p>
        <p class="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">${esc(fmtDate(ms(p.iso)))} · Raw ${esc(p.raw)} / ${esc(p.questions)}</p>
      </div>
      <p class="shrink-0 tabular-nums"><span class="sr-only">Score: </span><span class="text-xl font-black text-slate-900 dark:text-white">${esc(p.score)}</span><span class="ml-0.5 text-xs font-bold text-slate-500 dark:text-slate-400">/ ${scoreMax}</span></p>
    </li>`).join('');
};

const renderSaved = ({ savedQuestions, mocks }) => {
  setTextContent('an-saved-count', String(savedQuestions.length));
  const list = document.getElementById('an-saved');
  if (!list) return;
  const rows = [...savedQuestions].sort((a, b) => ms(b.savedOn) - ms(a.savedOn)).slice(0, 4);
  list.innerHTML = rows.length === 0 ? `<li class="${EMPTY}">No saved questions yet.</li>` : rows.map((q) => `
    <li class="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-3 ring-1 ring-slate-300 dark:ring-slate-700">
      <div class="flex items-center justify-between gap-2">
        <span class="rounded-md ${TONE[q.subjectKey].chip} px-2 py-0.5 text-[11px] font-extrabold">${esc(mocks[q.subjectKey].label)}</span>
        <span class="text-[11px] font-semibold tabular-nums text-slate-500 dark:text-slate-400">Saved ${esc(fmtDate(ms(q.savedOn)))}</span>
      </div>
      <p class="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white">${esc(q.topic)}</p>
      <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">${esc(q.source)}</p>
    </li>`).join('');
};

/* ---------- Attendance ---------- */
const renderAttendance = ({ attendance }) => {
  const rows = Object.values(attendance);
  const present = rows.reduce((sum, a) => sum + a.present, 0);
  const total = rows.reduce((sum, a) => sum + a.total, 0);
  setTextContent('an-attendance-pct', total ? `${Math.round((present / total) * 100)}%` : '–');
  setTextContent('an-attendance-sub', `${present} of ${total} live classes attended`);
  setTextContent('an-present', String(present));
  setTextContent('an-absent', String(total - present));
  const list = document.getElementById('an-attendance-list');
  if (!list) return;
  list.innerHTML = rows.map((a) => `
    <li>
      <div class="flex items-center justify-between gap-2 text-xs font-bold">
        <span class="truncate text-slate-700 dark:text-slate-200">${esc(a.label)}</span>
        <span class="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">${a.present} / ${a.total}</span>
      </div>
      <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div role="progressbar" aria-label="${esc(a.label)} attendance" aria-valuemin="0" aria-valuemax="${a.total}" aria-valuenow="${a.present}" class="h-full rounded-full bg-emerald-500" style="width:${a.total ? Math.round((a.present / a.total) * 100) : 0}%"></div>
      </div>
    </li>`).join('');
};

/* ---------- Global leaderboard: one compact row of chips ---------- */
let lb = null;
let lbTab = 'total';
const GTAB_ON = 'global-lb-tab min-h-[34px] rounded-lg text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all';
const GTAB_OFF = 'global-lb-tab min-h-[34px] rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all';
const rankCls = (r) => (r === 1 ? 'bg-amber-400 text-slate-950'
  : r === 2 ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
    : r === 3 ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300');

const renderGlobal = () => {
  const list = document.getElementById('global-leaderboard-list');
  if (!list || !lb) return;
  list.innerHTML = lb.global[lbTab].map((item) => `
    <li class="flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-2 ring-1 ${item.you ? 'bg-blue-50/90 dark:bg-blue-950/50 ring-blue-200 dark:ring-blue-800' : 'bg-slate-50 dark:bg-slate-800/60 ring-slate-200 dark:ring-slate-700'}">
      <span class="grid h-6 min-w-[24px] shrink-0 place-items-center rounded-full px-1 ${rankCls(item.rank)} text-xs font-extrabold tabular-nums"><span class="sr-only">Rank </span>${item.rank}</span>
      <div class="min-w-0 flex-1">
        <p class="truncate text-xs ${item.you ? 'font-extrabold text-blue-950 dark:text-blue-100' : 'font-bold text-slate-700 dark:text-slate-200'}">${esc(item.name)}${item.you ? ' (You)' : ''}</p>
        <p class="text-sm font-black tabular-nums ${item.you ? 'text-blue-950 dark:text-white' : 'text-slate-900 dark:text-white'}">${esc(item.val)}</p>
      </div>
    </li>`).join('');
};

/* ---------- Init ---------- */
export async function initAnalytics() {
  const chart = document.getElementById('an-chart');
  if (chart) {
    chart.textContent = 'Loading…';
    new ResizeObserver(drawChart).observe(chart);
    ['mouseover', 'focusin'].forEach((ev) => chart.addEventListener(ev, (e) => { const g = e.target.closest?.('.an-dot'); if (g) showTip(g); }));
    ['mouseout', 'focusout'].forEach((ev) => chart.addEventListener(ev, (e) => { if (e.target.closest?.('.an-dot')) hideTip(); }));
    chart.addEventListener('click', (e) => { const g = e.target.closest?.('.an-dot'); if (g) showTip(g); }); // touch
    chart.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  }

  // Buttons are re-rendered, so one delegated listener handles every "go to" action
  document.getElementById('view-analytics')?.addEventListener('click', (e) => {
    const go = e.target.closest('[data-an-go]');
    if (!go) return;
    const target = go.dataset.anTarget;
    switchView(go.dataset.anGo, { focus: !target });
    if (target) setTimeout(() => scrollToTarget(target), 0);
  });

  document.querySelectorAll('.global-lb-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      lbTab = tab.dataset.globalTab;
      document.querySelectorAll('.global-lb-tab').forEach((t) => {
        const on = t.dataset.globalTab === lbTab;
        t.setAttribute('aria-pressed', String(on));
        t.className = on ? GTAB_ON : GTAB_OFF;
      });
      renderGlobal();
    });
  });
  api.getLeaderboard().then((d) => { lb = d; renderGlobal(); }).catch(() => {
    const list = document.getElementById('global-leaderboard-list');
    if (list) list.innerHTML = `<li class="${EMPTY}">Leaderboard could not be loaded.</li>`;
  });

  const data = await api.getAnalytics();
  const { activity, mocks, scoreMax } = data;
  const keys = Object.keys(mocks);
  const pts = allPoints(mocks);
  const computed = keys.reduce((sum, k) => { const f = scoresOf(mocks[k].points, 'full'); return sum + (f.length ? avg(f) : 0); }, 0);

  setTextContent('an-overall-avg', trim(data.overallAverage ?? computed));
  setTextContent('an-overall-max', String(scoreMax * keys.length));
  setTextContent('an-accuracy', `${data.accuracy}%`);
  setTextContent('an-tests-taken', String(pts.length));
  setTextContent('an-tests-sub', `${pts.filter((p) => p.kind === 'full').length} full · ${pts.filter((p) => p.kind === 'pre').length} pre-mocks`);
  setTextContent('an-streak', String(data.streakDays));
  setTextContent('an-stat-minutes', String(activity.platformMinutes));
  setTextContent('an-stat-drills', `${activity.drills.done} / ${activity.drills.goal}`);
  setTextContent('an-stat-oh', `${activity.officeHours.done} / ${activity.officeHours.goal}`);
  setBar('an-bar-drills', activity.drills.done, activity.drills.goal);
  setBar('an-bar-oh', activity.officeHours.done, activity.officeHours.goal);

  chartData = data;
  drawChart();
  renderAttention(data);
  renderBreakdown(data);
  renderHistory(data);
  renderSaved(data);
  renderAttendance(data);
}
"""


# =============================================================================
# Driver
# =============================================================================
def read(root, rel):
    return (root / rel).read_text(encoding='utf-8')


def find_root(args):
    base = Path(args[0]) if args else Path(__file__).resolve().parent
    for cand in (base, base / 'Refactored_TopPrepare'):
        if (cand / 'index.html').exists():
            return cand
    raise SystemExit(f'index.html not found in {base}. Put this script in the project folder or pass the path.')


def restore(root):
    backups = sorted(root.glob('_backup_*'))
    if not backups:
        raise SystemExit('No backup folder found.')
    last = backups[-1]
    for src in last.rglob('*'):
        if src.is_file():
            rel = src.relative_to(last)
            shutil.copy2(src, root / rel)
            print(f'restored {rel}')
    print(f'Restored from {last.name}')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    root = find_root(args)
    if '--restore' in sys.argv:
        return restore(root)

    try:
        css = read(root, 'css/styles.css')
        if 'scrollbar-gutter' in css:
            raise PatchError('Already applied (styles.css has scrollbar-gutter).')
        new = {
            'index.html': patch_index(read(root, 'index.html')),
            'css/styles.css': css.rstrip('\n') + '\n' + CSS_ADD,
            'js/core/navigation.js': patch_navigation_date(patch_navigation(read(root, 'js/core/navigation.js'))),
            'js/core/scroll.js': SCROLL_JS,
            'js/features/mocks.js': patch_mocks_js(read(root, 'js/features/mocks.js')),
            'js/features/mentor/book-menu.js': patch_book_menu(read(root, 'js/features/mentor/book-menu.js')),
            'js/features/mentor/cancel-menu.js': patch_cancel_menu(read(root, 'js/features/mentor/cancel-menu.js')),
            'js/features/group.js': patch_group_js(read(root, 'js/features/group.js')),
            'js/features/workbooks.js': patch_workbooks_js(read(root, 'js/features/workbooks.js')),
            'js/features/analytics.js': FEATURE_ANALYTICS,
            'js/api/mock.js': patch_mock(read(root, 'js/api/mock.js')),
            'js/data/mentor.js': patch_mentor_data(read(root, 'js/data/mentor.js')),
            'js/data/mocks.js': patch_mocks_data(read(root, 'js/data/mocks.js')),
            'js/data/groups.js': patch_groups_data(read(root, 'js/data/groups.js')),
            'js/data/workbooks.js': patch_workbooks_data(read(root, 'js/data/workbooks.js')),
            'js/data/analytics.js': DATA_ANALYTICS,
            'js/data/leaderboard.js': DATA_LEADERBOARD,
        }
        if (root / 'API.md').exists():
            new['API.md'] = patch_api_md(read(root, 'API.md'))
    except (PatchError, FileNotFoundError) as err:
        raise SystemExit(f'Nothing was changed. {err}')

    backup = root / f'_backup_{datetime.datetime.now():%Y%m%d_%H%M%S}'
    for rel in new:
        src = root / rel
        if src.exists():
            (backup / rel).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, backup / rel)
    for rel, text in new.items():
        dest = root / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(text, encoding='utf-8', newline='\n')
        print(f'patched  {rel}')
    print(f'\nBackup saved in {backup.name}\nUndo with: python {Path(__file__).name} --restore')


if __name__ == '__main__':
    try:
        main()
    finally:
        if sys.stdin and sys.stdin.isatty():
            input('\nPress Enter to close...')