import { Gta4AudioEngine } from './audio/gta4Audio.js';
import { initHeroPortrait, initBlood } from './ui/heroPortrait.js';
import { initHeroShatter } from './ui/heroShatter.js';
import { initSmoothScroll, initNight, whenNear } from './ui/night.js';
import { initMenu, initContactForm } from './ui/panels.js';

const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const warn = (part) => (err) => console.warn(`${part} could not load`, err);

// ---- Sound ----
const audio = new Gta4AudioEngine();
const soundButtons = ['intro', 'nav', 'menu', 'orbit'].map((n) => $(`${n}-audio-btn`));
audio.onStateChange = () => {
  const on = audio.isPlaying && !audio.isMuted;
  soundButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('.audio-label').textContent = on ? (btn.dataset.on ?? 'Sound on') : (btn.dataset.off ?? 'Sound off');
    btn.classList.toggle('is-muted', !on);
  });
};
soundButtons.forEach((btn) =>
  btn.addEventListener('click', () => {
    if (audio.isPlaying) return audio.toggleMute();
    if (audio.isMuted) audio.toggleMute();
    audio.startMusic({ volume: 0.34 });
  })
);
audio.onStateChange();

// ---- Two colour versions: midnight blue, or dark maroon with cream ----
const paletteButtons = document.querySelectorAll('[data-palette-toggle]');
const applyPalette = (maroon) => {
  if (maroon) root.dataset.palette = 'maroon';
  else delete root.dataset.palette;
  // In maroon the 5 AM chapter stays dark, so it needs light writing
  $('safehouse').dataset.tone = maroon ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = maroon ? '#14040a' : '#08080a';
  paletteButtons.forEach((btn) => btn.setAttribute('aria-pressed', String(maroon)));
};
applyPalette(root.dataset.palette === 'maroon');
paletteButtons.forEach((btn) =>
  btn.addEventListener('click', () => {
    const maroon = root.dataset.palette !== 'maroon';
    applyPalette(maroon);
    try {
      localStorage.setItem('yalish:colours', maroon ? 'maroon' : 'night');
    } catch {}
    dispatchEvent(new Event('palettechange'));
    dispatchEvent(new Event('scroll'));
  })
);

// ---- Things that open on demand ----
const scroller = initSmoothScroll();
let messenger;
const openNokia = () => {
  messenger ??= import('./ui/nokiaMessenger.js').then((m) => new m.NokiaMessenger());
  messenger.then((n) => n.open()).catch(warn('Nokia'));
};
let laptop;
const loadLaptop = () =>
  (laptop ??= Promise.all([import('./ui/probookStage.js'), scroller]).then(
    ([m, s]) => new m.ProBookStage(s.lenis, audio)
  ));
const openLaptop = () => loadLaptop().then((l) => l.zoomIntoScreen()).catch(warn('Laptop'));

document.querySelectorAll('[data-open-nokia]').forEach((btn) => btn.addEventListener('click', openNokia));
$('enter-laptop').addEventListener('click', openLaptop);

// On phones the longer Toothless story waits behind a button
const more = document.querySelector('.more-btn');
more.addEventListener('click', () => {
  const open = more.getAttribute('aria-expanded') !== 'true';
  more.setAttribute('aria-expanded', String(open));
  more.textContent = open ? 'Show less' : 'How he works';
});

// ---- The night ----
const shatter = initHeroShatter(); // changes the page height, so it goes before measuring
let desk = null;
let deskProgress = 0;
let pet = null;
let chapter = 'hero';
initNight({
  onDesk(p) {
    deskProgress = p;
    desk?.setProgress(p);
  },
  onChapter(id) {
    chapter = id;
    pet?.enter(id);
  },
});

initHeroPortrait();
initMenu();
initContactForm();

whenNear($('projects'), () => {
  import('./ui/toothlessDemo.js').then((m) => m.initToothlessDemo()).catch(warn('Demo'));
  import('./ui/gallery.js').then((m) => m.initGallery()).catch(warn('Gallery'));
  import('./ui/pet.js')
    .then((m) => {
      pet = m.initPet();
      pet.enter(chapter);
    })
    .catch(warn('Pet'));
  const flyer = document.querySelector('.flyer');
  new IntersectionObserver(([e]) => flyer.classList.toggle('is-live', e.isIntersecting)).observe(flyer.parentElement);
});

whenNear($('probook-stage'), () => {
  import('./webgl/workstationScene.js')
    .then((m) => {
      desk = new m.WorkstationScene($('workstation-canvas'), { onScreenZoom: openLaptop, onNokiaClick: openNokia });
      desk.setProgress(deskProgress);
      loadLaptop();
    })
    .catch(warn('Desk'));
}, '150%');

// ---- Intro ----
const page = document.querySelectorAll('.bar, main, .pet');
let bled = false;
const enter = () => {
  root.classList.add('skip-intro');
  page.forEach((el) => (el.inert = el.classList.contains('is-away')));
  if (!bled) initBlood();
  bled = true;
  // After the name has finished sliding in
  setTimeout(() => shatter?.prepare(), 1200);
};

let intro;
const loadIntro = () => (intro ??= import('./intro/introController.js').then((m) => new m.IntroController(audio, enter)));

if (root.classList.contains('skip-intro')) enter();
else {
  page.forEach((el) => (el.inert = true));
  $('enter-site-btn').addEventListener('click', enter);
  loadIntro().then((i) => i.preloadSlides()).catch(enter);
}

document.querySelectorAll('[data-replay-intro]').forEach((btn) =>
  btn.addEventListener('click', async () => {
    const i = await loadIntro();
    root.classList.remove('skip-intro');
    page.forEach((el) => (el.inert = true));
    scrollTo({ top: 0, behavior: 'instant' });
    i.resetAndPlay();
  })
);
