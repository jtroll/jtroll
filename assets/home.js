/* ===== Sticky nav: show after scrolling past hero ===== */
(function() {
  var nav = document.getElementById('stickynav');
  var hero = document.getElementById('top');
  function update() {
    var y = window.pageYOffset;
    // Trigger when hero is mostly out of frame — give a little buffer so the pill never peeks at the top.
    var heroBottom = hero.offsetTop + hero.offsetHeight - 40;
    if (y > heroBottom) nav.classList.add('is-visible');
    else nav.classList.remove('is-visible');

    // active section
    var sections = ['writing','work','about','speaking','photos','contact'];
    var current = null;
    for (var i = 0; i < sections.length; i++) {
      var el = document.getElementById(sections[i]);
      if (el && el.getBoundingClientRect().top <= 120) current = sections[i];
    }
    // Edge case: short trailing sections (e.g. Contact) may never reach the
    // 120px threshold because the page bottoms out first. If the viewport is
    // near the page bottom, force-activate the last section.
    var nearBottom = (window.innerHeight + y) >= (document.documentElement.scrollHeight - 8);
    if (nearBottom) current = sections[sections.length - 1];
    var links = nav.querySelectorAll('a');
    links.forEach(function(a) {
      if (a.getAttribute('data-nav') === current) a.classList.add('is-active');
      else a.classList.remove('is-active');
    });
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

/* ===== Smooth scroll ===== */
document.querySelectorAll('a[href^="#"]').forEach(function(a) {
  a.addEventListener('click', function(e) {
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var t = document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    window.scrollTo({ top: t.offsetTop - 24, behavior: 'smooth' });
    history.replaceState(null, '', '#' + id);
  });
});

/* ===== About: Read more toggle ===== */
document.querySelectorAll('[data-about-toggle]').forEach(function(btn) {
  btn.addEventListener('click', function() {
    var section = btn.closest('.about');
    var expanded = btn.getAttribute('aria-expanded') === 'true';
    var next = !expanded;
    btn.setAttribute('aria-expanded', String(next));
    section.setAttribute('data-expanded', String(next));
    section.querySelector('.about__more').setAttribute('aria-hidden', String(!next));
    section.querySelector('.about__more').inert = !next;
    if (!next) {
      var about = document.getElementById('about');
      window.scrollTo({ top: about.offsetTop - 24, behavior: 'smooth' });
    }
  });
});

/* ===== Work: Morphing carousel =====
   Cards animate width between collapsed and expanded; the image inside is a
   fixed-size center-anchored layer, so width changes read as the crop
   widening over a still picture. JS owns the geometry (px widths + track
   offset); the CSS transitions on .work-slide (width) and .work-track
   (transform) animate the morph as one motion. */
(function() {
  var projects = [
    { img: '/assets/gemini-sparkle.png', gemini: true, w: 512, h: 512, year: 'NOV 2026 – NOW', role: 'Design Director', title: 'Google Gemini', body: "Working on Gemini, supporting Google's agents platform and builder experiences." },
    { img: '/assets/work_sofi.webp?v=compact-still', scene: 'sofi', w: 1162, h: 776, year: '2024 – OCT 2026', role: 'Sr. Director of Design', title: 'SoFi', body: "Led product & content design across SoFi's horizontal group business unit spanning AI-in-product, navigation, premium features, growth and personal finance management." },
    { img: '/assets/work_cruise.webp?v=compact-still', scene: 'cruise', w: 1160, h: 772, year: '2023', role: 'Head of Ridehail Design', title: 'Cruise', body: "Head of product design for the ridehail consumer experience of Cruise, one of the foremost autonomous vehicle companies at the time. Responsible for 80% of the company's business, from in-car to app experiences. Spanned three vehicle platforms, a 13-city scaling plan, our apps and IVI." },
    { img: '/assets/scenes/rl/neural-contact-still.webp?v=compact-still', scene: 'rl', w: 1536, h: 1024, year: '2021–23', role: 'Head of XD', title: 'Meta Neural Interfaces (AR)', body: "Head of Experiences Design for new neural interfaces product lines — and 5 new teams around them — within Meta's Augmented Reality division, creating the next great input mechanic and consumer devices. 12+ patents in novel inputs." },
    { img: '/assets/work_campus_bg.webp', phone: { src: '/assets/work_campus_phone.webp?v=compact-still', box: [29.54, 0.345, 39.31, 99.655], screen: '/assets/work_campus_screen.webp', place: [51.15, 5.02, 29.42, 8.84] }, w: 1740, h: 1158, year: '2020–21', role: 'Founding Design Manager', title: 'Facebook Campus', body: "Supported a comprehensive new community product for college students within Facebook's Community Incubator. Launched its North American beta summer 2020 with 30 US universities, ramping to many more and exceeding our launch metric goals." },
    { img: '/assets/work_neighborhoods_bg.webp', phone: { src: '/assets/work_neighborhoods_phone.webp?v=compact-still', box: [29.828, 0.777, 38.563, 99.223], screen: '/assets/work_neighborhoods_screen.webp', place: [49.19, 4.83, 32.71, 5.54] }, w: 1740, h: 1158, year: '2020', role: 'Founding Design Manager', title: 'Facebook Neighborhoods', body: "Founding design manager for this new community product as well, for local neighborhoods. Neighborhoods launched its North American beta in fall of 2020, and in the process built several novel features comprising a more comprehensive tool set for all Facebook group admins." },
    { img: '/assets/work_events_bg.webp', phone: { src: '/assets/work_events_phone.webp?v=compact-still', box: [29.655, 4.059, 40.632, 95.941], screen: '/assets/work_events_screen.webp', place: [49.91, 6.82, 36.33, -0.06] }, w: 1740, h: 1158, year: '2017–19', role: 'Design Manager', title: 'Facebook Local', body: "For three years I supported the Facebook Local product ecosystem and the Facebook Local app. During my tenure we grew to over 700M consumers and 120K creators per month as the world's largest events and \"things to do\" platform. I oversaw 12+ major new features & service launches, including an all-new social map & data layer still used company-wide across Meta apps. Before the COVID-19 pandemic, Facebook Local eclipsed Yelp in the US for retention and MAU." },
    { img: '/assets/work_communityintegrity_bg.webp', phone: { src: '/assets/work_communityintegrity_phone.webp?v=compact-still', box: [29.195, 1.641, 39.828, 98.359], screen: '/assets/work_communityintegrity_screen.webp', place: [48.68, 4.51, 33.99, -0.76] }, w: 1740, h: 1158, year: '2014–17', role: 'Design Lead', title: 'Facebook Community Integrity', body: "Design lead across all Facebook Consumer Support tools, including reporting and the global Help Center. Established industry-leading best practices for the time that scaled across 120 languages and created all-new ML-powered content recognition, response, and chatbot help products." },
    { img: '/assets/work_coreexperiences_bg.webp', phone: { model: 'pixel', src: '/assets/work_coreexperiences_phone.webp', box: [29.943, 0.604, 38.966, 99.396], screen: '/assets/work_coreexperiences_screen.webp', place: [49.58, 11.55, 32.38, -7.16] }, w: 1740, h: 1158, year: '2013–14', role: 'Designer', title: 'Facebook Core Experiences', body: "Designed core systems for Facebook — News Feed, rich engagement features, emerging-market support. Co-designed the first comprehensive component-based design library for the Facebook app on Android, and worked on core social interaction mechanisms." },
    { img: '/assets/work_mada.webp', scene: 'mada', w: 1160, h: 772, year: '2016–2021', role: 'Founding Designer', title: 'Make America Dinner Again', body: "Founding designer for this national volunteer organization, fostering better communication across the aisle leveraging over 12 national chapters in 20 cities. Coverage in NYT, the BBC, Glenn Beck, Oprah, CNN, NPR, and other national & international media." },
    { img: '/assets/work_08_prefacebook.webp', scene: 'premeta', w: 1740, h: 1158, year: 'Pre-2013', role: 'IDEO + startups', title: 'The before times', body: "Co-founded two start-ups in local discovery and social creation tools, ran a small design consultancy, and had a career in design agency life before that through places like IDEO." }
  ];


  // Continuations drawn from the original expanded About, with only overlap trimmed.
  var projectContext = [
    ["Long-running agents and instant application creation abilities are part of what I’ve felt are the highest-potential parts of frontier AI. AI's agentic ability to set upon tasks with trustable, auditable autonomy is an exciting part of enabling people to get work done; and I'm excited to be a part of this global conversation around how this technology fits into our lives. Few companies are as empowered to guide this dialog as ethically, as responsibly and as powerfully as Google."],
    ["I joined SoFi because it’s a company uniquely positioned to create a powerful AI-in-product experience that creates groundbreaking access to the right information & products to help you in your personal finance journey. In a world with increasing divides between the haves and have-nots, I’ve found meaning in giving everyday people power at their fingertips previously only available to the wealthy."],
    ["My stint at Cruise was brief due to macroeconomics changing the company's trajectory, but it's emblematic of the type of problems I'm passionate about solving. I firmly believe that democratized autonomous vehicles — alongside dramatically increased funding for mass transit — will increase accessibility and reach for everyone in ways few can imagine."],
    ["My decade at Meta was the longest single chapter in my career, concluding with some of the best and brightest people I've ever worked with. I spent nearly three years on work we believed can be a revolutionarily natural way to interact with technology and the modern world around you. Along the way I guided work that affected over 2,000 cross-functional employees, charting device line roadmaps for the next 5–10 years."],
    ["This was one of multiple “0–1” product teams I supported within Facebook App’s Community Incubator group. During this time I was also a product lead for Meta’s company-wide design education initiatives."],
    ["The work in Facebook App’s Community Incubator group had a lasting impact on the ways Facebook communities interact today. Experiences like this have had a lasting impact on me, as I was able to help shape how healthy online community discourse gets facilitated worldwide."],
    ["This was among the most rewarding chapters of my time at Meta, helping people spend more time with close friends and family in the real world at a greater scale than any company ever had. Of course, our efforts peaked just as the pandemic hit... which killed global \"local discovery intent\" for years as everyone hid at home. Those were interesting times."],
    ["This was truly an effort to build some of the world's first mature social content moderation and support products, with a group of passionate privacy, support and mental health advocates. It was truly an honor to work in this space for as long as I did, with a global team who still chart this mission today."],
    ["These were still early days of social media, and Facebook's News Feed had only recently launched. It felt wild to be one of two designers creating Facebook's first Android design and navigation systems, and to develop features for better emerging-market support. As a side benefit, I also got to work on stuff like the app's first \"rich comments\" to better express yourself with your thumbs: remember stickers?"],
    ["This was a passion project after the 2016 US election to facilitate understanding across the political divide. Somehow both Oprah and Glenn Beck loved us."],
    ["My first startup was called B4UGO, a dinosaur-era social app for finding wait times at local businesses. (Hey, we got a patent out of it at least.) During my second go-round we pioneered an early proactive services app: a personal assistant that did things like pull up your plane tickets when you arrived at the airport, or told you to leave for a meeting early when there was traffic. Later we also made a popular \"social sketching\" app called Colorized, which was kinda like if Draw Something and Instagram had a baby; and naturally, that work eventually led me to a job at Facebook.","Before all of that I also acted as an advisor and strategist for startups through a boutique design agency I ran; tinkered on countless side projects and half-formed startups; and worked alongside great folks at IDEO for some years."]
  ];

  var carousel = document.getElementById('work-carousel');
  var viewport = document.getElementById('work-viewport');
  var track = document.getElementById('work-track');
  var counter = document.getElementById('work-counter');
  var prevBtn = document.getElementById('work-prev');
  var nextBtn = document.getElementById('work-next');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  // Phone layer over a plate with the phone painted out: a flat cut-out
  // (box = [left, top, width, height], % of frame) plus the canvas the 3D
  // handset renders into. `screen` is the flattened UI; `place` is where
  // that screen sat in the original shot: [centerX%, top%, width%, roll°]
  // (the 3D phone keeps the top, size and tilt, centered on the card);
  // `model` picks the handset (default iPhone; 'pixel' for Android).
  function phoneImg(ph, loadAttrs) {
    var b = ph.box;
    return '<img class="card-phone" src="' + ph.src + '" alt="" aria-hidden="true" ' + loadAttrs + ' decoding="async" draggable="false" ' +
      'style="inset: auto; left: ' + b[0] + '%; top: ' + b[1] + '%; width: ' + b[2] + '%; height: ' + b[3] + '%"/>' +
      '<canvas class="card-phone3d" aria-hidden="true"></canvas>';
  }

  function geminiArt() {
    return '<div class="gemini-composition" role="img">' +
      '<img class="gemini-logo" src="/assets/gemini-sparkle.png" width="512" height="512" alt="" aria-hidden="true" draggable="false"/>' +
      '<div class="gemini-search" aria-hidden="true"><span class="gemini-search-content">' +
        '<svg class="gemini-prompt-icon gemini-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" focusable="false"><path d="M12 4v16M4 12h16"/></svg>' +
        '<span class="gemini-search-label">Make me some agents<span class="gemini-caret"></span></span>' +
        '<svg class="gemini-prompt-icon gemini-mic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" focusable="false"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11.8a7 7 0 0 0 14 0M12 19v3"/></svg>' +
      '</span></div></div>';
  }

  track.innerHTML = projects.map(function(p, i) {
    var loadAttrs = 'loading="eager" fetchpriority="low"';
    return '<li class="work-slide" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + projects.length + '">' +
      '<figure class="card">' +
        '<div class="card-media">' +
          '<div class="card-art' + (p.gemini ? ' gemini-art' : p.scene === 'rl' ? ' rl-art' : '') + '">' +
            (p.gemini ? geminiArt() : '<img src="' + p.img + '" alt="' + esc(p.title) + '" width="' + p.w + '" height="' + p.h + '" ' + loadAttrs + ' decoding="async" draggable="false"/>') +
            (p.phone ? phoneImg(p.phone, loadAttrs) : '') +
          '</div>' +
        '</div>' +
        '<figcaption class="card-text">' +
          '<p class="card-kicker"><span class="card-role">' + esc(p.role) + '</span><span class="card-year">' + esc(p.year) + '</span></p>' +
          '<h3 class="card-title">' + esc(p.title) + '</h3>' +
          '<div class="card-body">' +
            '<p class="caption-intro">' + esc(p.body) + '</p>' +
            '<div class="context-panel" id="context-panel-' + i + '" aria-hidden="true" inert>' +
              '<div class="context-panel-inner"><div class="context-copy">' +
                projectContext[i].map(function(paragraph) { return '<p>' + esc(paragraph) + '</p>'; }).join('') +
              '</div></div>' +
            '</div>' +
            '<button type="button" class="context-toggle" aria-expanded="false" aria-controls="context-panel-' + i + '" aria-label="Expand description of ' + esc(p.title) + '" tabindex="-1">' +
              '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>' +
            '</button>' +
          '</div>' +
        '</figcaption>' +
      '</figure>' +
    '</li>';
  }).join('');

  var slides = Array.prototype.slice.call(track.children);
  var titles = slides.map(function(s) { return s.querySelector('.card-title'); });
  var bodies = slides.map(function(s) { return s.querySelector('.card-body'); });
  var gemini = track.querySelector('.gemini-composition');
  var N = slides.length;
  var index = 0;
 
  var readingExpanded = false, baseHeight = 0;
  // Measure the target, not the currently animating grid row. The surrounding
  // page and the disclosure move with the same easing in both directions.
  function fitHeight() {
    var s = slides[index], panel = s.querySelector('.context-panel');
    var target = s.offsetHeight - panel.offsetHeight + (readingExpanded ? s.querySelector('.context-copy').offsetHeight : 0);
    viewport.style.height = (m.mobile ? target + 16 : Math.max(baseHeight, target + 16)) + 'px';
  }
  function syncContext(i) {
    var slide = slides[i], btn = slide.querySelector('.context-toggle'), panel = slide.querySelector('.context-panel');
    slide.classList.toggle('is-context', readingExpanded);
    btn.setAttribute('aria-expanded', String(readingExpanded));
    btn.setAttribute('aria-label', (readingExpanded ? 'Collapse description of ' : 'Expand description of ') + projects[i].title);
    panel.setAttribute('aria-hidden', String(!readingExpanded || i !== index));
    panel.inert = !readingExpanded || i !== index;
    btn.tabIndex = i === index ? 0 : -1;
  }
  function setReadingDepth(open) {
    slides[index].classList.remove('is-caption-entering');
    readingExpanded = open;
    for (var i = 0; i < N; i++) syncContext(i);
    fitHeight();
  }

  /* All widths are computed in px here (single source of truth) and animated
     by the CSS transitions. m = { exp, col, gap, pad, step, mediaH } */
  var m = {};

  function measure() {
    var vw = document.documentElement.clientWidth;
    var mobile = vw <= 720;
    m.mobile = mobile;
    if (mobile) {
      m.gap = 12;
      m.exp = Math.round(vw - 80);              // slivers of both neighbors visible
      m.col = Math.round(vw * 0.58);
      m.pad = Math.round((vw - m.exp) / 2);     // open card centered
      m.mediaH = Math.round(m.exp * 0.72);
    } else {
      var gutter = Math.max(56, (vw - 1280) / 2 + 56);
      var inner = vw - gutter * 2;
      m.gap = 24;
      m.exp = Math.round(inner * 0.70);         // main card: one dominant primary
      m.col = Math.round(inner * 0.30);         // the secondary; third card barely peeks
      m.pad = Math.round(gutter);               // open card sits on the grid's left edge
      // Native 3:2 frame, so the open card shows the full picture uncropped;
      // collapsed cards are center crops of that same rendering.
      m.mediaH = Math.round(m.exp / 1.5);
    }
    m.step = m.col + m.gap;                     // how far the track shifts per index
    carousel.style.setProperty('--gap', m.gap + 'px');
    carousel.style.setProperty('--media-h', m.mediaH + 'px');
    // The image layer is sized for the EXPANDED frame and never resizes with
    // the card, so collapsed cards are center crops of the same rendering.
    carousel.style.setProperty('--img-w', Math.max(m.exp, Math.round(m.mediaH * 1.5)) + 'px');
  }

  function offsetFor(i) { return m.pad - i * m.step; }

  /* Load three.js when the carousel reaches a phone card near the viewport.
     The 3D phones spring toward `at`, which is fractional during a drag.
     The cut-outs show until each phone renders. */
  var phones3d = null, loadNearbyPhones, poseAt = 0;
  function setPoses(at) {
    poseAt = at;
    if (phones3d) phones3d.setAt(at);
    else if (loadNearbyPhones) loadNearbyPhones(at);
    if (scenes) scenes.setAt(at);
    // Both the sparkle and the prompt follow the gesture between settled poses.
    if (gemini) gemini.style.setProperty('--gemini-open', Math.max(0, 1 - Math.abs(at)));
  }

  /* Load the scene controller as Work approaches the viewport. It prepares
     scenes near the active card and pauses playback off screen. With reduced
     motion the flat images stay. */
  var scenes = null;
  function setOpenScene(i) { if (scenes) scenes.setOpen(i); }
  // The caret only blinks while this card is active and visible.
  var geminiArtNode = slides[0].querySelector('.gemini-art');
  if (geminiArtNode && 'IntersectionObserver' in window) {
    new IntersectionObserver(function(list) {
      geminiArtNode.classList.toggle('is-visible', list[list.length - 1].isIntersecting);
    }, { threshold: 0.15 }).observe(slides[0]);
  }
  document.addEventListener('visibilitychange', function() {
    if (geminiArtNode) geminiArtNode.classList.toggle('is-page-hidden', document.hidden);
  });
  (function() {
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
    var entries = [];
    projects.forEach(function(p, i) {
      if (p.scene) entries.push({ index: i, name: p.scene, art: slides[i].querySelector('.card-art') });
    });
    if (!entries.length || !('animate' in Element.prototype)) return;
    var onScreen = false;
    var sceneModule;
    function loadSceneModule() {
      if (!sceneModule) sceneModule = import('/assets/work-scenes.js?v=stable-work').catch(function(err) {
        sceneModule = null;
        throw err;
      });
      return sceneModule;
    }
    var artworkWarmup;
    function warmSceneArtwork() {
      var connection = navigator.connection;
      if (artworkWarmup || reduceMotion.matches || (connection &&
          (connection.saveData || /2g$/.test(connection.effectiveType)))) return;
      artworkWarmup = loadSceneModule().then(function(mod) {
        mod.warm(entries);
      }).catch(function() { artworkWarmup = null; });
    }
    // Start after the page has declared its main images. The layers use
    // priority over the still artwork and are decoded on approach to Work.
    warmSceneArtwork();

    var io = new IntersectionObserver(function(list) {
      if (!list.some(function(r) { return r.isIntersecting; })) return;
      io.disconnect();
      warmSceneArtwork();
      loadSceneModule().then(function(mod) {
        scenes = mod.init(entries, { at: poseAt, open: index, reveal: revealWorkArtwork });
        scenes.setVisible(onScreen);
      }).catch(function() { /* keep the flat images */ });
    }, { rootMargin: '600px 0px' });
    io.observe(viewport);
    // pause loops while the carousel is off screen
    new IntersectionObserver(function(list) {
      onScreen = list[list.length - 1].isIntersecting;
      if (scenes) scenes.setVisible(onScreen);
    }).observe(viewport);
  })();
  (function() {
    var entries = [];
    projects.forEach(function(p, i) {
      if (!p.phone || !p.phone.screen) return;
      var art = slides[i].querySelector('.card-art');
      entries.push({
        index: i,
        canvas: art.querySelector('.card-phone3d'),
        screen: p.phone.screen,
        place: p.phone.place,
        model: p.phone.model,
        onReady: function() {
          revealWorkArtwork(art, function() { art.classList.add('is-3d'); });
        }
      });
    });
    if (!entries.length || !('IntersectionObserver' in window)) return;
    var nearViewport = false;
    var io = new IntersectionObserver(function(list) {
      nearViewport = list[list.length - 1].isIntersecting;
      loadNearbyPhones(poseAt);
    }, { rootMargin: '300px 0px' });
    loadNearbyPhones = function(at) {
      if (!nearViewport || !entries.some(function(e) { return Math.abs(e.index - at) <= 0.5; })) return;
      io.disconnect();
      loadNearbyPhones = null;
      import('/assets/work-phones-3d.js?v=nearby-phones').then(function(mod) {
        phones3d = mod.init(entries, poseAt);
      }).catch(function(err) {
        document.dispatchEvent(new CustomEvent('work-phones', { detail: { state: 'error', error: String(err && err.message || err) } }));
      });
    };
    io.observe(viewport);
  })();

  function widthFor(i) { return i === index ? m.exp : m.col; }

  /* The unit's height is fixed to the tallest card measured at the EXPANDED
     width, so paginating between long and short descriptions never shifts
     the content below. The viewport's overflow:hidden clips the layout-only
     (invisible) description text of collapsed cards. */
  function lockHeight() {
    for (var i = 0; i < N; i++) {
      slides[i].style.width = m.exp + 'px';
      titles[i].style.width = m.exp + 'px';
      bodies[i].style.width = m.exp + 'px';
    }
    var h = 0;
    for (var i = 0; i < N; i++) {
      var panel = slides[i].querySelector('.context-panel');
      h = Math.max(h, slides[i].offsetHeight - panel.offsetHeight);
    }
    baseHeight = h + 16;
    fitHeight();
  }

  var settleTimer = null;
  var pendingArtwork = new Map();
  var offscreenArtwork = new WeakSet();
  var artworkObserver = typeof IntersectionObserver === 'function' && new IntersectionObserver(function(list) {
    list.forEach(function(entry) {
      if (entry.isIntersecting) offscreenArtwork.delete(entry.target);
      else {
        offscreenArtwork.add(entry.target);
        if (!slides[index].contains(entry.target)) applyWorkArtwork(entry.target);
      }
    });
  });
  if (artworkObserver) slides.forEach(function(slide) { artworkObserver.observe(slide.querySelector('.card-art')); });
  function applyWorkArtwork(art) {
    var reveal = pendingArtwork.get(art);
    pendingArtwork.delete(art);
    if (reveal) reveal();
  }
  function revealWorkArtwork(art, reveal) {
    pendingArtwork.set(art, reveal);
    if (offscreenArtwork.has(art) && !slides[index].contains(art)) applyWorkArtwork(art);
  }
  function startMoving() {
    carousel.classList.add('is-moving');
    if (settleTimer) clearTimeout(settleTimer);
    // Fallback in case transitionend is swallowed (e.g. reduced motion).
    settleTimer = setTimeout(settle, 900);
  }
  function settle() {
    if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
    carousel.classList.remove('is-moving');
  }
  track.addEventListener('transitionend', function(e) {
    if (e.target === track && e.propertyName === 'transform') settle();
  });

  var renderedIndex;
  track.addEventListener('animationend', function(e) {
    if (e.animationName === 'work-caption-arrival') {
      var slide = e.target.closest('.work-slide');
      if (slide) slide.classList.remove('is-caption-entering');
    }
  });
  function render() {
    if (index !== renderedIndex) {
      var arriving = renderedIndex !== undefined && !reduceMotion.matches && !carousel.classList.contains('no-anim');
      slides.forEach(function(slide) { slide.classList.remove('is-caption-entering'); });
      if (arriving) slides[index].classList.add('is-caption-entering');
      renderedIndex = index;
      applyWorkArtwork(slides[index].querySelector('.card-art'));
    }
    for (var i = 0; i < N; i++) {
      slides[i].style.width = widthFor(i) + 'px';
      // Titles follow the target width. Descriptions keep their final reading
      // width even while inactive, so outgoing text never rewraps as it fades.
      titles[i].style.width = widthFor(i) + 'px';
      bodies[i].style.width = m.exp + 'px';
      slides[i].classList.toggle('is-open', i === index);
      syncContext(i);
    }
    if (gemini) gemini.setAttribute('aria-label', index === 0
      ? 'Gemini logo above a prompt reading Make me some agents' : 'Gemini logo');
    setPoses(index);
    setOpenScene(index);
    track.style.transform = 'translate3d(' + offsetFor(index) + 'px, 0, 0)';
    counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(N).padStart(2, '0');
    prevBtn.disabled = index === 0;
    var atEnd = index === N - 1;
    nextBtn.disabled = false;
    nextBtn.classList.toggle('is-restart', atEnd);
    nextBtn.setAttribute('aria-label', atEnd ? 'Back to first project' : 'Next project');
    nextBtn.title = atEnd ? 'Back to first project' : 'Next project';
    fitHeight();
  }

  function goTo(i, animate) {
    i = Math.max(0, Math.min(N - 1, i));
    if (i === index && animate !== false) return;
    index = i;
    if (animate === false || reduceMotion.matches) {
      carousel.classList.add('no-anim');
      render();
      // Flush styles so re-enabling transitions doesn't animate this change.
      void track.offsetWidth;
      carousel.classList.remove('no-anim');
      settle();
    } else {
      startMoving();
      render();
    }
  }

  /* Drag / swipe: the outgoing and incoming widths (and the track offset)
     are interpolated 1:1 with the gesture, then released to the CSS
     transition for the settle. */
  var drag = null; // {startX, startY, active, lastX, lastT, v, p, dir}

  function setScrub(dir, p) {
    // dir: +1 toward next, -1 toward prev; p in [0,1]
    var j = index + dir;
    for (var i = 0; i < N; i++) {
      var w = i === index ? m.exp - (m.exp - m.col) * p
            : i === j     ? m.col + (m.exp - m.col) * p
            : m.col;
      slides[i].style.width = w + 'px';
    }
    track.style.transform = 'translate3d(' + (offsetFor(index) - dir * p * m.step) + 'px, 0, 0)';
    setPoses(index + dir * p);
  }

  viewport.addEventListener('dragstart', function(e) { e.preventDefault(); });

  viewport.addEventListener('pointerdown', function(e) {
    // A new contact cannot inherit a previous swipe's synthetic-click guard.
    suppressClick = false;
    if (e.pointerType === 'mouse' && e.target.closest('.card-text') && e.target.closest('.work-slide.is-open')) return;
    if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { startX: e.clientX, startY: e.clientY, active: false, lastX: e.clientX, lastT: e.timeStamp, v: 0, p: 0, dir: 0 };
  });

  viewport.addEventListener('pointermove', function(e) {
    if (!drag) return;
    var dx = e.clientX - drag.startX;
    var dy = e.clientY - drag.startY;
    if (!drag.active) {
      // Commit to the dominant axis once intent is clear. A vertical pan
      // belongs to the page, not to disclosure or the horizontal carousel.
      if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) { drag = null; suppressClick = true; return; }
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
      drag.active = true;
      viewport.setPointerCapture(e.pointerId);
      viewport.classList.add('is-dragging');
      carousel.classList.add('no-anim');
      startMoving();
      if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; } // no settle while held
    }
    var dt = e.timeStamp - drag.lastT;
    if (dt > 0) drag.v = (e.clientX - drag.lastX) / dt;
    drag.lastX = e.clientX; drag.lastT = e.timeStamp;

    var dir = dx < 0 ? 1 : -1;
    var j = index + dir;
    var p;
    if (j < 0 || j >= N) {
      p = Math.min(0.10, Math.abs(dx) / m.step * 0.10); // end-of-row resistance
    } else {
      p = Math.min(1, Math.abs(dx) / m.step);
    }
    drag.dir = dir; drag.p = p;
    setScrub(dir, p);
  });

  var suppressClick = false;
  function endDrag(e) {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.active) return;
    suppressClick = true;
    viewport.classList.remove('is-dragging');
    carousel.classList.remove('no-anim');
    var j = index + d.dir;
    var commit = e.type !== 'pointercancel' && j >= 0 && j < N && (d.p > 0.35 || (d.dir === 1 ? d.v < -0.5 : d.v > 0.5));
    startMoving();
    if (commit) index = j;
    render();
  }
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', function(e) { suppressClick = true; endDrag(e); });

  // Swallow the click that follows a drag; let taps on side cards navigate.
  viewport.addEventListener('click', function(e) {
    if (suppressClick) {
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    var slide = e.target.closest ? e.target.closest('.work-slide') : null;
    if (!slide) return;
    var i = slides.indexOf(slide);
    if (i === index && e.target.closest('.card-text')) {
      // Text selection is still available; only a simple click toggles depth.
      var selection = window.getSelection();
      if (!e.target.closest('.context-toggle') && selection && !selection.isCollapsed) return;
      e.preventDefault(); setReadingDepth(!readingExpanded); return;
    }
    if (i !== -1 && i !== index) { e.preventDefault(); goTo(i); }
  });

  prevBtn.addEventListener('click', function() { goTo(index - 1); });
  nextBtn.addEventListener('click', function() {
    if (index === N - 1) {
      goTo(0);
      if (m.mobile) viewport.focus({preventScroll:true});
    } else goTo(index + 1);
  });

  viewport.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && readingExpanded) { var btn = slides[index].querySelector('.context-toggle'); setReadingDepth(false); btn.focus({preventScroll:true}); e.preventDefault(); return; }
    if (e.target.closest('.context-panel')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
    else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
    else if (e.key === 'End') { e.preventDefault(); goTo(N - 1); }
  });

  // Arrow keys also work while the section is on screen (parity with the
  // old stage), unless focus is somewhere that handles its own keys.
  document.addEventListener('keydown', function(e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.target !== document.body) return;
    if (document.querySelector('.lightbox.is-open')) return;
    var r = viewport.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    goTo(index + (e.key === 'ArrowRight' ? 1 : -1));
  });

  // Horizontal trackpad swipes advance one card per gesture.
  var wheelAcc = 0, wheelIdle = null, wheelLocked = false;
  viewport.addEventListener('wheel', function(e) {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (wheelLocked) return;
    wheelAcc += e.deltaX;
    if (wheelIdle) clearTimeout(wheelIdle);
    wheelIdle = setTimeout(function() { wheelAcc = 0; wheelLocked = false; }, 180);
    if (Math.abs(wheelAcc) > 90) {
      wheelLocked = true;
      goTo(index + (wheelAcc > 0 ? 1 : -1));
      wheelAcc = 0;
    }
  }, { passive: false });

  function relayout() {
    measure();
    carousel.classList.add('no-anim');
    lockHeight();
    render();
    void track.offsetWidth;
    carousel.classList.remove('no-anim');
  }

  var resizeRaf = null;
  window.addEventListener('resize', function() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(function() {
      resizeRaf = null;
      relayout();
    });
  });

  relayout();

  // Text metrics shift once the webfonts arrive; re-lock the height then.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(relayout);
  }

  // Warm neighbors so the first morph reveals decoded pixels.
  [1, 2].forEach(function(i) {
    if (!projects[i]) return;
    var im = new Image();
    im.src = projects[i].img;
    if (im.decode) im.decode().catch(function() {});
  });
})();

