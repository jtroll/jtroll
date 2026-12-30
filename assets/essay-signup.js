(() => {
  const box = document.querySelector('.essay-signup');
  if (!box) return;
  const service = box.dataset.service;
  const form = box.querySelector('form');
  const notice = box.querySelector('[role=status]');
  const intro = box.querySelector('[data-intro]');
  const invite = document.querySelector('.essay-invite');
  const preview = box.hasAttribute('data-preview');
  const prefix = preview ? 'jt:preview:essay-invite:' : 'jt:essay-invite:';
  const cooldownKey = prefix + 'until';
  const sessionKey = prefix + 'shown';
  if (preview && new URLSearchParams(location.search).has('reset')) {
    try { localStorage.removeItem(cooldownKey); sessionStorage.removeItem(sessionKey); } catch {}
  }
  const day = 86400000;
  const thankYou = preview ? 'Preview only — no email was sent. In the live version, check your inbox to confirm.' : 'If you’re new here, confirm your email to get the next essay. Already subscribed? You’re all set.';
  let pending = false;
  let suppressInvite = () => {};
  let enableInvite = () => {};

  function read(storage, key) {
    try { return window[storage].getItem(key); } catch { return null; }
  }
  function write(storage, key, value) {
    try { window[storage].setItem(key, String(value)); } catch { /* Storage may be disabled. */ }
  }

  if (invite) {
    const body = document.querySelector('.article-body');
    const close = invite.querySelector('.essay-invite-close');
    const link = invite.querySelector('.essay-invite-link');
    const started = Date.now();
    let available = false, seen = false, stopped = !body ||
      Number(read('localStorage', cooldownKey)) > started ||
      !!read('sessionStorage', sessionKey);
    let scrolled = false, raf = null, hideTimer = null;
    const root = document.documentElement;
    const mobile = matchMedia('(max-width: 760px), (max-width: 1320px) and (pointer: coarse)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    root.classList.add('has-essay-invite-ui');

    function syncDock() {
      const active = mobile.matches && !invite.hidden && invite.classList.contains('is-visible');
      const height = active ? invite.offsetHeight : 0;
      root.style.setProperty('--essay-invite-lift', Math.max(0, height - 8) + 'px');
      const viewport = window.visualViewport;
      const keyboard = active && invite.contains(document.activeElement) && viewport
        ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
      root.style.setProperty('--essay-invite-keyboard', keyboard + 'px');
    }

    function show() {
      if (invite.classList.contains('is-visible')) { syncDock(); return; }
      clearTimeout(hideTimer);
      hideTimer = null;
      invite.hidden = false;
      invite.inert = false;
      invite.removeAttribute('aria-hidden');
      // Establish the offscreen starting pose before transitioning both surfaces.
      if (mobile.matches) invite.getBoundingClientRect();
      invite.classList.add('is-visible');
      syncDock();
    }

    function hide() {
      if (invite.hidden || !invite.classList.contains('is-visible')) return;
      if (invite.contains(document.activeElement)) document.activeElement.blur();
      invite.classList.remove('is-visible');
      invite.inert = true;
      invite.setAttribute('aria-hidden', 'true');
      syncDock();
      clearTimeout(hideTimer);
      if (mobile.matches && !reduced.matches) {
        hideTimer = setTimeout(() => { invite.hidden = true; hideTimer = null; }, 340);
      } else invite.hidden = true;
    }
    suppressInvite = function() { stopped = true; hide(); };
    function dismiss() {
      write('localStorage', cooldownKey, Math.max(Number(read('localStorage', cooldownKey)) || 0, Date.now() + 30 * day));
      suppressInvite();
    }
    close.addEventListener('click', dismiss);
    link.addEventListener('click', () => {
      suppressInvite();
      box.tabIndex = -1;
      box.focus({ preventScroll: true });
    });
    invite.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
    });

    function update() {
      raf = null;
      if (!available || stopped || !scrolled || document.visibilityState === 'hidden') return;
      const viewport = window.innerHeight;
      const interacting = invite.contains(document.activeElement);
      if (viewport <= 450 && !interacting) { hide(); return; }
      const bounds = body.getBoundingClientRect();
      const end = box.getBoundingClientRect();
      // Stop for this visit once the permanent signup is about to enter view.
      if (end.top <= viewport + 24 && !interacting) { suppressInvite(); return; }
      const progress = (viewport * 0.5 - bounds.top) / Math.max(1, bounds.height);
      const selection = window.getSelection();
      const selecting = (selection?.isCollapsed === false && body.contains(selection.anchorNode)) ||
        body.classList.contains('is-picking') ||
        document.querySelector('dialog[open], .selection-actions:not([hidden])');
      if (selecting || (!interacting && (progress < 0.5 || Date.now() - started < 10000))) {
        hide();
        return;
      }
      if (!seen) {
        seen = true;
        write('sessionStorage', sessionKey, '1');
      }
      show();
    }
    function schedule() {
      if (raf === null) raf = requestAnimationFrame(update);
    }
    enableInvite = () => {
      if (stopped) return;
      available = true;
      window.addEventListener('scroll', () => { scrolled = true; schedule(); }, { passive: true });
      window.addEventListener('resize', () => { syncDock(); schedule(); }, { passive: true });
      window.visualViewport?.addEventListener('resize', syncDock, { passive: true });
      window.visualViewport?.addEventListener('scroll', syncDock, { passive: true });
      invite.addEventListener('focusin', syncDock);
      invite.addEventListener('focusout', () => requestAnimationFrame(syncDock));
      mobile.addEventListener('change', syncDock);
      if (window.ResizeObserver) new ResizeObserver(syncDock).observe(invite);
      document.addEventListener('selectionchange', schedule);
      document.addEventListener('visibilitychange', schedule);
      window.addEventListener('storage', event => {
        if (event.key === cooldownKey && Number(event.newValue) > Date.now()) suppressInvite();
      });
      const observer = new MutationObserver(schedule);
      document.querySelectorAll('dialog, .selection-actions, .article-body').forEach(el =>
        observer.observe(el, { attributes: true, attributeFilter: ['open', 'hidden', 'class'] }));
      setTimeout(schedule, Math.max(0, 10000 - (Date.now() - started)));
    };
  }

  async function setup() {
    if (!preview) {
      const state = await fetch(service + '/status', { credentials: 'omit' });
      if (!state.ok || !(await state.json()).email) return;
    }
    box.querySelectorAll('[data-rss]').forEach(el => el.hidden = true);
    intro.hidden = false;
    form.hidden = false;
    const link = document.querySelector('[data-news]');
    if (link) link.textContent = 'Subscribe';
    enableInvite();
  }

  function finishInline() {
    form.reset();
    form.hidden = true;
    intro.hidden = true;
    box.querySelector('h2').textContent = 'Check your inbox.';
    notice.textContent = thankYou;
  }

  function bindSignup(target, status, isInvite) {
    target.addEventListener('submit', async event => {
      event.preventDefault();
      if (pending) return;
      pending = true;
      const submit = target.querySelector('button');
      submit.disabled = true;
      status.textContent = 'Sending…';
      try {
        const response = preview ? { ok: true, json: async () => ({ ok: true }) } : await fetch(service + '/subscribe', {
          method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(target))), signal: AbortSignal.timeout(15000)
        });
        const data = await response.json();
        if (response.ok && data.ok) {
          write('localStorage', cooldownKey, Date.now() + 365 * day);
          finishInline();
          if (isInvite) {
            target.reset();
            target.hidden = true;
            invite.classList.add('is-complete');
            invite.querySelector('.essay-invite-copy').hidden = true;
            invite.querySelector('.essay-invite-link').hidden = true;
            invite.querySelector('h2').textContent = 'Check your inbox.';
            status.textContent = thankYou;
          } else suppressInvite();
          // Only move focus in response to this form submission, not on reveal.
          if (!isInvite || !invite.hidden) {
            status.tabIndex = -1;
            status.focus({ preventScroll: true });
          }
        } else status.textContent = data.error || 'Please try again later.';
      } catch {
        status.textContent = 'Couldn’t confirm your signup. Please try again.';
      } finally {
        pending = false;
        submit.disabled = false;
      }
    });
  }
  bindSignup(form, notice, false);
  if (invite) bindSignup(invite.querySelector('form'), invite.querySelector('[role=status]'), true);
  setup().catch(() => {}); // Keep RSS available even if the mail service is offline.
})();
