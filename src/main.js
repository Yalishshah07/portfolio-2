import { Gta4AudioEngine } from './audio/gta4Audio.js';
import { IntroController } from './intro/introController.js';
import { SmokeBackdrop, BloodDripCanvas } from './webgl/smokeAndBlood.js';
import { ParticlePortraitStage } from './webgl/particlePortrait.js';
import { WorkstationScene } from './webgl/workstationScene.js';
import { NokiaMessenger } from './ui/nokiaMessenger.js';
import { ProBookStage } from './ui/probookStage.js';
import {
  initMagneticCursor,
  initScrollAndReveals,
  playHeroEntrance,
  initHudMenu,
  initParticlePortraitSwitcher,
  initLiveClock,
  initMusicRotation,
  initContactForm,
  initToothlessProjectModals,
} from './ui/cursorAndMotion.js';

function initThemeToggle(particleCanvas, portraitStage) {
  const root = document.documentElement;
  const toggleBtn = document.getElementById('theme-toggle-btn');
  const topbarBtn = document.getElementById('topbar-theme-btn');
  const labelEl = document.getElementById('theme-label');
  const topbarLabelEl = document.getElementById('topbar-theme-label');

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    try {
      localStorage.setItem('yalish:theme', theme);
    } catch {
      // Ignore storage failures in restricted contexts
    }
    if (labelEl) {
      labelEl.textContent = theme === 'light' ? 'DAWN' : 'NIGHT';
    }
    if (topbarLabelEl) {
      topbarLabelEl.textContent = theme === 'light' ? 'Light' : 'Dark';
    }
    particleCanvas?.setTheme(theme);
    portraitStage?.setTheme(theme);
  };

  let saved = 'dark';
  try {
    saved = localStorage.getItem('yalish:theme') === 'light' ? 'light' : 'dark';
  } catch {
    saved = 'dark';
  }
  applyTheme(saved);

  const toggle = () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
  };

  toggleBtn?.addEventListener('click', toggle);
  topbarBtn?.addEventListener('click', toggle);
}

function initAudioControls(audio) {
  const buttons = [
    document.getElementById('intro-audio-btn'),
    document.getElementById('nav-audio-btn'),
  ].filter(Boolean);

  const syncLabels = (muted) => {
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(!muted));
      const text = btn.querySelector('.audio-label');
      if (text) text.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
      btn.classList.toggle('is-muted', muted);
    });
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!audio.isPlaying) {
        audio.startMusic();
      }
      const muted = audio.toggleMute();
      syncLabels(muted);
    });
  });

  syncLabels(false);
}

document.addEventListener('DOMContentLoaded', () => {
  const audio = new Gta4AudioEngine();
  const smoke = new SmokeBackdrop(document.getElementById('smoke-canvas'));
  new BloodDripCanvas(document.getElementById('blood-drip-canvas'));
  const portraitStage = new ParticlePortraitStage(
    document.getElementById('portrait-particle-canvas'),
    'assets/loading/cutout-3.png'
  );

  initThemeToggle(smoke, portraitStage);
  initAudioControls(audio);
  initMagneticCursor();
  const lenis = initScrollAndReveals(smoke);

  const nokia = new NokiaMessenger();
  const orbitStage = new ProBookStage(lenis);

  const lidBtn = document.getElementById('probook-lid-toggle');
  const hintEl = document.getElementById('probook-action-hint');
  const nokiaQuickBtn = document.getElementById('nokia-quick-open');

  const workstation = new WorkstationScene(
    document.getElementById('workstation-canvas'),
    {
      onScreenZoom: () => orbitStage.zoomIntoScreen(),
      onNokiaClick: () => nokia.open(),
      onStateChange: ({ isMacOpen }) => {
        if (lidBtn) lidBtn.textContent = isMacOpen ? 'CLOSE MACBOOK' : 'OPEN MACBOOK';
        if (hintEl) {
          hintEl.textContent = isMacOpen
            ? 'MACBOOK ACTIVE — CLICK SCREEN TO ENTER WORLD · CLICK NOKIA FOR CONTACT ME'
            : 'WORKSTATION STANDBY — CLICK MACBOOK TO OPEN · CLICK NOKIA FOR CONTACT ME';
        }
      },
    }
  );

  lidBtn?.addEventListener('click', () => {
    if (workstation.isMacOpen) workstation.closeMacBook();
    else workstation.openMacBook();
  });

  nokiaQuickBtn?.addEventListener('click', () => nokia.open());
  document.querySelectorAll('[data-open-nokia]').forEach((btn) => {
    btn.addEventListener('click', () => nokia.open());
  });

  initHudMenu();
  initParticlePortraitSwitcher(portraitStage);
  initLiveClock();
  initMusicRotation();
  initContactForm('yalishshah28@gmail.com');
  initToothlessProjectModals();

  const intro = new IntroController(audio, () => {
    document.body.classList.remove('intro-locked');
    portraitStage.triggerAssemble();
    playHeroEntrance();
  });

  // Replay intro button in HUD menu / footer
  document.querySelectorAll('[data-replay-intro]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.body.classList.add('intro-locked');
      window.scrollTo({ top: 0, behavior: 'instant' });
      intro.resetAndPlay();
    });
  });
});
