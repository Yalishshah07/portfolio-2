/**
 * Playable Toothless demo. Every reply is scripted, so there is no API key and
 * nothing leaves the page. XP values match the real app: 10 for a check that
 * finds a bug, 15 for a clean one.
 */
const FRAMES = { idle: 5, thinking: 4, happy: 4, silly: 5, angry: 4, sleep: 5 };
const SPEED = { idle: 1.4, thinking: 1.3, happy: 0.9, silly: 1.3, angry: 0.8, sleep: 2.4 };
const THINKING_MS = 1100;
const SLEEP_AFTER_MS = 25000;

const SNIPPETS = {
  python: {
    lines: [
      'def average(scores):',
      '    total = 0',
      '    for score in scores:',
      '        total += score',
      '        return total / len(scores)',
      '',
      'print(average([80, 90, 100]))',
    ],
    bugLine: 5,
    fixedLine: '    return total / len(scores)',
    issue: 'This returns during the first loop.',
    nudge: 'How many scores get added before line 5 runs?',
    found: 'Rawr? Your average comes out far too low. Look closely at line 5.',
    hint: 'Psst... is line 5 inside the loop or after it? Python only looks at the spaces.',
    quiz: 'Quick one: once this is fixed, what happens if you call average([])?',
  },
  cpp: {
    lines: [
      'char operation;',
      'cin >> operation;',
      's',
      "if (operation == '+') {",
      '    cout << add(first, second);',
      '}',
    ],
    bugLine: 3,
    fixedLine: '',
    issue: 'Identifier "s" is undefined.',
    nudge: 'Does line 3 do anything?',
    found: 'Tilts head... a stray letter snuck in right before your if statement.',
    hint: 'Psst... read your code out loud, one line at a time. Which line makes no sense?',
    quiz: "Quick one: why does '+' need single quotes here instead of double quotes?",
  },
};

const TOKEN = /("[^"]*"|'[^']*')|\b(def|for|in|return|if|char|print|cout|cin|len)\b|\b(\d+)\b/g;

function appendHighlighted(parent, text) {
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    parent.append(text.slice(last, match.index));
    const span = document.createElement('span');
    span.className = match[1] ? 'tok-string' : match[2] ? 'tok-keyword' : 'tok-number';
    span.textContent = match[0];
    parent.append(span);
    last = match.index + match[0].length;
  }
  parent.append(text.slice(last));
}

export function initToothlessDemo() {
  const root = document.getElementById('toothless-demo');
  if (!root) return;

  const codeEl = root.querySelector('[data-demo-code]');
  const replyEl = root.querySelector('[data-demo-reply]');
  const xpEl = root.querySelector('[data-demo-xp]');
  const dragonBtn = root.querySelector('[data-demo-dragon]');
  const spriteEl = root.querySelector('[data-demo-sprite]');
  const fixBtn = root.querySelector('[data-demo-fix]');
  const actionBtns = [...root.querySelectorAll('[data-demo-action]')];
  const fileBtns = [...root.querySelectorAll('[data-demo-file]')];
  const themeBtns = [...root.querySelectorAll('[data-demo-theme]')];

  let file = 'python';
  let theme = 'night';
  let mood = 'idle';
  let fixed = false;
  let showIssue = false;
  let xp = 0;
  let pets = 0;
  let replyTimer = 0;
  let sleepTimer = 0;

  const renderMood = () => {
    spriteEl.style.backgroundImage = `url("assets/projects/toothless/sprites/${theme}/${mood}.webp")`;
    spriteEl.style.setProperty('--frames', FRAMES[mood]);
    spriteEl.style.setProperty('--speed', `${SPEED[mood]}s`);
  };

  const say = (text, nextMood) => {
    replyEl.textContent = text;
    mood = nextMood;
    renderMood();
    clearTimeout(sleepTimer);
    if (nextMood !== 'sleep') {
      sleepTimer = setTimeout(
        () => say('Zzz... curled up to save your CPU. Tap me to wake me up.', 'sleep'),
        SLEEP_AFTER_MS
      );
    }
  };

  const renderCode = () => {
    const snippet = SNIPPETS[file];
    codeEl.replaceChildren(
      ...snippet.lines.map((line, i) => {
        const isBug = i + 1 === snippet.bugLine;
        const li = document.createElement('li');
        const text = document.createElement('code');
        appendHighlighted(text, isBug && fixed ? snippet.fixedLine : line);
        li.append(text);
        if (isBug && showIssue) {
          li.classList.add('has-issue');
          const note = document.createElement('span');
          note.className = 'demo-issue';
          note.textContent = `${snippet.issue} Hint: ${snippet.nudge}`;
          li.append(note);
        }
        return li;
      })
    );
    fixBtn.hidden = !showIssue;
    fixBtn.textContent = `Fix line ${snippet.bugLine}`;
  };

  const setBusy = (busy) => {
    actionBtns.forEach((btn) => {
      btn.disabled = busy;
    });
  };

  const cancelReply = () => {
    clearTimeout(replyTimer);
    setBusy(false);
  };

  const addXp = (amount) => {
    xp += amount;
    xpEl.textContent = `${xp} XP`;
  };

  const run = (action) => {
    const snippet = SNIPPETS[file];
    setBusy(true);
    say('Sniffing your code...', 'thinking');
    replyTimer = setTimeout(() => {
      setBusy(false);
      if (action === 'quiz') {
        say(snippet.quiz, 'silly');
      } else if (fixed) {
        say(action === 'check' ? 'No bugs! +15 XP. Happy dragon noises!' : 'No hint needed. This one is clean!', 'happy');
      } else if (action === 'hint') {
        say(snippet.hint, 'silly');
      } else {
        showIssue = true;
        renderCode();
        say(`${snippet.found} +10 XP.`, 'angry');
      }
      addXp(action === 'check' && fixed ? 15 : 10);
    }, THINKING_MS);
  };

  const openFile = (name) => {
    cancelReply();
    file = name;
    fixed = false;
    showIssue = false;
    fileBtns.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.demoFile === name)));
    renderCode();
    say('New file! There is a bug in here. Ask me to check it.', 'idle');
  };

  actionBtns.forEach((btn) => btn.addEventListener('click', () => run(btn.dataset.demoAction)));
  fileBtns.forEach((btn) => btn.addEventListener('click', () => openFile(btn.dataset.demoFile)));

  themeBtns.forEach((btn) =>
    btn.addEventListener('click', () => {
      theme = btn.dataset.demoTheme;
      themeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      renderMood();
    })
  );

  fixBtn.addEventListener('click', () => {
    cancelReply();
    fixed = true;
    showIssue = false;
    renderCode();
    say('Ooh, you changed it. Check your code again!', 'idle');
    actionBtns[0].focus({ preventScroll: true });
  });

  dragonBtn.addEventListener('click', () => {
    cancelReply();
    if (mood === 'sleep') {
      say('I was not sleeping. Show me some code!', 'idle');
      return;
    }
    const reactions = [
      ['Purrrr. Again!', 'happy'],
      ['Hehe, that tickles.', 'silly'],
      ['Hey! Less petting, more debugging.', 'angry'],
    ];
    say(...reactions[pets++ % reactions.length]);
  });

  renderCode();
  say('There is a bug in this file. Ask me to check it.', 'idle');
}
