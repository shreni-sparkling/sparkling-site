/* Polish pass: account surfaces (portal, order tracking). Self-contained: injects its own CSS, decorates DOM.
   The page swaps its whole document after load, so state lives on window and the style tag is re-added when missing. */
(function () {
  if (window.__sjPolAcct) return; window.__sjPolAcct = 1;
  var P = '#sjPortal:not(#sjPolX)', T = '#sjTrack:not(#sjPolX)', css = [];
  var add = function (s) { css.push(s); };
  /* ---------- buttons: one height, one radius, nowrap ---------- */
  add(P + ' .btn{min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;white-space:nowrap}');
  add(P + ' .pill{white-space:nowrap}');
  add(P + ' .act{display:flex;flex-wrap:wrap;gap:10px;align-items:center}');
  /* ---------- order rows: one column definition for every row ---------- */
  add(P + ' .ord{display:grid;grid-template-columns:minmax(0,1fr) 190px;column-gap:24px;row-gap:10px;align-items:start;padding:18px 0}');
  add(P + ' .ord>div:first-child{min-width:0;container-type:inline-size}');
  add(P + ' .ord>div:nth-child(2){min-width:0;text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:6px}');
  add(P + ' .ord>div:nth-child(2)>div:first-child{font-variant-numeric:tabular-nums;white-space:nowrap}');
  add(P + ' .ord .sjOrdAct{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:10px;margin-top:4px}');
  add(P + ' .ord .sjOrdAct button{min-height:44px;padding:0 18px;box-sizing:border-box;white-space:nowrap}');
  /* step strip: 7 equal tracks on wide rows, a segmented bar plus one line of text when narrow */
  add(P + ' .ord .stpN{font-size:12px;letter-spacing:.4px;font-weight:700;color:#3f2a57;margin:10px 0 6px}');
  add(P + ' .ord .steps{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:0}');
  add(P + ' .ord .steps span{box-sizing:border-box;text-align:center;font-size:10px;letter-spacing:.6px;padding:6px 2px;overflow:hidden;text-overflow:clip;white-space:nowrap}');
  add(P + ' .ord .steps span.bad{grid-column:1/-1;text-align:left;padding:6px 10px}');
  add('@container (max-width:520px){' + P + ' .ord .steps span:not(.bad){font-size:0;letter-spacing:0;padding:0;height:6px}' + P + ' .ord .stpN{margin-top:8px}}');
  /* documents: label, link, date on shared tracks */
  add(P + ' .odocs{display:grid;gap:8px;margin-top:12px}');
  add(P + ' .odoc{display:grid;grid-template-columns:84px minmax(0,1fr) auto;gap:4px 12px;align-items:center;min-width:0}');
  add(P + ' .odoc .k{text-align:center;box-sizing:border-box;width:84px}');
  add(P + ' .odoc>span:nth-child(2),' + P + ' .odoc>a{min-width:0;overflow-wrap:anywhere}');
  add(P + ' .odoc>.muted{font-variant-numeric:tabular-nums;white-space:nowrap}');
  add(P + ' .osign{max-width:560px;width:100%;box-sizing:border-box}');
  add(P + ' .osign canvas.sjSigPad{width:100%;height:140px;display:block;box-sizing:border-box}');
  add(P + ' .osign input[type=text],' + P + ' .osign select{width:100%;box-sizing:border-box;min-height:44px}');
  /* dashboard recent requests */
  add(P + ' .rqi{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center}');
  /* history, team and profile tables */
  add(P + ' table.t{width:100%;table-layout:auto;border-collapse:collapse}');
  add(P + ' table.t th,' + P + ' table.t td{padding:10px 12px;vertical-align:middle}');
  add(P + ' table.t td select.in{width:100%;min-width:110px}');
  add(P + ' small,' + P + ' td small{overflow-wrap:anywhere}');
  add(P + ' .card>table.t{display:table}');
  /* team table on phones: each person becomes a small card (name + role, then actions) */
  add('@media (max-width:640px){' + P + ' table.t:has(th:empty){display:block}' + P + ' table.t:has(th:empty) tbody,' + P + ' table.t:has(th:empty) tr{display:block}' + P + ' table.t:has(th:empty) tr:has(th){display:none}' + P + ' table.t:has(th:empty) tr:not(:has(th)){display:grid;grid-template-columns:minmax(0,1fr) 120px;gap:4px 12px;padding:12px 0;border-top:1px solid #E4E5E6;align-items:center}' + P + ' table.t:has(th:empty) td{display:block;padding:0;border:0}' + P + ' table.t:has(th:empty) td:nth-child(3){font-size:0}' + P + ' table.t:has(th:empty) td:nth-child(3) button{font-size:13px}' + P + ' table.t:has(th:empty) td:nth-child(3){grid-column:1/-1;display:flex;flex-wrap:wrap;gap:0 12px}}');
  /* touch: stand-alone link buttons get a real target */
  add('@media (hover:none),(max-width:820px){' + P + ' button.l,' + P + ' .ord a.l,' + P + ' .odoc a.l{min-height:44px;display:inline-flex;align-items:center}' + P + ' .in,' + P + ' input:not([type=checkbox]):not([type=radio]),' + P + ' select{min-height:44px;box-sizing:border-box}}');
  add('@media (max-width:640px){' + P + ' .ord{grid-template-columns:minmax(0,1fr)}' + P + ' .ord>div:nth-child(2){flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;text-align:left}' + P + ' .odoc{grid-template-columns:84px minmax(0,1fr)}' + P + ' .odoc>.muted{grid-column:2}}');
  /* ---------- onboarding component (inline-styled, so attribute selectors with !important) ---------- */
  add(P + ' label[style*="white-space: nowrap"]{white-space:normal!important}');
  add('@media (max-width:480px){' + P + ' button>span[style*="letter-spacing: 1.2px"][style*="max-width: 100%"]{letter-spacing:.4px!important;text-overflow:clip!important;overflow:visible!important}}');
  /* ---------- round 2: layout never wider than the screen, one spacing scale, aligned headings ---------- */
  add('@media (max-width:820px){' + P + ' .lay,' + P + ' .auth{grid-template-columns:minmax(0,1fr)}' + P + ' .lay>*{min-width:0}' + P + ' .side{scrollbar-width:none;gap:4px}' + P + ' .side::-webkit-scrollbar{display:none}}');
  add(P + ' .side button small{margin-left:10px}');
  add(P + ' .card{padding:20px 24px;margin-bottom:16px}');
  add('@media (max-width:640px){' + P + ' .card{padding:16px}' + P + ' .pwrap{padding:12px 16px 40px}}');
  add(P + ' .two{gap:16px}');
  add(P + ' h1{margin:0 0 8px;line-height:1.15}' + P + ' h2{line-height:1.3}');
  add(P + ' .eyb{margin:0 0 8px;line-height:1.3}');
  add(P + ' .muted{line-height:1.5}');
  add(P + ' .rqi{padding:10px 0}' + P + ' .rqi>div:first-child{min-width:0}' + P + ' .rqi>div:first-child>b{display:block;font-variant-numeric:tabular-nums}' + P + ' .rqi .muted{display:block}');
  add(P + ' .rqi .pill{margin:0;justify-self:end;text-align:center}');
  add(P + ' .card .t.sm th{width:96px;white-space:nowrap}' + P + ' .card .t.sm td{overflow-wrap:anywhere}');
  add(P + ' .card>a.l[download]{float:none;display:block;text-align:right;margin:-6px 0 10px}');
  /* history: description column + amount column share the same right edge on every line */
  add(P + ' .sjHl{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:16px;align-items:center}' + P + ' .sjHlr{justify-content:flex-end}' + P + ' .sjHlr>b{min-width:88px;text-align:right;font-variant-numeric:tabular-nums}' + P + ' .sjHdh>b{font-variant-numeric:tabular-nums;min-width:88px;text-align:right}');
  add(P + ' .sjHl{grid-template-columns:minmax(0,1fr) 96px 136px}' + P + ' .sjHlr{display:contents}' + P + ' .sjHlr>b{grid-column:2}' + P + ' .sjHlr>button,' + P + ' .sjHlr>.sjReQ{grid-column:3;justify-self:end}' + P + ' .sjHlr>.sjReQ{grid-column:2/4}');
  add('@media (max-width:560px){' + P + ' .sjHl{grid-template-columns:minmax(0,1fr) auto}' + P + ' .sjHlm{grid-column:1/-1}' + P + ' .sjHlr>b{grid-column:1;text-align:left;justify-self:start}' + P + ' .sjHlr>button{grid-column:2}}');
  /* order totals + order rows: orders with action buttons keep the same two tracks */
  add(P + ' .ord>div:nth-child(2) a.l,' + P + ' .ord>div:nth-child(2) button.l{white-space:nowrap}');
  add('@container (max-width:640px){' + P + ' .ord .steps span:not(.bad){font-size:0;letter-spacing:0;padding:0;height:6px}' + P + ' .ord .stpN{margin-top:8px}}');
  /* ---------- onboarding component round 2 ---------- */
  add('@media (max-width:640px){' + P + ' main span[style*="white-space: nowrap"]:not(button span),' + P + ' #guar-q{white-space:normal!important}' + P + ' main>div,' + P + ' main>div>div{min-width:0}}');
  add('@media (max-width:480px){' + P + ' nav[aria-label="Application progress"] button>span:last-child{font-size:9.5px!important;letter-spacing:.3px!important;text-overflow:clip!important;overflow:visible!important}' + P + ' div[style*="grid-template-columns: repeat(4, minmax(0px, 1fr))"][style*="gap: 4px"]{grid-template-columns:repeat(2,minmax(0,1fr))!important}' + P + ' div[style*="position: sticky"][style*="bottom: 0"]{box-sizing:border-box;max-width:100%}}');
  add('@media (max-width:420px){' + P + ' div[style*="grid-template-columns: minmax(0px, 180px) minmax(0px, 1fr)"]{grid-template-columns:minmax(0,38%) minmax(0,1fr)!important}' + P + ' div[style*="grid-template-columns: minmax(0px, 180px) minmax(0px, 1fr)"]>span{overflow-wrap:anywhere}}');
  add('@media (max-width:560px){' + P + ' .rq[style*="minmax(0,1fr) auto"]{grid-template-columns:minmax(0,1fr)!important}' + P + ' .rq[style*="minmax(0,1fr) auto"]>div:last-child{text-align:left!important}' + P + ' .rq .btn[style*="height:30px"]{height:44px!important;padding:0 14px!important}}');
  add(P + ' .rq .btn[style*="height:30px"]{min-height:32px}');
  add(P + ' .rqc input[type=file]{max-width:100%}' + P + ' .rqc .rq>*,' + P + ' .rqc .rqf>*{min-width:0}');
  add(P + ' div[style*="grid-template-columns: repeat(4, minmax(0px, 1fr))"][style*="gap: 4px"] button{min-height:44px}');
  /* ---------- touch targets (phones and tablets): 44px, without moving anything ---------- */
  add('@media (max-width:900px){' + P + ' .side button{min-height:44px;padding-top:13px;padding-bottom:13px}' + P + ' a.l[download]{display:inline-flex;align-items:center;min-height:44px}' + P + ' button.l,' + P + ' a.l{min-width:44px}' + P + ' input[type=checkbox]{width:22px!important;height:22px!important}' + P + ' #sjOnb button:not(.scpk){min-height:44px!important;min-width:44px}' + P + ' #sjOnb a.scp0{min-height:44px!important;display:inline-flex;align-items:center;justify-content:center}' + P + ' #sjOnb button.scpk{box-sizing:content-box!important;padding:11px!important;margin:-11px!important;min-width:0!important;min-height:0!important}' + P + ' .btn[style*="height:30px"]{height:44px!important}' + P + ' #sjOnb input[type=checkbox]{width:22px!important;height:22px!important}}');
  add('@media (max-width:360px){' + P + ' div[style*="position: sticky"][style*="bottom: 0"] button,' + P + ' div[style*="position: sticky"][style*="bottom: 0"] a{padding-left:12px!important;padding-right:12px!important;letter-spacing:.8px!important}' + P + ' div[style*="position: sticky"][style*="bottom: 0"]{gap:8px!important}}');
  add('@media (max-width:640px){' + P + ' main span[style*="display: flex"][style*="letter-spacing"]{flex-wrap:wrap}' + P + ' main span[style*="display: flex"][style*="letter-spacing"] span{white-space:normal!important}}');
  add(P + ' input[type=checkbox]{flex:none}' + P + ' .rqf label.f{min-width:0;max-width:100%}' + P + ' .rqf input[type=file]{width:100%;max-width:100%}' + P + ' .rqf .f span{overflow-wrap:anywhere}');
  /* ---------- public tracking page ---------- */
  add(T + ' .tin{box-sizing:border-box;width:calc(100% - 32px);max-width:720px;padding:28px 24px}');
  add(T + ' .steps{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;margin:8px 0 12px}');
  add(T + ' .steps span{text-align:center;padding:6px 0;font-size:9px;letter-spacing:.4px;overflow:hidden;white-space:nowrap}');
  add(T + ' .stpN{font-size:12px;letter-spacing:.4px;font-weight:700;color:#3f2a57;margin:12px 0 6px}');
  add('@media (max-width:560px){' + T + ' .steps span{font-size:0;letter-spacing:0;padding:0;height:6px}' + T + ' .tin{padding:22px 18px;margin:16px auto}' + T + ' .st{flex-direction:column;gap:4px}}');
  add(T + ' .tdocs{display:grid;gap:8px;margin:10px 0}');
  add(T + ' .tdoc{display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;align-items:center;font-size:14px;color:#5F6468}');
  add(T + ' .tdoc .k{text-align:center;font-size:10px;letter-spacing:1.4px;font-weight:700;background:#EFEFF1;color:#261d3d;padding:5px 0}');
  add(T + ' .lg{display:inline-flex;align-items:center;min-height:44px}' + T + ' .lg img{height:34px!important;width:auto!important;max-width:100%;object-fit:contain;display:block}');
  add(T + ' a[href^="tel:"]{font-size:inherit!important;display:inline!important;gap:0!important;min-height:0!important;padding:0!important;width:auto!important;height:auto!important;white-space:nowrap}' + T + ' a[href^="tel:"] svg,' + T + ' a[href^="tel:"]::before,' + T + ' a[href^="tel:"]::after{display:none!important;content:none!important}');
  add(T + ' .btn{min-height:44px;box-sizing:border-box;display:inline-flex;align-items:center}');
  add(T + ' .m{line-height:1.7}' + T + ' .m a{display:inline;padding:0}');
  /* ---------- behaviour ---------- */
  var STEPL7 = ['Received', 'Confirm', 'Confirmed', 'Invoiced', 'Paid', 'Preparing', 'Shipped'];
  var STG8 = ['Received', 'Confirm', 'Confirmed', 'Invoiced', 'Paid', 'Preparing', 'Ready', 'Shipped'];
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var stepNote = function (box, labels, n, status) {
    var el = box.querySelector('.steps'); if (!el || el.getAttribute('data-pol')) return;
    var sp = [].slice.call(el.children).filter(function (x) { return x.tagName === 'SPAN'; });
    if (el.querySelector('.bad') || !sp.length) { el.setAttribute('data-pol', 'bad'); return; }
    var cur = -1; sp.forEach(function (x, i) { if (/\bnow\b/.test(x.className)) cur = i; });
    el.setAttribute('data-pol', '1'); sp.forEach(function (x) { x.title = x.textContent; });
    if (cur < 0) return;
    var d = document.createElement('div'); d.className = 'stpN'; d.textContent = 'Step ' + (cur + 1) + ' of ' + n + ' · ' + (sp[cur].textContent || labels[cur]);
    el.parentNode.insertBefore(d, el);
  };
  var trackDocs = function (t) {
    [].forEach.call(t.querySelectorAll('p.m'), function (p) {
      if (p.getAttribute('data-pol') || !/(Memo|Invoice) issued/.test(p.textContent)) return; p.setAttribute('data-pol', '1');
      var h = p.innerHTML, i = h.indexOf('Invoice issued'), m = h.indexOf('Memo issued');
      var memo = m >= 0 ? h.slice(m + 11, i >= 0 && i > m ? i : h.length).replace(/^\s*·\s*/, '').replace(/\s*·\s*$/, '') : '', inv = i >= 0 ? h.slice(i + 14).replace(/^\s*·\s*/, '') : '';
      var row = function (k, v) { return '<div class="tdoc"><span class="k">' + k + '</span><span>Issued' + (v ? ' \u00b7 ' + v : '') + '</span></div>'; };
      var d = document.createElement('div'); d.className = 'tdocs'; d.innerHTML = (m >= 0 ? row('MEMO', memo) : '') + (i >= 0 ? row('INVOICE', inv) : ''); p.parentNode.replaceChild(d, p);
    });
  };
  var rewardsKeep = null;
  var origFetch = window.fetch;
  if (origFetch) window.fetch = function (u, o) {
    var pr = origFetch.apply(this, arguments);
    try { var b = o && o.body; if (typeof b === 'string' && /"type":"client_(me|login)"/.test(b)) pr.then(function (r) { return r.clone().json(); }).then(function (j) { if (j && j.rewards) rewardsKeep = j.rewards; }).catch(function () {}); } catch (e) {}
    return pr;
  };
  /* the fallback create-account / request-verification screens say the same thing as the onboarding component's door */
  var PERKS = [['Exceptional Inventory, Ready for You', 'Explore IGI-certified lab-grown diamonds, gemstones, and fine jewelry, with thousands of options to suit your customers.'], ['Smarter Sourcing, Made Simple', 'Browse live inventory, compare options, save favorites, and send requests—all from one account.'], ['More Than a Supplier', 'Count on dedicated wholesale support, reliable fulfillment, and opportunities designed to help you sell more.']];
  var alignIntro = function (a) {
    if (a.getAttribute('data-pol')) return; a.setAttribute('data-pol', '1');
    var q = function (x) { return a.querySelector(x); };
    if (q('.eyb')) q('.eyb').textContent = 'WELCOME TO SPARKLING JEWELRY';
    if (q('h1')) q('h1').textContent = 'Great jewelry starts with a great partner.';
    if (q('.sub2')) q('.sub2').style.display = 'none';
    if (q('.lead')) q('.lead').textContent = 'Your source for exceptional lab-grown diamonds, fine jewelry, and competitive wholesale pricing—backed by the inventory, service, and support to help your business grow.';
    var how = q('.how'); if (how) { how.innerHTML = PERKS.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></li>'; }).join(''); }
  };
  var tick = function () {
    try {
      [].forEach.call(document.querySelectorAll('#sjPortal .aintro'), alignIntro);
      [].forEach.call(document.querySelectorAll('#sjPortal .sjHl b, #sjPortal .sjHdh>b'), function (b) { var t = b.textContent; if (/^\$-[\d,]/.test(t)) b.textContent = '\u2212$' + t.slice(2); });
      if (!document.getElementById('sjPolAcctCss') && document.head) { var s = document.createElement('style'); s.id = 'sjPolAcctCss'; s.textContent = css.join('\n'); document.head.appendChild(s); }
      [].forEach.call(document.querySelectorAll('#sjPortal .ord'), function (o) { stepNote(o, STEPL7, 7); });
      var t = document.getElementById('sjTrack'); if (t) { stepNote(t, STG8, 8); trackDocs(t); }
      var pp = window.__sjPortal && window.__sjPortal.P;
      if (rewardsKeep && pp && pp.me && !pp.me.rewards) { pp.me.rewards = rewardsKeep; if (/rewards/.test(location.hash)) window.__sjPortal.render(); }
      var on = document.querySelector('#sjPortal .side button.on, #sjPortal [class*=side] .on'); if (on && on.scrollIntoView && on.parentElement && on.parentElement.scrollWidth > on.parentElement.clientWidth + 2 && !on.__pol) { on.__pol = 1; on.parentElement.scrollLeft = Math.max(0, on.offsetLeft - 16); }
    } catch (e) {}
  };
  setInterval(tick, 500); tick();
})();
