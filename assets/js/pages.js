/* =========================================================
   HOTEL MULBERRY TREE — shared page interactions
   Runs after home.js on every page. Vanilla JS, no dependencies.
   ========================================================= */
(function () {
  'use strict';

  var doc = document, body = doc.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WHATSAPP = '918977036500';

  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function safe(fn) { try { fn(); } catch (err) { console.error(err); } }
  function fileOf(url) { return url.pathname.split('/').pop() || 'index.html'; }
  var here = fileOf(new URL(location.href));

  /* One rAF-throttled scroll loop shared by every scroll effect */
  var onScroll = [];
  var ticking = false;
  function runScroll() { ticking = false; onScroll.forEach(function (fn) { safe(fn); }); }
  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(runScroll); } }
  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick);

  /* ---------- Mark the current page in the navigation ---------- */
  function initActive() {
    $$('.nav > ul > li > a, .menu-nav ol > li > a').forEach(function (a) {
      var u = new URL(a.getAttribute('href'), location.href);
      var f = fileOf(u);
      if (!u.hash && (f === here || f === body.dataset.parent)) a.setAttribute('aria-current', 'page');
    });
    // Sub-menu links to this exact page
    $$('.nav-sub a, .menu-subs a').forEach(function (a) {
      var u = new URL(a.getAttribute('href'), location.href);
      if (!u.hash && fileOf(u) === here) a.setAttribute('aria-current', 'page');
    });
  }

  /* ---------- Rooms / Events: a click opens the dropdown instead of leaving the page ---------- */
  function initDropdowns() {
    var items = $$('.nav .has-sub').filter(function (li) { return $('.nav-toggle', li); });
    function setOpen(li, open) {
      li.classList.toggle('is-open', open);
      $('.nav-toggle', li).setAttribute('aria-expanded', String(open));
    }
    items.forEach(function (li) {
      $('.nav-toggle', li).addEventListener('click', function (e) {
        e.preventDefault();
        var open = !li.classList.contains('is-open');
        items.forEach(function (x) { if (x !== li) setOpen(x, false); });
        setOpen(li, open);
      });
      li.addEventListener('mouseleave', function () { setOpen(li, false); });
    });
    doc.addEventListener('click', function (e) {
      if (!e.target.closest('.nav .has-sub')) items.forEach(function (x) { setOpen(x, false); });
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') items.forEach(function (x) { setOpen(x, false); });
    });

    // Full-screen menu: the label expands its sub-links
    var toggles = $$('.menu-nav .menu-toggle');
    toggles.forEach(function (t) {
      t.addEventListener('click', function (e) {
        e.preventDefault();
        var li = t.parentElement, open = !li.classList.contains('is-open');
        toggles.forEach(function (x) { x.parentElement.classList.remove('is-open'); x.setAttribute('aria-expanded', 'false'); });
        li.classList.toggle('is-open', open);
        t.setAttribute('aria-expanded', String(open));
      });
    });
  }

  /* ---------- Page transitions: a curtain rises, then the next page loads ---------- */
  function initTransitions() {
    var pt = doc.createElement('div');
    pt.className = 'pt';
    pt.setAttribute('aria-hidden', 'true');
    pt.innerHTML = '<img src="assets/images/logo-mark.png" alt="" width="64" height="61">';
    body.appendChild(pt);

    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var u = new URL(a.getAttribute('href'), location.href);
      if (u.origin !== location.origin || !/(\.html|\/)$/.test(u.pathname)) return;
      if (fileOf(u) === here) {
        if (u.hash) return; // in-page anchor: let the browser scroll
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        return;
      }
      e.preventDefault();
      body.classList.add('is-leaving');
      setTimeout(function () { location.href = u.href; }, reduce ? 0 : 620);
    });
    // Coming back through the browser cache: drop the curtain.
    window.addEventListener('pageshow', function (e) { if (e.persisted) body.classList.remove('is-leaving'); });
  }

  /* ---------- Sticky sub navigation with a sliding underline ---------- */
  function initSubnav() {
    var nav = $('.subnav');
    if (!nav) return;
    var hdr = $('#hdr');
    var inner = $('.subnav-in', nav), bar = $('.subnav-bar', nav);
    var links = $$('a[href^="#"]', nav);
    var targets = links.map(function (a) { return $(a.getAttribute('href')); });
    var current = null;

    function place(a) {
      if (a === current) return;
      current = a;
      links.forEach(function (l) { l.classList.toggle('is-on', l === a); });
      if (!a) { bar.style.width = '0'; return; }
      bar.style.width = a.offsetWidth + 'px';
      bar.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      if (inner.scrollWidth > inner.clientWidth) inner.scrollTo({ left: Math.max(0, a.offsetLeft - 24), behavior: reduce ? 'auto' : 'smooth' });
    }
    onScroll.push(function () {
      var h = hdr && !hdr.classList.contains('is-hidden') ? Math.max(0, hdr.getBoundingClientRect().bottom) : 0;
      nav.style.setProperty('--hdr-h', h + 'px');
      var line = window.innerHeight * 0.38, active = null;
      targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= line) active = links[i]; });
      place(active);
    });
    window.addEventListener('resize', function () { var a = current; current = null; place(a); });
  }

  /* ---------- Room galleries ---------- */
  function initGalleries() {
    $$('.rm-gal').forEach(function (g) {
      var imgs = $$('.rm-main img', g), btns = $$('.rm-thumbs button', g);
      btns.forEach(function (b, i) {
        b.addEventListener('click', function () {
          imgs.forEach(function (im, j) { im.classList.toggle('is-on', i === j); });
          btns.forEach(function (x, j) { x.classList.toggle('is-on', i === j); x.setAttribute('aria-pressed', String(i === j)); });
        });
      });
    });
  }

  /* ---------- Expanding pillars ---------- */
  function initPillars() {
    $$('.pillars').forEach(function (w) {
      var ps = $$('.pillar', w);
      function open(p) { ps.forEach(function (x) { x.classList.toggle('is-open', x === p); }); }
      ps.forEach(function (p) {
        p.addEventListener('mouseenter', function () { open(p); });
        p.addEventListener('focusin', function () { open(p); });
      });
    });
  }

  /* ---------- Progress lines that draw as you scroll ---------- */
  function progressOf(el) {
    var r = el.getBoundingClientRect(), vh = window.innerHeight;
    return Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.3)));
  }
  function initProgress() {
    $$('.steps').forEach(function (s) {
      var items = $$('.step', s);
      onScroll.push(function () {
        var p = progressOf(s);
        s.style.setProperty('--p', p.toFixed(3));
        items.forEach(function (it, i) { it.classList.toggle('is-lit', p >= (i / Math.max(1, items.length - 1)) * 0.9 + 0.04); });
      });
    });
    $$('.day').forEach(function (d) {
      onScroll.push(function () {
        d.style.setProperty('--w', d.clientWidth + 'px');
        d.style.setProperty('--p', progressOf(d).toFixed(3));
      });
    });
  }

  /* ---------- Enquiry forms: compose a WhatsApp message ---------- */
  function initForms() {
    function iso(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
    function pretty(v) { return new Date(v + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
    $$('form[data-wa]').forEach(function (f) {
      var msg = $('.form-msg', f);
      $$('input[type="date"]', f).forEach(function (d) { d.min = iso(new Date()); });
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var missing = $$('[required]', f).filter(function (el) { return !el.value.trim(); });
        if (missing.length) {
          msg.textContent = 'Please add your ' + missing.map(function (el) { return (el.dataset.label || el.name).toLowerCase(); }).join(', ') + '.';
          missing[0].focus();
          return;
        }
        var lines = [f.dataset.wa];
        $$('[name]', f).forEach(function (el) {
          var v = el.value.trim();
          if (v) lines.push((el.dataset.label || el.name) + ': ' + (el.type === 'date' ? pretty(v) : v));
        });
        msg.textContent = 'Opening WhatsApp with your details…';
        window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
      });
    });
  }

  /* ---------- Open the table tab first where the page asks for it ---------- */
  function initBookingDefault() {
    var room = $('#roomType');
    if (room && body.dataset.room) room.value = body.dataset.room; // single-room pages pick their room
    if (body.dataset.book !== 'table') return;
    var t = $('.reserve-tabs [data-tab="table"]');
    if (t) t.click();
  }

  [initActive, initDropdowns, initTransitions, initSubnav, initGalleries, initPillars, initProgress, initForms, initBookingDefault].forEach(safe);
  requestTick();
})();
