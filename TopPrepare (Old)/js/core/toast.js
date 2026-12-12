const toastEl = document.getElementById('mentor-toast');
let toastTimer;

export const showToast = (msg) => {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3500);
};
