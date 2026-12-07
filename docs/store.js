/* Shared state for the three surfaces (customer, kitchen, admin).
   Persistence: localStorage. Live sync between tabs: BroadcastChannel + storage event + a poll fallback.
   Same device only. There is no server, so nothing syncs between phones. */
(function () {
  'use strict';
  var KEY = 'smith.pos.v3';
  var CART = 'smith.cart.v3';
  var bc = ('BroadcastChannel' in window) ? new BroadcastChannel('smith-pos') : null;
  var listeners = [];
  var cache = null;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(p) { return p + Math.random().toString(36).slice(2, 8); }
  function L() { return (window.I18N && window.I18N.lang) || 'ar'; }
  function T(k, v) { return window.I18N ? window.I18N.t(k, v) : k; }

  /* names: primary in the reading language, secondary in the other one */
  function nm(o) { if (!o) return ''; return L() === 'ar' ? (o.ar || o.en || '') : (o.en || o.ar || ''); }
  function nmAlt(o) { if (!o) return ''; return L() === 'ar' ? (o.en || '') : (o.ar || ''); }
  function tc(str) {
    return String(str || '').toLowerCase().replace(/(^|[\s\-\/])(\S)/g, function (m, a, b) { return a + b.toUpperCase(); });
  }
  function catName(c) { if (!c) return ''; return L() === 'ar' ? (c.ar || '') : tc(c.en || c.ar || ''); }
  function catAlt(c) { if (!c) return ''; return L() === 'ar' ? tc(c.en || '') : (c.ar || ''); }

  function totals(items, st) {
    var sub = 0;
    (items || []).forEach(function (l) {
      var extra = (l.opts || []).reduce(function (a, o) { return a + (o.price || 0); }, 0);
      sub += (l.price + extra) * l.q;
    });
    var service = Math.round(sub * st.service / 100);
    var tax = Math.round((sub + service) * st.tax / 100);
    return { subtotal: sub, service: service, tax: tax, total: sub + service + tax };
  }

  function makeOrder(s, items, table, born, status, note) {
    s.seq += 1;
    var t = totals(items, s.settings);
    return {
      id: 'S-' + s.seq, no: s.seq, table: table, items: items, note: note || '',
      subtotal: t.subtotal, service: t.service, tax: t.tax, total: t.total,
      status: status || 'new', born: born || Date.now(), stageAt: born || Date.now(),
      moves: [{ s: status || 'new', at: born || Date.now() }]
    };
  }

  function seedState() {
    var S = clone(window.SMITH_SEED);
    var s = {
      rev: 1, seq: 412,
      menu: { cats: S.cats, items: S.items },
      tables: S.tables, staff: S.staff, roles: S.roles,
      settings: S.settings, orders: [], reservations: []
    };
    var rnd = (function () { var x = 17; return function () { x = (x * 16807) % 2147483647; return x / 2147483647; }; })();
    var now = Date.now(), DAY = 86400000;
    for (var d = 6; d >= 1; d--) {
      var count = 9 + Math.floor(rnd() * 15);
      for (var i = 0; i < count; i++) {
        var when = new Date(now - d * DAY);
        when.setHours(9 + Math.floor(rnd() * 14), Math.floor(rnd() * 60), 0, 0);
        var lines = [], n = 1 + Math.floor(rnd() * 3);
        for (var k = 0; k < n; k++) {
          var it = S.items[Math.floor(rnd() * S.items.length)];
          lines.push({ id: it.id, ar: it.ar, en: it.en, price: it.price, q: 1 + Math.floor(rnd() * 2), note: '', opts: [] });
        }
        var o = makeOrder(s, lines, 1 + Math.floor(rnd() * 12), when.getTime(), 'served');
        o.moves = [{ s: 'new', at: o.born }, { s: 'served', at: o.born + 900000 }];
        s.orders.push(o);
      }
    }
    /* three live tickets so the kitchen is not empty on first open */
    var live = [
      { t: 4, picks: [0, 1], mins: 6, st: 'cooking' },
      { t: 9, picks: [12, 40], mins: 2, st: 'new' },
      { t: 6, picks: [80, 95, 120], mins: 14, st: 'ready' }
    ];
    live.forEach(function (Li) {
      var lines = Li.picks.map(function (idx, i) {
        var it = S.items[idx % S.items.length];
        return { id: it.id, ar: it.ar, en: it.en, price: it.price, q: 1 + (i % 2), note: '', opts: [] };
      });
      var born = now - Li.mins * 60000;
      var o = makeOrder(s, lines, Li.t, born, Li.st);
      o.stageAt = born + 60000;
      s.orders.push(o);
    });
    return s;
  }

  function readRaw() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || !s.menu || !s.orders) return null;
      return s;
    } catch (e) { return null; }
  }
  function load() {
    if (cache) return cache;
    var s = readRaw();
    if (!s) { s = seedState(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
    if (!s.reservations) s.reservations = [];
    cache = s;
    return s;
  }
  function emit() {
    var s = load();
    listeners.forEach(function (fn) { try { fn(s); } catch (e) { if (window.console) console.error(e); } });
  }
  function write(fn) {
    var s = clone(load());
    var out = fn(s);
    s.rev = (s.rev || 0) + 1;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    cache = s;
    if (bc) { try { bc.postMessage({ rev: s.rev }); } catch (e) {} }
    emit();
    return out;
  }
  function reload() { cache = null; emit(); }

  if (bc) bc.onmessage = function () { cache = null; emit(); };
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { cache = null; emit(); }
  });
  setInterval(function () {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { return; }
    if (!raw) return;
    var rev = 0;
    try { rev = JSON.parse(raw).rev || 0; } catch (e) { return; }
    if (cache && rev !== cache.rev) { cache = null; emit(); }
  }, 1500);

  /* kitchen auto-advance: any open tab nudges tickets along the dwell times */
  setInterval(function () {
    var s = load();
    if (!s.settings.autoKitchen) return;
    var now = Date.now();
    var due = [];
    s.orders.forEach(function (o) {
      var next = o.status === 'new' ? 'cooking' : (o.status === 'cooking' ? 'ready' : (o.status === 'ready' ? 'served' : null));
      if (!next) return;
      var dwell = o.status === 'new' ? s.settings.dwellNew : (o.status === 'cooking' ? s.settings.dwellCook : s.settings.dwellReady);
      if (now - o.stageAt > dwell * 1000) due.push([o.id, next]);
    });
    if (!due.length) return;
    write(function (st) {
      due.forEach(function (pair) {
        var o = st.orders.filter(function (x) { return x.id === pair[0]; })[0];
        if (!o || o.status === 'canceled') return;
        o.status = pair[1];
        o.stageAt = Date.now();
        if (!o.moves) o.moves = [];
        o.moves.push({ s: pair[1], at: Date.now() });
      });
    });
  }, 1000);

  /* ---------- helpers ---------- */
  function money(n) { return (Math.round(n) || 0) + ' ' + T('currency'); }
  /* one unit treatment everywhere: tabular figures plus a small currency unit on the same baseline */
  function moneyEl(n) {
    var box = document.createElement('span');
    box.className = 'money';
    var num = document.createElement('b');
    num.className = 'money__n';
    num.textContent = String(Math.round(n) || 0);
    var unit = document.createElement('i');
    unit.className = 'money__u';
    unit.textContent = T('currency');
    box.appendChild(num);
    box.appendChild(unit);
    return box;
  }
  function two(n) { return n < 10 ? '0' + n : '' + n; }
  function clock(ts) {
    var d = new Date(ts);
    return two(d.getHours()) + ':' + two(d.getMinutes());
  }
  function dayLabel(ts) {
    var d = new Date(ts), t = new Date();
    if (d.toDateString() === t.toDateString()) return T('today') + ' ' + clock(ts);
    var y = new Date(t.getTime() - 86400000);
    if (d.toDateString() === y.toDateString()) return T('yesterday') + ' ' + clock(ts);
    return two(d.getDate()) + '/' + two(d.getMonth() + 1) + ' · ' + clock(ts);
  }
  function elapsed(ts) {
    var sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    return two(Math.floor(sec / 60)) + ':' + two(sec % 60);
  }
  function statusLabel(s) { return T('st_' + s); }
  function roleLabel(id) { return T('role_' + id); }

  var SVGNS = 'http://www.w3.org/2000/svg';
  function setup(el, attrs, kids) {
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.setAttribute('class', v);
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (kid) {
      if (kid === null || kid === undefined || kid === false) return;
      el.appendChild(typeof kid === 'string' || typeof kid === 'number'
        ? document.createTextNode(String(kid)) : kid);
    });
  }
  function h(tag, attrs, kids) { var el = document.createElement(tag); setup(el, attrs, kids); return el; }
  function s(tag, attrs, kids) { var el = document.createElementNS(SVGNS, tag); setup(el, attrs, kids); return el; }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function mount(el, kids) { clear(el); (kids || []).forEach(function (k) { if (k) el.appendChild(k); }); }

  /* ---------- reservations: saved on this device, staff move the state ---------- */
  function apiOn() { return !!(window.SmithAPI && window.SmithAPI.configured); }
  function apiSupa() { return !!(window.SmithAPI && window.SmithAPI.supa); }
  function staff() { return window.SmithAPI ? window.SmithAPI.staff() : null; }
  function signIn(email, pass) { return window.SmithAPI.signIn(email, pass); }
  function signOut() { return window.SmithAPI.signOut(); }

  /* pull the server's list into the local mirror so every surface re-renders */
  function resSync() {
    if (!apiOn()) return Promise.resolve(false);
    if (apiSupa() && !staff()) return Promise.resolve(false);
    return window.SmithAPI.list().then(function (rows) {
      write(function (st) { st.reservations = rows; });
      return true;
    }).catch(function () { return false; });
  }

  function resAdd(rec) {
    var local = write(function (st) {
      if (!st.reservations) st.reservations = [];
      st.seq = (st.seq || 0) + 1;
      var r = {
        id: 'R-' + st.seq, no: st.seq, name: rec.name, phone: rec.phone, party: rec.party,
        date: rec.date, time: rec.time, note: rec.note || '', status: 'new', born: Date.now()
      };
      st.reservations.push(r);
      return r;
    });
    if (apiOn()) {
      window.SmithAPI.add(rec).then(function (srv) {
        write(function (st) {
          var r = (st.reservations || []).filter(function (x) { return x.id === local.id; })[0];
          if (r && srv && srv.id) { r.id = srv.id; r.no = srv.no || r.no; r.synced = true; }
          else if (r) { r.synced = true; }
        });
        if (apiSupa() && staff()) resSync();
      }).catch(function () {});
    }
    return local;
  }
  function resSet(id, status) {
    if (apiOn() && (!apiSupa() || staff())) { window.SmithAPI.setStatus(id, status).then(function () { return resSync(); }).catch(function () {}); }
    return write(function (st) {
      var r = (st.reservations || []).filter(function (x) { return x.id === id; })[0];
      if (r) { r.status = status; r.movedAt = Date.now(); }
      return r;
    });
  }

  /* ---------- cart (per device) ---------- */
  function cartGet() {
    try {
      var c = JSON.parse(localStorage.getItem(CART) || 'null');
      if (c && c.lines) return c;
    } catch (e) {}
    return { table: null, note: '', lines: [] };
  }
  function cartSet(c) {
    try { localStorage.setItem(CART, JSON.stringify(c)); } catch (e) {}
  }
  function cartClear() { cartSet({ table: null, note: '', lines: [] }); }

  window.Smith = {
    KEY: KEY, load: load, write: write, onChange: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    reload: reload, reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} cartClear(); reload(); },
    totals: totals, money: money, moneyEl: moneyEl, resAdd: resAdd, resSet: resSet, resSync: resSync,
    apiOn: apiOn, apiSupa: apiSupa, staff: staff, signIn: signIn, signOut: signOut, clock: clock, dayLabel: dayLabel, elapsed: elapsed, two: two, uid: uid,
    nm: nm, nmAlt: nmAlt, catName: catName, catAlt: catAlt, statusLabel: statusLabel, roleLabel: roleLabel,
    h: h, s: s, clear: clear, mount: mount,
    cartGet: cartGet, cartSet: cartSet, cartClear: cartClear,
    createOrder: function (o) {
      return write(function (st) {
        var ord = makeOrder(st, o.items, o.table, Date.now(), 'new', o.note);
        st.orders.push(ord);
        return ord.id;
      });
    },
    setStatus: function (id, status) {
      write(function (st) {
        var o = st.orders.filter(function (x) { return x.id === id; })[0];
        if (!o) return;
        o.status = status;
        o.stageAt = Date.now();
        o.moves.push({ s: status, at: Date.now() });
      });
    },
    item: function (s2, id) { return s2.menu.items.filter(function (i) { return i.id === id; })[0]; },
    cat: function (s2, id) { return s2.menu.cats.filter(function (c) { return c.id === id; })[0]; },
    baseUrl: function () { return location.href.split('#')[0]; },
    orderUrl: function (id) { return location.href.split('#')[0] + '#/order/' + id; }
  };
})();
