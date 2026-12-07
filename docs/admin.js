/* Admin: orders, menu editor, staff and roles, tables and QR, statistics, settings. */
(function () {
  'use strict';
  var S = window.Smith, h = S.h, s = S.s;
  function T(k, v) { return window.I18N.t(k, v); }
  var view = document.getElementById('view');
  var tabsEl = document.getElementById('tabs');
  var ui = { filter: 'all', q: '', cat: null };

  /* the strip, in the order the owner reads it. المحتوى / الصور / العروض are not
     here on purpose: there is nothing real behind them yet, and an empty tab is
     worse than a shorter row. */
  var TABS = ['orders', 'menu', 'res', 'tables', 'pay', 'staff', 'stats'];
  var PERMS = ['orders', 'menu', 'staff', 'tables', 'stats', 'settings'];

  function tab() {
    var t = location.hash.replace(/^#\/?/, '');
    return TABS.indexOf(t) >= 0 ? t : 'orders';
  }
  function renderTabs() {
    var cur = tab();
    S.mount(tabsEl, TABS.map(function (t) {
      return h('button', {
        type: 'button', class: 'ad-tab' + (t === cur ? ' is-on' : ''), onclick: function () { location.hash = '#/' + t; }
      }, [T('tab_' + t)]);
    }));
  }

  /* the strip wraps now, so there is no clipped edge to fade */

  /* ---------- small UI helpers ---------- */
  function field(label, input, hint) {
    return h('label', { class: 'ad-field' }, [h('span', { text: label }), input, hint ? h('small', { class: 'ad-note', text: hint }) : null]);
  }
  function inp(value, type, attrs) {
    return h('input', Object.assign({ class: 'ad-input', type: type || 'text', value: value == null ? '' : String(value) }, attrs || {}));
  }
  function sel(options, value, attrs) {
    return h('select', Object.assign({ class: 'ad-select' }, attrs || {}),
      options.map(function (o) { return h('option', { value: o[0], selected: String(o[0]) === String(value) }, [o[1]]); }));
  }
  function modal(title, kids, actions) {
    var box = h('div', { class: 'ad-modal__in' }, [
      h('div', { class: 'ad-card__h' }, [
        h('h2', { text: title }),
        h('button', { type: 'button', class: 'cu-sheet__x', 'aria-label': T('close'), onclick: close }, ['×'])
      ]),
      h('div', null, kids),
      h('div', { class: 'ad-row__act' }, actions)
    ]);
    var wrap = h('div', { class: 'ad-modal', role: 'dialog', 'aria-modal': 'true' }, [box]);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    function close() { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
    document.body.appendChild(wrap);
    return { close: close, box: box };
  }
  function statusPill(st) { return h('span', { class: 'pill pill--' + st, text: S.statusLabel(st) }); }
  function kpi(n, l) { return h('div', { class: 'ad-kpi' }, [h('div', { class: 'ad-kpi__n' }, [n]), h('div', { class: 'ad-kpi__l', text: l })]); }

  /* ================= orders ================= */
  function todayStart() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }

  function ordersView(st) {
    /* orders live on the server, so a signed-out tab shows the gate, never the
       browser's cached copy of somebody else's shift */
    var t0 = todayStart();
    var today = st.orders.filter(function (o) { return o.born >= t0 && o.status !== 'canceled'; });
    var open = st.orders.filter(function (o) { return o.status === 'new' || o.status === 'cooking' || o.status === 'ready'; });
    var revenue = today.reduce(function (a, o) { return a + o.total; }, 0);
    var avg = today.length ? Math.round(revenue / today.length) : 0;

    var kpis = h('div', { class: 'ad-kpis rise' }, [
      kpi(String(open.length), T('kpi_open')),
      kpi(String(today.length), T('kpi_today')),
      kpi(S.moneyEl(revenue), T('kpi_revenue')),
      kpi(S.moneyEl(avg), T('kpi_avg'))
    ]);

    var filters = ['all', 'new', 'cooking', 'ready', 'served', 'canceled'];
    var chips = h('div', { class: 'ad-listbar' }, filters.map(function (f) {
      return h('button', {
        type: 'button', class: 'cu-cat' + (ui.filter === f[0] ? ' is-on' : ''),
        onclick: function () { ui.filter = f[0]; render(); }
      }, [f === 'all' ? T('all') : S.statusLabel(f)]);
    }));
    var search = h('div', { class: 'cu-search' }, [
      h('input', {
        type: 'search', placeholder: T('ad_search_orders'), value: ui.q,
        oninput: function (e) { ui.q = e.target.value; render(); }
      })
    ]);

    var list = st.orders.slice().sort(function (a, b) { return b.born - a.born; });
    if (ui.filter !== 'all') list = list.filter(function (o) { return o.status === ui.filter; });
    if (ui.q.trim()) {
      var q = ui.q.trim();
      list = list.filter(function (o) { return String(o.no).indexOf(q) >= 0 || String(o.table) === q; });
    }
    list = list.slice(0, 60);

    var rows = list.map(function (o) {
      var nextMap = { new: 'cooking', cooking: 'ready', ready: 'served' };
      var next = nextMap[o.status];
      return h('div', { class: 'ad-row' }, [
        h('button', { type: 'button', class: 'ad-row__main', onclick: function () { openOrder(st, o); } }, [
          h('b', { text: '#' + o.no + ' · ' + T('table_n', { n: o.table }) }),
          h('small', null, [S.dayLabel(o.born) + ' · ' + T('cu_items_n', { n: o.items.length }) + ' · ', S.moneyEl(o.total)])
        ]),
        statusPill(o.status),
        h('div', { class: 'ad-row__act' }, [
          next ? h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: function () { S.setStatus(o.id, next); } }, [S.statusLabel(next)]) : null,
          (o.status !== 'canceled' && o.status !== 'served') ? h('button', { type: 'button', class: 'btn btn--sm btn--danger', onclick: function () { S.setStatus(o.id, 'canceled'); } }, [T('cancel')]) : null
        ])
      ]);
    });

    var fail = S.statusFail ? S.statusFail() : null;
    var failBar = fail ? h('div', { class: 'ad-fail', role: 'alert' }, [
      h('span', { text: T('ad_status_fail') }),
      h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: function () { S.setStatus(fail.id, fail.status); } }, [T('ad_retry')])
    ]) : null;

    return [
      failBar,
      kpis,
      h('div', { class: 'ad-card rise', 'data-d': '1' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('tab_orders') }), h('span', { class: 'muted', text: T('ad_n_orders', { n: list.length }) })]),
        chips, search,
        rows.length ? h('div', null, rows) : h('p', { class: 'muted', text: T('ad_no_orders') })
      ])
    ];
  }

  function openOrder(st, o) {
    var rows = o.items.map(function (l) {
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: l.q + '× ' + S.nm(l) }),
          l.opts && l.opts.length ? h('small', { text: l.opts.map(function (x) { return x.ar; }).join(' · ') }) : null
        ]),
        h('span', null, [S.moneyEl((l.price + (l.opts || []).reduce(function (a, x) { return a + x.price; }, 0)) * l.q)])
      ]);
    });
    var moves = (o.moves || []).map(function (m) {
      return h('div', { class: 'ad-row' }, [h('span', { class: 'muted', text: S.statusLabel(m.s) }), h('span', { class: 'muted', text: S.dayLabel(m.at) })]);
    });
    var nextMap = { new: 'cooking', cooking: 'ready', ready: 'served' };
    var actions = [];
    var m;
    if (nextMap[o.status]) actions.push(h('button', { type: 'button', class: 'btn btn--red btn--sm', onclick: function () { S.setStatus(o.id, nextMap[o.status]); m.close(); } }, [T('ad_move_to', { status: S.statusLabel(nextMap[o.status]) })]));
    if (o.status !== 'canceled') actions.push(h('button', { type: 'button', class: 'btn btn--sm btn--danger', onclick: function () { S.setStatus(o.id, 'canceled'); m.close(); } }, [T('ad_cancel_order')]));
    actions.push(h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { m.close(); } }, [T('close')]));
    m = modal('#' + o.no + ' · ' + T('table_n', { n: o.table }), [
      h('p', { class: 'muted', text: S.dayLabel(o.born) + ' · ' + S.statusLabel(o.status) }),
      h('div', null, rows),
      o.note ? h('p', { class: 'kt-tk__note', text: T('ad_note_prefix', { t: o.note }) }) : null,
      h('div', { class: 'cu-tot' }, [
        h('div', { class: 'cu-tot__r' }, [h('span', { text: T('cu_subtotal') }), h('span', null, [S.moneyEl(o.subtotal)])]),
        o.service == null ? null : h('div', { class: 'cu-tot__r' }, [h('span', { text: T('cu_service', { n: st.settings.service }) }), h('span', null, [S.moneyEl(o.service)])]),
        o.tax == null ? null : h('div', { class: 'cu-tot__r' }, [h('span', { text: T('cu_tax', { n: st.settings.tax }) }), h('span', null, [S.moneyEl(o.tax)])]),
        h('div', { class: 'cu-tot__r cu-tot__r--sum' }, [h('span', { text: T('cu_total') }), h('span', null, [S.moneyEl(o.total)])])
      ]),
      h('h3', { class: 'h3', text: T('ad_movement') }),
      h('div', null, moves)
    ], actions);
  }

  /* ================= menu editor ================= */

  /* ================= reservations ================= */
  /* staff gate: with the hosted backend configured, the bookings tab needs a
     signed-in staff session before it shows anything */
  function signView(labelKey, subKey) {
    var f = ui.sign || (ui.sign = { busy: false, err: '', email: '' });
    function submit(e) {
      if (e) e.preventDefault();
      var em = document.getElementById('ad_email');
      var pw = document.getElementById('ad_pass');
      if (!em || !pw || f.busy) return;
      f.email = em.value.trim();
      f.busy = true; f.err = '';
      render();
      S.signIn(em.value.trim(), pw.value).then(function () {
        f.busy = false; f.err = ''; ui.sign = null;
        ui.syncedAt = 0; /* the tab's own sync runs on the render right after this */
        render();
      }).catch(function (err) {
        f.busy = false;
        f.err = (err && (err.status === 400 || err.status === 401 || err.status === 403)) ? 'ad_signin_bad' : 'ad_signin_net';
        render();
      });
    }
    return [
      h('div', { class: 'ad-card rise' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_signin_t') }), h('span', { class: 'muted', text: T(labelKey || 'tab_res') })]),
        h('p', { class: 'ad-note', text: T(subKey || 'ad_signin_s') }),
        h('form', { class: 'ad-sign', onsubmit: submit }, [
          h('div', { class: 'bk-field' }, [
            h('label', { for: 'ad_email', text: T('ad_email') }),
            h('input', { id: 'ad_email', type: 'email', autocomplete: 'username', inputmode: 'email', required: true, value: f.email || '' })
          ]),
          h('div', { class: 'bk-field' }, [
            h('label', { for: 'ad_pass', text: T('ad_pass') }),
            h('input', { id: 'ad_pass', type: 'password', autocomplete: 'current-password', required: true })
          ]),
          f.err ? h('p', { class: 'ad-err', text: T(f.err) }) : null,
          h('button', { type: 'submit', class: 'btn btn--red btn--full', disabled: f.busy ? true : null }, [f.busy ? T('ad_signin_wait') : T('ad_signin_btn')])
        ])
      ])
    ];
  }

  function resView(st) {
    var all = (st.reservations || []).slice().sort(function (a, b) { return b.born - a.born; });
    var counts = { new: 0, confirmed: 0, canceled: 0 };
    all.forEach(function (r) { counts[r.status] = (counts[r.status] || 0) + 1; });
    var filters = [['all', all.length], ['new', counts.new], ['confirmed', counts.confirmed], ['canceled', counts.canceled]];
    var chips = h('div', { class: 'ad-listbar' }, filters.map(function (f) {
      return h('button', {
        type: 'button', class: 'cu-cat' + ((ui.resFilter || 'all') === f[0] ? ' is-on' : ''),
        onclick: function () { ui.resFilter = f[0]; render(); }
      }, [f[0] === 'all' ? T('all') : T('bk_st_' + f[0]) + ' · ' + f[1]]);
    }));
    var list = all.filter(function (r) { return (ui.resFilter || 'all') === 'all' || r.status === ui.resFilter; });
    var rows = list.map(function (r) {
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: r.name + ' · ' + r.party + ' ' + T('bk_guests') }),
          h('small', null, [r.date + ' ' + r.time + ' · ', h('a', { href: 'tel:' + r.phone, text: r.phone })])
        ]),
        h('span', { class: 'pill pill--' + r.status, text: T('bk_st_' + r.status) }),
        h('div', { class: 'ad-row__act' }, [
          r.status !== 'confirmed' ? h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: function () { S.resSet(r.id, 'confirmed'); } }, [T('bk_confirm')]) : null,
          r.status !== 'canceled' ? h('button', { type: 'button', class: 'btn btn--sm btn--danger', onclick: function () { S.resSet(r.id, 'canceled'); } }, [T('bk_cancel')]) : null
        ])
      ]);
    });
    return [
      h('div', { class: 'ad-card rise' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('tab_res') }), h('span', { class: 'muted', text: T('ad_n_orders', { n: list.length }) })]),
        chips,
        list.length ? h('div', { class: 'ad-list' }, rows) : h('p', { class: 'ad-note', text: T('bk_none') })
      ])
    ];
  }

  /* ---------- the hosted menu: the server's list, written through its functions ---------- */
  var srv = { items: null, sections: null, err: '', busy: false };
  function srvLoad() {
    if (!S.apiSupa() || srv.busy) return;
    srv.busy = true;
    /* the sections are the server's list, in the cafe's order, and the items carry
       the server's section ids. Reading the sections from the site's own copy left
       every section whose id differs (smash, sandwich, chicken, beef, tagine, meal)
       looking empty, so the owner could not reach those items at all. */
    Promise.all([
      S.menuList(),
      (S.menuSections ? S.menuSections() : Promise.resolve([]))
    ]).then(function (res) {
      var rows = res[0], secs = res[1];
      srv.items = (Array.isArray(rows) ? rows : []).map(function (r) {
        return { id: r.id, ar: r.name_ar, en: r.name_en || '', price: r.price, cat: r.cat, avail: r.active !== false };
      });
      if (Array.isArray(secs) && secs.length) {
        srv.sections = secs.slice().sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); })
          .map(function (c) { return { id: c.id, ar: c.name_ar, en: c.name_en || '' }; });
      }
      srv.err = ''; srv.busy = false;
      render();
    }).catch(function (e) {
      srv.busy = false;
      srv.err = (e && e.status === 401) ? 'ad_menu_session' : 'ad_menu_net';
      render();
    });
  }

  function editItemSrv(it) {
    var isNew = !it;
    var ar = inp(it ? it.ar : '', 'text', { placeholder: T('ad_name') });
    var en = inp(it ? it.en || '' : '', 'text', { placeholder: 'English' });
    var price = inp(it ? it.price : '', 'number', { min: '0', step: '5' });
    var cat = sel((srv.sections || (S.load().menu && S.load().menu.cats) || []).map(function (c) { return [c.id, S.catName(c)]; }), it ? it.cat : ui.cat);
    var active = h('input', { type: 'checkbox', checked: !it || it.avail !== false });
    var m = modal(isNew ? T('ad_new_item') : T('ad_edit_item'), [
      field(T('ad_name'), ar),
      field(T('ad_name_en'), en),
      h('div', { class: 'ad-grid2' }, [field(T('ad_price'), price), field(T('ad_section'), cat)]),
      h('label', { class: 'cu-opt__r' }, [active, h('span', { text: T('ad_available') })])
    ], [
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          var p = parseInt(price.value, 10);
          if (!ar.value.trim() || isNaN(p)) { window.alert(T('ad_req')); return; }
          srv.err = '';
          S.menuSave({
            id: it ? it.id : null, name_ar: ar.value.trim(), name_en: en.value.trim(),
            price: p, cat: cat.value, active: active.checked
          }).then(function () { m.close(); srv.items = null; srvLoad(); })
            .catch(function () { m.close(); srv.err = 'ad_menu_save_fail'; render(); });
        }
      }, [isNew ? T('add') : T('save')])
    ]);
  }

  /* ---------- one item's options: the groups and choices the menu prints ----------
     Every write goes through the owner function and the screen prints the server's
     own sentence when it refuses. Deleting a group takes its choices with it, and
     the button says so. */
  var optsUi = { item: null, groups: null, err: '', host: null, adminRead: true };

  function optsSay(err) {
    optsUi.err = err ? (S.srvMessage(err) || T('ad_menu_save_fail')) : '';
    paintOpts();
  }
  function shapeGroups(gs) {
    return (gs || []).map(function (g) {
      return {
        id: g.group_id || g.id, ar: g.name_ar || '', en: g.name_en || '',
        req: !!g.required, min: Number(g.min || 0),
        max: (g.max == null || g.max === '') ? null : Number(g.max),
        choices: (g.options || []).map(function (o) {
          return { id: o.id, ar: o.name_ar || '', en: o.name_en || '', price: Number(o.price_delta) || 0, active: o.active !== false };
        })
      };
    });
  }
  function optsReload() {
    optsUi.groups = null; optsUi.err = '';
    paintOpts();
    /* the staff read carries every choice, hidden ones included, so the screen
       that hides a choice can bring it back. A server without it falls back to
       the guest feed, which only carries what a guest may see. */
    S.menuOptionsAdmin(optsUi.item.id).then(function (gs) {
      optsUi.adminRead = true; optsUi.groups = shapeGroups(gs); paintOpts();
    }).catch(function (e) {
      if (e && (e.status === 401 || e.status === 403)) { optsUi.err = T('ad_menu_session'); paintOpts(); return; }
      optsUi.adminRead = false;
      S.menuPublic().then(function (rows) {
        var r = (rows || []).filter(function (x) { return x.id === optsUi.item.id; })[0];
        optsUi.groups = r ? shapeGroups(r.options) : [];
        paintOpts();
      }).catch(function (e2) { optsUi.err = (e2 && e2.status === 401) ? T('ad_menu_session') : T('ad_menu_net'); paintOpts(); });
    });
  }
  function optsWrite(p) {
    p.then(function () { optsReload(); })
      .catch(function (e) { optsSay(e); });
  }
  function grpSummary(g) {
    var bits = [g.req ? T('ad_opts_required') : T('cu_opt')];
    bits.push(T('ad_opts_min') + ' ' + g.min);
    bits.push(g.max == null ? T('ad_opts_no_max') : T('ad_opts_max') + ' ' + g.max);
    return bits.join(' · ');
  }
  function groupCard(g) {
    var name = inp(g.ar, 'text', { class: 'ad-input ad-input--name', 'aria-label': T('ad_opts_group_name') });
    var req = h('input', { type: 'checkbox', checked: g.req });
    var min = inp(String(g.min), 'number', { min: '0', step: '1', 'aria-label': T('ad_opts_min') });
    var max = inp(g.max == null ? '' : String(g.max), 'number', { min: '0', step: '1', placeholder: T('ad_opts_no_max'), 'aria-label': T('ad_opts_max') });
    var kids = [
      h('div', { class: 'ad-optgrp__h' }, [
        h('b', { text: g.ar || T('ad_opts_group_name') }),
        h('small', { text: grpSummary(g) }),
        h('div', { class: 'ad-optgrp__act' }, [
          h('button', {
            type: 'button', class: 'btn btn--sm btn--ghost',
            onclick: function () {
              if (!window.confirm(T('ad_opts_detach_q'))) return;
              optsWrite(S.menuGroupDetach(g.id));
            }
          }, [T('ad_opts_detach')]),
          h('button', {
            type: 'button', class: 'btn btn--sm btn--danger',
            onclick: function () {
              if (!window.confirm(T('ad_opts_delete_q'))) return;
              optsWrite(S.menuGroupDelete(g.id));
            }
          }, [T('ad_opts_delete')])
        ])
      ]),
      field(T('ad_opts_group_name'), name),
      h('div', { class: 'ad-opts__2' }, [
        field(T('ad_opts_min'), min),
        field(T('ad_opts_max'), max)
      ]),
      h('div', { class: 'ad-opts__foot' }, [
        h('label', { class: 'cu-opt__r' }, [req, h('span', { text: T('ad_opts_required') })]),
        h('button', {
          type: 'button', class: 'btn btn--sm btn--red',
          onclick: function () {
            var mx = max.value.trim() === '' ? null : parseInt(max.value, 10);
            optsWrite(S.menuGroupSave({
              id: g.id, item_id: optsUi.item.id, name_ar: name.value.trim(), name_en: g.en,
              required: req.checked, min: parseInt(min.value, 10) || 0, max: mx
            }));
          }
        }, [T('save')])
      ])
    ];
    (g.choices || []).forEach(function (o) { kids.push(optionRow(g, o)); });
    kids.push(newOptionRow(g));
    return h('div', { class: 'ad-optgrp' }, kids);
  }
  function optionRow(g, o) {
    var name = inp(o.ar, 'text', { class: 'ad-input ad-input--name', 'aria-label': T('ad_opts_option_name') });
    var price = inp(String(o.price), 'number', { min: '0', step: '5', 'aria-label': T('ad_opts_price') });
    var move = sel(optsUi.groups.map(function (x) { return [x.id, x.ar || T('ad_opts_group_name')]; }), g.id, { 'aria-label': T('ad_opts_move') });
    return h('div', { class: 'ad-optrow' + (o.active ? '' : ' is-off') }, [
      field(T('ad_opts_option_name'), name),
      o.active ? null : h('small', { class: 'ad-offtag', text: T('ad_opts_hidden') }),
      h('div', { class: 'ad-opts__2' }, [
        field(T('ad_opts_price'), price),
        field(T('ad_opts_move'), move)
      ]),
      h('div', { class: 'ad-opts__foot' }, [
        h('button', {
          type: 'button', class: 'btn btn--sm btn--red',
          onclick: function () {
            optsWrite(S.menuOptionSave({
              id: o.id, group_id: move.value, name_ar: name.value.trim(), name_en: o.en,
              price_delta: parseInt(price.value, 10) || 0, active: o.active
            }));
          }
        }, [T('save')]),
        h('button', {
          type: 'button', class: 'btn btn--sm btn--ghost',
          onclick: function () { optsWrite(S.menuOptionSetActive(o.id, !o.active)); }
        }, [o.active ? T('ad_hide') : T('ad_show')])
      ])
    ]);
  }
  function newOptionRow(g) {
    var name = inp('', 'text', { class: 'ad-input ad-input--name', placeholder: T('ad_opts_option_name'), 'aria-label': T('ad_opts_option_name') });
    var price = inp('', 'number', { min: '0', step: '5', placeholder: T('ad_opts_price'), 'aria-label': T('ad_opts_price') });
    return h('div', { class: 'ad-optrow ad-optrow--new' }, [
      h('div', { class: 'ad-opts__2' }, [field(T('ad_opts_option_name'), name), field(T('ad_opts_price'), price)]),
      h('div', { class: 'ad-opts__foot' }, [
        h('button', {
          type: 'button', class: 'btn btn--sm btn--ghost',
          onclick: function () {
            if (!name.value.trim()) { window.alert(T('ad_req')); return; }
            optsWrite(S.menuOptionSave({
              group_id: g.id, name_ar: name.value.trim(), name_en: '',
              price_delta: parseInt(price.value, 10) || 0, active: true
            }));
          }
        }, [T('ad_opts_add_option')])
      ])
    ]);
  }
  function newGroupCard() {
    var name = inp('', 'text', { class: 'ad-input ad-input--name', placeholder: T('ad_opts_group_name'), 'aria-label': T('ad_opts_group_name') });
    var req = h('input', { type: 'checkbox' });
    var min = inp('0', 'number', { min: '0', step: '1', 'aria-label': T('ad_opts_min') });
    var max = inp('', 'number', { min: '0', step: '1', placeholder: T('ad_opts_no_max'), 'aria-label': T('ad_opts_max') });
    return h('div', { class: 'ad-optgrp ad-optgrp--new' }, [
      field(T('ad_opts_group_name'), name),
      h('div', { class: 'ad-opts__2' }, [field(T('ad_opts_min'), min), field(T('ad_opts_max'), max)]),
      h('div', { class: 'ad-opts__foot' }, [
        h('label', { class: 'cu-opt__r' }, [req, h('span', { text: T('ad_opts_required') })]),
        h('button', {
          type: 'button', class: 'btn btn--sm btn--red',
          onclick: function () {
            if (!name.value.trim()) { window.alert(T('ad_req')); return; }
            var mx = max.value.trim() === '' ? null : parseInt(max.value, 10);
            optsWrite(S.menuGroupSave({
              item_id: optsUi.item.id, name_ar: name.value.trim(), name_en: '',
              required: req.checked, min: parseInt(min.value, 10) || 0, max: mx
            }));
          }
        }, [T('ad_opts_add_group')])
      ])
    ]);
  }
  function paintOpts() {
    var host = optsUi.host;
    if (!host) return;
    if (!optsUi.item.avail) { S.mount(host, [h('p', { class: 'ad-note', text: T('ad_opts_off') })]); return; }
    var kids = [];
    if (optsUi.err) kids.push(h('p', { class: 'ad-note ad-note--bad', role: 'alert', text: optsUi.err }));
    if (optsUi.groups === null) kids.push(h('p', { class: 'muted', text: T('ad_loading') }));
    else if (!optsUi.groups.length) kids.push(h('p', { class: 'muted', text: T('ad_opts_none') }));
    var hiddenCount = 0;
    (optsUi.groups || []).forEach(function (g) {
      (g.choices || []).forEach(function (o) { if (!o.active) hiddenCount++; });
      kids.push(groupCard(g));
    });
    if (hiddenCount) kids.push(h('p', { class: 'ad-note', text: T('ad_opts_hidden_note') }));
    kids.push(newGroupCard());
    kids.push(h('p', { class: 'ad-note', text: T('ad_opts_note') }));
    S.mount(host, kids);
  }
  function editOptsSrv(it) {
    optsUi.item = it; optsUi.groups = null; optsUi.err = ''; optsUi.host = h('div', null, []);
    modal(T('ad_opts') + ' · ' + it.ar, [optsUi.host], [
      h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { srv.items = null; srvLoad(); } }, [T('close')])
    ]);
    paintOpts();
    optsReload();
  }

  function menuViewSrv() {
    var cats = srv.sections || (S.load().menu && S.load().menu.cats) || [];
    var cat = ui.cat && cats.some(function (c) { return c.id === ui.cat; }) ? ui.cat : (cats[0] ? cats[0].id : null);
    ui.cat = cat;
    if (srv.items === null) srvLoad();
    var items = (srv.items || []).filter(function (i) { return i.cat === cat; });
    var chips = h('div', { class: 'ad-listbar' }, cats.map(function (c) {
      return h('button', {
        type: 'button', class: 'cu-cat' + (c.id === cat ? ' is-on' : ''),
        onclick: function () { ui.cat = c.id; render(); }
      }, [S.catName(c)]);
    }));
    var rows = items.map(function (it) {
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: it.ar }),
          h('small', null, [(it.en || '—') + ' · ', S.moneyEl(it.price), it.avail ? '' : ' · ' + T('ad_out')])
        ]),
        h('div', { class: 'ad-row__act' }, [
          h('button', {
            type: 'button', class: 'btn btn--sm btn--ghost',
            onclick: function () {
              S.menuSetActive(it.id, !it.avail).then(function () { srv.items = null; srvLoad(); })
                .catch(function () { srv.err = 'ad_menu_save_fail'; render(); });
            }
          }, [it.avail ? T('ad_hide') : T('ad_show')]),
          h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { editOptsSrv(it); } }, [T('ad_opts')]),
          h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { editItemSrv(it); } }, [T('edit')])
        ])
      ]);
    });
    return [
      h('div', { class: 'ad-card rise' }, [
        h('div', { class: 'ad-card__h' }, [
          h('h2', { text: T('tab_menu') }),
          h('div', { class: 'ad-row__act' }, [
            h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: function () { editItemSrv(null); } }, [T('ad_add_item')])
          ])
        ]),
        srv.err ? h('p', { class: 'ad-note ad-note--bad', role: 'alert', text: T(srv.err) }) : null,
        chips,
        srv.items === null ? h('p', { class: 'muted', text: T('ad_loading') }) : (rows.length ? h('div', null, rows) : h('p', { class: 'muted', text: T('ad_empty_cat') })),
        h('p', { class: 'ad-note', text: T('ad_menu_srv_note') })
      ])
    ];
  }

  function menuView(st) {
    if (S.apiSupa()) return menuViewSrv();
    var cat = ui.cat && S.cat(st, ui.cat) ? ui.cat : (st.menu.cats[0] ? st.menu.cats[0].id : null);
    ui.cat = cat;
    var chips = h('div', { class: 'ad-listbar' }, st.menu.cats.map(function (c) {
      return h('button', {
        type: 'button', class: 'cu-cat' + (c.id === cat ? ' is-on' : ''),
        onclick: function () { ui.cat = c.id; render(); }
      }, [S.catName(c)]);
    }));
    var items = st.menu.items.filter(function (i) { return i.cat === cat; });
    var rows = items.map(function (it) {
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: S.nm(it) }),
          h('small', null, [(S.nmAlt(it) || '—') + ' · ' + (it.from ? T('ad_from') + ' ' : ''), S.moneyEl(it.price), (it.avail === false ? ' · ' + T('ad_out') : '')])
        ]),
        h('div', { class: 'ad-row__act' }, [
          h('button', {
            type: 'button', class: 'btn btn--sm btn--ghost',
            onclick: function () { S.write(function (x) { var i2 = S.item(x, it.id); i2.avail = i2.avail === false; }); }
          }, [it.avail === false ? T('ad_show') : T('ad_hide')]),
          h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { editItem(st, it); } }, [T('edit')]),
          h('button', { type: 'button', class: 'btn btn--sm btn--danger', onclick: function () { removeItem(it); } }, [T('delete')])
        ])
      ]);
    });
    return [
      h('div', { class: 'ad-card rise' }, [
        h('div', { class: 'ad-card__h' }, [
          h('h2', { text: T('tab_menu') }),
          h('div', { class: 'ad-row__act' }, [
            h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { addCat(); } }, [T('ad_add_cat')]),
            h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: function () { editItem(st, null); } }, [T('ad_add_item')])
          ])
        ]),
        chips,
        rows.length ? h('div', null, rows) : h('p', { class: 'muted', text: T('ad_empty_cat') }),
        h('p', { class: 'ad-note', text: T('ad_menu_note') })
      ]),
      h('div', { class: 'ad-card rise', 'data-d': '1' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_cats') })]),
        h('div', null, st.menu.cats.map(function (c) {
          var n = st.menu.items.filter(function (i) { return i.cat === c.id; }).length;
          return h('div', { class: 'ad-row' }, [
            h('div', { class: 'ad-row__main' }, [h('b', { text: S.catName(c) }), h('small', { text: (S.catAlt(c) || '') + ' · ' + T('ad_items_n', { n: n }) })]),
            h('div', { class: 'ad-row__act' }, [
              h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { editCat(c); } }, [T('edit')]),
              h('button', { type: 'button', class: 'btn btn--sm btn--danger', onclick: function () { removeCat(c); } }, [T('delete')])
            ])
          ]);
        }))
      ])
    ];
  }

  function addCat() {
    var ar = inp('', 'text', { placeholder: T('ad_name') });
    var en = inp('', 'text', { placeholder: 'English' });
    var m = modal(T('ad_new_cat'), [field(T('ad_name'), ar), field(T('ad_name_en'), en)], [
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          if (!ar.value.trim()) return;
          S.write(function (st) { st.menu.cats.push({ id: S.uid('c'), ar: ar.value.trim(), en: en.value.trim() }); });
          m.close();
        }
      }, [T('add')])
    ]);
  }
  function editCat(c) {
    var ar = inp(c.ar);
    var en = inp(c.en || '');
    var m = modal(T('ad_edit_cat'), [field(T('ad_name'), ar), field(T('ad_name_en'), en)], [
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          S.write(function (st) { var c2 = S.cat(st, c.id); if (c2) { c2.ar = ar.value.trim() || c2.ar; c2.en = en.value.trim(); } });
          m.close();
        }
      }, [T('save')])
    ]);
  }
  function removeCat(c) {
    var n = S.load().menu.items.filter(function (i) { return i.cat === c.id; }).length;
    if (n && !window.confirm(T('ad_delete_cat_q', { n: n }))) return;
    S.write(function (st) {
      st.menu.cats = st.menu.cats.filter(function (x) { return x.id !== c.id; });
      st.menu.items = st.menu.items.filter(function (i) { return i.cat !== c.id; });
    });
  }
  function removeItem(it) {
    if (!window.confirm(T('ad_delete_item_q', { name: S.nm(it) }))) return;
    S.write(function (st) { st.menu.items = st.menu.items.filter(function (i) { return i.id !== it.id; }); });
  }

  function optsToText(opts) {
    return (opts || []).map(function (g) {
      return g.ar + '|' + g.max + '\n' + g.choices.map(function (c) { return '  ' + c.ar + '|' + c.price; }).join('\n');
    }).join('\n');
  }
  function textToOpts(text) {
    var out = [], cur = null;
    text.split('\n').forEach(function (line) {
      if (!line.trim()) return;
      var indented = /^\s/.test(line);
      var parts = line.trim().split('|');
      if (!indented) {
        cur = { id: S.uid('g'), ar: parts[0].trim(), max: Math.max(1, parseInt(parts[1], 10) || 1), choices: [] };
        out.push(cur);
      } else if (cur) {
        cur.choices.push({ id: S.uid('o'), ar: parts[0].trim(), price: parseInt(parts[1], 10) || 0 });
      }
    });
    return out.filter(function (g) { return g.choices.length; });
  }

  function editItem(st, it) {
    var isNew = !it;
    var ar = inp(it ? it.ar : '', 'text', { placeholder: T('ad_name') });
    var en = inp(it ? it.en || '' : '', 'text', { placeholder: 'English' });
    var desc = inp(it ? it.desc || '' : '');
    var price = inp(it ? it.price : '', 'number', { min: '0', step: '5' });
    var cat = sel(st.menu.cats.map(function (c) { return [c.id, S.catName(c)]; }), it ? it.cat : ui.cat);
    var avail = h('input', { type: 'checkbox', checked: !it || it.avail !== false });
    var from = h('input', { type: 'checkbox', checked: !!(it && it.from) });
    var opts = h('textarea', { class: 'cu-note', rows: '6', placeholder: 'Group|max\n  Option|price' });
    opts.value = it ? optsToText(it.opts) : '';
    var m = modal(isNew ? T('ad_new_item') : T('ad_edit_item'), [
      field(T('ad_name'), ar),
      field(T('ad_name_en'), en),
      field(T('ad_desc'), desc),
      h('div', { class: 'ad-grid2' }, [field(T('ad_price'), price), field(T('ad_section'), cat)]),
      h('label', { class: 'cu-opt__r' }, [avail, h('span', { text: T('ad_available') })]),
      h('label', { class: 'cu-opt__r' }, [from, h('span', { text: T('ad_from') })]),
      field(T('ad_extras'), opts, T('ad_extras_hint'))
    ], [
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          var p = parseInt(price.value, 10);
          if (!ar.value.trim() || isNaN(p)) { window.alert(T('ad_req')); return; }
          var payload = {
            ar: ar.value.trim(), en: en.value.trim(), desc: desc.value.trim(),
            price: p, cat: cat.value, avail: avail.checked, from: from.checked,
            opts: textToOpts(opts.value)
          };
          S.write(function (x) {
            if (isNew) { payload.id = S.uid('i'); x.menu.items.push(payload); }
            else {
              var i2 = S.item(x, it.id);
              Object.keys(payload).forEach(function (k) { i2[k] = payload[k]; });
            }
          });
          m.close();
        }
      }, [isNew ? T('add') : T('save')])
    ]);
  }

  /* ================= staff ================= */
  /* ---------- the roster as the server has it ---------- */
  var stf = { rows: null, err: '', busy: false };
  function staffLoad() {
    if (!S.apiSupa() || stf.busy) return;
    stf.busy = true;
    S.staffList().then(function (rows) {
      stf.rows = Array.isArray(rows) ? rows : [];
      stf.err = ''; stf.busy = false; render();
    }).catch(function (e) {
      stf.busy = false;
      stf.err = (e && (e.status === 401 || e.status === 403)) ? 'ad_staff_owner' : 'ad_staff_net';
      render();
    });
  }

  function addStaff() {
    var email = inp('', 'email', { placeholder: 'name@smithcafe.app', autocomplete: 'off' });
    var pass = inp('', 'password', { autocomplete: 'new-password' });
    var role = sel([['kitchen', T('ad_role_kitchen')], ['owner', T('ad_role_owner')]], 'kitchen');
    var m = modal(T('ad_staff_add'), [
      field(T('ad_email'), email),
      field(T('ad_pass'), pass),
      field(T('ad_role'), role),
      h('p', { class: 'ad-note', text: T('ad_staff_pass_note') })
    ], [
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          var em = email.value.trim();
          if (!em || pass.value.length < 8) { window.alert(T('ad_staff_bad')); return; }
          m.close();
          S.staffCreate(em, pass.value, role.value).then(function () {
            pass.value = ''; stf.rows = null; staffLoad();
          }).catch(function (e) {
            stf.err = (e && (e.status === 401 || e.status === 403)) ? 'ad_staff_owner' : 'ad_staff_fail';
            render();
          });
        }
      }, [T('add')])
    ]);
  }

  function staffViewSrv() {
    if (stf.rows === null) staffLoad();
    var rows = (stf.rows || []).map(function (p) {
      var roleSel = sel([['owner', T('ad_role_owner')], ['kitchen', T('ad_role_kitchen')]], p.role || 'kitchen', { 'aria-label': T('ad_role') + ' — ' + (p.email || '') });
      roleSel.addEventListener('change', function () {
        S.staffSetRole(p.user_id, roleSel.value).then(function () { stf.rows = null; staffLoad(); })
          .catch(function () { stf.err = 'ad_staff_fail'; render(); });
      });
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: p.display_name || p.email || '—' }),
          h('small', null, [(p.email || '') + ' · ' + (p.active === false ? T('ad_staff_off') : T('ad_staff_on'))])
        ]),
        roleSel,
        h('div', { class: 'ad-row__act' }, [
          h('button', {
            type: 'button', class: 'btn btn--sm btn--ghost',
            onclick: function () {
              S.staffSetActive(p.user_id, p.active === false).then(function () { stf.rows = null; staffLoad(); })
                .catch(function () { stf.err = 'ad_staff_fail'; render(); });
            }
          }, [p.active === false ? T('ad_staff_on') : T('ad_staff_off')])
        ])
      ]);
    });
    return [h('div', { class: 'ad-card rise' }, [
      h('div', { class: 'ad-card__h' }, [
        h('h2', { text: T('tab_staff') }),
        h('div', { class: 'ad-row__act' }, [
          h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: function () { addStaff(); } }, [T('ad_staff_add')])
        ])
      ]),
      stf.err ? h('p', { class: 'ad-note ad-note--bad', role: 'alert', text: T(stf.err) }) : null,
      stf.rows === null ? h('p', { class: 'muted', text: T('ad_loading') }) : (rows.length ? h('div', null, rows) : h('p', { class: 'muted', text: T('ad_staff_none') })),
      h('p', { class: 'ad-note', text: T('ad_staff_live') })
    ])];
  }

  function staffView(st) {
    /* the hosted build has no roster of its own: the people who can sign in are
       the accounts on the server, and only an owner sees them */
    if (S.apiSupa()) return staffViewSrv();
    var roles = st.roles;
    var rows = st.staff.map(function (p) {
      var roleSel = sel(roles.map(function (r) { return [r.id, S.roleLabel(r.id)]; }), p.role, { 'aria-label': T('ad_role') + ' — ' + p.name });
      roleSel.addEventListener('change', function () {
        S.write(function (x) { var p2 = x.staff.filter(function (y) { return y.id === p.id; })[0]; if (p2) p2.role = roleSel.value; });
      });
      var active = h('input', { type: 'checkbox', checked: p.active !== false });
      active.addEventListener('change', function () {
        S.write(function (x) { var p2 = x.staff.filter(function (y) { return y.id === p.id; })[0]; if (p2) p2.active = active.checked; });
      });
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [h('b', { text: p.name }), h('small', { text: S.roleLabel(p.role) || p.role })]),
        roleSel,
        h('label', { class: 'pill' }, [active, ' ' + T('ad_active')]),
        h('button', {
          type: 'button', class: 'btn btn--sm btn--danger', onclick: function () {
            if (!window.confirm(T('ad_delete_staff_q', { name: p.name }))) return;
            S.write(function (x) { x.staff = x.staff.filter(function (y) { return y.id !== p.id; }); });
          }
        }, [T('delete')])
      ]);
    });
    var name = inp('', 'text', { placeholder: T('ad_name') });
    var role = sel(roles.map(function (r) { return [r.id, S.roleLabel(r.id)]; }), 'waiter');
    var addCard = h('div', { class: 'ad-card rise', 'data-d': '1' }, [
      h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_add_staff') })]),
      h('div', { class: 'ad-grid2' }, [field(T('ad_name'), name), field(T('ad_role'), role)]),
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          if (!name.value.trim()) return;
          S.write(function (x) { x.staff.push({ id: S.uid('st'), name: name.value.trim(), role: role.value, active: true }); });
          name.value = '';
        }
      }, [T('add')])
    ]);
    var roleCard = h('div', { class: 'ad-card rise', 'data-d': '2' }, [
      h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_roles') })]),
      h('div', null, roles.map(function (r) {
        return h('div', { class: 'ad-row' }, [
          h('div', { class: 'ad-row__main' }, [h('b', { text: S.roleLabel(r.id) }), h('small', { text: T('ad_n_staff', { n: st.staff.filter(function (p) { return p.role === r.id; }).length }) })]),
          h('div', { class: 'ad-row__act' }, PERMS.map(function (k) {
            var cb = h('input', { type: 'checkbox', checked: r.perms.indexOf(k) >= 0 });
            cb.addEventListener('change', function () {
              S.write(function (x) {
                var r2 = x.roles.filter(function (y) { return y.id === r.id; })[0];
                if (!r2) return;
                if (cb.checked) { if (r2.perms.indexOf(k) < 0) r2.perms.push(k); }
                else r2.perms = r2.perms.filter(function (p) { return p !== k; });
              });
            });
            return h('label', { class: 'pill' }, [cb, ' ' + T('perm_' + k)]);
          }))
        ]);
      })),
      h('p', { class: 'ad-note', text: T('ad_roles_note') })
    ]);
    return [h('div', { class: 'ad-card rise' }, [
      h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_team') }), h('span', { class: 'muted', text: T('ad_n_staff', { n: st.staff.length }) })]),
      h('div', null, rows)
    ]), addCard, roleCard];
  }

  /* ================= tables + QR ================= */
  function appLink(n) {
    var url = new URL('app.html', location.href);
    url.search = '?t=' + n;
    return url.href;
  }
  function addTable() {
    S.write(function (x) {
      var n = 1;
      x.tables.forEach(function (t) { n = Math.max(n, t.n + 1); });
      var col = (x.tables.length % 4), row = Math.floor(x.tables.length / 4);
      x.tables.push({ n: n, x: 50 + col * 60, y: 60 + row * 55, r: 18, zone: '', seats: 4 });
    });
  }

  /* the codes live in their own window: the panel keeps the list, the printout
     keeps the codes */
  function openPrint(st) {
    var list = st.tables.slice().sort(function (a, b) { return a.n - b.n; }).map(function (t) {
      return { n: t.n, zone: t.zone || '', seats: t.seats || 2, url: appLink(t.n) };
    });
    try { localStorage.setItem('smith.print', JSON.stringify({ tables: list })); } catch (e) {}
    window.open('print.html', '_blank');
  }

  function tablesView(st) {
    var busy = {};
    /* the QR codes are local, but "busy" comes from orders: with no staff session
       it would be yesterday's cache, so show no busy mark at all */
    (S.apiSupa() && !S.staff() ? [] : st.orders).forEach(function (o) {
      if (o.status === 'new' || o.status === 'cooking' || o.status === 'ready') busy[o.table] = true;
    });
    var rows = st.tables.slice().sort(function (a, b) { return a.n - b.n; }).map(function (t) {
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: T('table_n', { n: t.n }) }),
          h('small', { text: (t.zone || '') + ' · ' + T('ad_seats', { n: t.seats || 2 }) + (busy[t.n] ? ' · ' + T('ad_busy') : '') })
        ]),
        h('div', { class: 'ad-row__act' }, [
          h('button', {
            type: 'button', class: 'btn btn--sm btn--ghost', onclick: function (e) {
              var btn = e.currentTarget;
              var done = function () { btn.textContent = T('ad_copied'); setTimeout(function () { btn.textContent = T('ad_link'); }, 1500); };
              try { navigator.clipboard.writeText(appLink(t.n)).then(done, function () { window.prompt(T('ad_copy_prompt'), appLink(t.n)); }); }
              catch (err) { window.prompt(T('ad_copy_prompt'), appLink(t.n)); }
            }
          }, [T('ad_link')]),
          h('button', {
            type: 'button', class: 'btn btn--sm btn--danger', onclick: function () {
              if (!window.confirm(T('ad_delete_table_q', { n: t.n }))) return;
              S.write(function (x) { x.tables = x.tables.filter(function (y) { return y.n !== t.n; }); });
            }
          }, [T('delete')])
        ])
      ]);
    });
    return [
      h('div', { class: 'ad-card rise' }, [
        h('div', { class: 'ad-card__h' }, [
          h('h2', { text: T('ad_tables_title') }),
          h('div', { class: 'ad-row__act' }, [
            h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { openPrint(st); } }, [T('ad_print')]),
            h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: addTable }, [T('ad_add_table')])
          ])
        ]),
        h('p', { class: 'muted', text: T('ad_tables_hint') }),
        rows.length ? h('div', null, rows) : h('p', { class: 'muted', text: T('ad_no_tables') }),
        h('p', { class: 'ad-note', text: T('ad_tables_note') })
      ])
    ];
  }

  /* ================= statistics ================= */
  function statsView(st) {
    var t0 = todayStart();
    var today = st.orders.filter(function (o) { return o.born >= t0 && o.status !== 'canceled'; });
    var revenue = today.reduce(function (a, o) { return a + o.total; }, 0);
    var avg = today.length ? Math.round(revenue / today.length) : 0;
    var open = st.orders.filter(function (o) { return o.status === 'new' || o.status === 'cooking' || o.status === 'ready'; });

    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(t0 - i * 86400000);
      var a = d.getTime(), b = a + 86400000;
      var list = st.orders.filter(function (o) { return o.born >= a && o.born < b && o.status !== 'canceled'; });
      days.push({ d: d, n: list.length, rev: list.reduce(function (x, o) { return x + o.total; }, 0) });
    }
    var maxN = Math.max.apply(null, days.map(function (x) { return x.n; })) || 1;
    var chart = s('svg', { class: 'ad-chart', viewBox: '0 0 320 140', role: 'img', 'aria-label': T('ad_last7') });
    chart.appendChild(s('line', { x1: 0, y1: 110, x2: 320, y2: 110, stroke: '#30221F', 'stroke-width': 1.5 }));
    var names = T('days');
    days.forEach(function (x, idx) {
      var bw = 26, gap = (320 - bw * 7) / 7, bx = gap / 2 + idx * (bw + gap);
      var bh = Math.max(2, (x.n / maxN) * 88);
      chart.appendChild(s('rect', { x: bx, y: 110 - bh, width: bw, height: bh, rx: 3, fill: idx === 6 ? '#ED1B26' : '#AE4128' }));
      chart.appendChild(s('text', { x: bx + bw / 2, y: 104 - bh, 'text-anchor': 'middle', 'font-size': 10, fill: '#4B3A33' }, [String(x.n)]));
      chart.appendChild(s('text', { x: bx + bw / 2, y: 124, 'text-anchor': 'middle', 'font-size': 9, fill: '#4B3A33' }, [names[x.d.getDay()]]));
    });

    var tally = {};
    st.orders.forEach(function (o) {
      if (o.status === 'canceled') return;
      o.items.forEach(function (l) { var k = S.nm(l); tally[k] = (tally[k] || 0) + l.q; });
    });
    var top = Object.keys(tally).map(function (k) { return [k, tally[k]]; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
    var topMax = top.length ? top[0][1] : 1;
    var topList = top.map(function (t) {
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: t[0] }),
          h('div', { class: 'ad-barwrap' }, [h('div', { class: 'ad-barfill', 'data-w': String(Math.round(t[1] / topMax * 100)) })])
        ]),
        h('span', { class: 'pill', text: T('ad_n_ordered', { n: t[1] }) })
      ]);
    });
    var hours = [];
    for (var hh = 8; hh <= 23; hh++) {
      hours.push({ h: hh, n: today.filter(function (o) { return new Date(o.born).getHours() === hh; }).length });
    }
    var hMax = Math.max.apply(null, hours.map(function (x) { return x.n; })) || 1;
    var hchart = s('svg', { class: 'ad-chart', viewBox: '0 0 320 110', role: 'img', 'aria-label': T('ad_by_hour') });
    hours.forEach(function (x, idx) {
      var bw2 = 14, gap2 = (320 - bw2 * hours.length) / hours.length;
      var bx2 = gap2 / 2 + idx * (bw2 + gap2);
      var bh2 = Math.max(1, (x.n / hMax) * 76);
      hchart.appendChild(s('rect', { x: bx2, y: 86 - bh2, width: bw2, height: bh2, rx: 2, fill: x.n ? '#ED1B26' : '#E7E1D4' }));
      if (idx % 2 === 0) hchart.appendChild(s('text', { x: bx2 + bw2 / 2, y: 100, 'text-anchor': 'middle', 'font-size': 8, fill: '#4B3A33' }, [String(x.h)]));
    });

    return [
      h('div', { class: 'ad-kpis rise' }, [
        kpi(String(today.length), T('kpi_today')),
        kpi(S.moneyEl(revenue), T('kpi_revenue')),
        kpi(S.moneyEl(avg), T('kpi_avg')),
        kpi(String(open.length), T('kpi_open'))
      ]),
      h('div', { class: 'ad-card rise', 'data-d': '1' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_last7') }), h('span', { class: 'muted', text: T('ad_orders_word') })]),
        chart,
        h('p', { class: 'ad-note', text: T('ad_busiest', { n: days.slice().sort(function (a, b) { return b.n - a.n; })[0].n }) })
      ]),
      h('div', { class: 'ad-card rise', 'data-d': '2' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_by_hour') })]),
        hchart
      ]),
      h('div', { class: 'ad-card rise', 'data-d': '3' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_top') })]),
        h('div', null, topList)
      ])
    ];
  }

  /* ================= payment: the money knobs ================= */
  function payView(st) {
    var svc = inp(st.settings.service, 'number', { min: '0', max: '30' });
    var tax = inp(st.settings.tax, 'number', { min: '0', max: '30' });
    var auto = h('input', { type: 'checkbox', checked: !!st.settings.autoKitchen });
    var dNew = inp(st.settings.dwellNew, 'number', { min: '5' });
    var dCook = inp(st.settings.dwellCook, 'number', { min: '5' });
    var dReady = inp(st.settings.dwellReady, 'number', { min: '5' });
    return [
      h('div', { class: 'ad-warn rise' }, [T('ad_settings_note')]),
      h('div', { class: 'ad-card rise', 'data-d': '1' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_account') })]),
        h('div', { class: 'ad-grid2' }, [field(T('ad_service_pct'), svc), field(T('ad_tax_pct'), tax)]),
        h('label', { class: 'cu-opt__r' }, [auto, h('span', { text: T('ad_auto') })]),
        h('div', { class: 'ad-grid2' }, [
          field(T('ad_sec_new'), dNew), field(T('ad_sec_cook'), dCook), field(T('ad_sec_ready'), dReady)
        ]),
        h('button', {
          type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
            S.write(function (x) {
              x.settings.service = Math.max(0, parseInt(svc.value, 10) || 0);
              x.settings.tax = Math.max(0, parseInt(tax.value, 10) || 0);
              x.settings.autoKitchen = auto.checked;
              x.settings.dwellNew = Math.max(5, parseInt(dNew.value, 10) || 25);
              x.settings.dwellCook = Math.max(5, parseInt(dCook.value, 10) || 55);
              x.settings.dwellReady = Math.max(5, parseInt(dReady.value, 10) || 30);
            });
          }
        }, [T('save')])
      ]),
      h('div', { class: 'ad-card rise', 'data-d': '2' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: T('ad_data') })]),
        h('p', { class: 'muted', text: T(S.apiSupa() ? 'ad_data_note_live' : 'ad_data_note') }),
        S.apiSupa() ? null : h('button', {
          type: 'button', class: 'btn btn--sm btn--danger', onclick: function () {
            if (!window.confirm(T('ad_reset_q'))) return;
            S.reset();
            render();
          }
        }, [T('ad_reset')])
      ])
    ];
  }

  /* ================= render ================= */
  /* the admin is the owner's screen. A kitchen account that lands here is sent
     back to the door, not shown a panel it cannot use. */
  var roleChecked = false;
  function guard() {
    if (roleChecked || !S.apiSupa() || !S.staff()) return;
    roleChecked = true;
    S.myRole().then(function (role) {
      if (role === 'owner') return;
      S.signOut(); ui.sign = null;
      location.replace('staff.html?e=role');
    }).catch(function () { roleChecked = false; });
  }

  /* the strip sits under the place: name, address, who is in, and the way out */
  function paintHeader() {
    var meta = document.getElementById('placeMeta');
    if (meta) S.mount(meta, [
      h('span', { class: 'ad-place__line', text: T('ft_addr') })
    ]);
    var act = document.getElementById('adAct');
    if (!act) return;
    var stf = S.apiSupa() && S.staff();
    S.mount(act, stf ? [
      h('span', { class: 'ad-top__who', text: stf.email || '' }),
      h('button', {
        type: 'button', class: 'ad-top__back',
        onclick: function () { S.signOut(); ui.sign = null; location.replace('staff.html?e=out'); }
      }, [T('ad_signout')])
    ] : []);
  }

  function render() {
    guard();
    paintHeader();
    var st = S.load();
    var t = tab();
    renderTabs();
    var kids;
    /* with the hosted backend configured, nothing in the panel is readable or
       editable without a staff session - every tab, no exceptions */
    if (S.apiSupa() && !S.staff()) kids = signView('tab_' + t, 'ad_signin_s_panel');
    else if (t === 'res') kids = resView(st);
    else if (t === 'menu') kids = menuView(st);
    else if (t === 'staff') kids = staffView(st);
    else if (t === 'tables') kids = tablesView(st);
    else if (t === 'stats') kids = statsView(st);
    else if (t === 'pay') kids = payView(st);
    else kids = ordersView(st);
    /* one sync per tab switch or five seconds, never on every render */
    var now = Date.now();
    if (!ui.syncedAt || now - ui.syncedAt > 5000 || ui.syncedTab !== t) {
      ui.syncedAt = now; ui.syncedTab = t;
      if (t === 'res') S.resSync();
      else if (t === 'orders' || t === 'stats') S.orderSync();
    }
    S.mount(view, kids);
    var bars = view.querySelectorAll('.ad-barfill');
    for (var i = 0; i < bars.length; i++) bars[i].style.width = bars[i].getAttribute('data-w') + '%';
  }

  if (window.themeSwitch) document.getElementById('langSlot').appendChild(window.themeSwitch('ad-theme'));
  document.getElementById('langSlot').appendChild(window.langSwitch('ad-lang'));
  window.I18N.onChange(function () {
      render();
  });
  document.title = 'The Smith · ' + T('ad_admin');
  window.addEventListener('hashchange', render);
  S.onChange(function () {
    var t = tab();
    if (t === 'tables' || t === 'menu') return; /* keep canvases and form state */
    render();
  });
  if (!location.hash) history.replaceState(null, '', '#/orders');
  render();
})();
