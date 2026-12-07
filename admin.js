/* Admin: orders, menu editor, staff and roles, tables and QR, statistics, settings. */
(function () {
  'use strict';
  var S = window.Smith, h = S.h, s = S.s;
  var view = document.getElementById('view');
  var tabsEl = document.getElementById('tabs');
  var ui = { filter: 'all', q: '', cat: null };

  var TABS = [
    ['orders', 'الطلبات'], ['menu', 'المنيو'], ['staff', 'الموظفين'],
    ['tables', 'الترابيزات'], ['stats', 'الإحصائيات'], ['settings', 'الإعدادات']
  ];
  var PERMS = { orders: 'الطلبات', menu: 'المنيو', staff: 'الموظفين', tables: 'الترابيزات', stats: 'الإحصائيات', settings: 'الإعدادات' };

  function tab() {
    var t = location.hash.replace(/^#\/?/, '');
    return TABS.some(function (x) { return x[0] === t; }) ? t : 'orders';
  }
  function renderTabs() {
    var cur = tab();
    S.mount(tabsEl, TABS.map(function (t) {
      return h('button', {
        type: 'button', class: 'ad-tab' + (t[0] === cur ? ' is-on' : ''), onclick: function () { location.hash = '#/' + t[0]; }
      }, [t[1]]);
    }));
  }

  /* ---------- small UI helpers ---------- */
  function field(label, input, hint) {
    return h('label', { class: 'ad-field' }, [h('span', { text: label }), input, hint ? h('small', { class: 'ad-note', text: hint }) : null]);
  }
  function inp(value, type, attrs) {
    return h('input', Object.assign({ class: 'ad-input', type: type || 'text', value: value == null ? '' : String(value) }, attrs || {}));
  }
  function sel(options, value, attrs) {
    var el = h('select', Object.assign({ class: 'ad-select' }, attrs || {}),
      options.map(function (o) { return h('option', { value: o[0], selected: String(o[0]) === String(value) }, [o[1]]); }));
    return el;
  }
  function modal(title, kids, actions) {
    var box = h('div', { class: 'ad-modal__in' }, [
      h('div', { class: 'ad-card__h' }, [
        h('h2', { text: title }),
        h('button', { type: 'button', class: 'cu-sheet__x', 'aria-label': 'قفل', onclick: close }, ['×'])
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
  function statusPill(st) { return h('span', { class: 'pill pill--' + st, text: S.STATUS[st] }); }

  /* ================= orders ================= */
  function todayStart() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }

  function ordersView(st) {
    var t0 = todayStart();
    var today = st.orders.filter(function (o) { return o.born >= t0 && o.status !== 'canceled'; });
    var open = st.orders.filter(function (o) { return o.status === 'new' || o.status === 'cooking' || o.status === 'ready'; });
    var revenue = today.reduce(function (a, o) { return a + o.total; }, 0);
    var avg = today.length ? Math.round(revenue / today.length) : 0;

    var kpis = h('div', { class: 'ad-kpis' }, [
      kpi(String(open.length), 'طلب شغال'),
      kpi(String(today.length), 'طلب النهاردة'),
      kpi(S.money(revenue), 'إيراد النهاردة'),
      kpi(S.money(avg), 'متوسط الفاتورة')
    ]);

    var filters = [['all', 'الكل'], ['new', 'جديد'], ['cooking', 'بيتحضر'], ['ready', 'جاهز'], ['served', 'اتقدّم'], ['canceled', 'ملغي']];
    var chips = h('div', { class: 'ad-listbar' }, filters.map(function (f) {
      return h('button', {
        type: 'button', class: 'cu-cat' + (ui.filter === f[0] ? ' is-on' : ''),
        onclick: function () { ui.filter = f[0]; render(); }
      }, [f[1]]);
    }));
    var search = h('div', { class: 'cu-search' }, [
      h('input', {
        type: 'search', placeholder: 'دوّر برقم الطلب أو الترابيزة', value: ui.q,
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
        h('button', {
          type: 'button', class: 'ad-row__main', style: null,
          onclick: function () { openOrder(st, o); }
        }, [
          h('b', { text: '#' + o.no + ' · ترابيزة ' + o.table }),
          h('small', { text: S.dayLabel(o.born) + ' · ' + o.items.length + ' صنف · ' + S.money(o.total) })
        ]),
        statusPill(o.status),
        h('div', { class: 'ad-row__act' }, [
          next ? h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: function () { S.setStatus(o.id, next); } }, [S.STATUS[next]]) : null,
          (o.status !== 'canceled' && o.status !== 'served') ? h('button', { type: 'button', class: 'btn btn--sm btn--danger', onclick: function () { S.setStatus(o.id, 'canceled'); } }, ['إلغاء']) : null
        ])
      ]);
    });

    return [
      kpis,
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: 'الطلبات' }), h('span', { class: 'muted', text: list.length + ' طلب' })]),
        chips, search,
        rows.length ? h('div', null, rows) : h('p', { class: 'muted', text: 'مفيش طلبات بالفلتر ده.' })
      ])
    ];
  }

  function kpi(n, l) { return h('div', { class: 'ad-kpi' }, [h('div', { class: 'ad-kpi__n', text: n }), h('div', { class: 'ad-kpi__l', text: l })]); }

  function openOrder(st, o) {
    var rows = o.items.map(function (l) {
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: l.q + '× ' + l.ar }),
          l.opts && l.opts.length ? h('small', { text: l.opts.map(function (x) { return x.ar; }).join(' · ') }) : null
        ]),
        h('span', { text: S.money((l.price + (l.opts || []).reduce(function (a, x) { return a + x.price; }, 0)) * l.q) })
      ]);
    });
    var moves = o.moves.map(function (m) {
      return h('div', { class: 'ad-row' }, [h('span', { class: 'muted', text: S.STATUS[m.s] || m.s }), h('span', { class: 'muted', text: S.dayLabel(m.at) })]);
    });
    var nextMap = { new: 'cooking', cooking: 'ready', ready: 'served' };
    var actions = [];
    if (nextMap[o.status]) actions.push(h('button', { type: 'button', class: 'btn btn--red btn--sm', onclick: function () { S.setStatus(o.id, nextMap[o.status]); m.close(); } }, ['انقله لـ' + S.STATUS[nextMap[o.status]]]));
    if (o.status !== 'canceled') actions.push(h('button', { type: 'button', class: 'btn btn--sm btn--danger', onclick: function () { S.setStatus(o.id, 'canceled'); m.close(); } }, ['إلغاء الطلب']));
    actions.push(h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { m.close(); } }, ['قفل']));
    var m = modal('طلب #' + o.no + ' · ترابيزة ' + o.table, [
      h('p', { class: 'muted', text: S.dayLabel(o.born) + ' · ' + S.STATUS[o.status] }),
      h('div', null, rows),
      o.note ? h('p', { class: 'kt-tk__note', text: 'ملاحظة: ' + o.note }) : null,
      h('div', { class: 'cu-tot' }, [
        h('div', { class: 'cu-tot__r' }, [h('span', { text: 'المجموع' }), h('span', { text: S.money(o.subtotal) })]),
        h('div', { class: 'cu-tot__r' }, [h('span', { text: 'خدمة' }), h('span', { text: S.money(o.service) })]),
        h('div', { class: 'cu-tot__r' }, [h('span', { text: 'ضريبة' }), h('span', { text: S.money(o.tax) })]),
        h('div', { class: 'cu-tot__r cu-tot__r--sum' }, [h('span', { text: 'الإجمالي' }), h('span', { text: S.money(o.total) })])
      ]),
      h('h3', { class: 'h3', text: 'الحركة' }),
      h('div', null, moves)
    ], actions);
  }

  /* ================= menu editor ================= */
  function menuView(st) {
    var cat = ui.cat && S.cat(st, ui.cat) ? ui.cat : (st.menu.cats[0] ? st.menu.cats[0].id : null);
    ui.cat = cat;
    var chips = h('div', { class: 'ad-listbar' }, st.menu.cats.map(function (c) {
      return h('button', {
        type: 'button', class: 'cu-cat' + (c.id === cat ? ' is-on' : ''),
        onclick: function () { ui.cat = c.id; render(); }
      }, [c.ar]);
    }));
    var items = st.menu.items.filter(function (i) { return i.cat === cat; });
    var rows = items.map(function (it) {
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: it.ar }),
          h('small', { text: (it.en || '—') + ' · ' + (it.from ? 'من ' : '') + S.money(it.price) + (it.avail === false ? ' · مش متاح' : '') })
        ]),
        h('div', { class: 'ad-row__act' }, [
          h('button', {
            type: 'button', class: 'btn btn--sm btn--ghost',
            onclick: function () { S.write(function (x) { var i2 = S.item(x, it.id); i2.avail = i2.avail === false; }); }
          }, [it.avail === false ? 'رجّعه' : 'وقفه']),
          h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { editItem(st, it); } }, ['تعديل']),
          h('button', { type: 'button', class: 'btn btn--sm btn--danger', onclick: function () { removeItem(it); } }, ['حذف'])
        ])
      ]);
    });
    return [
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [
          h('h2', { text: 'المنيو' }),
          h('div', { class: 'ad-row__act' }, [
            h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { addCat(); } }, ['+ قسم']),
            h('button', { type: 'button', class: 'btn btn--sm btn--red', onclick: function () { editItem(st, null); } }, ['+ صنف'])
          ])
        ]),
        chips,
        rows.length ? h('div', null, rows) : h('p', { class: 'muted', text: 'القسم ده فاضي. ضيف صنف.' }),
        h('p', { class: 'ad-note', text: 'أي تعديل هنا بيظهر في منيو العميل على طول. الأسعار بالجنيه.' })
      ]),
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: 'أقسام المنيو' })]),
        h('div', null, st.menu.cats.map(function (c) {
          var n = st.menu.items.filter(function (i) { return i.cat === c.id; }).length;
          return h('div', { class: 'ad-row' }, [
            h('div', { class: 'ad-row__main' }, [h('b', { text: c.ar }), h('small', { text: (c.en || '') + ' · ' + n + ' صنف' })]),
            h('div', { class: 'ad-row__act' }, [
              h('button', { type: 'button', class: 'btn btn--sm btn--ghost', onclick: function () { editCat(c); } }, ['تعديل']),
              h('button', { type: 'button', class: 'btn btn--sm btn--danger', onclick: function () { removeCat(c); } }, ['حذف'])
            ])
          ]);
        }))
      ])
    ];
  }

  function addCat() {
    var ar = inp('', 'text', { placeholder: 'اسم القسم بالعربي' });
    var en = inp('', 'text', { placeholder: 'English' });
    var m = modal('قسم جديد', [field('الاسم', ar), field('English', en)], [
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          if (!ar.value.trim()) return;
          S.write(function (st) { st.menu.cats.push({ id: S.uid('c'), ar: ar.value.trim(), en: en.value.trim() }); });
          m.close();
        }
      }, ['ضيف'])
    ]);
  }
  function editCat(c) {
    var ar = inp(c.ar);
    var en = inp(c.en || '');
    var m = modal('تعديل قسم', [field('الاسم', ar), field('English', en)], [
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          S.write(function (st) { var c2 = S.cat(st, c.id); if (c2) { c2.ar = ar.value.trim() || c2.ar; c2.en = en.value.trim(); } });
          m.close();
        }
      }, ['حفظ'])
    ]);
  }
  function removeCat(c) {
    var n = S.load().menu.items.filter(function (i) { return i.cat === c.id; }).length;
    if (n && !window.confirm('القسم فيه ' + n + ' صنف. تحذفهم كلهم؟')) return;
    S.write(function (st) {
      st.menu.cats = st.menu.cats.filter(function (x) { return x.id !== c.id; });
      st.menu.items = st.menu.items.filter(function (i) { return i.cat !== c.id; });
    });
  }
  function removeItem(it) {
    if (!window.confirm('تحذف "' + it.ar + '"؟')) return;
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
    var ar = inp(it ? it.ar : '', 'text', { placeholder: 'اسم الصنف' });
    var en = inp(it ? it.en || '' : '');
    var desc = inp(it ? it.desc || '' : '');
    var price = inp(it ? it.price : '', 'number', { min: '0', step: '5' });
    var cat = sel(st.menu.cats.map(function (c) { return [c.id, c.ar]; }), it ? it.cat : ui.cat);
    var avail = h('input', { type: 'checkbox', checked: !it || it.avail !== false });
    var from = h('input', { type: 'checkbox', checked: !!(it && it.from) });
    var opts = h('textarea', { class: 'cu-note', rows: '6', placeholder: 'اسم المجموعة|أقصى اختيار\n  اختيار|سعر' });
    opts.value = it ? optsToText(it.opts) : '';
    var m = modal(isNew ? 'صنف جديد' : 'تعديل صنف', [
      field('الاسم بالعربي', ar),
      field('الاسم بالإنجليزي', en),
      field('الوصف', desc),
      h('div', { class: 'ad-grid2' }, [field('السعر', price), field('القسم', cat)]),
      h('label', { class: 'cu-opt__r' }, [avail, h('span', { text: 'متاح في المنيو' })]),
      h('label', { class: 'cu-opt__r' }, [from, h('span', { text: 'السعر "من" (بيبدأ من)' })]),
      field('إضافات (اختياري)', opts, 'كل مجموعة في سطر "الاسم|أقصى عدد"، وتحتها الاختيارات بمسافة قبلها "الاسم|السعر".')
    ], [
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          var p = parseInt(price.value, 10);
          if (!ar.value.trim() || isNaN(p)) { window.alert('الاسم والسعر مطلوبين.'); return; }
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
      }, [isNew ? 'ضيف' : 'حفظ'])
    ]);
  }

  /* ================= staff ================= */
  function staffView(st) {
    var roles = st.roles;
    var rows = st.staff.map(function (p) {
      var roleSel = sel(roles.map(function (r) { return [r.id, r.ar]; }), p.role);
      roleSel.addEventListener('change', function () {
        S.write(function (x) { var p2 = x.staff.filter(function (y) { return y.id === p.id; })[0]; if (p2) p2.role = roleSel.value; });
      });
      var active = h('input', { type: 'checkbox', checked: p.active !== false });
      active.addEventListener('change', function () {
        S.write(function (x) { var p2 = x.staff.filter(function (y) { return y.id === p.id; })[0]; if (p2) p2.active = active.checked; });
      });
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [h('b', { text: p.name }), h('small', { text: S.ROLE[p.role] || p.role })]),
        roleSel,
        h('label', { class: 'pill' }, [active, ' شغال']),
        h('button', {
          type: 'button', class: 'btn btn--sm btn--danger', onclick: function () {
            if (!window.confirm('تحذف ' + p.name + '؟')) return;
            S.write(function (x) { x.staff = x.staff.filter(function (y) { return y.id !== p.id; }); });
          }
        }, ['حذف'])
      ]);
    });
    var name = inp('', 'text', { placeholder: 'اسم الموظف' });
    var role = sel(roles.map(function (r) { return [r.id, r.ar]; }), 'waiter');
    var addCard = h('div', { class: 'ad-card' }, [
      h('div', { class: 'ad-card__h' }, [h('h2', { text: 'ضيف موظف' })]),
      h('div', { class: 'ad-grid2' }, [field('الاسم', name), field('الدور', role)]),
      h('button', {
        type: 'button', class: 'btn btn--red btn--sm', onclick: function () {
          if (!name.value.trim()) return;
          S.write(function (x) { x.staff.push({ id: S.uid('st'), name: name.value.trim(), role: role.value, active: true }); });
        }
      }, ['ضيف'])
    ]);
    var roleCard = h('div', { class: 'ad-card' }, [
      h('div', { class: 'ad-card__h' }, [h('h2', { text: 'الأدوار والصلاحيات' })]),
      h('div', null, roles.map(function (r) {
        return h('div', { class: 'ad-row' }, [
          h('div', { class: 'ad-row__main' }, [h('b', { text: r.ar }), h('small', { text: st.staff.filter(function (p) { return p.role === r.id; }).length + ' موظف' })]),
          h('div', { class: 'ad-row__act' }, Object.keys(PERMS).map(function (k) {
            var cb = h('input', { type: 'checkbox', checked: r.perms.indexOf(k) >= 0 });
            cb.addEventListener('change', function () {
              S.write(function (x) {
                var r2 = x.roles.filter(function (y) { return y.id === r.id; })[0];
                if (!r2) return;
                if (cb.checked) { if (r2.perms.indexOf(k) < 0) r2.perms.push(k); }
                else r2.perms = r2.perms.filter(function (p) { return p !== k; });
              });
            });
            return h('label', { class: 'pill' }, [cb, ' ' + PERMS[k]]);
          }))
        ]);
      })),
      h('p', { class: 'ad-note', text: 'الصلاحيات هنا بتتخزن مع بيانات الموقع. في النسخة الحقيقية بتتقفل بحساب على السيرفر، لأن أي حاجة في المتصفح مفتوحة لصاحب الجهاز.' })
    ]);
    return [h('div', { class: 'ad-card' }, [
      h('div', { class: 'ad-card__h' }, [h('h2', { text: 'الموظفين' }), h('span', { class: 'muted', text: st.staff.length + ' موظف' })]),
      h('div', null, rows)
    ]), addCard, roleCard];
  }

  /* ================= tables + QR ================= */
  function appLink(n) {
    var url = new URL('app.html', location.href);
    url.search = '?t=' + n;
    return url.href;
  }
  function tablesView(st) {
    var busy = {};
    st.orders.forEach(function (o) {
      if (o.status === 'new' || o.status === 'cooking' || o.status === 'ready') busy[o.table] = true;
    });
    var grid = h('div', { class: 'ad-qrs' }, st.tables.slice().sort(function (a, b) { return a.n - b.n; }).map(function (t) {
      var canvas = h('canvas', { width: '200', height: '200', 'aria-label': 'كود ترابيزة ' + t.n });
      setTimeout(function () { try { window.SmithQR.draw(canvas, appLink(t.n), 300); } catch (e) { if (window.console) console.error(e); } }, 0);
      return h('div', { class: 'ad-qr' }, [
        h('b', { text: 'ترابيزة ' + t.n }),
        h('small', { text: (t.zone || '') + ' · ' + (t.seats || 2) + ' كراسي' + (busy[t.n] ? ' · فيها طلب' : '') }),
        canvas,
        h('div', { class: 'ad-row__act' }, [
          h('a', { class: 'btn btn--sm btn--ghost', href: appLink(t.n) }, ['افتح']),
          h('button', {
            type: 'button', class: 'btn btn--sm btn--ghost', onclick: function (e) {
              var btn = e.currentTarget;
              var done = function () { btn.textContent = 'اتنسخ'; setTimeout(function () { btn.textContent = 'لينك'; }, 1500); };
              try {
                navigator.clipboard.writeText(appLink(t.n)).then(done, function () { window.prompt('انسخ اللينك:', appLink(t.n)); });
              } catch (err) { window.prompt('انسخ اللينك:', appLink(t.n)); }
            }
          }, ['لينك']),
          h('button', {
            type: 'button', class: 'btn btn--sm btn--danger', onclick: function () {
              if (!window.confirm('تحذف ترابيزة ' + t.n + '؟')) return;
              S.write(function (x) { x.tables = x.tables.filter(function (y) { return y.n !== t.n; }); });
            }
          }, ['حذف'])
        ])
      ]);
    }));
    return [
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [
          h('h2', { text: 'الترابيزات والأكواد' }),
          h('button', {
            type: 'button', class: 'btn btn--sm btn--red', onclick: function () {
              S.write(function (x) {
                var n = 1;
                x.tables.forEach(function (t) { n = Math.max(n, t.n + 1); });
                var col = (x.tables.length % 4), row = Math.floor(x.tables.length / 4);
                x.tables.push({ n: n, x: 50 + col * 60, y: 60 + row * 55, r: 18, zone: 'صالة', seats: 4 });
              });
            }
          }, ['+ ترابيزة'])
        ]),
        h('p', { class: 'muted', text: 'كل كود بيفتح منيو الترابيزة على موبايل العميل. اطبعهم وحطهم على الترابيزات.' }),
        grid,
        h('p', { class: 'ad-note', text: 'الأكواد بتتولد هنا في الصفحة من غير أي خدمة خارجية، ومربوطة بلينك الموقع اللي هو مفتوح منه. لو الموقع اتنقل على دومين تاني، الأكواد بتتولد من جديد لوحدها.' })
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

    /* last 7 days */
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(t0 - i * 86400000);
      var a = d.getTime(), b = a + 86400000;
      var list = st.orders.filter(function (o) { return o.born >= a && o.born < b && o.status !== 'canceled'; });
      days.push({ d: d, n: list.length, rev: list.reduce(function (x, o) { return x + o.total; }, 0) });
    }
    var maxN = Math.max.apply(null, days.map(function (x) { return x.n; })) || 1;
    var chart = s('svg', { class: 'ad-chart', viewBox: '0 0 320 140', role: 'img', 'aria-label': 'عدد الطلبات في آخر 7 أيام' });
    chart.appendChild(s('line', { x1: 0, y1: 110, x2: 320, y2: 110, stroke: '#30221F', 'stroke-width': 1.5 }));
    var names = ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];
    days.forEach(function (x, idx) {
      var bw = 26, gap = (320 - bw * 7) / 7, bx = gap / 2 + idx * (bw + gap);
      var bh = Math.max(2, (x.n / maxN) * 88);
      chart.appendChild(s('rect', { x: bx, y: 110 - bh, width: bw, height: bh, rx: 3, fill: idx === 6 ? '#ED1B26' : '#AE4128' }));
      chart.appendChild(s('text', { x: bx + bw / 2, y: 104 - bh, 'text-anchor': 'middle', 'font-size': 10, fill: '#4B3A33' }, [String(x.n)]));
      chart.appendChild(s('text', { x: bx + bw / 2, y: 124, 'text-anchor': 'middle', 'font-size': 9, fill: '#4B3A33' }, [names[x.d.getDay()]]));
    });

    /* top items */
    var tally = {};
    st.orders.forEach(function (o) {
      if (o.status === 'canceled') return;
      o.items.forEach(function (l) { tally[l.ar] = (tally[l.ar] || 0) + l.q; });
    });
    var top = Object.keys(tally).map(function (k) { return [k, tally[k]]; })
      .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
    var topMax = top.length ? top[0][1] : 1;
    var topList = top.map(function (t) {
      return h('div', { class: 'ad-row' }, [
        h('div', { class: 'ad-row__main' }, [
          h('b', { text: t[0] }),
          h('div', { class: 'ad-barwrap' }, [
            h('div', { class: 'ad-barfill', style: null, 'data-w': String(Math.round(t[1] / topMax * 100)) })
          ])
        ]),
        h('span', { class: 'pill', text: t[1] + ' طلب' })
      ]);
    });
    /* hour histogram */
    var hours = [];
    for (var hh = 8; hh <= 23; hh++) {
      hours.push({ h: hh, n: today.filter(function (o) { var d2 = new Date(o.born); return d2.getHours() === hh; }).length });
    }
    var hMax = Math.max.apply(null, hours.map(function (x) { return x.n; })) || 1;
    var hchart = s('svg', { class: 'ad-chart', viewBox: '0 0 320 110', role: 'img', 'aria-label': 'الطلبات بالساعة النهاردة' });
    hours.forEach(function (x, idx) {
      var bw2 = 14, gap2 = (320 - bw2 * hours.length) / hours.length;
      var bx2 = gap2 / 2 + idx * (bw2 + gap2);
      var bh2 = Math.max(1, (x.n / hMax) * 76);
      hchart.appendChild(s('rect', { x: bx2, y: 86 - bh2, width: bw2, height: bh2, rx: 2, fill: x.n ? '#ED1B26' : '#E7E1D4' }));
      if (idx % 2 === 0) hchart.appendChild(s('text', { x: bx2 + bw2 / 2, y: 100, 'text-anchor': 'middle', 'font-size': 8, fill: '#4B3A33' }, [String(x.h)]));
    });

    return [
      h('div', { class: 'ad-kpis' }, [
        kpi(String(today.length), 'طلب النهاردة'),
        kpi(S.money(revenue), 'إيراد النهاردة'),
        kpi(S.money(avg), 'متوسط الفاتورة'),
        kpi(String(open.length), 'شغال دلوقتي')
      ]),
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: 'آخر ٧ أيام' }), h('span', { class: 'muted', text: 'عدد الطلبات' })]),
        chart,
        h('p', { class: 'ad-note', text: 'أعلى يوم: ' + days.slice().sort(function (a, b) { return b.n - a.n; })[0].n + ' طلب.' })
      ]),
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: 'النهاردة بالساعة' })]),
        hchart
      ]),
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: 'أشهر الأصناف' })]),
        h('div', null, topList)
      ])
    ];
  }

  /* ================= settings ================= */
  function settingsView(st) {
    var svc = inp(st.settings.service, 'number', { min: '0', max: '30' });
    var tax = inp(st.settings.tax, 'number', { min: '0', max: '30' });
    var auto = h('input', { type: 'checkbox', checked: !!st.settings.autoKitchen });
    var dNew = inp(st.settings.dwellNew, 'number', { min: '5' });
    var dCook = inp(st.settings.dwellCook, 'number', { min: '5' });
    var dReady = inp(st.settings.dwellReady, 'number', { min: '5' });
    return [
      h('div', { class: 'ad-warn' }, ['اللوحة دي مفتوحة من غير تسجيل دخول، لأن الموقع كله شغال في المتصفح من غير سيرفر. في النسخة الحقيقية بتتقفل بحساب وصلاحيات.']),
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: 'الحساب' })]),
        h('div', { class: 'ad-grid2' }, [field('الخدمة %', svc), field('الضريبة %', tax)]),
        h('label', { class: 'cu-opt__r' }, [auto, h('span', { text: 'المطبخ يحرّك الطلبات لوحده (ديمو)' })]),
        h('div', { class: 'ad-grid2' }, [
          field('ثواني "جديد"', dNew), field('ثواني "بيتحضر"', dCook), field('ثواني "جاهز"', dReady)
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
        }, ['حفظ'])
      ]),
      h('div', { class: 'ad-card' }, [
        h('div', { class: 'ad-card__h' }, [h('h2', { text: 'بيانات النسخة التجريبية' })]),
        h('p', { class: 'muted', text: 'كل الطلبات والمنيو والتعديلات محفوظة في المتصفح ده لوحده. مسحها بيرجّع بيانات الديمو.' }),
        h('button', {
          type: 'button', class: 'btn btn--sm btn--danger', onclick: function () {
            if (!window.confirm('تمسح كل الطلبات والتعديلات وترجع للديمو؟')) return;
            S.reset();
            render();
          }
        }, ['رجّع بيانات الديمو'])
      ])
    ];
  }

  /* ================= render ================= */
  function render() {
    var st = S.load();
    var t = tab();
    renderTabs();
    var kids;
    if (t === 'menu') kids = menuView(st);
    else if (t === 'staff') kids = staffView(st);
    else if (t === 'tables') kids = tablesView(st);
    else if (t === 'stats') kids = statsView(st);
    else if (t === 'settings') kids = settingsView(st);
    else kids = ordersView(st);
    S.mount(view, kids);
    /* progress bars in the top-items list */
    var bars = view.querySelectorAll('.ad-barfill');
    for (var i = 0; i < bars.length; i++) bars[i].style.width = bars[i].getAttribute('data-w') + '%';
  }

  window.addEventListener('hashchange', render);
  S.onChange(function () {
    var t = tab();
    if (t === 'tables' || t === 'menu') return; /* avoid re-drawing canvases and forms under the cursor */
    render();
  });
  if (!location.hash) history.replaceState(null, '', '#/orders');
  render();
})();
