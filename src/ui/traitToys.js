/**
 * One small toy per laptop popup. Each toy fills `body`, can move the 3D object
 * through `view` (see showcase in webgl/memoryWeb.js) or `art`, talks through `say()` and calls `done()` once it has been
 * played through. It returns a cleanup function if it leaves timers running.
 */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(text, onClick, className = 'toy-btn') {
  const btn = el('button', className, text);
  btn.type = 'button';
  if (onClick) btn.addEventListener('click', onClick);
  return btn;
}

function row(...children) {
  const node = el('div', 'toy-row');
  node.append(...children);
  return node;
}

function meter() {
  const track = el('div', 'toy-meter');
  const fill = el('span');
  track.append(fill);
  return {
    node: track,
    set: (percent) => {
      fill.style.transform = `scaleX(${Math.max(0, Math.min(100, percent)) / 100})`;
    },
  };
}

function bounce(node, keyframes, duration = 600) {
  if (reduceMotion) return;
  node.animate(keyframes, { duration, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
}

/** Calls onFrame(secondsSinceLastFrame) until the returned stop() runs. */
function loop(onFrame) {
  let last = performance.now();
  let id = requestAnimationFrame(function tick(now) {
    onFrame(Math.min((now - last) / 1000, 0.05));
    last = now;
    id = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(id);
}

// 01: drag from Sargodha to Islamabad
function education({ body, art, view, say, done }) {
  const stops = [
    ['Sargodha', 'Sargodha. Home base, where it all starts.'],
    ['Fazaia Colleges', 'Fazaia Colleges. School years done.'],
    ['Air University', 'Air University, E-9 Islamabad. BSCS, first semester. Cap toss!'],
  ];
  const range = el('input', 'toy-range');
  Object.assign(range, { type: 'range', min: 0, max: 2, step: 0.05, value: 0 });
  range.setAttribute('aria-label', 'Travel from Sargodha to Islamabad');

  const labels = el('div', 'toy-stops');
  labels.append(...stops.map(([name]) => el('span', '', name)));

  let current = 0;
  const update = () => {
    const stop = Math.round(range.value);
    range.setAttribute('aria-valuetext', stops[stop][0]);
    [...labels.children].forEach((label, i) => label.classList.toggle('is-on', i === stop));
    if (stop === current) return;
    current = stop;
    say(stops[stop][1]);
    if (stop === 2) {
      view.spin();
      bounce(
        art,
        [
          { transform: 'none' },
          { transform: 'translateY(-64px)' },
          { transform: 'none' },
        ],
        1100
      );
      done();
    }
  };
  range.addEventListener('input', update);
  body.append(range, labels);
  update();
  say('Drag the slider to make the trip.');
}

// 02: change the number, switch language, run it
function code({ body, view, say, done }) {
  const languages = {
    Python: (n) => `for hour in range(1, ${n + 1}):\n    print(hour, "am, still coding")`,
    'C++': (n) => `for (int h = 1; h <= ${n}; h++)\n    cout << h << " am, still coding\\n";`,
    HTML: (n) => `<label>Night used up</label>\n<progress value="${n}" max="5"></progress>`,
  };
  let language = 'Python';
  let hours = 3;

  const source = el('pre', 'toy-code');
  const output = el('div', 'toy-output');
  const count = el('span', 'toy-count');

  const render = () => {
    source.textContent = languages[language](hours);
    count.textContent = `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    output.replaceChildren();
    tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.textContent === language)));
  };
  const tabs = Object.keys(languages).map((name) =>
    button(name, () => {
      language = name;
      render();
    })
  );
  const step = (amount, label) => {
    const btn = button(amount > 0 ? '+' : '−', () => {
      hours = Math.max(1, Math.min(5, hours + amount));
      render();
    });
    btn.setAttribute('aria-label', label);
    return btn;
  };
  const run = button(
    'Run',
    () => {
      view.spin();
      if (language === 'HTML') {
        const bar = el('progress');
        bar.max = 5;
        bar.value = hours;
        bar.setAttribute('aria-label', 'Night used up');
        output.replaceChildren(el('div', '', 'Night used up'), bar);
      } else {
        output.replaceChildren(
          ...Array.from({ length: hours }, (_, i) => el('div', '', `${i + 1} am, still coding`))
        );
      }
      say(hours === 5 ? 'Finished at 5 am. Worth it.' : 'It runs. Ship it.');
      done();
    },
    'toy-btn is-main'
  );

  body.append(row(...tabs), source, row(step(-1, 'One hour less'), count, step(1, 'One hour more'), run), output);
  render();
  say('Pick a language, set the hours, then run it.');
}

// 03: guess the film
function cinema({ body, art, view, say, done }) {
  const films = ['Se7en', 'The Godfather', 'Scarface'];
  const clues = [
    ['Two detectives follow a killer obsessed with the deadly sins.', 'Se7en'],
    ['The son who wanted no part of the family business ends up running it.', 'The Godfather'],
    ['A refugee arrives in Miami with nothing, takes everything, and loses it.', 'Scarface'],
  ];
  let round = 0;
  const clue = el('p', 'toy-clue');

  const guess = (film) => {
    if (round >= clues.length) round = 0;
    else if (film !== clues[round][1]) {
      say(`Not ${film}. Look again.`);
      bounce(art, [{ transform: 'translateX(-7px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], 260);
      return;
    } else {
      round += 1;
      view.set('clap', performance.now());
    }
    if (round === clues.length) {
      clue.textContent = 'Three for three. You can pick the next movie night.';
      say('Cut. That is a wrap.');
      done();
    } else {
      clue.textContent = clues[round][0];
      say(round === 0 ? 'Name the film.' : 'Correct. Next one.');
    }
  };
  body.append(clue, row(...films.map((film) => button(film, () => guess(film)))));
  clue.textContent = clues[0][0];
  say('Name the film.');
}

// 04: a tiny beat maker
function music({ body, art, view, say, done, audio }) {
  const rows = [
    ['Kick', [1, 0, 0, 0, 1, 0, 1, 0]],
    ['Hat', [0, 0, 1, 0, 0, 0, 1, 1]],
    ['Synth', [1, 0, 0, 1, 0, 1, 0, 0]],
  ];
  const notes = [220, 261.6, 329.6, 392, 440, 392, 329.6, 261.6];
  const grid = el('div', 'toy-beats');
  const cells = rows.map(([name, pattern]) => {
    grid.append(el('span', 'toy-beat-name', name));
    return pattern.map((on, i) => {
      const cell = button('', () => cell.setAttribute('aria-pressed', String(!isOn(cell))), 'toy-beat');
      cell.setAttribute('aria-pressed', String(Boolean(on)));
      cell.setAttribute('aria-label', `${name}, beat ${i + 1}`);
      grid.append(cell);
      return cell;
    });
  });
  const isOn = (cell) => cell.getAttribute('aria-pressed') === 'true';

  // Pressing play is asking for sound, so this skips the site's mute switch
  const hit = (track, step) => {
    const { ctx } = audio;
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    let source;
    let length = 0.2;
    if (track === 1) {
      source = ctx.createBufferSource();
      source.buffer = audio.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 7000;
      source.connect(filter).connect(gain);
      length = 0.06;
      gain.gain.setValueAtTime(0.14, now);
    } else {
      source = ctx.createOscillator();
      source.connect(gain);
      if (track === 0) {
        source.frequency.setValueAtTime(140, now);
        source.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        gain.gain.setValueAtTime(0.5, now);
      } else {
        source.type = 'triangle';
        source.frequency.value = notes[step];
        length = 0.3;
        gain.gain.setValueAtTime(0.16, now);
      }
    }
    gain.gain.exponentialRampToValueAtTime(0.001, now + length);
    source.start(now);
    source.stop(now + length);
  };

  let timer = 0;
  let step = 0;
  const tick = () => {
    cells.forEach((track, t) =>
      track.forEach((cell, i) => {
        cell.classList.toggle('is-now', i === step);
        if (i === step && isOn(cell)) {
          hit(t, step);
          if (t === 0) bounce(art, [{ transform: 'scale(1.05)' }, { transform: 'none' }], 200);
        }
      })
    );
    step = (step + 1) % 8;
  };
  const stop = () => {
    if (!timer) return;
    clearInterval(timer);
    timer = 0;
    view.hold(false);
    play.textContent = 'Play';
    cells.flat().forEach((cell) => cell.classList.remove('is-now'));
    if (audio.isPlaying) audio.fadeVolume(audio.targetVolume, 400);
  };
  const play = button(
    'Play',
    () => {
      if (timer) {
        stop();
        return;
      }
      audio.ensureContext();
      if (audio.isPlaying) audio.fadeVolume(0, 200);
      step = 0;
      tick();
      timer = setInterval(tick, 210);
      view.hold(true);
      play.textContent = 'Stop';
      say('That is yours. Keep switching beats on and off.');
      done();
    },
    'toy-btn is-main'
  );
  const clear = button('Clear', () => cells.flat().forEach((cell) => cell.setAttribute('aria-pressed', 'false')));
  body.append(grid, row(play, clear));
  say('Tap squares to build a beat, then play it.');
  return stop;
}

// 05: pull the cord fast enough to start the chainsaw
function anime({ body, art, view, say, done, audio }) {
  let revs = 0;
  let running = false;
  const gauge = meter();

  const growl = () => {
    audio.ensureContext();
    const { ctx } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55 + revs, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.3);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain).connect(audio.masterGain);
    osc.start(now);
    osc.stop(now + 0.33);
  };

  const pull = button(
    'Pull the cord',
    () => {
      revs = Math.min(100, revs + 19);
      growl();
      view.pulse(0.25);
      bounce(art, [{ transform: 'translateY(8px) rotate(-4deg)' }, { transform: 'none' }], 180);
      if (revs === 100 && !running) {
        running = true;
        view.hold(true);
        say('Engine running. Let it rip.');
        done();
      }
    },
    'toy-btn is-main is-wide'
  );
  body.append(gauge.node, pull);
  say('Pull fast. The engine cools down between pulls.');

  return loop((dt) => {
    revs = Math.max(0, revs - dt * 20);
    gauge.set(revs);
    if (running && revs === 0) {
      running = false;
      view.hold(false);
      say('It stalled. Pull again.');
    }
  });
}

// 06: get a wanted level, then lose it
function games({ body, art, view, say, done }) {
  const lines = [
    'Clean record. For now.',
    'One star. Someone saw that.',
    'Two stars. Sirens close by.',
    'Three stars. They brought a helicopter.',
    'Four stars. Maybe drop the car.',
    'Five stars. The whole city is looking for you.',
  ];
  let level = 0;
  let reachedFive = false;
  let timer = 0;

  const setLevel = (next) => {
    level = next;
    view.set('level', level);
    stars.forEach((star, i) => star.classList.toggle('is-lit', i < level));
    hide.disabled = level === 0 || Boolean(timer);
    say(lines[level]);
    if (level === 5) reachedFive = true;
  };
  const stars = lines.slice(1).map((_, i) => {
    const star = button(
      '★',
      () => {
        clearInterval(timer);
        timer = 0;
        setLevel(i + 1);
        bounce(art, [{ transform: 'scale(1.14) rotate(6deg)' }, { transform: 'none' }], 300);
      },
      'toy-star'
    );
    star.setAttribute('aria-label', `Wanted level ${i + 1}`);
    return star;
  });
  const hide = button(
    'Lie low',
    () => {
      timer = setInterval(() => {
        if (level === 1) {
          clearInterval(timer);
          timer = 0;
        }
        setLevel(level - 1);
        if (level === 0 && reachedFive) {
          say('You lost a five-star chase. Niko would be proud.');
          done();
        }
      }, 650);
      hide.disabled = true;
      say('Lights off. Stay down...');
    },
    'toy-btn is-main is-wide'
  );
  body.append(row(...stars), hide);
  setLevel(0);
  say('Tap the stars. Can you lose all five?');
  return () => clearInterval(timer);
}

// 07: hold the throttle to reach the summit
function mountains({ body, view, say, done }) {
  let position = 0.05;
  let speed = 0;
  let holding = false;
  let arrived = false;

  const throttle = button('Hold to ride', null, 'toy-btn is-main is-wide toy-hold');
  const press = (on) => {
    if (on && arrived) {
      arrived = false;
      position = 0.05;
      throttle.textContent = 'Hold to ride';
      say('Back at the bottom. Go again.');
    }
    holding = on;
    throttle.classList.toggle('is-held', on);
  };
  throttle.addEventListener('pointerdown', (e) => {
    throttle.setPointerCapture(e.pointerId);
    press(true);
  });
  ['pointerup', 'pointercancel', 'blur'].forEach((type) => throttle.addEventListener(type, () => press(false)));
  throttle.addEventListener('contextmenu', (e) => e.preventDefault());
  throttle.addEventListener('keydown', (e) => {
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) press(true);
  });
  throttle.addEventListener('keyup', () => press(false));
  body.append(throttle);
  say('Hold the throttle. Let go and you roll back.');

  return loop((dt) => {
    if (!arrived) {
      speed += (holding ? 0.34 : -0.3) * dt;
      speed = Math.max(-0.25, Math.min(0.42, speed));
      position += speed * dt;
      if (position <= 0.05) {
        position = 0.05;
        speed = Math.max(0, speed);
      }
      if (position >= 0.97) {
        position = 0.97;
        speed = 0;
        arrived = true;
        holding = false;
        throttle.classList.remove('is-held');
        throttle.textContent = 'Ride again';
        say('Summit. Best view in the whole laptop.');
        done();
      }
    }
    view.set('ride', (position - 0.05) / 0.92);
  });
}

// 08: stroke the dog, throw the ball, give a treat
function pet({ body, art, view, say, done }) {
  let joy = 10;
  let happy = false;
  let lastStroke = 0;
  const gauge = meter();

  const cheer = (amount, line) => {
    joy = Math.min(100, joy + amount);
    view.pulse(0.9);
    gauge.set(joy);
    if (joy === 100 && !happy) {
      happy = true;
      view.hold(true);
      say('Maximum good boy. You have a friend now.');
      done();
    } else if (line) {
      say(line);
    }
  };
  const float = (symbol, x, y) => {
    if (reduceMotion) return;
    const bit = el('span', 'toy-float', symbol);
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    art.append(bit);
    bit.animate(
      [
        { transform: 'translate(-50%, -50%)', opacity: 1 },
        { transform: 'translate(-50%, -75px)', opacity: 0 },
      ],
      { duration: 900, easing: 'ease-out' }
    ).onfinish = () => bit.remove();
  };
  const heartAt = (e) => {
    const box = art.getBoundingClientRect();
    float('❤', e.clientX - box.left, e.clientY - box.top);
  };
  // Listeners sit on the picture itself, which is replaced with each popup
  const dog = art.querySelector('canvas');
  dog.classList.add('is-strokable');
  dog.addEventListener('pointermove', (e) => {
    if (e.timeStamp - lastStroke < 170) return;
    lastStroke = e.timeStamp;
    heartAt(e);
    cheer(4);
  });
  dog.addEventListener('pointerdown', heartAt);

  body.append(
    gauge.node,
    row(
      button('Scratch ears', () => {
        float('❤', 84, 44);
        bounce(art, [{ transform: 'rotate(-7deg)' }, { transform: 'rotate(6deg)' }, { transform: 'none' }], 450);
        cheer(15, 'Right behind the ear. Perfect.');
      }),
      button('Throw ball', () => {
        float('🎾', 168, 60);
        bounce(art, [{ transform: 'none' }, { transform: 'translate(36px, -34px) rotate(10deg)' }, { transform: 'none' }], 650);
        cheer(20, 'Caught it. Again, again!');
      }),
      button('Treat', () => {
        float('🦴', 126, 118);
        view.spin();
        bounce(art, [{ transform: 'scale(1.1, 0.92)' }, { transform: 'none' }], 300);
        cheer(25, 'Gone in one bite.');
      })
    )
  );
  gauge.set(joy);
  say('Stroke the dog, or pick something below.');
}

// 09: pick a side and hear the other one
function debating({ body, art, view, say, done }) {
  const motions = [
    [
      'Python is the best first language.',
      'Objection. Start with C++ and you learn what the machine is really doing.',
      'Objection. Beginners who see results on day one keep going. Python gives them that.',
    ],
    [
      'Work gets better after midnight.',
      'Objection. Tired people call their bugs features. Sleep, then ship.',
      'Objection. No messages, no noise, no meetings. That is the best room to think in.',
    ],
    [
      'The book always beats the film.',
      'Objection. One name: The Godfather.',
      'Objection. A film gets three hours. A book gets inside every head in the room.',
    ],
  ];
  let round = 0;
  const motion = el('p', 'toy-clue');
  const argue = (side) => {
    say(motions[round][side]);
    view.pulse(1.4);
    bounce(art, [{ transform: 'rotate(-8deg) scale(1.08)' }, { transform: 'none' }], 350);
    choices.hidden = true;
    next.hidden = false;
    next.textContent = round === motions.length - 1 ? 'Debate again' : 'Next motion';
    next.focus({ preventScroll: true });
    if (round === motions.length - 1) done();
  };
  const agree = button('I agree', () => argue(1));
  const choices = row(agree, button('I disagree', () => argue(2)));
  const next = button(
    'Next motion',
    () => {
      round = (round + 1) % motions.length;
      show();
      agree.focus({ preventScroll: true });
    },
    'toy-btn is-main is-wide'
  );
  const show = () => {
    motion.textContent = motions[round][0];
    choices.hidden = false;
    next.hidden = true;
    say('Pick a side. I take the other one.');
  };
  body.append(motion, choices, next);
  show();

  // The microphone leans towards whoever is talking
  const watch = (e) => {
    const box = art.getBoundingClientRect();
    view.look((e.clientX - box.left) / box.width - 0.5, (e.clientY - box.top) / box.height - 0.5);
  };
  window.addEventListener('pointermove', watch);
  return () => window.removeEventListener('pointermove', watch);
}

export const TRAIT_TOYS = { education, code, cinema, music, anime, games, mountains, pet, debating };
