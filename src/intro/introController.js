import gsap from 'gsap';

// Follow the clock, not the frame count, so slow devices never crawl
gsap.ticker.lagSmoothing(0);

/**
 * 7.5-second loading sequence. The theme starts at MUSIC_START_SEC so its beat
 * drop (00:13.5 in the track) lands as slide 4 arrives.
 */
// at, me and tall frame each picture on upright phones: which part of the street
// to show, where he stands in the cutout, and how tall he is on the screen.
const SLIDES = [
  {
    bg: 'assets/loading/bg-street.webp',
    at: '78%',
    me: 0.494,
    cutout: 'assets/loading/cutout-1.webp',
    status: 'ON THE ROAD // SARGODHA → ISLAMABAD E-9',
    start: 0.0,
    end: 1.7,
    bgFrom: { scale: 1.0, xPercent: 0.35, yPercent: 0 },
    bgTo: { scale: 1.014, xPercent: -0.35, yPercent: -0.1 },
    fgFrom: { scale: 1.0, xPercent: -1.1, yPercent: 0.25 },
    fgTo: { scale: 1.028, xPercent: 1.2, yPercent: -0.2 },
  },
  {
    bg: 'assets/loading/slide-2.webp',
    at: '65%',
    cutout: null,
    status: 'LOADING ACADEMIC PROFILE // AIR UNIVERSITY BSCS SEM 01',
    start: 1.25,
    end: 3.0,
    bgFrom: { scale: 1.014, xPercent: 0.4, yPercent: 0.1 },
    bgTo: { scale: 1.0, xPercent: -0.4, yPercent: -0.1 },
  },
  {
    bg: 'assets/loading/bg-deli.webp',
    at: '4%',
    me: 0.55,
    cutout: 'assets/loading/cutout-2.webp',
    status: 'TUNING RADIO // LET IT HAPPEN · MEDUSA · STRESS RELIEF · WISHES',
    start: 2.5,
    end: 4.3,
    bgFrom: { scale: 1.0, xPercent: -0.35, yPercent: 0.1 },
    bgTo: { scale: 1.014, xPercent: 0.35, yPercent: -0.1 },
    fgFrom: { scale: 1.0, xPercent: 1.2, yPercent: 0.25 },
    fgTo: { scale: 1.028, xPercent: -1.1, yPercent: -0.15 },
  },
  {
    bg: 'assets/loading/bg-sypd.webp',
    cutout: 'assets/loading/cutout-3.webp',
    at: '92%',
    me: 0.51,
    status: 'MOUNTING LOADOUT // PYTHON · BASIC C++ · HTML · DEBATING',
    start: 3.75,
    end: 5.9,
    bgFrom: { scale: 1.014, xPercent: 0.3, yPercent: -0.1 },
    bgTo: { scale: 1.0, xPercent: -0.3, yPercent: 0.1 },
    fgFrom: { scale: 1.0, xPercent: -1.1, yPercent: 0.35 },
    fgTo: { scale: 1.03, xPercent: 1.1, yPercent: -0.2 },
  },
  {
    bg: 'assets/loading/bg-sypd.webp',
    cutout: 'assets/loading/cutout-4.webp',
    at: '60%',
    me: 0.53,
    tall: 0.56,
    status: 'DECRYPTING SAFEHOUSE // SE7EN · GODFATHER · SCARFACE · MAFIA II',
    start: 5.5,
    end: 7.5,
    bgFrom: { scale: 1.0, xPercent: -0.25, yPercent: 0.1 },
    bgTo: { scale: 1.012, xPercent: 0.25, yPercent: -0.1 },
    fgFrom: { scale: 1.0, xPercent: 0.9, yPercent: 0.25 },
    fgTo: { scale: 1.026, xPercent: -0.9, yPercent: -0.15 },
  },
];

const CROSSFADE_SEC = 0.5;
const MUSIC_START_SEC = 9.5;
const BEAT_DROP_SEC = 4.0;
const SEEN_KEY = 'yalish:intro-seen';

/**
 * Orchestrates the 2-phase intro sequence:
 * 1) Full-black screen with tactical pistol & bullet firing animation + gunshot SFX.
 * 2) Audio-synced, smooth 5-slide GTA IV 2.5D cutout loading sequence.
 */
