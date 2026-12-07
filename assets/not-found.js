/* Show the actual path the visitor tried — so we acknowledge the mistake
   rather than waving it away. Clipped to a sensible length. */
(function() {
  var el = document.getElementById('addr-path');
  if (!el) return;
  var p = (window.location.pathname || '/') + (window.location.search || '');
  if (p.length > 56) p = p.slice(0, 53) + '…';
  el.textContent = 'jtroll.com' + p;
})();

/* ===== Console easter egg — mirrors index.html ===== */
(function() {
  if (window.__jt_greeted) return; window.__jt_greeted = true;
  var ink = '#001C2F', red = '#D1293D', mute = '#5C6B77';
  try {
    console.log('%c 404.%c But hi.', 'color:' + red + ';font-weight:700;', 'color:' + ink + ';');
    console.log('%c Wrong door, right neighborhood. Try the homepage, or say hello at jt@jtroll.com.', 'color:' + mute + ';font-style:italic;');
  } catch (e) {}
})();
