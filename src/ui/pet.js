/** Toothless as he lives on a desktop: he watches, comments, naps, and can be sent away. */
const MOODS = {
  idle: [5, 1.4],
  happy: [4, 0.9],
  silly: [5, 1.3],
  angry: [4, 0.8],
  thinking: [4, 1.3],
  sleep: [5, 2.4],
};
const COMMENTS = {
  'probook-stage': ['Scroll to open the laptop. There are nine things to play with inside.', 'thinking'],
  dossier: ["He says he sleeps. I've checked. He doesn't.", 'silly'],
  loadout: ['Python is the one that feeds me.', 'happy'],
  safehouse: ['No dragon films on the list. Rude.', 'angry'],
};
const PETS = [
  ['Purrrr. Again!', 'happy'],
  ['Hehe, that tickles.', 'silly'],
  ['Less petting, more scrolling.', 'angry'],
];
const KEY = 'yalish:pet-resting';

export function initPet() {
  const pet = document.getElementById('pet');
  const sprite = pet.querySelector('.pet-sprite');
  const bubble = pet.querySelector('.pet-bubble');
  const text = bubble.querySelector('p');
  let resting = false;
  try {
    resting = sessionStorage.getItem(KEY) === '1';
  } catch {
    // Private browsing
  }
  const said = new Set();
  let pets = 0;
  let here = '';
  let quiet = 0;
  let nap = 0;
  let mood = '';

  const setMood = (name) => {
    if (name === mood) return;
    mood = name;
    const [frames, speed] = MOODS[name];
    sprite.style.backgroundImage = `url("assets/projects/toothless/sprites/pet/${name}.webp")`;
    sprite.style.setProperty('--frames', frames);
    sprite.style.setProperty('--speed', `${speed}s`);
  };

  const settle = () => {
    bubble.hidden = true;
    setMood('idle');
    clearTimeout(nap);
    nap = setTimeout(() => setMood('sleep'), 18000);
  };

  const say = (line, nextMood) => {
    setMood(nextMood);
    bubble.hidden = false;
    text.textContent = line;
    clearTimeout(quiet);
    clearTimeout(nap);
    quiet = setTimeout(settle, 5200);
  };

  const setAway = (away) => {
    pet.classList.toggle('is-away', away);
    pet.inert = away;
    if (away) bubble.hidden = true;
  };

  pet.querySelector('.pet-body').addEventListener('click', () => {
    const line = COMMENTS[here];
    if (line && !said.has(here)) {
      said.add(here);
      say(...line);
    } else if (mood === 'sleep') say('I was not sleeping.', 'thinking');
    else say(...PETS[pets++ % PETS.length]);
  });
  pet.querySelector('.pet-rest').addEventListener('click', () => {
    resting = true;
    try {
      sessionStorage.setItem(KEY, '1');
    } catch {
      // Private browsing
    }
    setAway(true);
  });

  setAway(true);
  return {
    enter(chapter) {
      here = chapter;
      const small = innerWidth < 900;
      // The hero is his owner's and the Toothless chapter already has him.
      // On a phone he would sit on top of the text, so he only joins at the desk.
      const away = resting || chapter === 'hero' || chapter === 'projects' || (small && chapter !== 'probook-stage');
      setAway(away);
      if (away) return;
      // He introduces himself once. After that he only talks when petted.
      if (chapter === 'probook-stage' && !said.size && !small) {
        said.add(chapter);
        say(...COMMENTS[chapter]);
      } else settle();
    },
  };
}
