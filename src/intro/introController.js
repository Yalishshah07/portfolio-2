import gsap from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';

/**
 * 5-slide GTA IV loading sequence synced to the uploaded theme track:
 * - 00:00 -> 00:13.5: Orchestral intro & riser buildup (Slides 1-3)
 * - 00:13.5: Iconic beat drop (Slide 4 hits with subtle golden pulse)
 * - 00:13.5 -> 00:22.8: Main groove (Slides 4-5) -> smooth fade into portfolio
 */
const SLIDES = [
  {
    bg: 'assets/loading/bg-street.jpg',
    cutout: 'assets/loading/cutout-1.png',
    status: 'CONNECTING TO LIBERTY CITY // SARGODHA → ISLAMABAD E-9',
    start: 0.0,
    end: 4.8,
    bgFrom: { scale: 1.0, xPercent: 0.35, yPercent: 0 },
    bgTo: { scale: 1.014, xPercent: -0.35, yPercent: -0.1 },
    fgFrom: { scale: 1.0, xPercent: -1.1, yPercent: 0.25 },
    fgTo: { scale: 1.028, xPercent: 1.2, yPercent: -0.2 },
  },
  {
    bg: 'assets/loading/slide-2.jpg',
    cutout: null,
    status: 'LOADING ACADEMIC PROFILE // AIR UNIVERSITY BSCS SEM 01',
    start: 3.4,
    end: 9.2,
    bgFrom: { scale: 1.014, xPercent: 0.4, yPercent: 0.1 },
    bgTo: { scale: 1.0, xPercent: -0.4, yPercent: -0.1 },
  },
  {
    bg: 'assets/loading/bg-deli.jpg',
    cutout: 'assets/loading/cutout-2.png',
    status: 'TUNING RADIO // LET IT HAPPEN · MEDUSA · STRESS RELIEF · WISHES',
    start: 7.8,
    end: 13.8,
    bgFrom: { scale: 1.0, xPercent: -0.35, yPercent: 0.1 },
    bgTo: { scale: 1.014, xPercent: 0.35, yPercent: -0.1 },
    fgFrom: { scale: 1.0, xPercent: 1.2, yPercent: 0.25 },
    fgTo: { scale: 1.028, xPercent: -1.1, yPercent: -0.15 },
  },
  {
    bg: 'assets/loading/bg-lcpd.jpg',
    cutout: 'assets/loading/cutout-3.png',
    status: 'MOUNTING LOADOUT // PYTHON · BASIC C++ · HTML · DEBATING',
    start: 12.4,
    end: 18.4,
    bgFrom: { scale: 1.014, xPercent: 0.3, yPercent: -0.1 },
    bgTo: { scale: 1.0, xPercent: -0.3, yPercent: 0.1 },
    fgFrom: { scale: 1.0, xPercent: -1.1, yPercent: 0.35 },
    fgTo: { scale: 1.03, xPercent: 1.1, yPercent: -0.2 },
  },
  {
    bg: 'assets/loading/bg-lcpd.jpg',
    cutout: 'assets/loading/cutout-4.png',
    status: 'DECRYPTING SAFEHOUSE // SE7EN · GODFATHER · SCARFACE · MAFIA II',
    start: 17.0,
    end: 22.8,
    bgFrom: { scale: 1.0, xPercent: -0.25, yPercent: 0.1 },
    bgTo: { scale: 1.012, xPercent: 0.25, yPercent: -0.1 },
    fgFrom: { scale: 1.0, xPercent: 0.9, yPercent: 0.25 },
    fgTo: { scale: 1.026, xPercent: -0.9, yPercent: -0.15 },
  },
];

const CROSSFADE_SEC = 1.4;
const BEAT_DROP_SEC = 13.5;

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

    this.hasFired = false;
    this.isFinished = false;
    this.masterTimeline = null;
    this.syncTicker = null;

    this.bindEvents();
  }

  bindEvents() {
    this.handleFireTrigger = (e) => {
      if (this.hasFired) return;
      if (e.type === 'keydown' && e.code !== 'Space' && e.code !== 'Enter') return;
      if (e.type === 'keydown') e.preventDefault();
      this.fireAndStart();
    };

    this.gunStage?.addEventListener('click', this.handleFireTrigger);
    window.addEventListener('keydown', this.handleFireTrigger);

    this.handleKeySkip = (e) => {
      if (e.code === 'Escape' && this.hasFired && !this.isFinished) {
        this.finishIntro();
      }
    };
    window.addEventListener('keydown', this.handleKeySkip);

    this.skipBtn?.addEventListener('click', () => {
      if (!this.isFinished) this.finishIntro();
    });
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

  startLoadingSlides() {
    this.gunStage.classList.add('is-hidden');
    this.loadingStage.classList.remove('is-hidden');

    // Start GTA IV theme right at 00:00 as Slide 1 fades in
    this.audio.startMusic({ restart: true });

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

    // Paused master timeline driven directly by audio currentTime for zero drift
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

    // Subtle golden beat-drop flash synced to 00:13.5 in gta4-theme.mp3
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

      const audioEl = this.audio.themeAudio;
      const elapsed =
        audioEl && !audioEl.paused && audioEl.currentTime > 0
          ? audioEl.currentTime
          : (performance.now() - startWallTime) / 1000;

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

    // Gently lower music into ambient portfolio volume while keeping playback uninterrupted
    this.audio.setMusicDuck(true);

    gsap.to(this.overlay, {
      opacity: 0,
      duration: 1.0,
      ease: 'power2.inOut',
      onComplete: () => {
        this.overlay.classList.add('is-hidden');
        this.overlay.style.pointerEvents = 'none';
        if (typeof this.onComplete === 'function') {
          this.onComplete();
        }
      },
    });
  }
}