/* ===== Per-word H1 reveal =====
   Walks text nodes inside the hero H1 and wraps each word in
   <span class="h1-word"><span>word</span></span>. Preserves any
   existing inline children (<em>, <span class="dot">). Each word
   receives an increasing --word-delay so the cascade is data-driven. */
(function() {
  var h1 = document.getElementById('hero-h1');
  if (!h1) return;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var step = 22;   // ms between words
  var index = 0;

  function wrapTextNode(node) {
    var parent = node.parentNode;
    var parts = node.nodeValue.split(/(\s+)/);
    var frag = document.createDocumentFragment();
    parts.forEach(function(part) {
      if (part === '') return;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
        return;
      }
      var outer = document.createElement('span');
      outer.className = 'h1-word';
      var inner = document.createElement('span');
      inner.textContent = part;
      inner.style.setProperty('--word-delay', (index * step) + 'ms');
      outer.appendChild(inner);
      frag.appendChild(outer);
      index++;
    });
    parent.replaceChild(frag, node);
  }

  // Walk top-level children. Also descend into <em> so emphasized words
  // animate in sync rather than as a single chunk.
  function walk(node) {
    var children = Array.prototype.slice.call(node.childNodes);
    children.forEach(function(child) {
      if (child.nodeType === Node.TEXT_NODE) {
        wrapTextNode(child);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        // Skip the red dot — it has its own pulse animation and shouldn't
        // be split. Descend into <em>, etc.
        if (child.classList && child.classList.contains('dot')) return;
        walk(child);
      }
    });
  }

  if (reduceMotion) return; // CSS already keeps words visible
  walk(h1);
})();

