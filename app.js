/* Customer surface: table, menu, item sheet, cart, order tracking. */
(function () {
  'use strict';
  var S = window.Smith, h = S.h, s = S.s;
  var view = document.getElementById('view');
  var catsEl = document.getElementById('cats');
  var barEl = document.getElementById('bar');
  var tblBtn = document.getElementById('tblBtn');
  var cartBtn = document.getElementById('cartBtn');
  var cartCountEl = document.getElementById('cartCount');
  var subLeft = document.getElementById('subLeft');
  var subRight = document.getElementById('subRight');

  var cart = S.cartGet();
  var ui = { q: '', cat: null, qty: 1, opts: {} };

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

  /* ---------- chrome ---------- */
  function chrome(st, r) {
    tblBtn.textContent = cart.table ? 'ترابيزة ' + cart.table : 'اختار ترابيزة';
    var n = cartQty();
    cartCountEl.textContent = String(n);
    cartCountEl.hidden = n === 0;
    var showCats = r.name === 'menu';
    catsEl.hidden = !showCats;
    if (showCats) {
      S.mount(catsEl, st.menu.cats.map(function (c) {
        return h('button', {
          type: 'button', class: 'cu-cat' + (catNow(st, c.id) === c.id ? ' is-on' : ''),
          onclick: function () { ui.cat = c.id; ui.q = ''; render(); }
        }, [c.ar]);
      }));
    }
    subLeft.textContent = r.name === 'order' ? 'متابعة الطلب' : (r.name === 'cart' ? 'السلة' : (r.name === 'table' ? 'الترابيزة' : 'المنيو'));
    subRight.textContent = cart.table ? ('ترابيزة ' + cart.table) : 'الأسعار قبل الخدمة والضريبة';
    if (r.name === 'order') {
      var ord = st.orders.filter(function (x) { return x.id === r.id; })[0];
      if (ord) {
        tblBtn.textContent = 'ترابيزة ' + ord.table;
        subRight.textContent = S.STATUS[ord.status];
      }
    }
    /* bottom bar */
    if (r.name === 'menu' && cartQty() > 0) {
      var t = cartTotals(st);
      barEl.hidden = false;
      S.mount(barEl, [h('div', { class: 'cu-bar__in' }, [
        h('div', { class: 'cu-bar__sum' }, [h('b', { text: S.money(t.subtotal) }), cartQty() + ' صنف · ترابيزة ' + (cart.table || '—')]),
        h('button', { type: 'button', class: 'btn btn--red', onclick: function () { go('#/cart'); } }, ['راجع الطلب'])
      ])]);
    } else {
      barEl.hidden = true;
      S.clear(barEl);
    }
  }

  function catNow(st, id) {
    if (ui.cat && st.menu.cats.some(function (c) { return c.id === ui.cat; })) return ui.cat;
    return st.menu.cats[0] ? st.menu.cats[0].id : null;
  }

  /* ---------- table picker ---------- */
  function tableView(st) {
    var busy = activeTables(st);
    var svg = s('svg', { viewBox: '0 0 320 240', role: 'group', 'aria-label': 'خريطة ترابيزات الصالة' });
    svg.appendChild(s('rect', { class: 'wall', x: 6, y: 6, width: 308, height: 228, rx: 6 }));
    svg.appendChild(s('line', { class: 'door', x1: 130, y1: 234, x2: 190, y2: 234 }));
    svg.appendChild(s('text', { class: 'lbl', x: 160, y: 226 }, ['المدخل']));
    svg.appendChild(s('rect', { class: 'bar', x: 14, y: 14, width: 292, height: 14, rx: 3 }));
    svg.appendChild(s('text', { class: 'lbl lbl--bar', x: 160, y: 22 }, ['البار']));
    st.tables.forEach(function (t) {
      var isBusy = !!busy[t.n] && cart.table !== t.n;
      var g = s('g', {
        class: 'tbl' + (isBusy ? ' is-busy' : '') + (cart.table === t.n ? ' is-sel' : ''),
        tabindex: isBusy ? null : '0', role: 'button',
        'aria-label': 'ترابيزة ' + t.n + (isBusy ? ' فيها طلب شغال' : ''),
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
      h('h2', { class: 'h2' }, ['إنت قاعد فين؟']),
      h('p', { class: 'muted', text: 'دوس على ترابيزتك، أو افتح الكود اللي عليها. اللي باهت فيها طلب شغال دلوقتي.' }),
      h('div', { class: 'cu-floor' }, [svg]),
      h('div', { class: 'cu-legend' }, [
        h('span', null, [h('i'), 'فاضية']), h('span', null, [h('i', { class: 'b' }), 'فيها طلب']), h('span', null, [h('i', { class: 's' }), 'ترابيزتك'])
      ]),
      cart.table ? h('button', { type: 'button', class: 'btn btn--red btn--full', onclick: function () { go('#/menu'); } }, ['كمّل للمنيو · ترابيزة ' + cart.table]) : null
    ];
  }

  /* ---------- menu ---------- */
  function itemRow(it) {
    var out = it.avail === false;
    return h('div', { class: 'cu-item' + (out ? ' is-out' : '') }, [
      h('div', { class: 'cu-item__b' }, [
        h('div', { class: 'cu-item__n' }, [it.ar, it.en ? h('span', { class: 'cu-item__en', text: it.en }) : null]),
        it.desc ? h('p', { class: 'cu-item__d', text: it.desc }) : null
      ]),
      h('div', { class: 'cu-item__p' }, [it.from ? h('small', { text: 'من ' }) : null, S.money(it.price)]),
      h('button', {
        type: 'button', class: 'cu-item__add', 'aria-label': (out ? 'خلص: ' : 'ضيف ') + it.ar,
        disabled: out, onclick: function () { go('#/item/' + it.id); }
      }, [out ? '×' : '+'])
    ]);
  }

  function menuView(st) {
    var kids = [];
    var search = h('div', { class: 'cu-search' }, [
      s('svg', { width: '18', height: '18', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'aria-hidden': 'true' }, [s('circle', { cx: 11, cy: 11, r: 7 }), s('path', { d: 'M16.5 16.5 21 21' })]),
      h('input', {
        type: 'search', placeholder: 'دوّر على صنف', value: ui.q, 'aria-label': 'بحث في المنيو',
        oninput: function (e) { ui.q = e.target.value; renderMenuList(); }
      })
    ]);
    kids.push(search);
    kids.push(h('div', { id: 'menuList' }));
    var wrap = h('div', null, kids);
    setTimeout(function () { renderMenuList(); }, 0);
    return [wrap];
  }

  function renderMenuList() {
    var st = S.load();
    var host = document.getElementById('menuList');
    if (!host) return;
    var q = ui.q.trim();
    var list = [];
    if (q) {
      list = st.menu.items.filter(function (i) {
        return (i.ar + ' ' + (i.en || '')).toLowerCase().indexOf(q.toLowerCase()) >= 0;
      });
      S.mount(host, [
        h('p', { class: 'muted', text: list.length + ' نتيجة' }),
        h('div', null, list.map(itemRow))
      ]);
      return;
    }
    var cat = catNow(st, null);
    var items = st.menu.items.filter(function (i) { return i.cat === cat; });
    var c = S.cat(st, cat) || { ar: 'المنيو', en: '' };
    S.mount(host, [h('section', { class: 'cu-sec' }, [
      h('div', { class: 'cu-sec__h' }, [h('h2', { text: c.ar }), h('span', { text: c.en || '' })]),
      h('div', null, items.map(itemRow))
    ])]);
  }

  /* ---------- item sheet ---------- */
  function sheetView(st, id) {
    var it = S.item(st, id);
    if (!it) return [];
    ui.qty = ui.qty || 1;
    var optKids = [];
    (it.opts || []).forEach(function (g) {
      optKids.push(h('div', { class: 'cu-opt' }, [
        h('p', { class: 'cu-opt__t' }, [g.ar, g.max === 1 ? '' : h('small', { class: 'muted', text: ' · اختار لحد ' + g.max })]),
        h('div', null, g.choices.map(function (ch) {
          var sel = (ui.opts[g.id] || []).indexOf(ch.id) >= 0;
          return h('label', { class: 'cu-opt__r' }, [
            h('input', {
              type: g.max === 1 ? 'radio' : 'checkbox', name: g.id, checked: sel,
              onchange: function (e) {
                var cur = ui.opts[g.id] || [];
                if (g.max === 1) ui.opts[g.id] = [ch.id];
                else {
                  if (e.target.checked) cur.push(ch.id); else cur = cur.filter(function (x) { return x !== ch.id; });
                  if (cur.length > g.max) cur = cur.slice(cur.length - g.max);
                  ui.opts[g.id] = cur;
                }
                var priceEl = document.getElementById('sheetPrice');
                if (priceEl) priceEl.textContent = S.money(sheetUnit(it));
              }
            }),
            h('span', { text: ch.ar }),
            h('span', { class: 'cu-item__p', text: ch.price ? '+' + S.money(ch.price) : 'مجانًا' })
          ]);
        }))
      ]));
    });
    var overlay = h('div', { class: 'cu-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': it.ar, onclick: function (e) { if (e.target === overlay) closeSheet(); } }, [
      h('div', { class: 'cu-sheet__in' }, [
        h('div', { class: 'cu-sheet__h' }, [
          h('h2', { text: it.ar }),
          h('button', { type: 'button', class: 'cu-sheet__x', 'aria-label': 'قفل', onclick: closeSheet }, ['×'])
        ]),
        it.en ? h('div', { class: 'cu-item__en', text: it.en }) : null,
        h('p', { class: 'cu-sheet__p', id: 'sheetPrice', text: S.money(sheetUnit(it)) }),
        it.desc ? h('p', { class: 'cu-sheet__d', text: it.desc }) : null,
        optKids.length ? h('div', null, optKids) : null,
        h('div', { class: 'cu-qty' }, [
          h('button', { type: 'button', 'aria-label': 'أقل', onclick: function () { ui.qty = Math.max(1, ui.qty - 1); var b = document.getElementById('sheetQty'); if (b) b.textContent = String(ui.qty); } }, ['−']),
          h('b', { id: 'sheetQty', text: String(ui.qty) }),
          h('button', { type: 'button', 'aria-label': 'أكتر', onclick: function () { ui.qty = Math.min(9, ui.qty + 1); var b = document.getElementById('sheetQty'); if (b) b.textContent = String(ui.qty); } }, ['+'])
        ]),
        h('button', { type: 'button', class: 'btn btn--red btn--full', onclick: function () { addToCart(it); } }, ['ضيف للسلة'])
      ])
    ]);
    return [overlay];
  }
  function sheetUnit(it) {
    var extra = 0;
    (it.opts || []).forEach(function (g) {
      (ui.opts[g.id] || []).forEach(function (cid) {
        var ch = g.choices.filter(function (c) { return c.id === cid; })[0];
        if (ch) extra += ch.price || 0;
      });
    });
    return it.price + extra;
  }
  function closeSheet() { ui.qty = 1; ui.opts = {}; history.replaceState(null, '', '#/menu'); render(); }

  function addToCart(it) {
    var opts = [];
    (it.opts || []).forEach(function (g) {
      (ui.opts[g.id] || []).forEach(function (cid) {
        var ch = g.choices.filter(function (c) { return c.id === cid; })[0];
        if (ch) opts.push({ id: ch.id, ar: ch.ar, price: ch.price || 0 });
      });
    });
    var key = it.id + '|' + opts.map(function (o) { return o.id; }).sort().join(',');
    var line = cart.lines.filter(function (l) { return l.key === key; })[0];
    if (line) line.q = Math.min(20, line.q + ui.qty);
    else cart.lines.push({ key: key, id: it.id, ar: it.ar, price: it.price, q: ui.qty, note: '', opts: opts });
    S.cartSet(cart);
    ui.qty = 1; ui.opts = {};
    history.replaceState(null, '', '#/menu');
    render();
  }

  /* ---------- cart ---------- */
  function cartView(st) {
    if (!cart.lines.length) {
      return [h('div', { class: 'cu-empty' }, [
        h('b', { text: 'السلة فاضية' }),
        h('p', { class: 'muted', text: 'اختار حاجة من المنيو الأول.' }),
        h('button', { type: 'button', class: 'btn btn--red', onclick: function () { go('#/menu'); } }, ['افتح المنيو'])
      ])];
    }
    var t = cartTotals(st);
    var rows = cart.lines.map(function (l) {
      return h('div', { class: 'cu-line' }, [
        h('div', { class: 'cu-line__b' }, [
          h('div', { class: 'cu-line__n', text: l.ar }),
          l.opts && l.opts.length ? h('div', { class: 'cu-line__o', text: l.opts.map(function (o) { return o.ar; }).join(' · ') }) : null
        ]),
        h('div', { class: 'cu-step' }, [
          h('button', { type: 'button', 'aria-label': 'أقل', onclick: function () { bump(l, -1); } }, ['−']),
          h('b', { text: String(l.q) }),
          h('button', { type: 'button', 'aria-label': 'أكتر', onclick: function () { bump(l, 1); } }, ['+'])
        ]),
        h('div', { class: 'cu-line__p', text: S.money((l.price + (l.opts || []).reduce(function (a, o) { return a + o.price; }, 0)) * l.q) })
      ]);
    });
    return [
      h('h2', { class: 'h2' }, ['السلة']),
      h('p', { class: 'muted' }, ['ترابيزة ', h('b', { text: String(cart.table || '—') }), ' · ', h('a', { href: '#/table', text: 'غيّر الترابيزة' })]),
      h('div', null, rows),
      h('label', { class: 'ad-field' }, [h('span', { text: 'ملاحظة للمطبخ (اختياري)' })]),
      h('textarea', {
        class: 'cu-note', placeholder: 'مثال: من غير بصل، والطلب كله مع بعض', value: cart.note,
        oninput: function (e) { cart.note = e.target.value; S.cartSet(cart); }
      }),
      h('div', { class: 'cu-tot' }, [
        h('div', { class: 'cu-tot__r' }, [h('span', { text: 'المجموع' }), h('span', { text: S.money(t.subtotal) })]),
        h('div', { class: 'cu-tot__r' }, [h('span', { text: 'خدمة ' + st.settings.service + '٪' }), h('span', { text: S.money(t.service) })]),
        h('div', { class: 'cu-tot__r' }, [h('span', { text: 'ضريبة ' + st.settings.tax + '٪' }), h('span', { text: S.money(t.tax) })]),
        h('div', { class: 'cu-tot__r cu-tot__r--sum' }, [h('span', { text: 'الإجمالي' }), h('span', { text: S.money(t.total) })])
      ]),
      h('button', { type: 'button', class: 'btn btn--red btn--full', onclick: send, disabled: !cart.table }, [cart.table ? 'ابعت الطلب للمطبخ' : 'اختار ترابيزة الأول']),
      h('button', { type: 'button', class: 'btn btn--ghost btn--full', onclick: function () { go('#/menu'); } }, ['زوّد أصناف'])
    ];
  }
  function bump(line, d) {
    line.q += d;
    if (line.q <= 0) cart.lines = cart.lines.filter(function (l) { return l !== line; });
    S.cartSet(cart);
    render();
  }

  function send() {
    if (!cart.table || !cart.lines.length) return;
    var id = S.createOrder({ table: cart.table, items: cart.lines, note: cart.note });
    S.cartClear();
    cart = S.cartGet();
    go('#/order/' + id);
    render();
  }

  /* ---------- order / tracking ---------- */
  var STEPS = [
    { id: 'new', t: 'استلمنا طلبك', d: 'وصل المطبخ' },
    { id: 'cooking', t: 'بيتحضر', d: 'الشيف شغال عليه' },
    { id: 'ready', t: 'جاهز', d: 'في الطريق لترابيزتك' },
    { id: 'served', t: 'وصل', d: 'بالهنا والشفا' }
  ];
  function orderView(st, id) {
    var o = st.orders.filter(function (x) { return x.id === id; })[0];
    if (!o) {
      return [h('div', { class: 'cu-empty' }, [
        h('b', { text: 'مش لاقيين الطلب' }),
        h('p', { class: 'muted', text: 'يمكن اللينك قديم، أو الطلب اتمسح من الجهاز ده.' }),
        h('button', { type: 'button', class: 'btn btn--red', onclick: function () { go('#/menu'); } }, ['المنيو'])
      ])];
    }
    var idx = ['new', 'cooking', 'ready', 'served'].indexOf(o.status);
    var steps = h('ol', { class: 'cu-stepsl' }, STEPS.map(function (sp, i) {
      var cls = 'cu-stepl' + (i < idx ? ' is-done' : (i === idx ? ' is-now' : ''));
      return h('li', { class: cls }, [
        h('span', { class: 'cu-stepl__d', text: i < idx ? '✓' : String(i + 1) }),
        h('div', { class: 'cu-stepl__b' }, [h('b', { text: sp.t }), h('small', { text: i === idx ? 'دلوقتي · ' + S.clock(o.stageAt) : sp.d })])
      ]);
    }));
    var items = h('ul', { class: 'kt-tk__items' }, o.items.map(function (l) {
      return h('li', null, [h('b', { text: l.q + '×' }), h('span', { text: l.ar + (l.opts && l.opts.length ? ' · ' + l.opts.map(function (x) { return x.ar; }).join(' · ') : '') })]);
    }));
    return [
      o.status === 'canceled' ? h('div', { class: 'cu-banner' }, ['الطلب ده اتلغى. كلم الويتر لو محتاج حاجة.']) : null,
      h('div', { class: 'cu-track' }, [
        h('div', { class: 'cu-track__no' }, [
          h('div', null, [h('span', { class: 'eyebrow', text: 'ORDER' }), h('b', { text: '#' + o.no })]),
          h('div', { style: null, class: 'pill pill--' + o.status, text: S.STATUS[o.status] })
        ]),
        h('p', { class: 'muted', text: 'ترابيزة ' + o.table + ' · اتفتح ' + S.clock(o.born) }),
        steps
      ]),
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: 'طلبك' }), h('span', { class: 'muted', text: S.money(o.total) })]),
        items,
        o.note ? h('p', { class: 'kt-tk__note', text: 'ملاحظة: ' + o.note }) : null,
        h('div', { class: 'cu-tot' }, [
          h('div', { class: 'cu-tot__r' }, [h('span', { text: 'المجموع' }), h('span', { text: S.money(o.subtotal) })]),
          h('div', { class: 'cu-tot__r' }, [h('span', { text: 'خدمة وضريبة' }), h('span', { text: S.money(o.service + o.tax) })]),
          h('div', { class: 'cu-tot__r cu-tot__r--sum' }, [h('span', { text: 'الإجمالي' }), h('span', { text: S.money(o.total) })])
        ])
      ]),
      h('button', { type: 'button', class: 'btn btn--red btn--full', onclick: function () { go('#/menu'); } }, ['اطلب حاجة تانية']),
      h('button', { type: 'button', class: 'btn btn--ghost btn--full', onclick: function () { location.href = 'kitchen.html'; } }, ['شوف شاشة المطبخ'])
    ];
  }

  /* ---------- render ---------- */
  function render() {
    var st = S.load();
    var r = route();
    var kids;
    if (r.name === 'table') kids = tableView(st);
    else if (r.name === 'cart') kids = cartView(st);
    else if (r.name === 'order') kids = orderView(st, r.id);
    else kids = menuView(st);
    if (r.item) kids = kids.concat(sheetView(st, r.item));
    S.mount(view, kids);
    chrome(st, r);
  }

  cartBtn.addEventListener('click', function () { go('#/cart'); });
  tblBtn.addEventListener('click', function () { go('#/table'); });
  window.addEventListener('hashchange', function () { ui.q = ''; render(); window.scrollTo(0, 0); });
  S.onChange(function () {
    var r = route();
    if (r.name === 'order' || r.name === 'table') render();
    else chrome(S.load(), r);
  });

  if (!location.hash) history.replaceState(null, '', cart.table ? '#/menu' : '#/table');
  render();
})();
