import { esc } from '../core/escape.js';
import { api } from '../api/client.js';
import { setTextContent } from '../core/dom.js';
let activeScope = 'group';
let activeSubject = 'total';

let leaderboardData = {};

// The dashboard hero reads the same group data as the leaderboard, so the two can never disagree
const syncHeroStanding = () => {
  if (!leaderboardData.group) return;
  const group = leaderboardData.group;
  const you = group.total.find((row) => row.you);
  if (!you) return;
  // shortcut: parses the "Group Avg: 227.0" display string, upgrade when the API sends numbers
  const groupAvg = parseFloat(group.avgBySubject.total.replace(/[^\d.]/g, ''));
  const delta = Number((parseFloat(you.val) - groupAvg).toFixed(1));
  setTextContent('hero-rank', `Rank #${you.rank}`);
  setTextContent('hero-delta', `${delta >= 0 ? '+' : '−'}${Math.abs(delta)} ${delta >= 0 ? 'above' : 'below'} group avg (${groupAvg})`);
  setTextContent('hero-accuracy', you.meta.split(' · ')[0]);
};

const renderLeaderboard = () => {
  if (!leaderboardData.group) return;
  const scopeObj = leaderboardData[activeScope];
  const rows = scopeObj[activeSubject];
  const scopeLabel = document.getElementById('lb-scope-label');
  const avgLabel = document.getElementById('lb-avg-label');
  const listEl = document.getElementById('leaderboard-list');
  if (scopeLabel) scopeLabel.textContent = scopeObj.label;
  if (avgLabel) {
    // Only the group scope has an average; the global scope shows none
    const avg = scopeObj.avgBySubject?.[activeSubject];
    avgLabel.textContent = avg ?? '';
    avgLabel.hidden = !avg;
  }
  if (!listEl) return;

  listEl.innerHTML = rows.map((item) => `
    <li class="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${item.you ? 'bg-blue-50/90 dark:bg-blue-950/50 ring-1 ring-blue-200 dark:ring-blue-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}">
      <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full ${item.rank === 1 ? 'bg-amber-400 text-slate-950' : item.rank === 2 ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200' : item.rank === 3 ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300' : 'text-slate-500 dark:text-slate-400'} text-xs font-extrabold tabular-nums">${item.rank}</span>
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm ${item.you ? 'font-extrabold text-blue-950 dark:text-blue-100' : 'font-bold text-slate-800 dark:text-slate-100'}">
          ${esc(item.name)} ${item.you ? '<span class="ml-1 text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">(You)</span>' : ''}
        </p>
        <p class="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">${esc(item.meta)}</p>
      </div>
      <span class="shrink-0 text-sm font-black ${item.you ? 'text-blue-950 dark:text-white' : 'text-slate-800 dark:text-slate-200'} tabular-nums">${esc(item.val)}</span>
    </li>
  `).join('');
};

export async function initLeaderboard() {

  document.querySelectorAll('.scope-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const scope = btn.dataset.scope;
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
      const subject = tab.dataset.tab;
      if (!subject) return;
      activeSubject = subject;
      document.querySelectorAll('.lb-tab').forEach((t) => {
        const isSelected = t.dataset.tab === activeSubject;
        t.setAttribute('aria-selected', String(isSelected));
        t.className = isSelected
          ? 'lb-tab min-h-[34px] rounded-lg text-xs font-extrabold bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs transition-all'
          : 'lb-tab min-h-[34px] rounded-lg text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 transition-all';
      });
      renderLeaderboard();
    });
  });

  leaderboardData = await api.getLeaderboard();
  syncHeroStanding();
  renderLeaderboard();
}