const toastEl = document.getElementById('mentor-toast');
let toastTimer;

// The live region stays in the DOM (toggling `hidden` makes screen readers miss the message), only its opacity changes
export const showToast = (msg) => {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.remove('opacity-0', 'pointer-events-none');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('opacity-0', 'pointer-events-none'), 5000);
};
