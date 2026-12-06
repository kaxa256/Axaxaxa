import { CONFIG, DEFAULT_CATEGORIES, PAGE_META } from './config.js';
import { loadStore, saveStore, createEmptyStore, isValidAmount } from './storage.js';
import { $, $$, money, numberID, formatDate, localISODate, toast, confirmDialog, logError, refreshIcons, element, emptyState, debounce } from './ui.js';
import { saveTransaction, deleteTransaction, activeTransactions, findTransaction } from './transactions.js';
import { getCategories, addCategory, removeCategory } from './categories.js';
import { saveGoal, deleteGoal, adjustGoal, activeGoals, goalHistory } from './savings.js';
import { getFinancialTotals, getPeriodRange, filterTransactionsByPeriod, buildCashflowSeries, buildExpenseCategories, sumByType } from './dashboard.js';
import { calculateAnalytics, buildBalanceSeries, buildSavingsSeries } from './analytics.js';
import { renderChart, destroyCharts } from './charts.js';
import { syncNow } from './sync.js';
import { backupJson, restoreJsonFile, exportCsv, exportExcel, exportPdf } from './export.js';

let activeUser = null;
let userKey = 'guest';
let store = createEmptyStore();
let currentPage = 'dashboard';
let dashboardPeriod = 'month';
let analyticsPeriod = 'month';
let dashboardStart = '';
let dashboardEnd = '';
let analyticsStart = '';
let analyticsEnd = '';
let transactionFilters = { search: '', type: 'all', category: 'all', from: '', to: '', sort: 'newest', page: 1 };
let themeMode = (() => { try { return localStorage.getItem('personal-finance:theme') || 'system'; } catch { return 'system'; } })();
let syncTimer = null;
let syncRunning = false;
let syncAgain = false;
let navDockIdleTimer = null;
let navLastScrollY = window.scrollY || 0;
let authRenderVersion = 0;

// Cloud modules load only when needed. The auth screen is rendered immediately,
// so a slow Supabase SDK/CDN cannot leave the login card blank.
let supabase = null;
let authApi = null;
let cloudModulesPromise = null;

function hasSupabaseConfig() {
  return Boolean(
    CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY &&
    !CONFIG.SUPABASE_URL.includes('YOUR-PROJECT') &&
    !CONFIG.SUPABASE_ANON_KEY.includes('YOUR_SUPABASE')
  );
}

function authAvailable() {
  return authApi ? authApi.authAvailable() : hasSupabaseConfig();
}

function loadCloudModules() {
  if (!cloudModulesPromise) {
    cloudModulesPromise = Promise.all([
      import('./auth.js'),
      import('./supabase.js')
    ]).then(([auth, cloud]) => {
      authApi = auth;
      supabase = cloud.supabase;
      return authApi;
    }).catch((error) => {
      cloudModulesPromise = null;
      throw error;
    });
  }
  return cloudModulesPromise;
}

const pageIds = ['dashboard', 'transactions', 'savings', 'analytics', 'settings'];
const today = () => localISODate(new Date());

function applyTheme() {
  document.documentElement.dataset.theme = themeMode;
  // Preferensi tema bersifat opsional; jangan gagalkan inisialisasi bila storage diblokir.
  try { localStorage.setItem('personal-finance:theme', themeMode); } catch { /* tema tetap berlaku selama halaman ini terbuka */ }
  const label = themeMode === 'system' ? 'Tema sistem' : themeMode === 'dark' ? 'Tema gelap' : 'Tema terang';
  $('#theme-button')?.setAttribute('title', label);
  refreshIcons();
}

function cycleTheme() {
  themeMode = themeMode === 'system' ? 'light' : themeMode === 'light' ? 'dark' : 'system';
  applyTheme();
  toast(`Tema diubah: ${themeMode === 'system' ? 'Sistem' : themeMode === 'dark' ? 'Gelap' : 'Terang'}.`);
}

function setSyncStatus(status) {
  const pill = $('#sync-pill');
  const dot = pill?.querySelector('.sync-dot');
  const sideDot = $('#sidebar-sync-dot');
  const labels = {
    local: ['Lokal', 'Mode lokal', 'Data tersimpan di perangkat'],
    pending: ['Menunggu sync', 'Belum tersinkron', 'Perubahan tersimpan lokal'],
    syncing: ['Menyinkronkan', 'Sinkronisasi berjalan', 'Menggabungkan data cloud'],
    online: ['Tersinkron', 'Cloud tersinkron', 'Data lokal dan cloud diperbarui'],
    error: ['Sync tertunda', 'Sinkronisasi gagal', 'Data lokal tetap aman']
  };
  const [label, title, copy] = labels[status] || labels.local;
  if (pill) $('#sync-label').textContent = label;
  if ($('#sidebar-sync-title')) $('#sidebar-sync-title').textContent = title;
  if ($('#sidebar-sync-copy')) $('#sidebar-sync-copy').textContent = copy;
  [dot, sideDot].forEach((item) => {
    if (!item) return;
    item.className = `sync-dot ${status === 'online' ? 'online' : status === 'pending' || status === 'syncing' ? 'pending' : status === 'error' ? 'error' : ''}`;
  });
  if (!activeUser) {
    if ($('#sync-label')) $('#sync-label').textContent = 'Lokal';
    if ($('#sidebar-sync-title')) $('#sidebar-sync-title').textContent = 'Mode lokal';
    if ($('#sidebar-sync-copy')) $('#sidebar-sync-copy').textContent = 'Data tersimpan di perangkat';
  }
}

function saveLocal() {
  const saved = saveStore(userKey, store);
  if (!saved) toast('Penyimpanan perangkat gagal. Periksa ruang penyimpanan browser.', 'error');
  return saved;
}

function scheduleSync() {
  if (!activeUser || !supabase) return;
  setSyncStatus('pending');
  syncAgain = true;
  window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(runScheduledSync, 900);
}

async function runScheduledSync() {
  if (!activeUser || !syncAgain) return;
  if (!navigator.onLine) { setSyncStatus('pending'); return; }
  if (syncRunning) return;
  syncRunning = true;
  syncAgain = false;
  try {
    await syncNow(activeUser, store, userKey, setSyncStatus);
    if (currentPage) renderPage(currentPage);
  } catch (error) {
    logError('sinkronisasi otomatis', error);
    setSyncStatus('error');
  } finally {
    syncRunning = false;
    if (syncAgain) window.setTimeout(runScheduledSync, 500);
  }
}

async function manualSync() {
  if (!activeUser) {
    toast('Mode lokal aktif. Masuk dengan akun Supabase untuk sinkronisasi cloud.', 'error');
    return;
  }
  if (!navigator.onLine) {
    setSyncStatus('pending');
    toast('Tidak ada koneksi internet. Data lokal tetap aman.', 'error');
    return;
  }
  if (syncRunning) { toast('Sinkronisasi sedang berjalan.'); return; }
  syncRunning = true;
  try {
    await syncNow(activeUser, store, userKey, setSyncStatus);
    renderPage(currentPage);
    toast('Sinkronisasi selesai.');
  } catch (error) {
    logError('sinkronisasi manual', error);
    setSyncStatus('error');
    toast(error.message || 'Sinkronisasi gagal. Data lokal tidak dihapus.', 'error');
  } finally {
    syncRunning = false;
  }
}

function afterMutation(message) {
  saveLocal();
  renderPage(currentPage);
  if (activeUser) scheduleSync();
  if (message) toast(message);
}

function showAuthScreen() {
  $('#app-shell').hidden = true;
  $('#auth-screen').hidden = false;
  activeUser = null;
  userKey = 'guest';
  store = createEmptyStore();
  setSyncStatus('local');
  renderAuth('login');
}

async function activateUser(user) {
  if (!user?.id) return;
  if (activeUser?.id === user.id && !$('#app-shell').hidden) return;
  activeUser = user;
  userKey = user.id;
  store = loadStore(userKey);
  $('#auth-screen').hidden = true;
  $('#app-shell').hidden = false;
  setNavDockExpanded(true);
  setSyncStatus('pending');
  renderPage(currentPage);
  if (navigator.onLine && supabase) {
    try {
      await syncNow(activeUser, store, userKey, setSyncStatus);
      renderPage(currentPage);
    } catch (error) {
      logError('sinkronisasi awal', error);
      setSyncStatus('error');
      toast('Data cloud belum tersinkron. Cache lokal tetap dapat digunakan.', 'error');
    }
  }
}

function startGuestMode() {
  activeUser = null;
  userKey = 'guest';
  store = loadStore('guest');
  $('#auth-screen').hidden = true;
  $('#app-shell').hidden = false;
  setNavDockExpanded(true);
  setSyncStatus('local');
  renderPage('dashboard');
  toast('Mode lokal aktif. Data hanya berada di perangkat ini.');
}

