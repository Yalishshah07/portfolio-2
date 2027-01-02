/** The night itself: smooth scrolling, the clock, and which chapter you are in. */
export const CHAPTERS = ['hero', 'projects', 'probook-stage', 'dossier', 'loadout', 'safehouse', 'contact'];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function initSmoothScroll() {
  const scroller = { lenis: null };
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    const target = link && document.querySelector(link.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (scroller.lenis) scroller.lenis.scrollTo(target, { duration: 1.4, force: true });
    else target.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    history.replaceState(null, '', link.getAttribute('href'));
  });

  // Phones already scroll smoothly on their own
  if (!still && matchMedia('(pointer: fine)').matches) {
    const { default: Lenis } = await import('lenis');
    const lenis = new Lenis({ lerp: 0.115, wheelMultiplier: 1 });
    scroller.lenis = lenis;
    const frame = (t) => {
      lenis.raf(t);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    const syncLock = () => {
      const locked =
        document.body.classList.contains('orbit-locked') || !document.documentElement.classList.contains('skip-intro');
      locked ? lenis.stop() : lenis.start();
    };
    const watch = new MutationObserver(syncLock);
    watch.observe(document.body, { attributeFilter: ['class'] });
    watch.observe(document.documentElement, { attributeFilter: ['class'] });
    syncLock();
  }
  return scroller;
}

/**
 * Calls back with how far the night has gone. Section positions are measured
 * once per layout change, never while scrolling.
 */
export function initNight({ onDesk, onChapter }) {
  const clock = document.getElementById('night-clock');
  const bar = document.querySelector('.bar');
  const sections = CHAPTERS.map((id) => document.getElementById(id));
  const toned = [...document.querySelectorAll('main [data-tone]')];
  let tops = [];
  let tones = [];
  let max = 1;
  let shown = '';
  let chapter = -1;
  let queued = false;
  let lastY = 0;

  const update = () => {
    queued = false;
    const y = scrollY;
    if (Math.abs(y - lastY) > 6) {
      bar.classList.toggle('is-tucked', y > lastY && y > 120);
      lastY = y;
    }
    bar.classList.toggle('is-top', y < 40);
    const mark = y + innerHeight * 0.4;

    let i = 0;
    while (i < tops.length - 1 && mark >= tops[i + 1]) i++;
    const from = i === 0 ? innerHeight * 0.4 : tops[i];
    const to = i < tops.length - 1 ? tops[i + 1] : max + innerHeight * 0.4;
    const part = Math.min(0.999, Math.max(0, (mark - from) / Math.max(1, to - from)));
    const isLast = i === tops.length - 1;
    const minutes = isLast ? 0 : Math.floor(part * 12) * 5;
    const label = `${i || 12}:${String(minutes).padStart(2, '0')}`;
    if (label !== shown) clock.textContent = shown = label;

    const tone = tones.findLast((t) => y + 34 >= t.top)?.el.dataset.tone ?? 'dark';
    if (bar.dataset.tone !== tone) bar.dataset.tone = tone;

    if (i !== chapter) {
      chapter = i;
      onChapter(CHAPTERS[i]);
    }
    const desk = sections[2];
    const span = desk.offsetHeight - innerHeight;
    onDesk(span > 10 ? Math.min(1, Math.max(0, (y - tops[2]) / span)) : 0.5);
  };

  const measure = () => {
    const top = (el) => el.getBoundingClientRect().top + scrollY;
    tops = sections.map(top);
    tones = toned.map((el) => ({ top: top(el), el }));
    max = document.documentElement.scrollHeight - innerHeight;
    update();
  };

  addEventListener(
    'scroll',
    () => {
      if (!queued) requestAnimationFrame(update);
      queued = true;
    },
    { passive: true }
  );
  new ResizeObserver(measure).observe(document.querySelector('main'));
  measure();
}

/** Run something once, shortly before an element scrolls into view. */
export function whenNear(el, run, margin = '120%') {
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      run();
    },
    { rootMargin: `${margin} 0px` }
  );
  io.observe(el);
}
