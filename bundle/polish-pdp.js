/* ===== POLISH · PDP — the single-diamond page (#/diamond/<id>), rebuilt as a real product page =====================
   Loaded by one <script> at the end of index.html. Runs before the bundler swaps the document, so everything here is
   either a window-level hook or self-healing DOM work on a timer (the <style> is re-added if the swap removes it).
   · The app's own detail dialog stays mounted and working underneath (hidden on the full page only): add-to-cart, ask,
     save, compare, find-a-match, share, bundles and PREV / NEXT are driven through it, so every existing behavior holds.
   · Media look-alikes: fancy-color stones now borrow a REFERENCE photo / video from the same shape AND the same hue
     (nearest intensity) — window.__sjSimilarOf / __sjRefPhoto are wrapped, so cards, list, similar, recent and cart follow.
   · No-media stones: shape line art tinted by the stone's own color on a soft neutral field (window.__sjShapeArt). ===== */
(function () {
  if (window.__sjP5) return; window.__sjP5 = 1;

  /* ---------------------------------------------------------------- helpers */
  var A = function () { return window.__sjApp; }, G = function () { return window.__sjGemApp; };
  var dlgD = function () { return document.querySelector('[role="dialog"][aria-label="Diamond details"]'); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var f2 = function (v) { v = +v; return isFinite(v) && v ? v.toFixed(2) : '—'; };
  var money = function (v) { v = +v; return v ? '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'; };
  var money0 = function (v) { v = +v; if (!v) return '—'; var r = Math.round(v * 100) / 100; return '$' + (r % 1 ? r.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : r.toLocaleString('en-US')); };
  var up = function (v) { return String(v || '').trim().toUpperCase(); };
  var FINTN = { L: 'Light', FCL: 'Fancy Light', FL: 'Fancy Light', FC: 'Fancy', I: 'Fancy Intense', FI: 'Fancy Intense', V: 'Fancy Vivid', FV: 'Fancy Vivid', FD: 'Fancy Deep' };
  var FORDER = ['L', 'FCL', 'FC', 'I', 'V'];
  var fIdx = function (f) { f = up(f); if (f === 'FL') f = 'FCL'; if (f === 'FI') f = 'I'; if (f === 'FV') f = 'V'; if (f === 'FD') return 4; var i = FORDER.indexOf(f); return i < 0 ? 2 : i; };
  var CUTN = { ID: 'Ideal', EX: 'Excellent', VG: 'Very good', G: 'Good', F: 'Fair' };
  var FLN = { N: 'None', NON: 'None', VSL: 'Very slight', SL: 'Slight', F: 'Faint', FNT: 'Faint', M: 'Medium', MED: 'Medium', S: 'Strong', STG: 'Strong', VS: 'Very strong', VST: 'Very strong' };
  var CODENAME = { CUSQ: 'Square cushion', CU: 'Cushion', RDP: 'Portuguese cut', RASQ: 'Square radiant', OT: 'Square radiant', TR: 'Trilliant', HM: 'Half moon', OVM: 'Oval modified' };
  var SHN = { multishape: 'Other', cushion: 'Cushion', 'elongated-cushion': 'Cushion', portuguese: 'Portuguese', 'radiant-square': 'Radiant', trillion: 'Trilliant' };
  var titleCase = function (s) { return String(s || '').replace(/-/g, ' ').replace(/(^|\s)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); };
  var shapeName = function (x) { return titleCase(CODENAME[x.code] || SHN[x.shape] || x.shape || 'Diamond'); };
  var SLUGS = 'asscher baguette brilliant-cadillac brilliant-hexagon brilliant-shield brilliant-trapezoid briolette bullet cadillac calf coffin cushion elongated-cushion emerald epaulette fan flame half-moon heart hexagon kite lily lozenge marquise multishape octagon oval pear portuguese princess radiant radiant-square rhomboid rose round seminavette square-emerald step-trapezoid tapered-baguette triangle trilliant trillion whistle'.split(' ');
  var slugOf = function (x) { var s = String((x && x.shape) || '').toLowerCase(); if (x && x.code === 'RASQ') s = 'radiant-square'; return SLUGS.indexOf(s) >= 0 ? s : 'round'; };
  var colorName = function (x) { if (!x) return '—'; if (x.fancy) return ((FINTN[up(x.fint)] || '') + ' ' + (x.fcol || 'Fancy')).replace(/\s+/g, ' ').trim(); return x.rawColor || x.color || '—'; };
  var hueKey = function (x) { var h = String((x && (x.fcol || x.hue)) || '').toLowerCase(); return h; };

  /* the stone's own color for its line art — never the brand purple for the stone itself */
  var HUE = { yellow: ['#9A7400', '#F4D45A'], pink: ['#B23F73', '#F3A6C6'], blue: ['#2C5FA8', '#9DBFEE'], green: ['#2B7A4E', '#9CD6B0'], orange: ['#A9531A', '#F3B27F'], brown: ['#76522F', '#D8B795'], purple: ['#6C3FA0', '#CDB5EE'], violet: ['#6C3FA0', '#CDB5EE'], red: ['#A3262F', '#EFA3A8'], gray: ['#5B6166', '#C9CDD2'], grey: ['#5B6166', '#C9CDD2'], black: ['#3B3F43', '#A7ACB2'] };
  var SILVER = ['#7C838A', '#E3E6EA'];
  var tintOf = function (x) {
    if (!x || !x.fancy) return { line: SILVER[0], glow: SILVER[1], a: 0.9 };
    var h = HUE[hueKey(x)] || HUE.gray; var a = [0.45, 0.6, 0.72, 0.86, 1][fIdx(x.fint)];
    return { line: h[0], glow: h[1], a: a };
  };
  /* one shape drawing, tinted: the site's own line art for this shape, stroked and filled in the stone's color */
  var SVG = {}, SVGP = {};
  var fillArts = function () { [].forEach.call(document.querySelectorAll('.p5-art[data-s]'), function (n) { var s = n.getAttribute('data-s'); if (SVG[s] && !n.firstElementChild) n.innerHTML = SVG[s]; }); };
  var loadSvg = function (slug) { if (SVG[slug] || SVGP[slug]) return; SVGP[slug] = 1; fetch('assets/shapes/' + slug + '-unselected.svg').then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { if (!t) return; t = t.replace(/<metadata>[\s\S]*?<\/metadata>/g, '').replace(/<title>[\s\S]*?<\/title>/g, '').replace(/ id="fill"/g, ' class="fl"').replace(/ id="[^"]*"/g, '').replace(/ xmlns:c2pa="[^"]*"/g, '').replace(/ width="100" height="100"/, ' aria-hidden="true" focusable="false"'); SVG[slug] = t; fillArts(); }).catch(function () {}); };
  var artHtml = function (x, cls) {
    var t = tintOf(x), s = slugOf(x), fi = x && x.fancy ? mix('#FFFFFF', t.glow, 0.3 + 0.55 * t.a) : '#F7F8FA';
    if (!SVG[s]) loadSvg(s);
    return '<span class="p5-art ' + (cls || '') + '" data-s="' + s + '" role="img" aria-label="' + esc(shapeName(x)) + ' outline" style="--ln:' + t.line + ';--gl:' + t.glow + ';--ga:' + t.a + ';--fi:' + fi + '">' + (SVG[s] || '') + '</span>';
  };
  window.__sjP5ImgFail = function (img) { try { var box = img.parentNode; var c = img.closest('[data-p5art]'); var a = A(); var x = c && a && a.byId && a.byId[c.getAttribute('data-p5art')]; img.remove(); var r = box.querySelector('.p5-ref'); if (r) r.remove(); if (!box.querySelector('.p5-art')) box.insertAdjacentHTML('afterbegin', artHtml(x || { shape: 'round' })); } catch (e) {} };
  window.__sjP5StageFail = function () { try { var x = cur(); if (!x || !P.el) return; P.media = { ph: '', vid: P.media.vid, ref: P.media.vid ? P.media.ref : null }; P.mode = P.media.vid ? 'video' : 'art'; P.failed = x.id; drawStage(); } catch (e) {} };
  window.__sjShapeArt = function (x, cls) { try { return artHtml(x, cls); } catch (e) { return ''; } };

  /* ---------------------------------------------------------------- media look-alikes for fancy colors */
  var badV = function (id) { return !!(window.__sjBadVid && window.__sjBadVid.has(String(id))); };
  var ownPhoto = function (id) { try { return window.__sjDPhoto ? window.__sjDPhoto(id) : ''; } catch (e) { return ''; } };
  var ratOf = function (x) { var r = +x.ratio; if (!r && +x.L && +x.W) r = Math.max(+x.L, +x.W) / Math.min(+x.L, +x.W); return r || 0; };
  var FX = { n: -1, bv: -1, ok: null, pool: null, cache: {} };
  var fancyRef = function (id) {
    var a = A(); if (!a || !a.state || !a.state.all || !a.byId) return null;
    var x = a.byId[id]; if (!x || !x.fancy) return null;
    if (x.video && !badV(id)) return null; if (ownPhoto(id)) return null;
    var ok = window.__sjSimOk || {}; if (ok[id] === false) return null;
    var all = a.state.all, bv = window.__sjBadVid ? window.__sjBadVid.size : 0;
    if (FX.n !== all.length || FX.bv !== bv || FX.ok !== ok || !FX.pool) { FX.n = all.length; FX.bv = bv; FX.ok = ok; FX.cache = {}; FX.pool = {}; all.forEach(function (y) { if (!y.fancy) return; var v = y.video && !badV(y.id); if (!v && !ownPhoto(y.id)) return; var k = y.shape + '|' + hueKey(y); (FX.pool[k] = FX.pool[k] || []).push(y); }); }
    if (id in FX.cache) return FX.cache[id];
    var c = FX.pool[x.shape + '|' + hueKey(x)] || [], xr = ratOf(x), xi = fIdx(x.fint), best = null, bs = 1e9, best2 = null, bs2 = 1e9;
    for (var i = 0; i < c.length; i++) {
      var y = c[i]; if (y.id === id) continue; var yr = ratOf(y);
      if (!(xr && yr) || Math.abs(xr - yr) > 0.0301) continue;
      var dd = (+x.depth && +y.depth) ? Math.abs(x.depth - y.depth) : 0; if (dd > 4) continue;
      var dw = (+x.wt && +y.wt) ? Math.abs(x.wt - y.wt) / x.wt : 0;
      var sc = Math.abs(fIdx(y.fint) - xi) * 10 + Math.abs(xr - yr) / 0.01 + Math.max(0, dd - 1) * 0.4 + dw / 0.05 * 0.25;
      if (dw <= 0.30) { if (sc < bs) { bs = sc; best = y; } } else if (sc < bs2) { bs2 = sc; best2 = y; }
    }
    var p = best || best2, out = null;
    if (p) { var vid = p.video && !badV(p.id) ? p.video : ''; out = { id: p.id, video: vid, s: best ? bs : bs2 + 100, fancyRef: true, loose: !best, photoOnly: !vid, label: (+p.wt).toFixed(2) + ' ct ' + colorName(p) + ' ' + (p.clar || '') + (ratOf(p) ? ' · L/W ' + ratOf(p).toFixed(2) : '') }; }
    FX.cache[id] = out; return out;
  };
  window.__sjFancyRef = fancyRef;
  var wrapLookups = function () {
    var s = window.__sjSimilarOf; if (typeof s === 'function' && !s.__p5) { var w = function (id) { var r = null; try { r = s.apply(this, arguments); } catch (e) {} return r || fancyRef(id); }; w.__p5 = 1; w.__orig = s; window.__sjSimilarOf = w; }
    var r = window.__sjRefPhoto; if (typeof r === 'function' && !r.__p5) { var w2 = function (id) { var o = null; try { o = r.apply(this, arguments); } catch (e) {} if (o) return o; var f = fancyRef(id); return f && ownPhoto(f.id) ? f.id : null; }; w2.__p5 = 1; w2.__orig = r; window.__sjRefPhoto = w2; }
  };
  /* one place that answers "what can we show for this stone": own media first, then a look-alike (always marked REFERENCE) */
  var mediaOf = function (id) {
    var a = A(), x = a && a.byId && a.byId[id]; if (!x) return { ph: '', vid: '', ref: null };
    var ph = ownPhoto(id), vid = x.video && !badV(id) ? x.video : '', ref = null;
    if (!ph && !vid) { var s = null; try { s = window.__sjSimilarOf && window.__sjSimilarOf(id); } catch (e) {} if (s) { ref = s; ph = ownPhoto(s.id); vid = s.video || ''; if (!ph && !vid) ref = null; } }
    if (!ph && !ref) { var rp = null; try { rp = window.__sjRefPhoto && window.__sjRefPhoto(id); } catch (e) {} if (rp) { var p2 = ownPhoto(rp); if (p2) { ph = p2; if (!vid) ref = { id: rp, photoOnly: true }; else ref = { id: rp, photoOnly: true, mixed: true }; } } }
    return { ph: ph, vid: vid, ref: ref };
  };
  window.__sjP5Media = mediaOf;

  /* ---------------------------------------------------------------- icons (one stroke family) */
  var I = function (p, w) { return '<svg width="' + (w || 18) + '" height="' + (w || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var IC = {
    prev: I('<path d="M15 5l-7 7 7 7"/>'), next: I('<path d="M9 5l7 7-7 7"/>'),
    heart: I('<path d="M12 20.5s-7.5-4.6-9.2-9.3C1.7 8.1 3.6 4.8 7 4.8c2 0 3.6 1.2 5 3 1.4-1.8 3-3 5-3 3.4 0 5.3 3.3 4.2 6.4-1.7 4.7-9.2 9.3-9.2 9.3z"/>'),
    cmp: I('<rect x="3.5" y="4.5" width="7" height="15"/><rect x="13.5" y="4.5" width="7" height="15"/>'),
    share: I('<circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="M8.4 13.3l7.2 4M15.6 6.8l-7.2 4"/>'),
    match: I('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20.5 20.5l-5.4-5.4"/><path d="M7.8 10.5h5.4M10.5 7.8v5.4"/>'),
    cart: I('<path d="M3 4h2.2l2.1 10.4a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2L21 7.5H6"/><circle cx="9.5" cy="19.6" r="1.3"/><circle cx="17.5" cy="19.6" r="1.3"/>'),
    inq: I('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
    check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    copy: I('<rect x="8.5" y="8.5" width="11" height="11"/><path d="M15.5 8.5v-3a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3"/>', 15),
    ext: I('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>', 15),
    play: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="rgba(24,19,32,.72)"/><path d="M10 8l6 4-6 4z" fill="#fff"/></svg>',
    zoom: I('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M20.5 20.5l-5.4-5.4"/><path d="M10.5 7.8v5.4M7.8 10.5h5.4"/>', 16),
    cam: I('<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.6"/>', 15)
  };

  /* ---------------------------------------------------------------- styles */
  var CSS = [
    /* the app's dialog stays mounted; on the diamond page only this page shows */
    'body.sjPDPon [role="dialog"][aria-label="Diamond details"].p5on{visibility:hidden!important}',
    '#sjP5{position:fixed;inset:0;z-index:8999;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;text-transform:none;letter-spacing:normal;text-align:left}',
    '#sjP5 h1,#sjP5 h2,#sjP5 h3{text-transform:none}',
    '#sjP5{--ink:#181320;--panel:#261d3d;--mid:#3f2a57;--plum:#6d497e;--mut:#5F6468;--line:#E4E5E6;--line2:#D9D9DE;--fld:#F6F6F7;--sil:#C9CDD2;font-family:"Open Sauce Sans","Open Sauce",system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--ink);background:#fff;font-size:15px;line-height:1.5;padding-top:var(--p5top,48px);font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;min-height:100%}',
    'html.sjRetail #sjP5{--p5top:0px}',
    '#sjP5 *,#sjP5 *::before,#sjP5 *::after{box-sizing:border-box}',
    '#sjP5 ::selection{background:#E2D6EC;color:#181320}',
    '#sjP5 button{font:inherit;color:inherit;letter-spacing:inherit}',
    '#sjP5 :focus-visible{outline:2px solid var(--plum);outline-offset:2px}',
    '#sjP5 .p5-wrap{max-width:1240px;margin:0 auto;padding:24px 32px 96px}',
    /* hero: media 55 / buy box 45 */
    '#sjP5 .p5-hero{display:grid;grid-template-columns:minmax(0,55fr) minmax(0,45fr);gap:48px;align-items:start}',
    '#sjP5 .p5-media{align-self:start;min-width:0}',
    '#sjP5 .p5-stage{position:relative;aspect-ratio:1/1;background:radial-gradient(120% 90% at 50% 40%,#FFFFFF 0%,#F4F4F6 70%,#ECECEF 100%);border:1px solid var(--line);overflow:hidden;display:flex;align-items:center;justify-content:center}',
    '#sjP5 .p5-stage img.p5-ph{width:100%;height:100%;object-fit:contain;display:block;transition:transform .45s cubic-bezier(.16,1,.3,1);transform-origin:var(--zx,50%) var(--zy,50%);cursor:zoom-in;background:#fff}',
    '#sjP5 .p5-stage.zoom img.p5-ph{transform:scale(2.2);cursor:zoom-out}',
    '#sjP5 .p5-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}',
    '#sjP5 .p5-stage .sjVidLoad{position:absolute;inset:0}',
    '#sjP5 .p5-stage .p5-zh{position:absolute;right:12px;bottom:12px;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px;background:rgba(255,255,255,.92);border:1px solid var(--line2);color:var(--mid);font-size:12px;font-weight:700;letter-spacing:1.2px;pointer-events:none}',
    '#sjP5 .p5-ref{position:absolute;left:12px;top:12px;z-index:2;display:inline-flex;align-items:center;height:26px;padding:0 10px;background:rgba(255,255,255,.94);border:1px solid var(--sil);color:var(--mid);font-size:12px;font-weight:700;letter-spacing:1.4px}',
    /* certificate view inside the stage */
    '#sjP5 .p5-certv{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:32px;text-align:center;background:#fff}',
    '#sjP5 .p5-certv img{width:88px;height:auto}',
    '#sjP5 .p5-certv b{font-size:28px;font-weight:700;letter-spacing:.5px}',
    '#sjP5 .p5-certv dl{display:grid;grid-template-columns:auto auto;gap:4px 24px;margin:0;font-size:13px;text-align:left}#sjP5 .p5-certv dt{color:var(--mut)}#sjP5 .p5-certv dd{margin:0;font-weight:600}',
    /* art (no media): tinted shape line art on a soft field */
    '#sjP5 .p5-art,.p5-art{position:relative;display:block;width:100%;height:100%}',
    '.p5-art::before{content:"";position:absolute;inset:14%;border-radius:50%;background:radial-gradient(closest-side,var(--gl) 0%,transparent 100%);opacity:calc(var(--ga,1) * .55)}',
    '.p5-art svg{position:absolute;left:22%;top:22%;width:56%;height:56%;overflow:visible;stroke:var(--ln)}.p5-art svg .fl{fill:var(--fi)}',
    '#sjP5 .p5-stage .p5-art svg{left:25%;top:25%;width:50%;height:50%}',
    /* thumbs + notes under the stage */
    '#sjP5 .p5-under{display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin-top:12px}',
    '#sjP5 .p5-thumbs{display:flex;gap:8px}',
    '#sjP5 .p5-th{all:unset;box-sizing:border-box;cursor:pointer;width:72px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:700;letter-spacing:1.2px;color:var(--mut)}',
    '#sjP5 .p5-th span.b{position:relative;width:72px;height:72px;border:1px solid var(--line2);background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}',
    '#sjP5 .p5-th span.b img{width:100%;height:100%;object-fit:contain}',
    '#sjP5 .p5-th span.b svg{position:absolute}',
    '#sjP5 .p5-th[aria-selected="true"]{color:var(--ink)}#sjP5 .p5-th[aria-selected="true"] span.b{border:2px solid var(--panel)}',
    '#sjP5 .p5-th:hover span.b{border-color:var(--plum)}',
    '#sjP5 .p5-note{font-size:13px;color:var(--mut);line-height:1.45}#sjP5 .p5-note .p5-link{display:flex;width:max-content;min-height:32px}',
    '#sjP5 .p5-note b{color:var(--mid);font-weight:600}',
    '#sjP5 .p5-link{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:44px;color:var(--plum);font-size:13px;font-weight:600;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#C9B6D6}',
    '#sjP5 .p5-link:hover{color:var(--panel);text-decoration-color:currentColor}',
    /* buy box */
    '#sjP5 .p5-buy{min-width:0;display:flex;flex-direction:column}',
    '#sjP5 .p5-trow{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}',
    '#sjP5 h1.p5-title{margin:0;font-size:40px;line-height:1.08;font-weight:700;letter-spacing:-.02em;text-wrap:balance;color:var(--ink)}',
    '#sjP5 .p5-pn{display:flex;align-items:center;gap:4px;flex:none;margin-top:2px}',
    '#sjP5 .p5-pn button{all:unset;cursor:pointer;width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line2);color:var(--mid);background:#fff}#sjP5 .p5-pn button:hover{border-color:var(--plum);color:var(--ink)}',
    '#sjP5 .p5-pos{font-size:12px;letter-spacing:1.2px;color:var(--mut);font-weight:700;margin-top:8px}',
    '#sjP5 .p5-chips{list-style:none;margin:16px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px}',
    '#sjP5 .p5-chips li{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 12px;border:1px solid var(--line2);background:var(--fld);font-size:13px;font-weight:600;color:var(--ink);white-space:nowrap}',
    '#sjP5 .p5-sw{width:14px;height:14px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 1px rgba(24,19,32,.18)}',
    '#sjP5 .p5-price{display:grid;grid-template-columns:1fr 1fr;margin-top:24px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}',
    '#sjP5 .p5-price > div{padding:16px 0;display:flex;flex-direction:column;gap:4px;min-width:0}',
    '#sjP5 .p5-price > div + div{padding-left:24px;border-left:1px solid var(--line)}',
    '#sjP5 .p5-lab{font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:var(--mut)}',
    '#sjP5 .p5-price b{font-size:28px;line-height:1.15;font-weight:700;letter-spacing:-.01em;color:var(--ink);white-space:nowrap}',
    '#sjP5 .p5-price b small{font-size:15px;font-weight:600;color:var(--mut);margin-left:2px;letter-spacing:0}',
    '#sjP5 .p5-price .p5-was{font-size:13px;color:var(--mut)}',
    '#sjP5 .p5-ids{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:12px;font-size:13px;color:var(--mut)}',
    '#sjP5 .p5-cp{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:32px;color:var(--mut)}#sjP5 .p5-cp b{color:var(--ink);font-weight:600;font-size:13px}#sjP5 .p5-cp svg{color:var(--plum)}#sjP5 .p5-cp:hover b{text-decoration:underline;text-underline-offset:3px}#sjP5 .p5-cp.ok svg{color:#2B7A4E}',
    '#sjP5 .p5-avail.bun i{background:var(--plum)}#sjP5 .p5-avail{display:flex;align-items:flex-start;gap:8px;margin:12px 0 0;font-size:15px;color:var(--ink)}#sjP5 .p5-avail i{width:8px;height:8px;border-radius:50%;background:#2B7A4E;flex:none;margin-top:8px}#sjP5 .p5-avail.hold i{background:var(--plum)}',
    '#sjP5 .p5-req{font-size:13px;color:var(--mut);margin:4px 0 0 16px}',
    '#sjP5 .p5-cta{display:flex;flex-direction:column;gap:8px;margin-top:24px}',
    '#sjP5 .p5-btn{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;height:52px;padding:0 20px;font-size:13px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;white-space:nowrap;transition:background .15s,border-color .15s,color .15s}',
    '#sjP5 .p5-btn.pri{background:var(--panel);color:#fff}#sjP5 .p5-btn.pri:hover{background:var(--mid)}',
    '#sjP5 .p5-btn.pri.on{background:#fff;color:var(--panel);box-shadow:inset 0 0 0 2px var(--panel)}#sjP5 .p5-btn.pri.on:hover{background:var(--fld)}',
    '#sjP5 .p5-btn.sec{background:#fff;color:var(--panel);box-shadow:inset 0 0 0 1px var(--sil)}#sjP5 .p5-btn.sec:hover{box-shadow:inset 0 0 0 1px var(--panel)}',
    '#sjP5 .p5-btn .rm{display:none}#sjP5 .p5-btn.pri.on:hover .rm{display:inline}#sjP5 .p5-btn.pri.on:hover .lb{display:none}',
    '#sjP5 .p5-acts{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);margin-top:16px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}',
    '#sjP5 .p5-act{all:unset;box-sizing:border-box;position:relative;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:64px;padding:8px 4px;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:var(--mid);text-align:center}',
    '#sjP5 .p5-act[hidden]{display:none}#sjP5 .p5-act + .p5-act{border-left:1px solid var(--line)}#sjP5 .p5-act[hidden] + .p5-act{border-left:0}#sjP5 .p5-act:hover{background:var(--fld);color:var(--ink)}',
    '#sjP5 .p5-act[aria-pressed="true"]{color:var(--ink)}#sjP5 .p5-act[aria-pressed="true"] svg{color:var(--plum)}#sjP5 .p5-act.sv[aria-pressed="true"] svg{fill:var(--plum)}',
    '#sjP5 .p5-hit{position:absolute!important;inset:0!important;opacity:0!important;display:block!important;width:auto!important;height:auto!important;padding:0!important;margin:0!important;border:0!important;background:none!important}',
    /* bundle offer */
    '#sjP5 .p5-bun{margin-top:16px;padding:16px;border:1px solid var(--line2);background:var(--fld);font-size:13px;color:var(--ink)}#sjP5 .p5-bun b{font-weight:700}',
    /* retail */
    '#sjP5 .p5-rtl{margin-top:24px;padding:16px 0;border-top:1px solid var(--line)}#sjP5 .p5-rtl p{margin:4px 0 0;font-size:15px}#sjP5 .p5-rtl a{color:var(--plum)}',
    '#sjP5 .p5-rbar{display:flex;align-items:center;justify-content:center;gap:12px;min-height:48px;padding:8px 16px;background:var(--panel);color:#fff;font-size:13px;text-align:center;flex-wrap:wrap}#sjP5 .p5-rbar b{font-size:13px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase}#sjP5 .p5-rbar span{color:#E4E5E6}',
    '#sjP5 .p5-sub{margin:24px 0 12px;font-size:15px;font-weight:700;color:var(--mid);text-transform:none}#sjP5 .p5-sub:first-of-type{margin-top:0}#sjP5 [data-p5main][hidden] + .p5-sub{margin-top:0}',
    /* sections */
    '#sjP5 .p5-sec{margin-top:64px}',
    '#sjP5 h2.p5-h{margin:0 0 16px;font-size:18px;line-height:1.3;font-weight:700;letter-spacing:0;color:var(--ink);display:flex;align-items:center;justify-content:space-between;gap:16px}',
    '#sjP5 .p5-tiles{display:flex;flex-wrap:wrap;border-top:1px solid var(--line);border-left:1px solid var(--line)}',
    '#sjP5 .p5-tile{flex:1 1 200px;padding:16px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);display:flex;flex-direction:column;gap:4px;min-width:0}',
    '#sjP5 .p5-tile .v{font-size:18px;font-weight:700;line-height:1.3;color:var(--ink)}',
    '#sjP5 .p5-tile .d{font-size:13px;color:var(--mut);line-height:1.4}',
    '#sjP5 .p5-scale{margin-top:auto;padding-top:12px}',
    '#sjP5 .p5-bar{display:grid;gap:2px;height:10px}#sjP5 .p5-bar span{display:block;height:10px}',
    '#sjP5 .p5-tk{display:grid;gap:2px;margin-top:4px;font-size:12px;color:var(--mut);text-align:center;letter-spacing:.4px}',
    '#sjP5 .p5-tk span.on{color:var(--ink);font-weight:700}',
    '#sjP5 .p5-bar span.on{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--panel);position:relative;z-index:1}',
    '#sjP5 .p5-ends{display:flex;justify-content:space-between;margin-top:4px;font-size:12px;color:var(--mut)}',
    '#sjP5 .p5-fin{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;align-items:center;font-size:13px;margin-top:8px}#sjP5 .p5-fin dt{color:var(--mut)}#sjP5 .p5-fin dd{margin:0;display:flex;align-items:center;gap:8px;font-weight:600;color:var(--ink)}',
    '#sjP5 .p5-dots{display:inline-flex;gap:3px}#sjP5 .p5-dots i{width:12px;height:6px;background:var(--line)}#sjP5 .p5-dots i.f{background:var(--mid)}',
    /* measurements */
    '#sjP5 .p5-mgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.1fr);gap:24px;align-items:stretch}',
    '#sjP5 .p5-fig{border:1px solid var(--line);background:var(--fld);padding:16px;display:flex;flex-direction:column;gap:8px;min-width:0}',
    '#sjP5 .p5-fig svg{width:100%;max-width:280px;height:auto;display:block;max-height:240px;margin:auto}',
    '#sjP5 .p5-fig svg text{font-family:inherit;font-size:10px!important;fill:#5F6468;letter-spacing:.3px}',
    '#sjP5 .p5-mt{width:100%;border-collapse:collapse;font-size:15px}#sjP5 .p5-mt th{font-weight:400;color:var(--mut);text-align:left;padding:10px 0;border-bottom:1px solid var(--line)}#sjP5 .p5-mt td{text-align:right;padding:10px 0;border-bottom:1px solid var(--line);font-weight:600;white-space:nowrap}',
    /* certificate */
    '#sjP5 .p5-cert{display:grid;grid-template-columns:auto 1fr auto;gap:24px;align-items:center;padding:24px;border:1px solid var(--line2);background:#fff}',
    '#sjP5 .p5-cert img{width:64px;height:auto;display:block}',
    '#sjP5 .p5-cert .n{font-size:18px;font-weight:700}#sjP5 .p5-cert .d{font-size:13px;color:var(--mut);margin-top:2px}',
    '#sjP5 a.p5-btn{text-decoration:none}',
    '#sjP5 .p5-cert .p5-btn{height:48px}',
    /* similar / recent rows */
    '#sjP5 .p5-row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(200px,calc((100% - 48px) / 5));gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px;scrollbar-width:thin;scrollbar-color:var(--sil) transparent}',
    '#sjP5 .p5-row::-webkit-scrollbar{height:6px}#sjP5 .p5-row::-webkit-scrollbar-thumb{background:var(--sil)}',
    '#sjP5 .p5-card{scroll-snap-align:start;display:flex;flex-direction:column;border:1px solid var(--line);background:#fff;color:var(--ink);text-decoration:none;min-width:0;transition:border-color .15s}#sjP5 .p5-card:hover{border-color:var(--plum)}',
    '#sjP5 .p5-card .im{position:relative;aspect-ratio:5/4;background:radial-gradient(120% 90% at 50% 40%,#fff 0%,#F2F2F4 100%);border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:center;overflow:hidden}',
    '#sjP5 .p5-card .im img{width:100%;height:100%;object-fit:cover;background:#fff}',
    '#sjP5 .p5-card .im .p5-ref{left:8px;top:8px;height:22px;font-size:12px;padding:0 6px;letter-spacing:1px}',
    '#sjP5 .p5-card .bd{padding:12px;display:flex;flex-direction:column;gap:2px;min-width:0}',
    '#sjP5 .p5-card .t{font-size:15px;font-weight:700;line-height:1.3}',
    '#sjP5 .p5-card .g{font-size:13px;color:var(--mut)}',
    '#sjP5 .p5-card .pr{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:8px;font-size:15px;font-weight:700}#sjP5 .p5-card .pr span{font-size:13px;font-weight:600;color:var(--mid)}',
    '#sjP5 .p5-arw{display:inline-flex;gap:8px}#sjP5 .p5-arw button{all:unset;cursor:pointer;width:44px;height:44px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line2);color:var(--mid)}#sjP5 .p5-arw button:hover{border-color:var(--plum);color:var(--ink)}',
    /* phone sticky bar */
    '#sjP5 .p5-sbar{display:none}#sjP5 .p5-sbar .pp b{font-size:18px}',
    /* ≤1023: one column, media stays first */
    '@media (max-width:1023px){#sjP5 .p5-wrap{padding:16px 24px 96px}#sjP5 .p5-hero{grid-template-columns:minmax(0,1fr);gap:24px}#sjP5 .p5-media{position:static;max-width:640px;width:100%;margin:0 auto}#sjP5 .p5-mgrid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}#sjP5 .p5-mgrid .p5-mtw{grid-column:1/-1}#sjP5 .p5-row{grid-auto-columns:minmax(200px,calc((100% - 24px) / 3))}}',
    /* phones */
    '@media (max-width:767px){',
    ' #sjP5 .p5-wrap{padding:0 16px 120px}',
    ' #sjP5 .p5-media{margin:0 -16px;width:auto;max-width:none}#sjP5 .p5-stage{border-left:0;border-right:0}',
    ' #sjP5 .p5-under{padding:0 16px;flex-direction:column;gap:4px}#sjP5 .p5-note{text-align:left;max-width:none}',
    ' #sjP5 .p5-th{width:64px}#sjP5 .p5-th span.b{width:64px;height:64px}',
    ' #sjP5 h1.p5-title{font-size:26px}',
    ' #sjP5 .p5-price b{font-size:22px}#sjP5 .p5-price > div + div{padding-left:16px}',
    ' #sjP5 .p5-cta .p5-btn.pri{display:none}',
    ' #sjP5 .p5-btn{height:48px}',
    ' #sjP5 .p5-sec{margin-top:48px}',
    ' #sjP5 .p5-tile{flex-basis:100%}',
    ' #sjP5 .p5-mgrid{grid-template-columns:minmax(0,1fr);gap:12px}#sjP5 .p5-fig{padding:12px}#sjP5 .p5-fig svg{max-width:260px}',

    ' #sjP5 .p5-cert{grid-template-columns:auto 1fr;gap:16px;padding:16px}#sjP5 .p5-cert .p5-btn{grid-column:1/-1}',
    ' #sjP5 .p5-row{grid-auto-columns:minmax(160px,calc((100% - 12px) / 2.2))}#sjP5 .p5-arw{display:none}',
    ' #sjP5 .p5-sbar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:9050;align-items:center;gap:12px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid var(--line2);box-shadow:0 -6px 20px rgba(24,19,32,.08)}',
    ' #sjP5 .p5-sbar .pp{display:flex;flex-direction:column;min-width:0;flex:1}#sjP5 .p5-sbar .pp b{font-size:18px;font-weight:700;line-height:1.2;white-space:nowrap}#sjP5 .p5-sbar .pp span{font-size:13px;color:var(--mut);white-space:nowrap}',
    ' #sjP5 .p5-sbar .p5-btn{height:48px;flex:none;padding:0 18px}',
    ' body.sjPDPon.p5bar .sjBagBarEl{bottom:calc(69px + env(safe-area-inset-bottom))!important}',
    '}',
    '@media (max-width:900px){body.sjPDPon #sjPDPnav .in{padding:0 12px;gap:8px;overflow:hidden}body.sjPDPon #sjPDPnav .tb{display:none}body.sjPDPon #sjPDPnav img{margin-right:0}body.sjPDPon #sjPDPnav .bk{margin-left:auto!important}body.sjPDPon #sjPDPnav .bk,body.sjPDPon #sjPDPnav .bg{height:44px;margin-left:0;padding:0 12px;flex:none;white-space:nowrap}body.sjPDPon #sjPDPnav .bg{margin-left:0!important}body.sjPDPon #sjPDPnav{height:52px}body.sjPDPon #sjPDPnav .in{height:52px}#sjP5{--p5top:52px}}',
    '@media (max-width:359px){#sjP5 .p5-sbar .p5-btn{padding:0 12px;letter-spacing:.8px}#sjP5 .p5-price b{font-size:18px}}',
    '@media (pointer:coarse),(max-width:1023px){#sjP5 .p5-cp{min-height:44px}#sjP5 .p5-note .p5-link{min-height:44px}}',
    '@media (prefers-reduced-motion:reduce){#sjP5 *{transition:none!important}}',
    /* ----- outside the page: quiet no-photo art on cards, rows and panels (no loud captions) ----- */
    '.sjCard .sjPh .p5-art{position:absolute;inset:0;width:auto;height:auto}.sjCard .sjPh.p5noph{background:radial-gradient(120% 90% at 50% 40%,#fff 0%,#F2F2F4 100%)}',
    '.sjPDPsim .im .p5-art,.sjRecent .im .p5-art,#sjSaved .ph .p5-art,.sjSavedPanel .ph .p5-art{width:100%;height:100%}',
    '.sjRecent a > .k.p5hide{display:none!important}',
    /* $/ct as a first-class number on grid cards */
    '.sjCard .sjL2 .pr small{font-size:13px!important;font-weight:700!important;color:#3f2a57!important;letter-spacing:0!important}'
  ].join('\n');
  var ensureCss = function () { if (document.getElementById('sjP5css')) return; var s = document.createElement('style'); s.id = 'sjP5css'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s); };

  /* ---------------------------------------------------------------- page state */
  var P = { id: '', el: null, mode: '', media: null, zoom: false, simIds: [], recKey: '' };
  var cur = function () { var a = A(); var id = a && a.state && a.state.detail; return id && a.byId ? a.byId[id] : null; };
  var hiddenBar = function () { var d = dlgD(); return d && d.querySelector('.sjActBar'); };
  var inCart = function (id) { var a = A(); return !!(a && a.state && (a.state.picked || []).indexOf(id) >= 0); };
  var inCmp = function (id) { var a = A(); return !!(a && a.state && (a.state.cmp || []).indexOf(id) >= 0); };
  var isSaved = function (id) { var b = hiddenBar(); var h = b && b.querySelector('.sjHeart'); if (h && h.getAttribute('data-sjsave') === 'd|' + id) return h.classList.contains('on'); try { var s = JSON.parse(localStorage.getItem('sj_saved') || '[]'); return (s.items || s || []).some && (s.items || s).some(function (z) { return z && z.id === id; }); } catch (e) { return false; } };
  var askState = function () { var b = hiddenBar(); var a = b && b.querySelector('.ask'); return (a && a.getAttribute('data-a')) || 'ASK'; };
  var bundleOf = function (id) { try { return window.__sjBundleOf ? window.__sjBundleOf(id) : null; } catch (e) { return null; } };
  var retail = function (id) { var R = window.__sjRetail; return R && R.k !== 'g' && R.id === id ? R : null; };
  var retailOf = function (price, f) { var v = (+price || 0) * f; var step = v < 1000 ? 10 : v < 10000 ? 50 : 100; return Math.ceil(v / step) * step; };
  var posText = function () { var d = dlgD(); if (!d) return ''; var p = d.querySelector('button[aria-label="Previous diamond"]'); var s = p && p.parentElement && p.parentElement.querySelector('span'); return s ? (s.textContent || '').trim() : ''; };

  /* ---------------------------------------------------------------- scales for "At a glance" */
  var COLS = ['D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
  var CLAR = ['FL', 'IF', 'VVS1', 'VVS2', 'VS1', 'VS2', 'SI1', 'SI2', 'I1'];
  var CLARD = { FL: 'Flawless', IF: 'Internally flawless', VVS1: 'Very, very slightly included', VVS2: 'Very, very slightly included', VS1: 'Very slightly included', VS2: 'Very slightly included', SI1: 'Slightly included', SI2: 'Slightly included', SI3: 'Slightly included', I1: 'Included', I2: 'Included', I3: 'Included' };
  var colorDesc = function (c) { var i = COLS.indexOf(c); return i < 0 ? '' : i <= 2 ? 'Colorless' : i <= 6 ? 'Near colorless' : 'Faint'; };
  var scaleBar = function (labels, onIdx, fills) {
    var n = labels.length, cols = 'repeat(' + n + ',minmax(0,1fr))';
    return '<div class="p5-scale"><div class="p5-bar" style="grid-template-columns:' + cols + '">' + labels.map(function (l, i) { return '<span' + (i === onIdx ? ' class="on"' : '') + ' style="background:' + fills[i] + '"></span>'; }).join('') + '</div><div class="p5-tk" style="grid-template-columns:' + cols + '">' + labels.map(function (l, i) { return '<span' + (i === onIdx ? ' class="on"' : '') + '>' + esc(l) + '</span>'; }).join('') + '</div></div>';
  };
  var mix = function (a, b, t) { var p = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }; var x = p(a), y = p(b); return '#' + x.map(function (v, i) { var c = Math.round(v + (y[i] - v) * t); return ('0' + c.toString(16)).slice(-2); }).join(''); };
  var dots = function (g) { var lv = { G: 1, VG: 2, EX: 3, ID: 4 }[up(g)] || 0; return '<span class="p5-dots" aria-hidden="true">' + [1, 2, 3, 4].map(function (i) { return '<i' + (i <= lv ? ' class="f"' : '') + '></i>'; }).join('') + '</span>'; };
  var tilesHtml = function (x) {
    var t = [];
    if (x.fancy) {
      var h = HUE[hueKey(x)] || HUE.gray, fi = fIdx(x.fint);
      t.push('<div class="p5-tile"><span class="p5-lab">Color</span><span class="v">' + esc(x.fcol || 'Fancy') + '</span><span class="d">Fancy color lab-grown diamond</span><div class="p5-scale"><div class="p5-bar" style="grid-template-columns:1fr;height:28px"><span style="height:28px;background:linear-gradient(90deg,' + mix('#FFFFFF', h[1], .3) + ',' + h[1] + ' 60%,' + mix(h[1], h[0], .35) + ')"></span></div></div></div>');
      t.push('<div class="p5-tile"><span class="p5-lab">Intensity</span><span class="v">' + esc(FINTN[up(x.fint)] || '—') + '</span><span class="d">How saturated the color reads</span>' + scaleBar(['', '', '', '', ''], fi, [0, 1, 2, 3, 4].map(function (i) { return mix('#F7F7F8', i < 3 ? h[1] : h[0], [.25, .5, .8, .45, .7][i]); })).replace('</div></div>', '</div><div class="p5-ends"><span>Light</span><span>Vivid</span></div></div>').replace(/<div class="p5-tk"[^]*?<\/div>/, '') + '</div>');
    } else {
      var c = up(x.rawColor || x.color), ci = COLS.indexOf(c);
      t.push('<div class="p5-tile"><span class="p5-lab">Color</span><span class="v">' + esc(c || '—') + '</span><span class="d">' + esc(colorDesc(c) || 'Graded on the IGI report') + '</span>' + scaleBar(COLS, ci, COLS.map(function (l, i) { return mix('#FFFFFF', '#E6DFD0', i / 7); })) + '</div>');
    }
    var q = up(x.clar), qi = CLAR.indexOf(q);
    t.push('<div class="p5-tile"><span class="p5-lab">Clarity</span><span class="v">' + esc(q || '—') + '</span><span class="d">' + esc(CLARD[q] || 'Graded on the IGI report') + '</span>' + scaleBar(['FL', 'IF', 'VVS', '', 'VS', '', 'SI', '', 'I'], qi, CLAR.map(function (l, i) { return mix('#EDE9F1', '#3f2a57', i / 8 * 0.85); })) + '</div>');
    var wt = +x.wt || 0, marks = [0.5, 1, 2, 3, 5, 10], lg = function (v) { return Math.log(v / 0.3) / Math.log(15 / 0.3); }, wi = 0; marks.forEach(function (m, i) { if (wt >= m * 0.999) wi = i; });
    t.push('<div class="p5-tile"><span class="p5-lab">Carat</span><span class="v">' + f2(wt) + ' ct</span><span class="d">' + (+x.L && +x.W ? 'Face-up ' + f2(x.L) + ' × ' + f2(x.W) + ' mm' : 'Weight from the IGI report') + '</span><div class="p5-scale"><div style="position:relative;height:10px;background:linear-gradient(90deg,#EDE9F1,#C9B6D6)"><span style="position:absolute;top:-4px;width:4px;height:18px;background:var(--panel);left:calc(' + Math.max(0, Math.min(100, lg(Math.max(.3, wt)) * 100)).toFixed(1) + '% - 2px)"></span></div><div class="p5-ends">' + ['0.5', '1', '3', '10 ct'].map(function (m) { return '<span>' + m + '</span>'; }).join('') + '</div></div></div>');
    var fin = [['Cut', x.cut], ['Polish', x.pol], ['Symmetry', x.sym]];
    t.push('<div class="p5-tile"><span class="p5-lab">Cut · Polish · Symmetry</span><dl class="p5-fin">' + fin.map(function (f) { return '<dt>' + f[0] + '</dt><dd>' + (f[1] ? esc(CUTN[up(f[1])] || f[1]) : '<span style="font-weight:400;color:var(--mut)">' + (f[0] === 'Cut' ? 'Not graded for this shape' : 'On the IGI report') + '</span>') + '</dd>'; }).join('') + '<dt>Fluorescence</dt><dd>' + esc(FLN[up(x.fl)] || (x.fl ? x.fl : 'Not recorded')) + '</dd></dl></div>');
    return '<div class="p5-tiles">' + t.join('') + '</div>';
  };

  /* ---------------------------------------------------------------- measurement figures (SVG, this shape) */
  var outline = function (slug, w, h, ox, oy) {
    var x0 = ox, y0 = oy, x1 = ox + w, y1 = oy + h, cx = ox + w / 2, cy = oy + h / 2, c;
    var R = function (r) { return '<rect x="' + x0 + '" y="' + y0 + '" width="' + w + '" height="' + h + '" rx="' + r + '"/>'; };
    var cut = function (k) { c = Math.min(w, h) * k; return '<path d="M' + (x0 + c) + ' ' + y0 + 'H' + (x1 - c) + 'L' + x1 + ' ' + (y0 + c) + 'V' + (y1 - c) + 'L' + (x1 - c) + ' ' + y1 + 'H' + (x0 + c) + 'L' + x0 + ' ' + (y1 - c) + 'V' + (y0 + c) + 'Z"/>'; };
    switch (slug) {
      case 'round': case 'oval': case 'portuguese': case 'rose': case 'briolette': return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + w / 2 + '" ry="' + h / 2 + '"/>';
      case 'cushion': case 'elongated-cushion': return R(Math.min(w, h) * 0.3);
      case 'emerald': case 'asscher': case 'square-emerald': case 'octagon': return cut(0.2);
      case 'radiant': case 'radiant-square': return cut(0.12);
      case 'princess': case 'baguette': case 'tapered-baguette': return R(0);
      case 'marquise': case 'seminavette': return '<path d="M' + cx + ' ' + y0 + 'C' + (x1 + w * 0.12) + ' ' + (y0 + h * 0.3) + ' ' + (x1 + w * 0.12) + ' ' + (y1 - h * 0.3) + ' ' + cx + ' ' + y1 + 'C' + (x0 - w * 0.12) + ' ' + (y1 - h * 0.3) + ' ' + (x0 - w * 0.12) + ' ' + (y0 + h * 0.3) + ' ' + cx + ' ' + y0 + 'Z"/>';
      case 'pear': return '<path d="M' + cx + ' ' + y0 + 'C' + (cx + w * 0.22) + ' ' + (y0 + h * 0.2) + ' ' + x1 + ' ' + (y0 + h * 0.42) + ' ' + x1 + ' ' + (y0 + h * 0.66) + 'A' + w / 2 + ' ' + h * 0.34 + ' 0 0 1 ' + x0 + ' ' + (y0 + h * 0.66) + 'C' + x0 + ' ' + (y0 + h * 0.42) + ' ' + (cx - w * 0.22) + ' ' + (y0 + h * 0.2) + ' ' + cx + ' ' + y0 + 'Z"/>';
      case 'heart': return '<path d="M' + cx + ' ' + y1 + 'C' + (cx - w * 0.2) + ' ' + (y1 - h * 0.18) + ' ' + x0 + ' ' + (y0 + h * 0.55) + ' ' + x0 + ' ' + (y0 + h * 0.3) + 'C' + x0 + ' ' + (y0 + h * 0.08) + ' ' + (x0 + w * 0.18) + ' ' + y0 + ' ' + (x0 + w * 0.28) + ' ' + y0 + 'C' + (cx - w * 0.08) + ' ' + y0 + ' ' + cx + ' ' + (y0 + h * 0.12) + ' ' + cx + ' ' + (y0 + h * 0.2) + 'C' + cx + ' ' + (y0 + h * 0.12) + ' ' + (cx + w * 0.08) + ' ' + y0 + ' ' + (x1 - w * 0.28) + ' ' + y0 + 'C' + (x1 - w * 0.18) + ' ' + y0 + ' ' + x1 + ' ' + (y0 + h * 0.08) + ' ' + x1 + ' ' + (y0 + h * 0.3) + 'C' + x1 + ' ' + (y0 + h * 0.55) + ' ' + (cx + w * 0.2) + ' ' + (y1 - h * 0.18) + ' ' + cx + ' ' + y1 + 'Z"/>';
      case 'triangle': case 'trilliant': case 'trillion': return '<path d="M' + cx + ' ' + y0 + 'L' + x1 + ' ' + y1 + 'H' + x0 + 'Z"/>';
      case 'hexagon': case 'brilliant-hexagon': return '<path d="M' + cx + ' ' + y0 + 'L' + x1 + ' ' + (y0 + h * 0.25) + 'V' + (y1 - h * 0.25) + 'L' + cx + ' ' + y1 + 'L' + x0 + ' ' + (y1 - h * 0.25) + 'V' + (y0 + h * 0.25) + 'Z"/>';
      default: return R(Math.min(w, h) * 0.18);
    }
  };
  var topFig = function (x) {
    var L = +x.L || 0, W = +x.W || 0; if (!(L && W)) return '';
    var lo = Math.min(L, W), hi = Math.max(L, W), slug = slugOf(x), t = tintOf(x);
    var bw = 150, bh = 150; var w, h; if (hi / lo > 1.02 || L >= W) { h = bh; w = bh * lo / hi; } else { w = bw; h = bw * lo / hi; } if (w > bw) { w = bw; }
    var ox = 30 + (bw - w) / 2, oy = 14 + (bh - h) / 2, tab = (+x.table || 58) / 100;
    var tw = w * tab, th = h * tab; var tox = ox + (w - tw) / 2, toy = oy + (h - th) / 2;
    return '<svg viewBox="0 0 220 210" role="img" aria-label="Top view, ' + f2(hi) + ' by ' + f2(lo) + ' millimeters">' +
      '<g fill="' + t.glow + '" fill-opacity=".35" stroke="' + t.line + '" stroke-width="1.6">' + outline(slug, w, h, ox, oy) + '</g>' +
      '<g fill="none" stroke="' + t.line + '" stroke-width="1" stroke-opacity=".55" stroke-dasharray="3 3">' + outline(slug, tw, th, tox, toy) + '</g>' +
      '<g stroke="#5F6468" stroke-width="1"><path d="M' + (ox + w + 14) + ' ' + oy + 'V' + (oy + h) + 'M' + (ox + w + 10) + ' ' + oy + 'h8M' + (ox + w + 10) + ' ' + (oy + h) + 'h8"/><path d="M' + ox + ' ' + (oy + h + 14) + 'H' + (ox + w) + 'M' + ox + ' ' + (oy + h + 10) + 'v8M' + (ox + w) + ' ' + (oy + h + 10) + 'v8"/></g>' +
      '<text x="' + (ox + w + 20) + '" y="' + (oy + h / 2 + 4) + '">' + f2(hi) + '</text><text x="' + (ox + w / 2) + '" y="' + (oy + h + 30) + '" text-anchor="middle">' + f2(lo) + ' mm</text></svg>';
  };
  var sideFig = function (x) {
    var W = Math.min(+x.L || 0, +x.W || 0) || +x.W || 0, D = +x.H || 0, dp = +x.depth || (W && D ? D / W * 100 : 0); if (!dp) return '';
    var t = tintOf(x), PW = 170, ox = 24, oy = 30, tot = PW * dp / 100, g = PW * 0.025, pav = Math.min(PW * 0.43, tot - g - PW * 0.06), cr = Math.max(PW * 0.06, tot - g - pav);
    var tw = PW * ((+x.table || 58) / 100), tx = ox + (PW - tw) / 2, cx = ox + PW / 2;
    var path = 'M' + tx + ' ' + oy + 'H' + (tx + tw) + 'L' + (ox + PW) + ' ' + (oy + cr) + 'V' + (oy + cr + g) + 'L' + cx + ' ' + (oy + cr + g + pav) + 'L' + ox + ' ' + (oy + cr + g) + 'V' + (oy + cr) + 'Z';
    var by = oy + cr + g + pav;
    return '<svg viewBox="0 0 230 ' + Math.round(by + 26) + '" role="img" aria-label="Side view, depth ' + dp.toFixed(1) + ' percent, table ' + (+x.table || 0) + ' percent">' +
      '<path d="' + path + '" fill="' + t.glow + '" fill-opacity=".35" stroke="' + t.line + '" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M' + tx + ' ' + oy + 'L' + (ox + PW * 0.18) + ' ' + (oy + cr) + 'M' + (tx + tw) + ' ' + oy + 'L' + (ox + PW * 0.82) + ' ' + (oy + cr) + 'M' + (ox + PW * 0.18) + ' ' + (oy + cr + g) + 'L' + cx + ' ' + by + 'L' + (ox + PW * 0.82) + ' ' + (oy + cr + g) + '" fill="none" stroke="' + t.line + '" stroke-opacity=".45" stroke-width="1"/>' +
      '<g stroke="#5F6468" stroke-width="1"><path d="M' + tx + ' ' + (oy - 10) + 'H' + (tx + tw) + 'M' + tx + ' ' + (oy - 14) + 'v8M' + (tx + tw) + ' ' + (oy - 14) + 'v8"/><path d="M' + (ox + PW + 14) + ' ' + oy + 'V' + by + 'M' + (ox + PW + 10) + ' ' + oy + 'h8M' + (ox + PW + 10) + ' ' + by + 'h8"/></g>' +
      '<text x="' + cx + '" y="' + (oy - 18) + '" text-anchor="middle">Table ' + (+x.table ? (+x.table).toFixed(0) + '%' : '—') + '</text><text x="' + (ox + PW + 4) + '" y="' + (by + 18) + '" text-anchor="end">Depth ' + dp.toFixed(1) + '%' + (D ? ' · ' + f2(D) + ' mm' : '') + '</text></svg>';
  };
  var measHtml = function (x) {
    var top = topFig(x), side = sideFig(x);
    var rows = [['Length × width × depth', +x.L && +x.W && +x.H ? f2(x.L) + ' × ' + f2(x.W) + ' × ' + f2(x.H) + ' mm' : 'On the IGI report'], ['L/W ratio', +x.ratio ? f2(x.ratio) : '—'], ['Depth', +x.depth ? (+x.depth).toFixed(1) + '%' : '—'], ['Table', +x.table ? (+x.table).toFixed(0) + '%' : '—']];
    if (x.girdle) rows.push(['Girdle', String(x.girdle)]); if (x.culet) rows.push(['Culet', String(x.culet)]);
    var tbl = '<div class="p5-mtw"><table class="p5-mt"><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    return '<div class="p5-mgrid">' + (top ? '<figure class="p5-fig" style="margin:0"><span class="p5-lab">Top view</span>' + top + '</figure>' : '') + (side ? '<figure class="p5-fig" style="margin:0"><span class="p5-lab">Side view</span>' + side + '</figure>' : '') + tbl + '</div>';
  };

  /* ---------------------------------------------------------------- cards (similar / recently viewed) */
  var cardHtml = function (k, y) {
    var media = '', ref = false;
    if (k === 'g') { var gp = ''; try { gp = window.__sjGPhoto ? window.__sjGPhoto(y) : ''; } catch (e) {} media = gp ? '<img loading="lazy" src="' + esc(gp) + '" alt="">' : artHtml({ shape: 'round' }); }
    else { var m = mediaOf(y.id); if (m.ph) { media = '<img loading="lazy" src="' + esc(m.ph) + '" alt="" onerror="window.__sjP5ImgFail(this)">'; ref = !!m.ref; } else media = artHtml(y); }
    var t1 = k === 'g' ? ((+y.wt ? f2(y.wt) + ' ct ' : '') + titleCase(y.type || 'Gemstone')) : f2(y.wt) + ' ct ' + shapeName(y);
    var t2 = k === 'g' ? [titleCase(y.shape || ''), y.color].filter(Boolean).join(' · ') : [colorName(y), y.clar].filter(Boolean).join(' · ');
    var pr = k === 'g' ? money(y.amt) : money(y.price), ppc = k === 'g' ? '' : (+y.ppc ? money0(y.ppc) + '/ct' : '');
    return '<a class="p5-card" data-p5art="' + esc(k === 'd' ? y.id : '') + '" href="#/' + (k === 'g' ? 'gemstone' : 'diamond') + '/' + encodeURIComponent(y.id) + '" data-p5go="' + k + '|' + esc(y.id) + '"><span class="im">' + media + (ref ? '<span class="p5-ref">REF</span>' : '') + '</span><span class="bd"><span class="t">' + esc(t1) + '</span><span class="g">' + esc(t2) + '</span><span class="pr">' + (ppc ? '<span>' + ppc + '</span>' : '<span></span>') + pr + '</span></span></a>';
  };
  var similarOf = function (x) {
    var a = A(); if (!a || !a.state || !a.state.all) return [];
    var pool = a.state.all.filter(function (y) { return y.id !== x.id && y.shape === x.shape && y.inst !== false && (x.fancy ? true : !y.fancy); });
    var dim = function (y) { return Math.abs((+y.L || 0) - (+x.L || 0)) + Math.abs((+y.W || 0) - (+x.W || 0)) + Math.abs((+y.wt || 0) - (+x.wt || 0)) / ((+x.wt || 1) * 0.1); };
    /* fancy colors: same hue first (nearest intensity, then closest size); colorless of the same shape only when fewer than 4 share the hue */
    if (x.fancy) { var xi = fIdx(x.fint); var same = pool.filter(function (y) { return y.fancy && hueKey(y) === hueKey(x); }).sort(function (p, r) { return (Math.abs(fIdx(p.fint) - xi) - Math.abs(fIdx(r.fint) - xi)) * 1000 + dim(p) - dim(r); }).slice(0, 12); var more = same.length >= 4 ? [] : pool.filter(function (y) { return !y.fancy; }).sort(function (p, r) { return dim(p) - dim(r); }).slice(0, 12 - same.length); same.more = more; return same; }
    var sc = function (y) { if (window.__sjSimScore) { var s = window.__sjSimScore(x, y); if (s != null) return s; } return dim(y) + 500; };
    return pool.map(function (y) { return [sc(y), y]; }).sort(function (p, r) { return p[0] - r[0]; }).slice(0, 12).map(function (p) { return p[1]; });
  };
  var recentList = function (id) { var r = []; try { r = JSON.parse(localStorage.getItem('sj_recent_v2') || '[]') || []; } catch (e) {} return r.filter(function (z) { return !(z.k === 'd' && z.id === id); }).map(function (z) { var ap = z.k === 'g' ? G() : A(); var y = ap && ap.byId && ap.byId[z.id]; return y ? [z.k, y] : null; }).filter(Boolean).slice(0, 12); };

  /* ---------------------------------------------------------------- the stage */
  var stageHtml = function (x, m, mode) {
    var refTag = m.ref && !(mode === 'video' && m.ref.mixed) && mode !== 'cert' ? '<span class="p5-ref" title="Reference media from a matching stone (' + esc(m.ref.id) + ')">REFERENCE</span>' : '';
    if (mode === 'photo' && m.ph) return refTag + '<img class="p5-ph" src="' + esc(m.ph) + '" alt="' + esc(f2(x.wt) + ' ct ' + shapeName(x) + (m.ref ? ' — reference photo of a matching stone' : '')) + '" onerror="window.__sjP5StageFail&&window.__sjP5StageFail()"><span class="p5-zh" aria-hidden="true">' + IC.zoom + 'ZOOM</span>';
    if (mode === 'video' && m.vid) { var src = window.__sjVidSrc ? window.__sjVidSrc(m.vid) : m.vid; return refTag + '<div class="sjVidWrap" style="position:absolute;inset:0"><iframe src="' + esc(src) + '" title="360° video of ' + esc(x.id) + '" allow="autoplay; fullscreen"></iframe><div class="sjVidLoad" role="status"' + (m.ph ? ' style="background:#fff url(' + esc(m.ph) + ') center / contain no-repeat"' : '') + '><div class="sjVidLoadIn"><sparkle-loader size="64" progress="0" show-label></sparkle-loader><span>LOADING THE 360° VIDEO</span></div></div></div>'; }
    if (mode === 'cert') return '<div class="p5-certv"><img src="assets/igi-mark.svg" alt="IGI"><span class="p5-lab">IGI report</span><b>' + esc(x.report || 'On request') + '</b><dl><dt>Shape</dt><dd>' + esc(shapeName(x)) + '</dd><dt>Carat</dt><dd>' + f2(x.wt) + '</dd><dt>Color</dt><dd>' + esc(colorName(x)) + '</dd><dt>Clarity</dt><dd>' + esc(x.clar || '—') + '</dd><dt>Growth</dt><dd>' + esc(x.growth || 'On the report') + '</dd></dl>' + (x.report ? '<a class="p5-btn sec" style="height:48px" href="https://api.igi.org/viewpdf.php?r=' + encodeURIComponent(x.report) + '" target="_blank" rel="noopener" data-p5cert="1">View the IGI report ' + IC.ext + '</a>' : '') + '</div>';
    return artHtml(x);
  };
  var thumbsHtml = function (x, m, mode) {
    var t = [];
    if (m.ph) t.push(['photo', 'Photo', '<img src="' + esc(m.ph) + '" alt="">']);
    if (m.vid) t.push(['video', '360°', (m.ph ? '<img src="' + esc(m.ph) + '" alt="">' : artHtml(x)) + IC.play]);
    if (x.report) t.push(['cert', 'IGI', '<img src="assets/igi-mark.svg" alt="" style="width:60%;height:auto">']);
    if (t.length < 2) return '';
    return '<div class="p5-thumbs" role="tablist" aria-label="Media">' + t.map(function (z) { return '<button type="button" role="tab" class="p5-th" data-p5m="' + z[0] + '" aria-selected="' + (z[0] === mode) + '"><span class="b">' + z[2] + '</span>' + z[1] + '</button>'; }).join('') + '</div>';
  };
  var noteHtml = function (x, m) {
    if (m.ref) { var r = A().byId[m.ref.id]; return '<div class="p5-note"><b>Reference ' + (m.ref.photoOnly || !m.vid ? 'photo' : 'photo and video') + '</b> from a matching ' + esc(shapeName(x).toLowerCase()) + (r ? ' (' + esc(f2(r.wt) + ' ct ' + colorName(r) + ' ' + (r.clar || '')) + ')' : '') + '. <button type="button" class="p5-link" data-p5ask="photo">Request this stone’s own</button></div>'; }
    if (!m.ph && !m.vid) return '<div class="p5-note"><button type="button" class="p5-link" data-p5ask="photo">' + IC.cam + 'Request a photo</button></div>';
    return '';
  };

  /* ---------------------------------------------------------------- page html */
  var buyHtml = function (x) {
    var R = retail(x.id), b = R ? null : bundleOf(x.id), hold = !x.inst;
    var chips = '<ul class="p5-chips">' + (x.fancy ? '<li><i class="p5-sw" style="background:' + tintOf(x).glow + '"></i>' + esc(colorName(x)) + '</li>' : '<li><i class="p5-sw" style="background:linear-gradient(135deg,#fff,#DADDE1)"></i>Color ' + esc(colorName(x)) + '</li>') + (x.clar ? '<li>' + esc(x.clar) + '</li>' : '') + (x.cut && CUTN[up(x.cut)] ? '<li>' + esc(CUTN[up(x.cut)]) + ' cut</li>' : '') + (x.growth ? '<li>' + esc(x.growth) + '</li>' : '') + '</ul>';
    var head = '<div class="p5-trow"><h1 class="p5-title">' + f2(x.wt) + ' ct ' + esc(shapeName(x)) + '</h1>' + (R ? '' : '<div class="p5-pn"><button type="button" data-p5nav="-1" aria-label="Previous diamond">' + IC.prev + '</button><button type="button" data-p5nav="1" aria-label="Next diamond">' + IC.next + '</button></div>') + '</div>' + (R ? '' : '<div class="p5-pos" data-p5pos></div>') + chips;
    if (R) {
      var who = String(R.who || '').trim(); var whoH = who ? esc(who) : 'your jeweler'; var em = /([^\s,]+@[^\s,]+)/.exec(who), ph = /(\+?\d[\d\s().-]{7,}\d)/.exec(who); if (em) whoH = whoH.replace(esc(em[1]), '<a href="mailto:' + esc(em[1]) + '">' + esc(em[1]) + '</a>'); else if (ph) whoH = whoH.replace(esc(ph[1]), '<a href="tel:' + esc(ph[1].replace(/[^\d+]/g, '')) + '">' + esc(ph[1]) + '</a>');
      return head + '<div class="p5-price" style="grid-template-columns:1fr"><div><span class="p5-lab">Price</span><b>' + '$' + Math.round(retailOf(x.price, R.f)).toLocaleString('en-US') + '</b></div></div>' +
        '<div class="p5-ids"><span>IGI report <b style="color:var(--ink);font-weight:600">' + esc(x.report || 'on request') + '</b></span></div>' +
        '<div class="p5-rtl"><span class="p5-lab">Interested in this stone?</span><p>Ask ' + whoH + ' — they can hold it, set it, or show you a few like it.</p></div>';
    }
    var price = b ? '<div class="p5-price"><div><span class="p5-lab">Bundle per carat</span><b>$' + esc(b.r) + '<small>/ct</small></b>' + (+x.ppc ? '<span class="p5-was">$' + esc(Math.round(x.ppc)) + '/ct on its own</span>' : '') + '</div><div><span class="p5-lab">Bundle of 20</span><b>' + money(b.p) + '</b><span class="p5-was">' + (+b.ct ? (+b.ct).toFixed(2) + ' ct total' : '') + '</span></div></div>'
      : '<div class="p5-price"><div><span class="p5-lab">Price per carat</span><b>' + money0(x.ppc) + '<small>/ct</small></b></div><div><span class="p5-lab">Total</span><b>' + money(x.price) + '</b></div></div>';
    var ids = '<div class="p5-ids"><button type="button" class="p5-cp" data-p5copy="' + esc(x.id) + '" aria-label="Copy stock number ' + esc(x.id) + '">Stock # <b>' + esc(x.id) + '</b>' + IC.copy + '</button>' + (x.report ? '<button type="button" class="p5-cp" data-p5copy="' + esc(x.report) + '" aria-label="Copy IGI report number ' + esc(x.report) + '">IGI <b>' + esc(x.report) + '</b>' + IC.copy + '</button>' : '') + '</div>';
    var avail = b ? '<p class="p5-avail bun"><i></i><span>Sold as part of 20-stone bundle <span style="white-space:nowrap">' + esc(b.id) + '</span> — not on its own while it’s in the bundle.</span></p>'
      : hold ? '<p class="p5-avail hold"><i></i><span>On hold for another buyer. Add it to your inquiry and we’ll tell you the moment it frees up.</span></p>'
        : '<p class="p5-avail"><i></i><span>In stock · ships in about 2 business days</span></p>';
    var cta = b ? '<div class="p5-cta"><button type="button" class="p5-btn pri" data-p5bun="add">' + IC.cart + '<span class="lb">Add bundle to cart</span></button><button type="button" class="p5-btn sec" data-bview="' + esc(b.id) + '" data-bstone="' + esc(x.id) + '">See all 20 stones</button><button type="button" class="p5-btn sec" data-p5ask="ask"><span data-p5asklbl>Ask about this stone</span></button></div>'
      : '<div class="p5-cta"><button type="button" class="p5-btn pri" data-p5add="1" aria-pressed="false"></button><button type="button" class="p5-btn sec" data-p5ask="ask"><span data-p5asklbl>Ask about this stone</span></button></div>';
    var acts = '<div class="p5-acts"><button type="button" class="p5-act sv" data-p5save="1" aria-pressed="false">' + IC.heart + '<span>Save</span></button><button type="button" class="p5-act" data-p5cmp="1" aria-pressed="false">' + IC.cmp + '<span>Compare</span></button><button type="button" class="p5-act">' + IC.share + '<span>Share</span><span class="sjShareBtn p5-hit" data-k="d" aria-hidden="true"></span></button><button type="button" class="p5-act" data-p5match="1">' + IC.match + '<span>Find a match</span></button></div>';
    return head + price + ids + avail + '<p class="p5-req" data-p5req hidden></p>' + cta + acts;
  };
  var pageHtml = function (x) {
    var R = retail(x.id);
    var cert = '<section class="p5-sec" aria-labelledby="p5h-cert"><h2 class="p5-h" id="p5h-cert">Certificate</h2><div class="p5-cert"><img src="assets/igi-mark.svg" alt="IGI"><div><span class="p5-lab">IGI report</span><div class="n">' + esc(x.report || 'Report on request') + '</div><div class="d">Lab-grown diamond' + (x.growth ? ' · ' + esc(x.growth) + ' growth' : '') + ' · ' + f2(x.wt) + ' ct ' + esc(shapeName(x).toLowerCase()) + '</div></div>' + (x.report ? '<a class="p5-btn sec" href="https://api.igi.org/viewpdf.php?r=' + encodeURIComponent(x.report) + '" target="_blank" rel="noopener" data-p5cert="1">View the report ' + IC.ext + '</a>' : '<button type="button" class="p5-btn sec" data-p5ask="ask">Ask for the report</button>') + '</div></section>';
    var rbar = R ? '<div class="p5-rbar"><b>' + esc(R.who ? String(R.who).split(/[·|,]/)[0].trim() : 'A stone picked for you') + '</b><span>IGI-certified lab-grown diamond</span></div>' : '';
    return rbar + '<div class="p5-wrap"><div class="p5-hero"><section class="p5-media" aria-label="Photos and video"><div class="p5-stage" data-p5stage></div><div class="p5-under" data-p5under></div></section><section class="p5-buy" aria-label="Price and actions">' + buyHtml(x) + '</section></div>' +
      '<section class="p5-sec" aria-labelledby="p5h-ag"><h2 class="p5-h" id="p5h-ag">At a glance</h2>' + tilesHtml(x) + '</section>' +
      '<section class="p5-sec" aria-labelledby="p5h-ms"><h2 class="p5-h" id="p5h-ms">Measurements</h2>' + measHtml(x) + '</section>' + cert +
      (R ? '' : '<section class="p5-sec" data-p5sim hidden aria-labelledby="p5h-sim"><h2 class="p5-h" id="p5h-sim">Similar stones in stock<span class="p5-arw"><button type="button" data-p5car="-1" aria-label="Scroll similar stones back">' + IC.prev + '</button><button type="button" data-p5car="1" aria-label="Scroll similar stones forward">' + IC.next + '</button></span></h2><div class="p5-row" data-p5main></div><h3 class="p5-sub" data-p5moreh hidden>More ' + esc(SHN[x.shape] ? SHN[x.shape].toLowerCase() : String(x.shape || 'diamond').replace(/-/g, ' ')) + 's</h3><div class="p5-row" data-p5more hidden></div></section><section class="p5-sec" data-p5rec hidden aria-labelledby="p5h-rec"><h2 class="p5-h" id="p5h-rec">Recently viewed<span class="p5-arw"><button type="button" data-p5car="-1" aria-label="Scroll recently viewed back">' + IC.prev + '</button><button type="button" data-p5car="1" aria-label="Scroll recently viewed forward">' + IC.next + '</button></span></h2><div class="p5-row"></div></section>') +
      '</div>' + (R ? '' : '<div class="p5-sbar" role="region" aria-label="Price and add to cart"><div class="pp" data-p5sbp></div><button type="button" class="p5-btn pri" data-p5add="1" aria-pressed="false"></button></div>');
  };

  /* ---------------------------------------------------------------- render + sync */
  var drawStage = function () {
    var el = P.el; if (!el) return; var x = cur(); if (!x) return; var st = el.querySelector('[data-p5stage]'), un = el.querySelector('[data-p5under]'); if (!st) return;
    st.classList.remove('zoom'); P.zoom = false;
    st.innerHTML = stageHtml(x, P.media, P.mode); un.innerHTML = thumbsHtml(x, P.media, P.mode) + noteHtml(x, P.media);
    if (P.mode === 'video' && window.__sjVidLoading) { try { window.__sjVidLoading(st); } catch (e) {} }
  };
  var render = function (x) {
    var d = dlgD(); if (!d) return;
    var el = document.getElementById('sjP5'); if (!el) { el = document.createElement('div'); el.id = 'sjP5'; el.setAttribute('role', 'main'); document.body.appendChild(el); bind(el); }
    P.el = el; P.id = x.id; P.media = mediaOf(x.id); P.mode = P.media.ph ? 'photo' : P.media.vid ? 'video' : 'art'; P.simIds = []; P.recKey = '';
    el.setAttribute('data-id', x.id); el.innerHTML = pageHtml(x); drawStage(); el.scrollTop = 0; sync(true);
  };
  var setTxt = function (n, t) { if (n && n.textContent !== t) n.textContent = t; };
  var sync = function (force) {
    var el = P.el, x = cur(); if (!el || !x) return; var id = x.id;
    /* media: if a look-alike turned up after the first paint (decisions file, photos index), redraw the stage once */
    var m = P.failed === id ? P.media : mediaOf(id); if ((m.ph !== P.media.ph || m.vid !== P.media.vid) && P.mode !== 'video') { P.media = m; if (P.mode === 'art' || (P.mode === 'photo' && !m.ph)) P.mode = m.ph ? 'photo' : m.vid ? 'video' : 'art'; drawStage(); }
    var on = inCart(id), hold = !x.inst;
    [].forEach.call(el.querySelectorAll('[data-p5add]'), function (b) { var k = (on ? 1 : 0) + '|' + (hold ? 1 : 0); if (b.getAttribute('data-k') === k) return; b.setAttribute('data-k', k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.innerHTML = on ? IC.check + '<span class="lb">' + (hold ? 'In your inquiry' : 'In your cart') + '</span><span class="rm">Remove</span>' : (hold ? IC.inq : IC.cart) + '<span class="lb">' + (hold ? 'Add to inquiry' : 'Add to cart') + '</span>'; b.setAttribute('aria-label', on ? (hold ? 'In your inquiry — remove' : 'In your cart — remove') : (hold ? 'Add to inquiry' : 'Add to cart')); });
    var as = askState(); setTxt(el.querySelector('[data-p5asklbl]'), as === 'ASK' ? 'Ask about this stone' : /^ASKED/.test(as) ? 'Asked ✓ · ask again' : 'Ask about this stone');
    var sb0 = el.querySelector('[data-p5save]'); if (sb0) { var canSave = !!(hiddenBar() && hiddenBar().querySelector('.sjHeart')); if (sb0.hidden === canSave) sb0.hidden = !canSave; }
    var sv = isSaved(id), sb = el.querySelector('[data-p5save]'); if (sb && sb.getAttribute('aria-pressed') !== String(sv)) { sb.setAttribute('aria-pressed', String(sv)); setTxt(sb.querySelector('span'), sv ? 'Saved' : 'Save'); sb.setAttribute('aria-label', sv ? 'Saved — remove from saved' : 'Save for later'); }
    var cm = inCmp(id), cb = el.querySelector('[data-p5cmp]'); if (cb && cb.getAttribute('aria-pressed') !== String(cm)) { cb.setAttribute('aria-pressed', String(cm)); setTxt(cb.querySelector('span'), cm ? 'In compare' : 'Compare'); }
    setTxt(el.querySelector('[data-p5pos]'), posText());
    var rq = el.querySelector('[data-p5req]'); if (rq) { var a = A(), r = a && a.reqMap ? a.reqMap()[id] : null; var t = r ? 'Previously requested · #' + r : ''; setTxt(rq, t); rq.hidden = !t; }
    var bp = el.querySelector('[data-p5sbp]'); if (bp) { var b = bundleOf(id); var h = b ? '<b>$' + esc(b.r) + '/ct</b><span>Bundle · ' + money(b.p) + '</span>' : '<b>' + money0(x.ppc) + '/ct</b><span>' + money(x.price) + ' total</span>'; if (bp.getAttribute('data-h') !== h) { bp.setAttribute('data-h', h); bp.innerHTML = h; } var sbb = el.querySelector('.p5-sbar [data-p5add]'); if (b && sbb) { sbb.removeAttribute('data-p5add'); sbb.setAttribute('data-p5bun', 'add'); sbb.innerHTML = IC.cart + '<span class="lb">Add bundle</span>'; } }
    document.body.classList.toggle('p5bar', !!el.querySelector('.p5-sbar'));
    /* similar + recent (lazy: the full inventory may arrive after the page) */
    var ss = el.querySelector('[data-p5sim]'); if (ss && (force || !P.simIds.length)) { var sim = similarOf(x), more = sim.more || []; if (sim.length || more.length) { P.simIds = sim.concat(more).map(function (y) { return y.id; }); var mr = ss.querySelector('[data-p5main]'), xr = ss.querySelector('[data-p5more]'), xh = ss.querySelector('[data-p5moreh]'); mr.innerHTML = sim.map(function (y) { return cardHtml('d', y); }).join(''); mr.hidden = !sim.length; xr.innerHTML = more.map(function (y) { return cardHtml('d', y); }).join(''); xr.hidden = xh.hidden = !more.length; ss.hidden = false; } }
    var rs = el.querySelector('[data-p5rec]'); if (rs) { var rl = recentList(id); var rk = rl.map(function (z) { return z[0] + z[1].id; }).join(','); if (rk !== P.recKey) { P.recKey = rk; rs.querySelector('.p5-row').innerHTML = rl.map(function (z) { return cardHtml(z[0], z[1]); }).join(''); rs.hidden = !rl.length; } }
  };

  /* ---------------------------------------------------------------- events */
  var copy = function (btn, v) { var done = function () { btn.classList.add('ok'); var b = btn.querySelector('b'); var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; btn.classList.remove('ok'); }, 1400); }; try { navigator.clipboard.writeText(v).then(done, function () { window.prompt('Copy:', v); }); } catch (e) { window.prompt('Copy:', v); } };
  var bind = function (el) {
    el.addEventListener('click', function (e) {
      var t = e.target; var x = cur(); if (!x) return; var a = A();
      var th = t.closest('[data-p5m]'); if (th) { P.mode = th.getAttribute('data-p5m'); drawStage(); try { a.ev && a.ev(P.mode === 'video' ? 'video_opened' : P.mode === 'cert' ? 'igi_report_opened' : 'photo_opened', { stock: x.id }); } catch (z) {} return; }
      var img = t.closest('.p5-stage img.p5-ph'); if (img) { var st = img.parentNode; var r = st.getBoundingClientRect(); st.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); st.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); st.classList.toggle('zoom'); return; }
      var nv = t.closest('[data-p5nav]'); if (nv) { var d = dlgD(); var b = d && d.querySelector('button[aria-label="' + (nv.getAttribute('data-p5nav') === '1' ? 'Next' : 'Previous') + ' diamond"]'); if (b) b.click(); return; }
      var ad = t.closest('[data-p5add]'); if (ad) { var hb = hiddenBar(); var hAdd = hb && hb.querySelector('.add'); if (hAdd && hAdd.style.display !== 'none') hAdd.click(); else if (a.togglePick) { a.togglePick(x.id); if (!x.inst && !inCart(x.id) && window.__sjAsk) setTimeout(function () { window.__sjAsk(x.id, 'Diamond', { inquiry: true }); }, 250); } setTimeout(function () { sync(); }, 60); return; }
      var bu = t.closest('[data-p5bun]'); if (bu) { var d2 = dlgD(); var ba = d2 && d2.querySelector('.sjBPitch [data-badd]'); if (ba) ba.click(); else { var bb = bundleOf(x.id); var v = document.createElement('button'); v.setAttribute('data-bview', bb ? bb.id : ''); v.setAttribute('data-bstone', x.id); v.style.display = 'none'; el.appendChild(v); v.click(); v.remove(); } return; }
      var ak = t.closest('[data-p5ask]'); if (ak) { if (window.__sjAsk) window.__sjAsk(x.id, 'Diamond', {}); return; }
      var sv = t.closest('[data-p5save]'); if (sv) { var tmp = document.createElement('button'); tmp.setAttribute('data-sjsave', 'd|' + x.id); tmp.style.display = 'none'; el.appendChild(tmp); tmp.click(); tmp.remove(); setTimeout(sync, 80); setTimeout(sync, 800); return; }
      var cp = t.closest('[data-p5cmp]'); if (cp) { var c = (a.state.cmp || []).slice(); var has = c.indexOf(x.id) >= 0; try { a.ev && a.ev(has ? 'compare_removed' : 'compare_added', { stock: x.id }); } catch (z) {} a.setState({ cmp: has ? c.filter(function (z) { return z !== x.id; }) : c.concat([x.id]).slice(-4) }); setTimeout(sync, 60); return; }
      var mt = t.closest('[data-p5match]'); if (mt) { var hb2 = hiddenBar(); var mb = hb2 && hb2.querySelector('.sjMatchBtn'); if (mb) mb.click(); return; }
      var cy = t.closest('[data-p5copy]'); if (cy) { copy(cy, cy.getAttribute('data-p5copy')); return; }
      var car = t.closest('[data-p5car]'); if (car) { var row = car.closest('.p5-sec').querySelector('.p5-row:not([hidden])'); if (row) row.scrollBy({ left: Number(car.getAttribute('data-p5car')) * Math.max(200, row.clientWidth - 80), behavior: 'smooth' }); return; }
      var ce = t.closest('[data-p5cert]'); if (ce) { try { a.ev && a.ev('igi_report_opened', { stock: x.id }); } catch (z) {} return; }
      var go = t.closest('[data-p5go]'); if (go && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); var p = go.getAttribute('data-p5go').split('|'); if (p[0] === 'g') { if (window.__sjOpenPage) window.__sjOpenPage('g', p[1]); return; } try { history.pushState(null, '', '#/diamond/' + encodeURIComponent(p[1])); } catch (z) {} try { a.openDetail ? a.openDetail(p[1]) : a.setState({ detail: p[1] }); } catch (z) {} return; }
    });
    el.addEventListener('mousemove', function (e) { var st = e.target.closest && e.target.closest('.p5-stage.zoom'); if (!st) return; var r = st.getBoundingClientRect(); st.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); st.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); });
  };

  /* ---------------------------------------------------------------- outside the page: quiet no-photo art, recent cards */
  var decorateOutside = function () {
    var a = A(); if (!a || !a.byId) return;
    /* grid cards: tinted line art instead of the purple icon */
    [].forEach.call(document.querySelectorAll('.sjCard[data-id] .sjPh'), function (ph) { if (ph.querySelector('img.ph')) { if (ph.classList.contains('p5noph')) { ph.classList.remove('p5noph'); var o = ph.querySelector(':scope > .p5-art'); if (o) o.remove(); } return; } var c = ph.closest('.sjCard'); var id = c.getAttribute('data-id'); var x = a.byId[id]; if (!x) return; if (ph.getAttribute('data-p5') === id) return; ph.setAttribute('data-p5', id); var ic = ph.querySelector(':scope > .ico'); if (ic) ic.style.display = 'none'; var o2 = ph.querySelector(':scope > .p5-art'); if (o2) o2.remove(); ph.insertAdjacentHTML('afterbegin', artHtml(x)); ph.classList.add('p5noph'); });
    /* "NO PHOTO YET" captions in similar / recent / saved: replace with the art, no caption */
    [].forEach.call(document.querySelectorAll('.sjPDPsim .im > span, .sjRecent .im > span, #sjSaved .ph > span, .sjSavedPanel .ph > span'), function (s) { if (!/NO PHOTO YET/i.test(s.textContent || '')) return; var host = s.closest('a,[data-sjopen],.it'); var href = (host && (host.getAttribute('href') || host.getAttribute('data-sjopen') || (host.querySelector('[data-sjopen]') || {}).getAttribute && host.querySelector('[data-sjopen]').getAttribute('data-sjopen'))) || ''; var m = /(?:diamond\/|d\|)([^|#?]+)$/.exec(decodeURIComponent(href)); var x = m && a.byId[m[1]]; var wrap = document.createElement('span'); wrap.innerHTML = x ? artHtml(x) : artHtml({ shape: 'round' }); s.replaceWith(wrap.firstChild); });
    /* recently viewed cards (list pages): no redundant DIAMOND badge; fancy stones show their color, not "Color —" */
    [].forEach.call(document.querySelectorAll('.sjRecent a[href*="#/diamond/"]'), function (c) { var k = c.querySelector(':scope > .k'); if (k && !k.classList.contains('p5hide')) k.classList.add('p5hide'); if (c.getAttribute('data-p5c')) return; var m = /#\/diamond\/(.+)$/.exec(c.getAttribute('href') || ''); var x = m && a.byId[decodeURIComponent(m[1])]; if (!x) return; c.setAttribute('data-p5c', '1'); var sm = c.querySelector('small'); if (sm && x.fancy && /Color\s+—/.test(sm.textContent)) sm.textContent = [colorName(x), x.clar || '—'].join(' · '); });
  };

  /* ---------------------------------------------------------------- main loop */
  var tick = function () {
    ensureCss(); wrapLookups();
    var d = dlgD(), a = A();
    var onPage = !!(d && a && a.state && a.state.detail && document.body && document.body.classList.contains('sjPDPon') && /^#\/diamond\//i.test(location.hash || '') || (d && window.__sjRetail && window.__sjRetail.k !== 'g' && document.body.classList.contains('sjPDPon')));
    if (!onPage) { if (d) d.classList.remove('p5on'); var o = document.getElementById('sjP5'); if (o) o.remove(); if (document.body) document.body.classList.remove('p5bar'); P.id = ''; P.el = null; try { decorateOutside(); } catch (e) {} return; }
    var x = cur(); if (!x) return;
    if (!d.classList.contains('p5on')) d.classList.add('p5on');
    var el = document.getElementById('sjP5');
    if (!el || P.id !== x.id || P.el !== el) render(x); else sync(false);
    try { decorateOutside(); } catch (e) {}
  };
  /* Escape closes the open pop-up (share, ask, bundle) without also leaving the page */
  window.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !document.getElementById('sjP5')) return; var m = document.querySelector('#sjShare,#sjAsk,#sjBModal.on'); if (!m) return; e.stopImmediatePropagation(); e.preventDefault(); var x = m.querySelector('.x,[aria-label="Close"],[aria-label="Close details"]'); if (x) x.click(); else m.remove(); }, true);
  setInterval(function () { try { tick(); } catch (e) { window.__sjP5Err = e && (e.stack || e.message); } }, 200);
})();
