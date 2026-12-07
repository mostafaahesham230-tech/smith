/* The one staff door: sign in once, and the account's role decides the screen.
   Kitchen accounts land on the kitchen, owner accounts on the admin panel, and
   an account with no staff row goes back to this form with a plain line. */
(function () {
  'use strict';
  var S = window.Smith, h = S.h;
  function T(k, v) { return window.I18N.t(k, v); }
  var view = document.getElementById('view');
  var st = { busy: false, err: '', email: '' };

  var q = (location.search || '').replace(/^\?/, '');
  if (/(^|&)e=role(&|$)/.test(q)) st.err = 'ad_no_access';
  if (/(^|&)e=out(&|$)/.test(q)) st.err = '';

  function submit(e) {
    if (e) e.preventDefault();
    var em = document.getElementById('st_email');
    var pw = document.getElementById('st_pass');
    if (!em || !pw || st.busy) return;
    st.email = em.value.trim();
    st.busy = true; st.err = '';
    render();
    S.signIn(st.email, pw.value).then(function () {
      return S.myRole();
    }).then(function (role) {
      st.busy = false;
      if (role === 'owner') { location.replace('admin.html'); return; }
      if (role === 'kitchen') { location.replace('kitchen.html'); return; }
      /* signed in but nobody: do not leave a session behind */
      S.signOut();
      st.err = 'ad_no_access';
      render();
    }).catch(function (err) {
      st.busy = false;
      st.err = (err && (err.status === 400 || err.status === 401 || err.status === 403)) ? 'ad_signin_bad' : 'ad_signin_net';
      render();
    });
  }

  function render() {
    var f = h('form', { class: 'ad-sign', onsubmit: submit }, [
      h('div', { class: 'bk-field' }, [
        h('label', { for: 'st_email', text: T('ad_email') }),
        h('input', { id: 'st_email', type: 'email', autocomplete: 'username', inputmode: 'email', required: true, value: st.email || '' })
      ]),
      h('div', { class: 'bk-field' }, [
        h('label', { for: 'st_pass', text: T('ad_pass') }),
        h('input', { id: 'st_pass', type: 'password', autocomplete: 'current-password', required: true })
      ]),
      st.err ? h('p', { class: 'ad-err', text: T(st.err) }) : null,
      h('button', { type: 'submit', class: 'btn btn--red btn--full', disabled: st.busy ? true : null }, [st.busy ? T('ad_signin_wait') : T('ad_signin_btn')])
    ]);
    S.mount(view, [
      h('div', { class: 'ad-card rise ad-door' }, [
        h('div', { class: 'ad-card__h' }, [
          h('h2', { text: T('ad_signin_t') }),
          h('span', { class: 'muted', text: T('brand_sub') })
        ]),
        h('p', { class: 'ad-note', text: T('ad_signin_s_staff') }),
        f
      ])
    ]);
  }

  document.title = 'The Smith · ' + T('ad_signin_t');
  if (window.themeSwitch) {
    var slot = document.getElementById('langSlot');
    if (slot) { slot.appendChild(window.themeSwitch('st-theme')); slot.appendChild(window.langSwitch('st-lang')); }
  }
  window.I18N.onChange(render);
  /* already signed in: the role decides, no second press */
  if (S.apiSupa() && S.staff()) {
    S.myRole().then(function (role) {
      if (role === 'owner') location.replace('admin.html');
      else if (role === 'kitchen') location.replace('kitchen.html');
      else { S.signOut(); st.err = 'ad_no_access'; render(); }
    }).catch(function () { render(); });
  } else {
    render();
  }
})();
