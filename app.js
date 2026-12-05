* { box-sizing: border-box; }
html { min-width: 320px; scroll-behavior: smooth; }
body { margin: 0; min-height: 100vh; background: var(--bg); color: var(--text); font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 14px; -webkit-font-smoothing: antialiased; }
button, input, select, textarea { font: inherit; }
button { cursor: pointer; }
button:disabled { opacity: .5; cursor: not-allowed; }
[hidden] { display: none !important; }
a { color: inherit; text-decoration: none; }
svg { display: block; }
.app-shell { min-height: 100vh; }
.sidebar { width: var(--sidebar-width); position: fixed; inset: 0 auto 0 0; z-index: 30; display: flex; flex-direction: column; padding: 26px 18px 18px; background: var(--surface); border-right: 1px solid var(--border); }
.brand, .auth-brand { display: flex; align-items: center; gap: 11px; font-size: 14px; letter-spacing: .055em; font-weight: 600; white-space: nowrap; }
.brand { padding: 0 10px 32px; }
.brand-name b, .auth-brand b { color: var(--primary); font-weight: 800; }
.brand-mark { width: 38px; height: 38px; display: grid; place-items: center; border-radius: 12px; background: var(--primary); color: #fff; box-shadow: 0 6px 14px rgba(37,99,235,.2); }
.brand-mark svg { width: 20px; height: 20px; }
.sidebar-caption { padding: 0 12px 12px; color: var(--text-faint); font-weight: 700; letter-spacing: .12em; font-size: 10px; }
.main-nav { display: grid; gap: 6px; }
.nav-link { width: 100%; min-height: 46px; border: 0; display: flex; align-items: center; gap: 13px; padding: 0 13px; text-align: left; border-radius: 12px; color: var(--text-soft); background: transparent; font-weight: 550; transition: background .18s ease, color .18s ease, transform .18s ease; }
.nav-link svg { width: 18px; height: 18px; stroke-width: 1.9; }
.nav-link:hover { background: var(--surface-muted); color: var(--text); }
.nav-link:active { transform: scale(.985); }
.nav-link.active { color: var(--primary); background: var(--primary-soft); font-weight: 700; }
.sidebar-bottom { margin-top: auto; display: grid; gap: 12px; }
.sync-card { display: flex; align-items: center; gap: 10px; padding: 13px 11px; border: 1px solid var(--border); background: var(--surface-muted); border-radius: 13px; }
.sync-card b { display: block; font-size: 12px; font-weight: 650; }
.sync-card small { display: block; margin-top: 3px; color: var(--text-faint); font-size: 10px; }
.sync-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--text-faint); flex: 0 0 auto; }
.sync-dot.online { background: var(--success); box-shadow: 0 0 0 3px color-mix(in srgb, var(--success) 14%, transparent); }
.sync-dot.pending { background: var(--warning); }
.sync-dot.error { background: var(--danger); }
.logout-link { color: var(--text-soft); }
.main-area { min-height: 100vh; margin-left: var(--sidebar-width); }
.topbar { height: 82px; position: sticky; top: 0; z-index: 20; display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 0 34px; background: color-mix(in srgb, var(--bg) 88%, transparent); backdrop-filter: blur(16px); border-bottom: 1px solid color-mix(in srgb, var(--border) 75%, transparent); }
.eyebrow { margin: 0 0 5px; color: var(--text-faint); letter-spacing: .14em; font-size: 9px; font-weight: 800; }
.topbar h1 { margin: 0; font-size: 22px; letter-spacing: -.03em; font-weight: 750; }
.topbar-actions { display: flex; align-items: center; gap: 12px; }
.sync-pill { display: inline-flex; align-items: center; gap: 8px; color: var(--text-soft); background: var(--surface); border: 1px solid var(--border); border-radius: 999px; padding: 8px 11px; font-size: 11px; font-weight: 650; }
.sync-pill .sync-dot { width: 7px; height: 7px; }
.icon-button, .avatar-button { width: 38px; height: 38px; border: 1px solid var(--border); border-radius: 12px; display: grid; place-items: center; color: var(--text-soft); background: var(--surface); transition: .18s ease; }
.icon-button:hover, .avatar-button:hover { color: var(--primary); border-color: var(--primary); background: var(--primary-soft); }
.icon-button svg, .avatar-button svg { width: 17px; height: 17px; }
.avatar-button { border-radius: 50%; background: var(--primary-soft); color: var(--primary); border-color: transparent; }
.mobile-menu-button, .mobile-nav { display: none; }
.content-area { max-width: 1500px; margin: 0 auto; padding: 30px 34px 50px; }
.page { display: none; animation: fade-up .25s ease both; }
.page.active { display: block; }
@keyframes fade-up { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
.page-heading { display: flex; align-items: flex-end; justify-content: space-between; flex-wrap: wrap; gap: 16px; margin: 0 0 22px; }
.page-heading h2 { margin: 0; font-size: 18px; letter-spacing: -.025em; }
.page-heading p { margin: 6px 0 0; color: var(--text-soft); font-size: 12px; }
.heading-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 9px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); box-shadow: var(--shadow-sm); }
.card-pad { padding: 20px; }
.stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 15px; margin-bottom: 17px; }
.stat-card { padding: 18px 19px; min-width: 0; }
.stat-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.stat-label { color: var(--text-soft); font-size: 11px; font-weight: 600; }
.stat-icon { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; background: var(--primary-soft); color: var(--primary); }
.stat-icon svg { width: 17px; height: 17px; }
.stat-icon.green { color: var(--success); background: var(--success-soft); }
.stat-icon.red { color: var(--danger); background: var(--danger-soft); }
.stat-icon.orange { color: var(--warning); background: var(--warning-soft); }
.stat-value { margin: 14px 0 5px; font-size: clamp(19px, 2vw, 25px); letter-spacing: -.045em; line-height: 1.15; font-weight: 780; overflow-wrap: anywhere; }
.stat-foot { color: var(--text-faint); font-size: 10px; }
.stat-foot.positive { color: var(--success); }
.stat-foot.negative { color: var(--danger); }
.dashboard-grid { display: grid; grid-template-columns: minmax(0, 1.65fr) minmax(280px, 1fr); gap: 16px; margin-bottom: 16px; }
.dashboard-grid.equal { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.panel { padding: 20px; min-width: 0; }
.panel-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 17px; }
.panel-header h3 { margin: 0; font-size: 13px; letter-spacing: -.01em; }
.panel-header p { margin: 5px 0 0; color: var(--text-faint); font-size: 10px; }
.panel-link { border: 0; background: transparent; color: var(--primary); font-weight: 700; font-size: 11px; padding: 3px 0; }
.chart-wrap { min-height: 235px; position: relative; width: 100%; }
.chart-wrap.compact { min-height: 210px; }
.chart-wrap canvas { width: 100% !important; height: 235px !important; }
.chart-wrap.compact canvas { height: 210px !important; }
.period-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.select-control, .input-control { min-height: 38px; border: 1px solid var(--border); border-radius: 10px; padding: 0 11px; color: var(--text); background: var(--surface); outline: none; font-size: 12px; max-width: 100%; }
.select-control:focus, .input-control:focus, .form-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 12%, transparent); }
.date-range { display: flex; gap: 7px; align-items: center; }
.date-range input { width: 135px; }
.btn { min-height: 38px; border: 1px solid transparent; border-radius: 10px; padding: 0 13px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; font-size: 11px; font-weight: 700; transition: transform .16s ease, background .16s ease, border-color .16s ease; white-space: nowrap; }
.btn svg { width: 15px; height: 15px; }
.btn:active { transform: scale(.98); }
.btn-primary { color: #fff; background: var(--primary); box-shadow: 0 5px 12px rgba(37,99,235,.16); }
.btn-primary:hover { background: var(--primary-strong); }
.btn-secondary { color: var(--text); background: var(--surface); border-color: var(--border); }
.btn-secondary:hover { background: var(--surface-muted); }
.btn-ghost { background: transparent; color: var(--text-soft); border-color: transparent; }
.btn-danger { color: var(--danger); background: var(--danger-soft); border-color: transparent; }
.btn-small { min-height: 31px; padding: 0 9px; font-size: 10px; }
.btn-block { width: 100%; }
.table-card { overflow: hidden; }
.table-toolbar { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; padding: 16px 18px; border-bottom: 1px solid var(--border); }
.search-box { min-width: 190px; flex: 1; position: relative; }
.search-box svg { width: 15px; height: 15px; position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--text-faint); }
.search-box input { width: 100%; padding-left: 34px; }
.table-scroll { width: 100%; overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: left; white-space: nowrap; }
th { padding: 12px 17px; background: var(--surface-muted); color: var(--text-faint); font-size: 9px; letter-spacing: .08em; text-transform: uppercase; font-weight: 800; }
td { padding: 14px 17px; border-top: 1px solid var(--border); font-size: 11px; color: var(--text-soft); }
td.primary-cell { color: var(--text); font-weight: 650; }
.amount-cell { font-weight: 750; font-variant-numeric: tabular-nums; }
.amount-income { color: var(--success) !important; }
.amount-expense { color: var(--danger) !important; }
.category-chip, .type-chip { display: inline-flex; align-items: center; border-radius: 999px; padding: 5px 8px; background: var(--surface-muted); color: var(--text-soft); font-size: 9px; font-weight: 700; }
.type-chip.income { background: var(--success-soft); color: var(--success); }
.type-chip.expense { background: var(--danger-soft); color: var(--danger); }
.row-actions { display: flex; gap: 5px; }
.row-action { width: 29px; height: 29px; border: 1px solid var(--border); border-radius: 8px; display: grid; place-items: center; background: var(--surface); color: var(--text-soft); }
.row-action svg { width: 13px; height: 13px; }
.row-action:hover { color: var(--primary); border-color: var(--primary); }
.row-action.delete:hover { color: var(--danger); border-color: var(--danger); }
.table-footer { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 13px 17px; border-top: 1px solid var(--border); color: var(--text-faint); font-size: 10px; }
.pagination { display: flex; gap: 6px; align-items: center; }
.pagination button { width: 29px; height: 29px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--text-soft); }
.pagination button:disabled { opacity: .35; }
.empty-state { padding: 36px 15px; text-align: center; color: var(--text-faint); }
.empty-state .empty-icon { width: 42px; height: 42px; display: grid; place-items: center; margin: 0 auto 12px; border-radius: 14px; background: var(--surface-muted); color: var(--text-soft); }
.empty-state svg { width: 20px; height: 20px; }
.empty-state b { display: block; margin-bottom: 5px; color: var(--text); font-size: 12px; }
.empty-state p { margin: 0; font-size: 10px; }
.goal-list { display: grid; gap: 12px; }
.goal-item { padding: 15px; border: 1px solid var(--border); border-radius: 13px; background: var(--surface); }
.goal-item-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.goal-item h4 { margin: 0; font-size: 12px; }
.goal-item small { display: block; margin-top: 5px; color: var(--text-faint); font-size: 10px; }
.goal-percent { font-size: 11px; font-weight: 800; color: var(--primary); }
.progress-track { height: 7px; margin: 13px 0 8px; overflow: hidden; border-radius: 99px; background: var(--surface-muted); }
.progress-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, var(--primary), #60A5FA); transition: width .3s ease; }
.goal-item-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--text-faint); font-size: 10px; }
.metric-list { display: grid; gap: 0; }
.metric-row { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--border); font-size: 11px; }
.metric-row:last-child { border: 0; }
.metric-row span { color: var(--text-soft); }
.metric-row b { font-variant-numeric: tabular-nums; text-align: right; }
.metric-row b.positive { color: var(--success); }
.metric-row b.negative { color: var(--danger); }
.settings-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.setting-card { padding: 20px; }
.setting-card h3 { margin: 0 0 6px; font-size: 13px; }
.setting-card > p { margin: 0 0 16px; color: var(--text-faint); font-size: 11px; line-height: 1.6; }
.setting-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; border-top: 1px solid var(--border); }
.setting-row:first-of-type { border-top: 0; }
.setting-row b { display: block; font-size: 11px; }
.setting-row small { display: block; margin-top: 4px; color: var(--text-faint); font-size: 10px; }
.category-list { display: flex; flex-wrap: wrap; gap: 7px; padding-top: 8px; }
.category-pill { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--border); padding: 6px 9px; border-radius: 999px; background: var(--surface-muted); color: var(--text-soft); font-size: 10px; }
.category-pill button { border: 0; padding: 0; background: transparent; color: var(--danger); display: grid; place-items: center; }
.category-pill button svg { width: 12px; height: 12px; }
.auth-screen { min-height: 100svh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 28px 16px; position: relative; isolation: isolate; overflow: hidden; background: radial-gradient(ellipse at 18% 12%, color-mix(in srgb, var(--primary) 21%, transparent), transparent 42%), radial-gradient(ellipse at 86% 84%, color-mix(in srgb, #36C5D2 17%, transparent), transparent 40%), var(--bg); }
.auth-screen::before,.auth-screen::after { content:""; position:absolute; z-index:-1; width: min(66vw,440px); aspect-ratio:1; border-radius:50%; filter: blur(2px); pointer-events:none; background: radial-gradient(circle, color-mix(in srgb,var(--primary) 18%,transparent), transparent 68%); animation: auth-orbit 13s ease-in-out infinite alternate; }
.auth-screen::before { top:-23%; left:-17%; } .auth-screen::after { right:-18%; bottom:-28%; animation-delay:-6s; }
.auth-brand { margin-bottom: 22px; position:relative; z-index:1; }
.auth-card { width: min(100%, 430px); padding: 30px; position:relative; transform-style:preserve-3d; backface-visibility:hidden; border: 1px solid color-mix(in srgb,var(--primary) 25%,var(--border)); border-radius: 28px; background: linear-gradient(145deg,color-mix(in srgb,var(--surface) 72%,transparent),color-mix(in srgb,var(--primary-soft) 38%,transparent)); box-shadow: 0 26px 70px rgba(3,48,63,.14), inset 0 1px 0 rgba(255,255,255,.66), inset 0 -1px 0 color-mix(in srgb,var(--primary) 12%,transparent); backdrop-filter: blur(24px) saturate(165%); -webkit-backdrop-filter: blur(24px) saturate(165%); animation: auth-card-arrive .62s cubic-bezier(.2,.8,.2,1) both; }
.auth-card::before { content:""; position:absolute; inset:1px 12% auto; height:1px; background:linear-gradient(90deg,transparent,rgba(255,255,255,.8),transparent); pointer-events:none; }
.auth-card.auth-flip-in { animation: auth-card-flip .52s cubic-bezier(.2,.78,.2,1) both; }
@keyframes auth-card-arrive { from { opacity:0; transform: perspective(900px) rotateX(9deg) rotateY(-7deg) translateY(18px) scale(.97); } to { opacity:1; transform:perspective(900px) rotateX(0) rotateY(0) translateY(0) scale(1); } }
@keyframes auth-card-flip { 0% { opacity:.72; transform:perspective(900px) rotateY(-13deg) rotateX(4deg) scale(.985); } 58% { transform:perspective(900px) rotateY(5deg) rotateX(-1deg) scale(1.008); } 100% { opacity:1; transform:perspective(900px) rotateY(0) rotateX(0) scale(1); } }
@keyframes auth-orbit { from { transform:translate3d(-3%,0,0) scale(.94); } to { transform:translate3d(4%,5%,0) scale(1.06); } }
.auth-card h1 { margin: 0 0 7px; font-size: 23px; letter-spacing: -.04em; }
.auth-card .auth-desc { margin: 0 0 22px; color: var(--text-soft); font-size: 12px; line-height: 1.6; }
.form-field { display: grid; gap: 7px; margin-bottom: 14px; }
.form-field label { color: var(--text-soft); font-weight: 650; font-size: 10px; }
.form-input { width: 100%; min-height: 43px; border: 1px solid var(--border); border-radius: 10px; outline: 0; padding: 0 12px; background: var(--surface); color: var(--text); font-size: 12px; }
.form-hint { margin: -4px 0 12px; color: var(--text-faint); font-size: 10px; }
.auth-actions { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin: 3px 0 17px; }
.text-button { padding: 0; border: 0; background: transparent; color: var(--primary); font-size: 10px; font-weight: 700; }
.auth-divider { display: flex; align-items: center; gap: 10px; margin: 17px 0; color: var(--text-faint); font-size: 10px; }
.auth-divider::before, .auth-divider::after { content: ""; height: 1px; flex: 1; background: var(--border); }
.auth-footnote { max-width: 390px; margin: 17px 0 0; text-align: center; color: var(--text-faint); font-size: 10px; line-height: 1.6; }
.auth-notice { padding: 10px 12px; margin: 0 0 14px; border-radius: 10px; font-size: 11px; line-height: 1.5; background: var(--primary-soft); color: var(--primary); }
.auth-notice.error { background: var(--danger-soft); color: var(--danger); }
.auth-notice.success { background: var(--success-soft); color: var(--success); }
.toast-region { position: fixed; top: 16px; right: 16px; z-index: 1000; display: grid; gap: 8px; }
.toast { padding: 11px 15px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); box-shadow: var(--shadow-md); color: var(--text); font-size: 11px; animation: fade-up .2s ease; }
.toast.error { border-color: color-mix(in srgb, var(--danger) 35%, var(--border)); }
.toast.success { border-color: color-mix(in srgb, var(--success) 35%, var(--border)); }
.dialog-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 11px; }
.dialog-field { display: grid; gap: 6px; text-align: left; margin-bottom: 10px; }
.dialog-field.full { grid-column: 1 / -1; }
.dialog-field label { color: var(--text-soft); font-size: 11px; font-weight: 650; }
.dialog-field input, .dialog-field select, .dialog-field textarea { width: 100%; min-height: 40px; padding: 9px 10px; border: 1px solid var(--border); border-radius: 9px; background: var(--surface); color: var(--text); outline: none; font-size: 12px; }
.dialog-field textarea { min-height: 72px; resize: vertical; }
.dialog-field input:focus, .dialog-field select:focus, .dialog-field textarea:focus { border-color: var(--primary); }
.swal2-popup { width: min(94vw, 520px) !important; border: 1px solid var(--border) !important; border-radius: 18px !important; background: var(--surface) !important; color: var(--text) !important; }
.swal2-title { color: var(--text) !important; font-size: 19px !important; }
.swal2-html-container { color: var(--text-soft) !important; font-size: 12px !important; }
.swal2-styled.swal2-confirm { background: var(--primary) !important; border-radius: 9px !important; font-size: 11px !important; }
.swal2-styled.swal2-cancel { background: var(--surface-muted) !important; color: var(--text) !important; border-radius: 9px !important; font-size: 11px !important; }
.notice-strip { display: flex; align-items: flex-start; gap: 9px; padding: 12px 14px; margin-bottom: 16px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface-muted); color: var(--text-soft); font-size: 10px; line-height: 1.55; }
.notice-strip svg { width: 15px; height: 15px; flex: 0 0 auto; color: var(--primary); }

