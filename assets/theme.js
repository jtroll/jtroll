(() => {
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'jt-appearance';
  const modes = ['system', 'light', 'dark'];
  let choice = 'system';
  try { choice = localStorage.getItem(key) || choice; } catch {}
  if (!modes.includes(choice)) choice = 'system';
  const base = new URL('../', document.currentScript.src);
  function apply() {
    const dark = choice === 'dark' || (choice === 'system' && system.matches);
    root.dataset.preference = choice;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.style.colorScheme = root.dataset.theme;
    document.querySelector('meta[name="theme-color"]').content = dark ? '#15191D' : '#F8F9FA';
    document.querySelector('#site-favicon').href = new URL(dark ? 'favicon-dark.svg' : 'favicon-light.svg', base);
  }
  apply();
  system.addEventListener('change', apply);
  addEventListener('DOMContentLoaded', () => {
    const control = document.querySelector('#appearance');
    const next = () => modes[(modes.indexOf(choice) + 1) % modes.length];
    function label() {
      control.title = `Appearance: ${choice}. Switch to ${next()}.`;
      control.setAttribute('aria-label', control.title);
    }
    label();
    control.addEventListener('click', () => {
      choice = next();
      try { localStorage.setItem(key, choice); } catch {}
      apply();
      label();
    });
  });
})();