export class IntroController {
  constructor(audioEngine, onComplete) {
    this.audio = audioEngine;
    this.onComplete = onComplete;

    this.overlay = document.getElementById('intro-overlay');
    this.gunStage = document.getElementById('gun-stage');
    this.loadingStage = document.getElementById('loading-stage');

    this.gunGroup = document.getElementById('gun-svg-group');
    this.gunSlide = document.getElementById('gun-slide');
    this.muzzleFlash = document.getElementById('muzzle-flash');
    this.bulletEl = document.getElementById('bullet-tracer');
    this.shellEl = document.getElementById('shell-casing');
    this.impactFlash = document.getElementById('impact-flash');
    this.gunPrompt = document.getElementById('gun-prompt');

    this.slidesContainer = document.getElementById('gta-slides');
    this.beatFlash = document.getElementById('gta-beat-flash');
    this.progressBar = document.getElementById('gta-progress-fill');
    this.statusEl = document.getElementById('gta-status-text');
    this.skipBtn = document.getElementById('skip-intro-btn');
    this.enterBtn = document.getElementById('enter-site-btn');

    this.hasFired = false;
    this.isFinished = false;
    this.masterTimeline = null;
    this.syncTicker = null;

    this.bindEvents();
  }

  bindEvents() {
    this.handleFireTrigger = (e) => {
      if (this.hasFired) return;
      // "Enter site" has its own click and keyboard behaviour
      if (e.target?.closest?.('#enter-site-btn')) return;
      if (e.type === 'keydown' && e.code !== 'Space' && e.code !== 'Enter') return;
      if (e.type === 'keydown') e.preventDefault();
      this.fireAndStart();
    };

    this.gunStage?.addEventListener('click', this.handleFireTrigger);
    window.addEventListener('keydown', this.handleFireTrigger);

    this.handleKeySkip = (e) => {
      if (e.code !== 'Escape' || this.isFinished) return;
      if (this.hasFired) this.finishIntro();
      else this.enterSite();
    };
    window.addEventListener('keydown', this.handleKeySkip);

    this.enterBtn?.addEventListener('click', () => this.enterSite());

    this.skipBtn?.addEventListener('click', () => {
      if (!this.isFinished) this.finishIntro();
    });
  }

  /** Fetch slide images while the visitor is still on the first screen. */
  preloadSlides() {
    const load = (slide, priority) =>
      [slide.bg, slide.cutout].filter(Boolean).map((src) => {
        const img = new Image();
        img.fetchPriority = priority;
        img.src = src;
        return img;
      });
    const [first, ...rest] = SLIDES;
    this.preloaded = load(first, 'high');
    this.firstReady = Promise.all(this.preloaded.map((img) => img.decode().catch(() => {})));
    // The others follow once the opening picture has the connection to itself
    this.firstReady.then(() => rest.forEach((slide) => this.preloaded.push(...load(slide, 'auto'))));
  }

  rememberSeen() {
    try {
      localStorage.setItem(SEEN_KEY, '1');
    } catch {
      // Storage can be unavailable in private browsing
    }
  }

  /** Go straight to the portfolio: no gunshot, slides or music. */
  enterSite() {
    if (this.isFinished) return;
    this.hasFired = true;
    this.isFinished = true;
    this.stopSyncLoop();
    this.rememberSeen();
    this.overlay.classList.add('is-hidden');
    this.overlay.style.pointerEvents = 'none';
    this.onComplete?.();
  }

  stopSyncLoop() {
    if (this.syncTicker) {
      gsap.ticker.remove(this.syncTicker);
      this.syncTicker = null;
    }
    if (this.masterTimeline) {
      this.masterTimeline.kill();
      this.masterTimeline = null;
    }
  }

  resetAndPlay() {
    if (!this.firstReady) this.preloadSlides();
    this.hasFired = false;
    this.isFinished = false;
    this.stopSyncLoop();

    this.overlay.classList.remove('is-hidden');
    this.overlay.style.opacity = '1';
    this.overlay.style.pointerEvents = 'auto';

    this.gunStage.classList.remove('is-hidden');
    this.gunStage.style.opacity = '1';
    this.loadingStage.classList.add('is-hidden');
    this.loadingStage.style.opacity = '0';

    gsap.set([this.bulletEl, this.muzzleFlash, this.shellEl, this.impactFlash, this.beatFlash], {
      clearProps: 'all',
    });
    gsap.set([this.gunGroup, this.gunSlide], { clearProps: 'all' });
    if (this.gunPrompt) this.gunPrompt.style.opacity = '1';
    if (this.progressBar) this.progressBar.style.width = '0%';
  }

