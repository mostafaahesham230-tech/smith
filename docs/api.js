/* Booking API client.
   Two transports behind one shape:
   - Supabase (window.SMITH_SUPA): guests insert with the anon key, staff sign in
     with email + password and only then may list rows or change a status.
   - Plain REST (window.SMITH_API): the small node server in /server.
   With neither configured the site stays on the on-device store, so the published
   demo works with no network at all. */
(function () {
  'use strict';
  var S = window.SMITH_SUPA || {};
  var SUPA = String(S.url || '').replace(/\/+$/, '');
  var ANON = String(S.key || '');
  var REST = String(window.SMITH_API || '').replace(/\/+$/, '');
  var SESSION = 'smith.staff';
  var state = { online: false };
  var session = null;

  function supaMode() { return !!(SUPA && ANON); }
  function base() { return supaMode() ? SUPA : REST; }

  /* ---------- staff session ---------- */
  function readSession() {
    try {
      var raw = JSON.parse(localStorage.getItem(SESSION) || 'null');
      if (!raw || !raw.access_token) return null;
      return raw;
    } catch (e) { return null; }
  }
  function saveSession(s) {
    session = s;
    try {
      if (s) localStorage.setItem(SESSION, JSON.stringify(s));
      else localStorage.removeItem(SESSION);
    } catch (e) {}
  }
  function authHeaders() {
    var h = { apikey: ANON, 'Content-Type': 'application/json' };
    if (session && session.access_token) h.Authorization = 'Bearer ' + session.access_token;
    return h;
  }
  function anonHeaders() {
    return { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' };
  }

  function authError(res) {
    var err = new Error('auth ' + res.status);
    err.status = res.status;
    return err;
  }

  function signIn(email, password) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return fetch(SUPA + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { apikey: ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: password })
    }).then(function (res) {
      if (!res.ok) throw authError(res);
      return res.json();
    }).then(function (d) {
      saveSession({ access_token: d.access_token, refresh_token: d.refresh_token, email: (d.user && d.user.email) || email, born: Date.now(), ttl: (d.expires_in || 3600) * 1000 });
      return true;
    });
  }

  function refresh() {
    if (!session || !session.refresh_token) return Promise.reject(new Error('no session'));
    return fetch(SUPA + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { apikey: ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    }).then(function (res) {
      if (!res.ok) throw authError(res);
      return res.json();
    }).then(function (d) {
      saveSession({ access_token: d.access_token, refresh_token: d.refresh_token, email: (d.user && d.user.email) || session.email, born: Date.now(), ttl: (d.expires_in || 3600) * 1000 });
      return true;
    }).catch(function (e) { saveSession(null); throw e; });
  }

  function fresh() {
    if (!session) return Promise.reject(new Error('no session'));
    if (session.born && session.ttl && Date.now() > session.born + session.ttl - 60000) return refresh();
    return Promise.resolve(true);
  }

  function signOut() { saveSession(null); return Promise.resolve(true); }

  /* ---------- rows ---------- */
  function mapRow(r) {
    return {
      id: r.id,
      no: r.id,
      name: r.name || '',
      phone: r.phone || '',
      party: r.party_size || r.party || 1,
      date: r.res_date || r.date || '',
      time: r.res_time || r.time || '',
      note: r.note || '',
      status: r.status === 'cancelled' ? 'canceled' : (r.status || 'new'),
      born: r.created_at ? Date.parse(r.created_at) : Date.now()
    };
  }

  function list() {
    if (!supaMode()) {
      if (!REST) return Promise.reject(new Error('no api'));
      return fetch(REST + '/reservations', { headers: { 'Content-Type': 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
    }
    return fresh().then(function () {
      return fetch(SUPA + '/rest/v1/reservations?select=*&order=created_at.desc', { headers: authHeaders() });
    }).then(function (res) {
      if (res.status === 401 || res.status === 403) { saveSession(null); throw authError(res); }
      if (!res.ok) throw new Error('http ' + res.status);
      return res.json();
    }).then(function (rows) {
      return (Array.isArray(rows) ? rows : []).map(mapRow);
    });
  }

  function add(rec) {
    var body = {
      name: rec.name, phone: rec.phone, party_size: Number(rec.party) || 1,
      res_date: rec.date, res_time: rec.time, note: rec.note || ''
    };
    if (!supaMode()) {
      if (!REST) return Promise.reject(new Error('no api'));
      return fetch(REST + '/reservations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec) })
        .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
    }
    return createReservation(rec);
  }

  /* confirm and cancel are staff actions on the function, not a column write */
  function setReservationStatus(id, status) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    var action = (status === 'cancelled' || status === 'canceled') ? 'cancel' : 'confirm';
    return rpc('set_reservation_status', { p_id: id, p_action: action }, true).then(function (out) {
      return { ok: true, out: out };
    });
  }

  function setStatus(id, status) {
    var mapped = status === 'canceled' ? 'cancelled' : status;
    if (supaMode()) return setReservationStatus(id, status);
    if (!supaMode()) {
      if (!REST) return Promise.reject(new Error('no api'));
      return fetch(REST + '/reservations/' + encodeURIComponent(id), {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: status })
      }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
    }
    return fresh().then(function () {
      var h = authHeaders(); h.Prefer = 'return=minimal';
      return fetch(SUPA + '/rest/v1/reservations?id=eq.' + encodeURIComponent(id), {
        method: 'PATCH', headers: h, body: JSON.stringify({ status: mapped })
      });
    }).then(function (res) {
      if (res.status === 401 || res.status === 403) { saveSession(null); throw authError(res); }
      if (!res.ok) throw new Error('http ' + res.status);
      return { ok: true };
    });
  }

  function ping() {
    if (supaMode()) {
      return fetch(SUPA + '/auth/v1/health', { headers: { apikey: ANON } })
        .then(function (r) { state.online = r.ok; return state.online; })
        .catch(function () { state.online = false; return false; });
    }
    if (!REST) return Promise.resolve(false);
    return fetch(REST + '/health', { method: 'GET', mode: 'cors' })
      .then(function (r) { state.online = r.ok; return state.online; })
      .catch(function () { state.online = false; return false; });
  }

  /* ---------- orders ---------- */
  function rpc(fn, args, asStaff) {
    var h = asStaff ? authHeaders() : anonHeaders();
    return fetch(SUPA + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(args) })
      .then(function (res) {
        if (res.status === 401 || res.status === 403) { if (asStaff) saveSession(null); throw authError(res); }
        if (!res.ok) {
          /* the functions refuse with a message; keep it so the screen can say
             what actually happened instead of "something went wrong" */
          return res.text().then(function (t) {
            var e = new Error('http ' + res.status);
            e.status = res.status;
            e.body = t || '';
            throw e;
          });
        }
        return res.json();
      });
  }

  /* a reservation is created by the database, never by an insert: the server
     owns the status, the date check and the rate limit */
  function createReservation(rec) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('create_reservation', {
      p_name: rec.name,
      p_phone: rec.phone,
      p_party_size: Number(rec.party) || 1,
      p_res_date: rec.date,
      p_res_time: rec.time,
      p_note: rec.note || ''
    }, false).then(function (id) {
      return { ok: true, id: typeof id === 'string' ? id : null };
    }).catch(function (err) {
      var body = String((err && err.body) || '');
      var code = 'server';
      if (/rate|limit|too many/i.test(body)) code = 'rate';
      else if (/past|date/i.test(body)) code = 'past';
      else if (/phone/i.test(body)) code = 'phone';
      else if (err && !err.status) code = 'net';
      var e2 = new Error(code); e2.code = code; e2.status = err && err.status;
      throw e2;
    });
  }

  function placeOrder(o) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('place_order', {
      p_table_no: o.table === null || o.table === undefined ? null : String(o.table),
      p_note: o.note || '',
      p_customer_name: (o.customer || '').trim() || null,
      p_subtotal: o.subtotal, p_service: o.service, p_tax: o.tax, p_total: o.total,
      /* the database reads qty and the chosen option ids under "options", and
         prices both itself. The numbers here are the guest's view. */
      p_items: (o.items || []).map(function (l) {
        var qty = Number(l.qty || l.q) || 1;
        var unit = Number(l.unit_price != null ? l.unit_price : l.price) || 0;
        return {
          item_id: l.item_id || l.id || null,
          name: l.name || l.ar || '',
          qty: qty,
          options: l.options || ((l.opts || []).map(function (x) { return x.id; })),
          unit_price: unit,
          line_total: Number(l.line_total) || unit * qty
        };
      })
    }, false).catch(function (err) {
      /* the database refuses a send with a message ("too many requests", closed,
         etc). Keep the reason so the cart can say what happened instead of
         leaving the guest on a button that looks dead. */
      var body = String((err && err.body) || '');
      var code = 'server';
      if (/rate|limit|too many/i.test(body)) code = 'rate';
      else if (/closed|paused|not accepting|not open/i.test(body)) code = 'closed';
      else if (err && !err.status) code = 'net';
      var e2 = new Error(code); e2.code = code; e2.status = err && err.status; e2.body = body;
      throw e2;
    });
  }

  /* what this account may open: "owner", "kitchen", or null when it has no
     staff row. A network failure rejects, so it is never mistaken for no access. */
  function myRole() {
    if (!supaMode() || !session) return Promise.resolve(null);
    return rpc('my_role', {}, true).then(function (v) {
      if (v === null || v === undefined) return null;
      if (typeof v === 'string') return v;
      return v.role || null;
    });
  }

  function trackOrder(id) {
    if (!supaMode() || !id) return Promise.reject(new Error('no api'));
    return rpc('track_order', { p_order_id: id }, false);
  }

  function listOrders() {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return fresh().then(function () {
      /* the board reads the staff function, not the table. An order's choices
         live in their own table, so a plain order_items(*) select can never
         carry them and a cook cannot tell دوبل from سنجل or which two sides
         were chosen. kitchen_orders returns open and today's orders with each
         item's options: group, choice and what it added. */
      return fetch(SUPA + '/rest/v1/rpc/kitchen_orders', {
        method: 'POST', headers: authHeaders(), body: '{}'
      });
    }).then(function (res) {
      if (res.status === 401 || res.status === 403) { saveSession(null); throw authError(res); }
      if (!res.ok) throw new Error('http ' + res.status);
      return res.json();
    });
  }

  /* a status move goes through the function, never a direct update: it owns the
     transitions, and it is the thing that refuses a move with a reason */
  /* the menu lives on the server; the editor reads and writes it there so what
     the cafe adds is what a guest can order */
  /* what a guest may see: active items only, through the function, so the
     screen and the charge read the same table */
  function menuPublic() {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('menu_public_list', {}, false);
  }
  /* the sections in the order the cafe prints them */
  function menuSections() {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('menu_sections_list', {}, false);
  }
  /* staff read for the option editor: a hidden choice is still the owner's data,
     so the screen that hides it has to be able to see it and bring it back */
  function menuOptionsAdmin(itemId) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('menu_item_options_admin', { p_item_id: itemId }, true);
  }
  function staffList() {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('staff_list', {}, true);
  }

  function menuList() {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('menu_items_list', {}, true);
  }
  function menuSave(it) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('menu_item_save', {
      p_id: it.id || null,
      p_name_ar: it.name_ar,
      p_name_en: it.name_en || '',
      p_price: Number(it.price),
      p_cat: it.cat,
      p_active: it.active !== false
    }, true);
  }
  function menuSetActive(id, active) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('menu_item_set_active', { p_id: id, p_active: !!active }, true);
  }
  /* the owner's option editor: the functions own the rules (a max below the min
     is refused, an unknown item is refused) and the screen shows their words */
  function menuGroupSave(g) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    var args = {
      p_item_id: g.item_id, p_name_ar: g.name_ar, p_name_en: g.name_en || '',
      p_required: !!g.required,
      p_min: Number(g.min) || 0,
      p_max: (g.max === null || g.max === '' || g.max === undefined) ? null : Number(g.max)
    };
    if (g.id) args.p_id = g.id;
    return rpc('menu_group_save', args, true);
  }
  function menuOptionSave(o) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    var args = {
      p_group_id: o.group_id, p_name_ar: o.name_ar, p_name_en: o.name_en || '',
      p_price_delta: Number(o.price_delta) || 0, p_active: o.active !== false
    };
    if (o.id) args.p_id = o.id;
    return rpc('menu_option_save', args, true);
  }
  function menuOptionSetActive(id, active) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('menu_option_set_active', { p_id: id, p_active: !!active }, true);
  }
  /* detach keeps the group and its options and only unbinds them from the item;
     delete removes them. Two different promises, two different buttons. */
  function menuGroupDetach(id) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('menu_group_detach', { p_id: id }, true);
  }
  function menuGroupDelete(id) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('menu_group_delete', { p_id: id }, true);
  }
  /* the server's own sentence, for the screen to print unchanged */
  function srvMessage(err) {
    var b = err && err.body;
    if (b) {
      try {
        var j = JSON.parse(b);
        if (j && j.message) return String(j.message);
      } catch (e) {
        if (String(b).trim()) return String(b).trim().slice(0, 300);
      }
    }
    if (err && err.status) return 'HTTP ' + err.status;
    return '';
  }

  function staffCreate(email, password, role) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('staff_create', { p_email: email, p_password: password, p_role: role }, true);
  }
  function staffSetRole(id, role) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('staff_set_role', { p_id: id, p_role: role }, true);
  }
  function staffSetActive(id, active) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('staff_set_active', { p_id: id, p_active: !!active }, true);
  }

  function setOrderStatus(id, status) {
    if (!supaMode()) return Promise.reject(new Error('no api'));
    return rpc('set_order_status', { p_order_id: id, p_status: status }, true).then(function (out) {
      return { ok: true, status: (out && out.status) || status };
    }).catch(function (err) {
      var body = String((err && err.body) || '');
      var e2 = new Error('refused');
      e2.status = err && err.status;
      e2.refused = !!(err && err.status === 400);
      e2.body = body;
      throw e2;
    });
  }

  session = readSession();

  window.SmithAPI = {
    configured: !!(supaMode() || REST),
    supa: supaMode(),
    base: base(),
    ready: function () { return state.online; },
    ping: ping,
    list: list,
    add: add,
    createReservation: createReservation,
    setStatus: setStatus,
    setReservationStatus: setReservationStatus,
    menuPublic: menuPublic, menuSections: menuSections, staffList: staffList,
    menuList: menuList, menuSave: menuSave, menuSetActive: menuSetActive,
    menuGroupSave: menuGroupSave, menuOptionSave: menuOptionSave,
    menuOptionSetActive: menuOptionSetActive, menuGroupDelete: menuGroupDelete,
    menuGroupDetach: menuGroupDetach, menuOptionsAdmin: menuOptionsAdmin,
    srvMessage: srvMessage,
    staffCreate: staffCreate, staffSetRole: staffSetRole, staffSetActive: staffSetActive,
    signIn: signIn,
    signOut: signOut,
    placeOrder: placeOrder,
    trackOrder: trackOrder,
    myRole: myRole,
    listOrders: listOrders,
    setOrderStatus: setOrderStatus,
    staff: function () { return session; }
  };
  ping();
})();
