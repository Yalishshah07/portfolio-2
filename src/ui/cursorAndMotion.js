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
    { id: '#projects', label: '[3] PROJECT' },
    { id: '#dossier', label: '[4] DOSSIER' },
    { id: '#loadout', label: '[5] LOADOUT' },
    { id: '#safehouse', label: '[6] CULTURE' },
    { id: '#contact', label: '[7] CONTACT' },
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
  const submitBtn = form?.querySelector('button[type="submit"]');
  if (!form) return;

  const WEB3FORMS_KEY = 'b62588a9-65aa-4c1e-b28e-c8b7d9686b39';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = (document.getElementById('contact-name')?.value || '').trim();
    const email = (document.getElementById('contact-email')?.value || '').trim();
    const message = (document.getElementById('contact-message')?.value || '').trim();

    if (!name || !email || !message) {
      if (statusEl) statusEl.textContent = 'Please fill out all fields.';
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (statusEl) statusEl.textContent = 'Sending message...';

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Portfolio Contact from ${name}`,
          from_name: name,
          email,
          replyto: email,
          message,
          to: targetEmail,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        if (statusEl) statusEl.textContent = 'Message sent! I will get back to you soon.';
        form.reset();
      } else {
        if (statusEl) statusEl.textContent = data?.message || 'Could not send — try emailing directly.';
      }
    } catch {
      if (statusEl) statusEl.textContent = 'Network error — please try again.';
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/**
 * Toothless project screenshot gallery lightbox & description modal.
 */
export function initToothlessProjectModals() {
  const galleryModal = document.getElementById('toothless-gallery-modal');
  const descModal = document.getElementById('toothless-desc-modal');
  const mainImg = document.getElementById('gallery-main-img');
  const captionEl = document.getElementById('gallery-caption');
  const counterEl = document.getElementById('gallery-counter');
  const thumbsEl = document.getElementById('gallery-thumbs');
  const prevBtn = document.getElementById('gallery-prev-btn');
  const nextBtn = document.getElementById('gallery-next-btn');
  const galleryCloseBtn = document.getElementById('gallery-close-btn');
  const descCloseBtn = document.getElementById('desc-close-btn');
  const descOpenGalleryBtn = document.getElementById('desc-open-gallery-btn');

  if (!galleryModal && !descModal) return;

  const shots = [
    {
      src: 'assets/projects/toothless/night-fury-sleep.png',
      caption: 'Night Fury — Idle Sleep Mode (Saves CPU)',
    },
    {
      src: 'assets/projects/toothless/night-fury-arcade.png',
      caption: 'Toothless Studio — Night Fury Arcade Desktop App',
    },
    {
      src: 'assets/projects/toothless/vscode-thought-cloud.png',
      caption: 'VS Code Thought Cloud — Live Code Sniffing & Hints',
    },
    {
      src: 'assets/projects/toothless/light-fury-arcade.png',
      caption: 'Toothless Studio — Light Fury Arcade Theme',
    },
    {
      src: 'assets/projects/toothless/night-fury-peek.png',
      caption: 'Night Fury — Edge-Peeking Screen Pet',
    },
    {
      src: 'assets/projects/toothless/light-fury-peek.png',
      caption: 'Light Fury — Edge-Peeking Screen Pet',
    },
    {
      src: 'assets/projects/toothless/light-fury-sleep.png',
      caption: 'Light Fury — Idle Sleep Mode (Saves CPU)',
    },
  ];

  let activeIdx = 0;
  let thumbButtons = [];

  if (thumbsEl) {
    thumbsEl.innerHTML = '';
    thumbButtons = shots.map((shot, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-thumb-btn';
      btn.setAttribute('aria-label', `View screenshot ${i + 1}: ${shot.caption}`);
      const img = document.createElement('img');
      img.src = shot.src;
      img.alt = shot.caption;
      img.loading = 'lazy';
      btn.appendChild(img);
      btn.addEventListener('click', () => renderShot(i));
      thumbsEl.appendChild(btn);
      return btn;
    });
  }

  const renderShot = (idx) => {
    activeIdx = (idx + shots.length) % shots.length;
    const shot = shots[activeIdx];
    if (mainImg) {
      mainImg.src = shot.src;
      mainImg.alt = shot.caption;
    }
    if (captionEl) captionEl.textContent = shot.caption;
    if (counterEl) counterEl.textContent = `${activeIdx + 1} / ${shots.length}`;
    thumbButtons.forEach((b, i) => b.classList.toggle('is-active', i === activeIdx));
  };

  const setGalleryOpen = (open) => {
    if (!galleryModal) return;
    galleryModal.classList.toggle('is-hidden', !open);
    galleryModal.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('orbit-locked', open);
    if (open) renderShot(activeIdx);
  };

  const setDescOpen = (open) => {
    if (!descModal) return;
    descModal.classList.toggle('is-hidden', !open);
    descModal.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('orbit-locked', open);
  };

  document.querySelectorAll('[data-open-gallery]').forEach((el) => {
    el.addEventListener('click', () => {
      setDescOpen(false);
      setGalleryOpen(true);
    });
  });

  document.querySelectorAll('[data-open-desc]').forEach((el) => {
    el.addEventListener('click', () => {
      setGalleryOpen(false);
      setDescOpen(true);
    });
  });

  descOpenGalleryBtn?.addEventListener('click', () => {
    setDescOpen(false);
    setGalleryOpen(true);
  });

  prevBtn?.addEventListener('click', () => renderShot(activeIdx - 1));
  nextBtn?.addEventListener('click', () => renderShot(activeIdx + 1));
  galleryCloseBtn?.addEventListener('click', () => setGalleryOpen(false));
  descCloseBtn?.addEventListener('click', () => setDescOpen(false));

  galleryModal?.addEventListener('click', (e) => {
    if (e.target === galleryModal) setGalleryOpen(false);
  });
  descModal?.addEventListener('click', (e) => {
    if (e.target === descModal) setDescOpen(false);
  });

  window.addEventListener('keydown', (e) => {
    const galleryOpen = galleryModal && !galleryModal.classList.contains('is-hidden');
    const descOpen = descModal && !descModal.classList.contains('is-hidden');

    if (e.code === 'Escape') {
      if (galleryOpen) setGalleryOpen(false);
      if (descOpen) setDescOpen(false);
    } else if (galleryOpen && e.code === 'ArrowLeft') {
      renderShot(activeIdx - 1);
    } else if (galleryOpen && e.code === 'ArrowRight') {
      renderShot(activeIdx + 1);
    }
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
