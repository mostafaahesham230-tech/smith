/* Kitchen display: live tickets, three columns, tap to move. */
(function () {
  'use strict';
  var S = window.Smith, h = S.h;
  var colsEl = document.getElementById('cols');
  var statsEl = document.getElementById('stats');
  var servedEl = document.getElementById('served');
  var clockEl = document.getElementById('clock');

  var COLS = [
    { id: 'new', ar: 'جديد', next: 'cooking', go: 'ابدأ التحضير' },
    { id: 'cooking', ar: 'بيتحضر', next: 'ready', go: 'جاهز' },
    { id: 'ready', ar: 'جاهز', next: 'served', go: 'اتقدّم' }
  ];

  function ticket(o, col) {
    var mins = (Date.now() - o.born) / 60000;
    var late = mins > 10 && o.status !== 'ready';
    var items = h('ul', { class: 'kt-tk__items' }, o.items.map(function (l) {
      return h('li', null, [
        h('b', { text: l.q + '×' }),
        h('span', { text: l.ar + (l.opts && l.opts.length ? ' · ' + l.opts.map(function (x) { return x.ar; }).join(' · ') : '') })
      ]);
    }));
    return h('button', {
      type: 'button', class: 'kt-tk' + (late ? ' is-late' : ''),
      'aria-label': 'طلب ' + o.no + ' ترابيزة ' + o.table + '، ' + col.go,
      onclick: function () { S.setStatus(o.id, col.next); }
    }, [
      h('div', { class: 'kt-tk__top' }, [
        h('span', { class: 'kt-tk__tbl', text: 'ترابيزة ' + o.table }),
        h('span', { class: 'kt-tk__no', text: '#' + o.no })
      ]),
      items,
      o.note ? h('div', { class: 'kt-tk__note', text: o.note }) : null,
      h('div', { class: 'kt-tk__foot' }, [
        h('span', { class: 'kt-time', 'data-ts': String(o.born), text: S.elapsed(o.born) }),
        h('span', { class: 'kt-tk__go', text: col.go + ' ←' })
      ])
    ]);
  }

  function render() {
    var st = S.load();
    var active = st.orders.filter(function (o) { return o.status === 'new' || o.status === 'cooking' || o.status === 'ready'; });
    var counts = { new: 0, cooking: 0, ready: 0 };
    active.forEach(function (o) { counts[o.status] = (counts[o.status] || 0) + 1; });
    S.mount(statsEl, [
      h('span', null, ['شغال دلوقتي: ', h('b', { text: String(active.length) })]),
      h('span', null, ['· جديد ', h('b', { text: String(counts.new) })]),
      h('span', null, ['· بيتحضر ', h('b', { text: String(counts.cooking) })]),
      h('span', null, ['· جاهز ', h('b', { text: String(counts.ready) })]),
      h('span', null, ['· الترابيزات ', h('b', { text: String(new Set(active.map(function (o) { return o.table; })).size) })])
    ]);
    S.mount(colsEl, COLS.map(function (c) {
      var list = active.filter(function (o) { return o.status === c.id; })
        .sort(function (a, b) { return a.born - b.born; });
      return h('div', { class: 'kt-col' }, [
        h('div', { class: 'kt-col__h' }, [h('span', { text: c.ar }), h('b', { text: String(list.length) })]),
        list.length ? h('div', null, list.map(function (o) { return ticket(o, c); })) : h('p', { class: 'kt-empty', text: 'مفيش طلبات هنا' })
      ]);
    }));
    var served = st.orders.filter(function (o) { return o.status === 'served'; })
      .sort(function (a, b) { return b.stageAt - a.stageAt; }).slice(0, 8);
    S.mount(servedEl, [
      h('h2', { text: 'آخر الطلبات اللي خرجت' }),
      served.length ? h('ul', null, served.map(function (o) {
        return h('li', null, [h('b', { text: '#' + o.no }), ' · ترابيزة ' + o.table + ' · ' + S.clock(o.stageAt)]);
      })) : h('p', { class: 'kt-empty', text: 'لسه مفيش' })
    ]);
  }

  function tickClock() {
    clockEl.textContent = S.clock(Date.now());
    var nodes = document.querySelectorAll('.kt-time');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = S.elapsed(parseInt(nodes[i].getAttribute('data-ts'), 10));
    }
  }

  S.onChange(render);
  setInterval(tickClock, 1000);
  render();
  tickClock();
})();
