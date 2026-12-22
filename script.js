/* ==========================================================
   LOS CAPIBARAS — script.js (vanilla, sin librerías externas)
   ========================================================== */

/* Único lugar donde vive el número de WhatsApp (formato internacional, sin +) */
const WHATSAPP_NUMBER = "525644856452";

(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var ease3 = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = mqReduce.matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var mqPin = window.matchMedia('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
  var mqDesk = window.matchMedia('(min-width: 1024px)');
  var mqMobile = window.matchMedia('(max-width: 699px)');
  if (reduce) root.classList.add('reduce');

  /* ---------- WhatsApp ---------- */
  function waUrl(text) { return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text); }
  function initWA() {
    var els = $$('[data-wa]');
    if (!WHATSAPP_NUMBER) {
      els.forEach(function (el) { el.style.display = 'none'; });
      var waf = $('#waf'); if (waf) waf.classList.add('is-off');
      var sb = $('#sendBtn'); if (sb) sb.hidden = true;
      var nw = $('#noWa'); if (nw) nw.hidden = false;
      return;
    }
    els.forEach(function (el) {
      el.setAttribute('href', waUrl(el.getAttribute('data-wa')));
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    });
  }

  /* ---------- Cargador: arranque de motor (≤ 2.2 s) ---------- */
  function initLoader() {
    var L = $('#loader'); if (!L) { root.classList.add('is-ready'); return; }
    var needle = $('#ldNeedle'), pct = $('#ldPct'), ticks = $('#ldTicks');
    var finished = false, removed = false;
    if (ticks) {
      var h = '';
      for (var i = 0; i <= 16; i++) {
        var v = i / 2, a = (-120 + i * 15) * Math.PI / 180, major = i % 2 === 0;
        var r1 = major ? 76 : 82, r2 = 90;
        var x1 = 110 + r1 * Math.sin(a), y1 = 110 - r1 * Math.cos(a), x2 = 110 + r2 * Math.sin(a), y2 = 110 - r2 * Math.cos(a);
        h += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"' + (v >= 6.5 ? ' stroke="#E5322D"' : '') + '/>';
      }
      ticks.innerHTML = h;
    }
    function remove() { if (removed) return; removed = true; L.style.display = 'none'; }
    function finish() {
      if (finished) return; finished = true;
      root.classList.add('is-ready');
      L.classList.add('is-open');
      setTimeout(remove, 650);
    }
    // respaldos duros (aunque rAF se pause)
    setTimeout(finish, 2000);
    setTimeout(remove, 2300);
    if (reduce) { setTimeout(finish, 150); return; }
    var dur = 1550, t0 = null;
    function step(ts) {
      if (finished) return;
      if (t0 === null) t0 = ts;
      var k = clamp((ts - t0) / dur, 0, 1);
      var e = 1 - Math.pow(1 - k, 3);
      var bounce = k > .86 ? Math.sin((k - .86) / .14 * Math.PI) * .025 : 0;
      var ang = -120 + 240 * clamp(e + bounce, 0, 1.03);
      if (needle) needle.setAttribute('transform', 'rotate(' + ang.toFixed(2) + ' 110 110)');
      var p = Math.round(e * 100);
      if (pct) pct.textContent = ('00' + p).slice(-3);
      if (k < 1) requestAnimationFrame(step); else finish();
    }
    requestAnimationFrame(step);
  }

  /* ---------- Reveal con respaldo por geometría ---------- */
  var pendingReveal = [];
  function show(el) { el.classList.add('is-in'); }
  function initReveal() {
    // letras del CTA final
    $$('[data-reveal="letters"] .fl-line').forEach(function (line, li) {
      var txt = line.textContent, out = '';
      for (var i = 0; i < txt.length; i++) {
        var c = txt[i];
        out += c === ' ' ? ' ' : '<span class="lt" style="--i:' + (i + li * 11) + '">' + c + '</span>';
      }
      line.innerHTML = out;
    });
    pendingReveal = $$('[data-reveal],.pcard');
    if (reduce || !('IntersectionObserver' in window)) { pendingReveal.forEach(show); pendingReveal = []; return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
    }, { threshold: .15 });
    pendingReveal.forEach(function (el) { io.observe(el); });
    var raf = 0;
    function geo() {
      raf = 0;
      var H = window.innerHeight;
      pendingReveal = pendingReveal.filter(function (el) {
        if (el.classList.contains('is-in')) return false;
        var r = el.getBoundingClientRect();
        if (r.top < H * .94 && r.bottom > 0) { show(el); return false; }
        return true;
      });
    }
    function sched() { if (!raf) raf = requestAnimationFrame(geo); }
    window.addEventListener('scroll', sched, { passive: true });
    window.addEventListener('resize', sched);
    setTimeout(geo, 2000);
    setTimeout(function () { pendingReveal.forEach(show); pendingReveal = []; $$('.hero [data-hero]').forEach(function () { }); }, 4000);
    window.revealGeo = geo;
  }

  /* ---------- Manifiesto: palabras que se encienden ---------- */
  var words = [];
  function initManifest() {
    var p = $('#manifestBig'); if (!p) return;
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) walk(n);
      });
    }
    walk(p);
    words = $$('.w', p);
    if (reduce) words.forEach(function (w) { w.classList.add('on'); });
  }
  function updManifest() {
    var p = $('#manifestBig'); if (!p || !words.length || reduce) return;
    var H = window.innerHeight, r = p.getBoundingClientRect();
    var prog = clamp((H * .85 - r.top) / (H * .5 + r.height * .5), 0, 1);
    var n = words.length;
    for (var i = 0; i < n; i++) {
      var on = prog > i / n;
      if (on !== words[i]._on) { words[i]._on = on; words[i].classList.toggle('on', on); }
    }
  }

  /* ---------- Header + menú ---------- */
  var hdr = $('#hdr'), lastY = 0;
  function updHeader(y) {
    if (!hdr) return;
    hdr.classList.toggle('is-glass', y > 40);
    var menuOpen = $('#menu') && $('#menu').classList.contains('is-open');
    if (y > lastY + 6 && y > 300 && !menuOpen) hdr.classList.add('is-hidden');
    else if (y < lastY - 4 || y < 300) hdr.classList.remove('is-hidden');
    lastY = y;
  }
  function initMenu() {
    var b = $('#burger'), m = $('#menu'); if (!b || !m) return;
    function set(open) {
      b.setAttribute('aria-expanded', open); b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.classList.toggle('is-open', open); m.setAttribute('aria-hidden', !open);
      document.body.style.overflow = open ? 'hidden' : '';
    }
    b.addEventListener('click', function () { set(b.getAttribute('aria-expanded') !== 'true'); });
    $$('a', m).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    mqDesk.addEventListener && mqDesk.addEventListener('change', function () { set(false); });
  }
  function initActiveLinks() {
    var links = $$('.hdr__nav a'); if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { links.forEach(function (l) { l.classList.remove('is-active'); }); if (map[e.target.id]) map[e.target.id].classList.add('is-active'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Cursor, botones magnéticos, tilt ---------- */
  function initCursor() {
    var c = $('#cursor'); if (!c || !finePointer || !mqDesk.matches || reduce) return;
    var x = 0, y = 0, tx = 0, ty = 0, label = c.firstElementChild;
    window.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; c.classList.add('on'); }, { passive: true });
    document.addEventListener('mouseleave', function () { c.classList.remove('on'); });
    document.addEventListener('pointerover', function (e) {
      var t = e.target.closest ? e.target.closest('[data-cursor="ver"],a,button,.btn') : null;
      if (!t) { c.classList.remove('big'); return; }
      label.textContent = t.getAttribute('data-cursor') === 'ver' ? 'VER' : '→';
      c.classList.add('big');
    });
    (function loop() { x = lerp(x, tx, .2); y = lerp(y, ty, .2); c.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; requestAnimationFrame(loop); })();
  }
  function initMagnet() {
    if (!finePointer || reduce) return;
    $$('[data-magnet]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        if (!mqDesk.matches) return;
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px,' + (((e.clientY - r.top - r.height / 2) * .25) - 2).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }
  function initTilt() {
    if (reduce) return;
    $$('[data-tilt]').forEach(function (el) {
      var base = el.classList.contains('photo-card') ? ' rotate(-4deg)' : '';
      if (finePointer) {
        el.addEventListener('pointermove', function (e) {
          var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          el.style.transform = 'perspective(900px) rotateX(' + ((.5 - py) * 16).toFixed(2) + 'deg) rotateY(' + ((px - .5) * 16).toFixed(2) + 'deg)' + base;
          el.style.setProperty('--mx', (px * 100) + '%'); el.style.setProperty('--my', (py * 100) + '%');
        });
        el.addEventListener('pointerleave', function () { el.style.transform = ''; });
      }
    });
    // táctiles: giro suave por orientación solo si no requiere permiso
    if (!finePointer && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function') {
      var card = $('.hero [data-tilt]');
      if (card) window.addEventListener('deviceorientation', function (e) {
        if (e.gamma == null) return;
        card.style.transform = 'perspective(900px) rotateX(' + clamp((e.beta - 45) * .15, -6, 6).toFixed(1) + 'deg) rotateY(' + clamp(e.gamma * .2, -6, 6).toFixed(1) + 'deg) rotate(-4deg)';
      }, { passive: true });
    }
  }

  /* ---------- Chispas (canvas) ---------- */
  function Sparks(canvas, o) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.o = o || {};
    this.parts = []; this.embers = []; this.visible = true; this.running = false; this.next = 0; this.w = 0; this.h = 0; this.dpr = 1;
    var self = this;
    this.resize();
    var n = mqMobile.matches ? Math.round((o.ambient || 28) / 2) : (o.ambient || 28);
    for (var i = 0; i < n; i++) this.embers.push(this.ember(true));
    window.addEventListener('resize', function () { self.resize(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { self.visible = es[0].isIntersecting; self.toggle(); }).observe(canvas);
    document.addEventListener('visibilitychange', function () { self.toggle(); });
    this.toggle();
  }
  Sparks.prototype.resize = function () {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.c.clientWidth; this.h = this.c.clientHeight;
    this.c.width = Math.max(1, this.w * this.dpr); this.c.height = Math.max(1, this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };
  Sparks.prototype.ember = function (init) {
    return { x: Math.random() * this.w, y: init ? Math.random() * this.h : this.h + 10, v: .15 + Math.random() * .45, ph: Math.random() * 6.28, r: .8 + Math.random() * 1.8, a: .25 + Math.random() * .5 };
  };
  Sparks.prototype.zone = function () {
    if (this.o.zone) { var z = this.o.zone(this.c.getBoundingClientRect()); if (z) return z; }
    return { x: this.w * .5, y: this.h * .5, w: this.w * .3, h: this.h * .2 };
  };
  Sparks.prototype.burst = function (x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = 2 + Math.random() * 5, life = 40 + Math.random() * 50;
      this.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: life, max: life });
    }
    if (this.parts.length > 400) this.parts.splice(0, this.parts.length - 400);
  };
  Sparks.prototype.toggle = function () {
    var should = this.visible && !document.hidden && !reduce;
    if (should && !this.running) { this.running = true; this.last = performance.now(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop); }
    else if (!should) this.running = false;
  };
  function sparkColor(k) { // k: 1 → 0
    if (k > .75) return '255,241,184'; if (k > .45) return '233,196,106'; if (k > .2) return '217,121,46'; return '229,50,45';
  }
  Sparks.prototype.loop = function (now) {
    if (!this.running) return;
    var ctx = this.ctx, w = this.w, h = this.h, i;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    if (now > this.next) {
      var z = this.zone();
      this.burst(z.x + (Math.random() - .5) * z.w, z.y + (Math.random() - .5) * z.h, 18 + Math.floor(Math.random() * 13));
      this.next = now + 1200 + Math.random() * 1200;
    }
    ctx.lineCap = 'round';
    for (i = this.parts.length - 1; i >= 0; i--) {
      var p = this.parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += .12; p.vx *= .985; p.life--;
      if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      var k = p.life / p.max;
      ctx.strokeStyle = 'rgba(' + sparkColor(k) + ',' + clamp(k * 1.4, 0, 1).toFixed(2) + ')';
      ctx.lineWidth = 1 + k * 1.4;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.8, p.y - p.vy * 1.8); ctx.stroke();
    }
    var t = now / 1000;
    for (i = 0; i < this.embers.length; i++) {
      var e = this.embers[i];
      e.y -= e.v; e.x += Math.sin(t + e.ph) * .3;
      if (e.y < -10) this.embers[i] = e = this.ember(false);
      ctx.fillStyle = 'rgba(' + (i % 3 ? '217,121,46' : '233,196,106') + ',' + (e.a * (.6 + .4 * Math.sin(t * 2 + e.ph))).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.283); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    requestAnimationFrame(this.loop);
  };
  function initSparks() {
    var c1 = $('#sparks'), hero = $('#inicio'), scene = $('#carWrap');
    if (c1 && !reduce) {
      var s1 = new Sparks(c1, {
        ambient: 28,
        zone: function (cr) {
          if (!scene) return null; var r = scene.getBoundingClientRect();
          return { x: r.left - cr.left + r.width * .5, y: r.top - cr.top + r.height * .5, w: r.width * .8, h: r.height * .5 };
        }
      });
      var lastEmit = 0;
      if (finePointer && hero) hero.addEventListener('pointermove', function (e) {
        var n = performance.now(); if (n - lastEmit < 60) return; lastEmit = n;
        var r = c1.getBoundingClientRect(); s1.burst(e.clientX - r.left, e.clientY - r.top, 2);
      }, { passive: true });
    }
    var c2 = $('#sparks2');
    if (c2 && !reduce) new Sparks(c2, { ambient: 14, zone: function () { return { x: c2.clientWidth * .5, y: c2.clientHeight * .62, w: c2.clientWidth * .5, h: 60 }; } });
  }

  /* ---------- Hero: hotspots y escena ---------- */
  function initHotspots() {
    var hs = $$('.hot'); if (!hs.length) return;
    var cur = 0;
    function set(i) { cur = i; hs.forEach(function (h, k) { h.classList.toggle('is-on', k === i); }); }
    hs.forEach(function (h, i) {
      h.addEventListener('mouseenter', function () { set(i); });
      h.addEventListener('click', function () { set(i); });
      h.addEventListener('focus', function () { set(i); });
    });
    if (!reduce) setInterval(function () { set((cur + 1) % hs.length); }, 2200);
  }

  /* ---------- Servicios ---------- */
  var svcPanels = [], svcCard, svcRail;
  function initServices() {
    svcPanels = $$('.svc__panel'); svcCard = $('#svcCard'); svcRail = $('#svcRail');
  }
  var svcActive = -1;
  function updServices() {
    var sec = $('#servicios'); if (!sec || !svcPanels.length) return;
    var H = window.innerHeight, sr = sec.getBoundingClientRect();
    var inView = sr.top < H * .7 && sr.bottom > H * .3;
    if (svcRail) svcRail.classList.toggle('is-vis', inView && !mqDesk.matches);
    if (sr.bottom < -200 || sr.top > H + 200) return;
    var best = 0, bd = 1e9;
    svcPanels.forEach(function (p, i) {
      var r = p.getBoundingClientRect(), d = Math.abs((r.top + r.height / 2) - H / 2);
      if (d < bd) { bd = d; best = i; }
      var ph = p.querySelector('.photo');
      if (ph && !reduce) {
        var pr = ph.getBoundingClientRect();
        if (pr.bottom > -100 && pr.top < H + 100) ph.querySelector('img').style.setProperty('--py', clamp(((pr.top + pr.height / 2) - H / 2) / H * -80, -40, 40).toFixed(1) + 'px');
      }
    });
    if (best !== svcActive) {
      svcActive = best;
      if (svcCard) svcCard.setAttribute('data-zone', svcPanels[best].getAttribute('data-zone'));
      var num = $('#svcNum'), bar = $('#svcBar');
      if (num) num.textContent = '0' + (best + 1) + ' / 05';
      if (bar) bar.style.width = ((best + 1) * 20) + '%';
      if (svcRail) $$('li', svcRail).forEach(function (li, k) { li.classList.toggle('is-on', k === best); });
    }
  }

  /* ---------- Proceso ---------- */
  var procCards = [];
  function initProcess() { procCards = $$('.pcard[data-node]'); }
  function updProcess() {
    var proc = $('#proceso'); if (!proc) return;
    var H = window.innerHeight, W = window.innerWidth, r = proc.getBoundingClientRect();
    if (r.bottom < -100 || r.top > H + 100) return;
    var fill = $('#procFill'), car = $('#procCar'), track = $('#procTrack'), numEl = $('#procNum');
    var p, st;
    if (mqPin.matches) {
      p = clamp(-r.top / (r.height - H), 0, 1);
      var tw = track.scrollWidth;
      track.style.transform = 'translate3d(' + (-p * Math.max(0, tw - W)).toFixed(1) + 'px,0,0)';
      fill.style.setProperty('--w', (p * 100).toFixed(2) + '%');
      car.style.setProperty('--cl', (p * 100).toFixed(2) + '%');
      fill.style.transform = '';
      $$('#procNodes i').forEach(function (n, i) { n.classList.toggle('on', p >= i / 4 - .001); });
      st = Math.round(p * 4);
    } else {
      track.style.transform = '';
      var lr = track.getBoundingClientRect();
      p = clamp((H * .6 - lr.top) / lr.height, 0, 1);
      fill.style.transform = 'scaleY(' + p.toFixed(3) + ')';
      fill.style.removeProperty('--w');
      car.style.top = 'calc(' + (p * 100).toFixed(2) + '% * 1 - 11px)';
      car.style.left = '50%';
      st = clamp(Math.floor(p * 5), 0, 4);
    }
    if (numEl) numEl.textContent = '0' + (st + 1);
  }

  /* ---------- Zoom a pantalla completa ---------- */
  function updZoom() {
    var z = $('#trabajos'); if (!z || reduce) return;
    var H = window.innerHeight, r = z.getBoundingClientRect();
    if (r.bottom < -50 || r.top > H + 50) return;
    var p = clamp(-r.top / (r.height - H), 0, 1);
    var e = ease3(clamp(p / .7, 0, 1));
    var iy0 = mqMobile.matches ? 20 : 24, ix0 = mqMobile.matches ? 10 : 30;
    var fr = $('#zoomFrame'), img = $('#zoomImg'), a = $('#zA'), b = $('#zB');
    fr.style.setProperty('--iy', (iy0 * (1 - e)).toFixed(2) + '%');
    fr.style.setProperty('--ix', (ix0 * (1 - e)).toFixed(2) + '%');
    fr.style.setProperty('--r', (24 * (1 - e)).toFixed(1) + 'px');
    img.style.setProperty('--zi', (1.25 - .25 * e).toFixed(3));
    var vw = window.innerWidth * .3 * e;
    a.style.transform = 'translate3d(' + (-vw).toFixed(1) + 'px,0,0)';
    b.style.transform = 'translate3d(' + vw.toFixed(1) + 'px,0,0)';
    z.style.setProperty('--tp', clamp((p - .7) / .3, 0, 1).toFixed(3));
  }

  /* ---------- Bitácora + lightbox ---------- */
  function initLightbox() {
    var items = $$('.b__btn'), lb = $('#lb'); if (!items.length || !lb) return;
    var img = $('#lbImg'), cap = $('#lbCap'), cnt = $('#lbCount'), cur = 0, opener = null;
    function load(i) {
      cur = (i + items.length) % items.length;
      var b = items[cur], src = b.querySelector('img');
      img.src = src.currentSrc || src.src; img.alt = src.alt;
      cap.textContent = b.getAttribute('data-cap'); cnt.textContent = ('0' + (cur + 1)).slice(-2) + ' / ' + ('0' + items.length).slice(-2);
    }
    function open(i, from) {
      opener = from; load(i); lb.hidden = false;
      if (!reduce && from) {
        var r = from.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
        img.style.transition = 'none';
        img.style.transform = 'translate(' + (r.left + r.width / 2 - W / 2) + 'px,' + (r.top + r.height / 2 - H / 2) + 'px) scale(' + clamp(r.width / (W * .8), .2, 1) + ')';
        void img.offsetWidth;
        img.style.transition = '';
      }
      requestAnimationFrame(function () { lb.classList.add('is-open'); img.style.transform = ''; });
      document.body.style.overflow = 'hidden';
      $('#lbX').focus();
    }
    function close() {
      lb.classList.remove('is-open');
      setTimeout(function () { lb.hidden = true; }, 350);
      document.body.style.overflow = '';
      if (opener) opener.focus();
    }
    items.forEach(function (b, i) { b.addEventListener('click', function () { open(i, b); }); });
    $('#lbX').addEventListener('click', close);
    $('#lbPrev').addEventListener('click', function () { load(cur - 1); });
    $('#lbNext').addEventListener('click', function () { load(cur + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') load(cur - 1);
      else if (e.key === 'ArrowRight') load(cur + 1);
      else if (e.key === 'Tab') {
        var f = $$('button', lb), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var sx = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) load(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
  }

  /* ---------- Flotillas ---------- */
  var fleetRows = [];
  function initFleet() {
    var P = 'assets/img/';
    var F = {
      '003': ['003-whatsapp-image-20261222-015757.jpg', 'Van blanca de flotilla con el cofre abierto en revisión mecánica'],
      '004': ['004-whatsapp-image-20261222-015807.jpg', 'Caja de camión de reparto enmascarada para pintura'],
      '005': ['005-whatsapp-image-20261222-015808.jpg', 'Pickup blanca preparada para pintura de noche en el taller'],
      '006': ['006-whatsapp-image-20261222-015809.jpg', 'Camioneta de carga con el motor a la vista'],
      '008': ['008-whatsapp-image-20261222-015812.jpg', 'Chasis de camión con suspensión y ballestas'],
      '009': ['009-whatsapp-image-20261222-015815.jpg', 'Camión de caja elevado sobre gato hidráulico']
    };
    var labels = ['VAN', 'CARGA', 'REPARTO', 'PICKUP'];
    var rows = [['003', '006', '009', '004', '005', '008'], ['008', '005', '004', '009', '006', '003'], ['006', '009', '003', '005', '008', '004']];
    rows.forEach(function (ids, ri) {
      var host = $('#fr' + (ri + 1)); if (!host) return;
      var html = '';
      for (var rep = 0; rep < 2; rep++) {
        ids.forEach(function (id, k) {
          html += '<figure class="ft"' + (rep ? ' aria-hidden="true"' : '') + '><img src="' + P + F[id][0] + '" alt="' + (rep ? '' : F[id][1]) + '" width="300" height="200" loading="lazy" decoding="async"><figcaption class="mono">' + labels[(k + ri) % 4] + '</figcaption></figure>';
        });
      }
      host.innerHTML = html;
    });
    fleetRows = $$('.frow');
  }
  function updFleet() {
    var box = $('#fleetRows'); if (!box || reduce) return;
    var H = window.innerHeight, r = box.getBoundingClientRect();
    if (r.bottom < -100 || r.top > H + 100) return;
    var p = clamp((H - r.top) / (H + r.height), 0, 1) - .5;
    fleetRows.forEach(function (row) {
      var d = parseFloat(row.getAttribute('data-dir')) || 1;
      row.style.transform = 'translate3d(' + (p * 36 * d * window.innerWidth / 100).toFixed(1) + 'px,0,0)';
    });
  }
  function initStatus() {
    var li = $$('#statusSteps li'), bar = $('#statusBar'); if (!li.length) return;
    var i = 0;
    function set() { li.forEach(function (l, k) { l.classList.toggle('is-on', k === i); }); if (bar) bar.style.width = ((i + 1) * 25) + '%'; }
    set();
    if (!reduce) setInterval(function () { i = (i + 1) % li.length; set(); }, 2200);
  }

  /* ---------- Por qué ---------- */
  function updWhy() {
    var w = $('#porque'); if (!w || reduce) return;
    var H = window.innerHeight, r = w.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H) return;
    var p = clamp((H - r.top) / (H + r.height), 0, 1);
    var c = $('#whyCalma'); if (c) c.style.transform = 'translate3d(' + (-p * 38 * window.innerWidth / 100).toFixed(1) + 'px,0,0)';
  }
  function initCounter() {
    var el = $('#count3'); if (!el || reduce || !('IntersectionObserver' in window)) return;
    var done = false;
    new IntersectionObserver(function (es, io) {
      if (!es[0].isIntersecting || done) return; done = true; io.disconnect();
      var to = +el.getAttribute('data-to'), t0 = performance.now();
      (function s(n) { var k = clamp((n - t0) / 1200, 0, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(s); else el.textContent = to; })(t0);
    }).observe(el);
  }

  /* ---------- Formulario ---------- */
  function initForm() {
    var form = $('#orderForm'); if (!form) return;
    var f = { n: $('#f-nombre'), a: $('#f-auto'), s: $('#f-servicio'), d: $('#f-detalle'), e: $('#f-empresa'), hp: $('#f-web') };
    var prev = $('#preview'), stamp = $('#stamp'), folio = $('#folio');
    var d = new Date(), yy = String(d.getFullYear()).slice(-2), mm = ('0' + (d.getMonth() + 1)).slice(-2);
    if (folio) folio.textContent = 'LC-' + yy + mm + '-' + (1000 + Math.floor(Math.random() * 9000));
    function msg(preview) {
      var n = f.n.value.trim() || (preview ? '[tu nombre]' : ''), a = f.a.value.trim() || (preview ? '[tu auto]' : '');
      var m = 'Hola Los Capibaras, soy ' + n + '. Mi auto: ' + a + '.';
      if (f.s.value) m += ' Servicio: ' + f.s.value + '.';
      if (f.d.value.trim()) m += ' Detalle: ' + f.d.value.trim() + '.';
      if (f.e.checked) m += ' Somos empresa/flotilla.';
      return m + ' ¿Me pueden cotizar?';
    }
    function upd() { if (prev) prev.textContent = msg(true); }
    ['input', 'change'].forEach(function (ev) { form.addEventListener(ev, upd); });
    upd();
    function err(id, field, text) { var el = $('#e-' + id); if (el) el.textContent = text; field.parentNode.classList.toggle('bad', !!text); field.setAttribute('aria-invalid', text ? 'true' : 'false'); }
    f.n.addEventListener('blur', function () { err('nombre', f.n, f.n.value.trim().length < 2 ? 'Escribe tu nombre.' : ''); });
    f.a.addEventListener('blur', function () { err('auto', f.a, f.a.value.trim().length < 3 ? 'Dinos marca, modelo y año de tu auto.' : ''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (f.hp && f.hp.value) return;
      var ok = true;
      if (f.n.value.trim().length < 2) { err('nombre', f.n, 'Escribe tu nombre.'); ok = false; } else err('nombre', f.n, '');
      if (f.a.value.trim().length < 3) { err('auto', f.a, 'Dinos marca, modelo y año de tu auto.'); ok = false; } else err('auto', f.a, '');
      if (!ok) { (f.n.value.trim().length < 2 ? f.n : f.a).focus(); return; }
      if (!WHATSAPP_NUMBER) return;
      window.open(waUrl(msg(false)), '_blank', 'noopener');
      if (stamp) { stamp.classList.remove('is-on'); void stamp.offsetWidth; stamp.classList.add('is-on'); }
    });
  }

  /* ---------- FAQ ---------- */
  function initFaq() {
    $$('.acc button').forEach(function (b) {
      b.addEventListener('click', function () {
        var open = b.getAttribute('aria-expanded') === 'true';
        $$('.acc button').forEach(function (o) { o.setAttribute('aria-expanded', 'false'); o.closest('.acc__i').classList.remove('is-open'); });
        if (!open) { b.setAttribute('aria-expanded', 'true'); b.closest('.acc__i').classList.add('is-open'); }
      });
    });
  }

  /* ---------- WhatsApp flotante ---------- */
  function initWaFloat() {
    var bub = $('#wafBubble'), x = $('#wafX'); if (!bub || !WHATSAPP_NUMBER) return;
    var shown = false, key = 'lc-wa-bubble';
    try { if (sessionStorage.getItem(key)) return; } catch (e) { }
    function showB() {
      if (shown) return; shown = true; bub.classList.add('is-on');
      try { sessionStorage.setItem(key, '1'); } catch (e) { }
      setTimeout(function () { bub.classList.remove('is-on'); }, 9000);
    }
    setTimeout(showB, 6000);
    window.addEventListener('scroll', function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.scrollY / max > .35) showB();
    }, { passive: true });
    if (x) x.addEventListener('click', function () { bub.classList.remove('is-on'); });
  }

  /* ---------- Subir ---------- */
  function initUp() { var u = $('#up'); if (u) u.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }); }

  /* ---------- Bucle único de scroll ---------- */
  var tickers = [], tkSkew = 0, vel = 0, sy = 0, prevY = 0, idle = 0, looping = false;
  var gearEls = [], heroTxt, heroScene, heroSec;
  function initScrollRefs() {
    tickers = $$('.tk');
    gearEls = $$('[data-gear-scroll]');
    heroTxt = $('#heroTxt'); heroScene = $('#scene'); heroSec = $('#inicio');
  }
  function tick() {
    looping = false;
    sy = window.scrollY || window.pageYOffset;
    var H = window.innerHeight, max = Math.max(1, document.documentElement.scrollHeight - H);
    vel = lerp(vel, sy - prevY, .25); prevY = sy;
    root.style.setProperty('--sp', clamp(sy / max, 0, 1).toFixed(4));
    updHeader(sy);
    if (!reduce) {
      // hero
      if (sy < H * 1.2) {
        var hp = clamp(sy / H, 0, 1);
        if (heroTxt) heroTxt.style.transform = 'translate3d(0,' + (sy * .4).toFixed(1) + 'px,0)';
        if (heroScene && root.classList.contains('is-ready')) { heroScene.style.transform = 'scale(' + (1 - .1 * hp).toFixed(3) + ')'; heroScene.style.opacity = (1 - .8 * hp).toFixed(3); }
      }
      gearEls.forEach(function (g) { g.style.transform = 'rotate(' + (sy * .04 * parseFloat(g.getAttribute('data-gear-scroll'))).toFixed(2) + 'deg)'; });
      // ticker
      var rate = 1 + Math.min(Math.abs(vel) * .15, 6);
      tkSkew = lerp(tkSkew, clamp(vel * -.25, -6, 6), .2);
      tickers.forEach(function (t) {
        t.style.setProperty('--sk', tkSkew.toFixed(2) + 'deg');
        var inn = t.firstElementChild;
        if (inn && inn.getAnimations) inn.getAnimations().forEach(function (a) { a.playbackRate = rate; });
      });
      updManifest(); updServices(); updProcess(); updZoom(); updFleet(); updWhy();
    } else { updServices(); updProcess(); }
    if (Math.abs(vel) > .05 || Math.abs(tkSkew) > .05) { idle = 0; request(); }
    else if (idle++ < 6) request();
  }
  function request() { if (!looping) { looping = true; requestAnimationFrame(tick); } }

  /* ---------- Arranque ---------- */
  function boot() {
    initWA(); initLoader(); initReveal(); initManifest(); initMenu(); initActiveLinks();
    initCursor(); initMagnet(); initTilt(); initSparks(); initHotspots();
    initServices(); initProcess(); initLightbox(); initFleet(); initStatus(); initCounter();
    initForm(); initFaq(); initWaFloat(); initUp(); initScrollRefs();
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    request();
    // respaldo: si por algo no hay is-ready, el hero igual se muestra
    setTimeout(function () { root.classList.add('is-ready'); }, 2600);
    // tras cargar imágenes recalcular medidas
    window.addEventListener('load', function () { request(); if (window.revealGeo) window.revealGeo(); });
  }
  try { boot(); } catch (err) {
    // pase lo que pase, el contenido queda visible
    root.classList.add('is-ready');
    $$('[data-reveal],.pcard').forEach(show);
    $$('.w').forEach(function (w) { w.classList.add('on'); });
    if (window.console) console.error(err);
  }
})();