function renderAuth(mode = 'login', notice = '') {
  const card = $('#auth-card');
  if (!card) return;
  const configured = authAvailable();
  const title = mode === 'register' ? 'Buat akun baru' : mode === 'forgot' ? 'Atur ulang password' : mode === 'reset' ? 'Password baru' : 'Selamat datang';
  const desc = mode === 'register'
    ? 'Daftar untuk menyimpan dan menyinkronkan catatan keuangan Anda.'
    : mode === 'forgot'
      ? 'Masukkan email akun. Kami akan mengirim tautan pemulihan.'
      : mode === 'reset'
        ? 'Gunakan password baru yang kuat untuk akun Anda.'
        : 'Kelola pemasukan, pengeluaran, dan target tabungan dalam satu tempat.';
  const markup = `
    <h1>${title}</h1>
    <p class="auth-desc">${desc}</p>
    ${notice ? `<div class="auth-notice ${notice.type || ''}" id="auth-notice" role="status"></div>` : ''}
    ${!configured ? '<div class="auth-notice">Supabase belum dikonfigurasi. Anda tetap dapat memakai mode lokal. Isi <b>js/config.js</b> untuk mengaktifkan login dan cloud.</div>' : ''}
    <form id="auth-form" novalidate>
      ${mode !== 'reset' ? '<div class="form-field"><label for="auth-email">EMAIL</label><input class="form-input" id="auth-email" name="email" type="email" autocomplete="email" maxlength="254" placeholder="nama@email.com" required></div>' : ''}
      ${mode === 'login' || mode === 'register' || mode === 'reset' ? `<div class="form-field"><label for="auth-password">${mode === 'reset' ? 'PASSWORD BARU' : 'PASSWORD'}</label><input class="form-input" id="auth-password" name="password" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" minlength="8" placeholder="Minimal 8 karakter" required></div>` : ''}
      ${mode === 'register' || mode === 'reset' ? '<div class="form-field"><label for="auth-confirm">KONFIRMASI PASSWORD</label><input class="form-input" id="auth-confirm" name="confirm" type="password" autocomplete="new-password" minlength="8" placeholder="Ulangi password" required></div>' : ''}
      ${mode === 'register' ? '<p class="form-hint">Gunakan minimal 8 karakter. Konfirmasi email mungkin diperlukan sebelum login.</p>' : ''}
      <button class="btn btn-primary btn-block" type="submit" ${!configured && mode !== 'reset' ? 'disabled' : ''}>${mode === 'register' ? 'Daftar akun' : mode === 'forgot' ? 'Kirim tautan pemulihan' : mode === 'reset' ? 'Simpan password baru' : 'Masuk'}</button>
    </form>
    ${mode === 'login' ? `<div class="auth-actions"><button class="text-button" type="button" data-auth-mode="forgot">Lupa password?</button><button class="text-button" type="button" data-auth-mode="register">Buat akun</button></div>` : `<div class="auth-actions"><button class="text-button" type="button" data-auth-mode="login">Kembali ke login</button>${mode === 'register' ? '<span class="form-hint">Sudah punya akun?</span>' : ''}</div>`}
    ${mode === 'login' || mode === 'register' ? '<div class="auth-divider">ATAU</div><button class="btn btn-secondary btn-block" type="button" id="continue-local">Gunakan tanpa akun · Mode lokal</button>' : ''}
  `;

  const mountCardContent = () => {
    card.innerHTML = markup;
    if (notice && $('#auth-notice', card)) $('#auth-notice', card).textContent = String(notice.text || '');
    card.querySelectorAll('[data-auth-mode]').forEach((button) => button.addEventListener('click', () => renderAuth(button.dataset.authMode)));
    $('#continue-local', card)?.addEventListener('click', startGuestMode);
    $('#auth-form', card)?.addEventListener('submit', handleAuthSubmit);
    card.dataset.authReady = 'true';
    refreshIcons();
  };

  const canFlip = card.dataset.authReady === 'true'
    && typeof card.animate === 'function'
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!canFlip) {
    card.classList.remove('is-flipping');
    mountCardContent();
    return;
  }

  const renderVersion = ++authRenderVersion;
  card.getAnimations().forEach((animation) => animation.cancel());
  card.classList.add('is-flipping');

  // Keep the 3D turn, but animate only transform/opacity. Blur filters and
  // backdrop-filter during rotation cause expensive repaints on mid-range phones.
  const flipOut = card.animate(
    [
      { transform: 'perspective(900px) rotateY(0deg) scale(1)', opacity: 1 },
      { transform: 'perspective(900px) rotateY(82deg) scale(.985)', opacity: .64 }
    ],
    { duration: 155, easing: 'cubic-bezier(.48, 0, .86, .38)' }
  );

  flipOut.onfinish = () => {
    if (renderVersion !== authRenderVersion) return;
    flipOut.cancel();
    mountCardContent();
    const flipIn = card.animate(
      [
        { transform: 'perspective(900px) rotateY(-82deg) scale(.985)', opacity: .64 },
        { transform: 'perspective(900px) rotateY(0deg) scale(1)', opacity: 1 }
      ],
      { duration: 245, easing: 'cubic-bezier(.16, 1, .3, 1)' }
    );
    flipIn.onfinish = () => {
      if (renderVersion === authRenderVersion) {
        flipIn.cancel();
        card.classList.remove('is-flipping');
      }
    };
  };
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const email = $('#auth-email', form)?.value.trim().toLowerCase() || '';
  const password = $('#auth-password', form)?.value || '';
  const confirm = $('#auth-confirm', form)?.value || '';
  const mode = $('#auth-card h1')?.textContent === 'Buat akun baru' ? 'register' : $('#auth-card h1')?.textContent === 'Atur ulang password' ? 'forgot' : $('#auth-card h1')?.textContent === 'Password baru' ? 'reset' : 'login';
  if (mode !== 'reset' && mode !== 'forgot' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { renderAuth(mode, { type: 'error', text: 'Format email belum valid.' }); return; }
  if (mode === 'login' && !password) { toast('Password wajib diisi.', 'error'); return; }
  if ((mode === 'register' || mode === 'reset') && password.length < 8) { toast('Password minimal 8 karakter.', 'error'); return; }
  if ((mode === 'register' || mode === 'reset') && password !== confirm) { toast('Konfirmasi password tidak sama.', 'error'); return; }
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true; submit.textContent = 'Memproses…';
  try {
    const auth = await loadCloudModules();
    if (mode === 'login') {
      const user = await auth.signIn(email, password);
      await activateUser(user);
    } else if (mode === 'register') {
      const result = await auth.signUp(email, password);
      if (result.user && !result.session) {
        renderAuth('login', { type: 'success', text: 'Pendaftaran berhasil. Periksa email untuk verifikasi, lalu masuk.' });
      } else if (result.user) {
        await activateUser(result.user);
      }
    } else if (mode === 'forgot') {
      await auth.requestPasswordReset(email);
      renderAuth('login', { type: 'success', text: 'Jika email terdaftar, tautan pemulihan telah dikirim. Periksa kotak masuk dan spam.' });
    } else {
      await auth.updatePassword(password);
      await auth.signOut();
      showAuthScreen();
      renderAuth('login', { type: 'success', text: 'Password berhasil diperbarui. Silakan masuk dengan password baru.' });
    }
  } catch (error) {
    logError('autentikasi', error);
    const message = translateAuthError(error);
    renderAuth(mode, { type: 'error', text: message });
  }
}

function translateAuthError(error) {
  const text = String(error?.message || '').toLowerCase();
  if (text.includes('invalid login credentials')) return 'Email atau password salah.';
  if (text.includes('email not confirmed')) return 'Email belum diverifikasi. Periksa tautan verifikasi di email Anda.';
  if (text.includes('user already registered')) return 'Email ini sudah terdaftar. Silakan masuk.';
  if (text.includes('password should be at least')) return 'Password terlalu pendek. Gunakan minimal 8 karakter.';
  if (text.includes('rate limit')) return 'Terlalu banyak percobaan. Coba lagi beberapa saat kemudian.';
  if (text.includes('network') || text.includes('fetch')) return 'Koneksi bermasalah. Periksa internet lalu coba lagi.';
  return error?.message || 'Terjadi kesalahan autentikasi.';
}

function setPage(page) {
  if (!pageIds.includes(page)) return;
  const changed = currentPage !== page;
  currentPage = page;
  const pageMotion = {
    dashboard: 'home',
    transactions: 'slide',
    savings: 'spring',
    analytics: 'rise',
    settings: 'tilt'
  };
  $$('.page').forEach((section) => {
    const active = section.id === `page-${page}`;
    section.hidden = !active;
    section.classList.toggle('active', active);
    if (active) section.dataset.transition = changed ? pageMotion[page] : 'none';
  });
  $$('[data-page]').forEach((button) => button.classList.toggle('active', button.dataset.page === page));
  const [eyebrow, title] = PAGE_META[page];
  $('#page-eyebrow').textContent = eyebrow;
  $('#page-title').textContent = page === 'dashboard' ? 'Home' : title;
  $('#sidebar').classList.remove('mobile-open');
  renderPage(page);
}

function addPageHeading(page, subtitle, actions = []) {
  const heading = element('div', 'page-heading');
  const left = element('div');
  left.append(element('h2', '', page), element('p', '', subtitle));
  const right = element('div', 'heading-actions');
  actions.forEach((action) => right.append(action));
  heading.append(left, right);
  return heading;
}

function makeButton(label, icon, className = 'btn btn-secondary', action = '', id = '') {
  const button = element('button', className, label);
  button.type = 'button';
  if (icon) { const iconNode = document.createElement('i'); iconNode.setAttribute('data-lucide', icon); button.prepend(iconNode); }
  if (action) button.dataset.action = action;
  if (id) button.dataset.id = id;
  return button;
}

function statCard(label, value, foot, icon, tint = '') {
  const card = element('article', 'card stat-card');
  const top = element('div', 'stat-top');
  top.append(element('span', 'stat-label', label));
  const iconWrap = element('span', `stat-icon ${tint}`);
  const iconEl = document.createElement('i'); iconEl.setAttribute('data-lucide', icon); iconWrap.append(iconEl);
  top.append(iconWrap);
  card.append(top, element('div', 'stat-value', value), element('div', 'stat-foot', foot));
  return card;
}

function makePanel(title, subtitle = '', chartId = '') {
  const panel = element('section', 'card panel');
  const header = element('div', 'panel-header');
  const titleWrap = element('div');
  titleWrap.append(element('h3', '', title));
  if (subtitle) titleWrap.append(element('p', '', subtitle));
  header.append(titleWrap);
  panel.append(header);
  if (chartId) {
    const wrap = element('div', 'chart-wrap');
    const canvas = document.createElement('canvas'); canvas.id = chartId; canvas.setAttribute('aria-label', title);
    wrap.append(canvas); panel.append(wrap);
  }
  return panel;
}

function periodControl(prefix, value, onChange) {
  const wrap = element('div', 'period-controls');
  const select = element('select', 'select-control'); select.id = `${prefix}-period`;
  [['today', 'Hari ini'], ['week', 'Minggu ini'], ['month', 'Bulan ini'], ['year', 'Tahun ini'], ['custom', 'Rentang khusus']].forEach(([key, label]) => {
    const option = element('option', '', label); option.value = key; option.selected = key === value; select.append(option);
  });
  select.addEventListener('change', onChange);
  wrap.append(select);
  if (value === 'custom') {
    const range = element('div', 'date-range');
    const from = element('input', 'input-control'); from.type = 'date'; from.id = `${prefix}-from`;
    const to = element('input', 'input-control'); to.type = 'date'; to.id = `${prefix}-to`;
    from.value = prefix === 'dashboard' ? dashboardStart : analyticsStart;
    to.value = prefix === 'dashboard' ? dashboardEnd : analyticsEnd;
    from.max = to.value || today(); to.max = today();
    from.addEventListener('change', () => { onChange(null, from.value, to.value); });
    to.addEventListener('change', () => { onChange(null, from.value, to.value); });
    range.append(from, to); wrap.append(range);
  }
  return wrap;
}

function renderPage(page) {
  const target = $(`#page-${page}`);
  if (!target) return;
  destroyCharts();
  target.replaceChildren();
  if (page === 'dashboard') renderDashboard(target);
  if (page === 'transactions') renderTransactions(target);
  if (page === 'savings') renderSavings(target);
  if (page === 'analytics') renderAnalytics(target);
  if (page === 'settings') renderSettings(target);
  refreshIcons(target);
}

