/* Landing: language, the menu card, the gallery swipe and the entrance motion. */
(function () {
  'use strict';
  function T(k, v) { return window.I18N.t(k, v); }
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var D = window.SMITH_SEED;
  var chipsEl = document.getElementById('chips');
  var listEl = document.getElementById('dishList');
  var titleEl = document.getElementById('cardTitle');
  var enEl = document.getElementById('cardEn');
  var footEl = document.getElementById('cardFoot');
  var leadEl = document.getElementById('menuLead');
  var cur = D.cats[0].id;

  function name(it) { return window.I18N.lang === 'ar' ? (it.ar || it.en || '') : (it.en || it.ar || ''); }
  function altName(it) { return window.I18N.lang === 'ar' ? (it.en || '') : (it.ar || ''); }
  function tc(s) { return String(s || '').toLowerCase().replace(/(^|[\s\-\/])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function catName(c) { return window.I18N.lang === 'ar' ? (c.ar || '') : tc(c.en || c.ar || ''); }
  function catAlt(c) { return window.I18N.lang === 'ar' ? tc(c.en || '') : (c.ar || ''); }
  function money(n) { return (Math.round(n) || 0) + ' ' + T('currency'); }

  /* ---------- language ---------- */
  function paint() {
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-i18n');
      var v = T(k);
      if (typeof v === 'string' && v !== k) nodes[i].textContent = v;
    }
    document.title = 'The Smith · ' + T('brand_sub');
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', T('lg_hero_lead'));
  }

  /* ---------- menu card ---------- */
  function drawChips() {
    chipsEl.textContent = '';
    D.cats.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sm-chip' + (c.id === cur ? ' is-on' : '');
      b.textContent = catName(c);
      b.addEventListener('click', function () {
        if (c.id === cur) return;
        cur = c.id;
        drawChips();
        swapCard();
      });
      chipsEl.appendChild(b);
    });
  }

  function fillCard() {
    var c = D.cats.filter(function (x) { return x.id === cur; })[0] || D.cats[0];
    var items = D.items.filter(function (i) { return i.cat === cur; });
    titleEl.textContent = catName(c);
    enEl.textContent = catAlt(c) || '';
    enEl.hidden = !catAlt(c);
    listEl.textContent = '';
    items.slice(0, 6).forEach(function (it) {
      var li = document.createElement('li');
      li.className = 'sm-dish';
      var nm = document.createElement('span');
      nm.className = 'sm-dish__name';
      nm.appendChild(document.createTextNode(name(it)));
      if (altName(it)) {
        var en = document.createElement('span');
        en.className = 'sm-dish__en';
        en.textContent = altName(it);
        nm.appendChild(en);
      }
      var lead = document.createElement('span');
      lead.className = 'sm-dish__lead';
      var pr = document.createElement('span');
      pr.className = 'sm-dish__price';
      pr.textContent = money(it.price);
      li.appendChild(nm); li.appendChild(lead); li.appendChild(pr);
      listEl.appendChild(li);
    });
    var rest = items.length - 6;
    if (rest > 0) {
      var more = document.createElement('li');
      more.className = 'sm-dish sm-dish--more';
      var a = document.createElement('a');
      a.href = 'app.html';
      a.textContent = '+ ' + rest + ' ' + T('lg_more');
      more.appendChild(a);
      listEl.appendChild(more);
    }
    footEl.textContent = T('lg_menu_note', { s: D.settings.service, t: D.settings.tax });
  }

  function swapCard() {
    if (REDUCE) { fillCard(); return; }
    var card = document.getElementById('menu-card');
    card.classList.add('is-swap');
    setTimeout(function () {
      fillCard();
      card.classList.remove('is-swap');
      card.classList.add('is-in2');
      setTimeout(function () { card.classList.remove('is-in2'); }, 380);
    }, 130);
  }

  function drawMenuLead() {
    leadEl.textContent = T('lg_menu_lead', { n: D.items.length, c: D.cats.length });
  }

  /* ---------- gallery dots (mobile swipe) ---------- */
  var gal = document.getElementById('gal');
  var dotsEl = document.getElementById('galDots');
  function drawDots() {
    dotsEl.textContent = '';
    var figs = gal.querySelectorAll('figure');
    if (window.innerWidth >= 760) return;
    for (var i = 0; i < figs.length; i++) {
      var d = document.createElement('i');
      d.className = i === 0 ? 'is-on' : '';
      dotsEl.appendChild(d);
    }
  }
  function syncDots() {
    if (window.innerWidth >= 760) return;
    var figs = gal.querySelectorAll('figure');
    var x = gal.scrollLeft, best = 0, bd = 1e9;
    for (var i = 0; i < figs.length; i++) {
      var d = Math.abs(figs[i].offsetLeft - figs[i].offsetParent.offsetLeft - x);
      if (d < bd) { bd = d; best = i; }
    }
    var dots = dotsEl.children;
    for (var k = 0; k < dots.length; k++) dots[k].className = k === best ? 'is-on' : '';
  }

  /* ---------- motion ---------- */
  function reveals() {
    var els = [].slice.call(document.querySelectorAll('.reveal'));
    els.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.94) {
        el.style.animationDelay = Math.min(i * 0.04, 0.25) + 's';
        el.classList.add('is-in');
      }
    });
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { if (!el.classList.contains('is-in')) io.observe(el); });
  }

  function topbar() {
    var bar = document.getElementById('topbar');
    var on = false;
    function upd() {
      var next = window.scrollY > 40;
      if (next !== on) { on = next; bar.classList.toggle('is-solid', on); }
    }
    window.addEventListener('scroll', upd, { passive: true });
    upd();
  }

  /* ---------- boot ---------- */
  if (window.themeSwitch) document.getElementById('langSlot').appendChild(window.themeSwitch('sm-theme'));
  document.getElementById('langSlot').appendChild(window.langSwitch('sm-lang'));
  /* on the live build the note has to describe the real thing, not the demo */
  function truthNote() {
    var n = document.querySelector('[data-i18n="lg_app_note"]');
    if (n && window.SMITH_SUPA && window.SMITH_SUPA.url) n.textContent = window.I18N.t('lg_app_note_live');
  }
  window.I18N.onChange(function () {
    truthNote();
    paint();
    drawMenuLead();
    drawChips();
    fillCard();
    drawDots();
  });
  paint();
  truthNote();
  setTimeout(truthNote, 0);
  window.addEventListener('load', truthNote);
  drawMenuLead();
  drawChips();
  fillCard();
  drawDots();
  reveals();
  topbar();
  gal.addEventListener('scroll', function () { window.requestAnimationFrame(syncDots); }, { passive: true });
  window.addEventListener('resize', function () { drawDots(); syncDots(); });
  syncDots();
})();
