export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export function money(value) {
  let amount;
  try {
    if (typeof value === 'bigint') amount = value;
    else {
      const numeric = Number(value);
      amount = Number.isFinite(numeric) ? BigInt(Math.trunc(numeric)) : 0n;
    }
  } catch { amount = 0n; }
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
}

export function numberID(value) {
  let amount;
  try { amount = typeof value === 'bigint' ? value : BigInt(Math.trunc(Number(value) || 0)); } catch { amount = 0n; }
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(amount);
}

export function formatDate(value, options = {}) {
  if (!value) return '—';
  if (window.dayjs) {
    try { return window.dayjs(value).locale('id').format(options.long ? 'D MMMM YYYY' : 'D MMM YYYY'); } catch { /* gunakan Intl abaixo */ }
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: options.long ? 'long' : 'short', year: 'numeric' }).format(date);
}

export function localISODate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toast(message, type = 'success') {
  const region = $('#toast-region');
  if (!region) return;
  const item = document.createElement('div');
  item.className = `toast ${type}`;
  item.setAttribute('role', type === 'error' ? 'alert' : 'status');
  item.textContent = String(message);
  const progress = document.createElement('span');
  progress.className = 'toast-progress';
  progress.setAttribute('aria-hidden', 'true');
  item.append(progress);
  region.append(item);
  // Feedback haptik sangat ringan; tidak mengganggu jika browser tidak mendukungnya.
  if (type === 'success' && typeof navigator !== 'undefined' && navigator.vibrate) {
    try { navigator.vibrate(12); } catch { /* haptik opsional */ }
  }
  window.setTimeout(() => {
    item.classList.add('toast-leave');
    window.setTimeout(() => item.remove(), 190);
  }, 3200);
}

export function installMicroInteractions() {
  if (document.documentElement.dataset.microInteractions === 'ready') return;
  document.documentElement.dataset.microInteractions = 'ready';
  // Ripple dibuat dari elemen span, bukan HTML dari input pengguna.
  document.addEventListener('pointerdown', (event) => {
    // Pada layar sentuh, jangan membuat node ripple saat pengguna sedang scroll.
    // Feedback sentuh tetap tersedia lewat :active, toast, dan haptic ringan.
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = event.target.closest('button, .btn, .nav-link, .mobile-nav-link');
    if (!target || target.disabled || event.button !== 0) return;
    const rect = target.getBoundingClientRect();
    const diameter = Math.max(rect.width, rect.height) * 1.35;
    const ripple = document.createElement('span');
    ripple.className = 'press-ripple';
    ripple.style.width = `${diameter}px`;
    ripple.style.height = `${diameter}px`;
    ripple.style.left = `${event.clientX - rect.left - diameter / 2}px`;
    ripple.style.top = `${event.clientY - rect.top - diameter / 2}px`;
    target.append(ripple);
    window.setTimeout(() => ripple.remove(), 560);
  }, { passive: true });
}

export function confirmDialog(title, text, confirmText = 'Ya, lanjutkan') {
  if (!window.Swal) return Promise.resolve(window.confirm(`${title}\n${text}`));
  return window.Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Batal',
    reverseButtons: true
  }).then((result) => result.isConfirmed);
}

export function logError(context, error) {
  // Jangan menulis payload, email, token, atau catatan keuangan ke console.
  console.error(`[PERSONAL FINANCE] ${context}:`, error?.code || error?.name || 'unexpected error');
}

export function refreshIcons(root = document) {
  if (window.lucide?.createIcons) window.lucide.createIcons({ root });
}

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function emptyState(icon, title, description) {
  const wrap = element('div', 'empty-state');
  const iconWrap = element('div', 'empty-icon');
  const i = document.createElement('i');
  i.setAttribute('data-lucide', icon);
  iconWrap.append(i);
  wrap.append(iconWrap, element('b', '', title), element('p', '', description));
  return wrap;
}

export function debounce(callback, delay = 450) {
  let timer;
  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => callback(...args), delay);
  };
}
