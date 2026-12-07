/* The table codes, on their own sheet. The admin writes the list and opens this
   window; nothing here talks to the network. */
(function () {
  'use strict';
  function T(k, v) { return window.I18N ? window.I18N.t(k, v) : k; }
  var grid = document.getElementById('grid');
  var data = null;
  try { data = JSON.parse(localStorage.getItem('smith.print') || 'null'); } catch (e) {}

  document.title = T('pr_title');
  document.getElementById('prTitle').textContent = T('pr_title');
  document.getElementById('back').textContent = T('pr_back');
  document.getElementById('go').textContent = T('ad_print');

  var tables = (data && data.tables) || [];
  document.getElementById('prCount').textContent = String(tables.length);
  if (!tables.length) {
    var none = document.createElement('p');
    none.className = 'pr-none';
    none.textContent = T('pr_none');
    grid.parentNode.insertBefore(none, grid);
    document.getElementById('go').hidden = true;
  }

  tables.forEach(function (t) {
    var box = document.createElement('div');
    box.className = 'pr-card';
    var name = document.createElement('b');
    name.textContent = T('table_n', { n: t.n });
    var canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 300;
    canvas.setAttribute('aria-label', T('table_n', { n: t.n }));
    var hint = document.createElement('small');
    hint.textContent = T('pr_scan');
    box.appendChild(name);
    box.appendChild(canvas);
    box.appendChild(hint);
    grid.appendChild(box);
    try { window.SmithQR.draw(canvas, t.url, 300); } catch (e) { if (window.console) console.error(e); }
  });

  document.getElementById('go').addEventListener('click', function () { window.print(); });
  document.getElementById('back').addEventListener('click', function () { window.close(); });
})();
