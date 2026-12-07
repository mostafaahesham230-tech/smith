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

  function makeOrder(s, items, table, born, status, note, customer) {
    s.seq += 1;
    var t = totals(items, s.settings);
    return {
      id: 'S-' + s.seq, no: s.seq, table: table, items: items, note: note || '', customer: customer || '',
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
  function sig(o) {
    var c = {};
    for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && k !== 'rev') c[k] = o[k];
    return JSON.stringify(c);
  }
  function write(fn) {
    var prev = load();
    var before = sig(prev);
    var s = clone(prev);
    var out = fn(s);
    if (sig(s) === before) return out;   /* nothing changed: no write, no re-render */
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

  /* ---------- one sign-in card, used by every staff surface ---------- */
  var signState = { busy: false, err: '', email: '' };
  function signInCard(onDone, subtitleKey, labelKey) {
    function submit(e) {
      if (e) e.preventDefault();
      var em = document.getElementById('ad_email'), pw = document.getElementById('ad_pass');
      if (!em || !pw || signState.busy) return;
      signState.email = em.value.trim();
      signState.busy = true; signState.err = '';
      if (onDone) onDone();
      signIn(em.value.trim(), pw.value).then(function () {
        signState.busy = false; signState.err = '';
        if (onDone) onDone();
      }).catch(function (err) {
        signState.busy = false;
        signState.err = (err && (err.status === 400 || err.status === 401 || err.status === 403)) ? 'ad_signin_bad' : 'ad_signin_net';
        if (onDone) onDone();
      });
    }
    return h('div', { class: 'ad-card rise' }, [
      h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_signin_t') }), h('span', { class: 'muted', text: T(labelKey || 'ad_admin') })]),
      h('p', { class: 'ad-note', text: T(subtitleKey || 'ad_signin_s') }),
      h('form', { class: 'ad-sign', onsubmit: submit }, [
        h('div', { class: 'bk-field' }, [
          h('label', { for: 'ad_email', text: T('ad_email') }),
          h('input', { id: 'ad_email', type: 'email', autocomplete: 'username', inputmode: 'email', required: true, value: signState.email })
        ]),
        h('div', { class: 'bk-field' }, [
          h('label', { for: 'ad_pass', text: T('ad_pass') }),
          h('input', { id: 'ad_pass', type: 'password', autocomplete: 'current-password', required: true })
        ]),
        signState.err ? h('p', { class: 'ad-err', text: T(signState.err) }) : null,
        h('button', { type: 'submit', class: 'btn btn--red btn--full', disabled: signState.busy ? true : null }, [signState.busy ? T('ad_signin_wait') : T('ad_signin_btn')])
      ])
    ]);
  }

  /* ---------- reservations: saved on this device, staff move the state ---------- */
  function apiOn() { return !!(window.SmithAPI && window.SmithAPI.configured); }
  function apiSupa() { return !!(window.SmithAPI && window.SmithAPI.supa); }
  function staff() { return window.SmithAPI ? window.SmithAPI.staff() : null; }
  function signIn(email, pass) { return window.SmithAPI.signIn(email, pass); }
  function signOut() { return window.SmithAPI.signOut(); }
  function myRole() { return window.SmithAPI && window.SmithAPI.myRole ? window.SmithAPI.myRole() : Promise.resolve(null); }

  /* pull the server's list into the local mirror so every surface re-renders */
  var syncing = false;
  function resSync() {
    if (!apiOn()) return Promise.resolve(false);
    if (apiSupa() && !staff()) return Promise.resolve(false);
    if (syncing) return Promise.resolve(false);
    syncing = true;
    return window.SmithAPI.list().then(function (rows) {
      write(function (st) { st.reservations = rows; });
      syncing = false;
      return true;
    }).catch(function () { syncing = false; return false; });
  }

  /* the booking is only real once the database has it: with an API on, nothing
     is written locally until create_reservation returns, so a refused booking
     never shows up as a reservation the cafe cannot see */
  function resAdd(rec) {
    if (!apiOn()) {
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
      return Promise.resolve({ ok: true, rec: local });
    }
    return window.SmithAPI.add(rec).then(function (srv) {
      var r = write(function (st) {
        if (!st.reservations) st.reservations = [];
        st.seq = (st.seq || 0) + 1;
        var x = {
          id: (srv && srv.id) || ('R-' + st.seq), no: st.seq, name: rec.name, phone: rec.phone,
          party: rec.party, date: rec.date, time: rec.time, note: rec.note || '',
          status: 'new', born: Date.now(), synced: true
        };
        st.reservations.push(x);
        return x;
      });
      if (apiSupa() && staff()) resSync();
      return { ok: true, rec: r };
    }).catch(function (err) {
      return { ok: false, error: (err && err.code) || 'net' };
    });
  }
  function resSet(id, status) {
    if (apiOn() && (!apiSupa() || staff())) { window.SmithAPI.setStatus(id, status).then(function () { return resSync(); }).catch(function () {}); }
    return write(function (st) {
      var r = (st.reservations || []).filter(function (x) { return x.id === id; })[0];
      if (r) { r.status = status; r.movedAt = Date.now(); }
      return r;
    });
  }

  /* ---------- orders: same shape as reservations ---------- */
  var REMOTE_IN = { preparing: 'cooking', ready: 'ready', served: 'served', new: 'new', cancelled: 'canceled' };
  var REMOTE_OUT = { new: 'new', cooking: 'preparing', ready: 'ready', served: 'served', canceled: 'cancelled' };

  function mapOrder(r) {
    var items = (r.items || r.order_items || []).map(function (i) {
      return {
        id: i.id, ar: i.name, en: i.name, price: Number(i.unit_price) || 0, q: Number(i.qty) || 1, note: '',
        /* what the guest chose, in the shape the board prints: the group, the
           choice, and what it added */
        opts: (i.options || []).map(function (o) {
          return { g: o.group_name || '', ar: o.option_name || o.name || '', price: Number(o.price_delta) || 0 };
        })
      };
    });
    var itemsSum = items.reduce(function (a, i) { return a + i.price * i.q; }, 0);
    return {
      id: r.id, remote: r.id, no: String(r.id).replace(/-/g, '').slice(0, 4),
      table: r.table_no === null || r.table_no === undefined || r.table_no === '' ? null : Number(r.table_no),
      items: items, note: r.note || '', customer: r.customer_name || '',
      /* the board function sends the total and the priced lines, not the
         breakdown: null means "not sent", so the console omits the line instead
         of printing a zero it did not read */
      subtotal: r.subtotal != null ? Number(r.subtotal) : itemsSum,
      service: r.service != null ? Number(r.service) : null,
      tax: r.tax != null ? Number(r.tax) : null,
      total: Number(r.total) || 0,
      status: REMOTE_IN[r.status] || r.status || 'new',
      born: r.created_at ? Date.parse(r.created_at) : Date.now(),
      stageAt: r.created_at ? Date.parse(r.created_at) : Date.now(),
      /* a stable timestamp: a fresh Date.now() here made every poll look like a
         change, so the board re-wrote state and re-fetched in a loop */
      moves: [{ s: REMOTE_IN[r.status] || 'new', at: r.created_at ? Date.parse(r.created_at) : 0 }]
    };
  }

  var orderSyncing = false, syncQueued = false;
  /* every tap on the board bumps writeSeq, so a list snapshot that was already in
     flight when the tap landed can never overwrite the newer state */
  var writeSeq = 0, statusPending = 0;

  function orderSync() {
    if (!apiOn() || !apiSupa()) return Promise.resolve(false);
    if (!staff()) return Promise.resolve(false);
    if (orderSyncing) { syncQueued = true; return Promise.resolve(false); }
    orderSyncing = true;
    var seq0 = writeSeq;
    return window.SmithAPI.listOrders().then(function (rows) {
      orderSyncing = false;
      if (writeSeq !== seq0 || statusPending > 0) {
        /* older than the board: drop it, and read again once the write settles */
        if (statusPending === 0 && syncQueued) { syncQueued = false; return orderSync(); }
        return false;
      }
      syncQueued = false;
      var mapped = (rows || []).map(mapOrder);
      write(function (s) { s.orders = mapped; });
      return true;
    }).catch(function () { orderSyncing = false; return false; });
  }

  /* the guest's tracking screen: the order id is the key, so ask the function */
  function orderTrack(localId) {
    if (!apiOn() || !apiSupa()) return Promise.resolve(false);
    var o = (load().orders || []).filter(function (x) { return x.id === localId; })[0];
    var key = o && (o.remote || (/^[0-9a-f-]{20,}$/.test(o.id) ? o.id : null));
    if (!key) return Promise.resolve(false);
    return window.SmithAPI.trackOrder(key).then(function (d) {
      if (!d || !d.order) return false;
      var st2 = d.order.status;
      write(function (s) {
        var x = (s.orders || []).filter(function (y) { return y.id === localId; })[0];
        if (!x) return;
        var nx = REMOTE_IN[st2] || st2;
        if (nx && nx !== x.status) { x.status = nx; x.stageAt = Date.now(); x.moves.push({ s: nx, at: Date.now() }); }
      });
      return true;
    }).catch(function () { return false; });
  }

  /* a guest who comes back with the server id (bookmark, reload, next day) */
  var fetchingId = null, fetchingP = null;
  function orderFetch(remoteId) {
    if (!apiOn() || !apiSupa() || !remoteId) return Promise.resolve(false);
    if (fetchingId === remoteId && fetchingP) return fetchingP;
    fetchingId = remoteId;
    fetchingP = window.SmithAPI.trackOrder(remoteId).then(function (d) {
      /* the function returns {order, items}; accept a bare order row too */
      var row = null, items = [];
      if (Array.isArray(d)) { row = d[0] || null; }
      else if (d && d.order) { row = d.order; items = d.items || d.order_items || []; }
      else if (d && d.id) { row = d; items = d.items || d.order_items || []; }
      if (!row) { fetchingId = null; fetchingP = null; return false; }
      row.order_items = items.length ? items : (row.order_items || []);
      var mapped = mapOrder(row);
      write(function (s) {
        if (!s.orders) s.orders = [];
        var exists = s.orders.filter(function (x) { return x.id === mapped.id || x.remote === mapped.id; })[0];
        if (!exists) s.orders.push(mapped);
        else { exists.status = mapped.status; exists.remote = mapped.id; }
      });
      fetchingId = null; fetchingP = null;
      return true;
    }).catch(function () { fetchingId = null; fetchingP = null; return false; });
    return fetchingP;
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

  /* the last status write the server refused: the board rolls the ticket back
     and shows a retry instead of keeping a state the guest's page never sees */
  var statusFail = null;
  /* set when a move was attempted with no session, or the server refused it:
     the board has to say so instead of looking like the tap worked */
  var sessionLost = false;

  window.Smith = {
    KEY: KEY, load: load, write: write, onChange: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    reload: reload, reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} cartClear(); reload(); },
    totals: totals, money: money, moneyEl: moneyEl, resAdd: resAdd, resSet: resSet, resSync: resSync,
    apiOn: apiOn, apiSupa: apiSupa, staff: staff, signIn: signIn, signOut: signOut, myRole: myRole,
    orderSync: orderSync, orderTrack: orderTrack, orderFetch: orderFetch, signInCard: signInCard, clock: clock, dayLabel: dayLabel, elapsed: elapsed, two: two, uid: uid,
    nm: nm, nmAlt: nmAlt, catName: catName, catAlt: catAlt, statusLabel: statusLabel, roleLabel: roleLabel,
    h: h, s: s, clear: clear, mount: mount,
    cartGet: cartGet, cartSet: cartSet, cartClear: cartClear,
    createOrder: function (o) {
      var ord = write(function (st) {
        var x = makeOrder(st, o.items, o.table, Date.now(), 'new', o.note, o.customer);
        st.orders.push(x);
        return x;
      });
      if (apiOn() && apiSupa()) {
        window.SmithAPI.placeOrder({
          table: o.table, note: o.note, customer: o.customer, subtotal: ord.subtotal, service: ord.service,
          tax: ord.tax, total: ord.total,
          items: o.items.map(function (l) {
            /* the ids go with the line: the database prices the options itself,
               the number on screen is only what the guest sees */
            /* the database reads qty and the chosen option ids under "options",
               and prices both itself */
            return {
              item_id: l.id, name: l.ar || l.name || '', qty: l.q,
              options: (l.opts || []).map(function (x) { return x.id; }),
              price: l.price, line_total: l.price * l.q
            };
          })
        }).then(function (id) {
          var key = typeof id === 'string' ? id : (id && (id.id || id.order_id));
          if (!key) return;
          write(function (st) {
            var x = (st.orders || []).filter(function (y) { return y.id === ord.id; })[0];
            if (x) { x.remote = key; x.remoteId = key; }
          });
          if (typeof o.onId === 'function') o.onId(key, ord.id);
        }).catch(function (err) {
          /* the order exists only in this browser: say so instead of letting the
             guest read a tracking screen for a ticket the kitchen never got */
          write(function (st) {
            var x = (st.orders || []).filter(function (y) { return y.id === ord.id; })[0];
            if (x) { x.failed = true; x.failCode = (err && err.code) || 'server'; }
          });
          if (typeof o.onFail === 'function') o.onFail(err);
        });
      }
      return ord.id;
    },
    setStatus: function (id, status) {
      var cur = (load().orders || []).filter(function (x) { return x.id === id; })[0];
      var prev = cur ? { status: cur.status, stageAt: cur.stageAt, moves: (cur.moves || []).slice() } : null;
      /* with an API on, a move without a session is not a move: the tap must not
         slide a ticket the database will never hear about */
      if (apiOn() && apiSupa() && !staff()) {
        sessionLost = true;
        statusFail = { id: id, status: status, no: cur && cur.no };
        emit();
        return Promise.resolve(false);
      }
      /* optimistic: the tap lands on the board at once, the server decides after */
      writeSeq++;
      write(function (st) {
        var o = st.orders.filter(function (x) { return x.id === id; })[0];
        if (!o) return;
        o.status = status;
        o.stageAt = Date.now();
        o.moves.push({ s: status, at: Date.now() });
      });
      if (!apiOn() || !apiSupa() || !staff()) return Promise.resolve(true);
      var key = cur && (cur.remote || (/^[0-9a-f-]{20,}$/.test(cur.id) ? cur.id : null));
      if (!key || !REMOTE_OUT[status]) return Promise.resolve(true);
      statusFail = null;
      statusPending++;
      return window.SmithAPI.setOrderStatus(key, REMOTE_OUT[status]).then(function () {
        statusPending--;
        return orderSync();
      }).catch(function (err) {
        statusPending--;
        statusFail = { id: id, status: status, no: cur && cur.no };
        if (err && (err.status === 401 || err.status === 403 || err.auth)) sessionLost = true;
        if (prev) {
          write(function (st) {
            var o = (st.orders || []).filter(function (x) { return x.id === id; })[0];
            if (!o) return;
            o.status = prev.status;
            o.stageAt = prev.stageAt;
            o.moves = prev.moves;
          });
        }
        return false;
      });
    },
    statusFail: function () { return statusFail; },
    /* the menu as the server has it: the editor reads and writes there */
    menuPublic: function () { return window.SmithAPI.menuPublic(); },
    menuSections: function () { return window.SmithAPI.menuSections(); },
    staffList: function () { return window.SmithAPI.staffList(); },
    menuList: function () { return window.SmithAPI.menuList(); },
    menuSave: function (it) { return window.SmithAPI.menuSave(it); },
    menuSetActive: function (id, active) { return window.SmithAPI.menuSetActive(id, active); },
    menuGroupSave: function (g) { return window.SmithAPI.menuGroupSave(g); },
    menuOptionSave: function (o) { return window.SmithAPI.menuOptionSave(o); },
    menuOptionSetActive: function (id, a) { return window.SmithAPI.menuOptionSetActive(id, a); },
    menuGroupDelete: function (id) { return window.SmithAPI.menuGroupDelete(id); },
    menuGroupDetach: function (id) { return window.SmithAPI.menuGroupDetach(id); },
    menuOptionsAdmin: function (id) { return window.SmithAPI.menuOptionsAdmin(id); },
    srvMessage: function (e) { return window.SmithAPI.srvMessage(e); },
    staffCreate: function (e, p, r) { return window.SmithAPI.staffCreate(e, p, r); },
    staffSetRole: function (id, r) { return window.SmithAPI.staffSetRole(id, r); },
    staffSetActive: function (id, a) { return window.SmithAPI.staffSetActive(id, a); },
    resSetStatus: function (id, st) { return window.SmithAPI.setReservationStatus(id, st); },
    sessionLost: function () { if (staff()) sessionLost = false; return sessionLost; },
    item: function (s2, id) { return s2.menu.items.filter(function (i) { return i.id === id; })[0]; },
    cat: function (s2, id) { return s2.menu.cats.filter(function (c) { return c.id === id; })[0]; },
    baseUrl: function () { return location.href.split('#')[0]; },
    orderUrl: function (id) { return location.href.split('#')[0] + '#/order/' + id; }
  };
})();
