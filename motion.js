/*
 * PERSONAL FINANCE — adaptive scroll + motion layer.
 * Desktop: Lenis wheel smoothing is driven by GSAP's requestAnimationFrame ticker.
 * Touch devices: keep native compositor scrolling for the smoothest 90/120/144Hz path.
 * No fixed-FPS timer is used; requestAnimationFrame follows the display refresh rate.
 */
const appShell = document.getElementById('app-shell');
const contentArea = document.getElementById('content-area');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const lowPower = Number.isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency <= 4;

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
      // GSAP core also powers the liquid-glass active-tab indicator.
      if (!window.gsap) await loadScript('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js');
      if (!window.gsap) throw new Error('GSAP failed to initialise');
      window.gsap.defaults({ ease: 'power3.out', duration: 0.48 });

      // Phones/tablets retain native touch scrolling. Native browser scrolling is
      // compositor-driven and can follow 90/120/144Hz displays without JS frame caps.
      const useEnhancedWheelScroll = finePointer.matches && !lowPower && !reduceMotion.matches;
      if (!useEnhancedWheelScroll) {
        document.documentElement.dataset.scrollEngine = 'native';
        document.documentElement.dataset.motionEngine = 'gsap';
        return true;
      }

      if (!window.ScrollTrigger) {
        await loadScript('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js');
      }
      if (!window.ScrollTrigger) throw new Error('ScrollTrigger failed to initialise');
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.ScrollTrigger.config({ ignoreMobileResize: true });

      // Lenis is used for mouse/trackpad wheel input only. It is intentionally
      // not used to intercept touch scrolling, which is smoother on high-refresh phones.
      try {
        if (!window.Lenis) await loadScript('https://cdn.jsdelivr.net/npm/lenis@1.3.11/dist/lenis.min.js');
        if (window.Lenis && !reduceMotion.matches) {
          lenisInstance = new window.Lenis({
            autoRaf: false,
            smoothWheel: true,
            syncTouch: false,
            wheelMultiplier: 0.88,
            lerp: 0.095,
            anchors: true
          });
          lenisInstance.on('scroll', window.ScrollTrigger.update);

          // GSAP ticker is requestAnimationFrame-based and follows the real
          // display cadence; do not set ticker.fps(60) or use setInterval here.
          lenisRafBound = (time) => lenisInstance?.raf(time * 1000);
          window.gsap.ticker.add(lenisRafBound);
          // Retain GSAP's normal stall protection instead of disabling it.
          window.gsap.ticker.lagSmoothing(500, 33);
          document.documentElement.dataset.scrollEngine = 'lenis-wheel';
        } else {
          document.documentElement.dataset.scrollEngine = 'native';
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

  // A single reveal trigger per meaningful content block; avoid animating every
  // nested card/label, which creates needless scroll work on long pages.
  const revealItems = Array.from(page.querySelectorAll(
    '.page-heading, .home-hero, .home-filter-row, .home-stats, .home-charts, .home-lower, .stats-grid, .dashboard-grid, .table-card, .settings-grid'
  )).slice(0, 12);

  revealItems.forEach((item, index) => {
    const trigger = ScrollTrigger.create({
      trigger: item,
      start: 'top 94%',
      once: true,
      onEnter: () => {
        const tween = gsap.fromTo(item,
          { autoAlpha: 0, y: 10 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.4,
            delay: Math.min(index % 3, 2) * 0.025,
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

  // Parallax is deliberately desktop-only and limited to the single hero visual.
  const hero = page.querySelector('.home-hero');
  const visual = hero?.querySelector('.home-hero-visual');
  const visualCore = hero?.querySelector('.home-hero-visual-core');
  if (hero && visual && window.innerWidth > 900 && finePointer.matches && !lowPower && !reduceMotion.matches) {
    const parallax = gsap.to(visual, {
      y: -16,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top bottom', end: 'bottom top', scrub: 0.8 }
    });
    if (parallax.scrollTrigger) activeTriggers.push(parallax.scrollTrigger);
    activeTweens.push(parallax);

    if (visualCore) {
      const floatTween = gsap.to(visualCore, {
        y: -3,
        duration: 4.5,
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
    lenisRafBound = null;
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
