export function initTheme() {
  const themeModes = ['auto', 'light', 'dark'];
  let currentModeIndex = 1;
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.querySelector('#theme-icon use');

  const applyTheme = () => {
    const mode = themeModes[currentModeIndex];
    const resolved = mode === 'auto' ? (systemDarkQuery.matches ? 'dark' : 'light') : mode;
    document.documentElement.setAttribute('data-theme', resolved);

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
    applyTheme();
  });
  applyTheme();
}
