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
    this.bindEvents();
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

    const bubble = document.createElement('div');
    bubble.className = 'nokia-msg is-outgoing';
    bubble.innerHTML = `
      <div class="nokia-msg-meta">${this.escapeHtml(sender.toUpperCase())} · NOW</div>
      <div class="nokia-msg-body">${this.escapeHtml(text)}</div>
    `;
    this.messagesEl?.appendChild(bubble);

    if (this.msgInput) this.msgInput.value = '';
    if (this.statusEl) this.statusEl.textContent = 'MSG LOGGED ON LIBERTY NET';
    if (this.messagesEl) this.messagesEl.scrollTop = this.messagesEl.scrollHeight;

    // Auto-reply from Syed Yalish Hussain
    window.setTimeout(() => {
      if (!this.isOpen) return;
      this.playNokiaTone(1560, 0.07);
      const reply = document.createElement('div');
      reply.className = 'nokia-msg is-incoming';
      reply.innerHTML = `
        <div class="nokia-msg-meta">YALISH · AUTO</div>
        <div class="nokia-msg-body">Got it, ${this.escapeHtml(sender)}. Catch me awake late night at Air Uni E-9 or drop your socials next.</div>
      `;
      this.messagesEl?.appendChild(reply);
      if (this.messagesEl) this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    }, 650);
  }

  escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
