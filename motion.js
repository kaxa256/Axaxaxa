/*
 * Optional motion layer for PERSONAL FINANCE.
 * GSAP + ScrollTrigger are loaded only after the authenticated app appears.
 * Native scrolling is retained to keep touch scrolling light and predictable.
 * CSS transitions remain the fallback when a CDN is unavailable.
 */
const appShell = document.getElementById('app-shell');
const contentArea = document.getElementById('content-area');
const sidebar = document.getElementById('sidebar');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const lowPower = Boolean(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
const NAV_IDLE_MS = 4300;

let loadingPromise = null;
let scheduledFrame = 0;
let activeTriggers = [];
let activeTweens = [];
let lastAnimatedPage = null;
let dockIdleTimer = 0;
let dockScrollTimer = 0;
let dockToggle = null;
let observer = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.append(script);
  });
}

async function loadMotionLibraries() {
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    try {
      if (!window.gsap) await loadScript('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js');
      if (!window.ScrollTrigger) await loadScript('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js');
      if (!window.gsap || !window.ScrollTrigger) throw new Error('GSAP failed to initialise');

      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.defaults({ ease: 'power2.out', duration: 0.46 });
      window.ScrollTrigger.config({ ignoreMobileResize: true });
      document.documentElement.dataset.motionEngine = 'gsap';
      document.documentElement.dataset.scrollEngine = 'native';
      return true;
    } catch (error) {
      document.documentElement.dataset.motionEngine = 'css';
      document.documentElement.dataset.scrollEngine = 'native';
      console.info('Optional motion libraries unavailable; using CSS motion.', error);
      return false;
    }
  })();
  return loadingPromise;
}

