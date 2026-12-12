// Lists are rebuilt with innerHTML after every booking, cancellation and confirmation, which drops keyboard focus.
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
