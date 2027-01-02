import gsap from 'gsap';
import { TRAIT_TOYS } from './traitToys.js';

// Follow the clock, not the frame count, so slow devices never crawl
gsap.ticker.lagSmoothing(0);

const ORBIT_TRAITS = [
  {
    id: 'education',
    name: 'Air University',
    title: 'AIR UNI E-9 // BSCS',
    tag: '01 · ACADEMICS',
    summary: '1st Semester BSCS at Air University Islamabad (E-9). Past studies at Fazaia Colleges. Originally from Sargodha.',
  },
  {
    id: 'code',
    name: 'Code',
    title: 'PYTHON · C++ · HTML',
    tag: '02 · LOADOUT',
    summary: 'Fairly good with Python, building core fundamentals in C++ and HTML. Best code happens during late-night sessions.',
  },
  {
    id: 'cinema',
    name: 'Films',
    title: 'SE7EN · GODFATHER · SCARFACE',
    tag: '03 · CINEMA',
    summary: 'Big fan of dark noir, crime classics, and unforgettable character arcs—Se7en, The Godfather, and Scarface.',
  },
  {
    id: 'music',
    name: 'Music',
    title: 'LET IT HAPPEN · MEDUSA · WISHES',
    tag: '04 · MUSIC',
    summary: 'Loves music across every genre—heavy rotation includes Let It Happen, Medusa, Stress Relief, and Wishes.',
  },
  {
    id: 'anime',
    name: 'Anime',
    title: 'CHAINSAW MAN · TOKYO GHOUL',
    tag: '05 · ANIME',
    summary: 'Drawn to raw, dark-fantasy anime storytelling—Chainsaw Man and Tokyo Ghoul.',
  },
  {
    id: 'games',
    name: 'Games',
    title: 'GTA IV · MAFIA II',
    tag: '06 · GAMES',
    summary: 'Classic gritty open-world storytelling—Grand Theft Auto IV and Mafia II.',
  },
  {
    id: 'mountains',
    name: 'Bike rides',
    title: 'MOUNTAINS & BIKES',
    tag: '07 · OUTDOORS',
    summary: 'Love hitting mountain roads on bikes—freedom, altitude, and open highways.',
  },
  {
    id: 'pet',
    name: 'German Shepherd',
    title: 'GERMAN SHEPHERD',
    tag: '08 · PETS',
    summary: 'Big animal lover—had a German Shepherd and still hold a huge soft spot for dogs.',
  },
  {
    id: 'debating',
    name: 'Debating',
    title: 'DEBATING · NIGHT OWL',
    tag: '09 · MINDSET',
    summary: 'Loves debating sharp arguments and staying awake all night thinking, building, and listening.',
  },
];

/**
 * Inside the laptop. The picture is drawn by webgl/memoryWeb.js; this file owns
 * everything you can press: a button over each floating thing, and the popups
 * with a small toy in each (traitToys.js).
 */
export class ProBookStage {
  constructor(lenisInstance, audio) {
    this.lenis = lenisInstance;
    this.audio = audio;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.worldOverlay = document.getElementById('orbit-world-overlay');
    this.worldStage = document.getElementById('orbit-world-stage');
    this.thingsEl = document.getElementById('web-things');
    this.caption = document.getElementById('web-caption');
    this.playedEl = document.getElementById('orbit-played');
    if (!this.worldOverlay) return;

    this.isZoomedIn = false;
    this.openIdx = -1;
    this.stopToy = null;
    this.played = new Set();

    this.initPopup();
    this.buildThings();
    this.bindEvents();
    // Get the scene ready in a quiet moment, before anyone steps inside
    (window.requestIdleCallback ?? setTimeout)(() => this.loadWeb(), { timeout: 2500 });
  }

  loadWeb() {
    this.web ??= import('../webgl/memoryWeb.js')
      .then(
        (m) =>
          new m.MemoryWeb(
            document.getElementById('web-canvas'),
            ORBIT_TRAITS.map((t) => t.id),
            (i, x, y, size) => {
              const style = this.orbitCards[i].style;
              style.left = `${x}px`;
              style.top = `${y}px`;
              style.setProperty('--size', `${size}px`);
            }
          )
      )
      .catch((err) => {
        console.warn('3D scene could not load', err);
        this.worldStage.classList.add('is-flat');
        return null;
      });
    return this.web;
  }

  initPopup() {
    const popup = document.createElement('div');
    popup.className = 'trait-popup is-hidden';
    popup.innerHTML = `
      <div class="trait-popup-card" role="dialog" aria-modal="true" aria-labelledby="trait-popup-title">
        <div class="trait-popup-head">
          <h3 id="trait-popup-title"></h3>
          <button type="button" class="trait-popup-close" aria-label="Close">&times;</button>
        </div>
        <div class="trait-popup-art"></div>
        <p class="trait-popup-line" aria-live="polite"></p>
        <div class="trait-popup-toy"></div>
        <button type="button" class="trait-popup-next"></button>
      </div>
    `;
    this.worldOverlay.appendChild(popup);

    this.popupEl = popup;
    this.popupCard = popup.querySelector('.trait-popup-card');
    this.popupTitle = popup.querySelector('h3');
    this.popupArt = popup.querySelector('.trait-popup-art');
    this.popupLine = popup.querySelector('.trait-popup-line');
    this.popupToy = popup.querySelector('.trait-popup-toy');
    this.popupClose = popup.querySelector('.trait-popup-close');
    this.popupNext = popup.querySelector('.trait-popup-next');

    this.popupClose.addEventListener('click', () => this.closePopup());
    this.popupNext.addEventListener('click', () => this.openPopup((this.openIdx + 1) % ORBIT_TRAITS.length));
    popup.addEventListener('click', (e) => {
      if (e.target === popup) this.closePopup();
    });
  }

