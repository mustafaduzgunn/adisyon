/* Adisyon — ortak istemci betiği: tema, onay penceresi, bildirimler */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }

  /* ---------- Yardımcılar (sayfa betikleri de kullanır) ---------- */
  window.fmtMoney = function (n) {
    var parts = Number(n || 0).toFixed(2).split('.');
    return parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + parts[1] + ' \u20BA';
  };
  window.escapeHtml = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---------- Tema ---------- */
  var mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false };

  function syncControls() {
    $$('.seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === root.dataset.mode)); });
    $$('.swatch').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.accent === root.dataset.accent)); });
  }
  function applyTheme() {
    var mode = root.dataset.mode || 'auto';
    var dark = mode === 'dark' || (mode === 'auto' && mq.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0E1217' : '#F3F4F7');
    syncControls();
  }
  if (mq.addEventListener) mq.addEventListener('change', applyTheme);
  applyTheme();

  var pop = $('#theme-pop');
  function closePop() { if (pop) pop.hidden = true; }

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-theme-trigger]');
    if (trigger && pop) { pop.hidden = !pop.hidden; syncControls(); return; }

    var seg = e.target.closest('.seg-btn');
    if (seg) { root.dataset.mode = seg.dataset.mode; store('adisyon.mode', seg.dataset.mode); applyTheme(); return; }

    var sw = e.target.closest('.swatch');
    if (sw) { root.dataset.accent = sw.dataset.accent; store('adisyon.accent', sw.dataset.accent); syncControls(); return; }

    if (pop && !pop.hidden && !e.target.closest('#theme-pop')) closePop();

    /* şifre göster/gizle */
    var rv = e.target.closest('[data-reveal]');
    if (rv) {
      var input = rv.parentElement.querySelector('input');
      if (input) input.type = input.type === 'password' ? 'text' : 'password';
      return;
    }

    /* "tamamını doldur" düğmesi */
    var fill = e.target.closest('[data-fill]');
    if (fill) {
      var amount = fill.closest('form').querySelector('input[name="amount"]');
      if (amount) { amount.value = Number(fill.dataset.fill).toFixed(2); amount.focus(); }
      return;
    }

    /* toast kapat */
    var tc = e.target.closest('.toast-close');
    if (tc) dismissToast(tc.closest('.toast'));
  });

  /* ---------- Bildirimler ---------- */
  var stack = $('#toast-stack');
  var ICONS = {
    success: '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>',
    error: '<svg class="icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>'
  };
  var CLOSE = '<svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

  function dismissToast(el) {
    if (!el || el.classList.contains('leaving')) return;
    el.classList.add('leaving');
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 220);
  }
  function autoDismiss(el, ms) { setTimeout(function () { dismissToast(el); }, ms); }

  window.showToast = function (msg, type) {
    if (!stack) return;
    type = type === 'error' ? 'error' : 'success';
    var el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.setAttribute('role', 'status');
    el.innerHTML = ICONS[type] + '<span></span><button type="button" class="toast-close" aria-label="Kapat">' + CLOSE + '</button>';
    el.querySelector('span').textContent = msg;
    stack.appendChild(el);
    while (stack.children.length > 3) dismissToast(stack.firstElementChild);
    autoDismiss(el, type === 'error' ? 5500 : 2600);
  };
  $$('.toast').forEach(function (t) { autoDismiss(t, t.classList.contains('toast-error') ? 6000 : 3800); });

  /* ---------- Onay penceresi + form doğrulama ---------- */
  var modal = $('#confirm-modal');
  var pending = null;

  function openConfirm(form) {
    if (!modal) { HTMLFormElement.prototype.submit.call(form); return; }
    pending = form;
    $('#confirm-title').textContent = form.dataset.confirmTitle || 'Emin misiniz?';
    $('#confirm-text').textContent = form.dataset.confirm;
    var ok = $('#confirm-ok');
    ok.textContent = form.dataset.confirmOk || 'Onayla';
    ok.className = 'btn ' + (form.dataset.confirmTone === 'danger' ? 'btn-danger-solid' : 'btn-primary');
    modal.hidden = false;
    ok.focus();
  }
  function closeConfirm() { if (modal) modal.hidden = true; pending = null; }

  if (modal) {
    $('#confirm-ok').addEventListener('click', function () {
      var f = pending; closeConfirm();
      if (f) HTMLFormElement.prototype.submit.call(f);
    });
    $('#confirm-cancel').addEventListener('click', closeConfirm);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeConfirm(); });
  }

  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!(f instanceof HTMLFormElement)) return;

    var req = f.dataset.requireOne;
    if (req) {
      var ok = req.split(',').some(function (n) {
        var el = f.elements[n.trim()];
        return el && String(el.value).trim() !== '';
      });
      if (!ok) { e.preventDefault(); window.showToast(f.dataset.requireMsg || 'Lütfen alanları doldurun.', 'error'); return; }
    }
    if (f.dataset.confirm) { e.preventDefault(); openConfirm(f); }
  });

  /* değişen satırın "Kaydet" düğmesini vurgula */
  document.addEventListener('input', function (e) {
    var f = e.target.closest('form[data-dirty]');
    if (f) { var b = $('.save-btn', f); if (b) b.classList.add('is-dirty'); }
  });
  document.addEventListener('change', function (e) {
    var f = e.target.closest('form[data-dirty]');
    if (f) { var b = $('.save-btn', f); if (b) b.classList.add('is-dirty'); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closePop(); closeConfirm(); }
  });
})();