  fireAndStart() {
    if (this.hasFired) return;
    this.hasFired = true;

    // Unlock audio and fire gunshot SFX on user click/key
    this.audio.playGunshot();

    const tl = gsap.timeline({
      onComplete: () => this.startLoadingSlides(),
    });

    if (this.gunPrompt) {
      tl.to(this.gunPrompt, { opacity: 0, duration: 0.1, ease: 'power2.out' }, 0);
    }

    // Gun recoil + slide kickback
    tl.to(this.gunSlide, { x: -18, duration: 0.045, ease: 'power4.out' }, 0)
      .to(this.gunGroup, { rotation: -6.5, x: -10, y: -4, duration: 0.055, ease: 'power3.out' }, 0)
      .to(this.gunSlide, { x: 0, duration: 0.14, ease: 'power2.inOut' }, 0.06)
      .to(this.gunGroup, { rotation: 0, x: 0, y: 0, duration: 0.22, ease: 'elastic.out(1, 0.55)' }, 0.07);

    // Muzzle flash burst
    tl.fromTo(
      this.muzzleFlash,
      { opacity: 0, scale: 0.35 },
      { opacity: 1, scale: 1.25, duration: 0.045, ease: 'power4.out' },
      0.01
    ).to(this.muzzleFlash, { opacity: 0, scale: 1.6, duration: 0.14, ease: 'power2.out' }, 0.055);

    // Brass shell casing ejection arc
    tl.fromTo(
      this.shellEl,
      { opacity: 1, x: 0, y: 0, rotation: 0 },
      {
        opacity: 0,
        x: -75,
        y: 115,
        rotation: -520,
        duration: 0.52,
        ease: 'power1.in',
      },
      0.04
    );

    // Bullet streaking across the black screen
    tl.fromTo(
      this.bulletEl,
      { opacity: 1, x: 0, scaleX: 0.6 },
      {
        x: '78vw',
        scaleX: 1.9,
        duration: 0.24,
        ease: 'power2.in',
      },
      0.02
    );

    // Screen micro-shake + bright impact flash breaking into loading screens
    tl.to(this.gunStage, { x: -7, y: 4, duration: 0.04, yoyo: true, repeat: 3 }, 0.02)
      .fromTo(
        this.impactFlash,
        { opacity: 0 },
        { opacity: 0.95, duration: 0.08, ease: 'power4.out' },
        0.24
      )
      .to(this.gunStage, { opacity: 0, duration: 0.24, ease: 'power2.out' }, 0.28)
      .to(this.impactFlash, { opacity: 0, duration: 0.42, ease: 'power2.out' }, 0.32);
  }

