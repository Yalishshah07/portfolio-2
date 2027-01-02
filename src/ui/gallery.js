/**
 * Toothless project screenshot gallery lightbox.
 */
export function initGallery() {
  const galleryModal = document.getElementById('toothless-gallery-modal');
  const mainImg = document.getElementById('gallery-main-img');
  const captionEl = document.getElementById('gallery-caption');
  const counterEl = document.getElementById('gallery-counter');
  const thumbsEl = document.getElementById('gallery-thumbs');
  const prevBtn = document.getElementById('gallery-prev-btn');
  const nextBtn = document.getElementById('gallery-next-btn');
  const galleryCloseBtn = document.getElementById('gallery-close-btn');

  if (!galleryModal) return;

  const shots = [
    {
      src: 'assets/projects/toothless/night-fury-sleep.webp',
      caption: 'Night Fury: Idle Sleep Mode (Saves CPU)',
    },
    {
      src: 'assets/projects/toothless/night-fury-arcade.webp',
      caption: 'Toothless Studio: Night Fury Arcade Desktop App',
    },
    {
      src: 'assets/projects/toothless/vscode-thought-cloud.webp',
      caption: 'VS Code Thought Cloud: Live Code Sniffing & Hints',
    },
    {
      src: 'assets/projects/toothless/light-fury-arcade.webp',
      caption: 'Toothless Studio: Light Fury Arcade Theme',
    },
    {
      src: 'assets/projects/toothless/night-fury-peek.webp',
      caption: 'Night Fury: Edge-Peeking Screen Pet',
    },
    {
      src: 'assets/projects/toothless/light-fury-peek.webp',
      caption: 'Light Fury: Edge-Peeking Screen Pet',
    },
    {
      src: 'assets/projects/toothless/light-fury-sleep.webp',
      caption: 'Light Fury: Idle Sleep Mode (Saves CPU)',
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

  document.querySelectorAll('[data-open-gallery]').forEach((el) => {
    el.addEventListener('click', () => {
      activeIdx = 0;
      setGalleryOpen(true);
    });
  });

  prevBtn?.addEventListener('click', () => renderShot(activeIdx - 1));
  nextBtn?.addEventListener('click', () => renderShot(activeIdx + 1));
  galleryCloseBtn?.addEventListener('click', () => setGalleryOpen(false));

  galleryModal?.addEventListener('click', (e) => {
    if (e.target === galleryModal) setGalleryOpen(false);
  });
  window.addEventListener('keydown', (e) => {
    const galleryOpen = galleryModal && !galleryModal.classList.contains('is-hidden');

    if (e.code === 'Escape') {
      if (galleryOpen) setGalleryOpen(false);
    } else if (galleryOpen && e.code === 'ArrowLeft') {
      renderShot(activeIdx - 1);
    } else if (galleryOpen && e.code === 'ArrowRight') {
      renderShot(activeIdx + 1);
    }
  });
}
