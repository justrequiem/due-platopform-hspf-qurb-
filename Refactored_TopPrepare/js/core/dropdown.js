// Header dropdown: toggle on button click, close on outside click or Escape
export function createDropdown(wrapperId, buttonId, menuId) {
  const wrapper = document.getElementById(wrapperId);
  const button = document.getElementById(buttonId);
  const menu = document.getElementById(menuId);

  const close = () => {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    button?.setAttribute('aria-expanded', 'false');
  };

  button?.addEventListener('click', () => {
    if (!menu) return;
    const isOpen = !menu.hidden;
    menu.hidden = isOpen;
    button.setAttribute('aria-expanded', String(!isOpen));
  });

  // composedPath is read at dispatch time, so a click on a button that re-rendering removes still counts as inside
  document.addEventListener('click', (e) => {
    if (wrapper && !e.composedPath().includes(wrapper)) close();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu && !menu.hidden) { close(); button?.focus(); }
  });

  // Tabbing out of the menu closes it
  wrapper?.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !wrapper.contains(e.relatedTarget)) close();
  });

  return { close };
}
