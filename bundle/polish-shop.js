/* Shop polish layer: one way into a stone (its own page), no row expander, steady scroll position. Presentation only. */
(function () {
  if (window.__sjPolishShop) return; window.__sjPolishShop = 1;
  var DA = function () { return window.__sjApp; }, GA = function () { return window.__sjGemApp; };
  var inside = false;
  var wrap = function (app, k) {
    if (!app || app.__polWrapped || !app.openDetail) return; app.__polWrapped = 1;
    var orig = app.openDetail.bind(app);
    app.openDetail = function (id) {
      if (document.body.classList.contains('sjPDPon') || inside || !window.__sjOpenPage) return orig(id);
      inside = true; try { var ok = window.__sjOpenPage(k, id); if (!ok) orig(id); } finally { inside = false; }
    };
  };
  /* keep the list exactly where it was: remember scroll when a stone opens, restore when it closes */
  var saved = null, lastOn = false, hi = null;
  var idOf = function () { var m = /^#\/(diamond|gemstone)\/(.+)$/i.exec(location.hash || ''); return m ? decodeURIComponent(m[2]) : ''; };
  var watch = function () {
    var on = document.body.classList.contains('sjPDPon');
    if (on && !lastOn) { if (!saved) saved = { y: window.__polY != null ? window.__polY : window.scrollY, id: idOf() }; }
    if (!on && lastOn && saved) {
      var s = saved; saved = null; var n = 0;
      var fix = function () { try { window.scrollTo(0, s.y); } catch (e) {} if (Math.abs(window.scrollY - s.y) > 2 && n++ < 12) setTimeout(fix, 80); else flash(s.id); };
      fix();
    }
    lastOn = on;
  };
  var flash = function (id) {
    if (!id) return; var el = [].slice.call(document.querySelectorAll('[data-id],[role=row],.sjCard')).find(function (n) { return (n.getAttribute('data-id') === id) || ((n.getAttribute('role') === 'row') && (n.textContent || '').indexOf(id) >= 0 && !n.querySelector('[role=columnheader]')); });
    if (!el) return; el.classList.add('sjPolFlash'); setTimeout(function () { el.classList.remove('sjPolFlash'); }, 1800);
  };
  window.addEventListener('scroll', function () { if (!document.body.classList.contains('sjPDPon')) window.__polY = window.scrollY; }, { passive: true });
  /* the 360° / video link in a row or card opens the stone's own page on its video, never a separate tab */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var host = a.closest('[role=row],.sjCard'); if (!host || host.querySelector('[role=columnheader]')) return;
    if (!/360|video/i.test(a.textContent || '') && !/varnivideo|blissvideos|pkonline|video/i.test(a.href)) return;
    var cb = host.querySelector('[aria-label^="Select LG-"]'); var id = host.getAttribute('data-id') || (cb ? cb.getAttribute('aria-label').replace('Select ', '') : ''); if (!id) { var m = /(LG-\d{3,})/.exec(host.textContent || ''); id = m ? m[1] : ''; }
    var app = DA(); if (!id || !app || !window.__sjOpenPage) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (window.__polY == null) window.__polY = window.scrollY;
    window.__sjOpenPage('d', id); setTimeout(function () { try { app.setState({ dMedia: true }); } catch (x) {} }, 120);
  }, true);
  var css = document.createElement('style'); css.id = 'sjPolishShopCss'; css.textContent = [
    '.sjPolFlash,.sjPolFlash>*{animation:sjPolFl 1.8s ease-out}@keyframes sjPolFl{0%,35%{background:#E4E5E6;box-shadow:inset 0 0 0 2px #6d497e}100%{background:transparent;box-shadow:none}}',
    'button[data-v="details"],.sjRdBtn,.sjRd{display:none!important}'
  ].join('\n'); document.head.appendChild(css);
  setInterval(function () {
    wrap(DA(), 'd'); wrap(GA(), 'g'); watch();
    try { if (window.__sjRowDet) window.__sjRowDet(false); } catch (e) {}
    [].forEach.call(document.querySelectorAll('.sjRd,.sjRdBtn,button[data-v="details"]'), function (n) { n.remove(); });
    try { var a = DA(); if (a && a.state && a.state.view === 'details') a.setState({ view: 'list' }); } catch (e) {}
  }, 250);
})();
