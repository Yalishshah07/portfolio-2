import gsap from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';
import ScrollTrigger from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js';
import Lenis from 'https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.mjs';

gsap.registerPlugin(ScrollTrigger);

/**
 * Custom magnetic cursor with crosshair precision.
 */
export function initMagneticCursor() {
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const cursor = document.getElementById('magnetic-cursor');
  const ring = document.getElementById('magnetic-cursor-ring');
  if (isTouch || !cursor || !ring) return;

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let rx = mx;
  let ry = my;

  window.addEventListener('pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    cursor.style.opacity = '1';
    ring.style.opacity = '1';
    cursor.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
  });

  const tick = () => {
    rx += (mx - rx) * 0.16;
    ry += (my - ry) * 0.16;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(tick);
  };
  tick();

  document.querySelectorAll('a, button, [data-magnetic]').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      ring.classList.add('is-active');
    });
    el.addEventListener('pointerleave', () => {
      ring.classList.remove('is-active');
      el.style.transform = '';
    });
    el.addEventListener('pointermove', (e) => {
      if (!el.hasAttribute('data-magnetic')) return;
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.2;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.2;
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    });
  });
}

/**
 * Smooth scrolling with Lenis + GSAP ScrollTrigger reveals + active section HUD tracking.
 */
export function initScrollAndReveals(particleCanvas) {
  const lenis = new Lenis({
    duration: 1.15,
    smoothWheel: true,
    wheelMultiplier: 0.95,
  });

  lenis.on('scroll', (e) => {
    ScrollTrigger.update();
    if (particleCanvas && typeof e.velocity === 'number') {
      particleCanvas.setScrollVelocity(e.velocity);
    }
  });

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Anchor smooth scroll
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: 0 });
      }
    });
  });

  // Update active section in floating topbar + circular scroll progress ring
  const hudLabel = document.getElementById('hud-active-section');
  const navLinks = Array.from(document.querySelectorAll('.fnav-link[data-nav-section]'));
  const ringEl = document.getElementById('fnav-ring-progress');
  const ringCircumference = 113.1; // 2 * PI * 18

  const updateScrollRing = () => {
    if (!ringEl) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    ringEl.style.strokeDashoffset = String(ringCircumference * (1 - progress));
  };
  updateScrollRing();
  lenis.on('scroll', updateScrollRing);
  window.addEventListener('resize', updateScrollRing);

  const setActiveNav = (id, label) => {
    if (hudLabel) hudLabel.textContent = label;
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.navSection === id);
    });
  };

  const sectionMap = [
    { id: '#hero', label: '[1] HOME' },
    { id: '#probook-stage', label: '[2] DESK' },
    { id: '#dossier', label: '[3] DOSSIER' },
    { id: '#loadout', label: '[4] LOADOUT' },
    { id: '#safehouse', label: '[5] CULTURE' },
    { id: '#contact', label: '[6] CONTACT' },
  ];

  sectionMap.forEach((sec) => {
    const el = document.querySelector(sec.id);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 45%',
      end: 'bottom 45%',
      onEnter: () => setActiveNav(sec.id, sec.label),
      onEnterBack: () => setActiveNav(sec.id, sec.label),
    });
  });

  // Scroll-triggered section reveals
  gsap.utils.toArray('[data-reveal]').forEach((el) => {
    gsap.fromTo(
      el,
      { y: 34, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.85,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 86%',
          once: true,
        },
      }
    );
  });

  // Skill meter fills
  gsap.utils.toArray('.stat-fill').forEach((bar) => {
    const level = bar.dataset.level || '70%';
    gsap.fromTo(
      bar,
      { width: '0%' },
      {
        width: level,
        duration: 1.1,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: bar,
          start: 'top 90%',
          once: true,
        },
      }
    );
  });

  return lenis;
}

/**
 * Staggered hero entrance after intro finishes.
 */
export function playHeroEntrance() {
  gsap.fromTo(
    '[data-hero-stagger]',
    { y: 24, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: 0.9,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform',
    }
  );
}

/**
 * HUD Command Menu Drawer open/close behavior.
 */
export function initHudMenu() {
  const overlay = document.getElementById('hud-command-menu');
  const toggleBtn = document.getElementById('hud-menu-toggle');
  const closeBtn = document.getElementById('hud-menu-close');
  if (!overlay || !toggleBtn) return;

  const setOpen = (open) => {
    overlay.classList.toggle('is-hidden', !open);
    overlay.setAttribute('aria-hidden', String(!open));
    toggleBtn.setAttribute('aria-expanded', String(open));
  };

  toggleBtn.addEventListener('click', () => {
    const isHidden = overlay.classList.contains('is-hidden');
    setOpen(isHidden);
  });

  closeBtn?.addEventListener('click', () => setOpen(false));

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) setOpen(false);
  });

  overlay.querySelectorAll('[data-menu-link], [data-replay-intro]').forEach((item) => {
    item.addEventListener('click', () => setOpen(false));
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const isHidden = overlay.classList.contains('is-hidden');
      setOpen(isHidden);
      return;
    }
    if (e.code === 'Escape' && !overlay.classList.contains('is-hidden')) {
      setOpen(false);
    }
  });
}

/**
 * Contact Me form handler (opens a pre-filled Gmail / mailto draft).
 */
export function initContactForm(targetEmail = 'yalishshah28@gmail.com') {
  const form = document.getElementById('contact-me-form');
  const statusEl = document.getElementById('contact-form-status');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = (document.getElementById('contact-name')?.value || '').trim();
    const email = (document.getElementById('contact-email')?.value || '').trim();
    const message = (document.getElementById('contact-message')?.value || '').trim();

    if (!name || !email || !message) {
      if (statusEl) statusEl.textContent = 'Please fill out all fields.';
      return;
    }

    const subject = encodeURIComponent(`Portfolio Message from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
    window.location.href = `mailto:${targetEmail}?subject=${subject}&body=${body}`;
    if (statusEl) statusEl.textContent = 'Opening email draft...';
    form.reset();
  });
}

/**
 * Particle portrait model switcher buttons (`01`, `02`, `03`).
 */
export function initParticlePortraitSwitcher(portraitStage) {
  const buttons = document.querySelectorAll('[data-particle-src]');
  if (!buttons.length || !portraitStage) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      buttons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      portraitStage.loadPortraitParticles(btn.dataset.particleSrc);
      portraitStage.triggerAssemble();
    });
  });
}

/**
 * Live Islamabad (PKT) clock in the bottom HUD status bar.
 */
export function initLiveClock() {
  const el = document.getElementById('live-pkt-time');
  if (!el) return;

  const update = () => {
    try {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Karachi',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(now);
      el.textContent = `Islamabad ${formatted.toLowerCase().replace('am', 'a.m.').replace('pm', 'p.m.')}`;
    } catch {
      el.textContent = 'Islamabad PKT';
    }
  };

  update();
  window.setInterval(update, 15000);
}

/**
 * Interactive GTA IV Radio / Music Rotation selector in the Safe House section.
 */
export function initMusicRotation() {
  const trackButtons = document.querySelectorAll('[data-track]');
  const nowPlayingTitle = document.getElementById('now-playing-title');
  const nowPlayingMood = document.getElementById('now-playing-mood');
  if (!trackButtons.length || !nowPlayingTitle) return;

  trackButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      trackButtons.forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      nowPlayingTitle.textContent = btn.dataset.track;
      if (nowPlayingMood) nowPlayingMood.textContent = btn.dataset.mood;
    });
  });
}
