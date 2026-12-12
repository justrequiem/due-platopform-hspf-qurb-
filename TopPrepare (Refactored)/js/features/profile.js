import { state } from '../core/state.js';
import { closeModal } from '../core/modal.js';

export function initProfile() {
  document.getElementById('profile-settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nextName = document.getElementById('settings-name')?.value.trim() || 'David Brooks';
    const nextTarget = document.getElementById('settings-target')?.value.trim() || '240';

    state.studentFullName = nextName;
    const initials = nextName
      .split(/\s+/)
      .map((part) => (part[0] ? part[0].toUpperCase() : ''))
      .slice(0, 2)
      .join('') || 'DB';

    const sidebarName = document.getElementById('sidebar-user-name');
    const sidebarAvatar = document.getElementById('sidebar-avatar');
    const sidebarTarget = document.getElementById('sidebar-user-target');
    const headerTitle = document.getElementById('header-title');

    if (sidebarName) sidebarName.textContent = state.studentFullName;
    if (sidebarAvatar) sidebarAvatar.textContent = initials;
    if (sidebarTarget) sidebarTarget.textContent = `Avg: 237 / ${nextTarget}`;
    if (headerTitle && state.activeView === 'dashboard') {
      headerTitle.textContent = `Welcome back, ${state.studentFullName}`;
    }

    closeModal('settings-modal');
  });
}
