/** Full-screen chapter menu. */
export function initMenu() {
  const menu = document.getElementById('hud-command-menu');
  const toggle = document.getElementById('hud-menu-toggle');
  const close = document.getElementById('hud-menu-close');

  const setOpen = (open) => {
    if (open !== menu.classList.contains('is-hidden')) return;
    menu.classList.toggle('is-hidden', !open);
    menu.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('orbit-locked', open);
    document.querySelector('main').inert = open;
    (open ? close : toggle).focus({ preventScroll: true });
  };

  toggle.addEventListener('click', () => setOpen(true));
  close.addEventListener('click', () => setOpen(false));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('[data-menu-link], [data-replay-intro]')) setOpen(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
}

/** Contact form, delivered by Web3Forms. */
export function initContactForm() {
  const targetEmail = 'yalishshah28@gmail.com';
  const form = document.getElementById('contact-me-form');
  const statusEl = document.getElementById('contact-form-status');
  const submitBtn = form?.querySelector('button[type="submit"]');
  if (!form) return;

  const WEB3FORMS_KEY = 'b62588a9-65aa-4c1e-b28e-c8b7d9686b39';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = (document.getElementById('contact-name')?.value || '').trim();
    const email = (document.getElementById('contact-email')?.value || '').trim();
    const message = (document.getElementById('contact-message')?.value || '').trim();

    if (!name || !email || !message) {
      if (statusEl) statusEl.textContent = 'Please fill out all fields.';
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (statusEl) statusEl.textContent = 'Sending message...';

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Portfolio Contact from ${name}`,
          from_name: name,
          email,
          replyto: email,
          message,
          to: targetEmail,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        if (statusEl) statusEl.textContent = 'Message sent! I will get back to you soon.';
        form.reset();
      } else {
        if (statusEl) statusEl.textContent = data?.message || 'That did not send. Please email me instead.';
      }
    } catch {
      if (statusEl) statusEl.textContent = 'You seem to be offline. Please try again.';
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
