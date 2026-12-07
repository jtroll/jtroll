(() => {
  const credits = document.querySelector('.footer .credits');
  const toggle = credits.querySelector('summary');
  let preview = false;

  // A pointer can preview the credits or click to keep them open.
  credits.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !credits.open) {
      preview = true;
      credits.open = true;
    }
  });
  credits.addEventListener('pointerleave', () => {
    if (preview && !credits.contains(document.activeElement)) close();
  });
  toggle.addEventListener('click', event => {
    if (preview) {
      event.preventDefault();
      preview = false;
    }
  });
  function close() {
    preview = false;
    credits.open = false;
  }
  document.addEventListener('click', event => {
    if (!credits.contains(event.target)) close();
  });
  credits.addEventListener('focusout', event => {
    if (!credits.contains(event.relatedTarget)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && credits.open) {
      if (credits.contains(document.activeElement)) toggle.focus();
      close();
    }
  });
})();