function renderDashboard(target) {
  const range = getPeriodRange(dashboardPeriod, dashboardStart, dashboardEnd);
  const selected = filterTransactionsByPeriod(store, range);
  const totals = getFinancialTotals(store);
  const income = sumByType(selected, 'income');
  const expense = sumByType(selected, 'expense');
  const difference = income - expense;

  const heading = addPageHeading('Halo, ini ringkasanmu', 'Kondisi keuanganmu, tersusun dalam satu pandangan.', [makeButton('Tambah transaksi', 'plus', 'btn btn-primary', 'new-transaction')]);
  heading.classList.add('home-heading');
  target.append(heading);

  const hero = element('section', 'home-hero');
  const heroCopy = element('div', 'home-hero-copy');
  const heroLabel = element('div', 'home-hero-label');
  const heroIcon = document.createElement('i'); heroIcon.setAttribute('data-lucide', 'wallet-cards');
  heroLabel.append(heroIcon, element('span', '', 'SALDO TERSEDIA'));
  heroCopy.append(heroLabel, element('div', 'home-hero-balance', money(totals.balance)), element('p', 'home-hero-caption', 'Saldo setelah memperhitungkan pemasukan, pengeluaran, dan alokasi tabungan.'));
  const heroVisual = element('div', 'home-hero-visual');
  heroVisual.append(element('span', 'home-hero-orbit orbit-one'), element('span', 'home-hero-orbit orbit-two'));
  const heroVisualCore = element('div', 'home-hero-visual-core');
  const heroVisualIcon = document.createElement('i'); heroVisualIcon.setAttribute('data-lucide', 'activity');
  heroVisualCore.append(heroVisualIcon);
  heroVisual.append(heroVisualCore, element('span', 'home-hero-visual-caption', 'FINANCIAL PULSE'));
  hero.append(heroCopy, heroVisual);
  target.append(hero);

  const filterRow = element('div', 'home-filter-row');
  const filterCopy = element('div', 'home-filter-copy');
  filterCopy.append(element('b', '', 'Aktivitas periode'), element('span', '', `Periode: ${formatDate(range.start)} – ${formatDate(range.end)}`));
  filterRow.append(filterCopy, periodControl('dashboard', dashboardPeriod, (event, from, to) => {
    if (event) dashboardPeriod = event.target.value;
    if (from !== undefined) { dashboardStart = from; dashboardEnd = to; }
    renderPage('dashboard');
  }));
  target.append(filterRow);

  const stats = element('div', 'stats-grid home-stats');
  stats.append(
    statCard('Pemasukan periode ini', money(income), 'Total dana yang masuk', 'trending-up', 'green'),
    statCard('Pengeluaran periode ini', money(expense), 'Total dana yang digunakan', 'trending-down', 'red'),
    statCard('Total tabungan', money(totals.savings), `${activeGoals(store).length} target aktif`, 'vault', 'orange')
  );
  target.append(stats);

  const net = element('div', 'card panel home-net');
  const netLabel = element('div', 'home-net-copy');
  netLabel.append(element('span', '', 'ARUS KAS BERSIH'), element('small', '', 'Pemasukan dikurangi pengeluaran pada periode terpilih'));
  const netRow = element('div', 'home-net-value');
  netRow.append(element('b', difference >= 0n ? 'positive' : 'negative', money(difference)));
  net.append(netLabel, netRow);
  target.append(net);

  const chartsGrid = element('div', 'dashboard-grid home-charts');
  const cashflow = makePanel('Arus kas', 'Perbandingan pemasukan dan pengeluaran', 'dash-cashflow-chart');
  const categoryPanel = makePanel('Pengeluaran per kategori', 'Distribusi pengeluaran periode ini', 'dash-category-chart');
  chartsGrid.append(cashflow, categoryPanel); target.append(chartsGrid);
  const series = buildCashflowSeries(selected, range);
  if (selected.length) renderChart('dash-cashflow-chart', 'bar', series.labels, [
    { label: 'Pemasukan', data: series.income },
    { label: 'Pengeluaran', data: series.expense }
  ]).catch((error) => logError('grafik dashboard', error));
  else cashflow.querySelector('.chart-wrap').replaceWith(emptyState('chart-no-axes-column-increasing', 'Belum ada data', 'Transaksi pada periode ini akan muncul di sini.'));
  const categories = buildExpenseCategories(selected);
  if (categories.length) renderChart('dash-category-chart', 'doughnut', categories.map((item) => item.name), [{ label: 'Pengeluaran', data: categories.map((item) => Number(item.value)) }]).catch((error) => logError('grafik kategori', error));
  else categoryPanel.querySelector('.chart-wrap').replaceWith(emptyState('chart-pie', 'Belum ada pengeluaran', 'Catat pengeluaran untuk melihat kategori terbesar.'));

  const lower = element('div', 'dashboard-grid home-lower');
  const recentPanel = element('section', 'card panel');
  const recentHeader = element('div', 'panel-header');
  const recentTitle = element('div'); recentTitle.append(element('h3', '', 'Transaksi terbaru'), element('p', '', 'Aktivitas keuangan terakhir'));
  recentHeader.append(recentTitle, makeButton('Lihat semua', 'arrow-up-right', 'btn btn-ghost btn-small', 'go-transactions'));
  recentPanel.append(recentHeader);
  const recent = activeTransactions(store).sort((a, b) => `${b.date}${b.updated_at}`.localeCompare(`${a.date}${a.updated_at}`)).slice(0, 5);
  if (!recent.length) recentPanel.append(emptyState('receipt-text', 'Belum ada transaksi', 'Mulai dengan mencatat pemasukan atau pengeluaran.'));
  else recent.forEach((item) => recentPanel.append(transactionCompactRow(item)));

  const goalPanel = element('section', 'card panel');
  const goalHeader = element('div', 'panel-header');
  const goalTitle = element('div'); goalTitle.append(element('h3', '', 'Target tabungan'), element('p', '', 'Perkembangan target yang sedang berjalan'));
  goalHeader.append(goalTitle, makeButton('Kelola', 'arrow-up-right', 'btn btn-ghost btn-small', 'go-savings'));
  goalPanel.append(goalHeader);
  const goals = activeGoals(store).slice(0, 3);
  if (!goals.length) goalPanel.append(emptyState('vault', 'Belum ada target', 'Buat target untuk mulai merencanakan tabungan.'));
  else goals.forEach((goal) => goalPanel.append(goalProgress(goal, false)));
  lower.append(recentPanel, goalPanel); target.append(lower);
  target.querySelector('[data-action="new-transaction"]')?.addEventListener('click', () => openTransactionDialog());
  target.querySelector('[data-action="go-transactions"]')?.addEventListener('click', () => setPage('transactions'));
  target.querySelector('[data-action="go-savings"]')?.addEventListener('click', () => setPage('savings'));
}

