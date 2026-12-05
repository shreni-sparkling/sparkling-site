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
