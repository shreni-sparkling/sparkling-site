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
  /* the 360° / video link in a row or card opens the stone's own page on its video, never a separate tab */
  var onClick = function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var host = a.closest('[role=row],.sjCard'); if (!host || host.querySelector('[role=columnheader]')) return;
    if (!/360|video/i.test(a.textContent || '') && !/varnivideo|blissvideos|pkonline|video/i.test(a.href)) return;
    var cb = host.querySelector('[aria-label^="Select LG-"]'); var id = host.getAttribute('data-id') || (cb ? cb.getAttribute('aria-label').replace('Select ', '') : ''); if (!id) { var m = /(LG-\d{3,})/.exec(host.textContent || ''); id = m ? m[1] : ''; }
    var app = DA(); if (!id || !app || !window.__sjOpenPage) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (window.__polY == null) window.__polY = window.scrollY;
    window.__sjOpenPage('d', id); setTimeout(function () { try { app.setState({ dMedia: true }); } catch (x) {} }, 120);
  };
  var css = document.createElement('style'); css.id = 'sjPolishShopCss'; css.textContent = [
    '.sjPolFlash,.sjPolFlash>*{animation:sjPolFl 1.8s ease-out}@keyframes sjPolFl{0%,35%{background:#E4E5E6;box-shadow:inset 0 0 0 2px #6d497e}100%{background:transparent;box-shadow:none}}',
    'button[data-v="details"],.sjRdBtn,.sjRd{display:none!important}',
    /* focus ring only for keyboard focus; programmatic focus on headings draws no box */
    'h1[tabindex="-1"]:focus,h2[tabindex="-1"]:focus,h3[tabindex="-1"]:focus,h4[tabindex="-1"]:focus,[tabindex="-1"]:focus:not(:focus-visible){outline:none!important;box-shadow:none!important}',
    /* hero price tiles + see-what's-available button */
    '.pr .pb b{display:block;line-height:1.05}.pr .pb small{display:block;margin-top:8px;line-height:1.25}',
    'button.tg[aria-expanded]{padding-left:22px!important;padding-right:22px!important;white-space:nowrap}',
    /* sticky list bar on phones: nothing may push past the edge */
    '@media(max-width:430px){.sjStkCtl{gap:4px!important}.sjStkCtl>*{flex:0 0 auto!important}.sjStkCtl select{max-width:132px}}',
    /* cart: bundle-deal suggestions wrap instead of clipping */
    '.sgc .sgt{min-width:0}.sgc .sgt b,.sgc .sgt small{display:block;white-space:normal;overflow-wrap:anywhere;line-height:1.3}.sgc .sgt small{margin-top:3px}.sgc .sga{flex-wrap:wrap;row-gap:6px}.sgc .sga em{display:block;width:100%;margin:0 0 2px;line-height:1.2}',
    /* list: the ADD column holds heart + VIEW on bundle rows without growing past its track */
    '[role=row]>span[style*="sticky"][style*="right"]{min-width:0;width:100%;max-width:100%;justify-self:stretch;overflow:hidden;gap:2px;padding:0 2px!important}.sjBView{min-width:0!important;padding:0 6px!important;font-size:10px!important;letter-spacing:.4px!important;height:28px!important}',
    '@media(min-width:641px){#tour-sheet [role="row"][data-sjbun] > :last-child{margin-left:0!important;padding:0 2px!important;justify-content:center!important}#tour-sheet [role="row"][data-sjbun] > :nth-last-child(2){padding-right:6px!important}}',
    /* grid cards: certificate number truncates inside the card, never runs under the grade */
    '.sjCard .sjL1{display:flex;align-items:baseline;gap:6px;min-width:0}.sjCard .sjL1 a{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sjCard .sjL1 b{flex:0 0 auto;white-space:nowrap}',
    '@media(max-width:430px){.pr .pb small{letter-spacing:.8px!important;white-space:normal!important}.sjCard .sjL1 a{font-size:11px}}',
    '@media(max-width:900px){.sjL1Bag,.sjL1Tel,.sjShowF,button.tg[aria-expanded],button.dk,#sj2Skip{min-height:44px;min-width:44px}}',
    '@media(max-width:360px){.sjCard .sjL1{flex-wrap:wrap;row-gap:2px}.sjCard .sjL1 a{flex:1 1 100%}.sjCard .sjMeas{font-size:10px;letter-spacing:0;white-space:nowrap}}',
    /* touch: every small control gets a 44px hit area without changing how it looks */
    '@media(max-width:900px){.sjSel,.sjAdd{position:absolute}.sjSel::after,.sjAdd::after{content:"";position:absolute;inset:-9px}}'
  ].join('\n');
  var scrollOn = function () { if (!document.body.classList.contains('sjPDPon')) window.__polY = window.scrollY; };
  var ensure = function () {
    if (!document.head || !document.body) return;
    if (!document.getElementById('sjPolishShopCss')) document.head.appendChild(css);
    if (document.body.__polL) return; document.body.__polL = 1;
    document.addEventListener('click', onClick, true); window.removeEventListener('scroll', scrollOn); window.addEventListener('scroll', scrollOn, { passive: true });
  };
  setInterval(function () {
    ensure();
    wrap(DA(), 'd'); wrap(GA(), 'g'); watch();
    try { if (window.__sjRowDet) window.__sjRowDet(false); } catch (e) {}
    [].forEach.call(document.querySelectorAll('.sjRd,.sjRdBtn,button[data-v="details"]'), function (n) { n.remove(); });
    try { var a = DA(); if (a && a.state && a.state.view === 'details') a.setState({ view: 'list' }); } catch (e) {}
  }, 250);
})();