function transactionCompactRow(item) {
  const row = element('div', 'metric-row');
  const left = element('div'); left.append(element('b', '', item.name), element('small', '', `${item.category} · ${formatDate(item.date)}`));
  left.querySelector('b').style.display = 'block'; left.querySelector('b').style.fontSize = '11px';
  left.querySelector('small').style.color = 'var(--text-faint)'; left.querySelector('small').style.fontSize = '9px';
  const amount = element('b', item.type === 'income' ? 'positive' : 'negative', `${item.type === 'income' ? '+' : '−'}${money(item.amount)}`);
  row.append(left, amount); return row;
}

function goalProgress(goal, showActions = true) {
  const wrap = element('div', 'goal-item');
  const pct = goal.target_amount > 0 ? Math.min(100, Math.round(goal.saved_amount / goal.target_amount * 100)) : 0;
  const head = element('div', 'goal-item-head');
  const name = element('div'); name.append(element('h4', '', goal.name), element('small', '', goal.deadline ? `Deadline ${formatDate(goal.deadline)}` : 'Tanpa deadline'));
  head.append(name, element('span', 'goal-percent', `${pct}%`));
  wrap.append(head);
  const track = element('div', 'progress-track'); const fill = element('div', 'progress-fill'); fill.style.width = `${pct}%`; track.append(fill); wrap.append(track);
  const foot = element('div', 'goal-item-foot'); foot.append(element('span', '', `${money(goal.saved_amount)} terkumpul`), element('b', '', `Target ${money(goal.target_amount)}`)); wrap.append(foot);
  if (showActions) {
    const actions = element('div', 'row-actions'); actions.style.marginTop = '12px';
    [['Tambah dana', 'plus', 'goal-deposit'], ['Riwayat', 'history', 'goal-history'], ['Edit', 'pencil', 'goal-edit'], ['Hapus', 'trash-2', 'goal-delete']].forEach(([label, icon, action]) => {
      const button = makeButton('', icon, 'row-action', action, goal.id); button.title = label; button.setAttribute('aria-label', label); actions.append(button);
    });
    wrap.append(actions);
  }
  return wrap;
}

function renderTransactions(target) {
  const addIncome = makeButton('Pemasukan', 'plus', 'btn btn-primary', 'new-income');
  const addExpense = makeButton('Pengeluaran', 'minus', 'btn btn-secondary', 'new-expense');
  target.append(addPageHeading('Riwayat transaksi', 'Cari, filter, dan kelola semua transaksi Anda.', [addIncome, addExpense]));
  const card = element('section', 'card table-card');
  const toolbar = element('div', 'table-toolbar');
  const searchWrap = element('div', 'search-box');
  const searchIcon = document.createElement('i'); searchIcon.setAttribute('data-lucide', 'search');
  const search = element('input', 'input-control'); search.id = 'transaction-search'; search.placeholder = 'Cari nama atau catatan…'; search.value = transactionFilters.search;
  searchWrap.append(searchIcon, search);
  const type = element('select', 'select-control'); type.id = 'transaction-type';
  [['all', 'Semua jenis'], ['income', 'Pemasukan'], ['expense', 'Pengeluaran']].forEach(([v, label]) => { const option = element('option', '', label); option.value = v; option.selected = transactionFilters.type === v; type.append(option); });
  const category = element('select', 'select-control'); category.id = 'transaction-category';
  const historicalCategories = activeTransactions(store).map((item) => item.category);
  const knownCategories = [...new Set([...getCategories(store, 'income'), ...getCategories(store, 'expense'), ...historicalCategories])];
  [['all', 'Semua kategori'], ...knownCategories.map((name) => [name, name])].forEach(([v, label]) => { const option = element('option', '', label); option.value = v; option.selected = transactionFilters.category === v; category.append(option); });
  const from = element('input', 'input-control'); from.type = 'date'; from.id = 'transaction-from'; from.value = transactionFilters.from; from.title = 'Dari tanggal';
  const to = element('input', 'input-control'); to.type = 'date'; to.id = 'transaction-to'; to.value = transactionFilters.to; to.title = 'Sampai tanggal';
  const sort = element('select', 'select-control'); sort.id = 'transaction-sort';
  [['newest', 'Terbaru'], ['oldest', 'Terlama']].forEach(([v, label]) => { const option = element('option', '', label); option.value = v; option.selected = transactionFilters.sort === v; sort.append(option); });
  toolbar.append(searchWrap, type, category, from, to, sort); card.append(toolbar);

  let filtered = activeTransactions(store).filter((item) => {
    const query = transactionFilters.search.toLocaleLowerCase('id');
    const matchesText = !query || `${item.name} ${item.note || ''}`.toLocaleLowerCase('id').includes(query);
    return matchesText && (transactionFilters.type === 'all' || item.type === transactionFilters.type) &&
      (transactionFilters.category === 'all' || item.category === transactionFilters.category) &&
      (!transactionFilters.from || item.date >= transactionFilters.from) && (!transactionFilters.to || item.date <= transactionFilters.to);
  });
  filtered.sort((a, b) => transactionFilters.sort === 'newest' ? `${b.date}${b.created_at}`.localeCompare(`${a.date}${a.created_at}`) : `${a.date}${a.created_at}`.localeCompare(`${b.date}${b.created_at}`));
  const totalPages = Math.max(1, Math.ceil(filtered.length / CONFIG.PAGE_SIZE));
  transactionFilters.page = Math.min(transactionFilters.page, totalPages);
  const start = (transactionFilters.page - 1) * CONFIG.PAGE_SIZE;
  const shown = filtered.slice(start, start + CONFIG.PAGE_SIZE);
  const tableScroll = element('div', 'table-scroll');
  if (!shown.length) tableScroll.append(emptyState('receipt-text', 'Tidak ada transaksi', 'Ubah filter atau tambahkan transaksi baru.'));
  else {
    const table = document.createElement('table');
    const thead = document.createElement('thead'); const headRow = document.createElement('tr');
    ['Tanggal', 'Nama transaksi', 'Kategori', 'Jenis', 'Nominal', 'Aksi'].forEach((name) => headRow.append(element('th', '', name)));
    thead.append(headRow); table.append(thead);
    const tbody = document.createElement('tbody');
    shown.forEach((item) => {
      const tr = document.createElement('tr');
      tr.append(element('td', '', formatDate(item.date)));
      const nameCell = element('td', 'primary-cell', item.name); tr.append(nameCell);
      tr.append(element('td', '', item.category));
      const typeCell = element('td'); typeCell.append(element('span', `type-chip ${item.type}`, item.type === 'income' ? 'Pemasukan' : 'Pengeluaran')); tr.append(typeCell);
      tr.append(element('td', `amount-cell ${item.type === 'income' ? 'amount-income' : 'amount-expense'}`, `${item.type === 'income' ? '+' : '−'}${money(item.amount)}`));
      const actionCell = element('td'); const actions = element('div', 'row-actions');
      [['Detail', 'eye', 'transaction-detail'], ['Edit', 'pencil', 'transaction-edit'], ['Hapus', 'trash-2', 'transaction-delete']].forEach(([label, icon, action]) => {
        const button = makeButton('', icon, `row-action ${action === 'transaction-delete' ? 'delete' : ''}`, action, item.id); button.title = label; button.setAttribute('aria-label', label); actions.append(button);
      });
      actionCell.append(actions); tr.append(actionCell); tbody.append(tr);
    });
    table.append(tbody); tableScroll.append(table);
  }
  card.append(tableScroll);
  const footer = element('div', 'table-footer');
  footer.append(element('span', '', `${filtered.length ? start + 1 : 0}–${Math.min(start + CONFIG.PAGE_SIZE, filtered.length)} dari ${filtered.length} transaksi`));
  const pagination = element('div', 'pagination');
  const prev = element('button', '', '‹'); prev.disabled = transactionFilters.page <= 1; prev.title = 'Halaman sebelumnya'; prev.addEventListener('click', () => { transactionFilters.page -= 1; renderPage('transactions'); });
  const pageText = element('span', '', `${transactionFilters.page} / ${totalPages}`); pageText.style.fontSize = '10px';
  const next = element('button', '', '›'); next.disabled = transactionFilters.page >= totalPages; next.title = 'Halaman berikutnya'; next.addEventListener('click', () => { transactionFilters.page += 1; renderPage('transactions'); });
  pagination.append(prev, pageText, next); footer.append(pagination); card.append(footer); target.append(card);

  const updateFilter = debounce(() => {
    transactionFilters.search = search.value.trim(); transactionFilters.type = type.value; transactionFilters.category = category.value;
    transactionFilters.from = from.value; transactionFilters.to = to.value; transactionFilters.sort = sort.value; transactionFilters.page = 1;
    renderPage('transactions');
  }, 160);
  [search, type, category, from, to, sort].forEach((control) => control.addEventListener(control === search ? 'input' : 'change', updateFilter));
  addIncome.addEventListener('click', () => openTransactionDialog('income'));
  addExpense.addEventListener('click', () => openTransactionDialog('expense'));
  card.addEventListener('click', handleTransactionAction);
}

