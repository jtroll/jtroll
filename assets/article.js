/* ===== Share button =====
   Uses the native Web Share API when available (mobile, most modern
   browsers), and falls back to copying the URL to the clipboard. */
(function() {
  var btn = document.querySelector('[data-share]');
  if (!btn) return;
  var label = btn.querySelector('.share-btn-label');
  var defaultLabel = label ? label.textContent : '';

  btn.addEventListener('click', async function() {
    var url = window.location.origin + window.location.pathname;
    var title = document.title;

    if (navigator.share) {
      try {
        await navigator.share({ title: title, url: url });
        return;
      } catch (e) { if (e.name === 'AbortError') return; }
    }

    try {
      await navigator.clipboard.writeText(url);
      if (label) label.textContent = 'Link copied';
      btn.classList.add('is-copied');
      setTimeout(function() {
        if (label) label.textContent = defaultLabel;
        btn.classList.remove('is-copied');
      }, 1800);
    } catch (e) {
      window.prompt('Copy this link:', url);
    }
  });
})();

/* ===== Reading progress bar =====
   Tracks scroll progress through the article body. We measure
   against the <article> element so the bar reaches 100% as you
   finish the body, not the bottom of the footer. */
(function() {
  var bar = document.getElementById('reading-progress-bar');
  var article = document.querySelector('article.article');
  if (!bar || !article) return;
  var raf = null;
  function update() {
    raf = null;
    var rect = article.getBoundingClientRect();
    var total = rect.height - window.innerHeight;
    // How much of the article have we scrolled past?
    var scrolled = -rect.top;
    var pct = total > 0 ? Math.max(0, Math.min(1, scrolled / total)) : 0;
    bar.style.width = (pct * 100).toFixed(2) + '%';
  }
  function schedule() { if (raf == null) raf = requestAnimationFrame(update); }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  update();
})();

/* ===== Console easter egg ===== */
(function() {
  if (window.__jt_greeted) return; window.__jt_greeted = true;
  var paper = '#FAF8F5', ink = '#001C2F', red = '#D1293D', mute = '#5C6B77';
  try {
    console.log('%c Hi.%c If you\'re peeking under the hood — welcome.', 'color:' + red + ';font-weight:700;', 'color:' + ink + ';');
    console.log('%c Hand- and Claude-coded in the SF Bay Area. Say hello at jt@jtroll.com.', 'color:' + mute + ';font-style:italic;');
  } catch (e) {}
})();