  async startLoadingSlides() {
    // A half-downloaded street looks broken, so give the first picture up to 4 seconds
    await Promise.race([this.firstReady, new Promise((r) => setTimeout(r, 4000))]);
    if (this.isFinished) return;
    this.gunStage.classList.add('is-hidden');
    this.loadingStage.classList.remove('is-hidden');

    this.audio.startMusic({ from: MUSIC_START_SEC });

    gsap.fromTo(this.loadingStage, { opacity: 0 }, { opacity: 1, duration: 0.75, ease: 'power2.out' });

    // Build layered 2.5D slides (background scene + transparent PNG cutout)
    this.slidesContainer.innerHTML = '';
    const slideNodes = SLIDES.map((slide, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'gta-slide' + (slide.cutout ? ' has-cutout' : '');

      const bgImg = document.createElement('img');
      bgImg.className = 'gta-slide-bg';
      bgImg.src = slide.bg;
      bgImg.alt = `GTA IV Loading Background ${idx + 1} - Syed Yalish Hussain`;
      bgImg.decoding = 'async';
      bgImg.style.objectPosition = `var(--crop, 50%) 50%`;
      wrap.style.setProperty('--at', slide.at);
      wrap.style.setProperty('--me', slide.me ?? 0.5);
      wrap.style.setProperty('--tall', slide.tall ?? 0.74);
      wrap.appendChild(bgImg);

      let fgImg = null;
      if (slide.cutout) {
        fgImg = document.createElement('img');
        fgImg.className = 'gta-slide-cutout';
        fgImg.src = slide.cutout;
        fgImg.alt = `GTA IV Character Cutout ${idx + 1} - Syed Yalish Hussain`;
        fgImg.decoding = 'async';
        wrap.appendChild(fgImg);
      }

      this.slidesContainer.appendChild(wrap);
      return { wrap, bgImg, fgImg, cfg: slide };
    });

    const totalDuration = SLIDES[SLIDES.length - 1].end;
    this.stopSyncLoop();

    // Driven by the clock, so a slow music download can never stall the intro
    const master = gsap.timeline({ paused: true });
    this.masterTimeline = master;

    master.fromTo(
      this.progressBar,
      { width: '0%' },
      { width: '100%', duration: totalDuration, ease: 'none' },
      0
    );

    slideNodes.forEach((node, idx) => {
      const { wrap, bgImg, fgImg, cfg } = node;
      const duration = cfg.end - cfg.start;

      gsap.set(wrap, { opacity: idx === 0 ? 1 : 0, zIndex: idx + 1 });
      gsap.set(bgImg, cfg.bgFrom);
      if (fgImg && cfg.fgFrom) {
        gsap.set(fgImg, cfg.fgFrom);
      }

      if (idx > 0) {
        master.to(
          wrap,
          { opacity: 1, duration: CROSSFADE_SEC, ease: 'sine.inOut' },
          cfg.start
        );
      }

      master.to(
        bgImg,
        { ...cfg.bgTo, duration, ease: 'sine.inOut' },
        cfg.start
      );

      if (fgImg && cfg.fgTo) {
        master.to(
          fgImg,
          { ...cfg.fgTo, duration, ease: 'sine.inOut' },
          cfg.start
        );
      }
    });

    // Subtle golden beat-drop flash as slide 4 lands
    if (this.beatFlash) {
      master
        .fromTo(
          this.beatFlash,
          { opacity: 0 },
          { opacity: 0.75, duration: 0.14, ease: 'power3.out' },
          BEAT_DROP_SEC
        )
        .to(
          this.beatFlash,
          { opacity: 0, duration: 0.95, ease: 'power2.out' },
          BEAT_DROP_SEC + 0.14
        );
    }

    const startWallTime = performance.now();
    let activeStatusIdx = -1;

    this.syncTicker = () => {
      if (this.isFinished || !this.masterTimeline) return;

      const elapsed = (performance.now() - startWallTime) / 1000;

      const clamped = Math.min(elapsed, totalDuration);
      this.masterTimeline.time(clamped, false);

      // Update status text smoothly based on active slide timestamp
      let currentIdx = 0;
      for (let i = SLIDES.length - 1; i >= 0; i--) {
        if (clamped >= SLIDES[i].start + (i === 0 ? 0 : CROSSFADE_SEC * 0.45)) {
          currentIdx = i;
          break;
        }
      }
      if (currentIdx !== activeStatusIdx) {
        activeStatusIdx = currentIdx;
        if (this.statusEl) this.statusEl.textContent = SLIDES[currentIdx].status;
      }

      if (clamped >= totalDuration) {
        this.finishIntro();
      }
    };

    gsap.ticker.add(this.syncTicker);
  }

  finishIntro() {
    if (this.isFinished) return;
    this.isFinished = true;
    this.stopSyncLoop();
    this.rememberSeen();

    // Gently lower music into ambient portfolio volume while keeping playback uninterrupted
    this.audio.setMusicDuck(true);

    document.documentElement.classList.add('skip-intro');
    this.overlay.style.display = 'block';
    gsap.to(this.overlay, {
      opacity: 0,
      duration: 0.6,
      ease: 'power2.inOut',
      onComplete: () => {
        this.overlay.style.display = '';
        this.overlay.classList.add('is-hidden');
        this.overlay.style.pointerEvents = 'none';
        if (typeof this.onComplete === 'function') {
          this.onComplete();
        }
      },
    });
  }
}
