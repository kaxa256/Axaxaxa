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
        if (window.Lenis && !reduceMotion.matches) {
          lenisInstance = new window.Lenis({
            autoRaf: false,
            smoothWheel: true,
            syncTouch: !finePointer.matches,
            syncTouchLerp: 0.12,
            touchInertiaExponent: 1.7,
            wheelMultiplier: 0.9,
            lerp: finePointer.matches ? 0.085 : 0.12,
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
