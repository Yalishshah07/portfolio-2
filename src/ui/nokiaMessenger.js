/**
 * Green Nokia E72 Messenger Modal ("CONTACT ME")
 * Classic backlit green Nokia LCD interface with interactive message thread,
 * nostalgic Web Audio API keypad/message beeps, and softkey controls.
 */
export class NokiaMessenger {
  constructor() {
    this.overlay = document.getElementById('nokia-modal-overlay');
    this.phoneEl = document.getElementById('nokia-device-frame');
    this.messagesEl = document.getElementById('nokia-chat-log');
    this.nameInput = document.getElementById('nokia-sender-input');
    this.msgInput = document.getElementById('nokia-msg-input');
    this.sendBtn = document.getElementById('nokia-send-btn');
    this.clearBtn = document.getElementById('nokia-clear-btn');
    this.closeBtn = document.getElementById('nokia-close-btn');
    this.statusEl = document.getElementById('nokia-status-line');

    if (!this.overlay) return;

    this.isOpen = false;
    this.audioCtx = null;
    this.storageKey = 'yalish:nokia_messages';
    this.web3FormsKey = 'b62588a9-65aa-4c1e-b28e-c8b7d9686b39';
    this.messages = [];
    this.loadSavedMessages();
    this.bindEvents();
  }

  loadSavedMessages() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed) && parsed.length > 0) {
        this.messages = parsed;
        parsed.forEach((msg) => this.appendMessageBubble(msg));
      }
    } catch {
      this.messages = [];
    }
  }

  saveMessages() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.messages.slice(-100)));
    } catch {
      // Ignore storage errors (e.g. private browsing quota)
    }
  }

  appendMessageBubble({ sender, text, timeLabel, incoming }) {
    if (!this.messagesEl) return;
    const bubble = document.createElement('div');
    bubble.className = `nokia-msg ${incoming ? 'is-incoming' : 'is-outgoing'}`;
    bubble.innerHTML = `
      <div class="nokia-msg-meta">${this.escapeHtml(sender)} · ${this.escapeHtml(timeLabel)}</div>
      <div class="nokia-msg-body">${this.escapeHtml(text)}</div>
    `;
    this.messagesEl.appendChild(bubble);
    this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
  }

  formatNow() {
    try {
      return new Intl.DateTimeFormat('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        month: 'short',
        day: 'numeric',
      }).format(new Date()).toUpperCase();
    } catch {
      return 'SAVED';
    }
  }

  playNokiaTone(freq = 1240, duration = 0.055) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();

      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // Ignore if audio is blocked
    }
  }

  playMessageChime() {
    this.playNokiaTone(1318, 0.07);
    window.setTimeout(() => this.playNokiaTone(1760, 0.09), 85);
  }

  bindEvents() {
    this.closeBtn?.addEventListener('click', () => {
      this.playNokiaTone(880, 0.05);
      this.close();
    });

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.isOpen) {
        this.close();
      }
    });

    this.sendBtn?.addEventListener('click', () => this.sendMessage());
    this.msgInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      } else {
        this.playNokiaTone(1100 + Math.random() * 200, 0.025);
      }
    });

    this.clearBtn?.addEventListener('click', () => {
      this.playNokiaTone(740, 0.05);
      if (this.msgInput) this.msgInput.value = '';
      if (this.statusEl) this.statusEl.textContent = 'DRAFT CLEARED';
    });
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.playMessageChime();

    this.overlay.classList.remove('is-hidden');
    this.overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('orbit-locked');

    if (this.phoneEl) {
      this.phoneEl.classList.remove('is-entering');
      void this.phoneEl.offsetWidth;
      this.phoneEl.classList.add('is-entering');
    }

    window.setTimeout(() => this.msgInput?.focus(), 220);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.overlay.classList.add('is-hidden');
    this.overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('orbit-locked');
  }

  sendMessage() {
    const sender = (this.nameInput?.value || '').trim() || 'VISITOR';
    const text = (this.msgInput?.value || '').trim();
    if (!text) {
      this.playNokiaTone(520, 0.08);
      if (this.statusEl) this.statusEl.textContent = 'TYPE A MESSAGE FIRST!';
      return;
    }

    this.playMessageChime();

    const outgoing = {
      sender: sender.toUpperCase(),
      text,
      timeLabel: this.formatNow(),
      incoming: false,
    };
    this.messages.push(outgoing);
    this.saveMessages();
    this.appendMessageBubble(outgoing);

    if (this.msgInput) this.msgInput.value = '';
    if (this.statusEl) this.statusEl.textContent = 'SENDING TO YALISH...';

    // Forward message to Yalish's inbox via Web3Forms
    this.sendToInbox(sender, text).then((delivered) => {
      if (this.statusEl) {
        this.statusEl.textContent = delivered
          ? `DELIVERED (${this.messages.filter((m) => !m.incoming).length} IN INBOX)`
          : 'SAVED LOCALLY (RETRY LATER)';
      }
    });

    // Auto-reply from Syed Yalish Hussain
    window.setTimeout(() => {
      if (!this.isOpen) return;
      this.playNokiaTone(1560, 0.07);
      const reply = {
        sender: 'YALISH',
        text: `Got it, ${sender}. Catch me awake late night at Air Uni E-9 or drop your socials next.`,
        timeLabel: 'AUTO',
        incoming: true,
      };
      this.messages.push(reply);
      this.saveMessages();
      this.appendMessageBubble(reply);
    }, 650);
  }

  async sendToInbox(sender, text) {
    if (!this.web3FormsKey) return false;
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: this.web3FormsKey,
          subject: `Nokia E72 Message from ${sender}`,
          from_name: sender,
          message: text,
          source: 'Portfolio Nokia E72 Messenger',
        }),
      });
      const data = await res.json();
      return Boolean(res.ok && data?.success);
    } catch {
      return false;
    }
  }

  escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
