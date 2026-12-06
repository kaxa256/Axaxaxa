/*
 * Optional motion enhancement for PERSONAL FINANCE.
 * GSAP + ScrollTrigger + Lenis are lazy-loaded after the authenticated app appears.
 * CSS transitions remain the fallback when a CDN is unavailable.
 */
const appShell = document.getElementById('app-shell');
const contentArea = document.getElementById('content-area');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const lowPower = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;

let loadingPromise = null;
let scheduledFrame = 0;
let activeTriggers = [];
let activeTweens = [];
let lastAnimatedPage = null;
let lenisInstance = null;
let lenisRafBound = null;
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
      window.gsap.defaults({ ease: 'power3.out', duration: 0.58 });
      window.ScrollTrigger.config({ ignoreMobileResize: true });

      // Lenis is an enhancement, not a dependency. Native scrolling remains available.
      try {
        if (!window.Lenis) await loadScript('https://cdn.jsdelivr.net/npm/lenis@1.3.11/dist/lenis.min.js');
        if (window.Lenis && !reduceMotion.matches && !lowPower) {
          lenisInstance = new window.Lenis({
            autoRaf: false,
            smoothWheel: true,
            syncTouch: false,
            wheelMultiplier: 0.9,
            lerp: 0.085,
            anchors: true
          });
          lenisInstance.on('scroll', window.ScrollTrigger.update);
          lenisRafBound = (time) => lenisInstance?.raf(time * 1000);
          window.gsap.ticker.add(lenisRafBound);
          window.gsap.ticker.lagSmoothing(0);
          document.documentElement.dataset.scrollEngine = 'lenis';
        }
      } catch (error) {
        document.documentElement.dataset.scrollEngine = 'native';
        console.info('Lenis unavailable; native scrolling remains active.', error);
      }

      document.documentElement.dataset.motionEngine = 'gsap';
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
      start: 'top 93%',
      once: true,
      onEnter: () => {
        const tween = gsap.fromTo(item,
          { autoAlpha: 0, y: 15 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.52,
            delay: Math.min(index % 4, 3) * 0.04,
            ease: 'power3.out',
            overwrite: 'auto',
            clearProps: 'opacity,visibility,transform'
          }
        );
        activeTweens.push(tween);
      }
    });
    activeTriggers.push(trigger);
  });

  // Parallax is desktop-only and disabled on lower-core devices.
  const hero = page.querySelector('.home-hero');
  const visual = hero?.querySelector('.home-hero-visual');
  const visualCore = hero?.querySelector('.home-hero-visual-core');
  if (hero && visual && window.innerWidth > 900 && finePointer.matches && !lowPower && !reduceMotion.matches) {
    const parallax = gsap.to(visual, {
      y: -20,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top bottom', end: 'bottom top', scrub: 0.7 }
    });
    if (parallax.scrollTrigger) activeTriggers.push(parallax.scrollTrigger);
    activeTweens.push(parallax);

    if (visualCore) {
      const floatTween = gsap.to(visualCore, {
        y: -4,
        duration: 3.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });
      activeTweens.push(floatTween);
    }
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
    if (lenisRafBound && window.gsap) window.gsap.ticker.remove(lenisRafBound);
    lenisInstance?.destroy();
    lenisInstance = null;
    document.documentElement.dataset.scrollEngine = 'native';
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

// Public refresh hook for app pages that render content after their initial navigation.
window.refreshFinanceMotion = scheduleEnhancement;


/* Mobile floating dock: compact circular launcher while idle, expandable pill on demand. */
function initMobileNavigationDock() {
  const sidebar = document.getElementById('sidebar');
  const nav = sidebar?.querySelector('.main-nav');
  if (!sidebar || !nav) return;

  const mobileQuery = window.matchMedia('(max-width: 820px)');
  let collapseTimer = 0;
  const collapseDelay = 5200;

  nav.id ||= 'main-navigation';

  let toggle = sidebar.querySelector('.nav-dock-toggle');
  if (!toggle) {
    toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-dock-toggle';
    toggle.setAttribute('aria-controls', nav.id);
    toggle.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>`;
    sidebar.append(toggle);
  }

  function clearCollapseTimer() {
    if (collapseTimer) window.clearTimeout(collapseTimer);
    collapseTimer = 0;
  }

  function setDockExpanded(expanded, options = {}) {
    if (!mobileQuery.matches) return;
    clearCollapseTimer();
    sidebar.classList.toggle('is-expanded', expanded);
    sidebar.classList.toggle('is-collapsed', !expanded);
    sidebar.dataset.dockState = expanded ? 'expanded' : 'collapsed';
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Tutup navigasi' : 'Buka navigasi');
    toggle.title = expanded ? 'Tutup navigasi' : 'Buka navigasi';
    toggle.innerHTML = expanded
      ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6" /></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16" /></svg>';

    if (expanded) {
      if (window.gsap && !reduceMotion.matches) {
        window.gsap.fromTo(nav.querySelectorAll('.nav-link'),
          { autoAlpha: 0, y: 7, scale: 0.97 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.28, stagger: 0.035, ease: 'power2.out', clearProps: 'opacity,visibility,transform' }
        );
      }
      collapseTimer = window.setTimeout(() => {
        if (!sidebar.contains(document.activeElement) || document.activeElement === toggle) {
          setDockExpanded(false);
        }
      }, collapseDelay);
    } else if (options.returnFocus) {
      toggle.focus({ preventScroll: true });
    }
  }

  function syncDockForViewport() {
    clearCollapseTimer();
    if (mobileQuery.matches) {
      sidebar.classList.add('mobile-dock');
      setDockExpanded(false);
    } else {
      sidebar.classList.remove('mobile-dock', 'is-expanded', 'is-collapsed');
      delete sidebar.dataset.dockState;
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Navigasi utama');
    }
  }

  toggle.addEventListener('click', () => {
    const expanded = sidebar.classList.contains('is-expanded');
    setDockExpanded(!expanded);
  });

  nav.addEventListener('click', (event) => {
    const link = event.target.closest('.nav-link');
    if (!link || !mobileQuery.matches) return;
    clearCollapseTimer();
    window.setTimeout(() => setDockExpanded(false, { returnFocus: true }), 650);
  });

  sidebar.addEventListener('pointerdown', () => {
    if (sidebar.classList.contains('is-expanded')) {
      clearCollapseTimer();
      collapseTimer = window.setTimeout(() => {
        if (document.activeElement === toggle || !sidebar.contains(document.activeElement)) {
          setDockExpanded(false);
        }
      }, collapseDelay);
    }
  }, { passive: true });

  document.addEventListener('pointerdown', (event) => {
    if (mobileQuery.matches && sidebar.classList.contains('is-expanded') && !sidebar.contains(event.target)) {
      setDockExpanded(false);
    }
  }, { passive: true });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileQuery.matches && sidebar.classList.contains('is-expanded')) {
      setDockExpanded(false, { returnFocus: true });
    }
  });

  sidebar.addEventListener('focusin', clearCollapseTimer);
  sidebar.addEventListener('focusout', () => {
    if (mobileQuery.matches && sidebar.classList.contains('is-expanded')) {
      clearCollapseTimer();
      collapseTimer = window.setTimeout(() => {
        if (!sidebar.contains(document.activeElement)) setDockExpanded(false);
      }, 1800);
    }
  });

  if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', syncDockForViewport);
  else mobileQuery.addListener(syncDockForViewport);
  syncDockForViewport();
}

initMobileNavigationDock();
