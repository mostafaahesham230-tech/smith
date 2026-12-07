/* Booking API client. When window.SMITH_API is set and answers, bookings go to the
   server and the admin reads them from there. When it is empty or unreachable, the
   site falls back to the on-device store so the static demo still works end to end. */
(function () {
  'use strict';
  var base = String(window.SMITH_API || '').replace(/\/+$/, '');
  var state = { ready: false, online: false };

  function url(path) { return base + path; }
  function json(res) {
    if (!res.ok) throw new Error('http ' + res.status);
    return res.json();
  }
  function headers() {
    var h = { 'Content-Type': 'application/json' };
    if (window.SMITH_STAFF_KEY) h['X-Staff-Key'] = window.SMITH_STAFF_KEY;
    return h;
  }

  function ping() {
    if (!base) return Promise.resolve(false);
    return fetch(url('/health'), { method: 'GET', mode: 'cors' })
      .then(function (r) { state.online = r.ok; return state.online; })
      .catch(function () { state.online = false; return false; });
  }

  function list() {
    if (!base) return Promise.reject(new Error('no api'));
    return fetch(url('/reservations'), { headers: headers(), mode: 'cors' }).then(json);
  }
  function add(rec) {
    if (!base) return Promise.reject(new Error('no api'));
    return fetch(url('/reservations'), { method: 'POST', headers: headers(), mode: 'cors', body: JSON.stringify(rec) }).then(json);
  }
  function setStatus(id, status) {
    if (!base) return Promise.reject(new Error('no api'));
    return fetch(url('/reservations/' + encodeURIComponent(id)), { method: 'PATCH', headers: headers(), mode: 'cors', body: JSON.stringify({ status: status }) }).then(json);
  }

  window.SmithAPI = {
    configured: !!base, base: base,
    ready: function () { return state.online; },
    ping: ping, list: list, add: add, setStatus: setStatus
  };
  ping();
})();
