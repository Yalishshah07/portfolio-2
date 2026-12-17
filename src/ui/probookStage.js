import gsap from 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js';

const ORBIT_TRAITS = [
  {
    id: 'education',
    title: 'AIR UNI E-9 // BSCS',
    tag: '01 · ACADEMICS',
    accent: '#e5a93b',
    quote: 'SARGODHA → ISLAMABAD E-9',
    summary: '1st Semester BSCS at Air University Islamabad (E-9). Past studies at Fazaia Colleges. Originally from Sargodha.',
    icon: `<svg viewBox="0 0 64 64" fill="none"><path d="M8 24L32 12L56 24L32 36L8 24Z" fill="#e5a93b" stroke="#111" stroke-width="2"/><path d="M18 30V44C18 48 24 52 32 52C40 52 46 48 46 44V30" stroke="#e5a93b" stroke-width="3" stroke-linecap="round"/><path d="M52 26V42" stroke="#f3f1ec" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    emojiSvg: `<svg viewBox="0 0 120 120" class="emoji-svg"><polygon points="60,24 108,45 60,66 12,45" fill="#1e293b" stroke="#e5a93b" stroke-width="3.5" stroke-linejoin="round"/><path d="M30 53V77Q60 92 90 77V53" fill="#0f172a" stroke="#e5a93b" stroke-width="3.5"/><line x1="98" y1="49" x2="98" y2="79" stroke="#e5a93b" stroke-width="3.5" stroke-linecap="round"/><circle cx="98" cy="83" r="5" fill="#e5a93b"/><text x="60" y="77" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="14" fill="#f3f1ec">BSCS</text></svg>`,
  },
  {
    id: 'code',
    title: 'PYTHON · C++ · HTML',
    tag: '02 · LOADOUT',
    accent: '#5ce1e6',
    quote: 'ALL-NIGHTER COMPILER ACTIVE',
    summary: 'Fairly good with Python, building core fundamentals in C++ and HTML. Best code happens during late-night sessions.',
    icon: `<svg viewBox="0 0 64 64" fill="none"><rect x="8" y="12" width="48" height="40" rx="8" fill="#181b24" stroke="#5ce1e6" stroke-width="2.5"/><path d="M22 26L15 32L22 38M42 26L49 32L42 38M35 23L29 41" stroke="#f3f1ec" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    emojiSvg: `<svg viewBox="0 0 120 120" class="emoji-svg"><rect x="14" y="22" width="92" height="74" rx="14" fill="#0f172a" stroke="#5ce1e6" stroke-width="4"/><circle cx="30" cy="36" r="4" fill="#ef4444"/><circle cx="43" cy="36" r="4" fill="#eab308"/><circle cx="56" cy="36" r="4" fill="#22c55e"/><text x="60" y="73" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="30" fill="#5ce1e6">&lt;/&gt;</text></svg>`,
  },
  {
    id: 'cinema',
    title: 'SE7EN · GODFATHER · SCARFACE',
    tag: '03 · CINEMA',
    accent: '#ff6a45',
    quote: 'SAY HELLO TO MY LITTLE FRIEND',
    summary: 'Big fan of dark noir, crime classics, and unforgettable character arcs—Se7en, The Godfather, and Scarface.',
    icon: `<svg viewBox="0 0 64 64" fill="none"><rect x="10" y="14" width="44" height="36" rx="6" fill="#201616" stroke="#ff6a45" stroke-width="2.5"/><circle cx="24" cy="32" r="6" stroke="#f3f1ec" stroke-width="2.5"/><circle cx="40" cy="32" r="6" stroke="#f3f1ec" stroke-width="2.5"/><path d="M16 14V50M48 14V50" stroke="#ff6a45" stroke-width="2"/></svg>`,
    emojiSvg: `<svg viewBox="0 0 120 120" class="emoji-svg"><!-- Tony Montana White Suit & Open Red Collar --><path d="M18 114 Q26 84 60 84 Q94 84 102 114 Z" fill="#f4f3ee" stroke="#111" stroke-width="3"/><path d="M44 85 L60 108 L76 85 Z" fill="#b91c1c"/><path d="M37 85 L52 104 L46 86 Z" fill="#dc2626"/><path d="M83 85 L68 104 L74 86 Z" fill="#dc2626"/><!-- Face --><ellipse cx="60" cy="56" rx="25" ry="29" fill="#e5b892" stroke="#111" stroke-width="3"/><!-- Slicked-back Dark Hair --><path d="M34 50 Q34 21 60 21 Q86 21 86 50 Q78 35 60 36 Q42 35 34 50 Z" fill="#18181b"/><!-- Aviator Shades --><rect x="38" y="47" width="19" height="12" rx="4" fill="#111" stroke="#e5a93b" stroke-width="2"/><rect x="63" y="47" width="19" height="12" rx="4" fill="#111" stroke="#e5a93b" stroke-width="2"/><line x1="57" y1="52" x2="63" y2="52" stroke="#e5a93b" stroke-width="2"/><!-- Iconic Scar --><path d="M42 62 L49 71" stroke="#991b1b" stroke-width="2.4" stroke-linecap="round"/><!-- Smirk & Cigar --><path d="M51 71 Q60 75 69 70" fill="none" stroke="#111" stroke-width="2.5" stroke-linecap="round"/><rect x="66" y="70" width="22" height="5" rx="2" transform="rotate(14 66 70)" fill="#78350f" stroke="#111" stroke-width="1.5"/><circle cx="88" cy="76" r="3.2" fill="#f97316"/></svg>`,
  },
  {
    id: 'music',
    title: 'LET IT HAPPEN · MEDUSA · WISHES',
    tag: '04 · MUSIC (ALL GENRES)',
    accent: '#c084fc',
    quote: 'NOW PLAYING: LET IT HAPPEN',
    summary: 'Loves music across every genre—heavy rotation includes Let It Happen, Medusa, Stress Relief, and Wishes.',
    icon: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="22" fill="#191424" stroke="#c084fc" stroke-width="2.5"/><circle cx="32" cy="32" r="7" fill="#c084fc"/><path d="M32 14A18 18 0 0 1 50 32" stroke="#f3f1ec" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    emojiSvg: `<svg viewBox="0 0 120 120" class="emoji-svg"><path d="M24 68 A36 36 0 0 1 96 68" fill="none" stroke="#c084fc" stroke-width="8" stroke-linecap="round"/><rect x="16" y="62" width="18" height="34" rx="8" fill="#18181b" stroke="#c084fc" stroke-width="3.5"/><rect x="86" y="62" width="18" height="34" rx="8" fill="#18181b" stroke="#c084fc" stroke-width="3.5"/><path d="M43 76 L51 54 L60 82 L69 56 L77 76" fill="none" stroke="#34d399" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'anime',
    title: 'CHAINSAW MAN · TOKYO GHOUL',
    tag: '05 · ANIME',
    accent: '#ef4444',
    quote: 'REV THE ENGINE // GHOUL MODE',
    summary: 'Drawn to raw, dark-fantasy anime storytelling—Chainsaw Man and Tokyo Ghoul.',
    icon: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 48L24 14L34 32L46 12L50 48Z" fill="#2a1114" stroke="#ef4444" stroke-width="2.5" stroke-linejoin="round"/><circle cx="32" cy="38" r="5" fill="#ef4444"/></svg>`,
    emojiSvg: `<svg viewBox="0 0 120 120" class="emoji-svg"><!-- Chainsaw Helmet --><ellipse cx="60" cy="68" rx="34" ry="30" fill="#ea580c" stroke="#111" stroke-width="3"/><!-- Chainsaw Blade --><path d="M52 44 L54 10 L66 10 L68 44 Z" fill="#d4d4d8" stroke="#111" stroke-width="3"/><path d="M49 18 L54 22 M49 28 L54 32 M71 18 L66 22 M71 28 L66 32" stroke="#111" stroke-width="3"/><!-- Glowing Eyes --><polygon points="36,58 54,64 38,68" fill="#fef08a"/><polygon points="84,58 66,64 82,68" fill="#fef08a"/><!-- Teeth --><path d="M38 80 L45 74 L52 82 L60 74 L68 82 L75 74 L82 80" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'games',
    title: 'GTA IV · MAFIA II',
    tag: '06 · GAMES',
    accent: '#f59e0b',
    quote: 'FIVE-STAR WANTED LEVEL',
    summary: 'Classic gritty open-world storytelling—Grand Theft Auto IV and Mafia II.',
    icon: `<svg viewBox="0 0 64 64" fill="none"><path d="M14 26C14 20 20 18 26 20H38C44 18 50 20 50 26L53 42C54 47 49 50 44 47L38 41H26L20 47C15 50 10 47 11 42Z" fill="#1f1a12" stroke="#f59e0b" stroke-width="2.5"/><path d="M22 27V35M18 31H26" stroke="#f3f1ec" stroke-width="2.5" stroke-linecap="round"/><circle cx="42" cy="29" r="2.5" fill="#f59e0b"/><circle cx="46" cy="34" r="2.5" fill="#f3f1ec"/></svg>`,
    emojiSvg: `<svg viewBox="0 0 120 120" class="emoji-svg"><circle cx="60" cy="60" r="46" fill="#18181b" stroke="#f59e0b" stroke-width="4"/><polygon points="60,20 71,45 98,48 77,66 83,93 60,78 37,93 43,66 22,48 49,45" fill="#f59e0b" stroke="#111" stroke-width="3"/><text x="60" y="68" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="20" fill="#111">IV</text></svg>`,
  },
  {
    id: 'mountains',
    title: 'MOUNTAINS & BIKES',
    tag: '07 · OUTDOORS',
    accent: '#34d399',
    quote: 'HIGH ALTITUDE // FULL THROTTLE',
    summary: 'Love hitting mountain roads on bikes—freedom, altitude, and open highways.',
    icon: `<svg viewBox="0 0 64 64" fill="none"><path d="M8 48L24 20L35 37L43 26L56 48H8Z" fill="#11221b" stroke="#34d399" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 27L24 20L28 27" stroke="#f3f1ec" stroke-width="2"/></svg>`,
    emojiSvg: `<svg viewBox="0 0 120 120" class="emoji-svg"><polygon points="12,90 52,26 84,90" fill="#334155" stroke="#111" stroke-width="3"/><polygon points="52,26 40,45 52,40 63,47" fill="#f8fafc"/><polygon points="58,90 86,44 108,90" fill="#475569" stroke="#111" stroke-width="3"/><circle cx="37" cy="89" r="14" fill="#111" stroke="#34d399" stroke-width="4"/><circle cx="84" cy="89" r="14" fill="#111" stroke="#34d399" stroke-width="4"/><path d="M37 89 L56 68 L76 68 L84 89 M56 68 L50 57" fill="none" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'pet',
    title: 'GERMAN SHEPHERD',
    tag: '08 · PETS',
    accent: '#fbbf24',
    quote: 'GOOD BOY // GSD GUARDIAN',
    summary: 'Big animal lover—had a German Shepherd and still hold a huge soft spot for dogs.',
    icon: `<svg viewBox="0 0 64 64" fill="none"><path d="M18 28L16 12L28 21H36L48 12L46 28L50 42L32 52L14 42Z" fill="#231c12" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round"/><circle cx="26" cy="33" r="2.5" fill="#f3f1ec"/><circle cx="38" cy="33" r="2.5" fill="#f3f1ec"/><path d="M29 41L32 44L35 41" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    emojiSvg: `<svg viewBox="0 0 120 120" class="emoji-svg"><!-- Pointed GSD Ears --><path d="M24 54 L16 14 L48 34 Z" fill="#2b211a" stroke="#111" stroke-width="3" stroke-linejoin="round"/><path d="M96 54 L104 14 L72 34 Z" fill="#2b211a" stroke="#111" stroke-width="3" stroke-linejoin="round"/><path d="M25 46 L22 24 L40 36 Z" fill="#d48c55"/><path d="M95 46 L98 24 L80 36 Z" fill="#d48c55"/><!-- Tan Head --><ellipse cx="60" cy="68" rx="38" ry="34" fill="#d6954e" stroke="#111" stroke-width="3"/><!-- Black GSD Mask --><path d="M28 52 Q60 30 92 52 Q84 72 60 66 Q36 72 28 52 Z" fill="#261e19"/><!-- Dark Muzzle --><ellipse cx="60" cy="79" rx="19" ry="15" fill="#261e19"/><!-- Eyes --><circle cx="44" cy="58" r="5" fill="#111"/><circle cx="76" cy="58" r="5" fill="#111"/><circle cx="42.5" cy="56.5" r="1.8" fill="#fff"/><circle cx="74.5" cy="56.5" r="1.8" fill="#fff"/><!-- Nose & Happy Tongue --><ellipse cx="60" cy="73" rx="7" ry="5" fill="#0d0d0d"/><path d="M53 84 Q60 99 67 84 Z" fill="#ef6b73" stroke="#111" stroke-width="2"/></svg>`,
  },
  {
    id: 'debating',
    title: 'DEBATING · NIGHT OWL',
    tag: '09 · MINDSET',
    accent: '#f472b6',
    quote: 'SHARP LOGIC AFTER MIDNIGHT',
    summary: 'Loves debating sharp arguments and staying awake all night thinking, building, and listening.',
    icon: `<svg viewBox="0 0 64 64" fill="none"><path d="M12 16H42V36H26L16 44V36H12Z" fill="#221420" stroke="#f472b6" stroke-width="2.5" stroke-linejoin="round"/><path d="M44 26H52V44H46V50L38 44H30" stroke="#f3f1ec" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
    emojiSvg: `<svg viewBox="0 0 120 120" class="emoji-svg"><!-- Night Owl + Crescent Moon --><path d="M84 18 A22 22 0 1 0 104 42 A17 17 0 1 1 84 18 Z" fill="#fbbf24"/><ellipse cx="56" cy="68" rx="32" ry="34" fill="#3b2f4a" stroke="#f472b6" stroke-width="3.5"/><path d="M30 44 L26 26 L44 38 Z M82 44 L86 26 L68 38 Z" fill="#3b2f4a" stroke="#f472b6" stroke-width="2.5"/><circle cx="44" cy="58" r="11" fill="#fef08a" stroke="#111" stroke-width="2.5"/><circle cx="68" cy="58" r="11" fill="#fef08a" stroke="#111" stroke-width="2.5"/><circle cx="44" cy="58" r="5" fill="#111"/><circle cx="68" cy="58" r="5" fill="#111"/><polygon points="56,66 50,76 62,76" fill="#f59e0b" stroke="#111" stroke-width="2"/></svg>`,
  },
];

/**
 * Full-screen Orbit World powered by the 3D MacBook Pro screen:
 * - Orbiting personal traits spinning around Syed Yalish Hussain's cutout.
 * - Clicking any trait pops up its custom emoji sticker (GSD dog, Tony Montana, etc.).
 */
export class ProBookStage {
  constructor(lenisInstance = null) {
    this.lenis = lenisInstance;

    this.worldOverlay = document.getElementById('orbit-world-overlay');
    this.worldStage = document.getElementById('orbit-world-stage');
    this.orbitRingEl = document.getElementById('orbit-ring-items');
    this.exitBtn = document.getElementById('orbit-world-exit');

    this.detailTag = document.getElementById('orbit-detail-tag');
    this.detailTitle = document.getElementById('orbit-detail-title');
    this.detailSummary = document.getElementById('orbit-detail-summary');

    if (!this.worldOverlay) return;

    this.isZoomedIn = false;
    this.isOrbitPaused = false;
    this.orbitAngle = 0;
    this.orbitCards = [];
    this.popupTimer = null;

    this.initEmojiPopup();
    this.buildOrbitItems();
    this.bindEvents();
    this.animateOrbits();
  }

  initEmojiPopup() {
    let popup = document.getElementById('trait-emoji-popup');
    if (!popup) {
      popup = document.createElement('div');
      popup.id = 'trait-emoji-popup';
      popup.className = 'trait-emoji-popup is-hidden';
      popup.innerHTML = `
        <div class="emoji-popup-card">
          <button type="button" class="emoji-popup-close" aria-label="Close popup">&times;</button>
          <div id="emoji-popup-art" class="emoji-popup-art"></div>
          <div id="emoji-popup-quote" class="emoji-popup-quote"></div>
          <div id="emoji-popup-title" class="emoji-popup-title"></div>
        </div>
      `;
      this.worldOverlay.appendChild(popup);
    }

    this.popupEl = popup;
    this.popupCard = popup.querySelector('.emoji-popup-card');
    this.popupArt = document.getElementById('emoji-popup-art');
    this.popupQuote = document.getElementById('emoji-popup-quote');
    this.popupTitle = document.getElementById('emoji-popup-title');

    popup.querySelector('.emoji-popup-close')?.addEventListener('click', () => {
      window.clearTimeout(this.popupTimer);
      this.popupEl.classList.add('is-hidden');
    });
  }

  showEmojiPopup(trait) {
    if (!this.popupEl || !trait) return;
    window.clearTimeout(this.popupTimer);

    this.popupArt.innerHTML = trait.emojiSvg || trait.icon;
    this.popupQuote.textContent = trait.quote || trait.tag;
    this.popupTitle.textContent = trait.title;
    if (this.popupCard) {
      this.popupCard.style.borderColor = trait.accent || '#e5a93b';
    }

    this.popupEl.classList.remove('is-hidden', 'is-popping');
    void this.popupEl.offsetWidth;
    this.popupEl.classList.add('is-popping');

    this.popupTimer = window.setTimeout(() => {
      this.popupEl.classList.add('is-hidden');
    }, 3800);
  }

  buildOrbitItems() {
    if (!this.orbitRingEl) return;
    this.orbitRingEl.innerHTML = '';
    this.orbitCards = ORBIT_TRAITS.map((trait, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'orbit-emblem-card';
      btn.style.setProperty('--trait-accent', trait.accent);
      btn.innerHTML = `
        <span class="emblem-icon">${trait.icon}</span>
        <span class="emblem-meta">
          <span class="emblem-tag">${trait.tag}</span>
          <span class="emblem-title">${trait.title}</span>
        </span>
      `;

      btn.addEventListener('pointerenter', () => {
        this.isOrbitPaused = true;
        this.selectTrait(idx);
      });
      btn.addEventListener('pointerleave', () => {
        this.isOrbitPaused = false;
      });
      btn.addEventListener('click', () => {
        this.selectTrait(idx);
        this.showEmojiPopup(trait);
      });

      this.orbitRingEl.appendChild(btn);
      return btn;
    });
    this.selectTrait(0);
  }

  selectTrait(idx) {
    const trait = ORBIT_TRAITS[idx];
    if (!trait) return;
    this.orbitCards.forEach((el, i) => el.classList.toggle('is-active', i === idx));
    if (this.detailTag) this.detailTag.textContent = trait.tag;
    if (this.detailTitle) this.detailTitle.textContent = trait.title;
    if (this.detailSummary) this.detailSummary.textContent = trait.summary;
  }

  bindEvents() {
    this.exitBtn?.addEventListener('click', () => {
      this.zoomOutFromScreen();
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.isZoomedIn) {
        this.zoomOutFromScreen();
      }
    });
  }

  zoomIntoScreen() {
    if (this.isZoomedIn) return;
    this.isZoomedIn = true;

    if (this.lenis) this.lenis.stop();
    document.body.classList.add('orbit-locked');

    this.worldOverlay.classList.remove('is-hidden');
    this.worldOverlay.setAttribute('aria-hidden', 'false');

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

    window.clearTimeout(this.popupTimer);
    this.popupEl?.classList.add('is-hidden');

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
        this.worldOverlay.classList.add('is-hidden');
        this.worldOverlay.setAttribute('aria-hidden', 'true');
        gsap.set(this.worldStage, { clearProps: 'all' });
        document.body.classList.remove('orbit-locked');
        if (this.lenis) this.lenis.start();
      },
    });
  }

  animateOrbits = () => {
    requestAnimationFrame(this.animateOrbits);

    if (this.isZoomedIn && this.orbitCards.length) {
      if (!this.isOrbitPaused) {
        this.orbitAngle += 0.0042;
      }
      const total = this.orbitCards.length;
      const rx = Math.min(window.innerWidth * 0.36, 460);
      const ry = Math.min(window.innerHeight * 0.22, 165);

      this.orbitCards.forEach((card, idx) => {
        const theta = this.orbitAngle + (idx / total) * Math.PI * 2;
        const x = Math.cos(theta) * rx;
        const y = Math.sin(theta) * ry;
        const depth = (Math.sin(theta) + 1) * 0.5;

        const scale = 0.78 + depth * 0.32;
        const opacity = 0.52 + depth * 0.48;
        card.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
        card.style.opacity = `${opacity}`;
        card.style.zIndex = `${depth > 0.48 ? 30 + Math.round(depth * 20) : 10 + Math.round(depth * 10)}`;
      });
    }
  };
}
