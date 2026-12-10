const STORAGE_KEY = 'tp-theme';
const THEME_COLORS = { light: '#f4f4f5', dark: '#09090b' };

export function initTheme() {
  const themeModes = ['auto', 'light', 'dark'];
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked */ }
  // Default is Auto (follow the system); a saved choice wins
  let currentModeIndex = Math.max(0, themeModes.indexOf(saved));
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.querySelector('#theme-icon use');

  const applyTheme = () => {
    const mode = themeModes[currentModeIndex];
    const resolved = mode === 'auto' ? (systemDarkQuery.matches ? 'dark' : 'light') : mode;
    document.documentElement.setAttribute('data-theme', resolved);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[resolved]);

    if (!themeToggle || !themeIcon) return;
    if (mode === 'auto') {
      themeToggle.setAttribute('aria-label', 'Theme: Auto');
      themeToggle.setAttribute('title', 'Theme: Auto (click to cycle)');
      themeIcon.setAttribute('href', 'icons.svg#ic-monitor');
    } else if (mode === 'light') {
      themeToggle.setAttribute('aria-label', 'Theme: Light');
      themeToggle.setAttribute('title', 'Theme: Light (click to cycle)');
      themeIcon.setAttribute('href', 'icons.svg#ic-sun');
    } else {
      themeToggle.setAttribute('aria-label', 'Theme: Dark');
      themeToggle.setAttribute('title', 'Theme: Dark (click to cycle)');
      themeIcon.setAttribute('href', 'icons.svg#ic-moon');
    }
  };

  systemDarkQuery.addEventListener('change', () => {
    if (themeModes[currentModeIndex] === 'auto') applyTheme();
  });

  themeToggle?.addEventListener('click', () => {
    currentModeIndex = (currentModeIndex + 1) % themeModes.length;
    try { localStorage.setItem(STORAGE_KEY, themeModes[currentModeIndex]); } catch { /* storage blocked */ }
    applyTheme();
  });
  applyTheme();
}