/* Floating dock: full navigation when active, compact handle while idle. */
function setupFloatingDock() {
  const nav = sidebar?.querySelector('.main-nav');
  if (!sidebar || !nav || dockToggle) return;

  if (!nav.id) nav.id = 'main-nav';
  dockToggle = document.createElement('button');
  dockToggle.type = 'button';
  dockToggle.className = 'dock-toggle';
  dockToggle.setAttribute('aria-controls', nav.id);
  dockToggle.setAttribute('aria-expanded', 'true');
  dockToggle.setAttribute('aria-label', 'Ciutkan navigasi');
  dockToggle.title = 'Ciutkan navigasi';
  dockToggle.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16"></path>
    </svg>
    <span class="sr-only">Buka atau ciutkan navigasi</span>`;
  sidebar.insertBefore(dockToggle, nav);

  function clearDockTimer() {
    if (dockIdleTimer) window.clearTimeout(dockIdleTimer);
    dockIdleTimer = 0;
  }

  function setExpanded(expanded, schedule = true) {
    sidebar.classList.toggle('dock-collapsed', !expanded);
    dockToggle.setAttribute('aria-expanded', String(expanded));
    dockToggle.setAttribute('aria-label', expanded ? 'Ciutkan navigasi' : 'Buka navigasi');
    dockToggle.title = expanded ? 'Ciutkan navigasi' : 'Buka navigasi';
    nav.setAttribute('aria-hidden', String(!expanded));
    nav.querySelectorAll('.nav-link').forEach((link) => { link.tabIndex = expanded ? 0 : -1; });

    clearDockTimer();
    if (expanded && schedule && appShell && !appShell.hidden) scheduleCollapse();
  }

  function scheduleCollapse(delay = NAV_IDLE_MS) {
    clearDockTimer();
    if (!appShell || appShell.hidden || sidebar.classList.contains('dock-collapsed')) return;
    dockIdleTimer = window.setTimeout(() => {
      const pointerIsOverDock = finePointer.matches && sidebar.matches(':hover');
      const keyboardFocusIsInDock = sidebar.contains(document.activeElement);
      if (pointerIsOverDock || keyboardFocusIsInDock) {
        scheduleCollapse(1600);
        return;
      }
      setExpanded(false, false);
    }, delay);
  }

  dockToggle.addEventListener('click', () => {
    const shouldExpand = sidebar.classList.contains('dock-collapsed');
    setExpanded(shouldExpand, shouldExpand);
    if (shouldExpand) requestAnimationFrame(() => dockToggle.blur());
  });

  nav.addEventListener('click', (event) => {
    const link = event.target.closest('.nav-link');
    if (!link) return;
    setExpanded(true, false);
    requestAnimationFrame(() => link.blur());
    scheduleCollapse();
  });

  sidebar.addEventListener('pointerenter', () => {
    if (finePointer.matches && !sidebar.classList.contains('dock-collapsed')) scheduleCollapse();
  });
  sidebar.addEventListener('pointerleave', () => scheduleCollapse(1000));
  sidebar.addEventListener('focusin', clearDockTimer);
  sidebar.addEventListener('focusout', () => scheduleCollapse(1200));

  window.addEventListener('scroll', () => {
    if (!appShell || appShell.hidden || sidebar.classList.contains('dock-collapsed')) return;
    if (dockScrollTimer) window.clearTimeout(dockScrollTimer);
    dockScrollTimer = window.setTimeout(() => {
      const pointerIsOverDock = finePointer.matches && sidebar.matches(':hover');
      const keyboardFocusIsInDock = sidebar.contains(document.activeElement);
      if (!pointerIsOverDock && !keyboardFocusIsInDock) setExpanded(false, false);
    }, 220);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearDockTimer();
    else if (appShell && !appShell.hidden) scheduleCollapse(1800);
  });

  const shellObserver = new MutationObserver(() => {
    if (appShell.hidden) {
      clearDockTimer();
      setExpanded(true, false);
    } else {
      setExpanded(true, false);
      scheduleCollapse(5000);
    }
  });
  shellObserver.observe(appShell, { attributes: true, attributeFilter: ['hidden'] });

  setExpanded(true, false);
  if (appShell && !appShell.hidden) scheduleCollapse(5000);
}

function getActivePage() {
  return contentArea?.querySelector('.page.active:not([hidden])') || null;
}

function clearPageMotion() {
  activeTriggers.forEach((trigger) => trigger.kill());
  activeTweens.forEach((tween) => tween.kill());
  activeTriggers = [];
  activeTweens = [];
  lastAnimatedPage = null;
}

function animatePage(page) {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger || !page || page.hidden || page === lastAnimatedPage) return;

  clearPageMotion();
  lastAnimatedPage = page;

  const revealItems = page.querySelectorAll(
    '.page-heading, .home-hero, .home-filter-row, .stat-card, .home-net, .panel, .table-card, .setting-card, .goal-item'
  );

  revealItems.forEach((item, index) => {
    const trigger = ScrollTrigger.create({
      trigger: item,
      start: 'top 94%',
      once: true,
      onEnter: () => {
        const tween = gsap.fromTo(item,
          { autoAlpha: 0, y: 12, scale: 0.99 },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.42,
            delay: Math.min(index % 3, 2) * 0.045,
            ease: 'power2.out',
            overwrite: 'auto',
            clearProps: 'opacity,visibility,transform'
          }
        );
        activeTweens.push(tween);
      }
    });
    activeTriggers.push(trigger);
  });

  /* A restrained visual float, desktop only and disabled on lower-power devices. */
  const hero = page.querySelector('.home-hero');
  const visualCore = hero?.querySelector('.home-hero-visual-core');
  if (visualCore && window.innerWidth > 900 && finePointer.matches && !lowPower && !reduceMotion.matches) {
    const floatTween = gsap.to(visualCore, {
      y: -3,
      duration: 3.6,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    });
    activeTweens.push(floatTween);
  }

  requestAnimationFrame(() => ScrollTrigger.refresh());
}

async function enhanceActivePage() {
  if (!appShell || appShell.hidden || reduceMotion.matches) return;
  const ready = await loadMotionLibraries();
  if (!ready) return;
  const page = getActivePage();
  if (page) animatePage(page);
}

function scheduleEnhancement() {
  if (scheduledFrame) cancelAnimationFrame(scheduledFrame);
  scheduledFrame = requestAnimationFrame(() => {
    scheduledFrame = 0;
    enhanceActivePage();
  });
}

setupFloatingDock();

if (appShell && contentArea) {
  observer = new MutationObserver(scheduleEnhancement);
  observer.observe(appShell, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['hidden', 'class']
  });
  if (!appShell.hidden) scheduleEnhancement();
}

reduceMotion.addEventListener?.('change', (event) => {
  if (event.matches) {
    clearPageMotion();
  } else {
    loadingPromise = null;
    scheduleEnhancement();
  }
});

window.addEventListener('resize', () => {
  if (window.ScrollTrigger && !reduceMotion.matches) {
    requestAnimationFrame(() => window.ScrollTrigger.refresh());
  }
}, { passive: true });

/* Public refresh hook for pages rendered after navigation. */
window.refreshFinanceMotion = scheduleEnhancement;
