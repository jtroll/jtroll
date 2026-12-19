(() => {
  const box = document.querySelector('.essay-signup');
  if (!box) return;
  const service = box.dataset.service;
  const form = box.querySelector('form');
  const notice = box.querySelector('[role=status]');
  const intro = box.querySelector('[data-intro]');

  async function setup() {
    const state = await fetch(service + '/status', { credentials: 'omit' });
    if (!state.ok || !(await state.json()).email) return;
    box.querySelectorAll('[data-rss]').forEach(el => el.hidden = true);
    intro.hidden = false;
    form.hidden = false;
    const link = document.querySelector('[data-news]');
    if (link) link.textContent = 'Subscribe';
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (form.querySelector('button').disabled) return;
    const submit = form.querySelector('button');
    submit.disabled = true;
    notice.textContent = 'Sending…';
    try {
      const response = await fetch(service + '/subscribe', {
        method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))), signal: AbortSignal.timeout(15000)
      });
      const data = await response.json();
      if (response.ok && data.ok) {
        form.reset();
        form.hidden = true;
        intro.hidden = true;
        box.querySelector('h2').textContent = 'Check your inbox.';
        notice.textContent = 'If you’re new here, confirm your email to get the next essay. Already subscribed? You’re all set.';
        notice.tabIndex = -1;
        notice.focus();
      } else notice.textContent = data.error || 'Please try again later.';
    } catch {
      notice.textContent = 'Couldn’t confirm your signup. Please try again.';
    } finally { submit.disabled = false; }
  });
  setup().catch(() => {}); // Keep RSS available even if the mail service is offline.
})();
