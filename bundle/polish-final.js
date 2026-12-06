/* Final polish layer (loaded last): hero promo numerals, bundle price cell, last odd type sizes. Presentation only. */
(function () {
  if (window.__sjPolFinal) return; window.__sjPolFinal = 1;
  var X = ':not(#sjPf):not(#sjPf):not(#sjPf)'; /* beats the type normaliser's stacked [data-pn] rules */
  var R = ':is(#sj-root,html) body ';
  var css = [
    /* (a) hero promo prices are display numerals: big first, information second */
    R + '#sjDBan.sj2 .pb' + X + '{min-width:0;box-sizing:border-box}',
    R + '#sjDBan.sj2 .pb>b' + X + '{font-size:clamp(40px,4.45vw,64px)!important;line-height:.9!important;letter-spacing:-.02em!important;font-weight:700!important;white-space:nowrap;font-variant-numeric:tabular-nums}',
    R + '#sjDBan.sj2 .pb>b>i' + X + '{font-size:13px!important;line-height:1!important;letter-spacing:.08em!important}',
    R + '#sjDBan.sj2 .pb>small' + X + '{font-size:12px!important;white-space:nowrap}',
    '@media(max-width:600px){' + R + '#sjDBan.sj2 .pb>b' + X + '{font-size:clamp(28px,8.2vw,36px)!important}' + R + '#sjDBan.sj2 .pb' + X + '{padding-left:12px;padding-right:12px}}',
    /* (b) bundle rows: the price cell (new price over struck old price) sits on the right edge like every other price */
    '[role=row]>*:has(s){padding:0 6px!important;display:flex!important;justify-content:flex-end!important;align-items:center!important;text-align:right!important;font-variant-numeric:tabular-nums}',
    '#tour-sheet [role=row][data-sjbun]>:nth-last-child(2)' + X + '{padding:0 6px!important}',
    '[role=row]>*:has(s)>span{display:flex!important;flex-direction:column!important;align-items:flex-end!important;text-align:right!important;font-variant-numeric:tabular-nums}',
    '[role=row]>*:has(s) span,[role=row]>*:has(s) s{font-variant-numeric:tabular-nums}',
    /* (c) one button size site-wide: 12px minimum, the same caps style as every other button */
    R + '#sjDBan.sj2 .tg' + X + ',' + R + '#sjDBan .tg' + X + '{font-size:12px!important;font-weight:700!important;line-height:1!important;letter-spacing:.08em!important;text-transform:uppercase}',
    /* very narrow phones: three main tabs share the bar without touching */
    '@media(max-width:340px){' + R + '#tab-diamonds' + X + ',' + R + '#tab-gemstones' + X + ',' + R + '#tab-jewelry' + X + '{letter-spacing:.01em!important;flex:1 1 auto!important;width:auto!important;min-width:0!important;padding:0 4px!important}}',
    /* offers page: fold the last odd sizes into the scale (12 / 13 / 18 / 24 / 48 / 64 + display numerals) */
    R + '#sjPromos sup' + X + '{font-size:18px!important}',
    R + '#sjPromos .pr i' + X + ',' + R + '#sjPromos .big i' + X + '{font-size:13px!important}',
    R + '#sjPromos .sjPairs h2 em' + X + ',' + R + '#sjPromos h2 em' + X + '{font-size:24px!important;line-height:1.15!important}'
  ].join('\n');
  var ensure = function () {
    if (!document.head) return;
    var st = document.getElementById('sjPolFinalCss');
    if (!st) { st = document.createElement('style'); st.id = 'sjPolFinalCss'; st.textContent = css; }
    if (st.parentNode !== document.head || document.head.lastElementChild !== st) document.head.appendChild(st); /* stay last so we win ties */
  };
  ensure(); setInterval(ensure, 500);
})();
