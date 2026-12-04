/* Sparkling Jewelry - product cards (si-jewelry.html)
 *
 * Data contract (Sparkling Intelligence, docs/BRIDGE_CONTRACT.md):
 *   - rows come ONLY from the view public.si_products_public (never the si_products table)
 *   - pictures live in the private bucket "product-images"; rows hold PATHS, this page asks Storage for
 *     short-lived signed URLs with the anon key
 *   - no key in assets/si-config.js  ->  labelled SAMPLE fixture (data/si-products.sample.json)
 *
 * No framework. Every string that comes from the data is placed with textContent / setAttribute.
 */
(function () {
  'use strict';

  var CFG = window.SI_CONFIG || {};
  var BASE = String(CFG.SUPABASE_URL || '').replace(/\/+$/, '');
  var KEY = String(CFG.SUPABASE_ANON_KEY || '').trim();
  var LIVE = !!(BASE && KEY);

  var VIEW = 'si_products_public';
  var BUCKET = 'product-images';
  var SIGN_TTL = 600;            /* seconds a signed URL lives (the contract's number) */
  var SIGN_MARGIN = 90 * 1000;   /* re-sign when less than this is left */
  var SIGN_CHUNK = 100;          /* paths per sign request */
  var INQUIRY = 'sales@sparklingjewelry.com';

  var reduceMotion = false;
  try { reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ------------------------------------------------------------------ helpers */
  function $(s, r) { return (r || document).querySelector(s); }
  function h(tag, a, kids) {
    var e = document.createElement(tag), k, v;
    if (a) for (k in a) {
      v = a[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }
  function use(id, cls) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#' + id); s.appendChild(u);
    s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    if (cls) s.setAttribute('class', cls);
    return s;
  }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function strs(x) { return arr(x).filter(function (s) { return typeof s === 'string' && s; }); }
  function cap(s) { s = String(s || '').replace(/[-_]+/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
  function flat(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; }
  function safe(fn) { try { return fn(); } catch (e) { return null; } }

  var usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function money(n) { return n == null ? null : (Math.round(n * 100) % 100 === 0 ? usd0 : usd2).format(n); }

  var METALS = ['white', 'yellow', 'rose', 'two-tone', 'platinum', 'silver'];
  var METAL_LABEL = { white: ['White gold', 'White'], yellow: ['Yellow gold', 'Yellow'], rose: ['Rose gold', 'Rose'], 'two-tone': ['Two-tone', 'Two-tone'], platinum: ['Platinum', 'Platinum'], silver: ['Silver', 'Silver'] };
  function mLabel(m, short) { var x = METAL_LABEL[m]; return x ? x[short ? 1 : 0] : cap(m); }
  function sortMetals(list) {
    return list.slice().sort(function (a, b) {
      var i = METALS.indexOf(a), j = METALS.indexOf(b);
      return (i < 0 ? 99 : i) - (j < 0 ? 99 : j);
    });
  }
  function swatch(m) { return h('span', { class: 'sw sw-' + (METALS.indexOf(m) >= 0 ? m : 'other'), 'aria-hidden': 'true' }); }

  /* ------------------------------------------------------------------ Supabase (read-only, anon key) */
  function authHeaders(extra) {
    var o = { apikey: KEY };
    /* Legacy anon keys are JWTs and go in Authorization too; the newer "publishable" keys are not JWTs and must not. */
    if (/^eyJ/.test(KEY)) o.Authorization = 'Bearer ' + KEY;
    for (var k in extra) o[k] = extra[k];
    return o;
  }

  function loadProducts() {
    if (!LIVE) {
      return fetch('data/si-products.sample.json', { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('fixture ' + r.status);
        return r.json();
      });
    }
    /* Only the view. select=* returns exactly the view's allow-listed columns. */
    return fetch(BASE + '/rest/v1/' + VIEW + '?select=*&limit=1000', { headers: authHeaders({ Accept: 'application/json' }) })
      .then(function (r) {
        if (!r.ok) throw new Error('products ' + r.status);
        return r.json();
      });
  }

  function norm(r) {
    var p = {
      style_no: String(r.style_no == null ? '' : r.style_no),
      title: '', description: String(r.description || ''),
      images: arr(r.images).filter(function (i) { return i && typeof i.path === 'string'; }),
      videos: arr(r.videos).filter(function (v) { return v && typeof v.path === 'string'; }),
      stock: strs(r.metals_in_stock), mto: strs(r.metals_made_to_order),
      price: (r.price == null || r.price === '' || isNaN(Number(r.price))) ? null : Number(r.price),
      mode: r.sale_mode === 'made_to_order' ? 'mto' : 'stock',
      lead: String(r.lead_time || ''),
      tags: strs(r.tags), state: r.stock_state || 'in_stock',
      last: !!r.last_one_left, top: !!r.top_seller, final: !!r.final_sale,
      updated: r.updated_at || ''
    };
    p.title = String(r.title || p.style_no);
    var m = sortMetals(p.mode === 'mto' ? p.mto : p.stock);
    if (!m.length) { /* safety net: metals named by the pictures */
      var seen = {};
      p.images.forEach(function (i) { if (i.metal) seen[i.metal] = 1; });
      m = sortMetals(Object.keys(seen));
    }
    p.metals = m;
    p.search = (p.title + ' ' + p.style_no + ' ' + flat(p.style_no)).toLowerCase();
    return p;
  }
  function imagesFor(p, metal) {
    var l = p.images.filter(function (i) { return !i.metal || i.metal === metal; });
    return l.filter(function (i) { return i.role === 'cover'; }).concat(l.filter(function (i) { return i.role !== 'cover'; }));
  }
  function videosFor(p, metal) { return p.videos.filter(function (v) { return !v.metal || v.metal === metal; }); }

  /* ------------------------------------------------------------------ signed URLs: batched, cached until near expiry */
  var signCache = {};   /* path -> { url, exp } */
  var signWait = {};    /* path -> [resolve] */
  var signQueue = [];
  var signTimer = 0;

  function signUrl(path) {
    if (!LIVE) return Promise.resolve(path);   /* fixture paths are repo-relative files */
    var c = signCache[path];
    if (c && c.exp - Date.now() > SIGN_MARGIN) return Promise.resolve(c.url);
    return new Promise(function (resolve) {
      if (signWait[path]) { signWait[path].push(resolve); return; }
      signWait[path] = [resolve];
      signQueue.push(path);
      if (!signTimer) signTimer = setTimeout(flushSign, 40);   /* one request for everything asked in this tick */
    });
  }
  function forget(path) { delete signCache[path]; }

  function flushSign() {
    signTimer = 0;
    var paths = signQueue.splice(0, signQueue.length);
    for (var i = 0; i < paths.length; i += SIGN_CHUNK) signChunk(paths.slice(i, i + SIGN_CHUNK));
  }
  function settle(path, url) {
    var w = signWait[path]; delete signWait[path];
    if (w) w.forEach(function (r) { r(url); });
  }
  function signChunk(paths) {
    fetch(BASE + '/storage/v1/object/sign/' + BUCKET, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ expiresIn: SIGN_TTL, paths: paths })
    }).then(function (r) {
      if (!r.ok) throw new Error('sign ' + r.status);
      return r.json();
    }).then(function (rows) {
      var got = {};
      arr(rows).forEach(function (row, idx) {
        var path = row && row.path != null ? row.path : paths[idx];
        if (row && row.signedURL && !row.error) {
          var u = String(row.signedURL);
          /* Storage returns "/object/sign/<bucket>/<path>?token=..."; the public URL needs the /storage/v1 prefix. */
          if (u.indexOf('/storage/v1') !== 0 && /^\/object\//.test(u)) u = '/storage/v1' + u;
          if (/^\//.test(u)) u = BASE + u;
          signCache[path] = { url: u, exp: Date.now() + SIGN_TTL * 1000 };
          got[path] = u;
        }
      });
      paths.forEach(function (p) { settle(p, got[p] || null); });
    }).catch(function (e) {
      safe(function () { console.warn('[si-jewelry] could not sign pictures:', e.message); });
      paths.forEach(function (p) { settle(p, null); });
    });
  }

  /* An <img>/<video> gets its src from a signed URL; one retry with a fresh signature covers an expired one. */
  function loadMedia(el, onOk, onFail, retried) {
    var path = el.getAttribute('data-path');
    if (!path) return;
    el.setAttribute('data-state', 'loading');
    signUrl(path).then(function (url) {
      if (!url) { el.setAttribute('data-state', 'fail'); onFail && onFail(); return; }
      var isVideo = el.tagName === 'VIDEO';
      el.addEventListener(isVideo ? 'loadeddata' : 'load', function ok() {
        el.removeEventListener(isVideo ? 'loadeddata' : 'load', ok);
        el.setAttribute('data-state', 'ok'); onOk && onOk();
      });
      el.addEventListener('error', function bad() {
        el.removeEventListener('error', bad);
        if (!retried) { forget(path); loadMedia(el, onOk, onFail, true); }
        else { el.setAttribute('data-state', 'fail'); onFail && onFail(); }
      });
      el.src = url;
      if (isVideo) safe(function () { el.load(); });
    });
  }

  /* ------------------------------------------------------------------ state */
  var products = [];
  var cards = {};         /* style_no -> card state */
  var F = { q: '', tags: {}, metal: '', min: '', max: '', mode: '', sort: 'featured' };
  var grid = $('#grid'), stateEl = $('#state'), countEl = $('#count');
  var io = null;

  /* ------------------------------------------------------------------ cards */
  function altFor(p, metal, im) {
    return p.title + (metal ? ', ' + mLabel(metal) : '') + (im && im.view ? ', ' + String(im.view).replace(/[-_]+/g, ' ') : '');
  }

  function badgeEls(p) {
    var out = [];
    if (p.mode === 'mto') out.push(h('span', { class: 'badge mto', text: 'Made to order' + (p.lead ? ' · ' + p.lead : '') }));
    if (p.last && p.mode === 'stock') out.push(h('span', { class: 'badge last', text: 'Last one left' }));
    if (p.top) out.push(h('span', { class: 'badge top', text: 'Top seller' }));
    return out;
  }
  function priceEl(p, cls) {
    var m = money(p.price);
    return h('div', { class: cls || 'price' }, [
      h('span', { class: 'amt' + (m ? '' : ' req'), text: m || 'Price on request' }),
      p.final ? h('span', { class: 'final', text: 'Final sale' }) : null
    ]);
  }
  function stockEl(p, spacer) {
    if (p.mode === 'mto') return spacer ? h('div', { class: 'stock-sp', 'aria-hidden': 'true' }) : null;   /* contract: no stock line for made to order */
    var map = { in_stock: ['In stock', ''], on_memo: ['On memo', ' memo'], out: ['Sold out', ' sold'] };
    var s = map[p.state] || map.in_stock;
    return h('div', { class: 'stock' + s[1], text: s[0] });
  }

  function buildCard(p) {
    var s = { p: p, metal: p.metals[0] || '', idx: 0, warmed: false, visible: false };
    s.track = h('div', { class: 'track' });
    s.dots = h('div', { class: 'dots', 'aria-hidden': 'true' });
    s.media = h('div', { class: 'media sk' }, [
      s.track,
      h('div', { class: 'badges' }, badgeEls(p)),
      LIVE ? null : h('span', { class: 'sample-tag', text: 'SAMPLE' }),
      s.dots
    ]);
    s.chips = h('div', { class: 'metals', role: 'group', 'aria-label': 'Metal for ' + p.title });
    var title = h('h3', { class: 'ttl' }, [
      h('button', { type: 'button', text: p.title, 'aria-haspopup': 'dialog', onclick: function (e) { openDetail(p, s.metal, e.currentTarget); } })
    ]);
    var info = h('div', { class: 'info' }, [
      h('div', { class: 'sty', text: p.style_no }),
      title,
      p.metals.length ? s.chips : null,
      priceEl(p),
      stockEl(p, true)
    ]);
    s.el = h('li', {}, [h('article', { class: 'card' + (p.state === 'out' && p.mode === 'stock' ? ' out' : '') }, [s.media, info])]);
    s.el.__s = s;

    renderChips(s);
    renderSlides(s);

    /* click on the picture opens the detail (keyboard users use the title button) */
    s.media.addEventListener('click', function () { openDetail(p, s.metal, s.el.querySelector('.ttl button')); });
    /* desktop: scrub through the views by moving the mouse across the picture */
    s.media.addEventListener('pointermove', function (e) {
      warm(s);
      if (e.pointerType !== 'mouse') return;
      var n = s.track.children.length; if (n < 2) return;
      var r = s.media.getBoundingClientRect();
      var i = Math.min(n - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * n)));
      if (i !== s.idx) goTo(s, i);
    });
    s.media.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && s.idx) goTo(s, 0); });
    s.media.addEventListener('pointerdown', function () { warm(s); }, { passive: true });
    s.el.addEventListener('focusin', function () { warm(s); });
    /* phone: swipe (native scroll-snap); keep the dots in step */
    var raf = 0;
    s.track.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var w = s.track.clientWidth || 1;
        var i = Math.round(s.track.scrollLeft / w);
        if (i !== s.idx) { s.idx = i; paintDots(s); }
        if (i > 0) warm(s);
      });
    }, { passive: true });
    return s;
  }

  function renderChips(s) {
    s.chips.textContent = '';
    s.p.metals.forEach(function (m) {
      s.chips.appendChild(h('button', {
        type: 'button', class: 'chip', 'aria-pressed': m === s.metal ? 'true' : 'false', 'aria-label': mLabel(m),
        onclick: function (e) { e.stopPropagation(); setCardMetal(s, m); }
      }, [swatch(m), mLabel(m, true)]));
    });
  }
  function setCardMetal(s, m) {
    if (!m || s.metal === m) return;
    s.metal = m; s.idx = 0;
    renderChips(s); renderSlides(s);
  }

  function renderSlides(s) {
    var p = s.p, imgs = imagesFor(p, s.metal);
    s.track.textContent = '';
    if (!imgs.length) {
      s.media.classList.remove('sk');
      s.track.appendChild(h('div', { class: 'slide bad' }));
    }
    imgs.forEach(function (im) {
      var img = h('img', { alt: altFor(p, s.metal, im), decoding: 'async', draggable: 'false' });
      img.setAttribute('data-path', im.path);
      s.track.appendChild(h('div', { class: 'slide' }, [img]));
    });
    s.track.scrollLeft = 0;
    paintDots(s);
    if (s.visible) loadSlide(s, 0);
    if (s.warmed) for (var i = 1; i < imgs.length; i++) loadSlide(s, i);
  }
  function paintDots(s) {
    var n = s.track.children.length;
    if (s.dots.children.length !== n) {
      s.dots.textContent = '';
      if (n > 1) for (var i = 0; i < n; i++) s.dots.appendChild(h('i'));
    }
    Array.prototype.forEach.call(s.dots.children, function (d, i) { d.className = i === s.idx ? 'on' : ''; });
  }
  function goTo(s, i) {
    s.idx = i;
    s.track.scrollTo({ left: i * s.track.clientWidth, behavior: 'auto' });
    paintDots(s);
  }
  function loadSlide(s, i) {
    var slide = s.track.children[i]; if (!slide) return;
    var img = slide.firstElementChild;
    if (!img || img.tagName !== 'IMG' || img.getAttribute('data-state')) return;
    loadMedia(img, function () { img.classList.add('ok'); s.media.classList.remove('sk'); },
      function () { slide.classList.add('bad'); s.media.classList.remove('sk'); });
  }
  function warm(s) {   /* first hover / touch / focus: sign and fetch the other views of this metal */
    if (s.warmed) return;
    s.warmed = true;
    for (var i = 0; i < s.track.children.length; i++) loadSlide(s, i);
  }

  function observe(s) {
    if (!('IntersectionObserver' in window)) { s.visible = true; loadSlide(s, 0); return; }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var st = e.target.__s; st.visible = true; loadSlide(st, 0); io.unobserve(e.target);
        });
      }, { rootMargin: '500px 0px' });
    }
    io.observe(s.el);
  }

  function skeletons(n) {
    grid.textContent = '';
    for (var i = 0; i < n; i++) {
      grid.appendChild(h('li', {}, [h('div', { class: 'card skel', 'aria-hidden': 'true' }, [
        h('div', { class: 'media sk' }),
        h('div', { class: 'info' }, [h('div', { class: 'bar1' }), h('div', { class: 'bar2' })])
      ])]));
    }
  }

  /* ------------------------------------------------------------------ filters */
  function readUrl() {
    var q = new URLSearchParams(location.search);
    F.q = q.get('q') || '';
    (q.get('tag') || '').split(',').forEach(function (t) { if (t) F.tags[t] = 1; });
    F.metal = q.get('metal') || '';
    F.min = q.get('min') || ''; F.max = q.get('max') || '';
    F.mode = ({ stock: 1, mto: 1 })[q.get('mode')] ? q.get('mode') : '';
    F.sort = ({ featured: 1, 'new': 1, plow: 1, phigh: 1 })[q.get('sort')] ? q.get('sort') : 'featured';
  }
  function writeUrl() {
    var q = new URLSearchParams();
    if (F.q) q.set('q', F.q);
    var t = Object.keys(F.tags); if (t.length) q.set('tag', t.join(','));
    if (F.metal) q.set('metal', F.metal);
    if (F.min !== '') q.set('min', F.min);
    if (F.max !== '') q.set('max', F.max);
    if (F.mode) q.set('mode', F.mode);
    if (F.sort !== 'featured') q.set('sort', F.sort);
    var s = q.toString();
    safe(function () { history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); });
  }

  function matches(p) {
    if (F.q) {
      var toks = F.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < toks.length; i++) if (p.search.indexOf(toks[i]) < 0 && p.search.indexOf(flat(toks[i])) < 0) return false;
    }
    var tk = Object.keys(F.tags);
    if (tk.length && !tk.some(function (t) { return p.tags.indexOf(t) >= 0; })) return false;
    if (F.metal && p.metals.indexOf(F.metal) < 0) return false;
    if (F.mode && p.mode !== F.mode) return false;
    var lo = F.min === '' ? null : Number(F.min), hi = F.max === '' ? null : Number(F.max);
    if (lo != null || hi != null) {
      if (p.price == null) return false;          /* "price on request" has no number to compare */
      if (lo != null && p.price < lo) return false;
      if (hi != null && p.price > hi) return false;
    }
    return true;
  }
  function cmp(a, b) {
    var T = function (x, y) { return String(x).localeCompare(String(y)); };
    switch (F.sort) {
      case 'new': return T(b.updated, a.updated) || T(a.title, b.title);
      case 'plow': return (a.price == null) - (b.price == null) || (a.price - b.price) || T(a.title, b.title);
      case 'phigh': return (a.price == null) - (b.price == null) || (b.price - a.price) || T(a.title, b.title);
      default: return (b.top - a.top) || T(b.updated, a.updated) || T(a.title, b.title);
    }
  }

  function applyFilters() {
    var list = products.filter(matches).sort(cmp);
    var shown = {};
    var frag = document.createDocumentFragment();
    list.forEach(function (p) {
      shown[p.style_no] = 1;
      var s = cards[p.style_no];
      if (F.metal && s.p.metals.indexOf(F.metal) >= 0) setCardMetal(s, F.metal);
      s.el.hidden = false; frag.appendChild(s.el);
    });
    products.forEach(function (p) { if (!shown[p.style_no]) { var e = cards[p.style_no].el; e.hidden = true; frag.appendChild(e); } });
    grid.appendChild(frag);

    var n = list.length, total = products.length;
    countEl.textContent = n === total ? n + (n === 1 ? ' style' : ' styles') : n + ' of ' + total + ' styles';
    showEmpty(n === 0 && total > 0);

    var active = (F.q ? 1 : 0) + Object.keys(F.tags).length + (F.metal ? 1 : 0) + (F.mode ? 1 : 0) + (F.min !== '' || F.max !== '' ? 1 : 0);
    var fc = $('#fcount'); fc.hidden = !active; fc.textContent = active;
    $('#clear').hidden = !active;
    paintFilterButtons();
    writeUrl();
  }
  function showEmpty(on) {
    if (!on) { if (stateEl.getAttribute('data-kind') === 'empty') stateEl.hidden = true; return; }
    stateEl.setAttribute('data-kind', 'empty'); stateEl.hidden = false; stateEl.textContent = '';
    stateEl.appendChild(h('h2', { text: 'Nothing sparkles under those filters' }));
    stateEl.appendChild(h('p', { text: 'Loosen one or two and the collection comes right back.' }));
    stateEl.appendChild(h('button', { type: 'button', class: 'btn', text: 'Clear filters', onclick: clearAll }));
  }
  function clearAll() {
    F.q = ''; F.tags = {}; F.metal = ''; F.min = ''; F.max = ''; F.mode = '';
    $('#q').value = ''; $('#pmin').value = ''; $('#pmax').value = '';
    applyFilters();
  }

  function paintFilterButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('#f-tags .fchip'), function (b) { b.setAttribute('aria-pressed', F.tags[b.getAttribute('data-v')] ? 'true' : 'false'); });
    Array.prototype.forEach.call(document.querySelectorAll('#f-metal .fchip'), function (b) { b.setAttribute('aria-pressed', F.metal === b.getAttribute('data-v') ? 'true' : 'false'); });
    Array.prototype.forEach.call(document.querySelectorAll('#f-mode button'), function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-mode') || '') === F.mode ? 'true' : 'false'); });
  }

  function buildFacets() {
    var tagCount = {}, metals = {}, lo = Infinity, hi = -Infinity;
    products.forEach(function (p) {
      p.tags.forEach(function (t) { tagCount[t] = (tagCount[t] || 0) + 1; });
      p.metals.forEach(function (m) { metals[m] = 1; });
      if (p.price != null) { lo = Math.min(lo, p.price); hi = Math.max(hi, p.price); }
    });
    var tg = $('#f-tags'); tg.textContent = '';
    Object.keys(tagCount).sort(function (a, b) { return tagCount[b] - tagCount[a] || a.localeCompare(b); }).forEach(function (t) {
      tg.appendChild(h('button', { type: 'button', class: 'fchip', 'data-v': t, 'aria-pressed': 'false',
        onclick: function () { if (F.tags[t]) delete F.tags[t]; else F.tags[t] = 1; applyFilters(); } }, [cap(t), h('small', { text: String(tagCount[t]) })]));
    });
    $('.g-tags').hidden = !Object.keys(tagCount).length;
    var mg = $('#f-metal'); mg.textContent = '';
    sortMetals(Object.keys(metals)).forEach(function (m) {
      mg.appendChild(h('button', { type: 'button', class: 'fchip', 'data-v': m, 'aria-pressed': 'false',
        onclick: function () { F.metal = F.metal === m ? '' : m; applyFilters(); } }, [swatch(m), mLabel(m, true)]));
    });
    $('.g-metal').hidden = !Object.keys(metals).length;
    if (isFinite(lo)) {
      $('#price-hint').textContent = money(Math.floor(lo)) + ' to ' + money(Math.ceil(hi));
    }
    $('.g-price').hidden = !isFinite(lo);
    $('.g-mode').hidden = !(products.some(function (p) { return p.mode === 'stock'; }) && products.some(function (p) { return p.mode === 'mto'; }));
  }

  function wireFilters() {
    var q = $('#q'), pmin = $('#pmin'), pmax = $('#pmax'), sort = $('#sort');
    q.value = F.q; pmin.value = F.min; pmax.value = F.max; sort.value = F.sort;
    q.addEventListener('input', debounce(function () { F.q = q.value.trim(); applyFilters(); }, 140));
    var pf = debounce(function () {
      F.min = pmin.value === '' ? '' : String(Math.max(0, Number(pmin.value) || 0));
      F.max = pmax.value === '' ? '' : String(Math.max(0, Number(pmax.value) || 0));
      applyFilters();
    }, 220);
    pmin.addEventListener('input', pf); pmax.addEventListener('input', pf);
    sort.addEventListener('change', function () { F.sort = sort.value; applyFilters(); });
    Array.prototype.forEach.call(document.querySelectorAll('#f-mode button'), function (b) {
      b.addEventListener('click', function () { F.mode = b.getAttribute('data-mode') || ''; applyFilters(); });
    });
    $('#clear').addEventListener('click', clearAll);
    $('#filters').addEventListener('submit', function (e) { e.preventDefault(); });
    var tgl = $('#ftoggle'), panel = $('#fpanel');
    tgl.addEventListener('click', function () {
      var open = !panel.classList.contains('open');
      panel.classList.toggle('open', open); tgl.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ------------------------------------------------------------------ detail sheet */
  var dlg = $('#detail'), body = $('#d-body');
  var D = { p: null, metal: '', opener: null, vio: null };

  function inquiryHref(p, metal) {
    var subject = (LIVE ? '' : '[SAMPLE] ') + 'Inquiry: ' + p.style_no + ' · ' + p.title + (metal ? ' · ' + mLabel(metal) : '');
    var lines = [
      'Hi Sparkling team,', '',
      "I'd like to know more about style " + p.style_no + ' (' + p.title + ')' + (metal ? ' in ' + mLabel(metal).toLowerCase() : '') + '.', '',
      'Quantity: ', 'Company: ', 'Best way to reach me: ', '', 'Thank you!'
    ];
    return 'mailto:' + INQUIRY + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
  }

  function openDetail(p, metal, opener) {
    D.p = p; D.metal = metal || p.metals[0] || ''; D.opener = opener || null;
    renderDetail();
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    document.documentElement.classList.add('si-lock');
    safe(function () { history.replaceState(null, '', location.pathname + location.search + '#' + encodeURIComponent(p.style_no)); });
    var x = $('.d-x', body); if (x) x.focus({ preventScroll: true });
  }
  function closeDetail() { if (dlg.open) dlg.close(); }

  dlg.addEventListener('close', function () {
    document.documentElement.classList.remove('si-lock');
    if (D.vio) { D.vio.disconnect(); D.vio = null; }
    Array.prototype.forEach.call(body.querySelectorAll('video'), function (v) { safe(function () { v.pause(); }); });
    safe(function () { history.replaceState(null, '', location.pathname + location.search); });
    var o = D.opener; D.opener = null;
    if (o && document.body.contains(o)) safe(function () { o.focus({ preventScroll: true }); });
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDetail(); });   /* backdrop */

  function renderDetail() {
    var p = D.p, metal = D.metal;
    if (D.vio) { D.vio.disconnect(); D.vio = null; }
    body.textContent = '';

    /* --- gallery: images of the chosen metal (cover first), then its videos --- */
    var items = imagesFor(p, metal).map(function (i) { return { t: 'img', path: i.path, view: i.view }; })
      .concat(videosFor(p, metal).map(function (v) { return { t: 'vid', path: v.path, view: v.view }; }));
    var track = h('div', { class: 'track', tabindex: '0', role: 'region', 'aria-label': 'Photos and videos of ' + p.title });
    var thumbs = h('div', { class: 'thumbs', role: 'group', 'aria-label': 'Choose a view' });
    var thumbEls = [], slideEls = [];

    if (!items.length) track.appendChild(h('div', { class: 'slide bad' }));
    items.forEach(function (it, i) {
      var label = altFor(p, metal, it);
      var media, thumb;
      if (it.t === 'img') {
        media = h('img', { alt: label, decoding: 'async', draggable: 'false' });
        thumb = h('img', { alt: '', decoding: 'async', loading: 'lazy' });
      } else {
        media = h('video', { muted: true, loop: true, playsinline: true, preload: 'metadata', 'aria-label': label + ' (video)' });
        media.muted = true;
        if (reduceMotion) media.setAttribute('controls', '');
        thumb = h('video', { muted: true, loop: true, playsinline: true, preload: 'metadata', tabindex: '-1', 'aria-hidden': 'true' });
        thumb.muted = true;
      }
      media.setAttribute('data-path', it.path); thumb.setAttribute('data-path', it.path);
      var slide = h('div', { class: 'slide' }, [media]);
      track.appendChild(slide); slideEls.push({ slide: slide, media: media, it: it });

      var tb = h('button', { type: 'button', class: 'th', 'aria-label': 'Show ' + (it.t === 'vid' ? 'video: ' : '') + (it.view ? String(it.view).replace(/[-_]+/g, ' ') : 'view ' + (i + 1)), 'aria-current': i === 0 ? 'true' : 'false',
        onclick: function () { go(i); } }, [thumb, it.t === 'vid' ? h('span', { class: 'pl' }, [use('i-play')]) : null]);
      if (it.t === 'vid') {   /* thumbnail video: muted loop on hover / focus */
        var play = function () { if (!reduceMotion) safe(function () { thumb.play(); }); };
        var stop = function () { safe(function () { thumb.pause(); thumb.currentTime = 0; }); };
        tb.addEventListener('pointerenter', play); tb.addEventListener('pointerleave', stop);
        tb.addEventListener('focus', play); tb.addEventListener('blur', stop);
      }
      thumbs.appendChild(tb); thumbEls.push(tb);
    });

    var stage = h('div', { class: 'stage' }, [track, LIVE ? null : h('span', { class: 'sample-tag', text: 'SAMPLE' })]);
    var cur = 0;
    function go(i) {
      i = Math.max(0, Math.min(items.length - 1, i));
      track.scrollTo({ left: i * track.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    function paint(i) {
      cur = i;
      thumbEls.forEach(function (t, k) { t.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      if (prev) prev.disabled = i === 0;
      if (next) next.disabled = i === items.length - 1;
      var t = thumbEls[i]; if (t && thumbs.scrollTo) {
        var left = t.offsetLeft - (thumbs.clientWidth - t.offsetWidth) / 2;
        thumbs.scrollTo({ left: left, behavior: 'auto' });
      }
    }
    var prev = null, next = null;
    if (items.length > 1) {
      prev = h('button', { type: 'button', class: 'nav p', 'aria-label': 'Previous view', onclick: function () { go(cur - 1); } }, [use('i-prev')]);
      next = h('button', { type: 'button', class: 'nav n', 'aria-label': 'Next view', onclick: function () { go(cur + 1); } }, [use('i-next')]);
      stage.appendChild(prev); stage.appendChild(next);
      var raf = 0;
      track.addEventListener('scroll', function () {
        if (raf) return;
        raf = requestAnimationFrame(function () { raf = 0; var i = Math.round(track.scrollLeft / (track.clientWidth || 1)); if (i !== cur) paint(i); });
      }, { passive: true });
      paint(0);
    }
    var gal = h('div', { class: 'gal' }, [stage, items.length > 1 ? thumbs : null]);

    /* sign everything this view needs in one batch, then set the sources */
    slideEls.forEach(function (s) {
      loadMedia(s.media, function () { s.media.classList.add('ok'); }, function () { s.slide.classList.add('bad'); });
    });
    thumbEls.forEach(function (t) { var m = t.firstElementChild; loadMedia(m); });

    /* videos: muted autoplay loop while their slide is in view (hover/focus on thumbnails also plays) */
    var vids = slideEls.filter(function (s) { return s.it.t === 'vid'; });
    if (vids.length && 'IntersectionObserver' in window) {
      D.vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var v = e.target;
          if (e.isIntersecting && e.intersectionRatio > 0.6) { if (!reduceMotion) safe(function () { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }); }
          else safe(function () { v.pause(); });
        });
      }, { root: track, threshold: [0, 0.6, 1] });
      vids.forEach(function (s) { D.vio.observe(s.media); });
    }

    /* --- info panel (dark, the site's deep purples with silver) --- */
    var close = h('button', { type: 'button', class: 'd-x', 'aria-label': 'Close', onclick: closeDetail }, [use('i-close')]);
    var chips = h('div', { class: 'metals', role: 'group', 'aria-label': 'Choose a metal' });
    p.metals.forEach(function (m) {
      chips.appendChild(h('button', { type: 'button', class: 'chip', 'aria-pressed': m === metal ? 'true' : 'false', 'aria-label': mLabel(m),
        onclick: function () { D.metal = m; var cs = cards[p.style_no]; if (cs) setCardMetal(cs, m); renderDetail(); var c = $('.metals .chip[aria-pressed="true"]', body); if (c) c.focus({ preventScroll: true }); } },
        [swatch(m), mLabel(m, true)]));
    });
    var avail = null;
    if (p.mode === 'mto') avail = h('div', { class: 'd-avail', text: 'Made to order' + (p.lead ? ' · ' + p.lead : '') });
    else { var st = stockEl(p); if (st) avail = h('div', { class: 'd-avail' }, [st]); }

    var info = h('div', { class: 'd-info on-dark' }, [
      h('p', { class: 'eyebrow' }, ['Style ' + p.style_no, LIVE ? null : h('span', { class: 'sm', text: 'SAMPLE' })]),
      h('h2', { id: 'd-title', text: p.title }),
      badgeEls(p).length ? h('div', { class: 'd-badges' }, badgeEls(p)) : null,
      priceEl(p, 'd-price'),
      p.metals.length ? h('div', {}, [h('div', { class: 'd-lab', text: 'Metal' }), chips]) : null,
      avail,
      p.description ? h('p', { class: 'd-desc', text: p.description }) : null,
      p.tags.length ? h('div', {}, [h('div', { class: 'd-lab', text: 'Find more' }), h('div', { class: 'tags' }, p.tags.map(function (t) {
        return h('button', { type: 'button', class: 'tag', text: cap(t), onclick: function () { F.tags = {}; F.tags[t] = 1; closeDetail(); applyFilters(); var g = $('#grid'); if (g && g.scrollIntoView) g.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); } });
      }))]) : null,
      h('div', { class: 'cta' }, [
        h('p', { class: 'eyebrow', text: 'Wholesale inquiry' }),
        h('h3', { text: 'Want this one in your case?' }),
        h('p', { text: 'Tell us how many and which metal, and we will take it from there. The sparkle is already handled.' }),
        h('a', { class: 'cta-b', href: inquiryHref(p, metal), text: 'Ask about ' + p.style_no }),
        h('small', { text: 'Opens your email, pre-filled and ready to send.' })
      ])
    ]);
    body.appendChild(close); body.appendChild(gal); body.appendChild(info);
  }

  /* ------------------------------------------------------------------ boot */
  function openFromHash() {
    var id = safe(function () { return decodeURIComponent(location.hash.replace(/^#/, '')); });
    if (!id) return;
    var s = cards[id];
    if (s) openDetail(s.p, s.metal, null);
  }
  window.addEventListener('hashchange', function () { if (!location.hash) closeDetail(); else openFromHash(); });

  function setState(kind, title, text, retry) {
    stateEl.setAttribute('data-kind', kind); stateEl.hidden = false; stateEl.textContent = '';
    stateEl.appendChild(h('h2', { text: title }));
    stateEl.appendChild(h('p', { text: text }));
    if (retry) stateEl.appendChild(h('button', { type: 'button', class: 'btn', text: 'Try again', onclick: boot }));
    else stateEl.appendChild(h('a', { class: 'btn', href: 'mailto:' + INQUIRY, text: 'Email us' }));
  }

  function boot() {
    stateEl.hidden = true;
    grid.setAttribute('aria-busy', 'true');
    countEl.textContent = 'Loading the collection';
    skeletons(8);
    loadProducts().then(function (rows) {
      products = arr(rows).map(norm).filter(function (p) { return p.style_no; });
      cards = {};
      grid.textContent = '';
      if (!products.length) {
        countEl.textContent = '';
        setState('none', 'New styles are being polished', 'Nothing is on the shelf right now. Check back soon, or write to us and we will tell you what is coming.', false);
        grid.setAttribute('aria-busy', 'false');
        return;
      }
      products.forEach(function (p) { var s = buildCard(p); cards[p.style_no] = s; grid.appendChild(s.el); });
      buildFacets(); paintFilterButtons();
      applyFilters();
      products.forEach(function (p) { observe(cards[p.style_no]); });
      var hc = $('#hero-count');
      hc.textContent = products.length + (products.length === 1 ? ' style' : ' styles') + (LIVE ? ' live' : ' in the sample');
      grid.setAttribute('aria-busy', 'false');
      openFromHash();
    }).catch(function (e) {
      safe(function () { console.warn('[si-jewelry] load failed:', e.message); });
      grid.textContent = ''; countEl.textContent = '';
      grid.setAttribute('aria-busy', 'false');
      setState('error', 'The collection is taking a moment', 'We could not load the styles just now. Give it another go, or email us and we will send you the line.', true);
    });
  }

  if (!LIVE) $('#sample-banner').hidden = false;
  readUrl();
  wireFilters();
  boot();
})();