/* ===== Hero choreography — flip the load flag =====
   CSS handles the actual transition; this just signals "we're ready"
   so the cascade plays once. requestAnimationFrame defers past the
   initial paint to avoid a visible flash of unstyled motion. */
(function() {
  function go() {
    requestAnimationFrame(function() {
      requestAnimationFrame(function() { document.body.classList.add('is-loaded'); });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', go, { once: true });
  } else { go(); }
})();

/* ===== Photos: subtle y-parallax =====
   Per-tile shift scaled by its position relative to the viewport.
   The CSS already over-scales the image (1.06) so the shift never
   reveals a bare background edge. */
(function() {
  var tiles = document.querySelectorAll('.photo:not(.photo-cta)');
  if (!tiles.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var MAX = 18; // px each direction
  var raf = null;
  var visible = [];

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function(entries) {
      entries.forEach(function(e) {
        if (e.isIntersecting) {
          if (visible.indexOf(e.target) < 0) visible.push(e.target);
        } else {
          visible = visible.filter(function(t) { return t !== e.target; });
          e.target.style.removeProperty('--photo-shift');
        }
      });
    }, { rootMargin: '120px 0px 120px 0px' });
    tiles.forEach(function(t) { io.observe(t); });
  } else {
    visible = Array.prototype.slice.call(tiles);
  }

  function update() {
    raf = null;
    var vh = window.innerHeight;
    visible.forEach(function(t) {
      var r = t.getBoundingClientRect();
      var center = r.top + r.height / 2;
      // -1 (above viewport) → +1 (below viewport)
      var t01 = (center - vh / 2) / (vh / 2 + r.height / 2);
      if (t01 > 1) t01 = 1; else if (t01 < -1) t01 = -1;
      t.style.setProperty('--photo-shift', (t01 * MAX).toFixed(1) + 'px');
    });
  }
  function onScroll() {
    if (raf == null) raf = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
})();

/* ===== Photo lightbox ===== */
(function() {
  var tiles = Array.prototype.slice.call(document.querySelectorAll('[data-photo]'));
  if (!tiles.length) return;
  var lb       = document.getElementById('photo-lightbox');
  var lbImg    = document.getElementById('lightbox-image');
  var lbCount  = document.getElementById('lightbox-count');
  var lbLabel  = document.getElementById('lightbox-label');
  var lbClose  = document.getElementById('lightbox-close');
  var lbPrev   = document.getElementById('lightbox-prev');
  var lbNext   = document.getElementById('lightbox-next');
  if (!lb || !lbImg) return;

  var photos = tiles.map(function(t) {
    var img = t.querySelector('img');
    return {
      src: img ? img.src : '',
      alt: img ? img.alt || '' : '',
      caption: t.getAttribute('data-caption') || (img ? img.alt : '') || ''
    };
  });
  // Preload to make swaps feel instant
  photos.forEach(function(p) {
    if (!p.src) return;
    var pre = new Image(); pre.src = p.src;
  });

  var index = 0;
  var lastFocus = null;

  function render() {
    var p = photos[index];
    lbImg.src = p.src;
    lbImg.alt = p.alt;
    if (lbCount) lbCount.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(photos.length).padStart(2, '0');
    if (lbLabel) lbLabel.textContent = p.caption;
  }
  function open(i) {
    index = i;
    render();
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lastFocus = document.activeElement;
    lbClose && lbClose.focus();
  }
  function close() {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function next() { index = (index + 1) % photos.length; render(); }
  function prev() { index = (index - 1 + photos.length) % photos.length; render(); }

  tiles.forEach(function(t, i) {
    t.setAttribute('role', 'button');
    t.setAttribute('tabindex', '0');
    t.addEventListener('click', function() { open(i); });
    t.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
    });
  });

  lbClose && lbClose.addEventListener('click', close);
  lbPrev  && lbPrev.addEventListener('click',  prev);
  lbNext  && lbNext.addEventListener('click',  next);
  lb.addEventListener('click', function(e) {
    // Clicking the backdrop (not the figure or buttons) closes.
    if (e.target === lb) close();
  });
  document.addEventListener('keydown', function(e) {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape')     { close(); }
    else if (e.key === 'ArrowLeft')  { prev();  }
    else if (e.key === 'ArrowRight') { next();  }
  });
})();

/* ===== Console easter egg =====
   For the curious devtool-peekers — fellow designers, recruiters,
   would-be collaborators. Quiet, on-brand, and only fires once. */
(function() {
  if (window.__jt_greeted) return; window.__jt_greeted = true;
  var paper = '#FAF8F5', ink = '#001C2F', red = '#D1293D', mute = '#5C6B77';
  try {
    console.log(
      '%c  J.T. Trollman  ',
      'color:' + paper + ';background:' + ink + ';font:600 13px/1.6 ui-sans-serif,system-ui,sans-serif;letter-spacing:0.02em;padding:8px 14px;border-radius:4px;'
    );
    console.log('%cHi.%c If you\'re peeking under the hood — welcome.', 'color:' + red + ';font-weight:700;', 'color:' + ink + ';');
    console.log('%cHand- and Claude-coded in the SF Bay Area. Say hello at jt@jtroll.com.', 'color:' + mute + ';font-style:italic;');
  } catch (e) { /* noop — some embedded contexts strip console */ }
})();
