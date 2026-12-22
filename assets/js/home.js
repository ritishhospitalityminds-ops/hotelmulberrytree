/* =========================================================
   HOTEL MULBERRY TREE — Homepage interactions
   Vanilla JS, no dependencies.
   ========================================================= */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var WHATSAPP = '918977036500';

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function safe(fn) { try { fn(); } catch (err) { console.error(err); } }
  function playSafe(v) { var p = v && v.play(); if (p && p.catch) p.catch(function () {}); }

  /* ---------- Preloader ---------- */
  function initLoader(onDone) {
    var loader = $('#loader');
    var start = performance.now();
    var finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      var minShow = doc.body.hasAttribute('data-page') ? 650 : 1300; // inner pages: a shorter brand moment
      var wait = Math.max(0, (reduce ? 0 : minShow) - (performance.now() - start));
      setTimeout(function () {
        if (loader) {
          loader.classList.add('done');
          // Remove it outright: some previewers pause CSS animations, which would leave it painted on top.
          setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); }, 1200);
        }
        doc.body.classList.add('is-ready');
        try { onDone(); } catch (err) { console.error(err); }
      }, wait);
    }
    // Never hold the page hostage: show it once the first hero image is in, or after 2.4s.
    var first = $('.hs.is-active img') || $('.ph-media img');
    if (first && !first.complete) {
      first.addEventListener('load', finish);
      first.addEventListener('error', finish);
    } else { finish(); }
    setTimeout(finish, 2400);
  }

  /* ---------- Custom cursor ---------- */
  function initCursor() {
    if (!fine || reduce) return;
    var ring = $('#cursor'), dot = $('#cursorDot'), label = $('#cursorLabel');
    if (!ring) return;
    root.classList.add('has-cursor');
    var x = -100, y = -100, rx = -100, ry = -100, running = false;

    function loop() {
      rx = lerp(rx, x, 0.18); ry = lerp(ry, y, 0.18);
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      if (Math.abs(rx - x) > 0.1 || Math.abs(ry - y) > 0.1) requestAnimationFrame(loop);
      else running = false;
    }
    window.addEventListener('mousemove', function (e) {
      x = e.clientX; y = e.clientY;
      dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      ring.classList.remove('is-hidden');
      if (!running) { running = true; requestAnimationFrame(loop); }
    }, { passive: true });
    doc.addEventListener('mouseleave', function () { ring.classList.add('is-hidden'); });

    doc.addEventListener('mouseover', function (e) {
      var t = e.target;
      var labelled = t.closest('[data-cursor]');
      var interactive = t.closest('a, button, select, input, label, .reel, .occasions li, .menu-list li');
      // Inside a labelled zone, real links/buttons win over the label
      var innerControl = labelled && interactive && labelled !== interactive && labelled.contains(interactive) && !interactive.classList.contains('reel');
      if (labelled && !innerControl) {
        label.textContent = labelled.getAttribute('data-cursor');
        ring.classList.add('is-label'); ring.classList.remove('is-hover');
      } else {
        ring.classList.remove('is-label');
        ring.classList.toggle('is-hover', !!interactive);
      }
    });
  }

  /* ---------- Magnetic buttons ---------- */
  function initMagnetic() {
    if (!fine || reduce) return;
    $$('[data-magnetic]').forEach(function (el) {
      var strength = el.classList.contains('ftr-orb') ? 0.35 : 0.22;
      el.style.transition = 'transform .7s cubic-bezier(.16,1,.3,1), color .5s, background .5s';
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + dx * strength + 'px,' + dy * strength + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- Header ---------- */
  function initHeader() {
    var hdr = $('#hdr');
    var lastY = window.scrollY, ticking = false;
    function update() {
      var y = window.scrollY;
      hdr.classList.toggle('is-solid', y > 60);
      if (!doc.body.classList.contains('menu-open')) {
        hdr.classList.toggle('is-hidden', y > window.innerHeight * 0.9 && y > lastY + 2);
        if (y < lastY - 2) hdr.classList.remove('is-hidden');
      }
      lastY = y; ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- Full-screen menu ---------- */
  function initMenu() {
    var toggle = $('#menuToggle'), menu = $('#menu');
    var imgs = $$('.menu-media img', menu);
    var loaded = false;

    function showImg(i) { imgs.forEach(function (im, j) { im.classList.toggle('on', j === i); }); }
    function set(open) {
      if (open && !loaded) {
        imgs.forEach(function (im) { im.src = im.getAttribute('data-src'); });
        loaded = true;
      }
      doc.body.classList.toggle('menu-open', open);
      doc.body.classList.toggle('is-locked', open);
      toggle.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-hidden', String(!open));
      if (open) showImg(0);
    }
    toggle.addEventListener('click', function () { set(!doc.body.classList.contains('menu-open')); });
    $$('.menu-nav a', menu).forEach(function (a) {
      a.addEventListener('mouseenter', function () { showImg(Number(a.dataset.i)); });
      a.addEventListener('focus', function () { showImg(Number(a.dataset.i)); });
      a.addEventListener('click', function () { if (!a.classList.contains('menu-toggle')) set(false); });
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && doc.body.classList.contains('menu-open')) { set(false); toggle.focus(); }
    });
  }

  /* ---------- 1. Hero ---------- */
  var hero = { start: function () {} };
  function initHero() {
    var el = $('.hero');
    if (!el) return;
    var slides = $$('.hs', el), copies = $$('.hc', el), tabs = $$('.ht', el);
    var cur = $('#heroCur');
    var DURATION = 3000, index = 0, timer = null, paused = false, busy = false;
    el.style.setProperty('--dur', DURATION + 'ms');

    function hydrate(s) {
      var img = $('img[data-src]', s);
      if (img) {
        if (img.dataset.srcset) img.srcset = img.dataset.srcset;
        img.src = img.dataset.src;
        img.removeAttribute('data-src'); img.removeAttribute('data-srcset');
      }
      var vsrc = s.getAttribute('data-video');
      if (vsrc && !$('video', s)) {
        var v = doc.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', '');
        v.preload = 'metadata'; v.src = vsrc;
        var poster = $('img', s); if (poster) v.poster = poster.currentSrc || poster.src;
        $('.hs-media', s).appendChild(v);
        if (poster) poster.style.display = 'none';
      }
    }
    function syncVideo() {
      slides.forEach(function (s, i) {
        var v = $('video', s); if (!v) return;
        if (i === index && !paused) playSafe(v); else v.pause();
      });
    }

    // Headlines, counter and tabs are optional: the slider runs without any of them.
    function each(list, i, fn) { if (list[i]) fn(list[i]); }

    // first copy waits for the preloader
    each(copies, 0, function (c) { c.classList.remove('is-active'); });
    hero.start = function () {
      each(copies, 0, function (c) { c.classList.add('is-active'); });
      hydrate(slides[0]); syncVideo();
      schedule();
      window.addEventListener('load', function () { slides.forEach(hydrate); });
      if (doc.readyState === 'complete') slides.forEach(hydrate);
    };

    function go(n, dir) {
      var next = (n + slides.length) % slides.length;
      if (next === index || busy) return;
      busy = true;
      dir = dir || (next > index ? 1 : -1);
      var prev = index;
      hydrate(slides[next]);

      slides[prev].classList.remove('is-active', 'is-wipe', 'is-wipe-back');
      slides[prev].classList.add('is-leaving');
      slides[next].classList.add('is-active', dir > 0 ? 'is-wipe' : 'is-wipe-back');

      each(copies, prev, function (c) { c.classList.remove('is-active'); c.classList.add('is-out'); c.setAttribute('aria-hidden', 'true'); });
      each(copies, next, function (c) { c.classList.remove('is-out'); c.classList.add('is-active'); c.removeAttribute('aria-hidden'); });

      each(tabs, prev, function (t) { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
      each(tabs, next, function (t) { void t.offsetWidth; t.classList.add('is-active'); t.setAttribute('aria-selected', 'true'); });

      if (cur) {
        cur.classList.add('out');
        setTimeout(function () { cur.textContent = '0' + (next + 1); cur.classList.remove('out'); }, 450);
      }

      index = next;
      syncVideo();
      setTimeout(function () {
        slides[prev].classList.remove('is-leaving');
        each(copies, prev, function (c) { c.classList.remove('is-out'); });
        busy = false;
      }, 1600);
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (!paused && !reduce) timer = setTimeout(function () { go(index + 1, 1); }, DURATION);
    }
    function pause(p) {
      paused = p; el.classList.toggle('is-paused', p);
      if (p) clearTimeout(timer); else schedule();
      syncVideo();
    }

    tabs.forEach(function (t, i) { t.addEventListener('click', function () { go(i); }); });
    doc.addEventListener('visibilitychange', function () { pause(doc.hidden); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { pause(!en[0].isIntersecting); }, { threshold: 0.15 }).observe(el);
    }
    var sx = 0, sy = 0;
    el.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }, { passive: true });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') go(index + 1, 1);
      if (e.key === 'ArrowLeft') go(index - 1, -1);
    });
  }

  /* ---------- Reservation → WhatsApp enquiry ---------- */
  function initBooking() {
    var form = $('#bookingForm');
    if (!form) return;
    var inEl = $('#checkIn'), outEl = $('#checkOut'), msg = $('#bookingMsg');
    function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
    var today = new Date(), tomorrow = new Date(today.getTime() + 86400000);
    inEl.min = iso(today); inEl.value = iso(today);
    outEl.min = iso(tomorrow); outEl.value = iso(tomorrow);

    inEl.addEventListener('change', function () {
      if (!inEl.value) return;
      var n = new Date(inEl.value + 'T00:00:00'); n.setDate(n.getDate() + 1);
      outEl.min = iso(n);
      if (!outEl.value || outEl.value <= inEl.value) outEl.value = iso(n);
    });
    function pretty(v) { return new Date(v + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.textContent = '';
      if (!inEl.value || !outEl.value || outEl.value <= inEl.value) {
        msg.textContent = 'Please choose a departure date after your arrival date.';
        return;
      }
      var text = 'Hello Hotel Mulberry Tree, I would like to check availability.\n' +
        'Arrive: ' + pretty(inEl.value) + '\nDepart: ' + pretty(outEl.value) +
        '\nGuests: ' + $('#guests').value + '\nRoom: ' + $('#roomType').value;
      window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });

    // Room / table tabs
    var tForm = $('#tableForm'), tDate = $('#tDate'), tMsg = $('#tableMsg');
    var tabs = $$('.reserve-tabs .rt');
    function showTab(name) {
      tabs.forEach(function (t) {
        var on = t.dataset.tab === name;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', String(on));
      });
      var sw = $('.rt-switch');
      if (sw) sw.setAttribute('data-active', name); // slides the gold thumb
      form.hidden = name !== 'room';
      if (tForm) tForm.hidden = name !== 'table';
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { showTab(t.dataset.tab); }); });
    $$('[data-book]').forEach(function (a) {
      a.addEventListener('click', function () { showTab(a.dataset.book); });
    });
    if (tForm && tDate) {
      tDate.min = iso(today); tDate.value = iso(today);
      tForm.addEventListener('submit', function (e) {
        e.preventDefault();
        tMsg.textContent = '';
        if (!tDate.value) { tMsg.textContent = 'Please choose a date.'; return; }
        var text = 'Hello Hotel Mulberry Tree, I would like to reserve a table.\n' +
          'Date: ' + pretty(tDate.value) + '\nTime: ' + $('#tTime').value +
          '\nGuests: ' + $('#tGuests').value + '\nOccasion: ' + $('#tOcc').value;
        window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
      });
    }

    $$('[data-room]').forEach(function (b) {
      b.addEventListener('click', function () {
        $('#roomType').value = b.dataset.room;
        setTimeout(function () { inEl.focus({ preventScroll: true }); }, 900);
      });
    });
  }

  /* ---------- Scroll reveals ---------- */
  function initReveal() {
    var items = $$('.rv, .mask, .display, .bq-giant, .ftr-word');
    if (!('IntersectionObserver' in window) || reduce) { items.forEach(function (el) { el.classList.add('in'); }); return; }
    // A fully clipped .mask has no visible area, so watch a stand-in (its parent) instead.
    var proxyOf = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var targets = proxyOf.get(en.target);
        if (targets) {
          targets.forEach(function (m, k) { m.style.transitionDelay = (k * 0.18) + 's'; m.classList.add('in'); });
          if (en.target.matches('.rv, .display')) en.target.classList.add('in'); // host is revealable too
          proxyOf.delete(en.target); io.unobserve(en.target);
          return;
        }
        var el = en.target;
        if (el.classList.contains('rv') && el.parentElement) {
          var sib = $$(':scope > .rv', el.parentElement);
          el.style.transitionDelay = Math.min(sib.indexOf(el), 5) * 0.1 + 's';
          setTimeout(function () { el.style.transitionDelay = ''; }, 2000);
        }
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
    items.forEach(function (el) {
      if (el.classList.contains('mask')) {
        var host = el.parentElement;
        if (!proxyOf.has(host)) { proxyOf.set(host, []); io.observe(host); }
        proxyOf.get(host).push(el);
      } else io.observe(el);
    });
  }

  /* ---------- Parallax (single rAF, only visible elements) ---------- */
  function initParallax() {
    if (reduce) return;
    var ys = $$('[data-speed]'), xs = $$('[data-xspeed]');
    var all = ys.concat(xs);
    var visible = new Set();
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
        tick();
      }, { rootMargin: '20% 0px' });
      all.forEach(function (el) { io.observe(el.parentElement || el); el.parentElement.__px = el; });
    }
    var ticking = false;
    function tick() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var vh = window.innerHeight;
        visible.forEach(function (host) {
          var el = host.__px; if (!el) return;
          var r = host.getBoundingClientRect();
          var offset = (r.top + r.height / 2 - vh / 2);
          if (el.hasAttribute('data-xspeed')) {
            el.style.transform = 'translate3d(' + (offset * Number(el.dataset.xspeed)) + 'px,0,0)';
          } else {
            el.style.transform = 'translate3d(0,' + (offset * Number(el.dataset.speed)) + 'px,0)';
          }
        });
        ticking = false;
      });
    }
    window.addEventListener('scroll', tick, { passive: true });
    window.addEventListener('resize', tick);
  }

  /* ---------- 3. Rooms rail ---------- */
  function initRooms() {
    var rail = $('#roomsRail');
    if (!rail) return;
    var cards = $$('.room', rail), bar = $('#roomsBar'), cur = $('#roomsCur');
    var prevBtn = $('[data-rooms="-1"]'), nextBtn = $('[data-rooms="1"]');

    function step() { return cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : rail.clientWidth; }
    function max() { return rail.scrollWidth - rail.clientWidth; }
    function go(dir) { rail.scrollBy({ left: dir * step(), behavior: reduce ? 'auto' : 'smooth' }); }

    function update() {
      var m = max(), x = rail.scrollLeft;
      var idx = clamp(Math.round(x / step()), 0, cards.length - 1);
      if (cur) cur.textContent = '0' + (idx + 1);
      var ctrl = $('.rooms-ctrl'); if (ctrl) ctrl.classList.toggle('is-static', m <= 4);
      var w = Math.min(100, rail.clientWidth / rail.scrollWidth * 100);
      if (bar) bar.style.width = w + '%';
      if (bar) bar.style.transform = 'translateX(' + (m > 0 ? (x / m) * (100 / w - 1) * 100 : 0) + '%)';
      prevBtn.disabled = x <= 4;
      nextBtn.disabled = x >= m - 4;
    }
    var t = false;
    rail.addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(function () { update(); t = false; }); } }, { passive: true });
    window.addEventListener('resize', update);
    prevBtn.addEventListener('click', function () { go(-1); });
    nextBtn.addEventListener('click', function () { go(1); });
    rail.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });

    // Mouse drag
    var down = false, moved = false, sx = 0, sl = 0;
    rail.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.target.closest('a, button')) return;
      down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; rail.classList.add('is-dragging'); }
      if (moved) rail.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      if (moved) {
        rail.classList.remove('is-dragging');
        rail.scrollTo({ left: Math.round(rail.scrollLeft / step()) * step(), behavior: 'smooth' });
      }
    });
    rail.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    rail.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // Clicking anywhere on a card opens that room's page (its buttons keep their own actions;
    // a drag is already swallowed by the capture listener above).
    cards.forEach(function (c) {
      var link = $('.room-link', c);
      if (!link) return;
      c.addEventListener('click', function (e) {
        if (e.target.closest('a, button')) return;
        link.click();
      });
    });
    update();
  }

  /* ---------- 4. Reels ---------- */
  function initReels() {
    var rail = $('#reelRail');
    if (!rail) return;
    var reels = $$('.reel', rail), dotsWrap = $('#reelsDots');
    var center = 0;
    reels.forEach(function () { dotsWrap.appendChild(doc.createElement('i')); });
    var dots = $$('i', dotsWrap);

    function build(reel, target, sound) {
      target.innerHTML = '';
      var src = reel.getAttribute('data-video');
      if (src) {
        var v = doc.createElement('video');
        v.muted = !sound; v.loop = !sound; v.playsInline = true; v.setAttribute('playsinline', '');
        v.preload = 'metadata'; v.poster = reel.dataset.poster; v.src = src;
        target.appendChild(v);
        return v;
      }
      var img = doc.createElement('img');
      img.src = reel.dataset.poster; img.alt = reel.dataset.caption || ''; img.decoding = 'async';
      target.appendChild(img);
      return null;
    }

    // Lazy-build media near the viewport
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (e) {
          var m = $('.reel-media', e.target);
          if (e.isIntersecting && !m.firstChild) {
            var nv = build(e.target, m, false);
            if (nv && e.target.classList.contains('is-center') && !reduce) playSafe(nv);
          }
          if (!e.isIntersecting) { var v = $('video', m); if (v) v.pause(); }
        });
      }, { rootMargin: '300px' });
      reels.forEach(function (r) { io.observe(r); });
    } else { reels.forEach(function (r) { build(r, $('.reel-media', r), false); }); }

    function centerOf(i) { return reels[i].offsetLeft - (rail.clientWidth - reels[i].offsetWidth) / 2; }
    function goTo(i) { rail.scrollTo({ left: centerOf(clamp(i, 0, reels.length - 1)), behavior: reduce ? 'auto' : 'smooth' }); }

    function update() {
      var mid = rail.scrollLeft + rail.clientWidth / 2;
      var step = reels[0].offsetWidth + 20, best = 0, bestD = Infinity;
      reels.forEach(function (r, i) {
        var d = (r.offsetLeft + r.offsetWidth / 2 - mid) / step;
        var a = Math.min(Math.abs(d), 2);
        r.style.setProperty('--s', (1 - Math.min(a, 1.4) * 0.13).toFixed(3));
        r.style.setProperty('--o', (1 - a * 0.28).toFixed(3));
        if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
      });
      if (best !== center || !reels[best].classList.contains('is-center')) {
        reels.forEach(function (r, i) { r.classList.toggle('is-center', i === best); });
        dots.forEach(function (d, i) { d.classList.toggle('on', i === best); });
        center = best;
        reels.forEach(function (r, i) { var v = $('video', r); if (v) { if (i === best && !reduce) playSafe(v); else v.pause(); } });
        arm();
      }
    }
    var t = false;
    rail.addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(function () { update(); t = false; }); } }, { passive: true });
    window.addEventListener('resize', update);
    $$('[data-reels]').forEach(function (b) { b.addEventListener('click', function () { goTo(center + Number(b.dataset.reels)); }); });

    // Start on the second reel so the gallery opens as a composition
    requestAnimationFrame(function () { rail.scrollLeft = centerOf(Math.min(2, reels.length - 1)); update(); });

    if (fine) {
      reels.forEach(function (r) {
        r.addEventListener('mouseenter', function () { var v = $('video', r); if (v) playSafe(v); });
        r.addEventListener('mouseleave', function () { var v = $('video', r); if (v && !r.classList.contains('is-center')) v.pause(); });
      });
    }

    /* Story viewer */
    var story = $('#story'), media = $('#storyMedia'), cap = $('#storyCap'), bars = $('#storyBars'), back = $('#storyBackdrop');
    var si = 0, timer = null, lastFocus = null;
    reels.forEach(function () { var s = doc.createElement('span'); s.appendChild(doc.createElement('i')); bars.appendChild(s); });
    var barEls = $$('span', bars);

    function show(i) {
      if (i < 0) i = 0;
      if (i >= reels.length) { close(); return; }
      si = i; clearTimeout(timer);
      var r = reels[i];
      back.style.backgroundImage = 'url("' + r.dataset.poster + '")';
      cap.textContent = r.dataset.caption || '';
      barEls.forEach(function (b, j) { b.className = j < i ? 'done' : ''; });
      var v = build(r, media, true);
      void barEls[i].offsetWidth;
      if (v) {
        v.addEventListener('loadedmetadata', function () { story.style.setProperty('--dur', (v.duration * 1000) + 'ms'); barEls[i].className = 'run'; });
        v.addEventListener('ended', function () { show(si + 1); });
        playSafe(v);
      } else {
        story.style.setProperty('--dur', '6000ms');
        barEls[i].className = 'run';
        timer = setTimeout(function () { show(si + 1); }, 6000);
      }
    }
    function open(i) {
      lastFocus = doc.activeElement;
      story.hidden = false; doc.body.classList.add('is-locked');
      $$('video', rail).forEach(function (v) { v.pause(); });
      arm();
      show(i);
      $('#storyClose').focus();
    }
    function close() {
      clearTimeout(timer);
      story.hidden = true; media.innerHTML = '';
      doc.body.classList.remove('is-locked');
      if (lastFocus) lastFocus.focus();
      var cv = $('video', reels[center]); if (cv && !reduce) playSafe(cv);
      arm();
    }
    reels.forEach(function (r, i) {
      r.addEventListener('click', function () { open(i); });
      r.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
    });
    $('#storyClose').addEventListener('click', close);
    back.addEventListener('click', close);
    $$('[data-story]', story).forEach(function (b) { b.addEventListener('click', function () { show(si + Number(b.dataset.story)); }); });
    doc.addEventListener('keydown', function (e) {
      if (story.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(si + 1);
      if (e.key === 'ArrowLeft') show(si - 1);
    });
    var ty = 0;
    story.addEventListener('touchstart', function (e) { ty = e.touches[0].clientY; }, { passive: true });
    story.addEventListener('touchend', function (e) { if (e.changedTouches[0].clientY - ty > 90) close(); }, { passive: true });

    /* Auto-scroll: the rail moves to the next reel on its own (a thin bar shows the countdown).
       It waits while the visitor hovers, swipes, uses the arrows or watches a story,
       and only runs while the section is on screen. */
    var AUTO_MS = 5000, autoT = null, resumeT = null, hold = false, inView = false;
    reels.forEach(function (r) {
      var bar = doc.createElement('span');
      bar.className = 'reel-progress'; bar.setAttribute('aria-hidden', 'true');
      bar.appendChild(doc.createElement('i'));
      r.appendChild(bar);
    });
    function durOf(r) {
      var v = $('video', r);
      return v && isFinite(v.duration) && v.duration > 0 ? clamp(v.duration * 1000, 4000, 12000) : AUTO_MS;
    }
    function arm() {
      clearTimeout(autoT);
      reels.forEach(function (r) { r.classList.remove('is-auto'); });
      if (reduce || !inView || hold || !story.hidden || doc.hidden) return;
      var r = reels[center], ms = durOf(r);
      r.style.setProperty('--auto', ms + 'ms');
      void r.offsetWidth;                 // restart the countdown bar
      r.classList.add('is-auto');
      autoT = setTimeout(function () { goTo(center + 1 >= reels.length ? 0 : center + 1); }, ms);
    }
    function pauseFor(ms) {
      hold = true; arm();
      clearTimeout(resumeT);
      resumeT = setTimeout(function () { hold = fine && rail.matches(':hover'); arm(); }, ms);
    }
    if (fine) {
      rail.addEventListener('mouseenter', function () { hold = true; arm(); });
      rail.addEventListener('mouseleave', function () { clearTimeout(resumeT); hold = false; arm(); });
    }
    ['pointerdown', 'touchstart', 'wheel'].forEach(function (ev) { rail.addEventListener(ev, function () { pauseFor(7000); }, { passive: true }); });
    $$('[data-reels]').forEach(function (b) { b.addEventListener('click', function () { pauseFor(7000); }); });
    doc.addEventListener('visibilitychange', arm);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        inView = en[0].isIntersecting;
        var cv = $('video', reels[center]);
        if (cv) { if (inView && !reduce) playSafe(cv); else cv.pause(); }
        arm();
      }, { threshold: 0.35 }).observe(rail);
    } else { inView = true; }
  }

  /* ---------- 5. Banquet: cursor-following image on occasions ---------- */


  /* ---------- 6. Restaurant: menu swaps the hero frame ---------- */
  function initDining() {
    var list = $('#menuList'), img = $('#dishImg'), tag = $('#dishTag');
    if (!list || !img) return;
    var items = $$('li', list), current = 0, swapTimer = null;
    var preloaded = false;
    function preload() { if (preloaded) return; preloaded = true; items.forEach(function (li) { var p = new Image(); p.src = li.dataset.img; }); }

    function select(i) {
      if (i === current) return;
      preload();
      items[current].classList.remove('is-active');
      items[i].classList.add('is-active');
      current = i;
      clearTimeout(swapTimer);
      img.classList.add('swap');
      swapTimer = setTimeout(function () {
        img.src = items[i].dataset.img;
        img.alt = $('.ml-name', items[i]).textContent;
        tag.textContent = items[i].dataset.tag;
        var done = function () { img.classList.remove('swap'); };
        if (img.complete) requestAnimationFrame(done); else img.onload = done;
      }, 320);
    }
    items.forEach(function (li, i) {
      li.tabIndex = 0;
      li.addEventListener('mouseenter', function () { select(i); });
      li.addEventListener('focus', function () { select(i); });
      li.addEventListener('click', function () { select(i); });
    });
    list.addEventListener('mouseenter', preload, { once: true });
  }

  /* ---------- Boot ---------- */
  function init() {
    // The loader is armed first so nothing below can ever keep it on screen.
    initLoader(function () { safe(function () { hero.start(); }); safe(initReveal); });
    var y = $('#year'); if (y) y.textContent = new Date().getFullYear();
    [initCursor, initMagnetic, initHeader, initMenu, initHero, initBooking,
     initRooms, initReels, initDining, initParallax].forEach(safe);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
