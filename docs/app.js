/* Customer surface: table, menu, item sheet, cart, order tracking. */
(function () {
  'use strict';
  var S = window.Smith, h = S.h, s = S.s;
  function T(k, v) { return window.I18N.t(k, v); }
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var view = document.getElementById('view');
  var catsEl = document.getElementById('cats');
  var barEl = document.getElementById('bar');
  var tblBtn = document.getElementById('tblBtn');
  var cartBtn = document.getElementById('cartBtn');
  var cartCountEl = document.getElementById('cartCount');
  var subLeft = document.getElementById('subLeft');
  var subRight = document.getElementById('subRight');
  var modesEl = document.getElementById('modes');
  var brandSub = document.getElementById('brandSub');
  var langSlot = document.getElementById('langSlot');

  var cart = S.cartGet();
  var ui = { q: '', cat: null, qty: 1, opts: {}, optBad: {}, flash: null, ink: null };

  /* table from a QR link: app.html?t=7 */
  try {
    var qp = new URLSearchParams(location.search);
    if (qp.get('t')) {
      var t = parseInt(qp.get('t'), 10);
      if (t) { cart.table = t; S.cartSet(cart); }
    }
  } catch (e) {}

  function route() {
    var raw = location.hash.replace(/^#\/?/, '');
    var parts = raw.split('/').filter(Boolean);
    if (!parts.length) return { name: cart.table ? 'menu' : 'table' };
    if (parts[0] === 'item' && parts[1]) return { name: 'menu', item: parts[1] };
    if (parts[0] === 'photos') return { name: 'photos' };
    if (parts[0] === 'order' && parts[1]) return { name: 'order', id: parts[1] };
    return { name: parts[0] };
  }
  function go(hash) { location.hash = hash; }

  function activeTables(st) {
    var set = {};
    st.orders.forEach(function (o) {
      if (o.status === 'new' || o.status === 'cooking' || o.status === 'ready') set[o.table] = true;
    });
    return set;
  }
  function cartQty() { return cart.lines.reduce(function (a, l) { return a + l.q; }, 0); }
  function cartTotals(st) { return S.totals(cart.lines, st.settings); }

  /* ---------- motion ----------
     A section rises into place as it comes into view, but it is only ever hidden
     when this code is running: arm the page, watch what is below the fold, and
     sweep anything the observer missed so nothing can stay invisible. */
  var revealArmed = false;
  var revealTimer = null;
  function armReveal() {
    if (REDUCE || typeof window.IntersectionObserver !== 'function') return;
    document.documentElement.classList.add('reveal-armed');
    revealArmed = true;
    var nodes = view.querySelectorAll('.cu-item, .cu-card, .cu-line, .cu-sec__h, .rise');
    if (!nodes.length) return;
    var ioFired = false;
    var io = new IntersectionObserver(function (entries) {
      ioFired = true;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    for (var j = 0; j < nodes.length; j++) {
      nodes[j].classList.add('rv');
      if (nodes[j].getBoundingClientRect().top < window.innerHeight) nodes[j].classList.add('is-in');
      else io.observe(nodes[j]);
    }
    /* the belt to that braces: anything on screen right now is shown even if the
       observer is slow, and if the observer never answers at all the whole page
       disarms and reads as plain static content */
    clearTimeout(revealTimer);
    revealTimer = setTimeout(function () {
      if (!ioFired) { document.documentElement.classList.remove('reveal-armed'); revealArmed = false; return; }
      var left = view.querySelectorAll('.rv:not(.is-in)');
      for (var k = 0; k < left.length; k++) {
        var r = left[k].getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) left[k].classList.add('is-in');
      }
    }, 900);
  }

  /* a new screen slides in instead of being swapped */
  var lastRoute = '';
  function enterView(name) {
    if (REDUCE) return;
    if (lastRoute === name) return;
    lastRoute = name;
    view.classList.remove('is-enter');
    void view.offsetWidth;
    view.classList.add('is-enter');
  }

  /* a section change reads as a change, not as a jump */
  function switchCat(id) {
    ui.cat = id;
    ui.q = '';
    var host = document.getElementById('menuList');
    if (REDUCE || !host) { render(); return; }
    host.style.transition = 'opacity .14s ease-out, transform .14s ease-out';
    host.style.opacity = '0';
    host.style.transform = 'translateY(6px)';
    setTimeout(function () {
      render();
      var h2 = document.getElementById('menuList');
      if (h2) { h2.style.transition = ''; h2.style.opacity = ''; h2.style.transform = ''; }
    }, 140);
  }

  /* ---------- chrome ---------- */
  function chrome(st, r) {
    if (brandSub) brandSub.textContent = T('brand_sub');
    var tbl = cart.table;
    if (!tbl && r.name === 'order') {
      var ord = st.orders.filter(function (x) { return x.id === r.id || x.remote === r.id; })[0];
      if (ord && ord.table) tbl = ord.table;
    }
    tblBtn.textContent = tbl ? T('table_n', { n: tbl }) : T('table_word') + ' —';
    var n = cartQty();
    cartCountEl.textContent = String(n);
    cartCountEl.hidden = n === 0;
    var showCats = (r.name === 'menu' && !r.item) || r.name === 'photos';
    catsEl.hidden = !showCats;
    /* the list and the photos are two ways to read the same menu: one toggle,
       in the menu header, so a guest never wonders which one they are on */
    if (modesEl) {
      modesEl.hidden = !showCats;
      if (showCats) {
        var onPhotos = r.name === 'photos';
        S.mount(modesEl, [
          h('button', {
            type: 'button', class: 'cu-mode' + (onPhotos ? '' : ' is-on'), 'aria-pressed': onPhotos ? 'false' : 'true',
            onclick: function () { if (onPhotos) go('#/menu'); }
          }, [T('cu_mode_list')]),
          h('button', {
            type: 'button', class: 'cu-mode' + (onPhotos ? ' is-on' : ''), 'aria-pressed': onPhotos ? 'true' : 'false',
            onclick: function () { if (!onPhotos) go('#/photos'); }
          }, [T('cu_mode_photos')])
        ]);
      }
    }
    if (showCats) { subRight.hidden = true; subRight.textContent = ''; }
    if (showCats) {
      var cur = catNow(st, null);
      S.mount(catsEl, [h('div', { class: 'cu-cats__ink', id: 'catsInk' })].concat(st.menu.cats.map(function (c) {
        return h('button', {
          type: 'button', class: 'cu-cat' + (cur === c.id ? ' is-on' : ''), 'data-cat': c.id,
          onclick: function () { switchCat(c.id); }
        }, [S.catName(c)]);
      })));
      moveInk();
      catsFade();
    }
    subLeft.textContent = r.name === 'order' ? T('cu_track') : (r.name === 'cart' ? T('cu_cart') : (r.name === 'table' ? T('table_word') : T('cu_menu')));
    if (!showCats) { subRight.hidden = false; subRight.textContent = T('cu_prices_note'); }
    if (r.name === 'order') {
      var ord = st.orders.filter(function (x) { return x.id === r.id; })[0];
      if (ord) {
        tblBtn.textContent = T('table_n', { n: ord.table });
        subRight.textContent = S.statusLabel(ord.status);
      }
    }
    /* bottom bar */
    if (r.name === 'menu' && cartQty() > 0 && !r.item) {
      var tt = cartTotals(st);
      barEl.hidden = false;
      if (!barEl.firstChild) {
        S.mount(barEl, [h('div', { class: 'cu-bar__in' }, [
          h('div', { class: 'cu-bar__sum' }, [h('b', null, [S.moneyEl(tt.subtotal)]), h('span', { id: 'barMeta' })]),
          h('button', { type: 'button', class: 'btn btn--red', onclick: function () { go('#/cart'); } }, [T('cu_review')])
        ])]);
      } else {
        var bSum = barEl.querySelector('.cu-bar__sum b'); if (bSum) bSum.replaceChildren(S.moneyEl(tt.subtotal));
      }
      var meta = document.getElementById('barMeta');
      if (meta) meta.textContent = T('cu_items_n', { n: cartQty() }) + ' · ' + T('table_n', { n: cart.table || '—' });
    } else {
      barEl.hidden = true;
      S.clear(barEl);
    }
  }

  /* fade the category strip on whichever side still has content, so a cut chip
     reads as "scroll me" instead of a sliced word */
  function catsFade() {
    if (!catsEl) return;
    if (catsEl.hidden) { catsEl.setAttribute('data-fade', 'none'); return; }
    var max = catsEl.scrollWidth - catsEl.clientWidth;
    var sl = Math.abs(catsEl.scrollLeft);
    var rtl = getComputedStyle(catsEl).direction === 'rtl';
    var moreStart = sl > 2;
    var moreEnd = max - sl > 2;
    var left = rtl ? moreEnd : moreStart;
    var right = rtl ? moreStart : moreEnd;
    catsEl.style.setProperty('--cf0', (left ? 56 : 0) + 'px');
    catsEl.style.setProperty('--cf1', (right ? 56 : 0) + 'px');
    catsEl.setAttribute('data-fade', left && right ? 'both' : left ? 'left' : right ? 'right' : 'none');
  }

  function moveInk() {
    var ink = document.getElementById('catsInk');
    var on = catsEl.querySelector('.cu-cat.is-on');
    if (!ink || !on) return;
    ink.style.width = on.offsetWidth + 'px';
    ink.style.height = on.offsetHeight + 'px';
    ink.style.transform = 'translate(' + on.offsetLeft + 'px,' + on.offsetTop + 'px)';
    ink.style.opacity = '1';
    if (ui.ink !== on) {
      ui.ink = on;
      var box = on.offsetLeft - (catsEl.clientWidth - on.offsetWidth) / 2;
      catsEl.scrollTo({ left: box, behavior: REDUCE ? 'auto' : 'smooth' });
    }
  }

  function catNow(st, id) {
    if (ui.cat && st.menu.cats.some(function (c) { return c.id === ui.cat; })) return ui.cat;
    return st.menu.cats[0] ? st.menu.cats[0].id : null;
  }

  /* ---------- table picker ---------- */
  function tableView(st) {
    var busy = activeTables(st);
    var svg = s('svg', { viewBox: '0 0 320 240', role: 'group', 'aria-label': T('cu_pick_title') });
    svg.appendChild(s('rect', { class: 'wall', x: 6, y: 6, width: 308, height: 228, rx: 6 }));
    svg.appendChild(s('line', { class: 'door', x1: 130, y1: 234, x2: 190, y2: 234 }));
    svg.appendChild(s('text', { class: 'lbl', x: 160, y: 226 }, [T('cu_entry')]));
    svg.appendChild(s('rect', { class: 'bar', x: 14, y: 14, width: 292, height: 14, rx: 3 }));
    svg.appendChild(s('text', { class: 'lbl lbl--bar', x: 160, y: 22 }, [T('brand_sub')]));
    st.tables.forEach(function (t) {
      var isBusy = !!busy[t.n] && cart.table !== t.n;
      var g = s('g', {
        class: 'tbl' + (isBusy ? ' is-busy' : '') + (cart.table === t.n ? ' is-sel' : ''),
        tabindex: isBusy ? null : '0', role: 'button',
        'aria-label': T('table_n', { n: t.n }) + (isBusy ? ' · ' + T('legend_busy') : ''),
        'aria-pressed': cart.table === t.n ? 'true' : 'false'
      });
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) {
        g.appendChild(s('circle', { class: 'chair', cx: t.x + d[0] * (t.r + 5), cy: t.y + d[1] * (t.r + 5), r: 3.6 }));
      });
      g.appendChild(s('circle', { class: 'top', cx: t.x, cy: t.y, r: t.r }));
      g.appendChild(s('text', { x: t.x, y: t.y }, [String(t.n)]));
      if (!isBusy) {
        var pick = function () { cart.table = t.n; S.cartSet(cart); go('#/menu'); };
        g.addEventListener('click', pick);
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      }
      svg.appendChild(g);
    });
    return [
      h('h2', { class: 'h2 rise' }, [T('cu_pick_title')]),
      h('p', { class: 'muted rise', 'data-d': '1', text: T('cu_pick_sub') }),
      h('div', { class: 'cu-floor rise', 'data-d': '2' }, [svg]),
      h('div', { class: 'cu-legend rise', 'data-d': '3' }, [
        h('span', null, [h('i'), T('legend_free')]),
        h('span', null, [h('i', { class: 'b' }), T('legend_busy')]),
        h('span', null, [h('i', { class: 's' }), T('legend_mine')])
      ]),
      cart.table ? h('button', {
        type: 'button', class: 'btn btn--red btn--full rise', 'data-d': '4',
        onclick: function () { go('#/menu'); }
      }, [T('cu_continue', { n: cart.table })]) : null
    ];
  }

  /* the guest menu is the server's menu. Photos, descriptions and extras stay
     from the site's own copy, keyed by the same item id, so a new item shows up
     with its price from the server and an old one keeps its picture. */
  var menuPulled = false;
  var menuState = 'idle';   /* idle | loading | ready | failed */
  /* the server's groups read as the site's groups: a group knows whether it is
     required, how many picks it takes, and what each pick adds */
  function mapGroups(list) {
    if (!Array.isArray(list) || !list.length) return [];
    return list.map(function (g) {
      var choices = (g.options || g.choices || []).map(function (o) {
        return {
          id: o.id, ar: o.name_ar || o.ar || '', en: o.name_en || o.en || '',
          price: Number(o.price_delta != null ? o.price_delta : (o.price || 0)) || 0
        };
      });
      return {
        id: g.group_id || g.id, ar: g.name_ar || g.ar || '', en: g.name_en || g.en || '',
        req: !!g.required, min: Number(g.min || 0),
        /* the server's cap, or nothing: an uncapped group is not given a number
           the menu never printed */
        max: (g.max == null || g.max === '') ? null : Number(g.max),
        choices: choices
      };
    });
  }
  function pullMenu() {
    if (menuPulled || !S.apiSupa() || !S.menuPublic) return;
    menuPulled = true;
    menuState = 'loading';
    Promise.all([
      S.menuPublic(),
      (S.menuSections ? S.menuSections() : Promise.resolve([]))
    ]).then(function (res) {
      var rows = res[0] || [], secs = res[1] || [];
      if (!Array.isArray(rows) || !rows.length) { menuState = 'failed'; render(); return; }
      S.write(function (st) {
        /* the sections are the server's list, in the cafe's order */
        if (Array.isArray(secs) && secs.length) {
          st.menu.cats = secs.slice().sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); })
            .map(function (c) { return { id: c.id, ar: c.name_ar, en: c.name_en || '' }; });
        }
        var old = {};
        (st.menu.items || []).forEach(function (x) { old[x.id] = x; });
        st.menu.items = rows.filter(function (r) { return r.active !== false; }).map(function (r) {
          var o = old[r.id] || {};
          return Object.assign({}, o, {
            id: r.id, ar: r.name_ar, en: r.name_en || '',
            price: Number(r.price), cat: r.cat, avail: true,
            /* the groups are the server's, per item, exactly as the menu prints
               them. Nothing is attached by section and nothing is invented. */
            opts: mapGroups(r.options)
          });
        });
      });
      menuState = 'ready';
      render();
    }).catch(function () { menuPulled = false; menuState = 'failed'; render(); });
  }

  /* ---------- menu ---------- */
  function itemRow(it, idx) {
    var out = it.avail === false;
    var name = S.nm(it), alt = S.nmAlt(it);
    var thumb = it.img
      ? h('div', { class: 'cu-item__ph' }, [h('img', { src: it.img, alt: '', loading: 'lazy', width: '64', height: '64' })])
      : h('div', { class: 'cu-item__ph cu-item__ph--type', 'aria-hidden': 'true' }, [name.slice(0, 1)]);
    return h('div', {
      class: 'cu-item' + (out ? ' is-out' : ''), 'data-id': it.id,
      'data-d': REDUCE ? null : String(Math.min(idx + 1, 9))
    }, [
      thumb,
      h('div', { class: 'cu-item__b' }, [
        h('div', { class: 'cu-item__n' }, [name, alt ? h('span', { class: 'cu-item__en', text: alt }) : null]),
        it.desc ? h('p', { class: 'cu-item__d', text: it.desc }) : null,
        h('div', { class: 'cu-item__p' }, [it.from ? h('small', { text: T('cu_from') + ' ' }) : null, S.moneyEl(it.price)])
      ]),
      h('button', {
        type: 'button', class: 'cu-item__add', 'aria-label': (out ? T('cu_out') + ': ' : T('cu_add_cart') + ': ') + name,
        disabled: out, onclick: function () { addFromCard(it); }
      }, [out ? '×' : '+'])
    ]);
  }

  function menuView(st) {
    var search = h('div', { class: 'cu-search' }, [
      s('svg', { width: '18', height: '18', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'aria-hidden': 'true' }, [s('circle', { cx: 11, cy: 11, r: 7 }), s('path', { d: 'M16.5 16.5 21 21' })]),
      h('input', {
        type: 'search', placeholder: T('cu_search_ph'), value: ui.q, 'aria-label': T('cu_search_ph'),
        oninput: function (e) { ui.q = e.target.value; renderMenuList(); }
      })
    ]);
    var wrap = h('div', null, [search, h('div', { id: 'menuList' })]);
    setTimeout(function () { renderMenuList(); }, 0);
    return [wrap];
  }

  function renderMenuList() {
    var st = S.load();
    var host = document.getElementById('menuList');
    if (!host) return;
    /* with an API on, the guest menu is the server's menu or it is nothing:
       the site's own copy is not a fallback a guest can order from */
    if (S.apiSupa() && menuState !== 'ready') {
      S.mount(host, [h('div', { class: 'cu-empty' }, menuState === 'failed' ? [
        h('b', { text: T('cu_menu_off_t') }),
        h('p', { class: 'muted', text: T('cu_menu_off_s') }),
        h('button', { type: 'button', class: 'btn btn--red', onclick: function () { menuPulled = false; menuState = 'idle'; pullMenu(); renderMenuList(); } }, [T('cu_retry')])
      ] : [
        h('b', { text: T('cu_loading_t') }),
        h('p', { class: 'muted', text: T('cu_loading_s') })
      ])]);
      return;
    }
    var q = ui.q.trim();
    if (q) {
      var list = st.menu.items.filter(function (i) {
        return (i.ar + ' ' + (i.en || '')).toLowerCase().indexOf(q.toLowerCase()) >= 0;
      }).slice(0, 40);
      S.mount(host, [
        h('p', { class: 'muted cu-count', text: T('cu_results', { n: list.length }) }),
        h('div', null, list.map(itemRow))
      ]);
      armReveal();
      return;
    }
    var cat = catNow(st, null);
    var items = st.menu.items.filter(function (i) { return i.cat === cat; });
    var c = S.cat(st, cat);
    S.mount(host, [h('section', { class: 'cu-sec' }, [
      h('div', { class: 'cu-sec__h' }, [h('h2', { text: S.catName(c) }), h('span', { text: S.catAlt(c) })]),
      h('div', null, items.map(itemRow)),
      h('p', { class: 'cu-menu-note', text: T('cu_prices_note') })
    ])]);
    armReveal();
  }

  /* the menu as a wall of photos: browse, then add straight from the card.
     An item with choices still opens its sheet, because the choice is the order. */
  function photoCard(it) {
    var out = it.avail === false;
    var name = S.nm(it);
    var initial = (S.nmAlt(it) || name).slice(0, 1);
    var media = it.img
      ? h('img', { src: it.img, alt: '', loading: 'lazy', width: '300', height: '300' })
      : h('span', { class: 'cu-card__type', 'aria-hidden': 'true', text: initial });
    return h('article', { class: 'cu-card' + (out ? ' is-out' : ''), 'data-id': it.id }, [
      h('button', {
        type: 'button', class: 'cu-card__open', 'aria-label': T('cu_open') + ': ' + name,
        onclick: function () { go('#/item/' + it.id); }
      }, [h('span', { class: 'cu-card__ph' + (it.img ? '' : ' cu-card__ph--type') }, [media])]),
      h('div', { class: 'cu-card__b' }, [
        h('h3', { class: 'cu-card__n', text: name }),
        h('div', { class: 'cu-card__p' }, [it.from ? h('small', { text: T('cu_from') + ' ' }) : null, S.moneyEl(it.price)])
      ]),
      h('button', {
        type: 'button', class: 'cu-card__add',
        'aria-label': (out ? T('cu_out') + ': ' : T('cu_add_cart') + ': ') + name,
        disabled: out, onclick: function () { addFromCard(it); }
      }, [out ? '×' : '+'])
    ]);
  }

  function photosView(st) {
    var cat = catNow(st, null);
    var items = st.menu.items.filter(function (i) { return i.cat === cat; });
    var c = S.cat(st, cat);
    return [h('section', { class: 'cu-sec cu-photo' }, [
      h('div', { class: 'cu-sec__h' }, [h('h2', { text: S.catName(c) }), h('span', { text: S.catAlt(c) })]),
      items.length
        ? h('div', { class: 'cu-grid' }, items.map(photoCard))
        : h('p', { class: 'muted cu-count', text: T('cu_none') }),
      h('p', { class: 'cu-menu-note', text: T('cu_prices_note') })
    ])];
  }

  /* one tap on a card is one item in the cart; the sheet is only needed when
     the item carries choices */
  function addFromCard(it) {
    if (it.avail === false) return;
    if ((it.opts || []).length) { go('#/item/' + it.id); return; }
    var key = it.id + '|';
    var line = cart.lines.filter(function (l) { return l.key === key; })[0];
    if (line) line.q = Math.min(20, line.q + 1);
    else cart.lines.push({ key: key, id: it.id, ar: it.ar, en: it.en, price: it.price, q: 1, note: '', opts: [] });
    S.cartSet(cart);
    ui.flash = it.id;
    render();
    if (!REDUCE) {
      cartCountEl.classList.remove('bump'); void cartCountEl.offsetWidth; cartCountEl.classList.add('bump');
    }
  }

  /* ---------- item sheet ---------- */
  /* a group can be required or optional, and can ask for a range of picks:
     one size, exactly two sides, or up to three extras */
  function optMin(g) { return g.req ? Math.max(1, Number(g.min || 1)) : Number(g.min || 0); }
  /* the cap is the server's cap, or there is no cap. Deriving one from how many
     choices exist is what printed "اختار لحد 4" on a group the menu never capped,
     and it silently stopped a guest picking a fifth flavour. */
  function optMax(g) { return g.max == null ? null : Number(g.max); }
  function optOk(g) { return (ui.opts[g.id] || []).length >= optMin(g); }
  /* what the label says, from required and max alone:
     a cap the server sent is printed, an uncapped optional group is just optional */
  function optBadge(g) {
    var mn = optMin(g), mx = optMax(g);
    if (g.req && mn === 1 && mx === 1) return T('cu_req');
    if (g.req && mx != null && mn === mx) return T('cu_pick_exact', { n: mn });
    if (g.req && mx != null && mx > mn) return T('cu_pick_range', { min: mn, max: mx });
    if (g.req && mn > 1) return T('cu_pick_min', { n: mn });
    if (g.req) return T('cu_req');
    if (mx != null && mx > 1) return T('cu_choose_up_to', { n: mx });
    return T('cu_opt');
  }
  /* a required group that is not answered stops the add and says which one */
  function sheetAdd(it) {
    var missing = (it.opts || []).filter(function (g) { return !optOk(g); });
    if (missing.length) {
      missing.forEach(function (g) { ui.optBad[g.id] = true; });
      render();
      var box = document.querySelector('.cu-opt.is-bad');
      if (box && box.scrollIntoView) box.scrollIntoView({ block: 'center' });
      var first = document.querySelector('.cu-opt.is-bad input');
      if (first) first.focus();
      return;
    }
    addToCart(it);
  }
  function sheetView(st, id) {
    var it = S.item(st, id);
    if (!it) return [];
    ui.qty = ui.qty || 1;
    var optKids = [];
    (it.opts || []).forEach(function (g) {
      var mx = optMax(g), priced = g.choices.some(function (c) { return Number(c.price) > 0; });
      optKids.push(h('div', { class: 'cu-opt' + (ui.optBad[g.id] ? ' is-bad' : ''), 'data-g': g.id }, [
        h('p', { class: 'cu-opt__t' }, [
          h('span', { text: g.ar }),
          h('small', { class: 'cu-opt__b' + (g.req ? ' is-req' : ''), text: optBadge(g) })
        ]),
        h('div', null, g.choices.map(function (ch) {
          var sel = (ui.opts[g.id] || []).indexOf(ch.id) >= 0;
          return h('label', { class: 'cu-opt__r' }, [
            h('input', {
              type: mx === 1 ? 'radio' : 'checkbox', name: g.id, checked: sel,
              onchange: function (e) {
                var cur = (ui.opts[g.id] || []).slice();
                var wrap = document.querySelector('.cu-opt[data-g="' + g.id + '"]');
                if (mx === 1) ui.opts[g.id] = [ch.id];
                else if (e.target.checked) {
                  /* at the cap the extra tap is refused and said out loud, never
                     silently swallowed while the box still looks ticked */
                  if (mx != null && cur.length >= mx) { e.target.checked = false; if (wrap) wrap.classList.add('is-full'); return; }
                  if (cur.indexOf(ch.id) < 0) cur.push(ch.id);
                  ui.opts[g.id] = cur;
                  if (wrap) wrap.classList.remove('is-full');
                } else {
                  cur = cur.filter(function (x) { return x !== ch.id; });
                  ui.opts[g.id] = cur;
                  if (wrap) wrap.classList.remove('is-full');
                }
                if (optOk(g)) delete ui.optBad[g.id];
                if (wrap) wrap.classList.toggle('is-bad', !optOk(g));
                var priceEl = document.getElementById('sheetPrice');
                if (priceEl) priceEl.replaceChildren(S.moneyEl(sheetUnit(it)));
                var sumEl = document.getElementById('sheetBtnSum');
                if (sumEl) sumEl.replaceChildren(S.moneyEl(sheetUnit(it) * ui.qty));
              }
            }),
            h('span', { text: ch.ar }),
            priced ? h('span', { class: 'cu-item__p' }, [(!g.abs && ch.price) ? h('span', { text: '+' }) : null, S.moneyEl(ch.price || 0)]) : null
          ]);
        })),
        h('small', { class: 'cu-bad cu-opt__h', text: T('cu_pick_hint', { n: optMin(g), g: g.ar }) }),
        mx != null && mx > 1 ? h('small', { class: 'cu-bad cu-opt__f', text: T('cu_pick_full', { n: mx }) }) : null
      ]));
    });
    var sheetIn = h('div', { class: 'cu-sheet__in', id: 'sheetIn' }, [
      h('div', { class: 'cu-sheet__grab', 'aria-hidden': 'true' }),
      h('div', { class: 'cu-sheet__h' }, [
        h('h2', { text: S.nm(it) }),
        h('button', { type: 'button', class: 'cu-sheet__x', id: 'sheetClose', 'aria-label': T('close'), onclick: closeSheet }, ['×'])
      ]),
      h('div', { class: 'cu-sheet__meta' }, [
        h('p', { class: 'cu-sheet__p', id: 'sheetPrice' }, [S.moneyEl(sheetUnit(it))]),
        S.nmAlt(it) ? h('div', { class: 'cu-item__en', text: S.nmAlt(it) }) : null
      ]),
      it.img ? h('div', { class: 'cu-sheet__ph' }, [h('img', { src: it.img, alt: '', loading: 'lazy' })]) : null,
      it.desc ? h('p', { class: 'cu-sheet__d', text: it.desc }) : null,
      optKids.length ? h('div', { class: 'cu-sheet__opts' }, optKids) : null,
      h('div', { class: 'cu-sheet__foot' }, [
      h('div', { class: 'cu-qty', role: 'group', 'aria-label': T('cu_qty') }, [
        h('button', {
          type: 'button', class: 'cu-qty__b', id: 'qtyMinus', 'aria-label': T('cu_qty') + ' −',
          disabled: ui.qty <= 1, onclick: function () { setQty(ui.qty - 1, it); }
        }, ['−']),
        h('b', { class: 'cu-qty__n', id: 'sheetQty', text: String(ui.qty), 'aria-live': 'polite' }),
        h('button', {
          type: 'button', class: 'cu-qty__b', id: 'qtyPlus', 'aria-label': T('cu_qty') + ' +',
          onclick: function () { setQty(ui.qty + 1, it); }
        }, ['+'])
      ]),
      h('button', { type: 'button', class: 'btn btn--red btn--full btn--order', onclick: function () { sheetAdd(it); } }, [
        h('span', { text: T('cu_add_cart') }),
        h('b', { class: 'btn__sum', id: 'sheetBtnSum' }, [S.moneyEl(sheetUnit(it) * ui.qty)])
      ])
      ])
    ]);
    var overlay = h('div', { class: 'cu-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': S.nm(it), onclick: function (e) { if (e.target === overlay) closeSheet(); } }, [sheetIn]);
    dragSheet(sheetIn, overlay);
    return [overlay];
  }
  /* one place changes the quantity: the number, its pop, the disabled minus and the
     running total on the order button all follow from here */
  function setQty(n, it) {
    ui.qty = Math.min(9, Math.max(1, n));
    var num = document.getElementById('sheetQty');
    var minus = document.getElementById('qtyMinus');
    var sum = document.getElementById('sheetBtnSum');
    if (num) { num.textContent = String(ui.qty); num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop'); }
    if (minus) minus.disabled = ui.qty <= 1;
    if (sum && it) sum.replaceChildren(S.moneyEl(sheetUnit(it) * ui.qty));
  }
  /* a choice either adds to the price (an extra) or replaces it (a size tier:
     single / double / triple each has its own printed price) */
  function sheetUnit(it) {
    var extra = 0, base = it.price;
    (it.opts || []).forEach(function (g) {
      (ui.opts[g.id] || []).forEach(function (cid) {
        var ch = g.choices.filter(function (c) { return c.id === cid; })[0];
        if (!ch) return;
        if (g.abs) base = Number(ch.price) || 0;
        else extra += Number(ch.price) || 0;
      });
    });
    return base + extra;
  }
  function closeSheet() {
    var from = ui.sheetFor;
    ui.qty = 1; ui.opts = {}; ui.optBad = {}; ui.sheetFor = null;
    history.replaceState(null, '', '#/menu');
    render();
    focusItemAdd(from);
  }

  /* put focus back on the item that opened the sheet. the menu list fills in on the
     next tick, so the lookup runs twice: once now, once after the list is mounted */
  function focusItemAdd(id) {
    if (!id) return;
    var restore = function () {
      var row = view.querySelector('.cu-item[data-id="' + id + '"]');
      var btn = row && row.querySelector('.cu-item__add');
      if (btn) btn.focus();
    };
    restore();
    setTimeout(restore, 0);
  }

  /* the item sheet is a modal dialog: Escape closes it, Tab stays inside it */
  function sheetFocusables(sheet) {
    var list = sheet.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])');
    return Array.prototype.filter.call(list, function (el) { return el.offsetWidth || el.offsetHeight || el.getClientRects().length; });
  }
  document.addEventListener('keydown', function (e) {
    var sheet = document.querySelector('.cu-sheet');
    if (!sheet) return;
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); closeSheet(); return; }
    if (e.key !== 'Tab') return;
    var f = sheetFocusables(sheet);
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], here = document.activeElement;
    var outside = !sheet.contains(here);
    if (e.shiftKey) {
      if (here === first || outside) { e.preventDefault(); last.focus(); }
    } else if (here === last || outside) { e.preventDefault(); first.focus(); }
  });

  /* drag the sheet down to close */
  function dragSheet(sheetIn, overlay) {
    var y0 = 0, dy = 0, dragging = false, id0 = null;
    sheetIn.addEventListener('pointerdown', function (e) {
      if (!e.target.closest('.cu-sheet__grab')) return;
      dragging = true; y0 = e.clientY; dy = 0; id0 = e.pointerId;
      sheetIn.style.transition = 'none';
    });
    sheetIn.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== id0) return;
      dy = Math.max(0, e.clientY - y0);
      sheetIn.style.transform = 'translateY(' + dy + 'px)';
      overlay.style.background = 'rgba(48,34,31,' + Math.max(0.12, 0.45 - dy / 900) + ')';
    });
    function end() {
      if (!dragging) return;
      dragging = false;
      sheetIn.style.transition = '';
      if (dy > 90) { closeSheet(); return; }
      sheetIn.style.transform = '';
      overlay.style.background = '';
    }
    sheetIn.addEventListener('pointerup', end);
    sheetIn.addEventListener('pointercancel', end);
    sheetIn.addEventListener('pointerleave', end);
  }

  function addToCart(it) {
    var opts = [];
    (it.opts || []).forEach(function (g) {
      (ui.opts[g.id] || []).forEach(function (cid) {
        var ch = g.choices.filter(function (c) { return c.id === cid; })[0];
        /* the line stores the difference from the item's own price, so a tier
           replaces it and an extra adds to it and the line total stays right */
        if (ch) opts.push({ id: ch.id, ar: ch.ar, price: g.abs ? (Number(ch.price) - it.price) : (Number(ch.price) || 0) });
      });
    });
    var key = it.id + '|' + opts.map(function (o) { return o.id; }).sort().join(',');
    var line = cart.lines.filter(function (l) { return l.key === key; })[0];
    if (line) line.q = Math.min(20, line.q + ui.qty);
    else cart.lines.push({ key: key, id: it.id, ar: it.ar, en: it.en, price: it.price, q: ui.qty, note: '', opts: opts });
    S.cartSet(cart);
    var added = it.id;
    ui.qty = 1; ui.opts = {}; ui.optBad = {};
    history.replaceState(null, '', '#/menu');
    ui.flash = added;
    render();
    focusItemAdd(added);
    if (!REDUCE) {
      var badge = cartCountEl;
      badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
    }
  }


  /* ---------- booking ---------- */
  function todayISO(off) {
    var d = new Date(); d.setDate(d.getDate() + (off || 0));
    return d.toISOString().slice(0, 10);
  }
  function bookView(st) {
    if (ui.book) {
      var r = ui.book;
      return [
        h('h2', { class: 'h2 rise' }, [T('bk_done_t')]),
        h('div', { class: 'bk-sum rise', 'data-d': '2' }, [
          h('div', { class: 'bk-sum__r' }, [h('span', { text: T('bk_who') }), h('b', { text: r.name })]),
          h('div', { class: 'bk-sum__r' }, [h('span', { text: T('bk_phone') }), h('b', { text: r.phone })]),
          h('div', { class: 'bk-sum__r' }, [h('span', { text: T('bk_party') }), h('b', { text: r.party + ' ' + T('bk_guests') })]),
          h('div', { class: 'bk-sum__r' }, [h('span', { text: T('bk_when') }), h('b', { text: r.date + ' · ' + r.time })]),
          r.note ? h('div', { class: 'bk-sum__r' }, [h('span', { text: T('bk_note') }), h('b', { text: r.note })]) : null
        ]),
        h('button', { type: 'button', class: 'btn btn--ghost btn--full', onclick: function () { ui.book = null; render(); } }, [T('bk_again')])
      ];
    }
    var f = ui.bookForm || (ui.bookForm = { name: '', phone: '', party: '2', date: todayISO(0), time: '20:00', note: '' });
    var errs = ui.bookErr || {};
    function field(key, label, attrs, wrapCls) {
      var id = 'bk_' + key;
      return h('div', { class: 'bk-field' + (errs[key] ? ' is-bad' : ''), 'data-k': key }, [
        h('label', { for: id, text: label }),
        h('input', Object.assign({
          id: id, value: f[key], 'aria-invalid': errs[key] ? 'true' : null,
          'aria-describedby': errs[key] ? id + '_e' : null,
          oninput: function (e) { f[key] = e.target.value; }
        }, attrs || {})),
        errs[key] ? h('span', { class: 'bk-err', id: id + '_e', text: errs[key] }) : null
      ]);
    }
    var noteEl = h('textarea', {
      id: 'bk_note', class: 'bk-area', rows: '2', placeholder: T('bk_note'),
      oninput: function (e) { f.note = e.target.value; }
    });
    noteEl.value = f.note || '';

    function submit() {
      var e = {};
      var name = (f.name || '').trim();
      var phone = (f.phone || '').replace(/[\s-]/g, '');
      var party = parseInt(f.party, 10);
      if (name.length < 2) e.name = T('bk_err_name');
      if (!/^(\+?20)?0?1[0-9]{9}$/.test(phone) && !/^[0-9]{8,15}$/.test(phone)) e.phone = T('bk_err_phone');
      if (!(party >= 1 && party <= 20)) e.party = T('bk_err_party');
      var dmin = todayISO(0), dmax = todayISO(60);
      if (!f.date || f.date < dmin || f.date > dmax) e.date = T('bk_err_date');
      var hm = /^([0-9]{2}):([0-9]{2})$/.exec(f.time || '');
      var mins = hm ? (+hm[1]) * 60 + (+hm[2]) : -1;
      /* their hours: 9:00 to 1:00, and Monday closes at midnight */
      var monday = false;
      if (f.date) { var dd = new Date(f.date + 'T12:00:00'); monday = dd.getDay() === 1; }
      var lastCall = monday ? 0 : 60;
      if (mins < 0 || (mins < 540 && mins > lastCall)) e.time = T('bk_err_time');
      ui.bookErr = e;
      var keys = Object.keys(e);
      if (keys.length) {
        render();
        var first = document.querySelector('.bk-field.is-bad input, .bk-field.is-bad textarea');
        if (first) first.focus();
        return;
      }
      var rec = { name: name, phone: phone, party: party, date: f.date, time: f.time, note: (f.note || '').trim() };
      ui.bookErr = null;
      ui.bookBusy = true;
      render();
      S.resAdd(rec).then(function (res) {
        ui.bookBusy = false;
        if (!res || !res.ok) {
          var code = (res && res.error) || 'net';
          ui.bookErr = { form: T('bk_err_' + (code === 'rate' || code === 'past' ? code : code === 'phone' ? 'phone_srv' : 'net')) };
          render();
          return;
        }
        ui.book = rec;
        render();
      });
    }

    return [
      h('h2', { class: 'h2 rise' }, [T('bk_h')]),
      h('p', { class: 'muted rise', 'data-d': '1' }, [T(S.apiSupa() ? 'bk_lead_live' : 'bk_lead')]),
      h('form', { class: 'bk-form rise', 'data-d': '2', novalidate: true, onsubmit: function (ev) { ev.preventDefault(); submit(); } }, [
        field('name', T('bk_name'), { type: 'text', autocomplete: 'name', required: true }),
        field('phone', T('bk_phone'), { type: 'tel', inputmode: 'tel', autocomplete: 'tel', required: true }),
        h('div', { class: 'bk-row2' }, [
          field('party', T('bk_party'), { type: 'number', min: '1', max: '20', inputmode: 'numeric' }),
          field('date', T('bk_date'), { type: 'date', min: todayISO(0), max: todayISO(60) })
        ]),
        field('time', T('bk_time'), { type: 'time', step: '900' }),
        h('div', { class: 'bk-field' + (errs.note ? ' is-bad' : '') }, [h('label', { for: 'bk_note', text: T('bk_note') }), noteEl]),
        errs.form ? h('p', { class: 'bk-err bk-err--form', role: 'alert', text: errs.form }) : null,
        h('button', { type: 'submit', class: 'btn btn--red btn--full', disabled: ui.bookBusy ? true : null }, [T(ui.bookBusy ? 'bk_sending' : 'bk_send')])
      ])
    ];
  }

  /* ---------- cart ---------- */
  function cartView(st) {
    if (!cart.lines.length) {
      return [h('div', { class: 'cu-empty rise' }, [
        h('b', { text: T('cu_cart_empty_t') }),
        h('p', { class: 'muted', text: T('cu_cart_empty_s') }),
        h('button', { type: 'button', class: 'btn btn--red', onclick: function () { go('#/menu'); } }, [T('cu_open_menu')])
      ])];
    }
    var t = cartTotals(st);
    var rows = cart.lines.map(function (l, i) {
      var line = h('div', { class: 'cu-line', 'data-d': REDUCE ? null : String(Math.min(i + 1, 6)) }, [
        h('div', { class: 'cu-line__in' }, [
          h('div', { class: 'cu-line__b' }, [
            h('div', { class: 'cu-line__n', text: S.nm(l) }),
            l.opts && l.opts.length ? h('div', { class: 'cu-line__o', text: l.opts.map(function (o) { return o.ar; }).join(' · ') }) : null
          ]),
          h('div', { class: 'cu-line__meta' }, [
            h('div', { class: 'cu-line__p' }, [S.moneyEl((l.price + (l.opts || []).reduce(function (a, o) { return a + o.price; }, 0)) * l.q)]),
            h('div', { class: 'cu-line__act' }, [
              h('div', { class: 'cu-step' }, [
                h('button', { type: 'button', 'aria-label': '-', onclick: function () { bump(l, -1); } }, ['−']),
                h('b', { text: String(l.q) }),
                h('button', { type: 'button', 'aria-label': '+', onclick: function () { bump(l, 1); } }, ['+'])
              ]),
              h('button', { type: 'button', class: 'cu-line__del', 'aria-label': T('delete') + ' ' + S.nm(l), onclick: function () { bump(l, -l.q); } }, ['✕'])
            ])
          ])
        ])
      ]);
      swipeLine(line, l);
      return line;
    });
    /* the checkout asks who it is for and which table. Both are required: the
       kitchen calls the name out, and a ticket with no table cannot be carried. */
    var nameEl = h('input', {
      id: 'cu_name', class: 'cu-in', type: 'text', autocomplete: 'name', placeholder: T('cu_name_ph'),
      oninput: function (e) { cart.name = e.target.value; if (e.target.value.trim()) ui.badName = false; S.cartSet(cart); }
    });
    nameEl.value = cart.name || '';
    var tableEl = h('input', {
      id: 'cu_table', class: 'cu-in', type: 'text', inputmode: 'numeric', placeholder: T('cu_table_ph'),
      oninput: function (e) {
        var v = e.target.value.replace(/[^0-9]/g, '');
        if (v !== e.target.value) e.target.value = v;
        cart.table = v ? Number(v) : null;
        if (v) ui.badTable = false;
        S.cartSet(cart);
      }
    });
    tableEl.value = cart.table ? String(cart.table) : '';
    /* a textarea takes its text through .value, not through an attribute */
    var noteEl = h('textarea', {
      class: 'cu-note', placeholder: T('cu_note_ph'),
      oninput: function (e) { cart.note = e.target.value; S.cartSet(cart); }
    });
    noteEl.value = cart.note || '';
    var sendBtn = h('button', {
      type: 'button', class: 'btn btn--red btn--full btn--order', id: 'sendBtn',
      disabled: (cart.lines.length && !ui.sending) ? null : true, onclick: send
    }, [
      h('span', { class: 'btn__lbl', text: ui.sending ? T('cu_sending') : T('cu_send') }),
      h('b', { class: 'btn__sum' }, [S.moneyEl(t.total)])
    ]);
    return [
      h('h2', { class: 'h2 rise' }, [T('cu_cart')]),
      h('p', { class: 'muted rise', 'data-d': '1' }, [
        T('table_n', { n: cart.table || '—' }), ' · ',
        h('a', { href: '#/table', text: T('cu_change_table') })
      ]),
      h('div', { class: 'cu-lines' }, rows),
      h('div', { class: 'cu-form' }, [
        h('label', { class: 'cu-fld' + (ui.badName ? ' is-bad' : '') }, [
          h('span', { text: T('cu_name_label') }), nameEl,
          ui.badName ? h('small', { class: 'cu-bad', text: T('cu_need_name') }) : null
        ]),
        h('label', { class: 'cu-fld' + (ui.badTable ? ' is-bad' : '') }, [
          h('span', { text: T('cu_table_label') }), tableEl,
          ui.badTable ? h('small', { class: 'cu-bad', text: T('cu_need_table') }) : null
        ])
      ]),
      h('label', { class: 'ad-field' }, [h('span', { text: T('cu_note_label') })]),
      noteEl,
      h('div', { class: 'cu-tot' }, [
        h('div', { class: 'cu-tot__r' }, [h('span', { text: T('cu_subtotal') }), h('span', null, [S.moneyEl(t.subtotal)])]),
        h('div', { class: 'cu-tot__r' }, [h('span', { text: T('cu_service', { n: st.settings.service }) }), h('span', null, [S.moneyEl(t.service)])]),
        h('div', { class: 'cu-tot__r' }, [h('span', { text: T('cu_tax', { n: st.settings.tax }) }), h('span', null, [S.moneyEl(t.tax)])]),
        h('div', { class: 'cu-tot__r cu-tot__r--sum' }, [h('span', { text: T('cu_total') }), h('span', null, [S.moneyEl(t.total)])])
      ]),
      ui.sendErr ? h('div', { class: 'cu-send-err', role: 'alert' }, [
        h('b', { text: T('cu_send_fail') }),
        h('p', { text: T('cu_fail_' + ui.sendErr) })
      ]) : null,
      sendBtn,
      h('button', { type: 'button', class: 'btn btn--ghost btn--full', onclick: function () { go('#/menu'); } }, [T('cu_more_items')]),
      h('button', { type: 'button', class: 'btn btn--line btn--full', onclick: function () { go('#/book'); } }, [T('bk_h')])
    ];
  }

  /* swipe a cart line sideways to remove it */
  function swipeLine(line, l) {
    var inner = line.querySelector('.cu-line__in');
    var x0 = 0, dx = 0, on = false, id0 = null;
    line.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      on = true; x0 = e.clientX; dx = 0; id0 = e.pointerId;
      inner.style.transition = 'none';
    });
    line.addEventListener('pointermove', function (e) {
      if (!on || e.pointerId !== id0) return;
      dx = e.clientX - x0;
      inner.style.transform = 'translateX(' + dx + 'px)';
      line.classList.toggle('is-drag', Math.abs(dx) > 8);
    });
    function end() {
      if (!on) return;
      on = false;
      inner.style.transition = '';
      if (Math.abs(dx) > 80) {
        line.style.height = line.offsetHeight + 'px';
        line.classList.add('is-gone');
        setTimeout(function () { bump(l, -l.q); }, REDUCE ? 0 : 180);
        return;
      }
      inner.style.transform = '';
      line.classList.remove('is-drag');
    }
    line.addEventListener('pointerup', end);
    line.addEventListener('pointercancel', end);
  }

  function bump(line, d) {
    line.q += d;
    if (line.q <= 0) cart.lines = cart.lines.filter(function (l) { return l !== line; });
    S.cartSet(cart);
    render();
  }

  function send() {
    if (!cart.lines.length) return;
    var who = (cart.name || '').trim();
    if (!who || !cart.table) {
      ui.badName = !who; ui.badTable = !cart.table;
      render();
      var f = document.getElementById(!who ? 'cu_name' : 'cu_table');
      if (f) f.focus();
      return;
    }
    var live = !!(S.apiOn() && S.apiSupa());
    if (ui.sending) return;
    var btn = document.getElementById('sendBtn');
    if (btn) {
      btn.classList.add('is-busy');
      var lbl = btn.querySelector('.btn__lbl');
      if (lbl) lbl.textContent = T('cu_send');
    }
    if (live) {
      ui.sending = true;
      ui.sendErr = null;
      render();
    }
    var finish = function () {
      var id = S.createOrder({
        table: cart.table, items: cart.lines, note: cart.note, customer: who,
        onId: function (serverId, localId) {
          /* the guest's link is the server id from the moment it exists */
          ui.sending = false; ui.sendErr = null;
          var h = location.hash;
          if (h !== '#/cart' && h !== '#/order/' + localId) {
            /* the guest wandered off while the server was answering: keep the
               order, drop the cart, and let them find it from the menu */
            S.cartClear(); cart = S.cartGet(); render(); return;
          }
          S.cartClear();
          cart = S.cartGet();
          go('#/order/' + serverId);
          render();
        },
        onFail: function (err) {
          /* a refused write is loud: the reason on screen, the cart untouched */
          ui.sending = false;
          ui.sendErr = (err && err.code) || 'server';
          render();
        }
      });
      if (live) return;   /* the server has the last word - wait for onId or onFail */
      S.cartClear();
      cart = S.cartGet();
      go('#/order/' + id);
      render();
    };
    if (REDUCE) finish(); else setTimeout(finish, 420);
  }

  /* ---------- the staff door ---------- */
  /* press and hold the logo for 800ms. Nothing on the customer pages points at
     a staff surface; a short ring is the only sign that the press registered. */
  (function () {
    var brand = document.querySelector('.cu-top__brand');
    if (!brand) return;
    /* the demo has no API behind the door, so it has no door */
    if (!S.apiSupa()) return;
    var timer = null, held = false;
    function stop() { if (timer) { clearTimeout(timer); timer = null; } }
    function fire() {
      timer = null; held = true;
      brand.classList.add('is-door');
      setTimeout(function () { location.href = 'staff.html'; }, 240);
    }
    brand.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      held = false; stop();
      timer = setTimeout(fire, 800);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      brand.addEventListener(ev, function () { stop(); if (!held) brand.classList.remove('is-door'); });
    });
    brand.addEventListener('click', function (e) { if (held) { e.preventDefault(); held = false; } });
    brand.addEventListener('contextmenu', function (e) { if (timer || held) e.preventDefault(); });
  })();

  /* ---------- order / tracking ---------- */
  function orderView(st, id) {
    var o = st.orders.filter(function (x) { return x.id === id || x.remote === id; })[0];
    if (o && S.apiSupa()) {
      S.orderTrack(id).then(function (moved) { if (moved) render(); });
      if (!ui.trackTimer) ui.trackTimer = setInterval(function () {
        if (location.hash.indexOf('#/order/') !== 0) { clearInterval(ui.trackTimer); ui.trackTimer = null; return; }
        S.orderTrack(location.hash.split('/')[2]).then(function (moved) { if (moved) render(); });
      }, 15000);
    }
    if (!o && S.apiSupa()) {
      /* the link the guest kept: ask the database for it */
      if (!ui.fetchingFor || ui.fetchingFor !== id) {
        ui.fetchingFor = id;
        S.orderFetch(id).then(function (ok) {
          ui.fetchingFor = null;
          ui.fetchTries = (ui.fetchTries || 0) + 1;
          render();
          /* one more try before we ever tell a guest we lost the order */
          if (!ok && ui.fetchTries < 3) setTimeout(render, 600);
        }).catch(function () { ui.fetchingFor = null; render(); });
      }
      if ((ui.fetchTries || 0) >= 3) {
        return [h('div', { class: 'cu-empty' }, [
          h('b', { text: T('cu_not_found_t') }),
          h('p', { class: 'muted', text: T('cu_not_found_s') }),
          h('button', { type: 'button', class: 'btn btn--red', onclick: function () { go('#/menu'); } }, [T('cu_menu')])
        ])];
      }
      return [h('div', { class: 'cu-empty' }, [h('b', { text: T('cu_loading_t') }), h('p', { class: 'muted', text: T('cu_loading_s') })])];
    }
    if (!o) {
      return [h('div', { class: 'cu-empty' }, [
        h('b', { text: T('cu_not_found_t') }),
        h('p', { class: 'muted', text: T('cu_not_found_s') }),
        h('button', { type: 'button', class: 'btn btn--red', onclick: function () { go('#/menu'); } }, [T('cu_menu')])
      ])];
    }
    var STEPS = [
      { t: T('st1_t'), d: T('st1_d') },
      { t: T('st2_t'), d: T('st2_d') },
      { t: T('st3_t'), d: T('st3_d') },
      { t: T('st4_t'), d: T('st4_d') }
    ];
    var idx = ['new', 'cooking', 'ready', 'served'].indexOf(o.status);
    var steps = h('ol', { class: 'cu-stepsl' }, STEPS.map(function (sp, i) {
      var cls = 'cu-stepl' + (i < idx ? ' is-done' : (i === idx ? ' is-now' : ''));
      return h('li', { class: cls }, [
        h('span', { class: 'cu-stepl__d', text: i < idx ? '✓' : String(i + 1) }),
        h('div', { class: 'cu-stepl__b' }, [h('b', { text: sp.t }), h('small', { text: i === idx ? T('cu_now', { t: S.clock(o.stageAt) }) : sp.d })])
      ]);
    }));
    var items = h('ul', { class: 'kt-tk__items' }, o.items.map(function (l) {
      return h('li', null, [h('b', { text: l.q + '×' }), h('span', { text: S.nm(l) + (l.opts && l.opts.length ? ' · ' + l.opts.map(function (x) { return x.ar; }).join(' · ') : '') })]);
    }));
    return [
      o.status === 'canceled' ? h('div', { class: 'cu-banner' }, [T('cu_canceled')]) : null,
      h('div', { class: 'cu-track rise' }, [
        h('div', { class: 'cu-track__no' }, [
          h('div', { class: 'cu-track__id' }, [h('span', { class: 'eyebrow', text: T('cu_order_word') }), h('b', { dir: 'ltr', text: '#' + o.no })]),
          o.customer ? h('p', { class: 'cu-track__who', text: T('cu_hi', { n: o.customer }) }) : null,
          h('div', { class: 'pill pill--' + o.status, text: S.statusLabel(o.status) })
        ]),
        h('p', { class: 'muted', text: T('table_n', { n: o.table }) + ' · ' + T('cu_opened', { t: S.clock(o.born) }) }),
        steps
      ]),
      h('div', { class: 'ad-card rise', 'data-d': '2' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('cu_your_order') }), h('span', { class: 'muted', text: T('cu_items_n', { n: o.items.length }) })]),
        items,
        o.note ? h('p', { class: 'kt-tk__note', text: T('ad_note_prefix', { t: o.note }) }) : null,
        h('div', { class: 'cu-tot' }, [
          h('div', { class: 'cu-tot__r' }, [h('span', { text: T('cu_subtotal') }), h('span', null, [S.moneyEl(o.subtotal)])]),
          h('div', { class: 'cu-tot__r' }, [h('span', { text: T('cu_service_and_tax') }), h('span', null, [S.moneyEl(o.service + o.tax)])]),
          h('div', { class: 'cu-tot__r cu-tot__r--sum' }, [h('span', { text: T('cu_total') }), h('span', null, [S.moneyEl(o.total)])])
        ])
      ]),
      h('button', { type: 'button', class: 'btn btn--red btn--full', onclick: function () { go('#/menu'); } }, [T('cu_order_again')]),
    ];
  }

  /* ---------- render ---------- */
  /* the ordering app still carries the place: address, phones, social. No hours:
     the cafe publishes none, so the site states none. */
  function paintFoot() {
    var f = document.getElementById('foot');
    if (!f) return;
    f.replaceChildren(
      h('div', { class: 'cu-foot__in' }, [
        h('div', { class: 'cu-foot__row' }, [
          h('b', { class: 'cu-foot__k', text: 'The Smith' }),
          h('span', { class: 'cu-foot__v', text: T('ft_addr') })
        ]),
        h('div', { class: 'cu-foot__row' }, [
          h('a', { class: 'cu-foot__v', href: 'tel:+201005083950', text: '01005083950' }),
          h('a', { class: 'cu-foot__v', href: 'tel:+201092215373', text: '01092215373' }),
          h('a', { class: 'cu-foot__v', href: 'https://www.instagram.com/the_smith_cafe/', target: '_blank', rel: 'noopener noreferrer' }, [
            h('span', { class: 'cu-foot__badge', text: 'Instagram' }),
            h('span', { text: 'the_smith_cafe' })
          ])
        ])
      ])
    );
  }

  function render() {
    var st = S.load();
    var r = route();
    var kids;
    if (r.name === 'table') kids = tableView(st);
    else if (r.name === 'cart') kids = cartView(st);
    else if (r.name === 'order') kids = orderView(st, r.id);
    else if (r.name === 'book') kids = bookView(st);
    else if (r.name === 'photos') kids = photosView(st);
    else kids = menuView(st);
    if (r.item) kids = kids.concat(sheetView(st, r.item));
    var wasOpen = !!ui.sheetFor;
    S.mount(view, kids);
    chrome(st, r);
    if (r.item) {
      ui.sheetFor = r.item;
      var sheetNow = document.querySelector('.cu-sheet');
      if (!wasOpen || !sheetNow || !sheetNow.contains(document.activeElement)) {
        var sheetX = document.getElementById('sheetClose');
        if (sheetX) sheetX.focus();
      }
    } else if (wasOpen) ui.sheetFor = null;
    if (ui.flash) {
      var row = view.querySelector('.cu-item[data-id="' + ui.flash + '"], .cu-card[data-id="' + ui.flash + '"]');
      if (row) { row.classList.add('is-added'); setTimeout(function () { row.classList.remove('is-added'); }, 700); }
      ui.flash = null;
    }
    if (r.name === 'menu' || r.name === 'photos') pullMenu();
    /* the tracking page's live block is left alone: it changes on its own, and a
       status that moves is read, not watched */
    if (r.name === 'menu' || r.name === 'photos' || r.name === 'cart' || r.name === 'book') armReveal();
    enterView(r.name + (r.item || '') + (r.id || ''));
    if (r.name === 'menu' && !r.item) { attachCatSwipe(); moveInk(); }
      paintFoot();
}

  /* swipe the menu sideways to change section */
  function attachCatSwipe() {
    var x0 = 0, y0 = 0, t0 = 0, lock = null;
    view.onpointerdown = function (e) {
      if (e.target.closest('input,button,a,textarea')) return;
      x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); lock = null;
    };
    view.onpointermove = function (e) {
      if (!t0) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (!lock) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        lock = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
      }
      if (lock !== 'x' || ui.q) return;
      var host = document.getElementById('menuList');
      if (!host || REDUCE) return;
      host.style.transition = 'none';
      host.style.transform = 'translateX(' + (dx * 0.36) + 'px)';
      host.style.opacity = String(1 - Math.min(.3, Math.abs(dx) / 620));
    };
    view.onpointerup = function (e) {
      if (!t0) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      var hostEl = document.getElementById('menuList');
      if (hostEl) { hostEl.style.transition = ''; hostEl.style.transform = ''; hostEl.style.opacity = ''; }
      var quick = Date.now() - t0 < 700;
      t0 = 0;
      if (ui.q) return;
      if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.6 || !quick) return;
      var st = S.load();
      var cur = catNow(st, null);
      var i = st.menu.cats.map(function (c) { return c.id; }).indexOf(cur);
      var rtl = window.I18N.dir() === 'rtl';
      var forward = rtl ? dx > 0 : dx < 0;
      var ni = Math.min(st.menu.cats.length - 1, Math.max(0, i + (forward ? 1 : -1)));
      if (ni === i) return;
      ui.cat = st.menu.cats[ni].id;
      ui.ink = null;
      render();
      var host = document.getElementById('menuList');
      if (host && !REDUCE) { host.classList.add('slide-' + (forward ? 'in' : 'back')); }
    };
  }

  cartBtn.addEventListener('click', function () { go('#/cart'); });
  tblBtn.addEventListener('click', function () { go('#/table'); });
  window.addEventListener('hashchange', function () { ui.q = ''; render(); window.scrollTo(0, 0); });
  S.onChange(function () {
    var r = route();
    if (r.name === 'order' || r.name === 'table') render();
    else chrome(S.load(), r);
  });

  /* language */
  if (window.themeSwitch) langSlot.appendChild(window.themeSwitch('cu-theme'));
  langSlot.appendChild(window.langSwitch('cu-lang'));
  window.I18N.onChange(function () { ui.ink = null; render(); setTimeout(catsFade, 40); });
  catsEl.addEventListener('scroll', catsFade, { passive: true });
  window.addEventListener('resize', catsFade);

  document.title = 'The Smith · ' + T('cu_track');
  if (!location.hash) history.replaceState(null, '', cart.table ? '#/menu' : '#/table');
  render();
})();
