/* Shared by the home photo grid and every essay. Keep the published
   article HTML unchanged so feeds and saved highlight offsets stay intact. */
(function () {
  const viewer = document.getElementById('photo-lightbox');
  if (!viewer || !viewer.showModal) return;

  const article = document.querySelector('article.article');
  const images = article
    ? article.querySelectorAll('.article-hero img, .article-body img')
    : document.querySelectorAll('[data-photo] img');
  const items = [];
  for (const image of images) {
    if (image.closest('button, a[download], [hidden], [aria-hidden="true"], [data-no-zoom]') || image.useMap) continue;
    const link = image.closest('a[href]');
    // Only take over links that open the image itself or a larger copy.
    if (link && (link.textContent.trim() || link.querySelectorAll('img').length !== 1 ||
        (link.href !== image.src && !/\.(avif|gif|jpe?g|png|svg|webp)$/i.test(link.pathname)))) continue;

    const trigger = link || image.closest('[data-photo]') || image;
    const figure = image.closest('figure');
    const caption = figure && figure.querySelector('figcaption');
    const label = image.dataset.caption || figure?.dataset.caption ||
      caption?.innerText.trim().replace(/\s+/g, ' ') || image.alt;
    items.push({ image, trigger, label, full: link && link.href !== image.src ? link.href : null });
  }
  if (!items.length) return;

  const media = viewer.querySelector('.lightbox-media');
  const count = viewer.querySelector('.lightbox-count');
  const label = viewer.querySelector('.lightbox-label');
  const closeButton = viewer.querySelector('.lightbox-close');
  const prev = viewer.querySelector('.lightbox-btn--prev');
  const next = viewer.querySelector('.lightbox-btn--next');
  const single = items.length === 1;
  prev.hidden = next.hidden = count.hidden = single;
  viewer.classList.toggle('is-article', !!article);
  viewer.classList.toggle('is-single', single);
  let index, opener;

  function show(i) {
    index = (i + items.length) % items.length;
    const item = items[index];
    const image = item.image;
    const large = new Image();
    large.id = 'lightbox-image';
    large.className = 'lightbox-image';
    large.alt = image.alt;
    // Keep explicit aspect corrections, e.g. non-square pixels in DOS games.
    const style = getComputedStyle(image);
    if (article && style.objectFit === 'fill' && style.aspectRatio && !style.aspectRatio.includes('auto')) {
      large.style.aspectRatio = style.aspectRatio;
      large.style.objectFit = 'fill';
    }

    // Let the browser resolve picture sources, including reduced-motion
    // stills, even when a lazy image further down the essay hasn't loaded.
    const picture = image.closest('picture');
    media.replaceChildren();
    if (picture && !item.full) {
      for (const source of picture.querySelectorAll('source')) {
        const copy = source.cloneNode(false);
        copy.removeAttribute('id');
        copy.sizes = '100vw';
        media.append(copy);
      }
    }
    media.append(large);
    if (!item.full && image.srcset) {
      large.sizes = '100vw';
      large.srcset = image.srcset;
    }
    large.src = item.full || image.src;
    const number = n => String(n).padStart(2, '0');
    count.textContent = number(index + 1) + ' / ' + number(items.length);
    label.textContent = item.label;
  }

  function open(i) {
    if (viewer.open) return;
    opener = items[i].trigger;
    show(i);
    viewer.showModal();
    // Commit the transparent starting state before the scale and fade.
    viewer.getBoundingClientRect();
    viewer.classList.add('is-open');
    closeButton.focus({ preventScroll: true });
  }

  async function close() {
    if (!viewer.classList.contains('is-open')) return;
    viewer.classList.remove('is-open');
    // Keep the page inert through the fade. Reduced motion closes immediately.
    await Promise.allSettled(viewer.getAnimations().map(animation => animation.finished));
    viewer.close();
    media.replaceChildren();
    opener.focus({ preventScroll: true });
  }

  items.forEach(({ image, trigger }, i) => {
    image.classList.add('zoomable');
    trigger.tabIndex = 0;
    trigger.setAttribute('role', 'button');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', viewer.id);
    if (!trigger.hasAttribute('aria-label')) {
      trigger.setAttribute('aria-label', image.alt ? 'Enlarge image: ' + image.alt : 'Enlarge image');
    }
    trigger.addEventListener('click', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          image.closest('.is-picking')) return;
      event.preventDefault();
      open(i);
    });
    trigger.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.repeat) return;
      event.preventDefault();
      open(i);
    });
  });

  // Follow one finger inside the open viewer. Leave scrolling, pinch zoom
  // and panning a magnified page to the browser.
  if (!single) {
    const figure = viewer.querySelector('.lightbox-figure');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const zoomed = () => window.visualViewport?.scale > 1.01;
    let start, slide;

    function resetSwipe() {
      start = null;
      slide?.cancel();
      figure.style.translate = '';
    }

    viewer.addEventListener('touchstart', event => {
      resetSwipe();
      if (event.touches.length !== 1 || zoomed() || event.target.closest('button')) return;
      const finger = event.touches[0];
      start = { x: finger.clientX, y: finger.clientY, time: event.timeStamp };
    }, { passive: true });

    viewer.addEventListener('touchmove', event => {
      // A queued move from the last swipe can arrive after the next starts.
      if (!start || event.timeStamp < start.time) return;
      if (event.touches.length !== 1 || zoomed()) return resetSwipe();
      const dx = event.touches[0].clientX - start.x;
      const dy = event.touches[0].clientY - start.y;
      if (Math.abs(dy) > Math.max(10, Math.abs(dx))) return resetSwipe();
      if (!reduceMotion.matches) {
        figure.style.translate = Math.max(-80, Math.min(80, dx * 0.45)) + 'px';
      }
    }, { passive: true });

    viewer.addEventListener('touchend', event => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.x;
      const dy = event.changedTouches[0].clientY - start.y;
      const drag = figure.style.translate;
      resetSwipe();
      if (event.touches.length || zoomed() || !viewer.classList.contains('is-open')) return;

      const threshold = Math.max(40, Math.min(72, viewer.clientWidth * 0.12));
      const change = Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.4;
      const step = dx < 0 ? 1 : -1;
      if (change) {
        // A swipe on the backdrop shouldn't also register as a tap to close.
        if (event.cancelable) event.preventDefault();
        show(index + step);
      }
      if (!reduceMotion.matches && (change || drag)) {
        slide = figure.animate([
          { translate: change ? step * 48 + 'px' : drag, opacity: change ? 0.55 : 1 },
          { translate: '0px', opacity: 1 }
        ], { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      }
    }, { passive: false });

    viewer.addEventListener('touchcancel', resetSwipe, { passive: true });
    viewer.addEventListener('close', resetSwipe);
  }

  closeButton.addEventListener('click', close);
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  viewer.addEventListener('click', event => {
    if (event.target === viewer) close();
  });
  viewer.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  viewer.addEventListener('keydown', event => {
    if (single || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    show(index + (event.key === 'ArrowRight' ? 1 : -1));
  });
})();
