/* Kitchen display: live tickets, three columns, tap or swipe to move. */
(function () {
  'use strict';
  var S = window.Smith, h = S.h;
  function T(k, v) { return window.I18N.t(k, v); }

  var colsEl = document.getElementById('cols');
  var statsEl = document.getElementById('stats');
  var warnEl = document.getElementById('warn');
  var servedEl = document.getElementById('served');
  var clockEl = document.getElementById('clock');
  var liveLbl = document.getElementById('liveLbl');
  var seen = {};

  var COLS = [
    { id: 'new', next: 'cooking', go: 'kt_start' },
    { id: 'cooking', next: 'ready', go: 'kt_ready_btn' },
    { id: 'ready', next: 'served', go: 'kt_serve' }
  ];

  /* the choices as a cook reads them: the group once, then what was picked in
     it. Two sides print as one line, not the group name twice. */
  function optLines(opts) {
    var order = [], by = {};
    opts.forEach(function (x) {
      var k = x.g || '';
      if (!by[k]) { by[k] = { g: k, picks: [] }; order.push(by[k]); }
      by[k].picks.push(x);
    });
    return order.map(function (grp) {
      return h('span', { class: 'kt-op' }, [
        grp.g ? h('i', { text: grp.g + ':' }) : null,
        h('span', null, grp.picks.map(function (x, i) {
          return h('span', { class: 'kt-op__c' }, [
            i ? ' · ' : null,
            x.ar,
            x.price > 0 ? h('b', { class: 'kt-op__p', text: '+' + x.price }) : null
          ]);
        }))
      ]);
    });
  }

  function ticket(o, col) {
    var mins = (Date.now() - o.born) / 60000;
    var late = mins > 10 && o.status !== 'ready';
    /* the choices are part of the order, not a footnote: a cook who cannot see
       "الحجم: دوبل" cannot make the right burger, and the two sides are the dish */
    var items = h('ul', { class: 'kt-tk__items' }, o.items.map(function (l) {
      return h('li', null, [
        h('b', { text: l.q + '×' }),
        h('span', { class: 'kt-tk__n' }, [
          S.nm(l),
          (l.opts && l.opts.length) ? h('span', { class: 'kt-tk__opts' }, optLines(l.opts)) : null
        ])
      ]);
    }));
    /* no aria-label: the ticket names itself with the text it shows (table, number,
       items, note, timer, next step), so voice control can match what is on screen
       and the name follows the timer as it ticks */
    var btn = h('button', {
      type: 'button', class: 'kt-tk' + (late ? ' is-late' : '') + (seen[o.id] ? '' : ' is-fresh'),
      onclick: function () { S.setStatus(o.id, col.next); }
    }, [
      h('div', { class: 'kt-tk__top' }, [
        h('span', { class: 'kt-tk__tbl', text: T('table_n', { n: o.table }) }),
        o.customer ? h('span', { class: 'kt-tk__who', text: o.customer }) : null,
        h('span', { class: 'kt-tk__no', text: '#' + o.no })
      ]),
      items,
      o.note ? h('div', { class: 'kt-tk__note', text: o.note }) : null,
      h('div', { class: 'kt-tk__foot' }, [
        h('span', { class: 'kt-time', 'data-ts': String(o.born), text: S.elapsed(o.born) }),
        h('span', { class: 'kt-tk__go', text: T(col.go) })
      ])
    ]);
    seen[o.id] = true;
    swipe(btn, function () { S.setStatus(o.id, col.next); });
    return btn;
  }

  /* swipe a ticket sideways to push it to the next column */
  function swipe(el, act) {
    var x0 = 0, y0 = 0, on = false, id0 = null, moved = false;
    el.addEventListener('pointerdown', function (e) {
      on = true; moved = false; x0 = e.clientX; y0 = e.clientY; id0 = e.pointerId;
      el.style.transition = 'none';
    });
    el.addEventListener('pointermove', function (e) {
      if (!on || e.pointerId !== id0) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        moved = true;
        el.style.transform = 'translateX(' + dx * 0.6 + 'px) rotate(' + dx * 0.01 + 'deg)';
      }
    });
    function end(e) {
      if (!on) return;
      on = false;
      el.style.transition = '';
      var dx = e.clientX - x0;
      el.style.transform = '';
      if (moved && Math.abs(dx) > 70) { act(); }
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', function () { on = false; el.style.transition = ''; el.style.transform = ''; });
  }

  /* the kitchen takes a kitchen account, and the owner may watch it */
  var roleChecked = false;
  function guard() {
    if (roleChecked || !S.apiSupa() || !S.staff()) return;
    roleChecked = true;
    S.myRole().then(function (role) {
      if (role === 'owner' || role === 'kitchen') return;
      S.signOut();
      location.replace('staff.html?e=role');
    }).catch(function () { roleChecked = false; });
  }

  /* the one line a cook must not be able to miss */
  function lostBanner(onSignIn) {
    return [h('div', { class: 'kt-lost' }, [
      h('b', { text: T('kt_lost') }),
      h('button', {
        type: 'button', class: 'kt-lost__b',
        onclick: function () {
          if (onSignIn) { location.href = 'staff.html?e=need'; return; }
          var card = document.getElementById('signinCard');
          if (card) card.scrollIntoView({ block: 'center' });
          location.href = 'staff.html?e=need';
        }
      }, [T('kt_signin')])
    ])];
  }

  function render() {
    guard();
    /* a dead session is not a login screen the cook can miss: the board says,
       across the ticket area, that nothing is being saved */
    var lost = !!(S.sessionLost && S.sessionLost());
    if (S.apiSupa() && !S.staff()) {
      S.mount(warnEl, lostBanner(true));
      S.mount(statsEl, []);
      S.mount(colsEl, [S.signInCard(render, 'ad_signin_s_orders', 'kt_live')]);
      return;
    }
    if (S.apiSupa() && S.staff()) S.orderSync();
    /* a status the server refused is rolled back and said out loud, so nobody
       reads a board that disagrees with the guest's page */
    var fail = S.statusFail ? S.statusFail() : null;
    if (lost) S.mount(warnEl, lostBanner(false));
    else S.mount(warnEl, fail ? [
      h('span', { text: T('kt_fail') }),
      h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: function () { S.setStatus(fail.id, fail.status); } }, [T('kt_retry')])
    ] : []);
    var st = S.load();
    liveLbl.textContent = T('kt_live');
    var active = st.orders.filter(function (o) { return o.status === 'new' || o.status === 'cooking' || o.status === 'ready'; });
    var counts = { new: 0, cooking: 0, ready: 0 };
    active.forEach(function (o) { counts[o.status] = (counts[o.status] || 0) + 1; });
    S.mount(statsEl, [
      h('span', null, [T('kt_working', { n: '' }), h('b', { text: String(active.length) })]),
      h('span', null, ['· ' + T('st_new') + ' ', h('b', { text: String(counts.new) })]),
      h('span', null, ['· ' + T('st_cooking') + ' ', h('b', { text: String(counts.cooking) })]),
      h('span', null, ['· ' + T('st_ready') + ' ', h('b', { text: String(counts.ready) })]),
      h('span', null, ['· ' + T('kt_tables', { n: '' }), h('b', { text: String(new Set(active.map(function (o) { return o.table; })).size) })])
    ]);
    S.mount(colsEl, COLS.map(function (c) {
      var list = active.filter(function (o) { return o.status === c.id; })
        .sort(function (a, b) { return a.born - b.born; });
      return h('div', { class: 'kt-col' }, [
        h('div', { class: 'kt-col__h' }, [h('span', { text: T('st_' + c.id) }), h('b', { text: String(list.length) })]),
        list.length ? h('div', null, list.map(function (o) { return ticket(o, c); })) : h('p', { class: 'kt-empty', text: T('kt_none') })
      ]);
    }));
    var onBoard = {};
    active.forEach(function (o) { onBoard[o.id] = true; });
    var served = st.orders.filter(function (o) { return o.status === 'served' && !onBoard[o.id]; })
      .sort(function (a, b) { return b.stageAt - a.stageAt; }).slice(0, 8);
    S.mount(servedEl, [
      h('h2', { text: T('kt_out') }),
      served.length ? h('ul', { tabindex: '0', 'aria-label': T('kt_out') }, served.map(function (o) {
        return h('li', null, [h('b', { text: '#' + o.no }), ' · ' + T('table_n', { n: o.table }) + ' · ' + S.clock(o.stageAt)]);
      })) : h('p', { class: 'kt-empty', text: T('kt_none_yet') })
    ]);
  }

  function tickClock() {
    clockEl.textContent = S.clock(Date.now());
    var nodes = document.querySelectorAll('.kt-time');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = S.elapsed(parseInt(nodes[i].getAttribute('data-ts'), 10));
    }
  }

  if (window.themeSwitch) document.getElementById('langSlot').appendChild(window.themeSwitch('kt-theme'));
  document.getElementById('langSlot').appendChild(window.langSwitch('kt-lang'));
  window.I18N.onChange(function () { render(); });
  document.title = 'The Smith · ' + T('kt_live');
  S.onChange(render);
  setInterval(tickClock, 1000);
  render();
  tickClock();
})();