async function handleTransactionAction(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, id } = button.dataset;
  const item = findTransaction(store, id);
  if (!item) return;
  if (action === 'transaction-detail') showTransactionDetail(item);
  if (action === 'transaction-edit') openTransactionDialog(item.type, id);
  if (action === 'transaction-delete') {
    if (await confirmDialog('Hapus transaksi?', 'Transaksi akan diarsipkan sebagai terhapus dan tidak lagi dihitung.')) {
      try { deleteTransaction(store, id); afterMutation('Transaksi dihapus.'); } catch (error) { toast(error.message, 'error'); }
    }
  }
}

function showTransactionDetail(item) {
  if (!window.Swal) {
    window.alert([
      `Nama: ${item.name}`, `Jenis: ${item.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}`,
      `Kategori: ${item.category}`, `Tanggal: ${formatDate(item.date, { long: true })}`,
      `Nominal: ${money(item.amount)}`, `Catatan: ${item.note || '—'}`
    ].join('\n'));
    return;
  }
  window.Swal.fire({
    title: 'Detail transaksi',
    html: '<div class="metric-list" id="transaction-detail-content"></div>',
    confirmButtonText: 'Tutup',
    didOpen: () => {
      const root = $('#transaction-detail-content');
      const rows = [['Nama', item.name], ['Jenis', item.type === 'income' ? 'Pemasukan' : 'Pengeluaran'], ['Kategori', item.category], ['Tanggal', formatDate(item.date, { long: true })], ['Nominal', money(item.amount)], ['Catatan', item.note || '—']];
      rows.forEach(([label, value]) => { const row = element('div', 'metric-row'); row.append(element('span', '', label), element('b', '', value)); root.append(row); });
    }
  });
}

function openTransactionDialog(type = 'expense', id = null) {
  const existing = id ? findTransaction(store, id) : null;
  const initialType = existing?.type || type || 'expense';
  if (!window.Swal) {
    // Fallback browser-native agar CRUD lokal masih dapat dipakai saat CDN dialog gagal dimuat.
    const ask = (label, value = '') => window.prompt(label, String(value ?? ''));
    const name = ask('Nama transaksi', existing?.name || ''); if (name === null) return;
    const nextType = ask('Jenis transaksi: income atau expense', initialType); if (nextType === null) return;
    const amount = ask('Nominal Rupiah (bilangan bulat)', existing?.amount ?? ''); if (amount === null) return;
    const names = getCategories(store, nextType);
    if (existing?.type === nextType && existing.category && !names.includes(existing.category)) names.unshift(existing.category);
    const category = ask(`Kategori (${names.join(', ')})`, existing?.type === nextType ? existing.category : names[0] || 'Lainnya'); if (category === null) return;
    const date = ask('Tanggal (YYYY-MM-DD)', existing?.date || today()); if (date === null) return;
    const note = ask('Catatan (opsional)', existing?.note || ''); if (note === null) return;
    try { saveTransaction(store, { name, type: nextType, amount, category, date, note }, userKey, id); afterMutation(existing ? 'Transaksi diperbarui.' : 'Transaksi ditambahkan.'); }
    catch (error) { toast(error.message, 'error'); }
    return;
  }
  window.Swal.fire({
    title: existing ? 'Edit transaksi' : 'Tambah transaksi',
    html: `
      <div class="dialog-grid">
        <div class="dialog-field full"><label for="tx-name">Nama transaksi</label><input id="tx-name" maxlength="80" placeholder="Contoh: Belanja bulanan"></div>
        <div class="dialog-field"><label for="tx-type">Jenis</label><select id="tx-type"><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option></select></div>
        <div class="dialog-field"><label for="tx-amount">Nominal (Rp)</label><input id="tx-amount" type="number" inputmode="numeric" min="1" step="1" placeholder="150000"></div>
        <div class="dialog-field"><label for="tx-category">Kategori</label><select id="tx-category"></select></div>
        <div class="dialog-field"><label for="tx-date">Tanggal</label><input id="tx-date" type="date" max="9999-12-31"></div>
        <div class="dialog-field full"><label for="tx-note">Catatan (opsional)</label><textarea id="tx-note" maxlength="300" placeholder="Tambahkan keterangan singkat"></textarea></div>
      </div>`,
    showCancelButton: true,
    confirmButtonText: existing ? 'Simpan perubahan' : 'Simpan transaksi',
    cancelButtonText: 'Batal',
    focusConfirm: false,
    didOpen: () => {
      $('#tx-name').value = existing?.name || '';
      $('#tx-type').value = initialType;
      $('#tx-amount').value = existing?.amount ?? '';
      $('#tx-date').value = existing?.date || today();
      $('#tx-note').value = existing?.note || '';
      const fillCategories = () => {
        const select = $('#tx-category'); select.replaceChildren();
        const names = getCategories(store, $('#tx-type').value);
        // Kategori yang sudah diarsipkan tetap dipertahankan saat mengedit transaksi lama.
        if (existing?.type === $('#tx-type').value && existing.category && !names.includes(existing.category)) names.unshift(existing.category);
        names.forEach((name) => { const option = element('option', '', name); option.value = name; select.append(option); });
        select.value = existing?.type === $('#tx-type').value && existing?.category ? existing.category : select.options[0]?.value || '';
      };
      fillCategories(); $('#tx-type').addEventListener('change', fillCategories);
      $('#tx-name').focus();
    },
    preConfirm: () => {
      const data = { name: $('#tx-name').value, type: $('#tx-type').value, amount: $('#tx-amount').value, category: $('#tx-category').value, date: $('#tx-date').value, note: $('#tx-note').value };
      try {
        if (data.type !== 'income' && data.type !== 'expense') throw new Error('Pilih jenis transaksi.');
        if (!isValidAmount(Number(data.amount))) throw new Error('Nominal harus bilangan bulat positif.');
        if (!data.date) throw new Error('Tanggal wajib diisi.');
        if (!data.category) throw new Error('Kategori wajib dipilih.');
        if (data.name.trim().length < 2) throw new Error('Nama transaksi minimal 2 karakter.');
        return data;
      } catch (error) { window.Swal.showValidationMessage(error.message); return false; }
    }
  }).then((result) => {
    if (!result.isConfirmed) return;
    try { saveTransaction(store, result.value, userKey, id); afterMutation(existing ? 'Transaksi diperbarui.' : 'Transaksi ditambahkan.'); }
    catch (error) { toast(error.message, 'error'); }
  });
}

function renderSavings(target) {
  const addButton = makeButton('Buat target', 'plus', 'btn btn-primary', 'goal-add');
  target.append(addPageHeading('Target tabungan', 'Tabungan dicatat sebagai alokasi dari saldo, bukan pemasukan baru.', [addButton]));
  const totals = getFinancialTotals(store);
  const stats = element('div', 'stats-grid');
  stats.append(
    statCard('Total tabungan', money(totals.savings), 'Dana yang sudah dialokasikan', 'vault', 'orange'),
    statCard('Saldo tersedia', money(totals.balance), 'Saldo setelah alokasi tabungan', 'wallet', 'green'),
    statCard('Target aktif', String(activeGoals(store).length), 'Target yang belum dihapus', 'target', ''),
    statCard('Riwayat perubahan', String(store.savings_history.filter((item) => !item.deleted_at).length), 'Setoran dan penarikan tercatat', 'history', '')
  ); target.append(stats);
  const goals = activeGoals(store).sort((a, b) => String(a.deadline || '9999').localeCompare(String(b.deadline || '9999')));
  const grid = element('div', 'settings-grid');
  if (!goals.length) grid.append(emptyState('vault', 'Belum ada target tabungan', 'Buat target pertama dan mulai alokasikan dana.'));
  else goals.forEach((goal) => grid.append(goalProgress(goal, true)));
  target.append(grid);
  addButton.addEventListener('click', () => openGoalDialog());
  grid.addEventListener('click', handleGoalAction);
}

