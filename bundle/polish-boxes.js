/* Fewer boxes (loaded after polish-unslop.js). Presentation only: no copy, data, price, flow or request is changed.
   One hairline colour and weight, one radius, flat surfaces: containers lose their outlines and shadows (spacing and tone
   do the grouping), secondary buttons and chips become tinted text, notices become soft bands. Kept on purpose: form-field
   edges (one light hairline), table row separators, the active-tab underline, focus rings, shadows on floating menus.
   A small classifier tags elements once from their computed style (data-bx), because most surfaces are inline-styled in the
   built page; the CSS below acts on the tags. */
(function () {
  if (window.__sjBoxes) return; window.__sjBoxes = 1;
  var D = document;
  var LINE = 'rgba(38,29,61,.14)', LINE_D = 'rgba(255,255,255,.16)', FIELD = '#8d8799';
  var X = ':not(#sjbx):not(#sjbx)';          /* two ids: beats the earlier single-id polish rules */
  var R = ':root' + X + ' ';
  var ACT = ['[aria-pressed="true"]', '[aria-checked="true"]', '[aria-selected="true"]', '[aria-current="true"]', '.on', '.sel', '.active'].map(function (a) { return R + '[data-bx="chip"]' + a; }).join(',');
  var ACTD = ['[aria-pressed="true"]', '[aria-checked="true"]', '[aria-selected="true"]', '.on'].map(function (a) { return R + '[data-bx="chip"].bxD' + a; }).join(',');
  var css = [
    ':root{--bx-line:' + LINE + ';--bx-line-d:' + LINE_D + ';--bx-field:' + FIELD + ';--bx-tint:rgba(63,42,87,.07);--bx-tint-d:rgba(255,255,255,.12);--bx-radius:0px}',
    /* containers: no outline, no shadow */
    R + '[data-bx="box"]{border-style:none!important;box-shadow:none!important}',
    R + '[data-bx="flat"]{box-shadow:none!important}',
    /* one-or-two-sided rules become one hairline */
    R + '[data-bx="line"]{box-shadow:none!important;border-color:var(--bx-line)!important;border-width:0;border-top-width:var(--bx-t,0)!important;border-bottom-width:var(--bx-b,0)!important;border-left-width:var(--bx-l,0)!important;border-right-width:var(--bx-r,0)!important}',
    /* inside a card the inner rules go: space separates photo, specs and price */
    R + '[data-id]:not([role=row]) [data-bx="line"]{border-style:none!important}',
    R + '[data-bx="lineD"]{border-color:var(--bx-line-d)!important}',
    R + '[data-bx="nolines"]{border-style:none!important}',
    /* secondary buttons and chips: tinted, no outline */
    R + '[data-bx="btn2"],' + R + '[data-bx="chip"]{border-style:none!important;box-shadow:none!important}',
    R + '[data-bx="btn2"].bxL,' + R + '[data-bx="chip"].bxL{background-color:var(--bx-tint)!important}',
    R + '[data-bx="btn2"].bxD,' + R + '[data-bx="chip"].bxD{background-color:var(--bx-tint-d)!important}',
    R + '[data-bx="btn2"].bxL:hover,' + R + '[data-bx="chip"].bxL:hover{background-color:rgba(63,42,87,.13)!important}',
    R + '[data-bx="btn2"].bxD:hover,' + R + '[data-bx="chip"].bxD:hover{background-color:rgba(255,255,255,.2)!important}',
    ACT + '{background-image:linear-gradient(#3f2a57,#3f2a57)!important;background-repeat:no-repeat!important;background-size:100% 2px!important;background-position:0 100%!important;font-weight:700}',
    ACTD + '{background-image:linear-gradient(#C9CDD2,#C9CDD2)!important}',
    /* the quiet primary-less buttons keep their focus ring */
    R + '[data-bx]:focus-visible{outline:2px solid #6d497e!important;outline-offset:2px}',
    /* form fields: one light hairline */
    R + 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]):not([type=submit]):not([type=button]),' + R + 'select,' + R + 'textarea,' + R + '[data-bx="field"]{border-color:var(--bx-field)}',
    R + '[data-bx="field"]{border-width:1px!important;border-style:solid!important;box-shadow:none!important}',
    /* list view: row hairlines only, no column grid */
    R + '[role=row]>[role=cell],' + R + '[role=row]>[role=columnheader]{border-right-color:transparent!important}',
    R + '[role=row]>span:not([role]){border-right-color:transparent!important}',
    /* struck-through list prices keep 4.5:1 on the soft tint */
    R + '[data-bx] s,' + R + '[data-bx] s *{color:#8f3550!important}',
    /* touch sizes: every button we restyled is at least 44px tall; small ticks get a 44px hit area without moving anything */
    '@media(max-width:820px),(pointer:coarse){' + R + 'button[data-bx="chip"],' + R + 'button[data-bx="btn2"],' + R + 'button[data-bx="box"],' + R + 'a[data-bx="btn2"]{min-height:44px}' + R + 'button.sjSel{position:relative}' + R + 'button.sjSel::after{content:"";position:absolute;inset:-9px}}',
    '@media(prefers-reduced-motion:reduce){[data-bx]{transition:none!important}}'
  ].join('\n');
  var st = D.createElement('style'); st.id = 'sjBoxesCss'; st.textContent = css;
  var ensure = function () { if (D.head && (!st.parentNode || D.head.lastElementChild !== st)) D.head.appendChild(st); };
  ensure();

  /* ---------- classifier ---------- */
  var SKIP = { INPUT: 1, SELECT: 1, TEXTAREA: 1, OPTION: 1, TD: 1, TH: 1, TR: 1, TABLE: 1, THEAD: 1, TBODY: 1, TFOOT: 1, COLGROUP: 1, HR: 1, SCRIPT: 1, STYLE: 1, SVG: 1, IMG: 1, VIDEO: 1, CANVAS: 1, BR: 1, HTML: 1, BODY: 1, HEAD: 1, LINK: 1, META: 1, PATH: 1, NOSCRIPT: 1 };
  var CELL = /^(row|cell|gridcell|columnheader|rowheader)$/;
  var alpha = function (col) { var m = /rgba?\(([^)]+)\)/.exec(col); if (!m) return 0; var p = m[1].split(','); return p.length > 3 ? parseFloat(p[3]) : 1; };
  var rgb = function (col) { var m = /rgba?\(([^)]+)\)/.exec(col); if (!m) return null; var p = m[1].split(',').map(parseFloat); return p; };
  var lum = function (p) { if (!p) return 1; var f = function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(p[0]) + .7152 * f(p[1]) + .0722 * f(p[2]); };
  var darkBg = function (e) { for (var n = e; n && n.nodeType === 1; n = n.parentElement) { var c = getComputedStyle(n).backgroundColor, a = alpha(c); if (a > .6) return lum(rgb(c)) < .25; } return false; };
  var sideW = function (c, s) { var w = parseFloat(c['border' + s + 'Width']); return (w > 0 && c['border' + s + 'Style'] !== 'none' && c['border' + s + 'Style'] !== 'hidden' && alpha(c['border' + s + 'Color']) > 0) ? w : 0; };
  var isButtonish = function (e) { var t = e.tagName; return t === 'BUTTON' || (t === 'A' && (e.className + '').match(/btn|button|\bb\b|cta|tile|chip|pill/i)) || /^(button|tab)$/.test(e.getAttribute('role') || '') || t === 'SUMMARY'; };
  var chipGroup = function (e) { var p = e.parentElement; if (!p) return false; var n = 0; for (var i = 0; i < p.children.length; i++) { var k = p.children[i]; if (k.tagName === 'BUTTON' || /^(button|tab)$/.test(k.getAttribute('role') || '')) n++; } return n >= 2; };
  var inShadowless = function (e) { return !!e.closest('#sjTip,[role=tooltip]'); };

  var Q = [];                                   /* writes are queued so a batch reads styles first, then writes (no layout thrash) */
  var mark = function (el, v) { Q.push(function () { el.setAttribute('data-bx', v); }); };
  var addc = function (el, c) { Q.push(function () { el.classList.add(c); }); };
  var setp = function (el, k, v, imp) { Q.push(function () { el.style.setProperty(k, v, imp || ''); }); };
  var drain = function () { var q = Q; Q = []; for (var i = 0; i < q.length; i++) q[i](); };
  var run = function (list) { for (var i = 0; i < list.length; i++) { try { if (!list[i].hasAttribute('data-bx')) classify(list[i]); } catch (e) { window.__bxErr = (window.__bxErr || 0) + 1; } } drain(); };
  var classify = function (e) {
    var tag = e.tagName; if (!e.offsetParent && !e.getClientRects().length) return;          /* not rendered (cheap test): retry when shown */
    if (SKIP[tag] || e.namespaceURI !== 'http://www.w3.org/1999/xhtml') { mark(e, '0'); return; }
    var par = e.parentElement; if (par && CELL.test(par.getAttribute('role') || '')) { mark(e, '0'); return; }
    if (CELL.test(e.getAttribute('role') || '')) { mark(e, '0'); return; }
    if (e.closest('svg')) { mark(e, '0'); return; }
    var c = getComputedStyle(e);
    var w = e.offsetWidth, h = e.offsetHeight, fixed = c.position === 'fixed';
    if (!w && !h && !fixed) return;
    var t = sideW(c, 'Top'), r = sideW(c, 'Right'), b = sideW(c, 'Bottom'), l = sideW(c, 'Left'), sides = (t ? 1 : 0) + (r ? 1 : 0) + (b ? 1 : 0) + (l ? 1 : 0);
    var sh = c.boxShadow && c.boxShadow !== 'none';
    var shHair = false;
    if (sh) { var s0 = c.boxShadow; var parts = s0.split(/,(?![^(]*\))/); shHair = parts.length === 1 && /inset/.test(parts[0]) && /\b0px 0px\s*$|(?:-?\d+px 0px 0px 0px|0px -?\d+px 0px 0px)/.test(parts[0]); }
    if (!sides && !sh) { mark(e, '0'); return; }
    var interactive = isButtonish(e);
    var dark = darkBg(par || e);
    /* small square outlined span/div with no text = custom checkbox / radio: a form control, kept */
    if (sides === 4 && w <= 28 && h <= 28 && !e.textContent.trim() && !e.querySelector('img,svg+svg')) { mark(e, '0'); return; }
    /* wrapper that is the visible edge of a field (contains an input, input itself has no border) */
    if (sides >= 3 && !interactive && h <= 72) { var inp = e.querySelector('input:not([type=checkbox]):not([type=radio]),select,textarea'); if (inp) { var ic = getComputedStyle(inp); if (!sideW(ic, 'Top') && !sideW(ic, 'Left') && e.querySelectorAll('input,select,textarea').length <= 2) { mark(e, 'field'); return; } } }
    /* floating menus, toasts, dialogs keep one soft shadow, lose the outline */
    var idc = (e.id + ' ' + e.className + ' ' + (e.getAttribute('role') || '')); var float = (c.position === 'fixed' || c.position === 'absolute') && w < innerWidth * .9 && !interactive && (sh && !shHair) && (/dialog|menu|listbox|tooltip|alert|status|toast|tip|pop|drop|\bdd\b|sheet/i.test(idc) || (w >= 160 && h >= 60));
    if (interactive) {
      if (sides >= 3 || sh) {
        var bg = c.backgroundColor, ba = alpha(bg), bl = lum(rgb(bg));
        if (ba > .6 && bl < .2) { mark(e, 'box'); return; }            /* dark fill (primary): only the outline goes */
        var pbl = 1; for (var pn = par; pn; pn = pn.parentElement) { var pc = getComputedStyle(pn).backgroundColor; if (alpha(pc) > .6) { pbl = lum(rgb(pc)); break; } }
        var tonal = ba > .6 && !(bl > .93 && pbl > .93);                                /* has its own tone against its surface: keep it */
        var onPhoto = ba < .1 && !!e.closest('.bar,#sjDBan,.sj2In');
        mark(e, chipGroup(e) ? 'chip' : 'btn2');
        addc(e, tonal ? 'bxK' : (dark || onPhoto ? 'bxD' : 'bxL'));
        return;
      }
      mark(e, '0'); return;                                              /* underline tabs and text actions: leave */
    }
    if (sides >= 3 || (sides >= 2 && t && b) || (sh && !shHair)) {
      /* a container box (card, panel, notice, tile) */
      if (float) { mark(e, sides ? 'nolines' : '0'); return; }
      mark(e, 'box'); return;
    }
    /* vertical-only rules (column grids, side dividers) go; horizontal rules stay as the one hairline */
    if (sides && !t && !b) { mark(e, 'nolines'); return; }
    if (sides) {
      if (w >= innerWidth * .9 && h < 6) { mark(e, 'line'); }
      else mark(e, 'line');
      setp(e, '--bx-t', t ? '1px' : '0px'); setp(e, '--bx-r', r ? '1px' : '0px'); setp(e, '--bx-b', b ? '1px' : '0px'); setp(e, '--bx-l', l ? '1px' : '0px');
      if (dark) mark(e, 'line'), setp(e, 'border-color', LINE_D, 'important');
      return;
    }
    mark(e, shHair ? '0' : 'flat');
  };

  window.__bxClassify = classify;
  var sweep = function (root) {
    var n = (root || D.body); if (!n) return; window.__bxSw = (window.__bxSw || 0) + 1;
    var list = n.querySelectorAll('*:not([data-bx="0"]):not([data-bx="box"]):not([data-bx="line"]):not([data-bx="btn2"]):not([data-bx="chip"]):not([data-bx="field"]):not([data-bx="flat"]):not([data-bx="nolines"])');
    var i = 0, N = list.length;
    var chunk = function () { var end = Math.min(N, i + 400); run([].slice.call(list, i, end)); i = end; if (i < N) setTimeout(chunk, 16); };
    chunk();
  };
  var tree = function (n) {               /* classify a freshly added subtree right away (before paint when small) */
    if (!n || n.nodeType !== 1) return;
    run([n].concat([].slice.call(n.querySelectorAll('*'))));
  };
  var q = 0, queue = function () { if (q) return; q = setTimeout(function () { q = 0; ensure(); sweep(); }, 90); };
  var started = false, start = function () {
    if (started || !D.body) return; started = true;
    new MutationObserver(function (recs) {
      var big = false;
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        if (r.type === 'childList') { for (var k = 0; k < r.addedNodes.length; k++) { var a = r.addedNodes[k]; if (a.nodeType === 1) { if (a.childElementCount > 400) big = true; else tree(a); } } }
        else if (r.target && r.target.nodeType === 1 && !r.target.hasAttribute('data-bx')) run([r.target]);
      }
      if (big) queue();
    }).observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-hidden'] });
    window.__bxFlush = function () { run([].slice.call(D.body.querySelectorAll('*'))); };
    window.__bxFlush();
  };
  setInterval(function () { start(); queue(); }, 700); start();
})();
