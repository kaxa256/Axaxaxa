/* Optional GSAP motion layer. The finance app works normally if the CDN is unavailable. */
const appShell = document.getElementById('app-shell');
const contentArea = document.getElementById('content-area');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

let loadingPromise = null;
let scheduledFrame = 0;
let activeTriggers = [];
let activeTweens = [];
let lastAnimatedPage = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Could not load ${src}`));
    document.head.append(script);
  });
}

async function loadGsap() {
  if (window.gsap && window.ScrollTrigger) return true;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      if (!window.gsap) {
        await loadScript('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js');
      }
      if (!window.ScrollTrigger) {
        await loadScript('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/ScrollTrigger.min.js');
      }
      if (!window.gsap || !window.ScrollTrigger) throw new Error('GSAP did not initialise');
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.defaults({ ease: 'power3.out', duration: 0.62 });
      window.ScrollTrigger.config({ ignoreMobileResize: true });
      document.documentElement.dataset.motionEngine = 'gsap';
      return true;
    } catch (error) {
      document.documentElement.dataset.motionEngine = 'css';
      console.info('GSAP unavailable; using the built-in CSS motion.', error);
      return false;
    }
  })();

  return loadingPromise;
}

function getActivePage() {
  return contentArea?.querySelector('.page.active:not([hidden])') || null;
}

function clearPageTriggers() {
  activeTriggers.forEach((trigger) => trigger.kill());
  activeTweens.forEach((tween) => tween.kill());
  activeTriggers = [];
  activeTweens = [];
  lastAnimatedPage = null;
}

function animatePage(page) {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger || !page || page.hidden) return;
  if (page === lastAnimatedPage) return;

  clearPageTriggers();
  lastAnimatedPage = page;

  const revealItems = page.querySelectorAll(
    '.page-heading, .home-hero, .home-filter-row, .stat-card, .home-net, .panel, .table-card, .setting-card, .goal-item'
  );

  revealItems.forEach((item, index) => {
    const trigger = ScrollTrigger.create({
      trigger: item,
      start: 'top 92%',
      once: true,
      onEnter: () => {
        const revealTween = gsap.fromTo(item,
          { autoAlpha: 0, y: 17 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.58,
            delay: Math.min(index % 4, 3) * 0.045,
            ease: 'power3.out',
            overwrite: 'auto',
            clearProps: 'opacity,visibility,transform'
          }
        );
        activeTweens.push(revealTween);
      }
    });
    activeTriggers.push(trigger);
  });

  const hero = page.querySelector('.home-hero');
  const visual = hero?.querySelector('.home-hero-visual');
  const visualCore = hero?.querySelector('.home-hero-visual-core');

  // Scroll parallax runs only on wider screens to keep touch devices light.
  if (hero && visual && window.innerWidth > 760 && !reduceMotion.matches) {
    const parallax = gsap.to(visual, {
      y: -22,
      ease: 'none',
      scrollTrigger: {
        trigger: hero,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.65
      }
    });
    if (parallax.scrollTrigger) activeTriggers.push(parallax.scrollTrigger);
    activeTweens.push(parallax);

    if (visualCore && finePointer.matches) {
      const floatTween = gsap.to(visualCore, {
        y: -5,
        duration: 3.4,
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
  const ready = await loadGsap();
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
  const observer = new MutationObserver(scheduleEnhancement);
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
    clearPageTriggers();
    window.gsap?.globalTimeline?.clear();
  } else {
    scheduleEnhancement();
  }
});

window.addEventListener('resize', () => {
  if (window.ScrollTrigger && !reduceMotion.matches) {
    window.requestAnimationFrame(() => window.ScrollTrigger.refresh());
  }
}, { passive: true });