async function handleGoalAction(event) {
  const button = event.target.closest('[data-action]'); if (!button) return;
  const { action, id } = button.dataset;
  const goal = activeGoals(store).find((item) => item.id === id); if (!goal) return;
  if (action === 'goal-edit') openGoalDialog(id);
  if (action === 'goal-deposit') openGoalAdjustment(id, 'deposit');
  if (action === 'goal-history') showGoalHistory(goal);
  if (action === 'goal-delete') {
    if (await confirmDialog('Hapus target tabungan?', 'Target akan diarsipkan. Riwayat perubahan dan transaksi tetap dipertahankan.')) {
      try { deleteGoal(store, id, userKey); afterMutation('Target tabungan dihapus. Alokasi dananya dikembalikan ke saldo tersedia.') } catch (error) { toast(error.message, 'error'); }
    }
  }
}

function openGoalDialog(id = null) {
  const existing = id ? activeGoals(store).find((item) => item.id === id) : null;
  if (!window.Swal) {
    const name = window.prompt('Nama target tabungan', existing?.name || ''); if (name === null) return;
    const target = window.prompt('Target nominal Rupiah (bilangan bulat)', existing?.target_amount ?? ''); if (target === null) return;
    const deadline = window.prompt('Deadline YYYY-MM-DD (kosongkan bila tidak ada)', existing?.deadline || ''); if (deadline === null) return;
    try { saveGoal(store, { name, target_amount: target, deadline: deadline || null }, userKey, id); afterMutation(existing ? 'Target diperbarui.' : 'Target tabungan dibuat.'); }
    catch (error) { toast(error.message, 'error'); }
    return;
  }
  window.Swal.fire({
    title: existing ? 'Edit target tabungan' : 'Buat target tabungan',
    html: '<div class="dialog-grid"><div class="dialog-field full"><label for="goal-name">Nama target</label><input id="goal-name" maxlength="70" placeholder="Contoh: Dana darurat"></div><div class="dialog-field"><label for="goal-target">Target nominal (Rp)</label><input id="goal-target" type="number" inputmode="numeric" min="1" step="1" placeholder="5000000"></div><div class="dialog-field"><label for="goal-deadline">Deadline (opsional)</label><input id="goal-deadline" type="date"></div></div>',
    showCancelButton: true, confirmButtonText: existing ? 'Simpan perubahan' : 'Buat target', cancelButtonText: 'Batal',
    didOpen: () => { $('#goal-name').value = existing?.name || ''; $('#goal-target').value = existing?.target_amount || ''; $('#goal-deadline').value = existing?.deadline || ''; $('#goal-name').focus(); },
    preConfirm: () => {
      const data = { name: $('#goal-name').value, target_amount: $('#goal-target').value, deadline: $('#goal-deadline').value || null };
      try { if (data.name.trim().length < 2) throw new Error('Nama target minimal 2 karakter.'); if (!isValidAmount(Number(data.target_amount))) throw new Error('Target harus bilangan bulat positif.'); return data; }
      catch (error) { window.Swal.showValidationMessage(error.message); return false; }
    }
  }).then((result) => {
    if (!result.isConfirmed) return;
    try { saveGoal(store, result.value, userKey, id); afterMutation(existing ? 'Target diperbarui.' : 'Target tabungan dibuat.'); }
    catch (error) { toast(error.message, 'error'); }
  });
}

