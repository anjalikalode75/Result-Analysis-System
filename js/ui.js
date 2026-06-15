// =========================================
// Shared UI helpers - Toast, Theme, Sidebar
// =========================================

// Toast notification
export function toast(message, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = message;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// Theme toggle (persists in localStorage)
export function initTheme() {
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
}
export function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  const next = cur === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
}

// Mobile sidebar toggle
export function bindSidebar() {
  const btn = document.querySelector('.sidebar-toggle');
  const side = document.querySelector('.sidebar');
  if (btn && side) {
    btn.addEventListener('click', () => side.classList.toggle('open'));
  }
}

// Loader overlay helper
export function showLoader(target) {
  target.innerHTML = '<div class="loader"></div>';
}
