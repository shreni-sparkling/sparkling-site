/* ===== SPARKLING ADMIN · POLISH (tables, type scale, contrast, spacing, phone layout) =====
   Self-contained. Loads with index.html, waits for the staff admin (#sjA) to appear, then:
   - gives every table ONE column definition (colgroup + fixed layout) so header and body can never drift,
   - right-aligns numbers (tabular), centers symbols, clamps long text with a tooltip,
   - gives long tables a contained scroll box with a sticky header, turns tables that cannot fit into cards,
   - merges button-only rows into the row above and folds low-priority columns into the identity column,
   - collapses the type scale, caps weights at 700, fixes contrast, card overflow and the phone top bar.
   Everything lives under #sjA. Nothing here touches buyer pages, the cart or the admin's own code or data.
   Globals: window.__sjPolishAdmin (state, for tests). Ids/classes: sjpa-* / sjp-*.                      */
(function () {
  'use strict';
  if (window.__sjPolishAdmin) return;
  var P = window.__sjPolishAdmin = { tables: 0, runs: 0, cards: 0, boxes: 0 };

  /* ---------------------------------------------------------------- CSS */
  var CSS = [
    /* tokens: one spacing scale (4 · 8 · 12 · 16 · 24), one border weight, square corners, five type sizes */
    '#sjA{--p-ink:#261d3d;--p-line:#E3DDEA;--p-soft:#F7F5FA;--p-mute:#5B5470;--p-top:0px;--p-r:0;--t-xs:11px;--t-s:12px;--t-m:14px;--t-l:18px;--t-xl:26px}',

    /* ---- type scale: 11 / 12 / 14 / 18 / 26, nothing heavier than 700 ---- */
    '#sjA#sjA .b,#sjA#sjA .pill,#sjA#sjA th,#sjA#sjA .kpi .l,#sjA#sjA .stat span,#sjA#sjA .tabs button,#sjA#sjA .tabs .grp,#sjA#sjA .tabs .cnt,#sjA#sjA .tag,#sjA#sjA .tourcard .k,#sjA#sjA .lvl,#sjA#sjA .sjbbox .go button,#sjA#sjA .sjbalso button,#sjA#sjA .sjbbox .t,#sjA#sjA .sjbfun .l,#sjA#sjA .axis,#sjA#sjA .login label,#sjA#sjA .tabs button i,#sjA#sjA .was,#sjA#sjA h2 .was{font-size:var(--t-xs)!important}',
    '#sjA#sjA .muted,#sjA#sjA td,#sjA#sjA .note,#sjA#sjA .tabs button .lbl,#sjA#sjA .sjbsec span,#sjA#sjA .sjbfun .p,#sjA#sjA .sjbnow .sub,#sjA#sjA .sjbalso,#sjA#sjA .tourcard,#sjA#sjA code,#sjA#sjA .in,#sjA#sjA select,#sjA#sjA .row{font-size:var(--t-s)}',
    '#sjA#sjA .in,#sjA#sjA select,#sjA#sjA input:not([type=checkbox]):not([type=radio]),#sjA#sjA textarea,#sjA#sjA .note,#sjA#sjA .sjbbox .w,#sjA#sjA .sjbli,#sjA#sjA .sjbh p,#sjA#sjA .login input,#sjA#sjA .sjbreq .kpi .d{font-size:var(--t-m)}',
    '#sjA#sjA h2{font-size:var(--t-s)!important;font-weight:700!important;letter-spacing:1.6px}',
    '#sjA#sjA .sjbh h1{font-size:var(--t-l)!important;font-weight:700!important}',
    '#sjA#sjA .kpi .v,#sjA#sjA .sjbfun .v,#sjA#sjA .sjbreq .kpi .v{font-size:var(--t-xl)!important;font-weight:700!important}',
    '#sjA#sjA .sjbbox .n{font-size:var(--t-xl)!important;font-weight:700!important;line-height:1.1}',
    '#sjA#sjA .kpi .v[style*="font-size"]{font-size:var(--t-m)!important;line-height:1.35}',
    '#sjA#sjA .stat b{font-size:var(--t-l)!important;font-weight:700!important}',
    '#sjA#sjA .code{font-size:var(--t-l)}',
    '#sjA#sjA [style*="font-weight:800"],#sjA#sjA [style*="font-weight: 800"],#sjA#sjA [style*="font-weight:900"],#sjA#sjA .tabs .cnt,#sjA#sjA .row .n,#sjA#sjA .sjbbox .t,#sjA#sjA .sjbbox .go button,#sjA#sjA .lvl{font-weight:700!important}',
    '#sjA#sjA .sjbbox .w{font-size:var(--t-m)!important}',
    '#sjA#sjA b:not([style*="font-size"]){font-size:inherit}',
    '#sjA#sjA [style*="font-size:9"],#sjA#sjA [style*="font-size:10"],#sjA#sjA [style*="font-size:11"]{font-size:var(--t-xs)!important}',
    '#sjA#sjA [style*="font-size:12"]{font-size:var(--t-s)!important}',
    '#sjA#sjA [style*="font-size:13"],#sjA#sjA [style*="font-size:14"],#sjA#sjA [style*="font-size:15"]{font-size:var(--t-m)!important}',
    '#sjA#sjA [style*="font-size:16"],#sjA#sjA [style*="font-size:17"],#sjA#sjA [style*="font-size:18"],#sjA#sjA [style*="font-size:20"],#sjA#sjA [style*="font-size:22"]{font-size:var(--t-l)!important}',
    '#sjA#sjA [style*="font-size:24"],#sjA#sjA [style*="font-size:26"],#sjA#sjA [style*="font-size:30"],#sjA#sjA [style*="font-size:34"],#sjA#sjA [style*="font-size:42"]{font-size:var(--t-xl)!important}',
    '#sjA#sjA .tourcard,#sjA#sjA .tourcard h3{font-size:var(--t-m)}#sjA#sjA .tourcard h3{font-weight:700}',

    /* ---- contrast: darker, same-hue text colors on light surfaces (inline colors from the admin) ---- */
    '#sjA#sjA [style*=";color:#C8554F" i],#sjA#sjA [style^="color:#C8554F" i],#sjA#sjA .b.danger{color:#A83A34!important}#sjA#sjA .b.danger{border-color:#A83A34!important}',
    '#sjA#sjA [style*=";color:#2E8B57" i],#sjA#sjA [style^="color:#2E8B57" i],#sjA#sjA [style*=";color:#2F8F5B" i],#sjA#sjA [style^="color:#2F8F5B" i],#sjA#sjA [style*=";color:#1E7A46" i],#sjA#sjA [style^="color:#1E7A46" i]{color:#1F6B41!important}',
    '#sjA#sjA [style*=";color:#B8860B" i],#sjA#sjA [style^="color:#B8860B" i]{color:#7A5A06!important}',
    '#sjA#sjA [style*=";color:#D9A400" i],#sjA#sjA [style^="color:#D9A400" i]{color:#8A5200!important}',
    '#sjA#sjA [style*=";color:#C3CFCC" i],#sjA#sjA [style^="color:#C3CFCC" i]{color:#6B6577!important}',
    '#sjA#sjA [style*="color:#B4ABC2;margin-bottom"]{color:#5B5470!important}#sjA#sjA .vm .ph{color:#5B5470!important}',
    '#sjA#sjA [style*="background:#2E8B57;color:#fff"]{background:#1F6B41!important}',
    '#sjA#sjA [style*=";color:#B26A00" i],#sjA#sjA [style^="color:#B26A00" i]{color:#8A5200!important}',
    '#sjA#sjA [style*=";color:#9A93A8" i],#sjA#sjA [style^="color:#9A93A8" i],#sjA#sjA [style*=";color:#8A8299" i],#sjA#sjA [style^="color:#8A8299" i],#sjA#sjA [style*=";color:#857C96" i]{color:#5B5470!important}',
    '#sjA#sjA [style*=";color:#C9CDD2" i],#sjA#sjA [style^="color:#C9CDD2" i]{color:#4F5560!important}',
    '#sjA#sjA [style*=";color:#E88C8C" i],#sjA#sjA [style^="color:#E88C8C" i]{color:#A63F3F!important}',
    '#sjA#sjA [style*=";color:#9A8A1F" i],#sjA#sjA [style^="color:#9A8A1F" i]{color:#6B5F10!important}',
    '#sjA#sjA [style*=";color:#7A4FB3" i],#sjA#sjA [style^="color:#7A4FB3" i]{color:#5F3A96!important}',
    '#sjA#sjA [style*=";color:#2F6FB3" i],#sjA#sjA [style^="color:#2F6FB3" i]{color:#235A93!important}',
    '#sjA#sjA [style*=";color:#B8526D" i]{color:#9B3F57!important}',
    '#sjA#sjA .top [style*=";color:" i],#sjA#sjA .sjbnow [style*=";color:" i],#sjA#sjA .sjbbox [style*=";color:" i]{color:inherit!important}',
    '#sjA#sjA .tabs button i,#sjA#sjA .was{color:#6B6478}#sjA#sjA .top .was{color:#C9C2D6}#sjA#sjA .tabs button.on i{color:#4A4160}',
    '#sjA#sjA .note.err{border-left-color:#A83A34}#sjA#sjA .note.ok{border-left-color:#1F6B41}',
    '#sjA#sjA .pill{color:#5B5470;border-color:#9A8FB0;max-width:100%}',
    '#sjA#sjA .pill[style*="border-color:#C9CDD2" i]{border-color:#9A8FB0!important}',
    '#sjA#sjA .login label,#sjA#sjA .stat span,#sjA#sjA .kpi .l{color:#5B5470}',
    '#sjA#sjA .axis{color:#6B6478}#sjA#sjA .tabs .grp{color:#6B6478}',
    '#sjA#sjA input::placeholder,#sjA#sjA textarea::placeholder{color:#6B6478;opacity:1}',

    /* ---- spacing + controls: one button height, one input height, 44 on touch ---- */
    '#sjA#sjA .wrap{padding:24px 24px 80px}#sjA#sjA .card{padding:16px 20px}#sjA#sjA .grid{gap:16px}#sjA#sjA .kpis{gap:12px;margin-bottom:16px}',
    '#sjA#sjA .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr))}#sjA#sjA .grid>*{min-width:0}',
    '#sjA#sjA .top{gap:8px}#sjA#sjA .top .b{padding:0 12px;letter-spacing:1px}',
    '#sjA#sjA .top .b{white-space:nowrap}',
    '#sjA#sjA .card{container-type:inline-size}#sjA#sjA [style*="display:grid"]:not([style*="grid-template"]){grid-template-columns:minmax(0,1fr)}',
    '@container (max-width:520px){#sjA#sjA form[style*="grid-template-columns"],#sjA#sjA div[style*="grid-template-columns:minmax(0,1fr) minmax"]{grid-template-columns:minmax(0,1fr)!important}}',
    '#sjA#sjA .b{height:auto;min-height:36px;padding-top:8px;padding-bottom:8px;white-space:normal;text-align:center;line-height:1.3;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-weight:700;letter-spacing:1.2px}',
    '#sjA#sjA .b[style*="height:"]{height:28px!important;padding:0 10px!important}',
    '#sjA#sjA .in,#sjA#sjA select,#sjA#sjA input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]){height:36px}',
    '#sjA#sjA textarea.in,#sjA#sjA textarea{height:auto}',
    '#sjA#sjA .in[style*="height:"],#sjA#sjA select[style*="height:"],#sjA#sjA input[style*="height:"]{height:36px!important}',
    '#sjA#sjA input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),#sjA#sjA select,#sjA#sjA textarea{min-width:0;max-width:100%}',
    '#sjA#sjA form,#sjA#sjA label,#sjA#sjA .card>div,#sjA#sjA .card>form{min-width:0}',
    '#sjA#sjA label.muted,#sjA#sjA .card label{overflow-wrap:anywhere}',
    '#sjA#sjA .card input[type=file]{max-width:100%}',
    '#sjA#sjA .card table input[type=checkbox],#sjA#sjA .card table input[type=radio]{width:16px;height:16px}',
    '#sjA#sjA .sjbsw{gap:8px}#sjA#sjA .kpi{padding:16px}',
    '#sjA#sjA :focus-visible{outline:2px solid #6d497e;outline-offset:2px}#sjA#sjA .top :focus-visible,#sjA#sjA .sjbnow :focus-visible{outline-color:#C9CDD2}',

    /* ---- tables: header and body share one colgroup (fixed layout) ---- */
    '#sjA#sjA table{font-variant-numeric:tabular-nums}',
    '#sjA#sjA table.sjp-fit{table-layout:fixed;width:100%;min-width:0!important}',
    '#sjA#sjA table.sjp-fit col{min-width:0}',
    '#sjA#sjA table.sjp-fit th,#sjA#sjA table.sjp-fit td{padding:8px 8px;overflow:hidden;text-overflow:ellipsis}',
    '#sjA#sjA table.sjp-fit th:first-child,#sjA#sjA table.sjp-fit td:first-child{padding-left:8px}',
    '#sjA#sjA table.sjp-fit td{overflow-wrap:anywhere}#sjA#sjA table.sjp-fit td:not([data-k="nw"]){white-space:normal!important}',
    '#sjA#sjA table.sjp-fit td:has(button),#sjA#sjA table.sjp-fit td:has(select){overflow:visible}',
    '#sjA#sjA th.sjp-r,#sjA#sjA td.sjp-r{text-align:right}#sjA#sjA th.sjp-c0,#sjA#sjA td.sjp-c0{text-align:center}#sjA#sjA th.sjp-l,#sjA#sjA td.sjp-l{text-align:left}',
    '#sjA#sjA th.sjp-r .sjp-c,#sjA#sjA td.sjp-r .sjp-c{text-align:right}',
    '#sjA#sjA td.sjp-r .pill,#sjA#sjA td.sjp-r .b{margin-left:auto}',
    '#sjA#sjA table.sjp-fit thead th{position:sticky;top:var(--p-top);z-index:2;background:#FBFAFC;box-shadow:0 2px 0 var(--p-ink);border-bottom:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#sjA#sjA table.sjp-fit thead th[title]{cursor:default}',
    '#sjA#sjA table.sjp-nested thead th{position:static;box-shadow:none;border-bottom:2px solid var(--p-ink)}',
    '#sjA#sjA .tw.sjp-w{overflow:visible}',
    '#sjA#sjA .tw.sjp-box,#sjA#sjA .sjp-box{overflow:auto;max-height:min(68vh,720px);border:1px solid var(--p-line)}',
    '#sjA#sjA .sjp-box table.sjp-fit thead th{top:0}',
    '#sjA#sjA .tw.sjp-scroll{overflow-x:auto}',
    /* clamp: long cell text stops at N lines, full text in the tooltip */
    '#sjA#sjA .sjp-c{display:block;overflow-wrap:anywhere;max-width:100%}',
    '#sjA#sjA .sjp-c.sjp-t,#sjA#sjA .sjp-c>b,#sjA#sjA .sjp-c>div,#sjA#sjA .sjp-c>.muted,#sjA#sjA .sjp-c>.sjp-sub,#sjA#sjA .sjp-c>a:not(.b){display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;max-width:100%}',
    '#sjA#sjA .sjp-c.sjp-t{-webkit-line-clamp:3}',
    '#sjA#sjA .sjp-c br{display:none}',
    '#sjA#sjA .sjp-sub{color:#5B5470;font-size:var(--t-s);margin-top:2px}',
    '#sjA#sjA .sjp-nw{white-space:nowrap}',
    '#sjA#sjA .sjp-v{min-width:0}',
    '#sjA#sjA .sjp-hide{display:none!important}',
    '#sjA#sjA td:not([data-k="nw"]) .sjp-c>*:not(.pill){white-space:normal!important;overflow-wrap:anywhere;text-overflow:ellipsis}',
    '#sjA#sjA .sjp-multi .sjp-c>*{margin-top:2px}#sjA#sjA .sjp-multi .sjp-c>*:first-child{margin-top:0}#sjA#sjA .sjp-multi .sjp-c>div{-webkit-line-clamp:2}',
    '#sjA#sjA .sjp-multi .pill{display:inline-block}',
    '#sjA#sjA td .sjp-act{display:block;margin-top:4px}',
    '#sjA#sjA tr.sjp-detail>td{padding:16px;background:var(--p-soft)}',
    /* measuring pass: natural one-line widths */
    '#sjA#sjA table.sjp-measure{table-layout:auto!important;width:auto!important;min-width:0!important}',
    '#sjA#sjA table.sjp-measure th,#sjA#sjA table.sjp-measure td{padding:8px!important;white-space:nowrap!important;overflow:visible!important;width:auto!important}',
    '#sjA#sjA table.sjp-measure .sjp-c,#sjA#sjA table.sjp-measure .sjp-c>*:not(.pill){display:block!important;overflow:visible!important;-webkit-line-clamp:unset!important}#sjA#sjA table.sjp-measure .sjp-hide{display:none!important}',

    /* ---- cards: tables that cannot fit their container become stacked cards ---- */
    '#sjA#sjA table.sjp-cards{display:block;width:100%!important;min-width:0!important;table-layout:auto}',
    '#sjA#sjA table.sjp-cards td[data-k="act"] .sjp-v{white-space:normal!important;display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
    '#sjA#sjA table.sjp-cards thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}',
    '#sjA#sjA table.sjp-cards tbody{display:block}',
    '#sjA#sjA table.sjp-cards tr{display:block;background:#fff;border:1px solid var(--p-line);margin:0 0 8px;padding:8px 12px}',
    '#sjA#sjA table.sjp-cards tr:hover td{background:transparent}',
    '#sjA#sjA table.sjp-cards td{display:grid;grid-template-columns:minmax(72px,34%) minmax(0,1fr);gap:4px 12px;align-items:start;border:0;padding:4px 0;text-align:left!important;overflow:visible}',
    '#sjA#sjA table.sjp-cards td::before{content:attr(data-l);font-size:var(--t-xs);font-weight:700;letter-spacing:1.2px;color:#5B5470;text-transform:uppercase;padding-top:2px}',
    '#sjA#sjA table.sjp-cards td[data-l=""]{grid-template-columns:minmax(0,1fr)}#sjA#sjA table.sjp-cards td[data-l=""]::before{display:none}',
    '#sjA#sjA table.sjp-cards td:empty{display:none}',
    '#sjA#sjA table.sjp-cards td.sjp-r .sjp-c,#sjA#sjA table.sjp-cards td.sjp-r{text-align:left!important}',
    '#sjA#sjA table.sjp-cards td.sjp-r .pill,#sjA#sjA table.sjp-cards td.sjp-r .b{margin-left:0}',
    '#sjA#sjA table.sjp-cards tr.sjp-detail{padding:0;background:var(--p-soft)}#sjA#sjA table.sjp-cards tr.sjp-detail>td{display:block;padding:12px}#sjA#sjA table.sjp-cards tr.sjp-detail>td::before{display:none}',
    '#sjA#sjA table.sjp-cards .sjp-c.sjp-t,#sjA#sjA table.sjp-cards .sjp-c>b,#sjA#sjA table.sjp-cards .sjp-c>div,#sjA#sjA table.sjp-cards .sjp-c>.muted{-webkit-line-clamp:4}',
    '#sjA#sjA table.sjp-cards td .b,#sjA#sjA table.sjp-cards td select{max-width:100%}',

    /* ---- phones and small tablets ---- */
    '@media(max-width:900px){#sjA#sjA .top{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}#sjA#sjA .top::-webkit-scrollbar{display:none}#sjA#sjA .top>*{flex:0 0 auto}#sjA#sjA .top .sp{display:none}}',
    '@media(max-width:760px){#sjA#sjA{--p-top:0px}#sjA#sjA .top{position:static}#sjA#sjA .tabs{top:0}#sjA#sjA .wrap{padding:16px 12px 88px}#sjA#sjA .card{padding:12px;overflow:visible}#sjA#sjA .card table{min-width:0}#sjA#sjA .grid{grid-template-columns:minmax(0,1fr)}#sjA#sjA .kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#sjA#sjA .wrap>table,#sjA#sjA .wrap>div>table{display:table;overflow:visible}}',
    '@media(max-width:900px),(pointer:coarse){#sjA#sjA .b,#sjA#sjA .in,#sjA#sjA select,#sjA#sjA input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=hidden]),#sjA#sjA .b[style*="height:"],#sjA#sjA .in[style*="height:"],#sjA#sjA select[style*="height:"],#sjA#sjA input[style*="height:"]{min-height:44px;height:44px!important}#sjA#sjA .b[style*="height:"]{padding:0 14px!important}#sjA#sjA .tabs button{min-height:44px}#sjA#sjA .tabs .cnt{min-width:20px;text-align:center}#sjA#sjA textarea{min-height:88px}#sjA#sjA input[type=checkbox],#sjA#sjA input[type=radio]{width:20px;height:20px}#sjA#sjA label:has(input[type=checkbox]),#sjA#sjA label:has(input[type=radio]){min-height:32px}#sjA#sjA .tourcard .b{min-height:44px}#sjA#sjA .top .b,#sjA#sjA .top select{height:44px!important;font-size:var(--t-xs)!important}}',
    '@media(max-width:760px){#sjA#sjA .top{gap:8px;padding:8px 12px}#sjA#sjA .top .b{padding:0 12px;letter-spacing:1px}#sjA#sjA .tabs button{padding:12px 12px}#sjA#sjA .tabs button.on{border-bottom-color:#261d3d}#sjA#sjA .kpi{padding:12px}#sjA#sjA .kpi .v{font-size:22px!important}}',
    '@media(max-width:900px),(pointer:coarse){#sjA#sjA .top .b.x,#sjA#sjA .b.x{min-width:44px}#sjA#sjA .sjbbox .go button,#sjA#sjA .sjbalso button{min-height:44px;display:inline-flex;align-items:center}#sjA#sjA .login .link,#sjA#sjA button.link{min-height:44px;display:inline-flex;align-items:center}#sjA#sjA td a[href^="tel"],#sjA#sjA .card a[href^="tel"]{display:inline-flex;align-items:center;min-height:44px}}',
    '#sjA#sjA .card [style*="display:grid"]>*,#sjA#sjA .card form{min-width:0;max-width:100%}#sjA#sjA .card select{max-width:100%}',
    '#sjA#sjA .card code{overflow-wrap:anywhere;word-break:break-word;white-space:normal}',
    '@media(max-width:480px){#sjA#sjA .card form,#sjA#sjA .card form>div{flex-wrap:wrap}#sjA#sjA .card form input:not([type=checkbox]){min-width:0;flex:1 1 140px}}',
    '@media(max-width:380px){#sjA#sjA .kpis{grid-template-columns:minmax(0,1fr)}}',
    '@media (prefers-reduced-motion:reduce){#sjA#sjA *{scroll-behavior:auto!important;transition:none!important}}'
  ].join('\n');

  /* ---------------------------------------------------------------- helpers */
  var $$ = function (r, s) { return [].slice.call(r.querySelectorAll(s)); };
  var txt = function (n) { return (n.innerText != null ? n.innerText : n.textContent || '').replace(/\s+/g, ' ').trim(); };
  var NUM = /^[$#]?-?[\d,]+(\.\d+)?(%| ct)?$/;
  var isCtl = function (el) { return !!el.querySelector('input,select,textarea,button,a.b,[data-ac],.b'); };

  function inject() {
    if (document.getElementById('sjpa-css') || !document.head) return;
    var st = document.createElement('style'); st.id = 'sjpa-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  /* ------------------------------------------------ column recipes: fold detail columns into the identity column */
  var RECIPES = [
    { sig: /^\|?COMPANY\|CONTACT\|EMAIL\|PHONE\|ORDERS\|SOURCING\|OPEN\|REQUESTED VALUE\|LAST\|VIA\|OWNER\|ERP/, steps: [
      { into: 'COMPANY', from: ['CONTACT', 'EMAIL', 'PHONE'], label: 'COMPANY · CONTACT' },
      { into: 'LAST', from: ['VIA'], label: 'LAST · VIA' },
      { into: 'OWNER', from: ['ERP · KYC'], label: 'OWNER · ERP' }] },
    { sig: /^USER\|ROLE\|EMAIL\|INVENTORY\|REPORTS\|REQUESTS\|SALES\|STATUS\|2-STEP\|LAST LOGIN\|/, steps: [
      { into: 'USER', from: ['EMAIL'], label: 'USER · EMAIL' },
      { into: 'STATUS', from: ['2-STEP', 'LAST LOGIN'], label: 'STATUS · 2-STEP · LAST SIGN-IN', lines: true }] }
  ];

  function mergeCols(t, hr, st) {
    var hs = [].slice.call(hr.cells), idx = function (n) { for (var i = 0; i < hs.length; i++) if (txt(hs[i]).toUpperCase() === n) return i; return -1; };
    var ti = idx(st.into); if (ti < 0) return;
    var fr = st.from.map(idx).filter(function (i) { return i >= 0; }); if (!fr.length) return;
    var n = hs.length;
    [].slice.call(t.rows).forEach(function (r) {
      if (r.cells.length === n) {
        var tgt = r.cells[ti], parts = [];
        fr.forEach(function (i) {
          var c = r.cells[i], hasTxt = txt(c) !== '' || c.querySelector('.pill,button,input');
          if (hasTxt) { var d = document.createElement('div'); d.className = 'sjp-sub'; while (c.firstChild) d.appendChild(c.firstChild); parts.push(d); }
        });
        if (st.lines) parts.forEach(function (d) { tgt.appendChild(d); });
        else if (parts.length) {
          var one = document.createElement('div'); one.className = 'sjp-sub';
          parts.forEach(function (d, k) { if (k) one.appendChild(document.createTextNode(' · ')); while (d.firstChild) one.appendChild(d.firstChild); });
          tgt.appendChild(one);
        }
        fr.slice().sort(function (a, b) { return b - a; }).forEach(function (i) { r.deleteCell(i); });
      } else if (r.cells.length === 1 && r.cells[0].colSpan >= n) r.cells[0].colSpan = n - fr.length;
    });
    if (st.label) { var h = hr.cells[ti > fr[0] ? ti - fr.filter(function (i) { return i < ti; }).length : ti]; if (h) h.textContent = st.label; }
  }

  /* ------------------------------------------------ prep: structure, alignment classes, clamps */
  function prep(t) {
    var rows = [].slice.call(t.rows); if (!rows.length) return false;
    var hr = null;
    for (var i = 0; i < Math.min(rows.length, 3); i++) { var r = rows[i]; if (r.cells.length && [].every.call(r.cells, function (c) { return c.tagName === 'TH'; })) { hr = r; break; } }
    t.classList.add('sjp-done');
    if (!hr) { t.classList.add('sjp-plain'); return false; }
    if (hr.parentNode.tagName !== 'THEAD') { var th = t.tHead || t.createTHead(); th.appendChild(hr); }
    var nested = !!(t.parentElement && t.parentElement.closest('td'));
    if (nested) t.classList.add('sjp-nested');
    $$(t, 'td[style*="min-width"]').forEach(function (c) { c.style.minWidth = ''; });
    // button-only rows (one cell spanning the row, nothing but a button) join the row above
    [].slice.call(t.tBodies).forEach(function (tb) {
      [].slice.call(tb.rows).forEach(function (r) {
        if (r.cells.length !== 1 || r.cells[0].colSpan < 2 || r.previousElementSibling == null) return;
        var c = r.cells[0], kids = [].slice.call(c.children).filter(function (k) { return txt(k) !== '' || k.querySelector('button'); });
        if (kids.length === 1 && kids[0].matches('button,.b,div') && c.querySelectorAll('button').length === 1 && txt(c).length < 60 && !c.querySelector('table,form,input,select')) {
          var prev = r.previousElementSibling; if (!prev.cells.length || prev.cells.length < 2) return;
          var host = prev.cells[prev.cells.length - 1], btn = c.querySelector('button'), w = document.createElement('div'); w.className = 'sjp-act';
          var box = btn.parentElement && btn.parentElement !== c ? btn.parentElement : btn; w.appendChild(box); host.appendChild(w); r.parentNode.removeChild(r);
        }
      });
    });
    // fold columns on known wide tables
    var sig = [].map.call(hr.cells, function (c) { return txt(c).toUpperCase(); }).join('|');
    RECIPES.forEach(function (rc) { if (rc.sig.test(sig)) rc.steps.forEach(function (st) { mergeCols(t, hr, st); }); });
    // classes + labels per column; wrap long cells
    var hc = [].slice.call(hr.cells), n = hc.length;
    var body = [].slice.call(t.rows).filter(function (r) { return r !== hr && r.cells.length === n; });
    var kinds = hc.map(function (h, k) {
      var cells = body.slice(0, 60).map(function (r) { return r.cells[k]; });
      var vals = cells.map(function (c) { return txt(c); }).filter(Boolean);
      var first = vals.map(function (s) { return s.split(' ')[0]; });
      var ctl = cells.filter(function (c) { return isCtl(c); }).length;
      if (vals.length && vals.filter(function (s, j) { return NUM.test(first[j]) && (s === first[j] || /^[$#]?[\d,.]+ ?(ct)?( |$)/.test(s)) && s.length < 14; }).length >= vals.length * 0.7 && !ctl) return 'r';
      if (cells.length && cells.every(function (c) { return txt(c).length <= 3 && !c.querySelector('button.b'); }) && (txt(h).length < 12)) return 'c0';
      if (cells.length && ctl >= cells.length * 0.5) return 'act';
      var nwN = cells.filter(function (c) { return /nowrap/.test(c.getAttribute('style') || '') || /^\d{4}-\d\d-\d\d/.test(txt(c)); }).length;
      if (vals.length && nwN >= cells.length * 0.7) return 'nw';
      return 'l';
    });
    P.last = sig + ' → ' + kinds.join(',');
    hc.forEach(function (h, k) { var kd = kinds[k]; var cls = kd === 'r' ? 'sjp-r' : kd === 'c0' ? 'sjp-c0' : 'sjp-l'; h.classList.add(cls); h.setAttribute('data-k', kd); if (txt(h)) h.setAttribute('title', txt(h)); });
    body.forEach(function (r) {
      [].forEach.call(r.cells, function (c, k) {
        var kd = kinds[k]; c.classList.add(kd === 'r' ? 'sjp-r' : kd === 'c0' ? 'sjp-c0' : 'sjp-l'); c.setAttribute('data-k', kd);
        c.setAttribute('data-l', txt(hc[k]) && kd !== 'c0' ? txt(hc[k]) : '');
        if (c.querySelector('table')) return;
        if (kd === 'r' || kd === 'c0' || kd === 'nw' || isCtl(c) || c.getAttribute('data-nowrap') != null) { if (c.firstChild && !(c.children.length === 1 && c.firstElementChild.classList.contains('sjp-v'))) { var v = document.createElement('div'); v.className = 'sjp-v'; while (c.firstChild) v.appendChild(c.firstChild); c.appendChild(v); } return; }
        var s = txt(c); if (!s || s.length < 28 && !c.querySelector('.muted,br,div')) { if (c.firstChild) { var v2 = document.createElement('div'); v2.className = 'sjp-v'; while (c.firstChild) v2.appendChild(c.firstChild); c.appendChild(v2); } return; }
        // several stacked lines (status cells): keep the headline and one more, the rest goes to the tooltip
        var blocks = [].slice.call(c.children).filter(function (e) { return e.tagName !== 'BR'; });
        var w = document.createElement('div'); w.className = 'sjp-c sjp-v'; while (c.firstChild) w.appendChild(c.firstChild); c.appendChild(w); c.title = s;
        if (!w.children.length || (w.children.length === 1 && w.children[0].tagName === 'BR')) w.classList.add('sjp-t');
        var stacked = [].slice.call(w.children).filter(function (e) { return e.tagName === 'DIV'; }).length >= 3;
        if (stacked) {
          c.classList.add('sjp-multi');
          var kids = [].slice.call(w.children).filter(function (e) { return e.tagName !== 'BR'; });
          var rank = function (e) { return e.classList.contains('pill') || e.querySelector('.pill') ? 0 : e.classList.contains('muted') ? 2 : 1; };
          var sorted = kids.map(function (e, j) { return { e: e, j: j, r: rank(e) }; }).sort(function (a, b) { return a.r - b.r || a.j - b.j; });
          sorted.forEach(function (o) { w.appendChild(o.e); });
          sorted.slice(3).forEach(function (o) { o.e.classList.add('sjp-hide'); });
        }
      });
    });
    $$(t, '.pill').forEach(function (p) { if (txt(p).length <= 22) p.classList.add('sjp-nw'); });
    [].slice.call(t.rows).forEach(function (r) { if (r.cells.length === 1 && r.cells[0].colSpan >= 2) r.classList.add('sjp-detail'); });
    P.tables++;
    return { hr: hr, kinds: kinds, nested: nested };
  }

  /* ------------------------------------------------ layout: one colgroup, fixed layout, or cards */
  function boxFor(t) {
    var p = t.parentElement;
    if (p && p.classList.contains('tw')) return p;
    var w = document.createElement('div'); w.className = 'tw sjp-w'; t.parentNode.insertBefore(w, t); w.appendChild(t); return w;
  }

  function layout(t, info) {
    var hr = info.hr, hc = [].slice.call(hr.cells), n = hc.length, kinds = info.kinds;
    if (!t.offsetParent && !t.getClientRects().length) return false;      // hidden right now
    var box = info.nested ? t.parentElement : boxFor(t);
    box.classList.add('sjp-w');
    t.classList.remove('sjp-cards', 'sjp-fit'); box.classList.remove('sjp-scroll');
    var old = t.querySelector('colgroup'); if (old) old.remove();
    var W = Math.floor(box.clientWidth || (box.parentElement && box.parentElement.clientWidth) || 0); if (t.parentElement && t.parentElement.clientWidth && t.parentElement.clientWidth < W) W = t.parentElement.clientWidth;
    if (!W) return false;
    if (!info.nat) {
      t.classList.add('sjp-measure');
      info.nat = hc.map(function (h) { return Math.ceil(h.getBoundingClientRect().width); });
      // header text on its own (a column never gets narrower than its label)
      info.head = hc.map(function (h) { var rg = document.createRange(); rg.selectNodeContents(h); var w = Math.ceil(rg.getBoundingClientRect().width) + 18; return Math.max(32, Math.min(w, 200)); });
      info.pill = hc.map(function (h, k) { var mx = 0; [].forEach.call(t.rows, function (r) { var c = r.cells.length === n ? r.cells[k] : null; if (c) [].forEach.call(c.querySelectorAll('.sjp-nw'), function (p) { mx = Math.max(mx, Math.ceil(p.getBoundingClientRect().width)); }); }); return mx; });
      t.classList.remove('sjp-measure');
    }
    var nat = info.nat.slice(), min = [], flex = [];
    for (var i = 0; i < n; i++) {
      var kd = kinds[i];
      if (kd === 'r' || kd === 'c0' || kd === 'nw') { nat[i] = Math.max(nat[i], info.head[i]); min[i] = nat[i]; flex[i] = 0; }
      else if (kd === 'act') { nat[i] = Math.min(nat[i], 300); min[i] = Math.max(info.head[i], Math.min(nat[i], 150)); flex[i] = 0.6; }
      else { nat[i] = Math.min(Math.max(nat[i], info.head[i]), 380); min[i] = Math.max(info.head[i], 96, (info.pill[i] || 0) + 18); nat[i] = Math.max(nat[i], min[i]); flex[i] = 1; }
    }
    var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    var wd = nat.slice(), sN = sum(nat), sM = sum(min);
    if (sM > W) {                                   // cannot fit: stack as cards
      t.classList.add('sjp-cards'); P.cards++; var b2 = box; b2.classList.remove('sjp-box'); return 'cards';
    }
    if (sN > W) {                                   // shrink the flexible columns toward their minimum
      var need = sN - W, room = 0, k;
      for (k = 0; k < n; k++) room += (nat[k] - min[k]) * (flex[k] ? 1 : 0);
      for (k = 0; k < n; k++) { var take = room ? need * ((nat[k] - min[k]) * (flex[k] ? 1 : 0)) / room : 0; wd[k] = Math.round(nat[k] - take); }
    } else if (sN < W) {                            // grow the text columns
      var extra = W - sN, fs = 0; for (k = 0; k < n; k++) fs += flex[k] * nat[k];
      if (fs) for (k = 0; k < n; k++) wd[k] = Math.round(nat[k] + extra * (flex[k] * nat[k]) / fs);
      else wd[n - 1] += extra;
    }
    // exact total so header and body can never disagree
    var diff = W - sum(wd), j = 0; for (k = 0; k < n; k++) if (flex[k] && wd[k] >= wd[j]) j = k;
    wd[j] += diff;
    var cg = document.createElement('colgroup');
    wd.forEach(function (w) { var c = document.createElement('col'); c.style.width = w + 'px'; cg.appendChild(c); });
    t.insertBefore(cg, t.firstChild);
    t.classList.add('sjp-fit');
    // long lists scroll inside their own box under a sticky header
    var nRows = t.tBodies.length ? t.tBodies[0].rows.length : 0;
    if (!info.nested && nRows > 14) { box.classList.add('sjp-box'); P.boxes++; } else box.classList.remove('sjp-box');
    return 'fit';
  }

  /* ------------------------------------------------ run */
  var root = null, mo = null, queued = 0, pending = false, ro = null;
  var infos = new WeakMap(), list = [];

  function topH() {
    if (!root) return;
    var tp = root.querySelector('.top'), h = 0;
    if (tp && getComputedStyle(tp).position === 'sticky') h = Math.round(tp.getBoundingClientRect().height);
    if (root.style.getPropertyValue('--p-top') !== h + 'px') root.style.setProperty('--p-top', h + 'px');
  }

  function run(full) {
    if (!root || !root.isConnected) return;
    P.runs++;
    if (mo) mo.disconnect();
    try {
      topH();
      $$(root, '.kpis').forEach(function (k) {
        var n = k.children.length, w = k.clientWidth, g = 12, min = w < 480 ? 140 : 130;
        if (n < 2 || !w) return;
        var m = Math.max(1, Math.min(n, Math.floor((w + g) / (min + g)))), best = m, bo = 99;
        for (var c = m; c >= Math.max(1, Math.ceil(m / 2)); c--) { var o = (c - n % c) % c; if (o < bo) { bo = o; best = c; } if (!o) break; }
        k.style.setProperty('grid-template-columns', 'repeat(' + best + ',minmax(0,1fr))', 'important');
      });
      $$(root, 'table').forEach(function (t) {
        var info = infos.get(t);
        if (!info) { if (t.classList.contains('sjp-done')) return; info = prep(t); if (!info) return; infos.set(t, info); list.push(t); }
        if (!info.laid || full) { var r = layout(t, info); if (r) info.laid = r; }
      });
      list = list.filter(function (t) { return t.isConnected; });
    } catch (e) { P.err = String(e && e.stack || e).slice(0, 300); }
    if (mo && root) mo.observe(root, { childList: true, subtree: true });
  }

  function schedule() { if (pending) return; pending = true; Promise.resolve().then(function () { pending = false; run(false); }); }

  var lastW = 0, rt = 0;
  function onResize() {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!root) return; var w = root.clientWidth; if (w === lastW) return; lastW = w;
      list.forEach(function (t) { var i = infos.get(t); if (i) { i.laid = 0; } });
      run(true);
    }, 120);
  }

  function attach() {
    inject();
    var r = document.getElementById('sjA');
    if (r === root) return;
    if (mo) mo.disconnect();
    root = r; if (!root) return;
    mo = new MutationObserver(schedule); mo.observe(root, { childList: true, subtree: true });
    if (window.ResizeObserver) { if (ro) ro.disconnect(); ro = new ResizeObserver(onResize); ro.observe(root); }
    lastW = root.clientWidth; run(true);
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  setInterval(attach, 400); attach();
  P.run = function () { run(true); };
})();