function openGoalAdjustment(goalId, initialType = 'deposit') {
  const goal = activeGoals(store).find((item) => item.id === goalId); if (!goal) return;
  if (!window.Swal) {
    const type = window.prompt('Jenis perubahan: deposit atau withdrawal', initialType); if (type === null) return;
    const amount = window.prompt('Nominal Rupiah (bilangan bulat)', ''); if (amount === null) return;
    const note = window.prompt('Catatan (opsional)', ''); if (note === null) return;
    try { adjustGoal(store, goalId, amount, type, note, userKey); afterMutation(type === 'deposit' ? 'Dana berhasil ditambahkan ke tabungan.' : 'Dana tabungan berhasil dikurangi.'); }
    catch (error) { toast(error.message, 'error'); }
    return;
  }
  window.Swal.fire({
    title: 'Perbarui dana tabungan',
    html: `<p style="margin:0 0 14px;text-align:left">${escapeText(goal.name)} · Terkumpul ${money(goal.saved_amount)}</p><div class="dialog-grid"><div class="dialog-field"><label for="goal-adjust-type">Jenis perubahan</label><select id="goal-adjust-type"><option value="deposit">Tambah dana</option><option value="withdrawal">Kurangi dana</option></select></div><div class="dialog-field"><label for="goal-adjust-amount">Nominal (Rp)</label><input id="goal-adjust-amount" type="number" inputmode="numeric" min="1" step="1" placeholder="100000"></div><div class="dialog-field full"><label for="goal-adjust-note">Catatan (opsional)</label><input id="goal-adjust-note" maxlength="200" placeholder="Contoh: Setoran mingguan"></div></div>`,
    showCancelButton: true, confirmButtonText: 'Simpan perubahan', cancelButtonText: 'Batal',
    didOpen: () => { $('#goal-adjust-type').value = initialType; $('#goal-adjust-amount').focus(); },
    preConfirm: () => {
      const data = { type: $('#goal-adjust-type').value, amount: $('#goal-adjust-amount').value, note: $('#goal-adjust-note').value };
      try { if (!isValidAmount(Number(data.amount))) throw new Error('Nominal harus bilangan bulat positif.'); if (data.type === 'withdrawal' && Number(data.amount) > goal.saved_amount) throw new Error('Dana tabungan tidak mencukupi.'); return data; }
      catch (error) { window.Swal.showValidationMessage(error.message); return false; }
    }
  }).then((result) => {
    if (!result.isConfirmed) return;
    try { adjustGoal(store, goalId, result.value.amount, result.value.type, result.value.note, userKey); afterMutation(result.value.type === 'deposit' ? 'Dana berhasil ditambahkan ke tabungan.' : 'Dana tabungan berhasil dikurangi.'); }
    catch (error) { toast(error.message, 'error'); }
  });
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function showGoalHistory(goal) {
  const history = goalHistory(store, goal.id);
  if (!window.Swal) {
    const summary = history.length ? history.map((item) => `${formatDate(item.created_at)} · ${item.type === 'deposit' ? 'Tambah' : 'Kurangi'} ${money(item.amount)}${item.note ? ` · ${item.note}` : ''}`).join('\n') : 'Belum ada perubahan dana.';
    window.alert(summary);
    return;
  }
  window.Swal.fire({
    title: 'Riwayat tabungan',
    html: '<div id="goal-history-list" class="metric-list"></div>',
    confirmButtonText: 'Tutup',
    didOpen: () => {
      const root = $('#goal-history-list');
      if (!history.length) { root.append(element('p', '', 'Belum ada perubahan dana.')); return; }
      history.forEach((item) => {
        const row = element('div', 'metric-row');
        const left = element('div'); left.append(element('b', '', item.type === 'deposit' ? 'Tambah dana' : 'Kurangi dana'), element('small', '', `${formatDate(item.created_at)}${item.note ? ` · ${item.note}` : ''}`));
        left.querySelector('b').style.display = 'block'; left.querySelector('b').style.fontSize = '11px'; left.querySelector('small').style.color = 'var(--text-faint)'; left.querySelector('small').style.fontSize = '9px';
        row.append(left, element('b', item.type === 'deposit' ? 'positive' : 'negative', `${item.type === 'deposit' ? '+' : '−'}${money(item.amount)}`)); root.append(row);
      });
    }
  });
}

function renderAnalytics(target) {
  const range = getPeriodRange(analyticsPeriod, analyticsStart, analyticsEnd);
  const metrics = calculateAnalytics(store, range);
  const themeColors = getComputedStyle(document.documentElement);
  const successColor = themeColors.getPropertyValue('--success').trim() || '#159B72';
  const primaryColor = themeColors.getPropertyValue('--primary').trim() || '#0F9F85';
  const dangerColor = themeColors.getPropertyValue('--danger').trim() || '#D95757';
  target.append(addPageHeading('Analisis keuangan', 'Pahami pola arus kas dan kebiasaan pengeluaran.', []));
  const filterRow = element('div', 'page-heading');
  filterRow.append(element('div', '', `${formatDate(range.start)} – ${formatDate(range.end)}`), periodControl('analytics', analyticsPeriod, (event, from, to) => {
    if (event) analyticsPeriod = event.target.value;
    if (from !== undefined) { analyticsStart = from; analyticsEnd = to; }
    renderPage('analytics');
  })); target.append(filterRow);
  const stats = element('div', 'stats-grid');
  stats.append(
    statCard('Total pemasukan', money(metrics.income), 'Pada periode terpilih', 'trending-up', 'green'),
    statCard('Total pengeluaran', money(metrics.expense), 'Pada periode terpilih', 'trending-down', 'red'),
    statCard('Arus kas bersih', money(metrics.net), 'Pemasukan dikurangi pengeluaran', 'activity', metrics.net >= 0 ? 'green' : 'red'),
    statCard('Rasio alokasi tabungan', `${metrics.savingsRatio.toFixed(1).replace('.', ',')}%`, 'Alokasi bersih tabungan / pemasukan', 'vault', 'orange')
  ); target.append(stats);
  const summary = element('section', 'card panel'); summary.style.marginBottom = '16px';
  summary.append(element('h3', '', 'Ringkasan periode'));
  const list = element('div', 'metric-list');
  const previousText = (value) => value === null ? 'Belum ada pembanding' : `${value >= 0 ? '+' : ''}${value.toFixed(1).replace('.', ',')}% dibanding periode sebelumnya`;
  [
    ['Rata-rata pengeluaran per hari', money(metrics.dailyAverage)],
    ['Rata-rata per transaksi keluar', money(metrics.averageTransaction)],
    ['Pengeluaran terbesar', metrics.topTransaction ? `${metrics.topTransaction.name} · ${money(metrics.topTransaction.amount)}` : 'Belum ada data'],
    ['Kategori tertinggi', metrics.topCategory ? `${metrics.topCategory[0]} · ${money(metrics.topCategory[1])}` : 'Belum ada data'],
    ['Perubahan pemasukan', previousText(metrics.incomeChange)],
    ['Perubahan pengeluaran', previousText(metrics.expenseChange)],
    ['Saldo tersedia saat ini', money(metrics.availableBalance)]
  ].forEach(([label, value]) => { const row = element('div', 'metric-row'); row.append(element('span', '', label), element('b', '', value)); list.append(row); });
  summary.append(list); target.append(summary);

  const grid = element('div', 'dashboard-grid equal');
  grid.append(makePanel('Pemasukan vs pengeluaran', 'Perbandingan transaksi per hari/per bulan', 'analytics-bar-chart'));
  grid.append(makePanel('Perkembangan saldo tersedia', 'Saldo kumulatif setelah alokasi tabungan', 'analytics-balance-chart'));
  grid.append(makePanel('Komposisi pengeluaran', 'Distribusi berdasarkan kategori', 'analytics-doughnut-chart'));
  grid.append(makePanel('Perkembangan tabungan', 'Akumulasi setoran dikurangi penarikan', 'analytics-savings-chart'));
  target.append(grid);
  const selected = filterTransactionsByPeriod(store, range);
  if (selected.length) {
    const cash = buildCashflowSeries(selected, range);
    renderChart('analytics-bar-chart', 'bar', cash.labels, [
      { label: 'Pemasukan', data: cash.income, backgroundColor: successColor },
      { label: 'Pengeluaran', data: cash.expense, backgroundColor: dangerColor }
    ]).catch((error) => logError('grafik analisis arus kas', error));
  } else grid.children[0].querySelector('.chart-wrap').replaceWith(emptyState('chart-column', 'Belum ada data', 'Transaksi akan membentuk grafik ini.'));
  const balance = buildBalanceSeries(store, range);
  if (store.transactions.length || store.savings_history.length) renderChart('analytics-balance-chart', 'line', balance.labels, [{ label: 'Saldo tersedia', data: balance.values, borderColor: primaryColor, backgroundColor: primaryColor + '22' }]).catch((error) => logError('grafik saldo', error));
  else grid.children[1].querySelector('.chart-wrap').replaceWith(emptyState('chart-line', 'Belum ada data', 'Grafik saldo muncul setelah ada transaksi.'));
  const category = buildExpenseCategories(selected);
  if (category.length) renderChart('analytics-doughnut-chart', 'doughnut', category.map((item) => item.name), [{ label: 'Pengeluaran', data: category.map((item) => Number(item.value)) }]).catch((error) => logError('grafik kategori analisis', error));
  else grid.children[2].querySelector('.chart-wrap').replaceWith(emptyState('chart-pie', 'Belum ada pengeluaran', 'Belum ada kategori untuk dibandingkan.'));
  const savings = buildSavingsSeries(store, range);
  if (store.savings_history.length) renderChart('analytics-savings-chart', 'line', savings.labels, [{ label: 'Total tabungan', data: savings.values, borderColor: successColor, backgroundColor: successColor + '22' }]).catch((error) => logError('grafik tabungan', error));
  else grid.children[3].querySelector('.chart-wrap').replaceWith(emptyState('vault', 'Belum ada riwayat', 'Tambahkan dana ke target untuk melihat progres.'));
}

function renderSettings(target) {
  target.append(addPageHeading('Pengaturan', 'Kelola akun, tampilan, data, dan sinkronisasi.', []));
  const grid = element('div', 'settings-grid');
  const account = element('section', 'card setting-card'); account.append(element('h3', '', 'Akun dan sinkronisasi'), element('p', '', activeUser ? 'Akun cloud aktif. Data cache dipisahkan berdasarkan ID akun.' : 'Anda sedang menggunakan penyimpanan lokal di perangkat ini.'));
  const accountRow = element('div', 'setting-row');
  const accountInfo = element('div'); accountInfo.append(element('b', '', activeUser?.email || 'Mode lokal'), element('small', '', activeUser ? 'Supabase Auth' : 'Belum terhubung ke akun cloud'));
  accountRow.append(accountInfo, makeButton(activeUser ? 'Sinkronkan' : 'Login cloud', 'refresh-cw', 'btn btn-secondary btn-small', 'settings-sync')); account.append(accountRow);
  const themeRow = element('div', 'setting-row'); const themeInfo = element('div'); themeInfo.append(element('b', '', 'Tema aplikasi'), element('small', '', 'Terang, gelap, atau mengikuti sistem'));
  const themeSelect = element('select', 'select-control'); [['system', 'Sistem'], ['light', 'Terang'], ['dark', 'Gelap']].forEach(([v, label]) => { const option = element('option', '', label); option.value = v; option.selected = themeMode === v; themeSelect.append(option); }); themeSelect.addEventListener('change', () => { themeMode = themeSelect.value; applyTheme(); }); themeRow.append(themeInfo, themeSelect); account.append(themeRow);
  const syncInfo = element('div', 'notice-strip'); const infoIcon = document.createElement('i'); infoIcon.setAttribute('data-lucide', 'shield-check'); syncInfo.append(infoIcon, element('span', '', 'Sinkronisasi menggabungkan record berdasarkan UUID. Perubahan pada record yang sama memakai updated_at terbaru; penghapusan memakai soft delete. Kegagalan jaringan tidak menghapus cache lokal.'));
  account.append(syncInfo);

  const backup = element('section', 'card setting-card'); backup.append(element('h3', '', 'Backup dan ekspor'), element('p', '', 'Simpan salinan data Anda secara berkala. Restore akan memvalidasi data dan menggabungkannya, bukan menghapus data lama.'));
  const buttons = element('div'); buttons.style.display = 'grid'; buttons.style.gridTemplateColumns = 'repeat(2,minmax(0,1fr))'; buttons.style.gap = '8px';
  buttons.append(makeButton('Backup JSON', 'file-json', 'btn btn-secondary', 'backup-json'), makeButton('Restore JSON', 'upload', 'btn btn-secondary', 'restore-json'), makeButton('Ekspor CSV', 'file-spreadsheet', 'btn btn-secondary', 'export-csv'), makeButton('Ekspor Excel', 'file-ms-excel', 'btn btn-secondary', 'export-excel'), makeButton('Ekspor PDF', 'file-text', 'btn btn-secondary', 'export-pdf'));
  backup.append(buttons);

  const categories = element('section', 'card setting-card'); categories.append(element('h3', '', 'Kategori pribadi'), element('p', '', 'Tambahkan kategori yang sesuai kebutuhan. Kategori bawaan tidak dapat dihapus.'));
  const addCategoryButton = makeButton('Tambah kategori', 'plus', 'btn btn-primary btn-small', 'category-add'); categories.append(addCategoryButton);
  ['income', 'expense'].forEach((type) => {
    const categoryHeading = element('div', 'setting-row');
    categoryHeading.append(element('b', '', type === 'income' ? 'Pemasukan' : 'Pengeluaran'));
    categories.append(categoryHeading);
    const list = element('div', 'category-list');
    store.categories.filter((item) => item.type === type && !item.deleted_at).forEach((item) => {
      const pill = element('span', 'category-pill', item.name);
      const del = document.createElement('button'); del.type = 'button'; del.title = 'Hapus kategori'; del.dataset.action = 'category-delete'; del.dataset.id = item.id;
      const icon = document.createElement('i'); icon.setAttribute('data-lucide', 'x'); del.append(icon); pill.append(del); list.append(pill);
    });
    if (!list.children.length) list.append(element('span', 'form-hint', 'Belum ada kategori tambahan.'));
    categories.append(list);
  });

  const about = element('section', 'card setting-card'); about.append(element('h3', '', 'Tentang aplikasi'), element('p', '', `PERSONAL FINANCE v${CONFIG.APP_VERSION}. Aplikasi statis tanpa proses build, menggunakan cache LocalStorage dan Supabase PostgreSQL untuk cloud.`));
  const localCount = store.transactions.filter((item) => !item.deleted_at).length;
  const goalCount = activeGoals(store).length;
  [['Transaksi aktif', String(localCount)], ['Target tabungan aktif', String(goalCount)], ['Terakhir sinkron', store.meta?.lastSyncAt ? formatDate(store.meta.lastSyncAt, { long: true }) : 'Belum pernah']].forEach(([label, value]) => { const row = element('div', 'metric-row'); row.append(element('span', '', label), element('b', '', value)); about.append(row); });
  grid.append(account, backup, categories, about); target.append(grid);
  grid.addEventListener('click', handleSettingsAction);
  addCategoryButton.addEventListener('click', openCategoryDialog);
}

async function handleSettingsAction(event) {
  const button = event.target.closest('[data-action]'); if (!button) return;
  const action = button.dataset.action;
  try {
    if (action === 'settings-sync') {
      if (activeUser) await manualSync(); else { renderAuth('login'); $('#auth-screen').hidden = false; $('#app-shell').hidden = true; }
    }
    if (action === 'backup-json') backupJson(store);
    if (action === 'restore-json') $('#restore-file-input').click();
    if (action === 'export-csv') exportCsv(store);
    if (action === 'export-excel') { button.disabled = true; await exportExcel(store); toast('File Excel berhasil dibuat.'); }
    if (action === 'export-pdf') { button.disabled = true; await exportPdf(store); toast('File PDF berhasil dibuat.'); }
    if (action === 'category-delete') {
      if (await confirmDialog('Hapus kategori?', 'Kategori tidak akan muncul untuk transaksi baru. Riwayat transaksi lama tetap utuh.')) {
        removeCategory(store, button.dataset.id); afterMutation('Kategori dihapus.');
      }
    }
  } catch (error) { logError('pengaturan/ekspor', error); toast(error.message || 'Operasi gagal.', 'error'); }
  finally { button.disabled = false; }
}

function openCategoryDialog() {
  if (!window.Swal) {
    const name = window.prompt('Nama kategori baru', ''); if (name === null) return;
    const type = window.prompt('Jenis kategori: income atau expense', 'expense'); if (type === null) return;
    try { addCategory(store, { name, type }, userKey); afterMutation('Kategori ditambahkan.'); }
    catch (error) { toast(error.message, 'error'); }
    return;
  }
  window.Swal.fire({
    title: 'Tambah kategori',
    html: '<div class="dialog-field"><label for="category-name">Nama kategori</label><input id="category-name" maxlength="32" placeholder="Contoh: Investasi"></div><div class="dialog-field"><label for="category-type">Jenis kategori</label><select id="category-type"><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option></select></div>',
    showCancelButton: true, confirmButtonText: 'Simpan kategori', cancelButtonText: 'Batal',
    preConfirm: () => {
      const data = { name: $('#category-name').value, type: $('#category-type').value };
      try { if (data.name.trim().length < 2) throw new Error('Nama kategori minimal 2 karakter.'); return data; }
      catch (error) { window.Swal.showValidationMessage(error.message); return false; }
    }
  }).then((result) => {
    if (!result.isConfirmed) return;
    try { addCategory(store, result.value, userKey); afterMutation('Kategori ditambahkan.'); }
    catch (error) { toast(error.message, 'error'); }
  });
}

async function handleRestoreFile(event) {
  const file = event.target.files?.[0]; event.target.value = '';
  if (!file) return;
  try {
    // Validasi dan siapkan hasil merge di memori sebelum meminta konfirmasi.
    const merged = await restoreJsonFile(file, store, userKey);
    const confirmed = await confirmDialog('Pulihkan backup?', 'Data yang valid akan digabung berdasarkan ID. Data lokal yang lebih baru tetap dipertahankan.');
    if (!confirmed) return;
    store = merged;
    afterMutation('Backup berhasil divalidasi dan digabung.');
  } catch (error) {
    logError('restore backup', error);
    toast(error.message || 'Backup tidak dapat dipulihkan.', 'error');
  }
}

function setNavDockExpanded(expanded, scheduleCollapse = true) {
  const shell = $('#app-shell');
  const nav = $('#main-nav');
  const trigger = $('#nav-dock-trigger');
  if (!shell || !nav || !trigger) return;

  window.clearTimeout(navDockIdleTimer);
  const isExpanded = Boolean(expanded);
  const focusWasInsideNav = nav.contains(document.activeElement);
  const focusWasOnTrigger = document.activeElement === trigger;

  shell.classList.toggle('nav-dock-collapsed', !isExpanded);

  // Exactly one control is rendered at a time. `hidden` prevents the toggle
  // from keeping a wide flex area beside the navigation links.
  if (isExpanded) {
    nav.hidden = false;
    nav.inert = false;
    nav.removeAttribute('inert');
    nav.setAttribute('aria-hidden', 'false');
    trigger.hidden = true;
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-label', 'Sembunyikan navigasi');
    if (focusWasOnTrigger) {
      (nav.querySelector('.nav-link.active') || nav.querySelector('.nav-link'))?.focus({ preventScroll: true });
    }
  } else {
    // Reveal the compact trigger before hiding links and transferring focus.
    trigger.hidden = false;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', 'Tampilkan navigasi');
    nav.inert = true;
    nav.setAttribute('inert', '');
    nav.setAttribute('aria-hidden', 'true');
    nav.hidden = true;
    if (focusWasInsideNav) trigger.focus({ preventScroll: true });
  }

  if (isExpanded && scheduleCollapse) {
    navDockIdleTimer = window.setTimeout(() => {
      // Keep the dock open while a keyboard user is focused inside the menu.
      const keyboardFocusInside = nav.contains(document.activeElement) &&
        document.activeElement.matches(':focus-visible');
      if (keyboardFocusInside) {
        setNavDockExpanded(true, true);
        return;
      }
      setNavDockExpanded(false, false);
    }, 5200);
  }
}

function bindGlobalEvents() {
  $$('[data-page]').forEach((button) => button.addEventListener('click', () => {
    setPage(button.dataset.page);
    setNavDockExpanded(false, false);
  }));

  const dockTrigger = $('#nav-dock-trigger');
  dockTrigger?.addEventListener('click', () => {
    const isCollapsed = $('#app-shell')?.classList.contains('nav-dock-collapsed');
    setNavDockExpanded(Boolean(isCollapsed));
  });

  window.addEventListener('scroll', () => {
    const currentY = window.scrollY || 0;
    if (currentY > navLastScrollY + 5 && currentY > 64) {
      setNavDockExpanded(false, false);
    }
    navLastScrollY = currentY;
  }, { passive: true });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !$('#app-shell')?.classList.contains('nav-dock-collapsed')) {
      setNavDockExpanded(false, false);
      dockTrigger?.focus({ preventScroll: true });
    }
  });
  $('#theme-button').addEventListener('click', cycleTheme);
  $('#logout-button').addEventListener('click', async () => {
    if (!activeUser) { showAuthScreen(); return; }
    try { const auth = await loadCloudModules(); await auth.signOut(); } catch (error) { logError('logout', error); toast('Logout cloud gagal. Coba lagi setelah koneksi tersedia.', 'error'); return; }
    showAuthScreen(); toast('Anda telah keluar.');
  });
  $('#account-button').addEventListener('click', () => {
    const detail = activeUser?.email || 'Mode lokal';
    if (window.Swal) window.Swal.fire({ title: 'Akun aktif', text: detail, confirmButtonText: 'Tutup' });
  });
  $('#restore-file-input').addEventListener('change', handleRestoreFile);
  window.addEventListener('online', () => { if (activeUser) scheduleSync(); else setSyncStatus('local'); });
  window.addEventListener('offline', () => { if (activeUser) setSyncStatus('pending'); });
}

async function initialize() {
  bindGlobalEvents();
  applyTheme();
  showAuthScreen();
  try {
    const auth = await loadCloudModules();
    const initialUser = await auth.getInitialSession();
    if (initialUser) await activateUser(initialUser);
    else showAuthScreen();

    auth.listenAuthChanges((user, eventName) => {
      if (eventName === 'PASSWORD_RECOVERY') {
        $('#auth-screen').hidden = false; $('#app-shell').hidden = true;
        renderAuth('reset'); return;
      }
      if (user) activateUser(user);
      else if (activeUser) showAuthScreen();
    });
    if (!auth.authAvailable()) setSyncStatus('local');
  } catch (error) {
    logError('memuat sesi', error);
    showAuthScreen();
    toast('Koneksi akun belum tersedia. Form login tetap tampil; mode lokal juga bisa digunakan.', 'error');
  }
}

initialize();