/* === LIQUID FINANCE REDESIGN v2: lightweight surfaces and motion === */
body {
  background:
    radial-gradient(ellipse at 12% 8%, color-mix(in srgb, var(--primary) 9%, transparent), transparent 34%),
    radial-gradient(ellipse at 92% 28%, color-mix(in srgb, var(--success) 6%, transparent), transparent 30%),
    var(--bg);
}
.main-area { margin-left: 0; }
.topbar {
  height: 88px;
  padding-inline: clamp(18px, 4.2vw, 64px);
  background: color-mix(in srgb, var(--bg) 76%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--border) 60%, transparent);
  backdrop-filter: blur(18px) saturate(145%);
  -webkit-backdrop-filter: blur(18px) saturate(145%);
}
.topbar-title-wrap { min-width: 0; }
.topbar h1 { font-size: clamp(22px, 2.2vw, 28px); font-weight: 820; letter-spacing: -.055em; }
.eyebrow { color: var(--primary); letter-spacing: .17em; }
.topbar-actions { gap: 10px; }
.sync-pill, .icon-button, .avatar-button {
  border-color: color-mix(in srgb, var(--border) 78%, transparent);
  background: color-mix(in srgb, var(--surface) 82%, transparent);
  box-shadow: 0 4px 14px color-mix(in srgb, var(--text) 5%, transparent), inset 0 1px 0 color-mix(in srgb, white 48%, transparent);
  backdrop-filter: blur(14px) saturate(150%);
  -webkit-backdrop-filter: blur(14px) saturate(150%);
}
.icon-button, .avatar-button { width: 42px; height: 42px; border-radius: 15px; transition: transform .34s cubic-bezier(.2,1.4,.4,1), background .24s ease, color .24s ease, border-color .24s ease, box-shadow .24s ease; }
.icon-button:hover, .avatar-button:hover { color: var(--primary-strong); border-color: var(--primary); background: var(--primary-soft); transform: translateY(-2px); box-shadow: 0 9px 22px color-mix(in srgb, var(--primary) 15%, transparent); }
.icon-button:active, .avatar-button:active { transform: translateY(1px) scale(.91); }
.logout-top-button { color: var(--text-soft); }
.content-area { max-width: 1500px; padding: 32px clamp(16px, 4.2vw, 64px) 150px; }
.card { border-color: color-mix(in srgb, var(--border) 78%, transparent); border-radius: var(--radius-md); box-shadow: var(--shadow-sm); transition: transform .35s cubic-bezier(.2,1.15,.35,1), border-color .25s ease, box-shadow .3s ease; }
.card:hover { border-color: color-mix(in srgb, var(--primary) 24%, var(--border)); box-shadow: var(--shadow-md); }
.panel { padding: clamp(17px, 2vw, 24px); }
.page-heading { margin-bottom: 24px; }
.page-heading h2 { font-size: clamp(19px, 2.3vw, 25px); letter-spacing: -.045em; font-weight: 800; }
.page-heading p { font-size: 12px; }
.btn { min-height: 42px; border-radius: 14px; padding-inline: 16px; transition: transform .36s cubic-bezier(.18,1.55,.35,1), box-shadow .25s ease, background .22s ease; }
.btn:active { transform: translateY(2px) scale(.965); }
.btn-primary { background: linear-gradient(135deg, var(--primary), var(--primary-strong)); box-shadow: 0 8px 19px color-mix(in srgb, var(--primary) 23%, transparent); }
.btn-primary:hover { box-shadow: 0 12px 24px color-mix(in srgb, var(--primary) 30%, transparent); }
.select-control, .input-control, .form-input { border-radius: 13px; border-color: var(--border); background: color-mix(in srgb, var(--surface) 92%, var(--primary-soft)); }
.nav-link { min-height: 58px; border-radius: 17px; padding: 7px 13px; justify-content: center; gap: 4px; color: var(--text-soft); font-size: 10px; font-weight: 700; transition: transform .4s cubic-bezier(.18,1.65,.35,1), color .22s ease, background .25s ease, box-shadow .25s ease; }
.nav-link svg { width: 19px; height: 19px; stroke-width: 2.05; transition: transform .42s cubic-bezier(.16,1.75,.35,1), filter .24s ease; }
.nav-link:hover { background: color-mix(in srgb, var(--primary-soft) 74%, transparent); color: var(--primary); transform: translateY(-2px); }
.nav-link:active { transform: translateY(1px) scale(.94); }
.nav-link:active svg { transform: translateY(-4px) scale(1.22) rotate(-5deg); filter: drop-shadow(0 5px 4px color-mix(in srgb, var(--primary) 32%, transparent)); }
.nav-link.active { color: #FFFFFF; background: linear-gradient(145deg, var(--primary), var(--primary-strong)); box-shadow: 0 7px 18px color-mix(in srgb, var(--primary) 25%, transparent), inset 0 1px 0 rgba(255,255,255,.25); }
.nav-link.active svg { transform: translateY(-1px) scale(1.08); filter: drop-shadow(0 3px 4px rgba(0,0,0,.18)); }
.stat-card { border-radius: 21px; padding: 20px; }
.stat-icon { border-radius: 13px; box-shadow: inset 0 1px 0 rgba(255,255,255,.44), 0 5px 12px color-mix(in srgb, var(--primary) 8%, transparent); }
.stat-value { letter-spacing: -.055em; }
.progress-track { background: color-mix(in srgb, var(--primary-soft) 75%, var(--surface-muted)); }
.progress-fill { background: linear-gradient(90deg, var(--primary), var(--success), #8BE8CA); }
.table-card, .table-toolbar { border-radius: 20px; }
th { background: color-mix(in srgb, var(--primary-soft) 50%, var(--surface-muted)); }
tr:hover td { background: color-mix(in srgb, var(--primary-soft) 27%, transparent); }

/* The same navigation becomes a floating glass dock on every screen size. */
.sidebar {
  position: fixed; inset: auto auto max(16px, env(safe-area-inset-bottom)) 50%; z-index: 80;
  display: flex; width: min(94vw, 650px); height: auto; padding: 8px;
  transform: translate3d(-50%, 0, 0); border: 1px solid color-mix(in srgb, var(--primary) 21%, var(--border));
  border-radius: 25px; background: color-mix(in srgb, var(--surface) 72%, transparent);
  box-shadow: var(--shadow-glass); backdrop-filter: blur(26px) saturate(175%);
  -webkit-backdrop-filter: blur(26px) saturate(175%);
}
.sidebar .brand, .sidebar-caption, .sidebar-bottom { display: none !important; }
.main-nav { display: flex; width: 100%; gap: 5px; }
.main-nav .nav-link { flex: 1 1 0; min-width: 0; }
.mobile-nav { display: none !important; }

/* Home is intentionally composed as a separate overview, not another list page. */
#page-dashboard { position: relative; }
#page-dashboard .home-heading { align-items: center; margin-bottom: 21px; }
#page-dashboard .home-heading h2 { font-size: clamp(22px, 3vw, 34px); }
#page-dashboard .home-heading p { font-size: 12px; }
.home-hero {
  position: relative; display: flex; align-items: center; justify-content: space-between; gap: 24px;
  min-height: 218px; overflow: hidden; margin: 0 0 19px; padding: clamp(22px, 4vw, 38px);
  border: 1px solid color-mix(in srgb, var(--primary) 34%, transparent); border-radius: 30px;
  color: #F4FFFB; background: linear-gradient(118deg, #087A68 0%, #0F9F85 48%, #1BBE9A 100%);
  box-shadow: 0 19px 42px rgba(8, 122, 104, .19), inset 0 1px 0 rgba(255,255,255,.22);
  isolation: isolate;
}
:root[data-theme="dark"] .home-hero { background: linear-gradient(118deg, #0B3025 0%, #0D5B43 52%, #137D5B 100%); border-color: rgba(56,214,168,.28); }
@media (prefers-color-scheme: dark) {
  :root[data-theme="system"] .home-hero { background: linear-gradient(118deg, #0B3025 0%, #0D5B43 52%, #137D5B 100%); border-color: rgba(56,214,168,.28); }
}
.home-hero::before, .home-hero::after { content: ""; position: absolute; z-index: -1; border-radius: 50%; pointer-events: none; }
.home-hero::before { width: 360px; height: 360px; right: -72px; top: -155px; border: 1px solid rgba(255,255,255,.17); box-shadow: 0 0 0 26px rgba(255,255,255,.045), 0 0 0 54px rgba(255,255,255,.035); }
.home-hero::after { width: 230px; height: 230px; right: 15%; bottom: -175px; background: rgba(255,255,255,.08); filter: blur(3px); }
.home-hero-copy { min-width: 0; position: relative; z-index: 2; }
.home-hero-label { display: flex; align-items: center; gap: 8px; color: rgba(239,255,249,.78); font-size: 10px; font-weight: 800; letter-spacing: .16em; }
.home-hero-label svg { width: 16px; height: 16px; }
.home-hero-balance { margin-top: 16px; font-size: clamp(30px, 5vw, 48px); line-height: 1.05; letter-spacing: -.065em; font-weight: 850; overflow-wrap: anywhere; }
.home-hero-caption { max-width: 440px; margin: 12px 0 0; color: rgba(242,255,250,.76); font-size: 11px; line-height: 1.65; }
.home-hero-visual { position: relative; display: grid; place-items: center; width: 178px; height: 150px; flex: 0 0 auto; }
.home-hero-visual-core { position: relative; z-index: 2; width: 76px; height: 76px; display: grid; place-items: center; color: white; border: 1px solid rgba(255,255,255,.45); border-radius: 25px; background: linear-gradient(145deg, rgba(255,255,255,.28), rgba(255,255,255,.08)); box-shadow: 0 12px 30px rgba(0,0,0,.13), inset 0 1px 0 rgba(255,255,255,.4); backdrop-filter: blur(12px); transform: rotate(-8deg); }
.home-hero-visual-core svg { width: 31px; height: 31px; }
.home-hero-orbit { position: absolute; border: 1px solid rgba(255,255,255,.25); border-radius: 50%; }
.orbit-one { width: 130px; height: 130px; }
.orbit-two { width: 165px; height: 165px; border-style: dashed; opacity: .6; }
.home-hero-visual-caption { position: absolute; bottom: -2px; font-size: 8px; letter-spacing: .22em; font-weight: 800; color: rgba(242,255,250,.62); }
.home-filter-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin: 0 0 16px; padding: 12px 15px; border: 1px solid var(--border); border-radius: 18px; background: color-mix(in srgb, var(--surface) 78%, transparent); box-shadow: var(--shadow-sm); }
.home-filter-copy { display: grid; gap: 4px; }
.home-filter-copy b { color: var(--text); font-size: 11px; }
.home-filter-copy span { color: var(--text-faint); font-size: 10px; }
.home-filter-row .period-controls { justify-content: flex-end; }
.home-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-bottom: 15px; }
.home-stats .stat-card { padding: 18px; }
.home-net { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; padding: 15px 19px; background: color-mix(in srgb, var(--primary-soft) 48%, var(--surface)); }
.home-net-copy { display: grid; gap: 4px; }
.home-net-copy span { color: var(--primary); font-size: 9px; font-weight: 850; letter-spacing: .14em; }
.home-net-copy small { color: var(--text-faint); font-size: 10px; }
.home-net-value { font-size: 20px; letter-spacing: -.04em; }
.home-charts { grid-template-columns: minmax(0, 1.55fr) minmax(260px, .9fr); }
.home-lower { grid-template-columns: minmax(0, 1.2fr) minmax(260px, .8fr); }

/* Page-specific entrance motion: transform and opacity only for high refresh-rate screens. */
.page.active[data-transition="home"] { animation: page-home-in .52s cubic-bezier(.16,1.25,.3,1) both; }
.page.active[data-transition="slide"] { animation: page-slide-in .42s cubic-bezier(.2,.85,.25,1) both; }
.page.active[data-transition="spring"] { animation: page-spring-in .56s cubic-bezier(.18,1.5,.32,1) both; }
.page.active[data-transition="rise"] { animation: page-rise-in .44s cubic-bezier(.2,.9,.25,1) both; }
.page.active[data-transition="tilt"] { animation: page-tilt-in .48s cubic-bezier(.18,1.1,.3,1) both; }
@keyframes page-home-in { from { opacity: 0; transform: translate3d(0,12px,0) scale(.985); } to { opacity: 1; transform: translate3d(0,0,0) scale(1); } }
@keyframes page-slide-in { from { opacity: 0; transform: translate3d(22px,0,0); } to { opacity: 1; transform: translate3d(0,0,0); } }
@keyframes page-spring-in { 0% { opacity: 0; transform: translate3d(0,17px,0) scale(.96); } 70% { opacity: 1; transform: translate3d(0,-2px,0) scale(1.008); } 100% { transform: translate3d(0,0,0) scale(1); } }
@keyframes page-rise-in { from { opacity: 0; transform: translate3d(0,18px,0); } to { opacity: 1; transform: translate3d(0,0,0); } }
@keyframes page-tilt-in { from { opacity: 0; transform: translate3d(0,8px,0) rotateX(1.2deg) scale(.99); } to { opacity: 1; transform: translate3d(0,0,0) rotateX(0) scale(1); } }
@media (prefers-reduced-motion: reduce) {
  .page.active[data-transition], .nav-link, .nav-link svg, .card, .icon-button, .avatar-button { animation: none !important; transition: none !important; }
}
.sidebar { flex-direction: row; align-items: center; justify-content: center; }
.main-nav .nav-link span { white-space: nowrap; }
:root[data-theme="dark"] .nav-link.active,
:root[data-theme="dark"] .btn-primary { color: #062B20; }
@media (prefers-color-scheme: dark) {
  :root[data-theme="system"] .nav-link.active,
  :root[data-theme="system"] .btn-primary { color: #062B20; }
}


/* ================================================================
   PERSONAL FINANCE — V3 LIQUID GLASS / EDITORIAL FINTECH SYSTEM
   Visual-only layer. Uses opacity, transforms and blur sparingly.
   ================================================================ */
:root {
  --glass-bg: color-mix(in srgb, var(--surface) 68%, transparent);
  --glass-strong: color-mix(in srgb, var(--surface) 84%, transparent);
  --glass-line: color-mix(in srgb, white 64%, var(--border));
  --glass-highlight: rgba(255,255,255,.74);
  --content-max: 1320px;
}
:root[data-theme="dark"] {
  --glass-bg: rgba(11, 25, 19, .76);
  --glass-strong: rgba(12, 29, 21, .9);
  --glass-line: rgba(129, 240, 196, .16);
  --glass-highlight: rgba(255,255,255,.09);
}
@media (prefers-color-scheme: dark) {
  :root[data-theme="system"] {
    --glass-bg: rgba(11, 25, 19, .76);
    --glass-strong: rgba(12, 29, 21, .9);
    --glass-line: rgba(129, 240, 196, .16);
    --glass-highlight: rgba(255,255,255,.09);
  }
}

html { scroll-padding-top: 96px; }
body {
  background:
    radial-gradient(ellipse at 9% 1%, color-mix(in srgb, var(--primary) 12%, transparent), transparent 32%),
    radial-gradient(ellipse at 92% 38%, color-mix(in srgb, var(--success) 8%, transparent), transparent 29%),
    linear-gradient(180deg, color-mix(in srgb, var(--bg) 94%, var(--primary-soft)), var(--bg) 52%);
}
.app-shell { isolation: isolate; }
.main-area { margin-left: 0 !important; min-height: 100svh; }
.topbar {
  position: sticky; top: 0; z-index: 50; height: 88px;
  padding: 0 clamp(18px, 5vw, 76px);
  background: color-mix(in srgb, var(--bg) 72%, transparent);
  border-bottom: 1px solid color-mix(in srgb, var(--border) 64%, transparent);
  backdrop-filter: blur(24px) saturate(165%);
  -webkit-backdrop-filter: blur(24px) saturate(165%);
}
.topbar-title-wrap { min-width: 0; }
.topbar h1 { font-size: clamp(23px, 2.6vw, 32px); font-weight: 850; letter-spacing: -.06em; }
.eyebrow { color: var(--primary); font-size: 9px; letter-spacing: .19em; }
.topbar-actions { gap: 11px; }
.sync-pill, .icon-button, .avatar-button {
  border: 1px solid var(--glass-line);
  background: var(--glass-bg);
  box-shadow: 0 7px 22px color-mix(in srgb, var(--text) 6%, transparent), inset 0 1px 0 var(--glass-highlight);
  backdrop-filter: blur(18px) saturate(170%);
  -webkit-backdrop-filter: blur(18px) saturate(170%);
}
.sync-pill { min-height: 39px; padding-inline: 13px; }
.icon-button, .avatar-button {
  width: 42px; height: 42px; border-radius: 15px;
  transition: transform .34s cubic-bezier(.18,1.45,.35,1), color .2s ease, background .2s ease, box-shadow .25s ease;
}
.icon-button:hover, .avatar-button:hover { transform: translateY(-3px) rotate(-3deg); color: var(--primary); box-shadow: 0 12px 25px color-mix(in srgb, var(--primary) 18%, transparent), inset 0 1px 0 var(--glass-highlight); }
.icon-button:active, .avatar-button:active { transform: translateY(1px) scale(.9); }
.content-area {
  width: min(100%, var(--content-max)); max-width: none;
  margin-inline: auto; padding: clamp(24px, 4vw, 50px) clamp(16px, 4.7vw, 68px) 150px;
}
.page { transform-origin: 50% 20%; }
.page-heading { align-items: center; gap: 18px; margin-bottom: 26px; }
.page-heading h2 { font-size: clamp(22px, 2.5vw, 30px); font-weight: 850; letter-spacing: -.055em; }
.page-heading p { max-width: 540px; margin-top: 7px; color: var(--text-soft); line-height: 1.65; }
.heading-actions { gap: 10px; }
.btn { min-height: 43px; padding-inline: 16px; border-radius: 15px; font-size: 11px; font-weight: 750; transition: transform .32s cubic-bezier(.16,1.4,.35,1), box-shadow .24s ease, background .2s ease; }
.btn:active { transform: translateY(2px) scale(.955); }
.btn-primary { color: #F5FFFB; background: linear-gradient(135deg, #10A88C 0%, #087764 100%); box-shadow: 0 9px 21px rgba(8, 140, 112, .22), inset 0 1px 0 rgba(255,255,255,.32); }
.btn-primary:hover { box-shadow: 0 13px 28px rgba(8, 140, 112, .28), inset 0 1px 0 rgba(255,255,255,.36); }
:root[data-theme="dark"] .btn-primary { color: #06242B; background: linear-gradient(135deg, #61E4BB, #1497A8); }
@media (prefers-color-scheme: dark) { :root[data-theme="system"] .btn-primary { color: #06242B; background: linear-gradient(135deg, #61E4BB, #1497A8); } }

/* Frosted surfaces — translucent fill, fine luminous edge and soft internal sheen. */
.card {
  position: relative; overflow: hidden;
  background: linear-gradient(145deg, color-mix(in srgb, var(--surface) 88%, transparent), color-mix(in srgb, var(--surface) 72%, var(--primary-soft)));
  border: 1px solid var(--glass-line); border-radius: 25px;
  box-shadow: 0 13px 34px color-mix(in srgb, var(--text) 5%, transparent), inset 0 1px 0 var(--glass-highlight);
  transition: transform .34s cubic-bezier(.18,1.25,.3,1), border-color .25s ease, box-shadow .3s ease;
}
.card::before {
  content: ""; position: absolute; inset: 0 0 auto; height: 1px;
  background: linear-gradient(90deg, transparent, var(--glass-highlight), transparent); pointer-events: none;
}
.card:hover { border-color: color-mix(in srgb, var(--primary) 27%, var(--glass-line)); box-shadow: 0 18px 38px color-mix(in srgb, var(--text) 8%, transparent), inset 0 1px 0 var(--glass-highlight); }
.panel { padding: clamp(18px, 2.4vw, 27px); }
.panel-header { align-items: center; margin-bottom: 20px; }
.panel-header h3 { font-size: 14px; font-weight: 820; letter-spacing: -.025em; }
.panel-header p { font-size: 10px; }
.stat-card { min-height: 148px; padding: 21px; border-radius: 23px; }
.stat-card:hover { transform: translateY(-4px); }
.stat-value { margin-top: 17px; font-size: clamp(19px, 2vw, 25px); font-weight: 850; }
.stat-icon { width: 39px; height: 39px; border-radius: 15px; box-shadow: inset 0 1px 0 rgba(255,255,255,.58), 0 7px 16px color-mix(in srgb, var(--primary) 12%, transparent); }
.select-control, .input-control, .form-input { min-height: 42px; border-radius: 14px; background: color-mix(in srgb, var(--surface) 78%, var(--primary-soft)); }

/* One persistent floating glass bar on desktop and mobile. */
.sidebar {
  position: fixed !important; inset: auto auto max(17px, env(safe-area-inset-bottom)) 50% !important;
  z-index: 100 !important; display: flex !important; flex-direction: row !important;
  align-items: center; justify-content: center; width: min(92vw, 690px) !important;
  height: auto !important; padding: 9px !important; margin: 0;
  transform: translate3d(-50%, 0, 0);
  border: 1px solid color-mix(in srgb, var(--primary) 24%, var(--glass-line)) !important;
  border-radius: 27px !important;
  background: linear-gradient(135deg, color-mix(in srgb, var(--surface) 42%, transparent), color-mix(in srgb, var(--primary-soft) 27%, transparent)) !important;
  box-shadow: 0 19px 50px color-mix(in srgb, #001A12 20%, transparent), inset 0 1px 0 var(--glass-highlight), inset 0 -1px 0 color-mix(in srgb, var(--primary) 13%, transparent) !important;
  backdrop-filter: blur(26px) saturate(175%) !important;
  -webkit-backdrop-filter: blur(26px) saturate(175%) !important;
}
.sidebar::before {
  content: ""; position: absolute; inset: 1px 10% auto; height: 1px;
  background: linear-gradient(90deg, transparent, var(--glass-highlight), transparent); pointer-events: none;
}
.sidebar .brand, .sidebar-caption, .sidebar-bottom { display: none !important; }
.main-nav { display: flex !important; width: 100%; gap: 7px; }
.main-nav .nav-link {
  position: relative; flex: 1 1 0; min-width: 0; min-height: 58px;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 5px; padding: 7px 6px; border-radius: 19px; background: transparent;
  color: var(--text-faint); font-size: 9px; font-weight: 760; letter-spacing: -.01em;
  transition: transform .38s cubic-bezier(.16,1.65,.32,1), color .22s ease, background .25s ease, box-shadow .25s ease;
}
.main-nav .nav-link svg { width: 20px; height: 20px; stroke-width: 2; transition: transform .42s cubic-bezier(.16,1.8,.32,1), filter .25s ease; }
.main-nav .nav-link:hover { color: var(--primary); background: color-mix(in srgb, var(--primary-soft) 64%, transparent); transform: translateY(-3px); }
.main-nav .nav-link:active { transform: translateY(2px) scale(.91); }
.main-nav .nav-link:active svg { transform: translateY(-5px) scale(1.22) rotate(-6deg); filter: drop-shadow(0 6px 5px color-mix(in srgb, var(--primary) 38%, transparent)); }
.main-nav .nav-link.active {
  color: #F5FFFB; background: linear-gradient(145deg, #0B91A5, #087487);
  box-shadow: 0 8px 19px rgba(5, 116, 145, .24), inset 0 1px 0 rgba(255,255,255,.35), inset 0 -2px 4px rgba(0,0,0,.09);
}
.main-nav .nav-link.active svg { transform: translateY(-2px) scale(1.12); filter: drop-shadow(0 4px 4px rgba(0,0,0,.22)); animation: nav-icon-lift .48s cubic-bezier(.16,1.7,.32,1) both; }
.main-nav .nav-link.active span { text-shadow: 0 1px 5px rgba(0,0,0,.12); }
@keyframes nav-icon-lift { 0% { transform: translateY(1px) scale(.82); } 65% { transform: translateY(-4px) scale(1.2); } 100% { transform: translateY(-2px) scale(1.12); } }
:root[data-theme="dark"] .main-nav .nav-link.active { color: #06242B; background: linear-gradient(145deg, #72E3E8, #1497A8); box-shadow: 0 9px 22px rgba(28, 177, 198, .2), inset 0 1px 0 rgba(255,255,255,.45); }
@media (prefers-color-scheme: dark) { :root[data-theme="system"] .main-nav .nav-link.active { color: #06242B; background: linear-gradient(145deg, #72E3E8, #1497A8); } }

/* Home gets its own editorial dashboard composition. Other menus remain task-oriented. */
#page-dashboard { display: none; }
#page-dashboard.active { display: block; }
#page-dashboard .home-heading { align-items: center; margin-bottom: 22px; }
#page-dashboard .home-heading h2 { font-size: clamp(25px, 3.3vw, 38px); letter-spacing: -.065em; }
#page-dashboard .home-heading p { max-width: 490px; }
.home-hero {
  min-height: 240px; margin-bottom: 22px; padding: clamp(26px, 4.2vw, 48px);
  border-radius: 34px; border: 1px solid rgba(255,255,255,.28);
  background:
    radial-gradient(circle at 79% 18%, rgba(255,255,255,.25), transparent 23%),
    linear-gradient(116deg, #075F52 0%, #0A8C75 48%, #22B99A 100%);
  box-shadow: 0 22px 52px rgba(5, 119, 94, .22), inset 0 1px 0 rgba(255,255,255,.38), inset 0 -1px 0 rgba(0,0,0,.08);
  isolation: isolate;
}
.home-hero::before { width: 390px; height: 390px; right: -60px; top: -188px; border: 1px solid rgba(255,255,255,.27); box-shadow: 0 0 0 25px rgba(255,255,255,.06), 0 0 0 57px rgba(255,255,255,.035), 0 0 0 90px rgba(255,255,255,.025); }
.home-hero::after { width: 180px; height: 180px; right: 20%; bottom: -130px; background: rgba(255,255,255,.12); filter: blur(16px); }
:root[data-theme="dark"] .home-hero { background: radial-gradient(circle at 78% 16%, rgba(93,242,190,.21), transparent 26%), linear-gradient(116deg, #071D15 0%, #0A392A 48%, #0E6548 100%); border-color: rgba(113,238,193,.25); }
@media (prefers-color-scheme: dark) { :root[data-theme="system"] .home-hero { background: radial-gradient(circle at 78% 16%, rgba(93,242,190,.21), transparent 26%), linear-gradient(116deg, #071D15 0%, #0A392A 48%, #0E6548 100%); } }
.home-hero-copy { max-width: 650px; }
.home-hero-label { color: rgba(235,255,248,.78); font-size: 10px; letter-spacing: .18em; }
.home-hero-balance { margin-top: 20px; font-size: clamp(34px, 5.5vw, 58px); letter-spacing: -.075em; text-shadow: 0 5px 18px rgba(0,0,0,.12); }
.home-hero-caption { max-width: 480px; color: rgba(237,255,249,.77); font-size: 12px; }
.home-hero-visual { width: 210px; height: 180px; }
.home-hero-visual-core {
  width: 91px; height: 91px; border-radius: 29px; transform: rotate(-9deg);
  background: linear-gradient(145deg, rgba(255,255,255,.42), rgba(255,255,255,.09));
  border: 1px solid rgba(255,255,255,.55);
  box-shadow: 0 20px 42px rgba(0,0,0,.16), inset 0 1px 0 rgba(255,255,255,.7), inset 0 -1px 0 rgba(255,255,255,.15);
  backdrop-filter: blur(18px) saturate(160%); -webkit-backdrop-filter: blur(18px) saturate(160%);
}
.home-hero-visual-core svg { width: 36px; height: 36px; filter: drop-shadow(0 3px 6px rgba(0,0,0,.15)); }
.orbit-one { width: 145px; height: 145px; border-color: rgba(255,255,255,.32); }
.orbit-two { width: 188px; height: 188px; border-color: rgba(255,255,255,.2); }
.home-filter-row {
  min-height: 68px; margin-bottom: 18px; padding: 14px 18px;
  border-radius: 21px; border: 1px solid var(--glass-line);
  background: var(--glass-bg); box-shadow: 0 9px 25px color-mix(in srgb, var(--text) 5%, transparent), inset 0 1px 0 var(--glass-highlight);
  backdrop-filter: blur(22px) saturate(170%); -webkit-backdrop-filter: blur(22px) saturate(170%);
}
.home-filter-copy b { font-size: 12px; }
.home-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-bottom: 17px; }
.home-stats .stat-card { min-height: 135px; }
.home-net { min-height: 76px; margin-bottom: 19px; padding: 17px 22px; border-radius: 21px; background: linear-gradient(110deg, color-mix(in srgb, var(--primary-soft) 76%, var(--surface)), color-mix(in srgb, var(--surface) 70%, transparent)); }
.home-net-value { font-size: clamp(20px, 2.5vw, 27px); }
.home-charts { grid-template-columns: minmax(0, 1.55fr) minmax(280px, .85fr); gap: 18px; }
.home-lower { grid-template-columns: minmax(0, 1.2fr) minmax(280px, .8fr); gap: 18px; }
/* Content cards use translucent fills and inset highlights; heavy backdrop blur is reserved for the navigation and top surfaces. */

/* Distinct menu rhythm: bold page headers, spacious working canvas, frosted data panels. */
#page-transactions .page-heading, #page-savings .page-heading, #page-analytics .page-heading, #page-settings .page-heading { padding: 5px 2px 6px; }
#page-transactions .table-card, #page-savings .table-card { border-radius: 25px; }
#page-transactions .table-toolbar { background: color-mix(in srgb, var(--surface) 76%, transparent); backdrop-filter: blur(14px); }
#page-analytics .stats-grid, #page-settings .settings-grid { gap: 17px; }
#page-settings .setting-card { padding: 23px; }
#page-settings .setting-card h3 { font-size: 14px; }
tr:hover td { background: color-mix(in srgb, var(--primary-soft) 33%, transparent); }

/* Keep touch feedback lively but use compositor-friendly transforms/opacity. */
button, .card, .goal-item, .row-action { -webkit-tap-highlight-color: transparent; }
.nav-link:focus-visible, .btn:focus-visible, .icon-button:focus-visible, .avatar-button:focus-visible { outline: 3px solid color-mix(in srgb, var(--primary) 52%, transparent); outline-offset: 3px; }
.goal-item, .row-action, .category-pill { transition: transform .28s cubic-bezier(.16,1.3,.3,1), border-color .2s ease, box-shadow .2s ease; }
.goal-item:active, .row-action:active, .category-pill:active { transform: scale(.975); }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
}

/* Teal glass interaction + lightweight tactile auth controls */
.auth-card .btn { transition: transform .22s cubic-bezier(.2,.8,.2,1), box-shadow .22s ease, filter .22s ease; transform-style:preserve-3d; }
.auth-card .btn:active { transform: perspective(500px) rotateX(9deg) translateY(2px) scale(.975); filter:brightness(1.06); box-shadow: inset 0 3px 8px rgba(0,35,48,.18); }
.auth-card .text-button:active { transform:translateY(1px) scale(.96); }
@media (prefers-reduced-motion: reduce) { .auth-screen::before,.auth-screen::after,.auth-card,.auth-card.auth-flip-in { animation:none !important; } .auth-card .btn,.auth-card .text-button { transition:none !important; } }
