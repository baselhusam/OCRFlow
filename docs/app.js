/* OCRFlow landing page interactions. No dependencies. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var reduced = function () { return reduceMQ.matches; };
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var announcer = $('#announcer');
  var announce = function (msg) {
    if (!announcer) return;
    announcer.textContent = '';
    setTimeout(function () { announcer.textContent = msg; }, 30);
  };

  /* ------------------------------------------------------------ theme */
  var themeBtn = $('#themeToggle');
  var syncThemeBtn = function () {
    var t = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    if (themeBtn) themeBtn.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  };
  syncThemeBtn();
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('ocrflow-theme', next); } catch (e) {}
      syncThemeBtn();
    });
  }
  // Follow the OS while the visitor has not chosen a theme.
  if (window.matchMedia) {
    var schemeMQ = window.matchMedia('(prefers-color-scheme: light)');
    var onScheme = function (e) {
      var saved = null;
      try { saved = localStorage.getItem('ocrflow-theme'); } catch (err) {}
      if (saved) return;
      root.setAttribute('data-theme', e.matches ? 'light' : 'dark');
      syncThemeBtn();
    };
    if (schemeMQ.addEventListener) schemeMQ.addEventListener('change', onScheme);
    else if (schemeMQ.addListener) schemeMQ.addListener(onScheme);
  }

  /* ------------------------------------------------------- mobile menu */
  var menuBtn = $('#menuBtn');
  var menu = $('#mobileMenu');
  var setMenu = function (open) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
  };
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1040) setMenu(false); });
  }

  /* ------------------------------------------- nav state + back to top */
  var nav = $('#nav');
  var toTop = $('#toTop');
  var heroWin = $('#heroWindow');
  var ticking = false;
  var onScroll = function () {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle('is-scrolled', y > 8);
    if (toTop) toTop.classList.toggle('is-visible', y > 900);
    if (heroWin && !reduced()) {
      var p = Math.min(1, y / 520);
      heroWin.style.setProperty('--tilt', (6 * (1 - p)).toFixed(2) + 'deg');
      heroWin.style.setProperty('--scale', (0.98 + 0.02 * p).toFixed(4));
    }
    ticking = false;
  };
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener('click', function () {
      var main = $('#main');
      setTimeout(function () { if (main) main.focus({ preventScroll: true }); }, 400);
    });
  }

  var hero = $('.hero');
  if (hero) setTimeout(function () { hero.classList.add('is-ready'); }, 700);

  /* -------------------------------------------- active section in nav */
  var navLinks = $$('.nav__links a');
  if ('IntersectionObserver' in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var sections = Object.keys(byId).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var visible = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      var current = null;
      sections.forEach(function (s) { if (visible[s.id] && !current) current = s.id; });
      navLinks.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + current;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ------------------------------------------------------ scroll reveal */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced()) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------------------------------- tabs */
  // WAI-ARIA tabs with roving tabindex and automatic activation.
  var onTabChange = [];
  $$('[role="tablist"]').forEach(function (list) {
    var tabs = $$('[role="tab"]', list);
    var vertical = list.getAttribute('aria-orientation') === 'vertical';
    var select = function (tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) {
        tab.focus();
        if (tab.scrollIntoView && list.scrollWidth > list.clientWidth) {
          tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
        }
      }
      onTabChange.forEach(function (fn) { fn(list, tab); });
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var k = e.key, n = null;
        var next = vertical ? ['ArrowDown', 'ArrowRight'] : ['ArrowRight', 'ArrowDown'];
        var prev = vertical ? ['ArrowUp', 'ArrowLeft'] : ['ArrowLeft', 'ArrowUp'];
        if (next.indexOf(k) > -1) n = (i + 1) % tabs.length;
        else if (prev.indexOf(k) > -1) n = (i - 1 + tabs.length) % tabs.length;
        else if (k === 'Home') n = 0;
        else if (k === 'End') n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); select(tabs[n], true); }
      });
    });
  });

  /* ------------------------------------------- loops: play when visible */
  var loops = $$('video.loop');
  var loopVisible = new WeakMap();
  var syncLoop = function (v) {
    var panel = v.closest('[role="tabpanel"]');
    var shown = !panel || !panel.hidden;
    if (shown && loopVisible.get(v) && !reduced()) {
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    } else if (!v.paused) {
      v.pause();
    }
  };
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { loopVisible.set(e.target, e.isIntersecting); syncLoop(e.target); });
    }, { threshold: 0.35 });
    loops.forEach(function (v) { vio.observe(v); });
  }
  onTabChange.push(function () { loops.forEach(syncLoop); });
  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', function () { loops.forEach(syncLoop); });

  /* -------------------------------------------------------------- film */
  var film = $('#film-video');
  var filmPlay = $('#filmPlay');
  if (film && filmPlay) {
    filmPlay.addEventListener('click', function () {
      filmPlay.hidden = true;
      film.controls = true;
      var p = film.play();
      if (p && p.catch) p.catch(function () {});
      film.focus();
    });
    film.addEventListener('play', function () { filmPlay.hidden = true; film.controls = true; });
  }

  /* -------------------------------------------------------------- copy */
  var copyText = function (text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  };
  $$('[data-copy]').forEach(function (btn) {
    btn.setAttribute('aria-label', 'Copy code to clipboard');
    btn.addEventListener('click', function () {
      var scope = btn.parentElement;
      // A copy button in a tabbed code box copies whichever panel is showing.
      if (btn.getAttribute('data-copy') === 'tabs') {
        var box = btn.closest('.codebox');
        scope = box && $$('[role="tabpanel"]', box).filter(function (p) { return !p.hidden; })[0];
      }
      var code = scope && scope.querySelector('pre code');
      if (!code) return;
      copyText(code.textContent.replace(/\s+$/, '') + '\n').then(function () {
        btn.textContent = 'Copied';
        btn.classList.add('is-copied');
        announce('Copied to clipboard');
        clearTimeout(btn._t);
        btn._t = setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('is-copied'); }, 1600);
      }, function () {
        btn.textContent = 'Press Ctrl+C';
        var range = document.createRange(); range.selectNodeContents(code);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
        setTimeout(function () { btn.textContent = 'Copy'; }, 2200);
      });
    });
  });

  /* ------------------------------------------ engine matrix + filter */
  var matrix = $('#engineMatrix');
  if (matrix) {
    var rows = $$('.m-row', matrix);
    var countEl = $('#engineCount');
    var hwNames = { nvidia: 'NVIDIA', amd: 'AMD', apple: 'Apple Silicon', cpu: 'CPU only' };
    // Detail rows start collapsed once JS is running; without JS they stay open.
    $$('.m-toggle', matrix).forEach(function (btn) {
      var more = document.getElementById(btn.getAttribute('aria-controls'));
      if (!more) return;
      more.hidden = true;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        more.hidden = !open;
        btn.closest('tr').classList.toggle('is-open', open);
      });
    });
    var applyHw = function (hw) {
      matrix.setAttribute('data-hw', hw);
      var usable = 0;
      rows.forEach(function (r) {
        var no = hw !== 'any' && r.getAttribute('data-' + hw) === 'no';
        r.classList.toggle('is-unsupported', no);
        if (!no) usable++;
      });
      if (countEl) {
        countEl.textContent = hw === 'any'
          ? rows.length + ' local engines'
          : usable + ' of ' + rows.length + ' run on ' + hwNames[hw];
      }
    };
    $$('.seg__btn[data-hw]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.seg__btn[data-hw]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        applyHw(b.getAttribute('data-hw'));
      });
    });
    applyHw('any');
  }

  /* --------------------------------- open folded sections from a link */
  var openFromHash = function () {
    var id = (location.hash || '').slice(1);
    var el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS' && !el.open) el.open = true;
  };
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  /* --------------------------------------------- interactive pipeline */
  var flow = $('#flow');
  if (flow) {
    var nodes = $$('.fnode', flow);
    var wires = $$('.fwire', flow);
    var runBtn = $('#flowRun');
    var resetBtn = $('#flowReset');
    var statusEl = $('#flowStatus');
    var bar = $('#flowBar');
    var jsonLines = $$('.jl', flow);
    var timers = [];
    var names = nodes.map(function (n) { return n.querySelector('b').textContent; });
    var clearTimers = function () { timers.forEach(clearTimeout); timers = []; };
    var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };

    var setNode = function (node, s) {
      node.setAttribute('data-state', s);
      var pill = node.querySelector('[data-pill]');
      var count = node.querySelector('[data-count]');
      pill.textContent = s === 'idle' ? 'Idle' : s === 'queued' ? 'Queued' : s === 'running' ? 'Running' : 'Done';
      count.textContent = s === 'done' ? node.getAttribute('data-done') : '';
    };
    var setWire = function (i, s) {
      if (!wires[i]) return;
      wires[i].classList.toggle('is-live', s === 'live');
      wires[i].classList.toggle('is-done', s === 'done');
    };
    var reset = function () {
      clearTimers();
      flow.setAttribute('data-state', 'idle');
      flow.setAttribute('data-json', 'hidden');
      nodes.forEach(function (n) { setNode(n, 'idle'); });
      wires.forEach(function (w, i) { setWire(i, 'idle'); });
      jsonLines.forEach(function (l) { l.classList.remove('is-on'); });
      if (bar) bar.style.width = '0%';
      statusEl.textContent = 'Ready · ' + nodes.length + ' steps';
      runBtn.disabled = false;
      runBtn.querySelector('span').textContent = 'Run pipeline';
    };
    var finish = function () {
      flow.setAttribute('data-state', 'done');
      nodes.forEach(function (n) { setNode(n, 'done'); });
      wires.forEach(function (w, i) { setWire(i, 'done'); });
      jsonLines.forEach(function (l) { l.classList.add('is-on'); });
      if (bar) bar.style.width = '100%';
      statusEl.textContent = 'Done · ' + nodes.length + ' steps';
      runBtn.disabled = false;
      runBtn.querySelector('span').textContent = 'Run again';
    };
    var run = function () {
      reset();
      if (reduced()) { finish(); return; }
      runBtn.disabled = true;
      flow.setAttribute('data-state', 'running');
      nodes.forEach(function (n) { setNode(n, 'queued'); });
      var t = 250;
      var step = 1100;
      nodes.forEach(function (node, i) {
        later(function () {
          if (i > 0) { setWire(i - 1, 'done'); setNode(nodes[i - 1], 'done'); }
          setNode(node, 'running');
          if (wires[i]) setWire(i, 'live');
          statusEl.textContent = names[i] + ' · ' + (i + 1) + '/' + nodes.length;
          if (bar) bar.style.width = ((i + 0.5) / nodes.length * 100) + '%';
        }, t + i * step);
      });
      var end = t + nodes.length * step;
      later(function () {
        setNode(nodes[nodes.length - 1], 'done');
        jsonLines.forEach(function (l, j) { later(function () { l.classList.add('is-on'); }, j * 110); });
      }, end - 150);
      later(finish, end + jsonLines.length * 110);
    };

    runBtn.addEventListener('click', run);
    resetBtn.addEventListener('click', reset);
    reset();

    // Play once when the demo first scrolls into view.
    if ('IntersectionObserver' in window && !reduced()) {
      var fio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { fio.disconnect(); run(); }
        });
      }, { threshold: 0.45 });
      fio.observe(flow);
    } else {
      finish();
    }
  }

  /* ---------------------------------------------------- GitHub stars */
  var starEl = $('#starCount');
  if (starEl && window.fetch) {
    var showStars = function (n) {
      if (typeof n !== 'number' || n < 1) return;
      starEl.textContent = n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n);
      starEl.hidden = false;
      starEl.setAttribute('aria-label', n + ' stars');
    };
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem('ocrflow-stars') || 'null'); } catch (e) {}
    if (cached && Date.now() - cached.t < 3600000) {
      showStars(cached.n);
    } else {
      fetch('https://api.github.com/repos/baselhusam/OCRFlow', { headers: { Accept: 'application/vnd.github+json' } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d) return;
          showStars(d.stargazers_count);
          try { sessionStorage.setItem('ocrflow-stars', JSON.stringify({ n: d.stargazers_count, t: Date.now() })); } catch (e) {}
        })
        .catch(function () {});
    }
  }
})();