  openPopup(idx) {
    const trait = ORBIT_TRAITS[idx];
    this.stopToy?.();
    this.openIdx = idx;

    this.popupTitle.textContent = trait.title;
    this.popupArt.className = 'trait-popup-art';
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    this.popupArt.replaceChildren(canvas);
    this.popupToy.replaceChildren();
    this.popupNext.textContent = `Next: ${ORBIT_TRAITS[(idx + 1) % ORBIT_TRAITS.length].name}`;

    this.popupEl.classList.remove('is-hidden');
    this.worldStage.inert = true;
    this.popupCard.scrollTop = 0;

    // Built after the card is visible so toys can measure their artwork
    this.stopToy = TRAIT_TOYS[trait.id]({
      body: this.popupToy,
      art: this.popupArt,
      view: this.showObject(trait.id, canvas),
      audio: this.audio,
      say: (text) => {
        this.popupLine.textContent = text;
      },
      done: () => this.markPlayed(idx),
    });

    if (!this.prefersReducedMotion) {
      gsap.fromTo(this.popupCard, { scale: 0.9, y: 18, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.3, ease: 'power3.out' });
    }
    this.popupClose.focus({ preventScroll: true });
  }

  /** The same 3D object, live in the popup. Commands wait politely if the scene is still loading. */
  showObject(id, canvas) {
    const ready = this.loadWeb().then((web) => (canvas.isConnected ? web?.showcase(id, canvas) : null));
    const send = (name) => (...args) => ready.then((view) => view?.[name](...args));
    return { hold: send('hold'), pulse: send('pulse'), spin: send('spin'), look: send('look'), set: send('set') };
  }

  closePopup() {
    if (this.openIdx < 0) return;
    this.stopToy?.();
    this.stopToy = null;
    this.web?.then((w) => w?.endShowcase());
    this.popupArt.replaceChildren();
    this.popupEl.classList.add('is-hidden');
    this.worldStage.inert = false;
    this.orbitCards[this.openIdx].focus({ preventScroll: true });
    this.openIdx = -1;
  }

  markPlayed(idx) {
    this.played.add(idx);
    this.orbitCards[idx].classList.add('is-played');
    if (this.playedEl) {
      this.playedEl.textContent =
        this.played.size === ORBIT_TRAITS.length
          ? 'All 9 played. Now you know me.'
          : `${this.played.size} of ${ORBIT_TRAITS.length} played`;
    }
  }

  buildThings() {
    const rest = this.caption.textContent;
    this.orbitCards = ORBIT_TRAITS.map((trait, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'web-thing';
      btn.innerHTML = `<span>${trait.name}</span>`;
      const hover = (on) => {
        this.web?.then((w) => w?.setHot(idx, on));
        this.caption.textContent = on ? trait.summary : rest;
      };
      btn.addEventListener('pointerenter', () => hover(true));
      btn.addEventListener('pointerleave', () => hover(false));
      btn.addEventListener('focus', () => hover(true));
      btn.addEventListener('blur', () => hover(false));
      btn.addEventListener('click', () => this.openPopup(idx));
      this.thingsEl.appendChild(btn);
      return btn;
    });
  }

  bindEvents() {
    document.getElementById('orbit-world-exit').addEventListener('click', () => this.zoomOutFromScreen());
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' || !this.isZoomedIn) return;
      if (this.openIdx >= 0) this.closePopup();
      else this.zoomOutFromScreen();
    });
  }

  zoomIntoScreen() {
    if (this.isZoomedIn) return;
    this.isZoomedIn = true;

    if (this.lenis) this.lenis.stop();
    document.body.classList.add('orbit-locked');

    this.worldOverlay.classList.remove('is-hidden');
    this.worldOverlay.setAttribute('aria-hidden', 'false');
    this.loadWeb().then((w) => this.isZoomedIn && w?.start());
    document.getElementById('orbit-world-exit').focus({ preventScroll: true });

    gsap.fromTo(
      this.worldOverlay,
      { opacity: 0 },
      { opacity: 1, duration: 0.35, ease: 'power2.out' }
    );

    gsap.fromTo(
      this.worldStage,
      { scale: 0.65, borderRadius: '18px' },
      {
        scale: 1,
        borderRadius: '0px',
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'borderRadius',
      }
    );
  }

  zoomOutFromScreen() {
    if (!this.isZoomedIn) return;
    this.isZoomedIn = false;

    this.closePopup();

    gsap.to(this.worldStage, {
      scale: 0.72,
      duration: 0.45,
      ease: 'power3.in',
    });

    gsap.to(this.worldOverlay, {
      opacity: 0,
      duration: 0.42,
      delay: 0.05,
      ease: 'power2.in',
      onComplete: () => {
        this.web?.then((w) => w?.stop());
        this.worldOverlay.classList.add('is-hidden');
        this.worldOverlay.setAttribute('aria-hidden', 'true');
        gsap.set(this.worldStage, { clearProps: 'all' });
        document.body.classList.remove('orbit-locked');
        if (this.lenis) this.lenis.start();
      },
    });
  }
}
