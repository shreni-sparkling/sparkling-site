/* Unslop polish (loaded after polish-final.js): ten small refinements to the landing hero, the shop entry and the
   sign-up start. Presentation only: no copy, data, price or flow is changed. Every motion piece is off under
   prefers-reduced-motion, content is visible without any animation finishing, and nothing here makes a network request. */
(function () {
  if (window.__sjUnslop) return; window.__sjUnslop = 1;
  var D = document;
  var mq = function (q) { try { return window.matchMedia(q).matches; } catch (e) { return false; } };
  var calm = function () { return mq('(prefers-reduced-motion: reduce)'); };

  /* ---------- 7 · grain: a tiny inline noise tile, desaturated, used at very low opacity ---------- */
  var GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")";

  var B = 'html body ';
  var W = function (pre, sel) { return pre + ' body ' + sel.replace(/^html body /, ''); };                       /* beats the earlier single-id rules */
  var HB = B + '#sjDBan.sj2 ';
  var PR = '#sjDBan.sj2 .sj2Pr .pb';
  var css = [
    /* ---------- 6 · elegant gradient in the brand purples + a silver sheen, instead of a flat slab ---------- */
    HB + '.bar{background:linear-gradient(104deg,rgba(255,255,255,0) 34%,rgba(228,229,230,.075) 47%,rgba(255,255,255,0) 60%),radial-gradient(85% 170% at 6% -30%,#3f2a57 0,rgba(63,42,87,0) 64%),radial-gradient(60% 150% at 62% 130%,#261d3d 0,rgba(38,29,61,0) 72%),#181320!important}',
    /* ---------- 7 · grain over the gradient (under the text, over the photo) ---------- */
    HB + '.bar::after{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background-image:' + GRAIN + ';background-size:160px 160px;opacity:.22;mix-blend-mode:soft-light}',
    HB + '.sj2In{position:relative;z-index:1}',

    /* ---------- 5 · let the hero breathe (desktop / tablet; the phone hero stays compact) ---------- */
    W('html:not(.sj2Ph)', HB) + '.sj2In{padding-top:22px;padding-bottom:22px;min-height:0}',
    W('html:not(.sj2Ph)', HB) + '.sj2Txt h1{line-height:1.14;letter-spacing:.01em}',
    W('html:not(.sj2Ph)', HB) + '.sj2Txt p{font-size:13px;line-height:1.6;margin-top:12px;max-width:34ch}',
    W('html.sj2Ph', HB) + '.sj2In{padding-top:12px;padding-bottom:12px;gap:10px}',

    /* ---------- 2 + 4 · no boxes: tiles are tinted panels; the first offer is the one clear action ---------- */
    HB + '.sj2Pr{gap:14px}',
    B + PR + '{border:0!important;background:rgba(63,42,87,.62)!important;padding:14px 22px 15px!important;gap:9px!important;min-width:176px!important;transition:background .25s cubic-bezier(.16,1,.3,1)!important}',
    B + PR + ':hover{background:#6d497e!important}',
    B + PR + ':first-child{background:#fff!important;min-width:224px!important;padding:18px 26px 19px!important}',
    B + PR + ':first-child b,' + B + PR + ':first-child b>i,' + B + PR + ':first-child small{color:#181320!important}',
    B + PR + ':first-child b>i,' + B + PR + ':first-child small{color:#3f2a57!important}',
    B + PR + ':first-child:hover{background:#EFEFF1!important}',
    B + PR + ' small{font-size:13px!important;letter-spacing:.09em!important}',
    W('html.sj2Ph', B + PR) + '{padding:10px 12px 11px!important;min-height:64px!important;min-width:0!important;align-items:flex-start!important;text-align:left!important}',
    W('html.sj2Ph', B + PR) + ':first-child{padding:10px 12px 11px!important;min-width:0!important}',
    W('html.sj2Ph', B + PR) + ' small{font-size:10.5px!important;letter-spacing:.03em!important}',
    /* the dropdown trigger becomes a quiet text action so it never competes with the offers */
    HB + '.tg{border:0!important;background:rgba(24,19,32,.72)!important;color:#fff!important;height:44px!important;padding:0 20px!important}',
    HB + '.tg:hover{background:rgba(63,42,87,.9)!important;color:#fff!important}',
    HB + '.dd{border:0!important}',
    /* 1 · eyebrow labels that only restate the card heading under them */
    '#sjDBan .dd .c:nth-child(-n+2) .cin>small{display:none!important}',
    '#sjDBan .dd .cin h3{line-height:1.12!important;margin-top:0!important}',
    '#sjDBan .dd .cin p{line-height:1.6!important}',
    '#sjDBan .dd .c .ln{gap:6px!important;margin-bottom:16px!important}',

    /* ---------- 2 + 5 · shop entry: spacing instead of boxes ---------- */
    B + '#filters{border-top:0!important;border-bottom:0!important;padding-top:18px!important;padding-bottom:18px!important}',
    B + '#filters button:not(.sjShowF):not(.scp5):not([aria-label]){border-color:transparent!important;background:#fff!important}',
    B + '#sj-root .sjTbBtn,' + B + '#sjViewSw{border-color:transparent!important;background:#EFEFF1!important}',
    B + '#tour-sheet{border-color:transparent!important}',
    B + '.sjuNoRule{border-bottom:0!important;padding-bottom:14px!important}',

    /* ---------- sign-up start ---------- */
    '#sjOnb .sjuHide,#sjPortal .aintro .eyb{display:none!important}',
    '#sjOnb .sjuNoBd{border-color:transparent!important}',
    '#sjOnb .sjuCard{border-color:transparent!important;box-shadow:0 28px 64px -28px rgba(24,19,32,.28),0 2px 6px rgba(24,19,32,.05)!important}',
    '#sjOnb .sjuNoTop{border-top-width:0!important;padding-top:6px!important}',
    '#sjOnb h1{line-height:1.12!important}',
    '#sjOnb .sjuFeat{line-height:20px!important}',

    /* ---------- 6 · highlight rings: a crisp neutral lift instead of a soft purple glow ---------- */
    '@keyframes sjBarPulse{0%{transform:none}30%{transform:translateY(-3px);box-shadow:0 -6px 22px -6px rgba(24,19,32,.35)}100%{transform:none}}',
    '@keyframes sjPing{0%{box-shadow:0 0 0 0 rgba(63,42,87,.5)}70%{box-shadow:0 0 0 7px rgba(63,42,87,0)}100%{box-shadow:0 0 0 0 rgba(63,42,87,0)}}',

    /* ---------- 8 + 3 · small, quiet, nothing pulses: number slot keeps its width while counting ---------- */
    '.sjuN{display:inline-block;text-align:left;font-variant-numeric:tabular-nums}',

    /* ---------- 10 · parallax layers (set by script, desktop mouse only) ---------- */
    '@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){' +
      HB + '.bar{perspective:900px}' +
      HB + '.sj2Img{transform:translate3d(var(--sjux,0px),var(--sjuy,0px),0) scale(1.07);will-change:transform}' +
      HB + '.sj2Pr{transform:translate3d(calc(var(--sjux,0px) * -.6),calc(var(--sjuy,0px) * -.6),0) rotateY(calc(var(--sjrx,0) * 1deg)) rotateX(calc(var(--sjry,0) * 1deg));will-change:transform}' +
    '}',

    /* ---------- 9 · staggered entrance (only while html.sjuIntro; fill-mode backwards = visible if it never runs) ---------- */
    '@media (prefers-reduced-motion:no-preference){' +
      '@keyframes sjuRise{from{opacity:0;transform:translate3d(0,14px,0)}to{opacity:1;transform:none}}' +
      '@keyframes sjuFade{from{opacity:0}to{opacity:1}}' +
      W('html.sjuIntro', HB) + '.sj2Img{animation:sjuFade 1.2s ease-out .1s backwards}' +
      W('html.sjuIntro', HB) + '.sj2Txt h1{animation:sjuRise .95s cubic-bezier(.16,1,.3,1) .38s backwards}' +
      W('html.sjuIntro', HB) + '.sj2Txt p{animation:sjuRise .8s cubic-bezier(.16,1,.3,1) .62s backwards}' +
      W('html.sjuIntro', B + PR) + ':nth-child(1){animation:sjuRise .8s cubic-bezier(.16,1,.3,1) .74s backwards}' +
      W('html.sjuIntro', B + PR) + ':nth-child(2){animation:sjuRise .8s cubic-bezier(.16,1,.3,1) .86s backwards}' +
      W('html.sjuIntro', HB) + '.tg{animation:sjuFade .8s ease-out 1.05s backwards}' +
      W('html.sjuIntro', B + '#filters') + '{animation:sjuRise .8s cubic-bezier(.16,1,.3,1) 1s backwards}' +
      '#sjOnb.sjuIn .sjuS{animation:sjuRise .8s cubic-bezier(.16,1,.3,1) calc(var(--i,0) * .11s + .12s) backwards}' +
    '}',
    /* the table is never animated: it is the work surface */
    '@media (prefers-reduced-motion:reduce){html.sjuIntro *{animation:none!important}}'
  ].join('\n');
  var st = D.createElement('style'); st.id = 'sjUnslopCss'; st.textContent = css; var ensure = function () { if (!D.getElementById('sjUnslopCss') && (D.head || D.documentElement)) (D.head || D.documentElement).appendChild(st); };
  ensure();

  /* ---------- helpers ---------- */
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  var countText = function (node, fmt, to, ms, from, onDone) {
    var t0 = 0, last = null;
    var step = function (now) {
      if (!t0) t0 = now;
      var p = Math.min(1, (now - t0) / ms);
      if (last !== null && node.nodeValue !== last) return;              /* something else rewrote it: stand down */
      last = fmt(Math.round(from + (to - from) * ease(p)));
      node.nodeValue = last;
      if (p < 1) requestAnimationFrame(step); else if (onDone) onDone();
    };
    requestAnimationFrame(step);
  };

  /* ---------- 9 · intro window: opens at load, closes shortly after the hero first paints ---------- */
  var introOn = !calm(), introDone = false;
  var cls = function () { return D.documentElement.classList; };
  var bootGone = function () { var b = D.getElementById('sj2Boot'); return !b || getComputedStyle(b).display === 'none' || getComputedStyle(b).visibility === 'hidden'; };
  var endIntro = function () { introDone = true; cls().remove('sjuIntro'); };
  var startIntro = function () { if (!introOn || introDone || cls().contains('sjuIntro')) return; cls().add('sjuIntro'); setTimeout(endIntro, 2600); };

  /* ---------- hero: count-up (8), parallax (10) ---------- */
  var heroInit = function (ban) {
    ban.setAttribute('data-sju', '1');
    if (calm()) return;
    /* 8 · the two headline prices count up once, after the entrance has set them down */
    [].forEach.call(ban.querySelectorAll('.pr .pb>b'), function (b, k) {
      var tn = b.firstChild; if (!tn || tn.nodeType !== 3) return;
      var m = /^(\D*)(\d+)(\D*)$/.exec(tn.nodeValue); if (!m) return;
      var to = +m[2], pre = m[1], post = m[3];
      var slot = D.createElement('span'); slot.className = 'sjuN';
      b.insertBefore(slot, tn); slot.appendChild(tn);
      slot.style.minWidth = slot.getBoundingClientRect().width + 'px';
      var start = function () {
        if (!ban.isConnected || calm()) return;
        countText(tn, function (v) { return pre + v + post; }, to, 1000, Math.round(to * .3));
      };
      var run = function () { setTimeout(start, introOn && !introDone ? 900 + k * 120 : 150); };
      if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); run(); } }, { threshold: .4 });
        io.observe(b);
      } else run();
    });
    /* 10 · parallax: image drifts against the cursor, the offer tiles lean the other way; mouse only */
    if (!mq('(hover:hover) and (pointer:fine)')) return;
    var bar = ban.querySelector('.bar'); if (!bar) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, AMP = 12;
    var tick = function () {
      cx += (tx - cx) * .09; cy += (ty - cy) * .09;
      ban.style.setProperty('--sjux', cx.toFixed(2) + 'px'); ban.style.setProperty('--sjuy', cy.toFixed(2) + 'px');
      ban.style.setProperty('--sjrx', (-cx * .12).toFixed(3)); ban.style.setProperty('--sjry', (cy * .12).toFixed(3));
      if (Math.abs(tx - cx) > .02 || Math.abs(ty - cy) > .02) raf = requestAnimationFrame(tick); else raf = 0;
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(tick); };
    bar.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || calm()) return;
      var r = bar.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 2 * AMP; ty = ((e.clientY - r.top) / r.height - .5) * 2 * AMP * .6; kick();
    });
    bar.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
  };

  /* ---------- sign-up start: eyebrow, hairlines, stagger ---------- */
  var onbStaggered = false;
  var onbInit = function (root) {
    var h0 = root.querySelector('h1'); if (h0) h0.classList.add('sjuDone');
    /* 1 · the label above the sign-up headline only says "welcome" */
    [].forEach.call(root.querySelectorAll('h1'), function (h) {
      var p = h.previousElementSibling;
      if (p && /^\s*welcome to\b/i.test(p.textContent) && p.textContent.length < 60) p.classList.add('sjuHide');
    });
    /* 2 · containers draw their edge with space, not a line (inputs, selects and buttons keep their borders) */
    [].forEach.call(root.querySelectorAll('div,aside,section,form'), function (e) {
      var c = getComputedStyle(e), bt = parseFloat(c.borderTopWidth) > 0, bl = parseFloat(c.borderLeftWidth) > 0;
      if (bl && bt && e.querySelector('input,select')) e.classList.add('sjuCard');
      else if (bt && !bl && !e.querySelector('input,select,textarea')) e.classList.add('sjuNoTop');
    });
    /* 5 · airier feature copy */
    [].forEach.call(root.querySelectorAll('span'), function (s) {
      if (parseFloat(getComputedStyle(s).fontSize) <= 13 && s.children.length && /Exceptional|Smarter|More Than/.test(s.textContent) && s.parentElement.children.length === 2) s.parentElement.classList.add('sjuFeat');
    });
    /* 9 · stagger: left column blocks, then the form card */
    if (!calm() && !onbStaggered) {
      onbStaggered = true;
      var main = root.querySelector('main'); var cols = main && main.firstElementChild ? [].slice.call(main.firstElementChild.children) : [];
      var left = cols[0] ? [].slice.call(cols[0].children) : [];
      var parts = [];
      if (left.length) { var firstBlock = left[0]; parts = [].slice.call(firstBlock.children).concat(left.slice(1)); }
      if (cols[1]) parts.push(cols[1]);
      parts.forEach(function (el, i) { el.classList.add('sjuS'); el.style.setProperty('--i', i); });
      root.classList.add('sjuIn');
      setTimeout(function () { root.classList.remove('sjuIn'); }, 2400);
    }
  };

  /* ---------- shop entry: list-header rule + one-time count of the result number (8) ---------- */
  var counted = false;
  var listInit = function () {
    var leaf = null, all = D.querySelectorAll('#sj-root span.sc-interp');
    for (var i = 0; i < all.length; i++) { if (/^[\d,]{3,}\s+diamonds$/i.test(all[i].textContent.trim())) { leaf = all[i]; break; } }
    if (!leaf) return;
    var bar = leaf.closest('div[style*="border-bottom"]') || (function () { for (var n = leaf.parentElement; n && n.id !== 'sj-root'; n = n.parentElement) { if (parseFloat(getComputedStyle(n).borderBottomWidth) >= 1.5) return n; } return null; })();
    if (bar && !bar.classList.contains('sjuNoRule')) bar.classList.add('sjuNoRule');
    if (counted || calm()) return;
    var r = leaf.getBoundingClientRect(); if (!r.width || r.top > innerHeight) return;
    var tn = leaf.firstChild; if (!tn || tn.nodeType !== 3) return;
    var m = /^([\d,]{3,})(\s+diamonds)$/i.exec(tn.nodeValue); if (!m) return;
    var to = parseInt(m[1].replace(/,/g, ''), 10); if (!(to > 99)) return;
    counted = true;
    var w = leaf.getBoundingClientRect().width, prev = leaf.style.cssText;
    leaf.style.display = 'inline-block'; leaf.style.minWidth = w + 'px';
    var fmt = function (v) { return v.toLocaleString('en-US') + m[2]; };
    setTimeout(function () {
      countText(tn, fmt, to, 1100, Math.round(to * .6), function () { leaf.style.cssText = prev; });
      setTimeout(function () { leaf.style.cssText = prev; }, 1500);
    }, introOn && !introDone ? 1100 : 200);
  };

  /* slow poll (cheap id lookups): the app re-renders these pieces on tab changes, so each new copy is picked up */
  var poll = function () {
    ensure();
    var ban = D.getElementById('sjDBan');
    if (ban && ban.querySelector('.sj2In') && !ban.getAttribute('data-sju') && bootGone()) { startIntro(); heroInit(ban); }
    var onb = D.getElementById('sjOnb'); if (onb && onb.querySelector('h1') && !onb.querySelector('h1.sjuDone')) onbInit(onb);
    listInit();
  };
  setInterval(poll, 500); poll();
})();
