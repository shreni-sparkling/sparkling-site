/* module jewelry-v1 */
try {
/* ===== Sparkling Jewelry · JEWELRY catalogue inside the site shell =====
   Ported from branch f-jewelry (the owner's Figma design source: JEWELRY menu, listing with filters, product pages) onto the
   current build. Self-contained: loaded by ONE <script> line in index.html; nothing in the built bundle is edited.
   Lives INSIDE the existing page. The top tab "JEWELRY OFFERS" is renamed "JEWELRY" and opens a mega-menu (Necklaces / Earrings /
   Bracelets / Rings / Gemstone Jewelry / Sterling Silver + a promo panel fed by the site's own offers list). GEMSTONES gets a
   small menu (gem types + Gemstone Jewelry + the same promo panel). DIAMONDS keeps no menu.
   Routes: #jw-home · #jw-all · #jw-c-<node> · #jw-s-<words> · #jw-p-<product>[--m-<metal>]
   DATA (two modes, one set of rendering code):
     live     Supabase view si_products_public (publishable key, public by design). Only rows with stock_state = 'in_stock' are
              shown. Pictures live in a private bucket: rows hold paths, the page asks for short-lived signed URLs.
     preview  ?jewelry=preview  → sample pieces from data/jewelry/preview.json, labelled "Design preview — sample pieces".
   Buyers never see stock numbers: none are fetched, stored or shipped with this page.
   ======================================================================================================================= */
(function () {
  if (window.SJ_JW) return;
  var P = 'sjJW_';
  var INIT_HASH = location.hash || '';
  var SB = 'https://bgpwqlkahkvusfoafxci.supabase.co';
  var SBKEY = 'sb_publishable_6eqewapOfijAoCdi5JK1wg_UrKjmvgn';
  var PREVIEW = /[?&]jewelry=preview(?:&|$)/.test(location.search);
  var CFG = { defaultLanding: false, showOneOfOne: true, page: 24 };
  var PHONE = '+1 (888) 623-1817', PHONE_TEL = '+18886231817', WA = 'https://wa.me/12136231817', MAIL = 'sales@sparklingjewelry.com';
  var TOPS = ['Necklaces', 'Earrings', 'Bracelets', 'Rings', 'Gemstone Jewelry', 'Sterling Silver'];
  var CATS4 = ['Necklaces', 'Earrings', 'Bracelets', 'Rings'];
  var GEMS = [['Ruby', 'ruby'], ['Sapphire', 'sapphire'], ['Emerald', 'emerald']];   // mirrors the gemstones page filter (#gfilters)
  /* the public catalogue has one audience: buyers. (The f-jewelry owner/staff/organise layer is not part of this port.) */
    var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (n) { return Number(n || 0).toLocaleString('en-US'); };
  var money = function (n) { return n == null ? '' : '$' + Math.round(n).toLocaleString('en-US'); };
  var slug = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
  var uniq = function (a) { var o = [], s = {}; a.forEach(function (x) { var k = String(x); if (x == null || s[k]) return; s[k] = 1; o.push(x); }); return o; };
  var emit = function (n, d) { try { document.dispatchEvent(new CustomEvent('sj:' + n, { detail: d })); } catch (e) {} };
  var fmtCt = function (x) { x = +x; if (!(x >= 0)) return ''; var s = (Math.round(x * 100) / 100).toFixed(2); return s.replace(/0$/, '').replace(/\.0$/, ''); };
  var bandLbl = function (k) { return k === 0.5 ? '½' : k === 0.25 ? '¼' : k === 0.75 ? '¾' : fmtCt(k); };
  var pid2 = function (path) { return path.map(slug).join('/'); };
  var same = function (a, b) { return pid2(a) === pid2(b); };
  var under = function (path, node) { var id = pid2(path); return !node || id === node || id.indexOf(node + '/') === 0; };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };

  /* ---------- state ---------- */
  var S = { set: { launched: true, readyOnly: false }, gated: false, murl: {}, up: {}, cat: null, staff: null, owner: null, log: [], err: null, P: [], all: [], byId: {}, nodes: {}, fam: {}, view: null,
    f: {}, shx: { mode: 'inc', items: [] }, sort: 'feat', shown: CFG.page, sel: {}, qty: {}, cols: Math.min(4, Math.max(2, +(LS(P + 'cols') || 4))), cm: {}, pg: 0, per: 12, panel: LS(P + 'panel') !== '0',
    org: false, picked: {}, tree: { extra: [], order: {}, tagpub: {} }, mode: PREVIEW ? 'preview' : 'live' };

  /* ---------- category mapping (rows carry no category column): title + tags → path ----------
     Same breakdown as the f-jewelry catalogue: Rings / Earrings / Bracelets / Necklaces › type › sub-type, plus Sterling Silver
     and Gemstone Jewelry collections. Unmatched pieces go to "More jewelry" so nothing in stock ever disappears. */
  var SHAPES = ['Round', 'Oval', 'Emerald', 'Pear', 'Marquise', 'Cushion', 'Princess', 'Radiant', 'Heart', 'Asscher', 'Baguette', 'Tapered baguette', 'Trillion', 'Half moon'];
  function shapesOf(title) {
    var head = String(title).split(/Lab[- ]Grown/i)[0].replace(/^Sterling Silver\s+/i, ''); var out = [], mixed = /mixed[- ]shape/i.test(head);
    SHAPES.forEach(function (s) { if (new RegExp('(^|[^a-z])' + s + '([^a-z]|$)', 'i').test(head)) out.push(s); });
    if (out.indexOf('Baguette') >= 0 && out.indexOf('Tapered baguette') >= 0) out.splice(out.indexOf('Baguette'), 1);
    return { list: out, mixed: mixed };
  }
  function classify(title, tags, metals) {
    var T = (String(title) + ' ' + (tags || []).join(' ')).toLowerCase(), t = String(title).toLowerCase(), sh = shapesOf(title);
    var multi = sh.mixed || sh.list.length > 1, has = function (re) { return re.test(T); };
    var silver = /^sterling silver/.test(t) || (metals && metals.length && metals.every(function (m) { return m === 'Silver'; }));
    var gem = !/lab[- ]grown diamond/.test(t) && /\b(ruby|sapphire|gemstone)\b/.test(T);
    var top = null, sub = null, sub2 = null;
    if (has(/bridal set/)) { top = 'Rings'; sub = 'Bridal sets'; }
    else if (has(/engagement/)) { top = 'Rings'; sub = 'Engagement'; sub2 = has(/hidden halo/) ? (has(/pav[eé]/) ? 'Hidden halo + pavé band' : 'Hidden halo') : has(/semi-?mount/) ? 'Semi-mounts' : has(/solitaire/) ? 'Solitaire' : has(/fancy engagement/) ? 'Fancy engagement' : has(/pav[eé]/) ? 'One stone + pavé band' : null; }
    else if (has(/three-stone/)) { top = 'Rings'; sub = 'Three-stone'; }
    else if (has(/two-stone/)) { top = 'Rings'; sub = 'Two-stone'; }
    else if (has(/\bband\b/)) { top = 'Rings'; sub = 'Bands'; sub2 = has(/half-eternity/) ? 'Half-eternity' : has(/eternity/) ? 'Eternity' : 'Fashion bands'; }
    else if (has(/\bring\b/)) { top = 'Rings'; sub = 'Fashion'; }
    else if (has(/bracelet|bangle/)) { top = 'Bracelets'; if (has(/bangle/)) sub = 'Flex bangles'; else if (has(/tennis/)) { sub = 'Tennis'; sub2 = multi ? 'Mixed shapes' : sh.list[0] || null; } else { sub = 'Fashion'; sub2 = multi ? 'Multi-shape' : 'Single shape'; } }
    else if (has(/necklace|pendant|\bchain\b|choker/)) { top = 'Necklaces';
      if (has(/by-the-yard|by the yard/)) sub = 'Diamonds by the yard'; else if (has(/tennis/)) { sub = 'Tennis'; sub2 = has(/3-prong/) ? '3-prong' : has(/4-prong/) ? '4-prong' : has(/illusion/) ? 'Illusion' : has(/tiger/) ? 'Tiger claw' : sh.list[0] === 'Round' && !multi ? 'Round' : 'Fancy shapes'; }
      else if (has(/pendant/)) { sub = 'Pendants'; sub2 = has(/cross/) ? 'Cross' : has(/semi-?mount/) ? 'Semi-mounts' : has(/solitaire/) ? 'Solitaire' : 'Fashion'; }
      else if (has(/\bchain\b/)) sub = 'Chains'; else sub = 'Fashion'; }
    else if (has(/earring|\bstud|hoop|huggie|jacket/)) { top = 'Earrings';
      if (has(/stud/)) { sub = 'Studs'; sub2 = has(/semi-?mount/) ? 'Semi-mounts' : sh.list[0] === 'Round' && !multi ? 'One-stone round' : 'Fancy shapes'; }
      else if (has(/hoop|huggie/)) { sub = 'Hoops'; sub2 = has(/huggie/) ? 'Huggies' : has(/inside-out/) ? 'Inside-out' : has(/fashion/) ? 'Fashion hoops' : 'Regular hoops'; }
      else if (has(/jacket/)) sub = 'Earring jackets'; else if (has(/drop|dangl/)) sub = 'Dangling'; else sub = 'Fashion & glam'; }
    if (!top) return { top: 'More jewelry', path: ['More jewelry'] };
    var rest = [sub, sub2].filter(Boolean);
    if (gem) return { top: top, path: ['Gemstone Jewelry', top].concat(rest.slice(0, 1)) };
    if (silver) return { top: top, path: ['Sterling Silver', top].concat(rest.slice(0, 1)) };
    return { top: top, path: [top].concat(rest) };
  }
  var STONE_WORDS = [[/fancy-?colou?r/i, 'Fancy-color lab diamond'], [/\bpink\b/i, 'Pink lab diamond'], [/\byellow\b/i, 'Yellow lab diamond'], [/\bruby\b/i, 'Ruby']];
  function stonesOf(title) { var head = String(title).split(/Lab[- ]Grown/i)[0]; var out = []; STONE_WORDS.forEach(function (w) { if (w[0].test(head) || (w[1] === 'Ruby' && /\bruby\b/i.test(title))) out.push(w[1]); }); return out; }
  var settingOf = function (title) { var m = /(\d)-Prong|Bezel|Illusion-Set|Tiger-Claw|Prong-Set|Hidden Halo|Solitaire/i.exec(title); return m ? m[0].replace(/-Set$/i, '').replace(/^(\d)-Prong$/i, '$1-prong') : null; };
  var MLABEL = { white: 'White', yellow: 'Yellow', rose: 'Rose', 'two-tone': 'Two-tone', platinum: 'Platinum', silver: 'Silver' };
  var MORDER = ['White', 'Yellow', 'Rose', 'Two-tone', 'Platinum', 'Silver'];
  var mLabel = function (m) { var k = String(m == null ? '' : m).trim().toLowerCase(); return MLABEL[k] || (k ? k.charAt(0).toUpperCase() + k.slice(1) : ''); };

  /* ---------- live rows → the catalogue model the pages render ---------- */
  function rowProduct(r) {
    var title = String(r.title || '').trim(), ref = String(r.style_no == null ? '' : r.style_no).trim(); if (!title || !ref) return null;
    var metals = uniq((r.metals_in_stock || []).map(mLabel).filter(Boolean)).sort(function (a, b) { return MORDER.indexOf(a) - MORDER.indexOf(b); }); if (!metals.length) return null;
    var cl = classify(title, r.tags, metals), sh = shapesOf(title), st = stonesOf(title);
    var imgs = (r.images || []).filter(function (i) { return i && i.path; }), g = [];
    imgs.forEach(function (i) { g.push({ u: '', pth: i.path, t: 'render', w: 1000, h: 1000, mc: i.metal ? mLabel(i.metal) : '', cover: i.role === 'cover' }); });
    (r.videos || []).forEach(function (x) { if (x && x.path) g.push({ u: '', pth: x.path, t: 'render', kind: 'video', w: 1000, h: 1000, mc: x.metal ? mLabel(x.metal) : '' }); });
    var price = r.price == null || r.price === '' || isNaN(+r.price) ? null : +r.price;
    var v = metals.map(function (m) {
      var idx = []; g.forEach(function (x, i) { if (!x.kind && (x.mc === m || !x.mc)) idx.push(i); });
      idx.sort(function (a, b) { return (g[b].cover && g[b].mc === m ? 1 : 0) - (g[a].cover && g[a].mc === m ? 1 : 0) || a - b; });
      g.forEach(function (x, i) { if (x.kind && (x.mc === m || !x.mc)) idx.push(i); });
      return { m: m, mc: m, a: 1, ref: ref, im: idx, p: price, sh: sh.list.slice(), shu: sh.mixed ? 1 : 0, st: st.length ? st : [] };
    });
    var hv = v.filter(function (x) { return x.im.length; })[0];
    return { id: slug(ref), title: title, path: cl.path, top: cl.top, coll: cl.path[0] === 'Sterling Silver' ? 'silver' : 'gold', shape: sh.list.join(' + ') || (sh.mixed ? 'Mixed shapes' : ''), prim: sh.list[0] || 'Round',
      setting: settingOf(title), color: '', fam: slug(ref), unit: cl.top === 'Earrings' ? 'pair' : cl.top === 'Rings' ? 'ring' : cl.top === 'Bracelets' ? 'bracelet' : cl.top === 'Necklaces' ? 'necklace' : 'piece',
      fl: [], ns: 0, img: hv ? hv.im[0] : null, g: g, new: String(r.updated_at || ''), spec: { gw: null, col: [], clar: [], shapes: sh.list }, v: v, pl: [], tags: [],
      desc: r.description ? String(r.description) : '', lastOne: !!r.last_one_left, topSeller: !!r.top_seller, finalSale: !!r.final_sale };
  }
  /* the owner's rule: in stock only. Made-to-order-only rows, rows on memo and rows that are out never reach a buyer. */
  function inStock(r) { return r && r.stock_state === 'in_stock' && r.sale_mode !== 'made_to_order'; }

  /* ---------- signed picture URLs (private bucket) ---------- */
  var SIGN = {}, signBusy = null;
  function signedFor(path) { var s = SIGN[path]; return s && s.t > Date.now() ? s.u : ''; }
  function applySigned() { var n = 0; S.all.forEach(function (p) { p.g.forEach(function (x) { if (x.pth) { var u = signedFor(x.pth); if (u && x.u !== u) { x.u = u; n++; } } }); }); return n; }
  function signPaths(paths, force) {
    var need = uniq((paths || []).filter(function (x) { return x && (force || !signedFor(x)); })), chunks = [];
    for (var i = 0; i < need.length; i += 100) chunks.push(need.slice(i, i + 100));
    return Promise.all(chunks.map(function (ch) {
      return fetch(SB + '/storage/v1/object/sign/product-images', { method: 'POST', headers: { apikey: SBKEY, authorization: 'Bearer ' + SBKEY, 'content-type': 'application/json' }, body: JSON.stringify({ expiresIn: 3600, paths: ch }) })
        .then(function (r) { return r.ok ? r.json() : []; }).then(function (arr) { (arr || []).forEach(function (x) { if (x && x.path && x.signedURL) SIGN[x.path] = { u: SB + '/storage/v1' + x.signedURL, t: Date.now() + 55 * 60 * 1000 }; }); }).catch(function () {});
    })).then(applySigned);
  }
  var coverPaths = function (list) { var out = []; list.forEach(function (p) { p.v.forEach(function (v) { if (v.im[0] != null && p.g[v.im[0]] && p.g[v.im[0]].pth) out.push(p.g[v.im[0]].pth); }); }); return out; };
  var allPaths_ = function (p) { return p.g.filter(function (x) { return x.pth; }).map(function (x) { return x.pth; }); };
  function ensureSigned(p) { if (S.mode !== 'live' || !p) return; var miss = allPaths_(p).filter(function (x) { return !signedFor(x); }); if (!miss.length) return; signPaths(miss).then(function () { S.lastHtml = null; render(); }); }
  /* links expire after an hour: renew the ones in use shortly before, and on a failed picture */
  function renewSigns(force) {
    if (S.mode !== 'live' || signBusy) return; var soon = Object.keys(SIGN).filter(function (k) { return force || SIGN[k].t - Date.now() < 8 * 60 * 1000; }); if (!soon.length) return;
    signBusy = signPaths(soon, true).then(function () { signBusy = null; S.lastHtml = null; render(); }, function () { signBusy = null; });
  }
  setInterval(function () { try { renewSigns(false); } catch (e) {} }, 60 * 1000);
  document.addEventListener('error', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && /\/object\/sign\//.test(t.src || '')) renewSigns(true); }, true);

  /* ---------- the one loader ---------- */
  function sbGet(from, to) {
    return fetch(SB + '/rest/v1/si_products_public?select=*&stock_state=eq.in_stock&order=updated_at.desc', { headers: { apikey: SBKEY, authorization: 'Bearer ' + SBKEY, range: from + '-' + to, 'range-unit': 'items' } })
      .then(function (r) { if (!r.ok) throw new Error('feed ' + r.status); return r.json(); });
  }
  function fetchLive() {
    var rows = []; var step = function (from) { return sbGet(from, from + 999).then(function (a) { rows = rows.concat(a || []); return (a || []).length === 1000 ? step(from + 1000) : rows; }); };
    return step(0).then(function (all) {
      var seen = {}; var prods = all.filter(inStock).map(rowProduct).filter(function (p) { if (!p || seen[p.id]) return false; seen[p.id] = 1; return true; });
      return { products: prods, scales: {} };
    });
  }
  function fetchPreview() {
    return fetch('data/jewelry/preview.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('preview ' + r.status); return r.json(); }).then(function (c) {
      /* sample pieces obey the same rule: in stock only (a = 1) */
      var prods = (c.products || []).filter(function (p) { p.v = (p.v || []).filter(function (v) { return v.a === 1; }); return p.v.length; });
      return { products: prods, scales: c.scales || {} };
    });
  }
  function load(force) {
    if (S.cat && !force) return Promise.resolve(S.cat);
    if (S._p && !force) return S._p;
    S.err = null;
    S._p = (PREVIEW ? fetchPreview() : fetchLive()).then(function (cat) { S.cat = cat; index(); return PREVIEW ? null : signPaths(coverPaths(S.all)); })
      .then(function () { S.lastHtml = null; render(); buildMega(); buildGemMenu(); return S.cat; })
      .catch(function (e) { S.err = (e && e.message) || 'error'; S._p = null; render(); });
    render(); return S._p;
  }
  function st() { return null; }
  function hero(p) { var h = p.img != null && p.g[p.img] ? p.g[p.img] : null; return h; }

  /* The site stylesheet has broad element rules (html.sjL1 b / a, .sjL2 .ct / .pr …) that would restyle the catalogue's own
     <b>, <a>, .ct and .pr. Every catalogue rule is therefore scoped under its own root id, which outranks them. */
  function scopeCss(t) {
    t = t.replace(/\/\*[\s\S]*?\*\//g, '');
    var OUT = /^[#.]sjJW_(mega|gmega|toast|lb|chip)\b/;
    function split(s) { var o = [], d = 0, q = '', c = '', i; for (i = 0; i < s.length; i++) { var ch = s[i]; if (q) { if (ch === q) q = ''; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if (ch === ',' && !q && !d) { o.push(c); c = ''; } else c += ch; } o.push(c); return o; }
    function sel(s) { s = s.trim(); if (!s) return s; if (/^(html|body|:root|#sjJW_page\b)/.test(s)) return s; if (OUT.test(s)) return 'html body ' + s; if (/promo|\.dots/.test(s)) return '#sjJW_page ' + s + ',html body #sjJW_mega ' + s + ',html body #sjJW_gmega ' + s; return '#sjJW_page ' + s; }
    function walk(s) {
      var out = '', i = 0, n = s.length;
      while (i < n) {
        var j = i, q = ''; while (j < n && (q || s[j] !== '{')) { if (q) { if (s[j] === q) q = ''; } else if (s[j] === '"' || s[j] === "'") q = s[j]; j++; }
        if (j >= n) { out += s.slice(i); break; }
        var pre = s.slice(i, j).trim(), d = 1, k = j + 1; q = '';
        while (k < n && d) { var c = s[k]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{') d++; else if (c === '}') d--; k++; }
        var inner = s.slice(j + 1, k - 1);
        if (/^@(media|supports)/.test(pre)) out += pre + '{' + walk(inner) + '}';
        else if (pre[0] === '@') out += pre + '{' + inner + '}';
        else out += split(pre).map(sel).join(',') + '{' + inner + '}';
        i = k;
      }
      return out;
    }
    return walk(t);
  }

  /* ---------- override layer: replay the owner's op log over the import ---------- */
  function vidOf(v) { return [v.ref, slug(v.m), slug(v.s || ''), slug(v.b || ''), v.x ? 'c' : ''].join('.'); }   // opaque piece id (JW ref + options) — survives re-import
  function index() {
    var list = clone(S.cat.products || []);
    list.forEach(function (p) { p.places = [p.path].concat(p.pl || []); p.tags = p.tags || []; p.title0 = p.title; p.media = []; p.status = p.status || 'work'; p.v.forEach(function (v) { v.id = vidOf(v); }); });
    var byId = {}; list.forEach(function (p) { byId[p.id] = p; });
    var T = { extra: [], order: {}, tagpub: {} };
    list.forEach(function (p) { if (p.places.length) p.path = p.places[0]; p.unsorted = !p.places.length || (p.ns && !p.touched); if (p.status === 'hidden') p.hidden = 1; });
    S.tree = T; S.all = list; S.byId = byId;
    var pp = {}; list.forEach(function (p) { p.v.forEach(function (v) { if (v.p && +v.c) (pp[p.top] = pp[p.top] || []).push(v.p / v.c); }); }); S.ppcMed = {}; Object.keys(pp).forEach(function (k) { var a = pp[k].sort(function (x, y) { return x - y; }); S.ppcMed[k] = a[Math.floor(a.length / 2)]; });
    S.P = list.filter(function (p) { return !p.hidden && !p.unsorted; });
    S.fam = {}; S.P.forEach(function (p) { (S.fam[p.fam] = S.fam[p.fam] || []).push(p); });
    var N = {}; var mk = function (id, label, d, path) { return N[id] || (N[id] = { id: id, label: label, d: d, path: path, kids: [], prods: [], img: null, sc: -1 }); };
    var root = mk('', 'All jewelry', 0, []);
    var addPath = function (path, p) {
      var id = ''; path.forEach(function (lbl, i) { var par = id; id = (id ? id + '/' : '') + slug(lbl); var n = mk(id, lbl, i + 1, path.slice(0, i + 1)); if (N[par].kids.indexOf(id) < 0) N[par].kids.push(id);
        if (p && n.prods.indexOf(p) < 0) { n.prods.push(p); var h = hero(p); var sc = (h && h.t === 'render' ? 100000 : 0) + (st(p) ? st(p).oh : p.v.length); if (h && sc > n.sc) { n.sc = sc; n.img = h; } } });
    };
    TOPS.forEach(function (t) { addPath([t], null); });
    S.P.forEach(function (p) { if (root.prods.indexOf(p) < 0) root.prods.push(p); p.places.forEach(function (pl) { addPath(pl, p); }); });
    T.extra.forEach(function (pl) { addPath(pl, null); });
    Object.keys(N).forEach(function (id) { var o = T.order[id]; if (!o) return; N[id].kids.sort(function (a, b) { var ia = o.indexOf(N[a].label), ib = o.indexOf(N[b].label); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); }); });
    S.nodes = N;
    var tags = {}; list.forEach(function (p) { p.tags.forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); }); S.tags = tags;
  }

  /* ---------- price + availability ---------- */
  var KMUL = function (m) { return /18K/.test(m) ? 1.28 : /10K/.test(m) ? 0.85 : /Plat/i.test(m) ? 1.6 : /silver/i.test(m) ? 0.32 : 1; };
  var BASE = { Rings: [260, 230], Earrings: [95, 250], Bracelets: [180, 150], Necklaces: [150, 160] };
  function sample(p, v) { var b = BASE[p.top] || [150, 180]; var c = +v.c || 0.5; return Math.round(((b[0] + b[1] * c) * KMUL(v.m)) / 5) * 5; }
  function price(p, v) { return v.p != null ? v.p : null; }
  var isSample = function () { return false; };
  var realPrices = function () { return S.all.some(function (p) { return p.v.some(function (v) { return v.p != null; }); }); };
  function availWord(v) { return v.a === 1 ? 'In stock' : v.a === 2 ? 'Made to order · ' + CFG.mtoLead : 'Sold out'; }
  function pAvail(p) { return p.v.some(function (v) { return v.a === 1; }) ? 1 : p.v.some(function (v) { return v.a === 2; }) ? 2 : 0; }
  var METAL_ICON = function (mc) { return mc === 'Yellow' ? 'assets/jewelry/metal-yellow.png' : 'assets/jewelry/metal-white.png'; };
  var metalCls = function (mc) { return mc === 'Rose' ? ' rose' : mc === 'Two-tone' ? ' two' : ''; };
  var metalName = function (m) { return /silver/i.test(m) ? 'Sterling Silver' : /^Two-tone 18K/.test(m) ? '18K Gold + Platinum' : /Platinum/.test(m) ? 'Platinum' : /request/i.test(m) ? 'Metal on request' : m.replace(/(White|Yellow|Rose|Two-tone)$/, '$1 Gold'); };
  var SHAPE_FILE = { 'Tapered baguette': 'tapered', 'Half moon': 'half', 'Trillion': 'trillion', 'Mixed shapes': 'multishape' };
  var shapeIcon = function (s, state) { var k = SHAPE_FILE[s] || String(s || 'round').toLowerCase().split(' + ')[0]; return 'assets/shapes/' + k + '-' + (state || 'unselected') + '.svg'; };
  var stoneIcon = function (s) { var g = /Ruby/.test(s) ? 'ruby' : /Sapphire/.test(s) ? 'sapphire' : /Emerald/.test(s) && !/diamond/.test(s) ? 'emerald' : null; return g ? 'assets/gems/' + g + '-oval-unselected.svg' : 'assets/shapes/round-unselected.svg'; };

  /* ---------- shape expression (rule V): a list of AND-groups joined by OR; "and" binds tighter ---------- */
  function shGroups(items) { var gs = []; items.forEach(function (it, i) { if (i === 0 || it.c !== 'and') gs.push([it.s]); else gs[gs.length - 1].push(it.s); }); return gs.map(uniq); }
  function shapeEval(sh, shu, expr) {
    if (!expr || !expr.items || !expr.items.length) return true;
    if (expr.mode === 'only' && shu) return false;                    // unknown / "mixed" shape lists never count as "only"
    var set = {}; (sh || []).forEach(function (s) { set[s] = 1; });
    return shGroups(expr.items).some(function (g) {
      if (!g.every(function (s) { return set[s]; })) return false;
      if (expr.mode !== 'only') return true;
      return (sh || []).every(function (s) { return g.indexOf(s) >= 0; });
    });
  }
  function shSummary(expr) {
    var gs = shGroups(expr.items); if (!gs.length) return '';
    var g = gs.map(function (x) { return x.length > 1 ? x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1] + ' together' : x[0]; });
    var single = gs.every(function (x) { return x.length === 1; });
    var body = g.length > 1 ? (single ? g.slice(0, -1).join(', ') + ' or ' + g[g.length - 1] : g.slice(0, -1).join(', ') + ', or ' + g[g.length - 1]) : g[0];
    if (expr.mode === 'only') return 'Pieces made only of ' + body + ' — no other shapes.';
    return 'Pieces with ' + body + ' — other shapes allowed.';
  }

  /* ---------- styles ---------- */
  var css = document.createElement('style'); css.id = P + 'css'; css.textContent = [
    '#' + P + 'page{font-family:var(--font-body,system-ui);color:#181320;margin:6px 0 0}#' + P + 'page *{box-sizing:border-box}',
    'html.sjJW_sub #' + P + 'page ~ *,html.sjJW_sub .' + P + 'pre,html.sjJW_sub .' + P + 'post,html.sjJW_sub #sj-root .' + P + 'post,html.sjJW_sub #sjPromos.' + P + 'post{display:none!important}html.sjJW_sub #sjJump{display:none!important}',
    'html.sjJW_sub .sjStick:not(.nav){position:sticky!important;top:var(--sjL1,56px)!important}',
    '.' + P + 'cbar{display:flex;align-items:center;gap:8px;overflow-x:auto;scrollbar-width:none;padding:10px 0 4px}.' + P + 'cbar::-webkit-scrollbar{display:none}',
    '.' + P + 'cbar b{font-size:10px;font-weight:700;letter-spacing:2.4px;color:#6d497e;white-space:nowrap;margin-right:4px}',
    '.' + P + 'cbar a,.' + P + 'cbar button{all:unset;cursor:pointer;flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:1px solid #BAAEC6;background:#fff;color:#261d3d;font:700 10.5px var(--font-body,system-ui);letter-spacing:1.6px;white-space:nowrap}.' + P + 'cbar a:hover{border-color:#261d3d}.' + P + 'cbar a.on{background:#181320;border-color:#181320;color:#fff}',
    '.' + P + 'cbar .org{margin-left:auto;border-color:#6d497e;color:#6d497e}.' + P + 'cbar .org i{display:inline-block;width:26px;height:14px;border-radius:8px;background:#D9D3DF;position:relative}.' + P + 'cbar .org i:after{content:"";position:absolute;left:2px;top:2px;width:10px;height:10px;border-radius:50%;background:#fff;transition:left .15s}.' + P + 'cbar .org.on{background:#6d497e;color:#fff}.' + P + 'cbar .org.on i{background:#c9cdd3}.' + P + 'cbar .org.on i:after{left:14px}',
    '.' + P + 'crumb{font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#5B5470;padding:10px 0 0;display:flex;gap:6px;flex-wrap:wrap}.' + P + 'crumb a{color:#6d497e;text-decoration:none}.' + P + 'crumb a:hover{text-decoration:underline}',
    '#' + P + 'page .r{position:relative;cursor:pointer;color:#181320;text-decoration:none}#' + P + 'page .r:hover h3{text-decoration:underline}',
    '#' + P + 'page .r .ph{aspect-ratio:1.25/1;display:flex;align-items:center;justify-content:center;background:#fff;overflow:hidden}',
    '#' + P + 'page .ph img.rn{width:100%;height:100%;object-fit:contain;padding:6% 8%}#' + P + 'page .ph img.th{max-width:100%;max-height:100%;width:auto;height:auto}',
    '#' + P + 'page .ph .none{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:9.5px;font-weight:700;letter-spacing:1.6px;color:#6B6577}#' + P + 'page .ph .none img{width:56px;height:56px;opacity:.55}',
    '#' + P + 'page .r .ml{display:flex;align-items:center;gap:6px;font-size:11.5px;color:#5B5470}',
    '.' + P + 'mi{width:18px;height:18px;display:inline-block;vertical-align:middle}.' + P + 'mi.rose{filter:sepia(.6) saturate(2.2) hue-rotate(-28deg) brightness(1.02)}.' + P + 'mi.two{filter:sepia(.25)}',
    '.' + P + 'smp{display:inline-block;font-size:8.5px;font-weight:700;letter-spacing:1.2px;color:#B8526D;border:1px solid #E4B9C5;padding:2px 5px;vertical-align:middle}',
    '#' + P + 'page .r .act2{display:flex}#' + P + 'page .r .act2 .memo{flex:1}',
    '#' + P + 'page .sjSec .top a{color:#fff}',
    '.' + P + 'subs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;padding:14px 16px;border-bottom:1px solid #E3DDEA}',
    '.' + P + 'subs button{all:unset;cursor:pointer;display:flex;flex-direction:column;border:1px solid #D9D3DF;background:#fff;transition:border-color .12s,box-shadow .12s}.' + P + 'subs button:hover,.' + P + 'subs button:focus-visible{border-color:#6d497e;box-shadow:0 6px 16px rgba(24,19,32,.10)}.' + P + 'subs button.on{border:2px solid rgb(96,65,115);background:rgb(239,232,244)}',
    '.' + P + 'subs button span{display:flex;align-items:center;justify-content:center;aspect-ratio:1.5/1;background:#fff;overflow:hidden}.' + P + 'subs button span img{max-width:100%;max-height:100%}.' + P + 'subs button span img.rn{width:100%;height:100%;object-fit:contain;padding:6%}',
    '.' + P + 'subs button b{display:block;padding:8px 10px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#261d3d;text-align:center}',
    '@media(max-width:560px){.' + P + 'subs{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:128px;overflow-x:auto}}',
    '.' + P + 'lay{display:grid;grid-template-columns:270px minmax(0,1fr);background:#E3DDEA;gap:1px}.' + P + 'lay.nop{grid-template-columns:minmax(0,1fr)}.' + P + 'lay>*{background:#fff;min-width:0}',
    '@media(max-width:900px){.' + P + 'lay{grid-template-columns:minmax(0,1fr)}.' + P + 'lay>.' + P + 'fp{display:none}}',
    '.' + P + 'fp{padding:4px 16px 16px}.' + P + 'fp .fh{display:flex;align-items:center;justify-content:space-between;padding:12px 0 8px;border-bottom:1px solid #E3DDEA}.' + P + 'fp .fh b{font-size:11px;font-weight:700;letter-spacing:1.8px}.' + P + 'fp .fh span{font-size:11.5px;color:#5B5470}',
    '.' + P + 'fs{border-bottom:1px solid #E3DDEA}.' + P + 'fs>summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;min-height:44px;font-size:10px;font-weight:700;letter-spacing:1.8px;color:rgb(59,82,85);text-transform:uppercase}.' + P + 'fs>summary::-webkit-details-marker{display:none}.' + P + 'fs>summary:after{content:"▾";font-size:11px}.' + P + 'fs:not([open])>summary:after{content:"▸"}.' + P + 'fs>div{padding:0 0 12px}',
    '.' + P + 'fp label{display:flex;align-items:center;gap:9px;min-height:32px;font-size:12.5px;cursor:pointer;color:#261d3d}.' + P + 'fp label.kid{padding-left:22px;font-size:12px;min-height:28px}.' + P + 'fp input[type=checkbox]{width:16px;height:16px;accent-color:#3f2a57;margin:0}',
    '.' + P + 'tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:4px}.' + P + 'tiles button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:58px;padding:4px 2px;border:1px solid transparent;font:600 9px var(--font-body,system-ui);letter-spacing:.8px;color:rgb(46,65,68);text-transform:uppercase;text-align:center}.' + P + 'tiles button img{width:30px;height:30px}.' + P + 'tiles button:hover{background:#F7F5FA}.' + P + 'tiles button.on{background:rgb(239,232,244);border-color:rgb(96,65,115)}',
    '.' + P + 'tiles.lbl{grid-template-columns:repeat(auto-fill,minmax(100px,1fr))}.' + P + 'tiles.lbl button{min-height:36px;border-color:rgb(186,174,198);font-size:10px}',
    '.' + P + 'rng .two{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;align-items:center}.' + P + 'rng input[type=number]{width:100%;height:34px;border:1px solid #BAAEC6;padding:0 8px;font:600 12.5px var(--font-body,system-ui);border-radius:0}.' + P + 'rng .sl{position:relative;height:28px;margin-top:8px}',
    '.' + P + 'rng .sl input{position:absolute;left:0;right:0;top:6px;width:100%;margin:0;pointer-events:none;-webkit-appearance:none;appearance:none;background:none;height:16px}.' + P + 'rng .sl input::-webkit-slider-thumb{pointer-events:auto;-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:#261d3d;border:2px solid #fff;box-shadow:0 0 0 1px #261d3d;cursor:pointer}.' + P + 'rng .sl input::-moz-range-thumb{pointer-events:auto;width:16px;height:16px;border-radius:50%;background:#261d3d;border:2px solid #fff;cursor:pointer}',
    '.' + P + 'rng .sl:before{content:"";position:absolute;left:0;right:0;top:13px;height:2px;background:#D9D3DF}.' + P + 'rng .sl i{position:absolute;top:13px;height:2px;background:#261d3d}',
    '.' + P + 'tb{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 16px;border-bottom:1px solid #E3DDEA}.' + P + 'tb .cnt{font-size:12px;font-weight:700;color:#261d3d}.' + P + 'tb .sp{flex:1}',
    '.' + P + 'tb select{height:34px;border:1px solid #BAAEC6;background:#fff;font:700 11.5px var(--font-body,system-ui);color:#261d3d;padding:0 6px;border-radius:0;max-width:100%}.' + P + 'tb label{font-size:10px;font-weight:700;letter-spacing:1.6px;color:#5B5470;display:flex;align-items:center;gap:6px;max-width:100%}',
    '.' + P + 'tbtn{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px;border:1px solid #BAAEC6;background:#fff;color:#261d3d;font:700 10px var(--font-body,system-ui);letter-spacing:1.6px;white-space:nowrap}.' + P + 'tbtn:hover{background:#F3EEF7;border-color:#261d3d}',
    '.' + P + 'dens{display:inline-flex}.' + P + 'dens button{all:unset;cursor:pointer;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:1px solid #BAAEC6;margin-left:-1px;font:700 10px var(--font-body,system-ui);color:#261d3d}.' + P + 'dens button.on{background:#261d3d;color:#fff;border-color:#261d3d}@media(max-width:1100px){.' + P + 'dens{display:none}}',
    '@media(min-width:901px){.' + P + 'fmob{display:none!important}}@media(max-width:900px){.' + P + 'hidef{display:none!important}}',
    '.' + P + 'ap{display:flex;gap:6px 8px;flex-wrap:wrap;align-items:center;min-height:36px;padding:5px 10px;background:#F3EEF7;border:1px solid #BAAEC6;margin:10px 16px 0}',
    '.' + P + 'ap>span.l{font-size:10px;font-weight:700;letter-spacing:1.8px;color:#261D3D;margin-right:4px;white-space:nowrap}',
    '.' + P + 'ap .ch{all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;background:#261D3D;color:#fff;padding:3px 8px 3px 10px;font-size:11.5px;min-height:24px}.' + P + 'ap .ch span{font-size:14px;line-height:1;opacity:.35;transition:opacity .14s}.' + P + 'ap .ch:hover span,.' + P + 'ap .ch:focus-visible span{opacity:1}',
    '.' + P + 'ap .clr{all:unset;cursor:pointer;flex:0 0 auto;width:28px;height:28px;display:flex;align-items:center;justify-content:center;border:1px solid #BAAEC6;background:#fff;color:#261d3d;font-size:16px}',
    '.' + P + 'shx{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:2px 4px;border:1px solid #BAAEC6;background:#fff}.' + P + 'shx b{font-size:10px;font-weight:700;letter-spacing:1.6px;color:#261D3D;padding:0 4px}',
    '.' + P + 'shx select{height:28px;min-width:44px;border:1px solid #BAAEC6;background:#fff;font:700 11px var(--font-body,system-ui);color:#261D3D;border-radius:0;padding:0 4px}',
    '.' + P + 'shx .grp{display:inline-flex;align-items:center;gap:4px;padding:1px 3px}.' + P + 'shx.mixed .grp{border-left:2px solid #6d497e;border-right:2px solid #6d497e;padding:1px 5px;background:#FBF9FD}',
    '.' + P + 'shx .si{all:unset;cursor:pointer;position:relative;width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:#fff;border:1.5px solid #261D3D}.' + P + 'shx .si img{width:22px;height:22px}.' + P + 'shx .si span{position:absolute;right:-3px;top:-5px;width:14px;height:14px;border-radius:50%;background:#fff;color:#261D3D;font-size:11px;line-height:13px;text-align:center;border:1px solid #BAAEC6}',
    '.' + P + 'apsum{margin:4px 16px 0;font-size:11.5px;color:#5B5470}',
    '@media(max-width:560px){.' + P + 'shx select,.' + P + 'shx .si{min-height:44px;min-width:44px}.' + P + 'shx .si img{width:26px;height:26px}.' + P + 'ap .clr{width:44px;height:44px}.' + P + 'ap .ch{min-height:36px}.' + P + 'ap,.' + P + 'apsum{margin-left:10px;margin-right:10px}}',
    '#' + P + 'page .' + P + 'g.grid{margin-top:10px}@media(min-width:1101px){#' + P + 'page .' + P + 'g.grid{grid-template-columns:repeat(var(--jwc,4),minmax(0,1fr))}}',
    '.' + P + 'more{display:flex;justify-content:center;padding:16px}.' + P + 'btn{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 18px;border:1px solid #BAAEC6;background:#fff;color:#261d3d;font:700 10.5px var(--font-body,system-ui);letter-spacing:1.6px;text-transform:uppercase}.' + P + 'btn.pri{background:#261d3d;border-color:#261d3d;color:#fff}.' + P + 'btn.pri:hover{background:#3f2a57}.' + P + 'btn.sm{height:28px;padding:0 9px;font-size:9.5px}',
    '.' + P + 'empty{padding:36px 20px;text-align:center}.' + P + 'empty h3{margin:0 0 6px;font-size:16px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}.' + P + 'empty p{margin:0 0 14px;color:#5B5470;font-size:13px}',
    '.' + P + 'pdp{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);background:#E3DDEA;gap:1px}@media(max-width:900px){.' + P + 'pdp{grid-template-columns:minmax(0,1fr)}}',
    '.' + P + 'pdp>section{background:#fff;padding:18px 22px}@media(max-width:560px){.' + P + 'pdp>section{padding:14px}}',
    '.' + P + 'main{position:relative;aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;background:#fff;overflow:hidden;border:1px solid #E3DDEA}.' + P + 'main img.rn{width:100%;height:100%;object-fit:contain;padding:4%;transition:transform .12s}.' + P + 'main img.th{max-width:100%;max-height:100%}',
    '.' + P + 'main.zm{cursor:zoom-in}.' + P + 'main .nt{position:absolute;left:8px;bottom:8px;font-size:9.5px;font-weight:700;letter-spacing:1.4px;color:#5B5470;background:rgba(255,255,255,.9);padding:4px 7px}.' + P + 'main .zb{all:unset;cursor:pointer;position:absolute;right:8px;bottom:8px;font-size:9.5px;font-weight:700;letter-spacing:1.4px;color:#261d3d;background:#fff;border:1px solid #BAAEC6;padding:5px 8px}',
    '.' + P + 'ths{display:flex;gap:6px;margin-top:8px;overflow-x:auto}.' + P + 'ths button{all:unset;cursor:pointer;flex:0 0 64px;height:64px;border:1px solid #D9D3DF;background:#fff center/contain no-repeat}.' + P + 'ths button.on{border:2px solid #261d3d}',
    '.' + P + 'info h2{margin:0;font-family:"Open Sauce Sans",Arial,sans-serif;font-size:24px;line-height:29px;font-weight:700;letter-spacing:1.2px;color:rgb(46,65,68);text-transform:uppercase}@media(max-width:560px){.' + P + 'info h2{font-size:19px;line-height:24px}}',
    '.' + P + 'info .sl{font-size:12px;color:rgb(59,82,85);margin-top:4px}.' + P + 'info .prl{display:flex;align-items:baseline;flex-wrap:wrap;gap:8px;margin:12px 0 4px}.' + P + 'info .prl b{font-size:26px;font-weight:700;color:#181320}.' + P + 'info .prl span{font-size:11px;color:#5B5470}',
    '.' + P + 'grp{margin-top:16px}.' + P + 'grp h5{margin:0 0 8px;font-size:10px;font-weight:600;letter-spacing:1.8px;color:rgb(59,82,85);text-transform:uppercase}.' + P + 'grp h5 em{font-style:normal;font-weight:700;letter-spacing:.4px;text-transform:none;color:#181320;font-size:12px;margin-left:6px}',
    '.' + P + 'sw{display:flex;gap:8px;flex-wrap:wrap}.' + P + 'sw button{all:unset;cursor:pointer;width:42px;height:42px;display:flex;align-items:center;justify-content:center;border:1px solid rgb(186,174,198);background:#fff}.' + P + 'sw button img{width:30px;height:30px}.' + P + 'sw button.on{background:rgb(239,232,244);border:2px solid rgb(96,65,115);box-shadow:inset 0 0 0 1px rgb(96,65,115)}',
    '.' + P + 'ct{display:grid;grid-template-columns:repeat(auto-fill,minmax(70px,1fr));gap:6px}.' + P + 'ct button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:52px;border:1px solid rgb(195,207,204);background:#fff;text-align:center}',
    '.' + P + 'ct button b{font-size:15px;line-height:18px;font-weight:400;color:rgb(46,65,68)}.' + P + 'ct button small{font-size:8px;line-height:11px;font-weight:600;letter-spacing:1.5px;color:rgb(92,115,118)}.' + P + 'ct button i{font-style:normal;font-size:10.5px;font-weight:600;color:rgb(46,65,68);margin-top:2px}.' + P + 'ct button.on{background:rgb(239,232,244);border:2px solid rgb(96,65,115)}',
    '.' + P + 'set{display:flex;gap:6px;flex-wrap:wrap}.' + P + 'set a{display:flex;flex-direction:column;align-items:center;gap:3px;width:84px;padding:6px 4px;border:1px solid rgb(186,174,198);background:#fff;text-decoration:none;color:rgb(46,65,68);font-size:9px;letter-spacing:1px;text-transform:uppercase;text-align:center}.' + P + 'set a span{width:56px;height:44px;background:#fff center/contain no-repeat}.' + P + 'set a.on{background:rgb(239,232,244);border:2px solid rgb(96,65,115)}',
    '.' + P + 'pk{border:1px solid #D9D3DF;margin-top:10px}.' + P + 'pk .hd{padding:8px 12px;background:#F3EEF7;font-size:10px;font-weight:700;letter-spacing:1.6px;color:#3f2a57}',
    '.' + P + 'pc{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px 12px;align-items:center;padding:10px 12px;border-top:1px solid #E3DDEA}.' + P + 'pc.on{background:#FBF9FD}',
    '.' + P + 'pc .a b{display:block;font-size:13.5px;font-weight:700;color:#181320}.' + P + 'pc .a span{display:block;font-size:11.5px;color:#5B5470;margin-top:2px}.' + P + 'pc .a span img{width:14px;height:14px;vertical-align:-3px;margin-right:3px}.' + P + 'pc .a em{font-style:normal;font-size:10px;font-weight:700;letter-spacing:1.2px;color:#3F2A57}.' + P + 'pc .a em.so{color:#5B5470}.' + P + 'pc .a em.mto{color:#6d497e}',
    '.' + P + 'pc .pr2{font-size:15px;font-weight:700;color:#181320;text-align:right;white-space:nowrap}.' + P + 'pc .ad{display:flex;gap:6px;align-items:center}',
    '.' + P + 'pc .q{display:inline-flex;border:1px solid rgb(186,174,198)}.' + P + 'pc .q button{all:unset;cursor:pointer;width:28px;height:34px;text-align:center;font-size:16px;color:#261d3d}.' + P + 'pc .q span{min-width:24px;text-align:center;line-height:34px;font-weight:700;font-size:13px}',
    '.' + P + 'pc .add{all:unset;cursor:pointer;height:36px;padding:0 14px;background:#261d3d;color:#fff;font:700 10.5px var(--font-body,system-ui);letter-spacing:1.6px;white-space:nowrap}.' + P + 'pc .add:hover{background:#3f2a57}',
    '@media(max-width:560px){.' + P + 'pc{grid-template-columns:minmax(0,1fr) auto}.' + P + 'pc .ad{grid-column:1/-1}.' + P + 'pc .add{flex:1;text-align:center}}',
    '.' + P + 'act2{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.' + P + 'act2 .memo{all:unset;cursor:pointer;flex:1;text-align:center;height:34px;line-height:34px;border:1px solid rgb(186,174,198);background:#fff;color:#261d3d;font:700 10px var(--font-body,system-ui);letter-spacing:1.4px}',
    '.' + P + 'specs{margin:18px 0 0;border-top:1px solid #E3DDEA}.' + P + 'specs div{display:grid;grid-template-columns:140px minmax(0,1fr);gap:8px;padding:8px 0;border-bottom:1px solid #E3DDEA;font-size:12px}.' + P + 'specs dt{font-size:10px;font-weight:700;letter-spacing:1.4px;color:#5B5470;text-transform:uppercase}.' + P + 'specs dd{margin:0;color:#261d3d}',
    '.' + P + 'ask{margin-top:12px;border:1px solid #D9D3DF;padding:12px}.' + P + 'ask textarea{width:100%;min-height:70px;border:1px solid #BAAEC6;padding:8px;font:inherit;font-size:13px;border-radius:0}.' + P + 'ask p{margin:0 0 8px;font-size:12px;color:#5B5470}',
    '.' + P + 'tr{display:grid;grid-template-columns:52px minmax(0,1fr) repeat(3,80px) minmax(0,1.3fr);gap:10px;align-items:center;padding:8px 16px;border-bottom:1px solid #E3DDEA;font-size:12.5px}.' + P + 'tr.h{font-size:9.5px;font-weight:700;letter-spacing:1.4px;color:#5B5470;background:#F7F5FA}.' + P + 'tr .ti{width:44px;height:44px;background:#fff center/contain no-repeat;border:1px solid #E3DDEA}.' + P + 'tr a{color:#181320;font-weight:700;text-decoration:none}.' + P + 'tr .r2{color:#5B5470;font-size:11px}.' + P + 'tr.d1{background:#FBF9FD}.' + P + 'tr.d1 a{text-transform:uppercase;letter-spacing:1px}.' + P + 'tr.d2 .nm{padding-left:14px}.' + P + 'tr.d3 .nm{padding-left:30px;font-weight:500}.' + P + 'tr.d4 .nm{padding-left:44px;font-weight:500}',
    '.' + P + 'tr .te{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}',
    '@media(max-width:760px){.' + P + 'tr{grid-template-columns:44px minmax(0,1fr) 54px}.' + P + 'tr .r2,.' + P + 'tr .c3{display:none}}',
    '.' + P + 'oh{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 14px;margin:8px 0 0;background:#261D3D;color:#fff;font-size:12px}.' + P + 'oh b{font-size:10.5px;letter-spacing:1.8px}.' + P + 'oh .nt{color:#E4D8EE}.' + P + 'oh .sp{flex:1}.' + P + 'oh button,.' + P + 'oh a{all:unset;cursor:pointer;height:30px;padding:0 10px;display:inline-flex;align-items:center;border:1px solid #6d497e;color:#fff;font:700 10px var(--font-body,system-ui);letter-spacing:1.4px}.' + P + 'oh button:hover,.' + P + 'oh a:hover{background:#3f2a57}',
    '.' + P + 'es{display:flex;flex-direction:column;gap:6px;margin:4px -14px -16px;padding:8px 10px 10px;background:#FBF9FD;border-top:1px dashed #BAAEC6;cursor:default;font-size:11px}',
    '.' + P + 'es .rw{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.' + P + 'es .rw>i{font-style:normal;font-size:9px;font-weight:700;letter-spacing:1.4px;color:#6d497e;min-width:36px}',
    '.' + P + 'pl{display:inline-flex;align-items:center;gap:3px;border:1px solid #BAAEC6;background:#fff;padding:2px 2px 2px 6px;font-size:10.5px;color:#261d3d}.' + P + 'pl.pr{border-color:#261D3D;background:#EFE8F4;font-weight:700}.' + P + 'pl button{all:unset;cursor:pointer;width:22px;height:22px;text-align:center;line-height:22px;color:#6d497e;font-size:12px}.' + P + 'pl button:hover{background:#E3DDEA}',
    '.' + P + 'es .ob{all:unset;cursor:pointer;height:26px;padding:0 8px;border:1px solid #BAAEC6;background:#fff;color:#261d3d;font:700 9.5px var(--font-body,system-ui);letter-spacing:1.2px}.' + P + 'es .ob:hover{border-color:#261d3d}.' + P + 'es .ob.no{border-color:#C9A3AE;color:#8B2F49}',
    '.' + P + 'es input[type=text]{height:26px;border:1px solid #BAAEC6;padding:0 6px;font-size:11px;width:110px;border-radius:0}.' + P + 'pick{position:absolute;left:0;right:0;z-index:40;background:#fff;border:1px solid #261d3d;box-shadow:0 14px 30px rgba(24,19,32,.2);padding:8px;max-height:300px;overflow:auto;color:#261d3d}',
    '.' + P + 'pick input{width:100%;height:34px;border:1px solid #BAAEC6;padding:0 8px;margin-bottom:6px;font-size:12px;box-sizing:border-box}.' + P + 'pick button{all:unset;cursor:pointer;display:block;width:100%;padding:7px 6px;font-size:11.5px;color:#261d3d;box-sizing:border-box}.' + P + 'pick button[hidden]{display:none}.' + P + 'pick button:hover{background:#F3EEF7}',
    '.' + P + 'ck{position:absolute;left:8px;top:8px;z-index:3;width:30px;height:30px;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid #6d497e;cursor:pointer}.' + P + 'ck input{width:18px;height:18px;margin:0;accent-color:#3f2a57}',
    '.' + P + 'bulk{position:sticky;bottom:0;z-index:20;display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 14px;background:#181320;color:#fff;font-size:12px}.' + P + 'bulk input{height:32px;border:1px solid #6d497e;background:#261d3d;color:#fff;font:600 11.5px var(--font-body,system-ui);border-radius:0;padding:0 6px;width:120px}.' + P + 'bulk button{all:unset;cursor:pointer;height:32px;padding:0 10px;border:1px solid #6d497e;font:700 10px var(--font-body,system-ui);letter-spacing:1.4px}',
    '.' + P + 'bulk .' + P + 'pick{bottom:calc(100% + 4px);top:auto}',
    '.' + P + 'log{padding:8px 16px}.' + P + 'log div{display:flex;gap:10px;padding:6px 0;border-bottom:1px solid #E3DDEA;font-size:12px}.' + P + 'log time{color:#6B6577;font-size:11px;min-width:150px}',
    '.' + P + 'mega{position:fixed;left:0;right:0;z-index:2147481000;background:#fff;border-top:1px solid #D9D3DF;border-bottom:1px solid #D9D3DF;box-shadow:0 18px 40px rgba(24,19,32,.14);font-family:var(--font-body,system-ui);display:none}.' + P + 'mega.on{display:block}',
    '.' + P + 'mega .in{max-width:1400px;margin:0 auto;padding:18px clamp(14px,4vw,28px) 12px;display:grid;grid-template-columns:repeat(var(--jwcols,6),minmax(0,1fr)) 250px;gap:18px;max-height:calc(100vh - 140px);overflow:auto}.' + P + 'mega.gm .in{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 250px;max-width:820px}',
    '.' + P + 'mega h6{margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:1.5px;overflow-wrap:anywhere;min-width:0}.' + P + 'mega h6 a{color:#181320;text-decoration:none}.' + P + 'mega h6 a:hover{color:#6d497e}',
    '.' + P + 'mega a.s{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:12.5px;color:#261d3d;text-decoration:none}.' + P + 'mega a.s:hover{color:#6d497e;text-decoration:underline}.' + P + 'mega a.s img{width:22px;height:22px}.' + P + 'mega a.ss{display:block;padding:2px 0 2px 12px;font-size:11.5px;color:#5B5470;text-decoration:none}.' + P + 'mega a.ss:hover{color:#6d497e}',
    '.' + P + 'mega em{font-style:normal;font-size:10px;color:#6B6577;margin-left:4px}',
    '.' + P + 'promo a{display:block;text-decoration:none;color:#fff;position:relative;aspect-ratio:1/1.05;background:#181320 center/cover no-repeat;overflow:hidden}.' + P + 'promo a:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(24,19,32,0) 35%,rgba(24,19,32,.86))}',
    '.' + P + 'promo a div{position:absolute;left:14px;right:14px;bottom:12px;z-index:1}.' + P + 'promo small{display:block;font-size:9.5px;font-weight:700;letter-spacing:1.8px;color:#c9cdd3}.' + P + 'promo b{display:block;font-size:15px;line-height:19px;font-weight:700;letter-spacing:.6px;margin-top:4px}.' + P + 'promo span{display:inline-block;margin-top:8px;font-size:10px;font-weight:700;letter-spacing:1.6px}',
    '.' + P + 'dots{display:flex;gap:2px;justify-content:center;margin-top:4px}.' + P + 'dots button{all:unset;cursor:pointer;width:22px;height:22px;display:flex;align-items:center;justify-content:center}.' + P + 'dots button:before{content:"";width:8px;height:8px;border-radius:50%;background:#D9D3DF}.' + P + 'dots button.on:before{background:#261d3d}.' + P + 'dots button:focus-visible{outline:2px solid #6d497e}',
    '@media(max-width:900px){.' + P + 'mega .in,.' + P + 'mega.gm .in{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;max-height:calc(100vh - 110px);max-width:none}.' + P + 'promo{grid-column:1/-1}.' + P + 'promo a{aspect-ratio:2.2/1}}',
    '.' + P + 'sheetbg{position:fixed;inset:0;background:rgba(24,19,32,.45);z-index:2147481500}.' + P + 'sheet{position:fixed;left:0;top:0;bottom:0;width:min(360px,92vw);z-index:2147481501;background:#fff;display:flex;flex-direction:column;font-family:var(--font-body,system-ui);animation:sjJWin .18s ease-out}@keyframes sjJWin{from{transform:translateX(-100%)}to{transform:none}}',
    '.' + P + 'sheet .hd{display:flex;align-items:center;justify-content:space-between;height:52px;padding:0 6px 0 16px;background:#261D3D;color:#fff;font:700 12px var(--font-body,system-ui);letter-spacing:2px}.' + P + 'sheet .hd button{all:unset;cursor:pointer;width:44px;height:44px;text-align:center;font-size:24px;color:#fff}',
    '.' + P + 'sheet .bd{overflow:auto;flex:1}.' + P + 'sheet .ft{display:flex;gap:8px;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid #BAAEC6}.' + P + 'sheet .ft button{all:unset;cursor:pointer;flex:1;height:46px;text-align:center;background:#261D3D;color:#fff;font:700 12px var(--font-body,system-ui);letter-spacing:1.8px}.' + P + 'sheet .ft button.cl{flex:0 0 auto;padding:0 14px;background:#fff;color:#261D3D;border:1.5px solid #BAAEC6}',
    '#' + P + 'lb{position:fixed;inset:0;z-index:2147482500;background:rgba(255,255,255,.98);display:flex;align-items:center;justify-content:center;cursor:zoom-out}#' + P + 'lb img{max-width:96vw;max-height:92vh;object-fit:contain}#' + P + 'lb button{all:unset;cursor:pointer;position:absolute;top:10px;right:14px;font-size:28px;color:#261d3d}',
    '.' + P + 'toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483000;background:#181320;color:#fff;padding:12px 18px;font:700 13px var(--font-body,system-ui);box-shadow:0 10px 30px rgba(0,0,0,.25);max-width:92vw}',
    /* ===== round 7: exact values from the owner's design source (Jewelry.html / Jewelry Product Page.html) ===== */
    '#' + P + 'page{color:#261D3D;font-family:"Open Sauce Sans",var(--font-body,system-ui)}#' + P + 'page button,#' + P + 'page select,#' + P + 'page input{font-family:inherit}',
    /* team-only launch strip (AC) */
    '.' + P + 'gate{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:8px 14px;margin:6px 0 0;background:#F3EEF7;border:1px solid #C9CDD3;color:#3F2A57;font-size:12px}.' + P + 'gate b{font-size:10px;letter-spacing:2px}.' + P + 'gate.on{background:#F3EEF7;border-color:#D9D3DF;color:#261D3D}.' + P + 'gate button{all:unset;cursor:pointer;margin-left:auto;padding:6px 12px;border:1px solid currentColor;font-size:10px;font-weight:700;letter-spacing:1.6px}',
    /* sub-nav — her header row 2: 42px, 11px/700/3px, active 2px #6D497E, dropdown 230px */
    '#' + P + 'page .' + P + 'cbar{position:relative;z-index:30;display:flex;align-items:stretch;gap:0;height:42px;padding:0;margin:0;border-top:1px solid #E3E4E6;border-bottom:1px solid #E3E4E6;background:#FFFFFF;overflow:visible;flex-wrap:nowrap}',
    '@media(max-width:900px){#' + P + 'page .' + P + 'cbar{overflow-x:auto;scrollbar-width:none}}',
    '#' + P + 'page .' + P + 'cbar>a.all{display:flex;align-items:center;padding:0 14px 0 0;font-size:11px;font-weight:700;letter-spacing:3px;color:#6D497E;text-decoration:none;white-space:nowrap;border-bottom:2px solid transparent}#' + P + 'page .' + P + 'cbar>a.all.on{border-bottom-color:#6D497E}#' + P + 'page .' + P + 'cbar>a.all,#' + P + 'page .' + P + 'cbar>a.all.on{background:none!important;height:auto;border-top:0;border-left:0;border-right:0}',
    '#' + P + 'page .' + P + 'cbar .it{position:relative;display:flex}#' + P + 'page .' + P + 'cbar .it>a{all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;padding:0 16px;border-bottom:2px solid transparent;font-size:11px;font-weight:700;letter-spacing:3px;color:#261D3D;white-space:nowrap}#' + P + 'page .' + P + 'cbar .it.on>a{border-bottom-color:#6D497E}',
    '#' + P + 'page .' + P + 'cbar .ca{all:unset;cursor:pointer;display:flex;align-items:center;padding:4px 2px;color:#261D3D}',
    '#' + P + 'page .' + P + 'cbar .dd{display:none;position:absolute;top:41px;left:0;z-index:50;min-width:230px;padding:14px 0 10px;background:#FFFFFF;border:1px solid #D9DBDE;box-shadow:0 14px 30px rgba(47,66,67,0.14);animation:sjJWin2 180ms cubic-bezier(.2,.8,.2,1)}@keyframes sjJWin2{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '@media(hover:hover){#' + P + 'page .' + P + 'cbar .it:hover .dd{display:block}}#' + P + 'page .' + P + 'cbar .it.open .dd{display:block}',
    '#' + P + 'page .' + P + 'cbar .dd>button{all:unset;cursor:pointer;display:block;box-sizing:border-box;width:100%;text-align:left;padding:9px 20px;font-size:14px;color:#261D3D}#' + P + 'page .' + P + 'cbar .dd>button:hover{background:#F3EEF7}',
    '#' + P + 'page .' + P + 'cbar .dd .ft{margin:8px 20px 0;padding-top:10px;border-top:1px solid #E3E4E6}#' + P + 'page .' + P + 'cbar .dd .ft button{all:unset;cursor:pointer;font-size:13px;font-weight:700;color:#6D497E;text-decoration:underline}',
    '#' + P + 'page .' + P + 'cbar .org{all:unset;cursor:pointer;margin:auto 0 auto auto;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:1px solid #6d497e;color:#6d497e;font-size:9.5px;font-weight:700;letter-spacing:1.6px;white-space:nowrap}',
    /* offers — 22px top padding, label 12/700/4px, cards min 330px, 1fr + 38% photo, gradient from white 35% */
    '.' + P + 'ofs{padding:22px 0 6px}.' + P + 'ofs .ofl,#' + P + 'page .ofl{display:block;margin-bottom:12px;font-size:12px;font-weight:700;letter-spacing:4px;color:#6D497E}',
    '.' + P + 'ofr{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:14px}',
    '.' + P + 'of{position:relative;display:grid!important;grid-template-columns:minmax(0,1fr) 38%;min-height:200px;background:#FFFFFF;border:1px solid #D9DBDE;text-decoration:none!important;color:#261D3D;overflow:hidden;transition:border-color 220ms,box-shadow 220ms}.' + P + 'of:hover{border-color:#6D497E;box-shadow:0 10px 26px rgba(47,66,67,0.12)}.' + P + 'of *{text-decoration:none!important}',
    '.' + P + 'of .tx{display:flex;flex-direction:column;gap:8px;padding:18px 18px 16px;min-width:0}.' + P + 'of small{font-size:10px;font-weight:700;letter-spacing:3px;color:#6D497E}.' + P + 'of b{font-size:18px;font-weight:700;line-height:1.15;text-wrap:pretty;color:#261D3D}.' + P + 'of .bd{font-size:13px;line-height:1.45;color:#3F2A57;text-wrap:pretty}.' + P + 'of .ct{margin-top:auto;font-size:11px;font-weight:700;letter-spacing:3px;color:#261D3D}',
    '.' + P + 'of .im{position:relative;overflow:hidden;background:#E3E4E6}.' + P + 'of .im img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.' + P + 'of .im i{position:absolute;inset:0;background:linear-gradient(90deg,#FFFFFF 0%,rgba(255,255,255,0) 35%)}',
    /* breadcrumb 14px, gap 18/8, sep #6B6577; title clamp(26,3vw,36) 800 1px */
    '.' + P + 'sec{padding:22px 0 4px}#' + P + 'page .' + P + 'crumb{text-transform:none;letter-spacing:0;font-weight:400;color:#261D3D;padding:0}.' + P + 'crumb{display:flex;align-items:center;gap:18px;flex-wrap:wrap;font-size:14px}.' + P + 'crumb .bk{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;font-size:14px;color:#261D3D}',
    '.' + P + 'crumb nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.' + P + 'crumb nav>span{display:flex;align-items:center;gap:8px;white-space:nowrap}.' + P + 'crumb a{color:#261D3D;text-decoration:none}.' + P + 'crumb a:hover{color:#6D497E}.' + P + 'crumb b{font-weight:700;color:#261D3D}.' + P + 'crumb i{font-style:normal;color:#6B6577}',
    '.' + P + 'pdpw .' + P + 'crumb a{color:#5B5470}',
    '.' + P + 'h1{margin:14px 0 16px;font-size:clamp(26px,3vw,36px);font-weight:700;letter-spacing:1px;line-height:1;color:#261D3D;text-transform:uppercase}',
    /* category tiles: flex row, height clamp(150,17vw,230), gap 14; hover → lavender frame + 1.07 zoom; click grows 3:0.5 then opens */
    '.' + P + 'tiles4{display:flex;gap:14px;height:clamp(150px,17vw,230px);overflow-x:auto;scrollbar-width:none}',
    '.' + P + 'tiles4>button{all:unset;cursor:pointer;flex:1 1 0;min-width:120px;display:flex;flex-direction:column;gap:10px;padding:0;color:#261D3D;transition:flex 420ms cubic-bezier(.2,.8,.2,1),opacity 300ms,background 220ms,padding 220ms;animation:sjJWin2 360ms cubic-bezier(.2,.8,.2,1) both}',
    '.' + P + 'tiles4>button:hover,.' + P + 'tiles4>button:focus-visible,.' + P + 'tiles4>button.on,.' + P + 'tiles4>button.grow{background:#DCD0E8;padding:8px}.' + P + 'tiles4>button.on{flex:2 1 0}.' + P + 'tiles4>button.grow{flex:3 1 0}.' + P + 'tiles4>button.dim{flex:.5 1 0;opacity:.35}',
    '.' + P + 'tiles4 .ph{position:relative;flex:1;overflow:hidden;background:#C9CDD3;display:flex;align-items:center;justify-content:center}.' + P + 'tiles4 .ph.prod{background:#FFFFFF}.' + P + 'tiles4 .ph img.life,.' + P + 'tiles4 .ph img.rn{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform 420ms cubic-bezier(.2,.8,.2,1)}.' + P + 'tiles4 .ph.prod img.rn{object-fit:contain;padding:6%}.' + P + 'tiles4 .ph img.th{max-width:100%;max-height:100%}',
    '.' + P + 'tiles4>button:hover .ph img{transform:scale(1.07)}.' + P + 'tiles4 b{font-size:14px;font-weight:700;letter-spacing:3.5px;text-align:center;white-space:nowrap}.' + P + 'tiles4 .nw .ph{border:1px dashed #917DA0}',
    /* layout: border-top #D9D3DF; aside sticky, 320px, #F3EEF7, slides closed (320ms) */
    '#' + P + 'page .' + P + 'lay{display:flex;align-items:flex-start;gap:0;margin-top:22px;border-top:1px solid #D9D3DF;background:none}',
    '#' + P + 'page .' + P + 'fp.side{position:sticky;top:var(--jwTop,107px);flex:none;width:320px;height:calc(100vh - var(--jwTop,107px));overflow:hidden;transition:width 320ms cubic-bezier(.2,.8,.2,1);background:#F3EEF7;border-right:1px solid #D9D3DF;padding:0;align-self:flex-start}',
    '#' + P + 'page .' + P + 'fp.side .inner{width:320px;height:100%;box-sizing:border-box;overflow-y:auto;padding:16px 22px 28px;transition:transform 320ms cubic-bezier(.2,.8,.2,1),opacity 220ms}',
    '#' + P + 'page .' + P + 'lay.nop .' + P + 'fp.side{width:0;border-right:0}#' + P + 'page .' + P + 'lay.nop .' + P + 'fp.side .inner{transform:translateX(-320px);opacity:0}',
    '#' + P + 'page .' + P + 'lay>.main{flex:1;min-width:0;padding:14px 0 40px clamp(14px,3vw,28px);background:none}#' + P + 'page .' + P + 'lay.nop>.main{padding-left:0}',
    '@media(max-width:900px){#' + P + 'page .' + P + 'fp.side{display:none}#' + P + 'page .' + P + 'lay>.main{padding-left:0}}',
    '.' + P + 'sheet .' + P + 'fp{background:#F3EEF7;padding:16px 22px 28px}',
    '.' + P + 'fp .fh{display:flex;align-items:center;gap:10px;margin-bottom:18px;padding:0;border:0}.' + P + 'fp .fh .cl{all:unset;cursor:pointer;width:40px;height:40px;margin-left:-8px;display:flex;align-items:center;justify-content:center;color:#261D3D}.' + P + 'fp .fh .t{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700;letter-spacing:2px;color:#261D3D}.' + P + 'fp .fh .n{margin-left:auto;font-size:12px;color:#5B5470}.' + P + 'fp .fh .n b{color:#261D3D}',
    '.' + P + 'fp .fb{display:flex;flex-direction:column;gap:24px}.' + P + 'fp section.' + P + 'fs{display:flex;flex-direction:column;gap:10px;padding:0;border:0}.' + P + 'fp section.' + P + 'fs h6{margin:0;font-size:10px;font-weight:700;letter-spacing:2px;color:#6D497E}',
    '.' + P + 'bx{flex:none;display:flex;align-items:center;justify-content:center;border:1.5px solid #6B6577;background:#FFFFFF;color:#FFFFFF;box-sizing:border-box}[aria-checked=true]>.' + P + 'bx{border-color:#6D497E;background:#6D497E}',
    '.' + P + 'tt{display:grid;grid-template-columns:1fr 1fr;gap:14px 12px}.' + P + 'tt .grp{display:flex;flex-direction:column;gap:5px}.' + P + 'tt button{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;font-size:13px;color:#261D3D;text-align:left}.' + P + 'tt .par{padding:2px 0;font-weight:700;letter-spacing:1.5px}.' + P + 'tt .kid{padding:2px 0 2px 18px}',
    '.' + P + 'ck2{display:flex;flex-direction:column;gap:5px}.' + P + 'ck2 button{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;padding:2px 0;font-size:13px;color:#261D3D}',
    '.' + P + 'rng .two{display:grid;grid-template-columns:minmax(0,1fr) 12px minmax(0,1fr);align-items:center;gap:4px}.' + P + 'rng .in{min-width:0;display:flex;align-items:center;gap:4px;padding:0 2px;height:36px;border-bottom:1px solid #8A8F94}.' + P + 'rng .pre{font-size:12px;color:#5B5470}.' + P + 'rng .suf{font-size:10px;color:#5B5470}',
    '.' + P + 'rng .in input{width:100%;flex:1;min-width:0;border:0;background:transparent;font-size:14px;color:#261D3D;text-align:right;outline:none;padding:0;height:auto}.' + P + 'rng .da{text-align:center;color:#5B5470}',
    '.' + P + 'rng .tr{position:relative;height:30px;margin:0 11px;touch-action:none}.' + P + 'rng .ln{position:absolute;left:0;right:0;top:14px;height:1px;background:#D9D3DF}.' + P + 'rng .fl{position:absolute;top:13px;height:3px;background:#3F2A57}',
    '.' + P + 'rng .hd{all:unset;position:absolute;top:3px;width:24px;height:24px;margin-left:-12px;color:#3F2A57;cursor:grab;touch-action:none}.' + P + 'rng .hd:active{cursor:grabbing}.' + P + 'rng .hd:focus-visible{outline:2px solid #6D497E}',
    '.' + P + 'ic{display:grid;gap:6px}.' + P + 'ic.three{grid-template-columns:repeat(3,1fr)}.' + P + 'ic.four{grid-template-columns:repeat(4,1fr)}.' + P + 'ic.five{grid-template-columns:repeat(5,1fr);gap:4px}.' + P + 'ic.lbl{grid-template-columns:repeat(2,minmax(0,1fr))}',
    '.' + P + 'ic button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;padding:4px 2px;color:#261D3D;opacity:.85;transition:opacity 140ms}.' + P + 'ic button:hover{opacity:1}.' + P + 'ic button.on{color:#6D497E;opacity:1}',
    '.' + P + 'ic button>span:last-child{font-size:10px;font-weight:700;letter-spacing:1.5px;padding-bottom:2px;border-bottom:2px solid transparent;text-align:center;line-height:1.25}.' + P + 'ic button.on>span:last-child{border-bottom-color:#6D497E}',
    '.' + P + 'ic.four button>span:last-child{font-size:9px;letter-spacing:1px}.' + P + 'ic.five button{gap:4px;padding:4px 0}.' + P + 'ic.five button img{width:30px;height:30px}.' + P + 'ic.five button>span:last-child{font-size:8.5px;letter-spacing:.8px;white-space:nowrap}',
    '.' + P + 'ic .gm{width:46px;height:46px;object-fit:contain;transition:transform 220ms}.' + P + 'ic button:hover .gm{transform:scale(1.08)}',
    '.' + P + 'ic.lbl button{border:1px solid #D9D3DF;background:#FFFFFF;padding:8px 4px;opacity:1}.' + P + 'ic.lbl button.on{border:2px solid #6D497E;background:#EFE8F4;padding:7px 3px}.' + P + 'ic.lbl button>span:last-child{border:0;padding:0}',
    '.mic{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none}.mic img{width:100%;height:100%;object-fit:contain}.mic .sl{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#261D3D;line-height:1}.mic .sl b{font-size:12px}.mic .sl i{font-style:normal;font-size:6px;font-weight:700}',
    '.' + P + 'clrall{all:unset;cursor:pointer;align-self:flex-start;font-size:11px;font-weight:700;letter-spacing:2.5px;color:#6D497E;text-decoration:underline}',
    /* toolbar — padding-bottom 12, 2px #261D3D rule, margin-bottom 20 */
    '#' + P + 'page .' + P + 'tb{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px;padding:0 0 12px;margin-bottom:20px;border-bottom:2px solid #261D3D}',
    '#' + P + 'page .' + P + 'tb .fopen{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;height:40px;padding:0 16px;background:#261D3D;color:#FFFFFF;font-size:11px;font-weight:700;letter-spacing:2.5px;animation:sjJWin2 260ms both}',
    '#' + P + 'page .' + P + 'tb .sa{all:unset;cursor:pointer;display:flex;align-items:center;gap:8px;font-size:13px;color:#5B5470}#' + P + 'page .' + P + 'tb .bi{display:flex;gap:2px;color:#D9D3DF}#' + P + 'page .' + P + 'tb .bi.on{color:#261D3D}#' + P + 'page .' + P + 'tb .bi button{all:unset;cursor:pointer;width:36px;height:36px;display:flex;align-items:center;justify-content:center;color:inherit}#' + P + 'page .' + P + 'tb .bi button:disabled{cursor:default}',
    '#' + P + 'page .' + P + 'tb .rgt{margin-left:auto;display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap}#' + P + 'page .' + P + 'tb label{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:400;letter-spacing:0;color:#5B5470;text-transform:none}#' + P + 'page .' + P + 'tb select{font-size:13px;font-weight:700;color:#261D3D;border:0;background:transparent;padding:6px 2px;height:auto;cursor:pointer}',
    '#' + P + 'page .' + P + 'tb .dens{display:flex;border:1px solid #BAAEC6}#' + P + 'page .' + P + 'tb .dens button{all:unset;cursor:pointer;height:34px;padding:0 11px;background:#FFFFFF;color:#5B5470;font-size:11px;font-weight:700;letter-spacing:1px}#' + P + 'page .' + P + 'tb .dens button.on{background:#DCD0E8;color:#6D497E}@media(max-width:900px){#' + P + 'page .' + P + 'tb .dens{display:none}}',
    '#' + P + 'page .' + P + 'tb .pgn{display:flex;align-items:center;gap:2px;font-size:12px;color:#5B5470}#' + P + 'page .' + P + 'tb .pgn button{all:unset;cursor:pointer;width:30px;height:30px;text-align:center;color:#261D3D;font-size:16px}#' + P + 'page .' + P + 'tb .pgn button:disabled{opacity:.3;cursor:default}',
    '@media(min-width:901px){#' + P + 'page .' + P + 'fmob{display:none!important}}@media(max-width:900px){#' + P + 'page .' + P + 'hidef{display:none!important}}',
    '.' + P + 'none{padding:40px 0;text-align:center;color:#5B5470;font-size:14px}.' + P + 'none button{all:unset;cursor:pointer;color:#6D497E;text-decoration:underline}',
    /* applied row (our and/or control) in her palette */
    '#' + P + 'page .' + P + 'ap{margin:0 0 14px;background:#F3EEF7;border:1px solid #D9D3DF}#' + P + 'page .' + P + 'ap>span.l{color:#6D497E;font-size:10px;font-weight:700;letter-spacing:2px}#' + P + 'page .' + P + 'ap .ch{background:#FFFFFF;color:#261D3D;border:1px solid #D9D3DF;font-size:12px}#' + P + 'page .' + P + 'ap .ch span{opacity:.6}',
    '#' + P + 'page .' + P + 'ap .clr{all:unset;cursor:pointer;margin-left:auto;font-size:11px;font-weight:700;letter-spacing:2.5px;color:#6D497E;text-decoration:underline;text-transform:uppercase}',
    '#' + P + 'page .' + P + 'shx{border-color:#D9D3DF}#' + P + 'page .' + P + 'shx b{color:#6D497E;font-size:10px}#' + P + 'page .' + P + 'shx select{border-color:#D9D3DF;color:#261D3D}#' + P + 'page .' + P + 'shx .si{border-color:#6D497E}#' + P + 'page .' + P + 'shx.mixed .grp{border-color:#6D497E;background:#EFE8F4}',
    '#' + P + 'page .' + P + 'apsum{margin:-8px 0 14px;color:#5B5470}',
    /* grid + card: auto-fill minmax(min(360|270|210,100%),1fr), gap 12; wrapper 8px halo #F3EEF7 */
    '.' + P + 'grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(var(--jwmin,210px),100%),1fr));gap:12px}.' + P + 'grid.also{gap:6px}',
    '.' + P + 'cw{padding:8px;transition:background 220ms}.' + P + 'cw:hover,.' + P + 'cw.sel{background:#F3EEF7}.' + P + 'grid.also .' + P + 'cw:hover{background:#EFE8F4}',
    '.' + P + 'card{position:relative;display:flex;flex-direction:column;height:100%;background:#FFFFFF;border:1px solid #D9DBDE;cursor:pointer;color:#261D3D}.' + P + 'cw.sel .' + P + 'card{border-color:#6D497E;box-shadow:0 0 0 1px #6D497E}.' + P + 'card.mini{border-color:#E3E4E6}',
    '.' + P + 'card .ph{position:relative;aspect-ratio:1/0.86;background:#FFFFFF;overflow:hidden;display:flex;align-items:center;justify-content:center}.' + P + 'card .ph img.rn,.' + P + 'card .ph video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:6%;transition:transform 420ms cubic-bezier(.2,.8,.2,1)}.' + P + 'card .ph img.th{max-width:100%;max-height:100%;transition:transform 420ms}',
    '.' + P + 'cw:hover .' + P + 'card .ph img,.' + P + 'cw:hover .' + P + 'card .ph video{transform:scale(1.06)}.' + P + 'card.out .ph img{filter:grayscale(1);opacity:.75}',
    '.' + P + 'card .ph .none{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:9.5px;font-weight:700;letter-spacing:1.6px;color:#6B6577}.' + P + 'card .ph .none img{width:52px;height:52px;opacity:.55}',
    '.' + P + 'card .ck{position:absolute;top:10px;left:10px;z-index:2;width:24px;height:24px;cursor:pointer}.' + P + 'card .ck input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}.' + P + 'card .ck span{display:flex;align-items:center;justify-content:center;width:24px;height:24px;box-sizing:border-box;border:1.5px solid #8A8F94;background:rgba(255,255,255,0.9);color:#FFFFFF;pointer-events:none}.' + P + 'card .ck span svg{display:none}.' + P + 'card .ck input:checked+span{border-color:#6D497E;background:#6D497E}.' + P + 'card .ck input:checked+span svg{display:block}.' + P + 'card .ck input:focus-visible+span{outline:2px solid #6D497E}',
    '.' + P + 'card .tg,.' + P + 'main .tg{position:absolute;z-index:2;padding:3px 7px;background:#261D3D;color:#FFFFFF;font-size:9px;font-weight:700;letter-spacing:2px;line-height:1.4}.' + P + 'card .tg{top:13px;left:42px}.' + P + 'card .tg.alt,.' + P + 'main .tg.alt{background:#FFFFFF;color:#261D3D;border:1px solid #D9D3DF}',
    '.' + P + 'card .ic,.' + P + 'main .ic{all:unset;cursor:pointer;position:absolute;z-index:2;display:flex;align-items:center;justify-content:center;color:#261D3D}.' + P + 'card .ic{width:34px;height:34px}.' + P + 'card .ic.ct{top:7px;right:7px}.' + P + 'card .ic.hr{right:7px;bottom:7px}.' + P + 'card .ic.on,.' + P + 'main .ic.on{color:#6D497E}.' + P + 'card .ic:hover,.' + P + 'main .ic:hover{color:#6D497E}.' + P + 'card .ic:disabled,.' + P + 'main .ic:disabled{opacity:.3;cursor:default}',
    '.' + P + 'card .ic svg,.' + P + 'main .ic svg{width:21px;height:21px}',
    '.' + P + 'card .lb{position:absolute;left:10px;bottom:10px;z-index:1;display:flex;flex-direction:column;padding:6px 10px;background:rgba(255,255,255,0.92);color:#261D3D;text-decoration:none;max-width:calc(100% - 64px)}.' + P + 'card .lb b{font-size:11px;font-weight:700;letter-spacing:2px;text-decoration:underline}.' + P + 'card .lb small{font-size:10px;letter-spacing:1.5px;color:#5B5470}.' + P + 'card.mini .lb b{text-decoration:none}',
    '.' + P + 'card>.bd{display:flex;flex-direction:column;gap:9px;padding:11px 12px 12px;border-top:1px solid #E3E4E6;flex:1}',
    '.' + P + 'card .r1{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.' + P + 'card .r1 span{font-size:12px;font-weight:700;letter-spacing:.5px}.' + P + 'card .r1 b{font-size:13px;font-weight:700;white-space:nowrap}',
    '.' + P + 'card .r2{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.' + P + 'card .r2 button{all:unset;cursor:pointer;display:flex;align-items:center;gap:5px;padding:2px 6px 2px 2px;border:1px solid #E3E4E6;background:#FFFFFF;font-size:10px;font-weight:700;letter-spacing:1px;color:#261D3D}.' + P + 'card .r2 button.on{border-color:#6D497E;background:#EFE8F4}',
    '.' + P + 'card .r3{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;gap:8px}.' + P + 'card .r3 .ctw{font-size:20px;font-weight:700;line-height:1;white-space:nowrap}.' + P + 'card .r3 i{font-style:normal;font-size:10px;font-weight:600;margin-left:3px}.' + P + 'card .r3 small{font-size:9px;font-weight:600;letter-spacing:1px;color:#5B5470}.' + P + 'card .r3 .pr{font-size:20px;font-weight:700;line-height:1;text-align:right;white-space:nowrap}',
    '.' + P + 'card.mini .r3{padding:11px 12px 12px;border-top:1px solid #E3E4E6;flex:none}.' + P + 'card.mini .r3 .ctw,.' + P + 'card.mini .r3 .pr{font-size:18px}',
    '.' + P + 'card .' + P + 'es{margin:4px -12px -12px;border-top:1px dashed #BAAEC6}',
    '.' + P + 'mg{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}.' + P + 'mc{cursor:pointer;border:1px solid #D9DBDE;background:#FFFFFF;transition:border-color 220ms}.' + P + 'mc .ph{position:relative;aspect-ratio:16/11;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#C9CDD3}.' + P + 'mc .ph img.fill,.' + P + 'mc .ph img.life{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.' + P + 'mc .lb{position:absolute;left:10px;bottom:10px;background:rgba(255,255,255,0.92);padding:6px 10px}.' + P + 'mc .lb b{display:block;font-size:11px;font-weight:700;letter-spacing:2px;text-decoration:underline;color:#261D3D}.' + P + 'mc .lb small{font-size:10px;letter-spacing:1px;color:#5B5470}.' + P + 'mc:hover{border-color:#6D497E}',
    /* product page — main max 1360, grid minmax(440,1fr), gap clamp(20,4vw,56) */
    '.' + P + 'pdpw{padding:18px 0 40px;max-width:1360px;margin:0 auto}',
    '#' + P + 'page .' + P + 'pdp{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(440px,100%),1fr));gap:clamp(20px,4vw,56px);margin-top:18px;align-items:start;background:none}#' + P + 'page .' + P + 'pdp>section{background:none;padding:0}',
    '#' + P + 'page .' + P + 'gal{display:flex;flex-direction:column;gap:10px}',
    '#' + P + 'page .' + P + 'main{position:relative;aspect-ratio:1/0.9;background:#FFFFFF;overflow:hidden;border:0;display:flex;align-items:center;justify-content:center}#' + P + 'page .' + P + 'main img.rn,#' + P + 'page .' + P + 'main video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:4%;animation:sjJWin3 260ms cubic-bezier(.2,.8,.2,1)}@keyframes sjJWin3{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}#' + P + 'page .' + P + 'main video{padding:0;background:#000}',
    '#' + P + 'page .' + P + 'main .tg{top:14px;left:14px;padding:4px 8px;font-size:10px}#' + P + 'page .' + P + 'main .ic{width:44px;height:44px}#' + P + 'page .' + P + 'main .ic.ct{top:8px;right:8px}#' + P + 'page .' + P + 'main .ic.hr{right:8px;bottom:8px}#' + P + 'page .' + P + 'main .nt{left:14px;bottom:14px}#' + P + 'page .' + P + 'main .zb{right:56px;bottom:12px}',
    '#' + P + 'page .' + P + 'ths{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:0}#' + P + 'page .' + P + 'ths button{all:unset;cursor:pointer;position:relative;aspect-ratio:1/1;background:#FFFFFF;overflow:hidden;opacity:.7;transition:opacity 140ms;border:0}#' + P + 'page .' + P + 'ths button:hover,#' + P + 'page .' + P + 'ths button.on{opacity:1}',
    '#' + P + 'page .' + P + 'ths img,#' + P + 'page .' + P + 'ths video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}#' + P + 'page .' + P + 'ths i{position:absolute;left:0;right:0;bottom:0;height:3px;background:transparent}#' + P + 'page .' + P + 'ths button.on i{background:#6D497E}#' + P + 'page .' + P + 'ths em{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-style:normal;color:#FFFFFF;font-size:18px;text-shadow:0 1px 4px rgba(0,0,0,.6)}',
    '#' + P + 'page .' + P + 'info{display:flex;flex-direction:column;gap:20px;min-width:0}#' + P + 'page .' + P + 'info .hdg{display:flex;flex-direction:column;gap:6px}',
    '#' + P + 'page .' + P + 'info .eb{font-size:11px;font-weight:700;letter-spacing:3px;color:#6D497E}#' + P + 'page .' + P + 'info h2{margin:0;font-family:inherit;font-size:clamp(28px,3.2vw,40px);font-weight:700;letter-spacing:1px;line-height:1.05;color:#261D3D;text-transform:uppercase}#' + P + 'page .' + P + 'info .rf{font-size:13px;letter-spacing:1.5px;color:#5B5470}',
    '#' + P + 'page .' + P + 'info .ql{display:flex;align-items:center;gap:22px;flex-wrap:wrap;margin:0;border:0}#' + P + 'page .' + P + 'info .ql .q{display:flex;align-items:baseline;gap:6px;padding:0;margin:0;border:0}#' + P + 'page .' + P + 'info .ql .q b{font-size:30px;font-weight:700;line-height:1;color:#6D497E}#' + P + 'page .' + P + 'info .ql small{font-size:11px;font-weight:700;letter-spacing:2px;color:#5B5470}#' + P + 'page .' + P + 'info .ql>i{width:1px;height:28px;background:#D9D3DF}#' + P + 'page .' + P + 'info .ql .igi{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:2px;color:#5B5470}#' + P + 'page .' + P + 'info .ql .igi img{height:22px;width:auto}',
    '#' + P + 'page .' + P + 'grp{display:flex;flex-direction:column;gap:10px;margin:0}#' + P + 'page .' + P + 'grp h5,#' + P + 'page .' + P + 'pk h5{margin:0;font-size:10px;font-weight:700;letter-spacing:2px;color:#6D497E;text-transform:uppercase}',
    '#' + P + 'page .' + P + 'sw{display:flex;gap:22px;flex-wrap:wrap}#' + P + 'page .' + P + 'sw button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;padding:2px;color:#261D3D;opacity:.7;transition:opacity 140ms}#' + P + 'page .' + P + 'sw button:hover,#' + P + 'page .' + P + 'sw button.on{opacity:1}#' + P + 'page .' + P + 'sw button.on{color:#6D497E}',
    '#' + P + 'page .' + P + 'sw button>span:last-child{font-size:10px;font-weight:700;letter-spacing:1.5px;padding-bottom:2px;border-bottom:2px solid transparent}#' + P + 'page .' + P + 'sw button.on>span:last-child{border-bottom-color:#6D497E}',
    '#' + P + 'page .' + P + 'ct{display:flex;gap:6px 18px;flex-wrap:wrap}#' + P + 'page .' + P + 'ct button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:4px 0;border-bottom:2px solid transparent;color:#261D3D}#' + P + 'page .' + P + 'ct button:hover{color:#6D497E}#' + P + 'page .' + P + 'ct button.on{color:#6D497E;border-bottom-color:#6D497E}',
    '#' + P + 'page .' + P + 'ct button b{font-size:17px;font-weight:700;line-height:1;color:inherit}#' + P + 'page .' + P + 'ct button b small{font-size:9px;font-weight:700;margin-left:2px;color:inherit}#' + P + 'page .' + P + 'ct button i{font-style:normal;font-size:10px;color:#5B5470}',
    '.' + P + 'opts{display:flex;gap:6px 18px;flex-wrap:wrap}.' + P + 'opts a{padding:4px 0;border-bottom:2px solid transparent;color:#261D3D;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:1.5px}.' + P + 'opts a.on,.' + P + 'opts a:hover{color:#6D497E;border-bottom-color:#6D497E}',
    '#' + P + 'page .' + P + 'pk{display:flex;flex-direction:column;gap:0;margin:0;border:0}#' + P + 'page .' + P + 'pk h5{margin-bottom:6px}#' + P + 'page .' + P + 'pc{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px 12px;align-items:center;padding:9px 0;border-top:1px solid #EFE8F4;background:none}#' + P + 'page .' + P + 'pc:last-child{border-bottom:1px solid #EFE8F4}',
    '#' + P + 'page .' + P + 'pc .a{all:unset;cursor:pointer;display:block}#' + P + 'page .' + P + 'pc .a b{font-size:14px;font-weight:700;color:#261D3D}#' + P + 'page .' + P + 'pc.on .a b{color:#6D497E}#' + P + 'page .' + P + 'pc .a span{display:block;font-size:12px;color:#5B5470;margin-top:2px}#' + P + 'page .' + P + 'pc .a em{font-style:normal;font-size:10px;font-weight:700;letter-spacing:2px;color:#3F2A57}#' + P + 'page .' + P + 'pc .a em.so{color:#6B6577}#' + P + 'page .' + P + 'pc .a em.mto{color:#6D497E}',
    '#' + P + 'page .' + P + 'pc .pr2{font-size:14px;font-weight:700;color:#261D3D;text-align:right}#' + P + 'page .' + P + 'pc .add{all:unset;cursor:pointer;height:34px;padding:0 14px;background:#3F2A57;color:#FFFFFF;font-size:11px;font-weight:700;letter-spacing:2.5px}#' + P + 'page .' + P + 'pc .add:hover{background:#5B5470}#' + P + 'page .' + P + 'pc .add.alt{background:#FFFFFF;color:#261D3D;border:1px solid #D9D3DF;font-size:10px;letter-spacing:1.5px}',
    '#' + P + 'page .' + P + 'pc .q{display:inline-flex;border:1px solid #D9D3DF}#' + P + 'page .' + P + 'pc .q button{all:unset;cursor:pointer;width:28px;height:32px;text-align:center;font-size:15px;color:#261D3D}#' + P + 'page .' + P + 'pc .q span{min-width:22px;text-align:center;line-height:32px;font-weight:700;font-size:13px}',
    '@media(max-width:560px){#' + P + 'page .' + P + 'pc{grid-template-columns:minmax(0,1fr) auto}#' + P + 'page .' + P + 'pc .ad{grid-column:1/-1;display:flex;gap:6px}#' + P + 'page .' + P + 'pc .add{flex:1;text-align:center}}',
    '#' + P + 'page .' + P + 'big{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:0;padding-top:16px;border-top:1px solid #E3E4E6}#' + P + 'page .' + P + 'big>div{display:flex;flex-direction:column;gap:4px}#' + P + 'page .' + P + 'big b{font-size:clamp(34px,4vw,46px);font-weight:700;line-height:1;color:#261D3D}',
    '#' + P + 'page .' + P + 'big .sub{font-size:13px;color:#5B5470;letter-spacing:0;font-weight:400}#' + P + 'page .' + P + 'big .sub em{font-style:normal;font-size:16px;font-weight:700;color:#261D3D}#' + P + 'page .' + P + 'big .sh{font-size:12px;color:#5B5470}',
    '#' + P + 'page .' + P + 'buy{display:flex;gap:10px;align-items:stretch;margin:0}#' + P + 'page .' + P + 'buy .go{all:unset;cursor:pointer;flex:1;height:54px;text-align:center;line-height:54px;background:#3F2A57;color:#FFFFFF;font-size:14px;font-weight:700;letter-spacing:3px;transition:background 220ms}#' + P + 'page .' + P + 'buy .go:hover{background:#5B5470}#' + P + 'page .' + P + 'buy .go:active{transform:scale(0.98)}',
    '#' + P + 'page .' + P + 'buy .inb{flex:1;display:flex;align-items:center;justify-content:space-between;gap:10px;height:54px;padding:0 18px;border:2px solid #6D497E;background:#FFFFFF;color:#6D497E;box-sizing:border-box;animation:sjJWin3 220ms cubic-bezier(.2,.8,.2,1)}#' + P + 'page .' + P + 'buy .inb span{flex:1;font-size:14px;font-weight:700;letter-spacing:3px}#' + P + 'page .' + P + 'buy .inb button{all:unset;cursor:pointer;font-size:13px;font-weight:700;color:#6D497E;text-decoration:underline}',
    '#' + P + 'page .' + P + 'buy .hr{all:unset;cursor:pointer;width:54px;height:54px;flex:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box;border:1px solid #D9D3DF;background:#FFFFFF;color:#261D3D;transition:border-color 220ms}#' + P + 'page .' + P + 'buy .hr:hover,#' + P + 'page .' + P + 'buy .hr.on{border-color:#6D497E;color:#6D497E}#' + P + 'page .' + P + 'buy .hr.pop svg{animation:sjJWpop 360ms cubic-bezier(.2,.8,.2,1)}@keyframes sjJWpop{0%{transform:scale(1)}40%{transform:scale(1.3)}100%{transform:scale(1)}}',
    '.' + P + 'saved{margin-top:-10px;font-size:13px;color:#6D497E;animation:sjJWin3 220ms}',
    '#' + P + 'page .' + P + 'lnk{display:flex;gap:18px;margin-top:-6px}#' + P + 'page .' + P + 'lnk button{all:unset;cursor:pointer;font-size:13px;color:#3F2A57;text-decoration:underline}',
    '#' + P + 'page dl.' + P + 'specs{margin:0;display:grid;grid-template-columns:auto minmax(0,1fr);border-top:1px solid #E3E4E6}#' + P + 'page dl.' + P + 'specs dt{padding:11px 16px 11px 0;border-bottom:1px solid #EFE8F4;font-size:11px;font-weight:700;letter-spacing:2px;color:#5B5470;text-transform:none}#' + P + 'page dl.' + P + 'specs dd{margin:0;padding:11px 0;border-bottom:1px solid #EFE8F4;font-size:14px;text-align:right;color:#261D3D;font-weight:400}',
    '.' + P + 'also{margin-top:48px}.' + P + 'also .hd{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:12px}.' + P + 'also .hd .ofl{margin:0}.' + P + 'also .hd a{font-size:13px;font-weight:700;color:#6D497E}',
    /* bottom "added" bar — her toast: #261D3D, full width */
    '.' + P + 'toast{left:0!important;right:0!important;bottom:0!important;transform:none!important;max-width:none!important;display:flex;align-items:center;justify-content:center;gap:18px;flex-wrap:wrap;padding:14px clamp(14px,3vw,28px)!important;background:#261D3D!important;box-shadow:none!important;font:400 14px "Open Sauce Sans",var(--font-body,system-ui)!important;animation:sjJWup 260ms cubic-bezier(.2,.8,.2,1)}@keyframes sjJWup{from{opacity:0;transform:translateY(100%)}to{opacity:1;transform:none}}.' + P + 'toast b{letter-spacing:1px;margin-right:8px}.' + P + 'toast button{all:unset;cursor:pointer;font-size:13px;font-weight:700;color:#DCD0E8;text-decoration:underline}',
    /* owner editing (AD) */
    '.' + P + 'ed{all:unset;cursor:pointer;margin-left:8px;font-size:14px;color:#6D497E;vertical-align:middle;letter-spacing:0}.' + P + 'ed:hover{color:#261D3D}',
    '.' + P + 'pbtn{all:unset;cursor:pointer;font-weight:700;border-bottom:1px dashed #917DA0}.' + P + 'was{display:block;font-size:10px;font-weight:400;color:#6B6577}.' + P + 'was button{all:unset;cursor:pointer;color:#6D497E;text-decoration:underline}',
    '.' + P + 'pe{display:inline-flex;align-items:center;gap:4px}.' + P + 'pe input{width:80px;height:30px;border:1px solid #6D497E;padding:0 6px;font-size:13px;text-align:right}.' + P + 'pe button{all:unset;cursor:pointer;height:30px;padding:0 8px;background:#6D497E;color:#fff;font-size:10px;font-weight:700;letter-spacing:1px}',
    '.' + P + 'tools{display:flex;flex-direction:column;gap:8px;padding:12px 14px;background:#F7F4FA;border:1px dashed #917DA0;font-size:12px}.' + P + 'tools .hd{display:flex;align-items:center;justify-content:space-between;gap:8px}.' + P + 'tools .hd b{font-size:10px;letter-spacing:2px;color:#6D497E}.' + P + 'tools form{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.' + P + 'tools input,.' + P + 'tools select{height:30px;border:1px solid #D9D3DF;background:#fff;padding:0 6px;font-size:12px}.' + P + 'tools button{all:unset;cursor:pointer;height:30px;padding:0 10px;background:#3F2A57;color:#fff;font-size:10px;font-weight:700;letter-spacing:1.5px}.' + P + 'tools p{margin:0;font-size:11px;color:#6B6577}',
    '.' + P + 'st{height:28px;border:1px solid #D9D3DF;background:#fff;font-size:11px;font-weight:700;padding:0 4px}.' + P + 'st.st-ready{border-color:#5B5470;background:#F3EEF7;color:#261D3D}.' + P + 'st.st-hidden{color:#6B6577}.' + P + 'st.st-work{border-color:#C9CDD3;background:#F7F5FA}',
    '.' + P + 'mm{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px dashed #917DA0;background:#F7F4FA}.' + P + 'mm .hd{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;color:#5B5470}.' + P + 'mm .hd b{font-size:10px;letter-spacing:2px;color:#6D497E}',
    '.' + P + 'mm .dz{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:16px;border:1.5px dashed #917DA0;background:#fff;cursor:pointer;text-align:center;font-size:13px}.' + P + 'mm .dz.over{background:#EFE8F4}.' + P + 'mm .dz input{position:absolute;inset:0;opacity:0;cursor:pointer}.' + P + 'mm .dz small{font-size:10.5px;color:#6B6577}',
    '.' + P + 'mm .up{position:relative;display:flex;justify-content:space-between;gap:8px;padding:6px 8px;background:#fff;border:1px solid #E3E4E6;font-size:11.5px;overflow:hidden}.' + P + 'mm .up i{position:absolute;left:0;bottom:0;height:3px;background:#6D497E}.' + P + 'mm .up.err{border-color:#B8526D;color:#B8526D}',
    '.' + P + 'mm .it{display:grid;grid-template-columns:72px minmax(0,1fr);gap:8px;padding:8px;background:#fff;border:1px solid #E3E4E6}.' + P + 'mm .it .th{position:relative;grid-row:span 2;width:72px;height:72px;background:#F0F0F0;display:flex;align-items:center;justify-content:center;overflow:hidden}.' + P + 'mm .it .th img,.' + P + 'mm .it .th video{width:100%;height:100%;object-fit:cover}.' + P + 'mm .it .th em{position:absolute;left:0;right:0;bottom:0;background:#6D497E;color:#fff;font-size:8px;font-style:normal;text-align:center;letter-spacing:1px}.' + P + 'mm .it .th i{font-size:9px;color:#6B6577;text-align:center}',
    '.' + P + 'mm .it .as{display:flex;flex-wrap:wrap;gap:4px}.' + P + 'mm .it select{height:28px;border:1px solid #D9D3DF;font-size:11px;max-width:100%}.' + P + 'mm .it .ac{display:flex;gap:4px;flex-wrap:wrap}.' + P + 'mm .it .ac button{all:unset;cursor:pointer;height:24px;padding:0 8px;border:1px solid #D9D3DF;font-size:9.5px;font-weight:700;letter-spacing:1px;color:#261D3D}',
    '.' + P + 'oh .pg{position:relative;padding-bottom:4px;font-size:12px}.' + P + 'oh .pg i{position:absolute;left:0;bottom:0;height:3px;background:#917DA0}',
    '#' + P + 'demo{position:fixed;right:12px;bottom:12px;z-index:2147483100;background:#181320;color:#fff;font:12px/1.4 Inter,system-ui,sans-serif;border:1px solid #6d497e;width:250px;max-width:calc(100vw - 24px)}#' + P + 'demo summary{cursor:pointer;padding:8px 10px;font-weight:700;letter-spacing:1px;font-size:11px;list-style:none}#' + P + 'demo summary::-webkit-details-marker{display:none}',
    '#' + P + 'demo .b{padding:4px 10px 10px;display:grid;gap:4px;max-height:60vh;overflow:auto}#' + P + 'demo button,#' + P + 'demo select{background:#261d3d;color:#fff;border:1px solid #3f2a57;min-height:30px;text-align:left;padding:0 8px;font:inherit;cursor:pointer}#' + P + 'demo h5{margin:6px 0 0;font-size:10px;letter-spacing:2px;color:#c9cdd3}#' + P + 'demo label{display:flex;gap:6px;align-items:center}'
  , '.' + P + 'of small{white-space:normal;line-height:1.5;overflow-wrap:anywhere}',
  '.' + P + 'prev{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;margin:0 0 6px;padding:11px 16px;background:#3F2A57;color:#fff;font-size:13px;line-height:1.4}.' + P + 'prev b{font-weight:700;letter-spacing:.4px}.' + P + 'prev span{color:#E3DDEA}',
    '.' + P + 'chip{position:fixed;left:12px;bottom:12px;z-index:2147483000;padding:9px 14px;background:#261D3D;color:#fff;border:1px solid #8A8F94;font:700 12px/1.2 var(--font-body,system-ui);letter-spacing:.3px;pointer-events:none}',
    '.' + P + 'zero{padding:clamp(36px,7vw,84px) 0}.' + P + 'zi{max-width:640px}.' + P + 'zero .' + P + 'h1{margin:6px 0 14px;line-height:1.08}.' + P + 'zero p{margin:0 0 20px;font-size:16px;line-height:1.55;color:#3F2A57}.' + P + 'zb{display:flex;flex-wrap:wrap;gap:10px}.' + P + 'zb .' + P + 'btn{height:44px;min-width:44px}.' + P + 'zero .' + P + 'zs{margin:26px 0 0;font-size:14px;color:#5B5470}.' + P + 'zs button{all:unset;cursor:pointer;color:#261D3D;text-decoration:underline;text-underline-offset:3px;padding:12px 4px;margin:-12px 0}',
    '.' + P + 'dot{display:block;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(38,29,61,.28)}.' + P + 'dot.two{background:linear-gradient(135deg,#E4E5E6 50%,#B8B1A3 50%)}',
    '.' + P + 'wait{display:block;width:100%;height:100%;min-height:120px;background:#F3EEF7}',
    '.' + P + 'fs{display:inline-block;margin-left:8px;font-style:normal;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#5B5470}',
    '.' + P + 'desc{margin:10px 0 0;font-size:14px;line-height:1.55;color:#3F2A57;max-width:60ch}',
    '@media(max-width:900px){.hd[data-drag]{min-width:44px!important}.' + P + 'ic button{min-width:44px;min-height:44px}.ic{min-width:44px!important;min-height:44px!important}.' + P + 'cbar a,.' + P + 'cbar .ca{min-height:44px;height:44px!important;box-sizing:border-box;display:inline-flex;align-items:center}.' + P + 'cbar .ca{min-width:44px;justify-content:center}.' + P + 'crumb a,.' + P + 'crumb .bk{min-width:44px;justify-content:center;min-height:44px;display:inline-flex;align-items:center}.pgn button,.bi button,.dens button,.' + P + 'tb button{min-width:44px!important;width:auto;min-height:44px!important}.pgn button,.bi button{width:44px!important}.' + P + 'also .hd a{display:inline-flex;align-items:center;min-height:44px}.' + P + 'tiles4 b{white-space:normal;overflow-wrap:anywhere;line-height:1.3}}',
  '.tg.ts{top:44px;bottom:auto;left:14px;background:#fff;color:#261D3D;border:1px solid #BAAEC6}.' + P + 'card .lb b,.' + P + 'card .lb small{white-space:normal;overflow-wrap:anywhere;line-height:1.35}',
  ].join('\n'); css.textContent = scopeCss(css.textContent);
  /* styles are only attached once the gate says this viewer may see the catalogue (AC) */

  /* ---------- shell integration ---------- */
  function app() { return window.__sjApp; }
  function host() { var h = document.getElementById('sjHub'); return h ? h.parentNode : null; }
  function page() {
    var hs = host(); if (!hs) return null;
    var pg = document.getElementById(P + 'page');
    if (!pg || pg.parentNode !== hs) { if (pg) pg.remove(); pg = document.createElement('div'); pg.id = P + 'page'; pg.setAttribute('data-polskip', ''); hs.insertBefore(pg, hs.firstChild); pg.addEventListener('click', onClick); pg.addEventListener('change', onChange); pg.addEventListener('input', onInput); pg.addEventListener('mousemove', onZoom); pg.addEventListener('mouseleave', onZoom, true); pg.addEventListener('keydown', onKey); pg.addEventListener('pointerdown', onDrag); pg.addEventListener('keydown', onDragKey); S.lastHtml = null; }
    return pg;
  }
  function renameTab() {
    var a0 = app(); if (a0 && a0.state && a0.state.tab === 'jewelry') { var h1 = document.querySelector('.sjStick h1 .sc-interp') || document.querySelector('.sjStick h1'); if (h1 && h1.textContent === 'JEWELRY OFFERS') h1.textContent = 'JEWELRY'; }
    var pg9 = document.getElementById(P + 'page'); var up = pg9 && pg9.parentElement; while (up && up.id !== 'sj-root' && up.parentElement) { var nx = up.nextElementSibling; while (nx) { if (nx.tagName !== 'FOOTER' && nx.id !== 'order' && !nx.querySelector('#order,#bag-sheet,footer') && !nx.classList.contains(P + 'post')) nx.classList.add(P + 'post'); nx = nx.nextElementSibling; } up = up.parentElement; if (up && up.id === 'sj-root') break; }
    var hs = host(); if (hs && hs.parentNode) [].forEach.call(hs.parentNode.children, function (c) { if (c === hs) return; if (c.compareDocumentPosition(hs) & 4 && !c.querySelector('#sjHub') && !c.classList.contains(P + 'pre')) c.classList.add(P + 'pre'); });
    var t = document.getElementById('tab-jewelry'); if (t) { var s = t.querySelector('.sc-interp') || t; if (s.textContent !== 'JEWELRY') s.textContent = 'JEWELRY'; if (!t.__jw) { t.__jw = 1; wireTab(t, P + 'mega', function () { load(); }, true); } } var g = document.getElementById('tab-gemstones'); if (g && !g.__jw) { g.__jw = 1; wireTab(g, P + 'gmega', function () { load(); buildGemMenu(); }, false); } }
  function parse() {
    var h = location.hash || ''; var m = /^#jw-([a-z]+)(?:-(.*))?$/.exec(h); if (!m) return null; var k = m[1], a = m[2] || '';
    if (k === 'home') return { v: 'home' };
    if (k === 'all') return { v: 'cat', node: '' };
    if (k === 'c') return { v: 'cat', node: a.replace(/--/g, '/') };
    if (k === 's') return { v: 'search', q: decodeURIComponent(a).replace(/-/g, ' ') };
    if (k === 'p') { var parts = a.split('--'); var r = { v: 'pdp', pid: parts[0] }; parts.slice(1).forEach(function (x) { if (/^k-/.test(x)) r.k = parseFloat(x.slice(2).replace('p', '.')); if (/^m-/.test(x)) r.m = x.slice(2); }); return r; }
    return { v: 'home' };
  }
  function go(h) { try { history.pushState(null, '', h); } catch (e) { location.hash = h; return; } route(); }
  function nodeHash(id) { return id ? '#jw-c-' + id.replace(/\//g, '--') : '#jw-all'; }
  function route() {
    var r = parse();
    document.documentElement.classList.toggle('sjJW_sub', !!(r && r.v !== 'home'));
    if (!r) { S.view = null; return; }
    var prev = S.view || {};
    S.view = r;
    if (r.v === 'cat' && (prev.v !== 'cat' || prev.node !== r.node)) { S.shown = CFG.page; S.pg = 0; S.f.type = []; S.sheet = false; S.picked = {}; S.pick = null; }
    if (r.v === 'search' && prev.q !== r.q) { S.f = {}; S.shx = { mode: 'inc', items: [] }; S.shown = CFG.page; S.pg = 0; }
    if (r.v === 'pdp' && prev.pid !== r.pid) { S.sel = {}; S.qty = {}; S.gi = null; S.asked = null; S.askOpen = false; S.pick = null; }
    hideMenus();
    var a = app();
    var h0 = location.hash;
    if (a && a.state && a.state.tab !== 'jewelry' && a.setTab) { try { a.setTab('jewelry'); } catch (e) {} [60, 300, 900, 1800].forEach(function (ms) { setTimeout(function () { if ((location.hash === '#jewelry' || location.hash === '') && parse() === null && S.view && /^#jw-/.test(h0)) { try { history.replaceState(null, '', h0); } catch (e) {} } }, ms); }); }
    load(); waitHost(function () { S.lastHtml = null; render(); var pg = document.getElementById(P + 'page'); if (pg && r.v !== 'home') { var stk = document.querySelector('.sjStick'); var stt = stk ? parseFloat(getComputedStyle(stk).top) : NaN; var off = Math.max(110, stk ? Math.round((isNaN(stt) ? stk.getBoundingClientRect().top : stt) + stk.offsetHeight) + 10 : 110); var y = pg.getBoundingClientRect().top + window.pageYOffset - off; if (pg.getBoundingClientRect().top + window.pageYOffset < 400) y = 0; if (Math.abs(window.pageYOffset - y) > 40) window.scrollTo(0, Math.max(0, y)); setTimeout(function () { var cb = pg.querySelector('.' + P + 'cbar'); if (!cb || !stk) return; var sb = stk.getBoundingClientRect().bottom, ct = cb.getBoundingClientRect().top; if (ct < sb + 6) window.scrollBy(0, ct - sb - 12); }, 60); } });
  }
  function waitHost(cb) { var n = 0; (function t() { if (page()) return cb(); if (++n < 40) setTimeout(t, 100); })(); }
  window.addEventListener('hashchange', route); window.addEventListener('popstate', function () { setTimeout(route, 0); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#tab-diamonds,#tab-gemstones,#tab-promos'); if (b && /^#jw-/.test(location.hash || '')) { try { history.replaceState(null, '', location.pathname + location.search); } catch (x) {} document.documentElement.classList.remove('sjJW_sub'); S.view = null; }
  }, true);

  /* ---------- promo panel (rule X): the site's own offers list (window.__sjPromoCat.offers) — one source, none invented ---------- */
  var promoI = 0;
  function promos() { var c = window.__sjPromoCat; return (c && c.offers ? c.offers : []).filter(function (o) { return o && o.on !== false && o.img; }); }
  function promoHtml() {
    var L = promos(); if (!L.length) return ''; var i = promoI % L.length, o = L[i];
    return '<div class="' + P + 'promo" aria-label="Offers"><a href="#/offer/' + esc(o.id) + '" data-offer="' + esc(o.id) + '" style="background-image:url(\'' + esc(o.img) + '\')"><div><small>' + esc(o.tag || 'OFFER') + '</small><b>' + esc(o.head || '') + '</b><span>' + esc(o.cta || 'SEE THE OFFER') + ' →</span></div></a>' +
      (L.length > 1 ? '<div class="' + P + 'dots">' + L.map(function (x, j) { return '<button type="button" data-dot="' + j + '" class="' + (j === i ? 'on' : '') + '" aria-label="Offer ' + (j + 1) + ' of ' + L.length + '"></button>'; }).join('') + '</div>' : '') + '</div>';
  }
  function wirePromo(m) {
    m.addEventListener('click', function (e) {
      var d = e.target.closest('[data-dot]'); if (d) { e.preventDefault(); promoI = +d.getAttribute('data-dot'); var pr = m.querySelector('.' + P + 'promo'); if (pr) pr.outerHTML = promoHtml(); return; }
      var o = e.target.closest('[data-offer]'); if (o) { e.preventDefault(); hideMenus(); document.documentElement.classList.remove('sjJW_sub'); S.view = null; var a = app(); if (a && a.setTab && a.state.tab !== 'jewelry') a.setTab('jewelry'); var id = o.getAttribute('data-offer'); setTimeout(function () { location.hash = '#/offer/' + id; }, 60); return; }
    });
  }

  /* ---------- JEWELRY mega menu ---------- */
  var megaT = null;
  function buildMega() {
    if (!S.cat) return; var m = document.getElementById(P + 'mega');
    if (!m) { m = document.createElement('div'); m.id = P + 'mega'; m.setAttribute('data-polskip', ''); m.className = P + 'mega'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', 'Jewelry'); document.body.appendChild(m); hoverKeep(m); wirePromo(m); m.addEventListener('click', function (e) { var a = e.target.closest('a[data-go]'); if (a) { e.preventDefault(); hideMenus(); go(a.getAttribute('data-go')); } }); }
    if (!S.P.length) { m.innerHTML = ''; return; } var N = S.nodes, staffN = false;
    var cnt = function (n) { return staffN ? '<em>' + n.prods.length + '</em>' : ''; };
    var col = function (top) { var id = slug(top), n = N[id]; if (!n || !n.prods.length) return ''; var flat = top === 'Gemstone Jewelry' || top === 'Sterling Silver'; return '<div><h6><a href="' + nodeHash(id) + '" data-go="' + nodeHash(id) + '">' + esc(top.toUpperCase()) + '</a>' + cnt(n) + '</h6>' + n.kids.filter(function (k) { return N[k].prods.length; }).map(function (k) { var s = N[k]; return '<a class="s" href="' + nodeHash(k) + '" data-go="' + nodeHash(k) + '">' + esc(s.label) + cnt(s) + '</a>' + (flat ? '' : s.kids.filter(function (kk) { return N[kk].prods.length; }).map(function (kk) { var ss = N[kk]; return '<a class="ss" href="' + nodeHash(kk) + '" data-go="' + nodeHash(kk) + '">' + esc(ss.label) + cnt(ss) + '</a>'; }).join('')); }).join('') + '<a class="s" href="' + nodeHash(id) + '" data-go="' + nodeHash(id) + '" style="font-weight:700;margin-top:4px">View all →</a></div>'; };
    var extraTops = N[''].kids.filter(function (k) { return TOPS.map(slug).indexOf(k) < 0; }).map(function (k) { return N[k].label; });
    m.innerHTML = '<div class="in" style="--jwcols:' + (TOPS.length + extraTops.length) + '">' + TOPS.concat(extraTops).map(col).join('') + promoHtml() + '</div><div style="text-align:center;padding:0 0 12px"><a class="s" style="display:inline;font-size:11px;font-weight:700;letter-spacing:1.6px;color:#261d3d" href="#jw-all" data-go="#jw-all">SHOP ALL JEWELRY →</a></div>';
  }
  /* ---------- GEMSTONES menu (rule Y) ---------- */
  function buildGemMenu() {
    var m = document.getElementById(P + 'gmega');
    if (!m) { m = document.createElement('div'); m.id = P + 'gmega'; m.setAttribute('data-polskip', ''); m.className = P + 'mega gm'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', 'Gemstones'); document.body.appendChild(m); hoverKeep(m); wirePromo(m);
      m.addEventListener('click', function (e) { var a = e.target.closest('[data-gem]'); if (a) { e.preventDefault(); hideMenus(); openGem(a.getAttribute('data-gem')); return; } var j = e.target.closest('a[data-go]'); if (j) { e.preventDefault(); hideMenus(); go(j.getAttribute('data-go')); } }); }
    var gj = S.nodes && S.nodes['gemstone-jewelry'];
    m.innerHTML = '<div class="in"><div><h6><a href="#" data-gem="">GEMSTONES</a></h6>' + GEMS.map(function (g) { return '<a class="s" href="#" data-gem="' + g[1] + '"><img src="assets/gems/' + g[1] + '-oval-unselected.svg" alt="">' + esc(g[0] === 'Ruby' ? 'Rubies' : g[0] + 's') + '</a>'; }).join('') + '<a class="s" href="#" data-gem="" style="font-weight:700;margin-top:4px">All gemstones →</a></div>' +
      '<div><h6>JEWELRY</h6>' + (gj && gj.prods.length ? '<a class="s" href="' + nodeHash('gemstone-jewelry') + '" data-go="' + nodeHash('gemstone-jewelry') + '"><img src="assets/gems/ruby-round-unselected.svg" alt="">Gemstone Jewelry</a>' : '') + '</div>' + promoHtml() + '</div>';
  }
  function openGem(type) {
    var a = app(); try { history.replaceState(null, '', location.pathname + location.search); } catch (x) {} document.documentElement.classList.remove('sjJW_sub'); S.view = null;
    if (a && a.setTab) a.setTab('gemstones');
    var n = 0; (function t() { var g = window.__sjGemApp; if (g && g.state && g.state.q) { var q = Object.assign({}, g.state.q, { types: type ? [type] : [] }); g.setState({ q: q }); window.scrollTo(0, 0); return; } if (++n < 40) setTimeout(t, 120); })();
  }
  function hoverKeep(m) { m.addEventListener('mouseenter', function () { clearTimeout(megaT); }); m.addEventListener('mouseleave', function () { megaT = setTimeout(hideMenus, 220); }); }
  function showMenu(id) { var m = document.getElementById(id); var nav = document.querySelector('nav[aria-label="Inventory"]'); if (!m || !nav || !m.innerHTML) return; hideMenus(id); clearTimeout(megaT); m.style.top = Math.round(nav.getBoundingClientRect().bottom) + 'px'; m.classList.add('on'); }
  function hideMenus(except) { ['mega', 'gmega'].forEach(function (k) { var m = document.getElementById(P + k); if (m && m.id !== except) m.classList.remove('on'); }); }
  function menuOpen(id) { var m = document.getElementById(id); return m && m.classList.contains('on'); }
  function wireTab(t, id, prep, isJw) {
    var hov = function () { return matchMedia('(hover:hover)').matches; };
    t.setAttribute('aria-haspopup', 'true');
    t.addEventListener('mouseenter', function () { if (hov()) { prep(); showMenu(id); } });
    t.addEventListener('mouseleave', function () { megaT = setTimeout(hideMenus, 220); });
    t.addEventListener('click', function () {
      if (!hov()) { if (menuOpen(id)) hideMenus(); else { prep(); setTimeout(function () { showMenu(id); }, 60); } }
      if (isJw && !/^#jw-/.test(location.hash || '')) setTimeout(function () { go('#jw-home'); }, 0);
    });
    t.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); prep(); showMenu(id); var a = document.querySelector('#' + id + ' a'); if (a) a.focus(); } });
  }
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var lb = document.getElementById(P + 'lb'); if (lb) { lb.remove(); return; } if (menuOpen(P + 'mega') || menuOpen(P + 'gmega')) { hideMenus(); return; } if (S.pick) { S.pick = null; render(); return; } if (S.sheet) { S.sheet = false; render(); } });
  window.addEventListener('scroll', function () { if (matchMedia('(hover:hover)').matches) hideMenus(); }, { passive: true });

  /* ---------- filters (rule U, in order) ---------- */
  function vQual(p) { var c = (p.spec && p.spec.col) || []; if (!c.length) return null; var f = c[0]; return 'DEF'.indexOf(f) >= 0 ? 'D–F colour' : 'GH'.indexOf(f) >= 0 ? 'G–H colour' : 'I+ colour'; }
  var FILTERS = [
    { k: 'stone', l: 'Gemstone', v: function (v) { return v.st || []; }, tiles: 'stone' },
    { k: 'mc', l: 'Metal', v: function (v) { return [metalName(v.m).replace(/ Gold$/, '')]; }, tiles: 'metal' },
    { k: 'set', l: 'Diamond setting', p: function (p) { return p.setting ? [p.setting] : []; }, tiles: 'lbl' },
    { k: 'qual', l: 'Colour / quality', p: function (p) { var q = vQual(p); return q ? [q] : []; } },
    { k: 'len', l: 'Length', v: function (v) { return v.s && /″/.test(v.s) ? [v.s] : []; } },
    { k: 'size', l: 'Ring size', v: function (v) { return v.s && !/″/.test(v.s) ? [v.s] : []; } },
    { k: 'b', l: 'Backing', v: function (v) { return v.b ? [v.b] : []; } },
    { k: 'tag', l: 'Collections', p: function (p) { return p.tags.filter(function (t) { return S.tree.tagpub[t]; }); } }
  ];
  function pieceOk(v, skip) {
    if (skip !== 'ct') { if (S.f.cmin != null && !(+v.c >= S.f.cmin)) return false; if (S.f.cmax != null && !(+v.c <= S.f.cmax)) return false; }
    if (skip !== 'pr' && (S.f.pmin != null || S.f.pmax != null) && v.p != null) { if (S.f.pmin != null && v.p < S.f.pmin) return false; if (S.f.pmax != null && v.p > S.f.pmax) return false; }
    if (skip !== 'shape' && !shapeEval(v.sh, v.shu, S.shx)) return false;
    return FILTERS.every(function (F) { if (!F.v || F.k === skip || !S.f[F.k] || !S.f[F.k].length) return true; var vs = F.v(v); return vs.some(function (x) { return S.f[F.k].indexOf(x) >= 0; }); });
  }
  function typeOk(p) { var T = S.f.type || []; if (!T.length) return true; return p.places.some(function (pl) { return T.some(function (n) { return under(pl, n); }); }); }
  function prodOk(p, skip) {
    if (skip !== 'type' && !typeOk(p)) return false;
    var ok = FILTERS.every(function (F) { if (!F.p || F.k === skip || !S.f[F.k] || !S.f[F.k].length) return true; return F.p(p).some(function (x) { return S.f[F.k].indexOf(x) >= 0; }); });
    return ok && p.v.some(function (v) { return pieceOk(v, skip); });
  }
  function matching(p) { var m = p.v.filter(function (v) { return pieceOk(v); }); return m.length ? m : p.v; }
  function valuesFor(F, list) {
    var c = {};
    list.forEach(function (p) { if (!prodOk(p, F.k)) return; var seen = {}; var vals = F.p ? F.p(p) : [].concat.apply([], p.v.filter(function (v) { return pieceOk(v, F.k); }).map(F.v)); vals.forEach(function (x) { if (x == null || seen[x]) return; seen[x] = 1; c[x] = (c[x] || 0) + 1; }); });
    var keys = Object.keys(c); keys.sort(F.k === 'size' || F.k === 'len' ? function (a, b) { return parseFloat(a) - parseFloat(b); } : function (a, b) { return c[b] - c[a] || a.localeCompare(b); });
    return keys;
  }
  var SH_ORDER = ['Round', 'Oval', 'Emerald', 'Pear', 'Marquise', 'Cushion', 'Princess', 'Radiant', 'Heart', 'Asscher', 'Baguette', 'Tapered baguette', 'Trillion', 'Half moon'];
  function shapesFor(list) { var c = {}; list.forEach(function (p) { if (!prodOk(p, 'shape')) return; p.v.forEach(function (v) { if (!pieceOk(v, 'shape')) return; (v.sh || []).forEach(function (s) { c[s] = 1; }); }); }); var o = function (s) { var i = SH_ORDER.indexOf(s); return i < 0 ? 99 : i; }; return Object.keys(c).sort(function (a, b) { return o(a) - o(b); }); }
  var SORTS = [['feat', 'Featured', 'Featured'], ['plo', 'Price: low to high', 'Price ↑'], ['phi', 'Price: high to low', 'Price ↓'], ['clo', 'Carat: low to high', 'CTW ↑'], ['chi', 'Carat: high to low', 'CTW ↓'], ['new', 'Newest', 'Newest']];
  var hasCt = function () { return S.all.some(function (p) { return p.v.some(function (v) { return +v.c > 0; }); }); };
  function minPrice(p) { var m = null; matching(p).forEach(function (v) { var x = price(p, v); if (x != null && (m == null || x < m)) m = x; }); return m; }
  function minCt(p) { return Math.min.apply(null, matching(p).map(function (v) { return +v.c || 0; })); }
  function sorted(list) {
    var L = list.slice(); var av = function (p) { return pAvail(p) ? 0 : 1; }; var o = function (p) { var s = st(p); return s ? -s.oh : -p.v.length; }; var rn = function (p) { return hero(p) && hero(p).t === 'render' ? 1 : 0; };
    var f = { feat: function (a, b) { return av(a) - av(b) || (b.topSeller ? 1 : 0) - (a.topSeller ? 1 : 0) || rn(b) - rn(a) || o(a) - o(b); }, plo: function (a, b) { return (minPrice(a) || 9e9) - (minPrice(b) || 9e9); }, phi: function (a, b) { return (minPrice(b) || 0) - (minPrice(a) || 0); }, new: function (a, b) { return String(b.new || '').localeCompare(String(a.new || '')); }, clo: function (a, b) { return minCt(a) - minCt(b); }, chi: function (a, b) { return minCt(b) - minCt(a); } };
    return L.sort(f[S.sort] || f.feat);
  }

  /* ---------- render ---------- */
  function render() {
    var pg = page(); if (!pg) return;
    var v = S.view || { v: 'home' }; var h;
    if (S.err && !S.cat) h = catbar() + '<div class="sjSec"><div class="' + P + 'empty" role="alert"><h3>The jewelry didn’t load</h3><p>That one is on us. Nothing in your cart is lost. Try again, or call and we will help you straight away.</p><button type="button" class="' + P + 'btn pri" data-a="retry">TRY AGAIN</button> <a class="' + P + 'btn" href="tel:' + PHONE_TEL + '">CALL ' + PHONE + '</a></div></div>';
    else if (!S.cat) h = v.v === 'home' ? '' : catbar() + '<div class="sjSec"><div class="grid" aria-busy="true">' + new Array(9).join('<div class="r"><div class="ph" style="background:#F3EEF7"></div><div style="height:14px;background:#F3EEF7;width:70%"></div><div style="height:12px;background:#F7F5FA;width:45%"></div></div>') + '</div></div>';
    else if (!S.P.length) h = emptyState();
    else if (v.v === 'home') h = renderHome();
    else if (v.v === 'cat') h = renderCat(v.node);
    else if (v.v === 'search') h = renderSearch(v.q);
    else if (v.v === 'pdp') h = renderPdp(v);

    if (PREVIEW) h = previewBand() + h;
    try { var stk2 = document.querySelector('.sjStick:not(.nav)'); var tp = stk2 ? Math.round((parseFloat(getComputedStyle(stk2).top) || 0) + stk2.offsetHeight) : 107; pg.style.setProperty('--jwTop', Math.max(56, tp) + 'px'); } catch (e) {}
    if (h !== S.lastHtml) { var y = window.pageYOffset; var fid = document.activeElement && document.activeElement.id; pg.innerHTML = h; S.lastHtml = h; if (fid) { var fe = document.getElementById(fid); if (fe) try { fe.focus({ preventScroll: true }); } catch (e) {} } if (Math.abs(window.pageYOffset - y) > 2) window.scrollTo(0, y); }
  }
  /* ---------- round 6 look (owner's "Jewelry Grid v2" / "Jewelry Product Page"): site styling, behaviour from rounds A–AB ---------- */
  var money2 = function (n) { return n == null ? '' : '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var IC = {
    cart: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2L5 8z"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3"/></svg>',
    heart: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    heartOn: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    filt: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
    coll: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 4v16M20 12H9M13 8l-4 4 4 4"/></svg>'
  };
  var wish = function () { try { return JSON.parse(LS(P + 'wish') || '[]') || []; } catch (e) { return []; } };
  var isWish = function (id) { return wish().indexOf(id) >= 0; };
  function toggleWish(ids, on) { var w = wish(); ids.forEach(function (id) { var i = w.indexOf(id); if (on === false || (on == null && i >= 0)) { if (i >= 0) w.splice(i, 1); } else if (i < 0) w.push(id); }); LS(P + 'wish', JSON.stringify(w)); emit('jw-wish', { ids: ids, list: w }); return w; }
  var METAL_SHORT = function (m) { return /silver/i.test(m) ? '925' : m === 'Two-tone' ? '2-TONE' : /^Two-tone/.test(m) ? '18K/PT' : /Two-tone/.test(m) ? m.replace(/ .*/, '') + ' 2T' : /Platinum/.test(m) ? 'PT' : m.replace(/^(\d+K) (\w).*$/, '$1 $2'); };
  var METAL_LBL = function (m) { return /silver/i.test(m) ? 'SILVER' : m === 'Two-tone' ? 'TWO-TONE' : /^Two-tone/.test(m) ? '18K + PLAT' : /Platinum/.test(m) ? 'PLATINUM' : m.toUpperCase(); };
  var mcOf = function (m) { return /Yellow/.test(m) ? 'Yellow' : /Rose/.test(m) ? 'Rose' : /Two-tone/.test(m) ? 'Two-tone' : 'White'; };
  /* live feed returned nothing in stock: say so warmly, never fill the page with pretend pieces */
  function emptyState() {
    return '<section class="' + P + 'sec ' + P + 'zero" aria-live="polite"><div class="' + P + 'zi"><span class="ofl">JEWELRY</span><h1 class="' + P + 'h1">Our jewelry case is being polished.</h1>' +
      '<p>The next pieces are on their way to this page. Want a first look before they land? Call or text and we will send photos and prices the same day.</p>' +
      '<div class="' + P + 'zb"><a class="' + P + 'btn pri" href="tel:' + PHONE_TEL + '">CALL ' + PHONE + '</a><a class="' + P + 'btn" href="sms:' + PHONE_TEL + '">TEXT US</a><a class="' + P + 'btn" href="' + WA + '" target="_blank" rel="noopener">WHATSAPP</a></div>' +
      '<p class="' + P + 'zs">Meanwhile, the loose diamonds are in stock and waiting. <button type="button" data-a="todiamonds">See the diamonds</button></p></div></section>';
  }
  function previewBand() { return '<div class="' + P + 'prev" role="status"><b>Design preview — sample pieces</b><span>These are not our live pieces, and nothing here can be added to a cart.</span></div>'; }
  var STONE_LBL = { 'Colorless lab diamond': 'White Lab', 'Yellow lab diamond': 'Yellow Lab', 'Pink lab diamond': 'Pink Lab', 'Fancy-color lab diamond': 'Fancy Lab', 'Ruby': 'Ruby' };
  var STONE_TINT = { 'Colorless lab diamond': '#F6F7F8', 'Yellow lab diamond': '#F4E3A1', 'Pink lab diamond': '#F3C9D5', 'Fancy-color lab diamond': '#CFDAF0', 'Ruby': '#B7283E' };
  function typeName(p) { var t = p.title.replace(/^Sterling Silver /, '').replace(/ · Style [A-Z]$/, ''); var i = t.indexOf('Lab Grown Diamond '); t = i >= 0 ? t.slice(i + 18) : t; return t.replace(/^(\d-Prong|Bezel|Illusion-Set|Tiger-Claw|Prong-Set)\s+/, '') || p.unit; }
  function qualOf(p) { var sp = p.spec || {}; if (!sp.col || !sp.col.length) return null; var col = sp.col.length > 1 ? sp.col[0] + sp.col[sp.col.length - 1] : sp.col[0]; col = col === 'DF' ? 'DEF' : col.length === 2 ? col[0] + '–' + col[1] : col; var cl = sp.clar && sp.clar.length ? (sp.clar.length > 1 ? sp.clar[sp.clar.length - 1] + '+' : sp.clar[0]) : ''; return { col: col, clar: cl }; }
  function cardPick(p) {
    var m = matching(p); var metals = uniq(m.map(function (v) { return v.m; })).filter(function (x) { return !/request/i.test(x); });
    var byPrice = function (a, b) { return (a.a === 1 ? 0 : 1) - (b.a === 1 ? 0 : 1) || (price(p, a) || 9e9) - (price(p, b) || 9e9); };
    var cm = S.cm[p.id]; if (!cm || metals.indexOf(cm) < 0) cm = (m.slice().sort(byPrice)[0] || {}).m;
    var inM = m.filter(function (v) { return v.m === cm; }); if (!inM.length) inM = m;
    var best = inM.slice().sort(byPrice)[0];
    var lo = null; inM.forEach(function (v) { var x = price(p, v); if (x != null && (lo == null || x < lo)) lo = x; });
    var ks = inM.map(function (v) { return v.k; }).filter(function (x) { return x != null; });
    return { metals: metals, cm: cm, inM: inM, best: best, price: lo, kmin: ks.length ? Math.min.apply(null, ks) : null, avail: pAvail({ v: inM }) };
  }
  function pdpHref(p, v) { return '#jw-p-' + p.id + (v ? '--k-' + String(v.k).replace('.', 'p') + '--m-' + slug(v.m) : ''); }

  /* ---------- round 7: exact values from the owner's design source (Jewelry.html / Jewelry Product Page.html) ---------- */
  var LIFE = {   // her lifestyle photos — ONLY for category / subtype tiles (never as a product's picture)
    'bracelets': ['assets/jewelry/life/tennis-a.webp', '40% 50%'], 'earrings': ['assets/jewelry/life/studs-ear.webp', '50% 40%'], 'necklaces': ['assets/jewelry/life/tennis-trio.webp', '50% 30%'],
    'bracelets/tennis': ['assets/jewelry/life/tennis-b.webp', '50% 40%'], 'necklaces/tennis': ['assets/jewelry/life/tennis-trio.webp', '50% 70%'], 'earrings/studs': ['assets/jewelry/life/studs-ear.webp', '50% 40%']
  };
  var CK = '<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 6.5l2.5 2.5L10 3.5"/></svg>';
  var STAR = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 2C12.5 8 16 11.5 22 12C16 12.5 12.5 16 12 22C11.5 16 8 12.5 2 12C8 11.5 11.5 8 12 2Z" fill="currentColor"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var CARET = '<svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg>';
  var mKey = function (m) { return /silver/i.test(m) ? 'Silver' : mcOf(m); };
  var metalImg = function (m) { return /silver/i.test(m) ? 'assets/jewelry/metal-silver-star.png' : METAL_ICON(mcOf(m)); };
  var DOT = { Yellow: '#B8B1A3', Rose: '#C9B5B6' };
  var metalIcon = function (m, sz) { var sil = /silver/i.test(m); var mc0 = mcOf(m); if (!sil && (DOT[mc0] || mc0 === 'Two-tone')) return '<span class="mic"><i class="' + P + 'dot' + (mc0 === 'Two-tone' ? ' two' : '') + '" style="width:' + Math.round(sz * .62) + 'px;height:' + Math.round(sz * .62) + 'px;' + (DOT[mc0] ? 'background:' + DOT[mc0] : '') + '"></i></span>'; return '<span class="mic" style="width:' + sz + 'px;height:' + sz + 'px"><img class="' + P + 'mi' + metalCls(mcOf(m)) + '" src="' + metalImg(m) + '" alt=""' + (sil ? ' style="filter:drop-shadow(0 0 1px #8A8F94) brightness(.92)"' : '') + '>' + (sil && sz >= 40 ? '<span class="sl"><b>S</b><i>925</i></span>' : '') + '</span>'; };
  var STONE_IMG = function (x, on) { var st8 = on ? 'selected' : 'unselected'; return /Yellow/.test(x) ? 'assets/jewelry/stones/yellow-' + st8 + '.svg' : /Pink/.test(x) ? 'assets/jewelry/stones/pink-' + st8 + '.svg' : /Fancy/.test(x) ? 'assets/jewelry/stones/blue-' + st8 + '.svg' : x === 'Ruby' ? 'assets/gems/ruby-round-' + st8 + '.svg' : 'assets/shapes/round-' + st8 + '.svg'; };
  function inCart(id) { var j = J(); if (!j || !j.readX) return null; return j.readX().filter(function (l) { return l.id === id; })[0] || null; }
  var cartId = function (p, v) { return 'spc-JW-' + p.id + '-' + v.ref + '-' + slug(v.m); };

  var extraTops = function () { return S.nodes[''] ? S.nodes[''].kids.filter(function (k) { return TOPS.map(slug).indexOf(k) < 0 && S.nodes[k].prods.length; }).map(function (k) { return S.nodes[k].label; }) : []; };
  function catbar() {
    var v = S.view || {}; var cur = v.v === 'cat' ? (v.node || '').split('/')[0] : v.v === 'pdp' && S.byId[v.pid] ? slug(S.byId[v.pid].path[0]) : null;
    var tops = ['Bracelets', 'Earrings', 'Rings', 'Necklaces', 'Gemstone Jewelry', 'Sterling Silver'].concat(extraTops());
    var item = function (t) { var id = slug(t), n = S.nodes[id]; if (!n || !n.prods.length) return ''; var subs = n.kids.filter(function (k) { return S.nodes[k].prods.length; }); var open = S.navOpen === id;
      return '<div class="it' + (cur === id ? ' on' : '') + (open ? ' open' : '') + '"><a href="' + nodeHash(id) + '" data-go="' + nodeHash(id) + '">' + esc(t.toUpperCase()) + (subs.length ? '<button type="button" class="ca" data-a="navdd" data-n="' + esc(id) + '" aria-expanded="' + open + '" aria-label="' + esc(t) + ' types">' + CARET + '</button>' : '') + '</a>' +
        (subs.length ? '<div class="dd" role="menu">' + subs.map(function (k) { return '<button type="button" role="menuitem" data-go="' + nodeHash(k) + '">' + esc(S.nodes[k].label) + '</button>'; }).join('') + '</div>' : '') + '</div>'; };
    return '<nav class="' + P + 'cbar" aria-label="Jewelry categories"><a class="all' + (v.v === 'cat' && !v.node ? ' on' : '') + '" href="#jw-all" data-go="#jw-all">ALL JEWELRY</a>' + tops.map(item).join('') + '<div class="it"><a href="#jw-home" data-a="offers">OFFERS</a></div></nav>';
  }
  function offerRow() {
    var L = promos().slice(0, 4); if (!L.length) return '';
    return '<section class="' + P + 'ofs"><div class="ofl">THIS WEEK’S OFFERS</div><div class="' + P + 'ofr">' + L.map(function (o) { return '<a class="' + P + 'of" href="#/offer/' + esc(o.id) + '" data-a="offer" data-id="' + esc(o.id) + '"><span class="tx"><small>' + esc(o.tag || 'OFFER') + '</small><b>' + esc(o.head || '') + '</b><span class="bd">' + esc(o.sub || '') + '</span><span class="ct">' + esc(o.cta || 'SEE THE OFFER') + ' →</span></span><span class="im"><img src="' + esc(o.img) + '" alt="" loading="lazy"><i></i></span></a>'; }).join('') + '</div></section>';
  }
  function crumbs(path, last) {
    var acc = '', out = [['Home', '#jw-home'], ['All Jewelry', '#jw-all']];
    path.forEach(function (lbl, i) { acc = acc ? acc + '/' + slug(lbl) : slug(lbl); out.push([i === 0 && CATS4.indexOf(lbl) >= 0 ? 'All ' + lbl : lbl, nodeHash(acc)]); });
    if (last) out.push([last, null]);
    return '<div class="' + P + 'crumb"><button type="button" class="bk" data-a="back">' + BACK + 'Back</button><nav aria-label="Breadcrumb">' + out.map(function (c, i) { var isL = i === out.length - 1; return '<span>' + (isL ? '<b aria-current="page">' + esc(c[0]) + '</b>' : '<a href="' + c[1] + '" data-go="' + c[1] + '">' + esc(c[0]) + '</a><i>/</i>') + '</span>'; }).join('') + '</nav></div>';
  }
  function imgTag(g, alt, fill) {
    if (!g) return null;
    if (!g.u) return '<span class="' + P + 'wait"></span>';
    return g.t === 'render' || (g.w || 0) >= 400 ? '<img class="rn' + (fill ? ' fill' : '') + '" loading="lazy" decoding="async" alt="' + esc(alt || '') + '" src="' + esc(g.u) + '">' : '<img class="th" loading="lazy" decoding="async" alt="' + esc(alt || '') + '" src="' + esc(g.u) + '" width="' + (g.w || 183) + '" height="' + (g.h || 183) + '">';
  }
  function noImg(p) { return '<div class="none"><img src="' + shapeIcon(p.prim) + '" alt="">PHOTO COMING</div>'; }
  function photoTiles(ids) {
    var cur = (S.view || {}).node || '';
    return '<div class="' + P + 'tiles4">' + ids.map(function (id) { var n = S.nodes[id]; if (!n || !n.prods.length) return ''; var on = (S.f.type || []).indexOf(id) >= 0; var sub = cur !== '' && id.indexOf(cur + '/') === 0; var life = LIFE[id]; var anim = S.tileAnim; var cls = (anim === id ? ' grow' : anim ? ' dim' : '') + (on ? ' on' : '');
      var pic = life ? '<img class="life" src="' + life[0] + '" alt="" style="object-position:' + life[1] + '">' : n.img ? imgTag(n.img, '', true) : '<img src="' + shapeIcon('round') + '" alt="" style="width:48px;opacity:.5;position:static">';
      return '<button type="button" data-a="' + (sub ? 'subtile' : 'tilego') + '" data-n="' + esc(id) + '" class="' + cls + '" aria-pressed="' + on + '"><span class="ph' + (life ? '' : ' prod') + '">' + pic + '</span><b>' + esc(n.label.toUpperCase()) + '</b></button>'; }).join('') +
      '</div>';
  }

  function renderHome() {
    var N = S.nodes;
    var tiles = TOPS.concat(extraTops()).map(function (t) { var id = slug(t), n = N[id]; if (!n || !n.prods.length) return ''; var subs = n.kids.filter(function (k) { return N[k].prods.length; }).map(function (k) { return N[k].label; }); var life = LIFE[id];
      return '<div class="' + P + 'mc" data-go="' + nodeHash(id) + '" role="link" tabindex="0" aria-label="' + esc(t) + '"><div class="ph">' + (life ? '<img class="life" src="' + life[0] + '" alt="" style="object-position:' + life[1] + '">' : imgTag(n.img, t, true) || noImg({ prim: 'round' })) + '<div class="lb"><b>' + esc(t.toUpperCase()) + '</b><small>' + esc(subs.slice(0, 4).join(' · ')) + '</small></div></div></div>'; }).join('');
    var tops = S.P.filter(function (p) { return pAvail(p) === 1 && hero(p) && hero(p).t === 'render'; }).slice(0, 8);
    return catbar() + offerRow() + '<section class="' + P + 'sec">' + crumbs([], null) + '<h1 class="' + P + 'h1">JEWELRY</h1><div class="' + P + 'mg">' + tiles + '</div>' +
      (tops.length ? '<div class="ofl" style="margin-top:28px">FEATURED · IN STOCK</div><div class="' + P + 'grid" style="--jwmin:210px">' + tops.map(function (p) { return card(p); }).join('') + '</div>' : '') +
      '<div class="ofl" style="margin-top:28px">ALL OF THIS WEEK’S OFFERS</div></section>';
  }

  function card(p, node) {
    var c = cardPick(p); var v = c.best; var sel = !!S.picked[p.id];
    var g = cardImg(p, v);
    var href = pdpHref(p, v); var q = qualOf(p); var w = isWish(p.id); var ic = v && inCart(cartId(p, v));
    var tag = c.avail === 1 ? (p.lastOne ? 'LAST ONE LEFT' : CFG.showOneOfOne && p.fl.indexOf('one') >= 0 ? 'ONE OF ONE' : 'IN STOCK') : c.avail === 2 ? 'MADE TO ORDER' : 'SOLD OUT';
    return '<div class="' + P + 'cw' + (sel ? ' sel' : '') + '"><div class="' + P + 'card' + (c.avail === 0 ? ' out' : '') + '" data-go="' + esc(href) + '" role="link" tabindex="0" aria-label="' + esc(p.title) + '" data-pid="' + esc(p.id) + '" title="View details">' +
      '<div class="ph">' + (g ? (g.kind === 'video' ? '<video src="' + esc(g.u) + '" muted playsinline preload="metadata"></video>' : imgTag(g, p.title)) : noImg(p)) +
        '<label class="ck" data-stop="1"><input type="checkbox" data-a="pick" data-pid="' + esc(p.id) + '"' + (sel ? ' checked' : '') + ' aria-label="Select ' + esc(p.title) + '"><span>' + CK + '</span></label>' +
        '<span class="tg' + (c.avail === 1 ? '' : ' alt') + '">' + tag + '</span>' + (p.topSeller ? '<span class="tg ts">TOP SELLER</span>' : '') +
        '<button type="button" class="ic ct' + (ic ? ' on' : '') + '" data-a="qadd" data-pid="' + esc(p.id) + '" aria-label="' + (ic ? 'In your cart — add another' : 'Add to cart') + '" title="' + (ic ? 'In your cart' : 'Add to cart') + '"' + (c.avail === 0 ? ' disabled' : '') + '>' + IC.cart + '</button>' +
        '<a class="lb" href="' + esc(href) + '" data-go="' + esc(href) + '"><b>' + esc(typeName(p).toUpperCase()) + '</b><small>' + esc(v ? v.ref : '') + '</small></a>' +
        '<button type="button" class="ic hr' + (w ? ' on' : '') + '" data-a="wish" data-pid="' + esc(p.id) + '" aria-pressed="' + w + '" aria-label="' + (w ? 'Saved — click to remove' : 'Save to wishlist') + '">' + (w ? IC.heartOn : IC.heart) + '</button>' +
      '</div><div class="bd">' +
      '<div class="r1"><span>' + esc([p.setting, p.shape.replace('Mixed shapes', 'Mixed shape')].filter(Boolean).join(' · ').toUpperCase()) + '</span>' + (q ? '<b>' + esc(q.col + ' | ' + q.clar) + '</b>' : '') + '</div>' +
      '<div class="r2">' + c.metals.slice(0, 5).map(function (m) { return '<button type="button" data-a="cm" data-pid="' + esc(p.id) + '" data-v="' + esc(m) + '" class="' + (m === c.cm ? 'on' : '') + '" aria-pressed="' + (m === c.cm) + '" title="' + esc(metalName(m)) + '">' + metalIcon(m, 20) + esc(METAL_SHORT(m)) + '</button>'; }).join('') + '</div>' +
      '<div class="r3"><span class="ctw">' + (c.kmin != null ? '<small>FROM </small>' + esc(bandLbl(c.kmin)) + '<i>CTW</i>' : '') + '</span><span class="pr">' + (c.price != null ? (c.inM.length > 1 ? '<small>FROM </small>' : '') + money2(c.price) + (p.finalSale ? '<em class="' + P + 'fs">Final sale</em>' : '') : 'Price on request') + '</span></div>' +
      '</div></div></div>';
  }
  function cardImg(p, v) { var med = mediaFor(p, v ? v.m : null, v ? v.k : null, v ? v.id : null); if (med.length) return { u: med[0].u, t: 'render', w: 1000, kind: med[0].kind }; return v && v.im && v.im.length ? p.g[v.im[0]] : hero(p); }

  /* ---------- listing ---------- */
  function box(on, sz) { return '<span class="' + P + 'bx" style="width:' + sz + 'px;height:' + sz + 'px">' + (on ? CK : '') + '</span>'; }
  function typeTree(list, node) {
    var N = S.nodes; var tops = node ? [node.split('/')[0]] : ['bracelets', 'earrings', 'rings', 'necklaces', 'gemstone-jewelry', 'sterling-silver'].concat(N[''].kids.filter(function (k) { return TOPS.map(slug).indexOf(k) < 0; }));
    var cnt = function (id) { return list.filter(function (p) { return prodOk(p, 'type') && p.places.some(function (pl) { return under(pl, id); }); }).length; };
    var T = S.f.type || [];
    var on = function (id) { return T.indexOf(id) >= 0 || T.some(function (t) { return id.indexOf(t + '/') === 0; }); };
    return '<div class="' + P + 'tt">' + tops.map(function (tid) { var n = N[tid]; if (!n || !cnt(tid)) return '';
      var kids = n.kids.filter(function (k) { return cnt(k); });
      return '<div class="grp"><button type="button" class="par" role="checkbox" aria-checked="' + on(tid) + '" data-a="type" data-n="' + esc(tid) + '">' + box(on(tid), 16) + esc(n.label) + '</button>' + kids.map(function (k) { return '<button type="button" class="kid" role="checkbox" aria-checked="' + on(k) + '" data-a="type" data-n="' + esc(k) + '">' + box(on(k), 14) + esc(N[k].label) + '</button>'; }).join('') + '</div>';
    }).join('') + '</div>';
  }
  function rangeBox(kind, lo, hi, a, b) {
    var pc = function (x) { return hi > lo ? Math.max(0, Math.min(100, (x - lo) / (hi - lo) * 100)) : 0; };
    var pre = kind === 'p' ? '$' : '', suf = kind === 'c' ? 'CTW' : '', fmt = function (x) { return kind === 'c' ? (+x).toFixed(2) : Math.round(x).toLocaleString('en-US'); };
    var lab = kind === 'c' ? 'Total CTW' : 'Total price';
    var inp = function (w, val) { return '<label class="in"><span class="pre">' + pre + '</span><input size="1" inputmode="decimal" value="' + fmt(val) + '" data-a="' + kind + w + '" data-lo="' + lo + '" data-hi="' + hi + '" aria-label="' + lab + (w === 'min' ? ' minimum' : ' maximum') + '"><span class="suf">' + suf + '</span></label>'; };
    return '<div class="' + P + 'rng" data-kind="' + kind + '" data-lo="' + lo + '" data-hi="' + hi + '"><div class="two">' + inp('min', a) + '<span class="da">–</span>' + inp('max', b) + '</div><div class="tr"><span class="ln"></span><span class="fl" style="left:' + pc(a) + '%;right:' + (100 - pc(b)) + '%"></span><button type="button" class="hd" data-drag="' + kind + 'min" style="left:' + pc(a) + '%" aria-label="' + lab + ' minimum">' + STAR + '</button><button type="button" class="hd" data-drag="' + kind + 'max" style="left:' + pc(b) + '%" aria-label="' + lab + ' maximum">' + STAR + '</button></div></div>';
  }
  function panel(list, node) {
    var sec = function (k, title, body) { return body ? '<section class="' + P + 'fs" data-sec="' + k + '"><h6>' + esc(title.toUpperCase()) + '</h6>' + body + '</section>' : ''; };
    var L = list.filter(function (p) { return prodOk(p); }).length;
    var h = '<div class="fh"><button type="button" class="cl ' + P + 'hidef" data-a="panel" aria-label="Close filters">' + IC.coll + '</button><span class="t">' + IC.filt + 'FILTERS</span><span class="n"><b>' + L + '</b> results</span></div><div class="fb">';
    h += sec('type', 'Type', typeTree(list, node));
    var cts = [], prs = []; list.forEach(function (p) { if (prodOk(p, 'ct')) p.v.forEach(function (v) { if (pieceOk(v, 'ct') && v.c) cts.push(+v.c); }); if (prodOk(p, 'pr')) p.v.forEach(function (v) { if (pieceOk(v, 'pr') && v.p != null) prs.push(v.p); }); });
    if (cts.length) { var lo = Math.floor(Math.min.apply(null, cts) * 4) / 4, hi = Math.ceil(Math.max.apply(null, cts)); h += sec('ct', 'Total CTW', rangeBox('c', lo, hi, S.f.cmin != null ? S.f.cmin : lo, S.f.cmax != null ? S.f.cmax : hi)); }
    if (realPrices() && prs.length) { var plo = Math.floor(Math.min.apply(null, prs) / 10) * 10, phi = Math.ceil(Math.max.apply(null, prs) / 10) * 10; h += sec('pr', 'Total price', rangeBox('p', plo, phi, S.f.pmin != null ? S.f.pmin : plo, S.f.pmax != null ? S.f.pmax : phi)); }
    var byK = {}; FILTERS.forEach(function (F) { byK[F.k] = F; });
    var tilesOf = function (F, vals, ic, lb, cls) { return '<div class="' + P + 'ic ' + (cls || '') + '">' + vals.map(function (x) { var on = (S.f[F.k] || []).indexOf(x) >= 0; return '<button type="button" data-a="ftog" data-k="' + F.k + '" data-v="' + esc(x) + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + ic(x, on) + '<span>' + esc(lb(x)) + '</span></button>'; }).join('') + '</div>'; };
    var mv = valuesFor(byK.mc, list); if (mv.length > 1 || (S.f.mc || []).length) h += sec('mc', 'Metal', tilesOf(byK.mc, mv, function (x) { return metalIcon(x, 44); }, function (x) { return /silver/i.test(x) ? 'SILVER' : x.toUpperCase(); }, 'three'));
    var sv = valuesFor(byK.stone, list); if (sv.length > 1 || (S.f.stone || []).length) h += sec('stone', 'Gemstone', tilesOf(byK.stone, sv, function (x, on) { return '<img src="' + STONE_IMG(x, on) + '" alt="" class="gm">'; }, function (x) { return (STONE_LBL[x] || x).toUpperCase(); }, 'four'));
    var shs = uniq(shapesFor(list).concat(S.shx.items.map(function (x) { return x.s; }))); var picked = S.shx.items.map(function (x) { return x.s; });
    if (shs.length > 1) h += sec('shape', 'Shape', '<div class="' + P + 'ic five">' + shs.map(function (s) { var on = picked.indexOf(s) >= 0; return '<button type="button" data-a="shape" data-v="' + esc(s) + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '" title="' + esc(s) + '"><img src="' + shapeIcon(s, on ? 'selected' : 'unselected') + '" alt=""><span>' + esc(s.toUpperCase()) + '</span></button>'; }).join('') + '</div>');
    var checks = function (F, vals) { return '<div class="' + P + 'ck2">' + vals.map(function (x) { var on = (S.f[F.k] || []).indexOf(x) >= 0; return '<button type="button" role="checkbox" aria-checked="' + on + '" data-a="ftog" data-k="' + F.k + '" data-v="' + esc(x) + '">' + box(on, 14) + esc(F.k === 'size' ? 'Size ' + x : x) + '</button>'; }).join('') + '</div>'; };
    ['set', 'qual', 'len', 'size', 'b', 'tag'].forEach(function (k) { var F = byK[k]; var vals = valuesFor(F, list); if (vals.length < 2 && !(S.f[k] || []).length) return; h += sec(k, k === 'set' ? 'Diamond setting' : F.l, k === 'set' ? tilesOf(F, vals, function () { return ''; }, function (x) { return x.toUpperCase(); }, 'lbl') : checks(F, vals)); });
    h += '<button type="button" class="' + P + 'clrall" data-a="fclear">CLEAR ALL FILTERS</button></div>';
    return h;
  }
  function applied() {
    var chips = [], n = 0;
    (S.f.type || []).forEach(function (id) { n++; var l = S.nodes[id] ? S.nodes[id].label : id; chips.push('<button type="button" class="ch" data-a="untype" data-n="' + esc(id) + '" aria-label="Remove filter ' + esc(l) + '">' + esc(l) + '<span aria-hidden="true">×</span></button>'); });
    if (S.f.cmin != null || S.f.cmax != null) { n++; chips.push('<button type="button" class="ch" data-a="unct" aria-label="Remove carat filter">' + (S.f.cmax != null ? fmtCt(S.f.cmin || 0) + '–' + fmtCt(S.f.cmax) + ' CTW' : bandLbl(S.f.cmin) + '+ CTW') + '<span aria-hidden="true">×</span></button>'); }
    if (S.f.pmin != null || S.f.pmax != null) { n++; chips.push('<button type="button" class="ch" data-a="unpr" aria-label="Remove price filter">' + money(S.f.pmin || 0) + '–' + (S.f.pmax != null ? money(S.f.pmax) : '') + '<span aria-hidden="true">×</span></button>'); }
    if (S.vw === 'stock') { n++; chips.push('<button type="button" class="ch" data-a="unvw">In stock<span aria-hidden="true">×</span></button>'); }
    var it = S.shx.items;
    if (it.length) { n++;
      var gs = []; it.forEach(function (x, i) { if (i === 0 || x.c !== 'and') gs.push([]); gs[gs.length - 1].push(i); });
      var mixed = gs.length > 1 && gs.some(function (g) { return g.length > 1; });
      var icon = function (i) { var s = it[i].s; return '<button type="button" class="si" data-a="unshape" data-i="' + i + '" title="' + esc(s) + '" aria-label="Remove shape ' + esc(s) + '"><img src="' + shapeIcon(s, 'selected') + '" alt=""><span aria-hidden="true">×</span></button>'; };
      var conn = function (i) { return '<select data-a="conn" data-i="' + i + '" id="' + P + 'conn' + i + '" aria-label="Combine ' + esc(it[i - 1].s) + ' and ' + esc(it[i].s) + ' with"><option value="or"' + (it[i].c !== 'and' ? ' selected' : '') + '>or</option><option value="and"' + (it[i].c === 'and' ? ' selected' : '') + '>and</option></select>'; };
      var body = gs.map(function (g, gi) { return (gi ? conn(g[0]) : '') + '<span class="grp">' + g.map(function (i, j) { return (j ? conn(i) : '') + icon(i); }).join('') + '</span>'; }).join('');
      chips.push('<span class="' + P + 'shx' + (mixed ? ' mixed' : '') + '" role="group" aria-label="Shape filter"><b>SHAPE</b><select data-a="shmode" id="' + P + 'shmode" aria-label="Including other shapes, or only these shapes"><option value="inc"' + (S.shx.mode !== 'only' ? ' selected' : '') + '>Including</option><option value="only"' + (S.shx.mode === 'only' ? ' selected' : '') + '>Only</option></select>' + body + '</span>');
    }
    FILTERS.forEach(function (F) { (S.f[F.k] || []).forEach(function (x) { n++; var l = F.k === 'size' ? 'Size ' + x : F.k === 'stone' ? (STONE_LBL[x] || x) : x; chips.push('<button type="button" class="ch" data-a="funset" data-k="' + F.k + '" data-v="' + esc(x) + '" aria-label="Remove filter ' + esc(l) + '">' + esc(l) + '<span aria-hidden="true">×</span></button>'); }); });
    if (!n) return '';
    return '<div class="' + P + 'ap" aria-label="Applied filters"><span class="l">FILTERS APPLIED · ' + n + '</span>' + chips.join('') + '<button type="button" class="clr" data-a="fclear">Clear all</button></div>' + (it.length ? '<div class="' + P + 'apsum" aria-live="polite">' + esc(shSummary(S.shx)) + '</div>' : '');
  }
  var COLMIN = { 2: 360, 3: 270, 4: 210 };
  function listing(list, node) {
    var L = sorted(list.filter(function (p) { return prodOk(p) && (S.vw !== 'stock' || pAvail({ v: matching(p) }) === 1); }));
    var per = (window.innerWidth < 900 ? 4 : S.cols) * 3; var pages = Math.max(1, Math.ceil(L.length / per)); if (S.pg >= pages) S.pg = pages - 1; if (!(S.pg >= 0)) S.pg = 0;
    var from = S.pg * per, shown = L.slice(from, from + per);
    var sel = pickedIds().length; var allOn = shown.length && shown.every(function (p) { return S.picked[p.id]; });
    var tb = '<div class="' + P + 'tb">' + (!S.panel ? '<button type="button" class="fopen ' + P + 'hidef" data-a="panel">' + IC.filt + 'FILTERS</button>' : '') + '<button type="button" class="fopen ' + P + 'fmob" data-a="sheet">' + IC.filt + 'FILTERS</button>' +
      '<button type="button" class="sa" role="checkbox" aria-checked="' + !!allOn + '" data-a="selall">' + box(allOn, 20) + sel + (sel === 1 ? ' item selected' : ' items selected') + '</button><span class="bi' + (sel ? ' on' : '') + '"><button type="button" data-a="bulkwish" aria-label="Save selected"' + (sel ? '' : ' disabled') + '>' + IC.heart + '</button><button type="button" data-a="bulkcart" aria-label="Add selected to cart"' + (sel ? '' : ' disabled') + '>' + IC.cart + '</button></span>' +
      '<div class="rgt"><label>Sort by<select data-a="sort">' + SORTS.filter(function (o) { return (o[0] !== 'clo' && o[0] !== 'chi') || hasCt(); }).map(function (o) { return '<option value="' + o[0] + '"' + (S.sort === o[0] ? ' selected' : '') + '>' + o[2] + '</option>'; }).join('') + '</select></label>' +
      '<div class="dens" role="group" aria-label="Columns">' + [2, 3, 4].map(function (c) { return '<button type="button" data-a="cols" data-v="' + c + '" class="' + (S.cols === c ? 'on' : '') + '" aria-pressed="' + (S.cols === c) + '" title="' + c + ' per row">' + c + ' ▦</button>'; }).join('') + '</div>' +
      '<span class="pgn">' + (L.length ? (from + 1) + '–' + (from + shown.length) + ' of ' + L.length : '0 results') + '<button type="button" data-a="pg" data-d="-1" aria-label="Previous page"' + (S.pg > 0 ? '' : ' disabled') + '>‹</button><button type="button" data-a="pg" data-d="1" aria-label="Next page"' + (S.pg < pages - 1 ? '' : ' disabled') + '>›</button></span></div></div>';
    var body = applied();
    if (!L.length) body += '<div class="' + P + 'none">No matching jewelry. <button type="button" data-a="fclear">Clear all filters</button></div>';
    else body += '<div class="' + P + 'grid" style="--jwmin:' + COLMIN[S.cols] + 'px">' + shown.map(function (p) { return card(p, node); }).join('') + '</div>';
    var bulk = '';
    var sheet = S.sheet ? '<div class="' + P + 'sheetbg" data-a="sheetx"></div><div class="' + P + 'sheet" role="dialog" aria-modal="true" aria-label="Filters"><div class="hd">FILTERS<button type="button" data-a="sheetx" aria-label="Close">×</button></div><div class="bd"><div class="' + P + 'fp">' + panel(list, node) + '</div></div><div class="ft"><button type="button" class="cl" data-a="fclear">CLEAR</button><button type="button" data-a="sheetx">SHOW ' + L.length + ' RESULTS</button></div></div>' : '';
    return '<div class="' + P + 'lay' + (S.panel ? '' : ' nop') + '"><aside class="' + P + 'fp side" aria-label="Filters" aria-hidden="' + !S.panel + '"><div class="inner">' + panel(list, node) + '</div></aside><div class="main">' + tb + body + bulk + '</div></div>' + sheet;
  }
  function renderCat(node) {
    var n = S.nodes[node];
    if (!n) return catbar() + '<section class="' + P + 'sec"><div class="' + P + 'none">That category moved. <button type="button" data-go="#jw-all">See all jewelry</button></div></section>';
    var title = !node ? 'ALL JEWELRY' : n.d === 1 && CATS4.indexOf(n.label) >= 0 ? 'ALL ' + n.label.toUpperCase() : n.label.toUpperCase();
    var tiles = !node ? ['bracelets', 'earrings', 'rings', 'necklaces'] : n.kids.filter(function (k) { return S.nodes[k].prods.length; });
    return catbar() + offerRow() + '<section class="' + P + 'sec">' + crumbs(n.path) + '<h1 class="' + P + 'h1">' + esc(title) + '</h1>' + (tiles.length ? photoTiles(tiles) : '') + '</section>' + listing(n.prods, node);
  }
  function renderSearch(q) {
    var w = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    var hits = w.length ? S.P.filter(function (p) { var t = (p.title + ' ' + p.places.map(function (x) { return x.join(' '); }).join(' ') + ' ' + p.shape + ' ' + (p.setting || '') + ' ' + p.v.map(function (v) { return v.m + ' ' + v.ref; }).join(' ')).toLowerCase(); return w.every(function (x) { return t.indexOf(x) >= 0 || t.indexOf(x.replace(/s$/, '')) >= 0; }); }) : [];
    return catbar() + '<section class="' + P + 'sec">' + crumbs([], 'Search') + '<h1 class="' + P + 'h1">“' + esc(q) + '”</h1></section>' + (hits.length ? listing(hits, '') : '<section class="' + P + 'sec"><div class="' + P + 'none">No match for that one. <button type="button" data-go="#jw-all">See all jewelry</button></div></section>');
  }

  /* ---------- product page ---------- */
  function pdpState(p, r) {
    var metals = uniq(p.v.map(function (v) { return v.m; }));
    var byPrice = function (a, b) { return (a.a === 1 ? 0 : 1) - (b.a === 1 ? 0 : 1) || (price(p, a) || 9e9) - (price(p, b) || 9e9); };
    var mc = S.sel.mc || (r.m ? metals.filter(function (x) { return slug(x) === r.m; })[0] : null); if (!mc || metals.indexOf(mc) < 0) mc = p.v.slice().sort(byPrice)[0].m;
    var inM = p.v.filter(function (v) { return v.m === mc; });
    var bands = uniq(inM.map(function (v) { return v.k; })).filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; });
    var k = S.sel.k != null ? S.sel.k : r.k; if (k == null || bands.indexOf(k) < 0) { if (k != null && bands.length) { var near = bands.filter(function (b) { return b >= k; })[0]; k = near != null ? near : bands[bands.length - 1]; } else k = bands[0]; }
    var pieces = inM.filter(function (v) { return v.k === k; }).sort(function (a, b) { return (a.a === 1 ? 0 : 1) - (b.a === 1 ? 0 : 1) || (+a.c) - (+b.c); });
    var cur = pieces.filter(function (v) { return v.ref === S.sel.ref; })[0] || pieces.slice().sort(byPrice)[0];
    return { metals: metals, mc: mc, bands: bands, k: k, pieces: pieces, cur: cur, inM: inM };
  }
  /* owner media first for the selected metal (and range / piece), then unassigned; never another metal's media (rule L) */
  function mediaFor() { return []; }
  function pieceImg(p, s) {
    var med = mediaFor(p, s.cur.m, s.k, s.cur.id).map(function (x) { return { u: x.u, t: 'render', w: 1000, kind: x.kind, mid: x.id }; });
    var mine = ((s.cur && s.cur.im) || []).map(function (i) { return p.g[i]; });
    if (med.length || mine.length) return { list: med.concat(mine), note: '' };
    var near = s.inM.filter(function (v) { return v.im.length; }).sort(function (a, b) { return Math.abs(a.k - s.k) - Math.abs(b.k - s.k); })[0];
    if (near) return { list: near.im.map(function (i) { return p.g[i]; }), note: 'Representative image' };
    var other = p.v.filter(function (v) { return v.im.length; })[0];
    if (other) return { list: other.im.map(function (i) { return p.g[i]; }), note: 'Shown in ' + metalName(other.m) };
    return { list: [], note: '' };
  }
  function mediaEl(g, alt) { return g.kind === 'video' ? '<video src="' + esc(g.u) + '" controls muted playsinline preload="metadata" aria-label="' + esc(alt) + ' video"></video>' : imgTag(g, alt); }
  function miniCard(p) {
    var c = cardPick(p); var v = c.best; var g = cardImg(p, v);
    return '<div class="' + P + 'cw"><div class="' + P + 'card mini" data-go="' + esc(pdpHref(p, v)) + '" role="link" tabindex="0" aria-label="' + esc(p.title) + '"><div class="ph">' + (g ? (g.kind === 'video' ? '<video src="' + esc(g.u) + '" muted playsinline preload="metadata"></video>' : imgTag(g, p.title)) : noImg(p)) + '<span class="lb"><b>' + esc(typeName(p).toUpperCase()) + '</b><small>' + esc(v ? v.ref : '') + '</small></span></div><div class="r3"><span class="ctw">' + (c.kmin != null ? '<small>FROM </small>' + esc(bandLbl(c.kmin)) + '<i>CTW</i>' : '') + '</span><span class="pr">' + (c.price != null ? money2(c.price) : '') + '</span></div></div></div>';
  }
  function renderPdp(r) {
    var p = S.byId[r.pid];
    if (!p) return catbar() + '<section class="' + P + 'sec"><div class="' + P + 'none">This piece isn’t in the catalogue any more. <button type="button" data-go="#jw-all">See all jewelry</button></div></section>';
    ensureSigned(p); var s = pdpState(p, r); var v = s.cur; var im = pieceImg(p, s); var gi = Math.min(S.gi || 0, Math.max(0, im.list.length - 1)); var g = im.list[gi] || null;
    var zoom = g && g.kind !== 'video' && (g.w || 0) >= 800; var w = isWish(p.id); var q = qualOf(p); var ic = inCart(cartId(p, v));
    var tx = p.tx || {};
    var gal = '<div class="' + P + 'main' + (zoom ? ' zm' : '') + '"' + (zoom ? ' data-zoom="1"' : '') + '>' + (g ? mediaEl(g, p.title + ' in ' + metalName(v.m)) : noImg(p)) +
      '<span class="tg' + (v.a === 1 ? '' : ' alt') + '">' + (v.a === 1 ? (p.lastOne ? 'LAST ONE LEFT' : 'IN STOCK') : v.a === 2 ? 'MADE TO ORDER' : 'SOLD OUT') + '</span>' + (p.topSeller ? '<span class="tg ts">TOP SELLER</span>' : '') +
      '<button type="button" class="ic ct' + (ic ? ' on' : '') + '" data-a="' + (ic ? 'cartrm' : 'mainadd') + '" aria-label="' + (ic ? 'In your cart — click to remove' : 'Add to cart') + '" title="' + (ic ? 'In your cart — click to remove' : 'Add to cart') + '"' + (v.a === 0 ? ' disabled' : '') + '>' + IC.cart + '</button><button type="button" class="ic hr' + (w ? ' on' : '') + '" data-a="wish" data-pid="' + esc(p.id) + '" aria-pressed="' + w + '" aria-label="' + (w ? 'Saved — click to remove' : 'Save to wishlist') + '">' + (w ? IC.heartOn : IC.heart) + '</button>' +
      (im.note ? '<span class="nt">' + esc(im.note.toUpperCase()) + '</span>' : '') + (zoom ? '<button type="button" class="zb" data-a="lb">ENLARGE</button>' : '') + '</div>' +
      (im.list.length > 1 ? '<div class="' + P + 'ths">' + im.list.slice(0, 5).map(function (x, i) { return '<button type="button" data-a="gi" data-i="' + i + '" class="' + (i === gi ? 'on' : '') + '" aria-label="Photo ' + (i + 1) + '">' + (x.kind === 'video' ? '<video src="' + esc(x.u) + '" muted preload="metadata"></video><em>▶</em>' : '<img src="' + esc(x.u) + '" alt="">') + '<i></i></button>'; }).join('') + '</div>' : '');
    var bandFrom = function (k) { var m = null; s.inM.filter(function (x) { return x.k === k; }).forEach(function (x) { var y = price(p, x); if (y != null && (m == null || y < m)) m = y; }); return m; };
    var pr = price(p, v);
    var h = '<section class="' + P + 'gal" aria-label="Photos">' + gal + '</section><section class="' + P + 'info" aria-label="Details">';
    var eyebrow = tx.eyebrow || [p.setting, p.shape].filter(Boolean).join(' · ').toUpperCase() + (v.s && /″/.test(v.s) ? ' · ' + v.s : '');
    h += '<div class="hdg"><span class="eb">' + esc(eyebrow) + '</span><h2>' + esc(p.title) + '</h2><span class="rf">' + esc(v.ref) + '</span>' + (p.desc ? '<p class="' + P + 'desc">' + esc(p.desc) + '</p>' : '') + '</div>';
    if (q || v.x) h += '<div class="ql">' + (q ? '<span class="q"><b>' + esc(q.col) + '</b><small>COLOR</small></span><i></i><span class="q"><b>' + esc(q.clar) + '</b><small>CLARITY</small></span>' : '') + (v.x ? (q ? '<i></i>' : '') + '<span class="igi"><img src="assets/igi-logo.svg" alt="IGI">CERTIFIED</span>' : '') + '</div>';
    var sibs = (S.fam[p.fam] || []).filter(function (x) { return x.setting; });
    if (sibs.length > 1) h += '<div class="' + P + 'grp"><h5>SETTING · ' + esc((p.setting || '').toUpperCase()) + '</h5><div class="' + P + 'opts">' + sibs.map(function (x) { return '<a href="#jw-p-' + esc(x.id) + '" data-go="#jw-p-' + esc(x.id) + '" class="' + (x.id === p.id ? 'on' : '') + '" aria-pressed="' + (x.id === p.id) + '">' + esc(x.setting.toUpperCase()) + '</a>'; }).join('') + '</div></div>';
    if (s.metals.length) h += '<div class="' + P + 'grp"><h5>METAL · ' + esc(METAL_LBL(v.m)) + '</h5><div class="' + P + 'sw" role="group" aria-label="Metal">' + s.metals.map(function (m) { return '<button type="button" aria-pressed="' + (m === s.mc) + '" data-a="mc" data-v="' + esc(m) + '" class="' + (m === s.mc ? 'on' : '') + '" aria-label="' + esc(metalName(m)) + '">' + metalIcon(m, 46) + '<span>' + esc(METAL_LBL(m)) + '</span></button>'; }).join('') + '</div></div>';
    if (s.bands.length) h += '<div class="' + P + 'grp"><h5>TOTAL CARAT WEIGHT</h5><div class="' + P + 'ct" role="group" aria-label="Total carat weight">' + s.bands.map(function (k) { var f = bandFrom(k); return '<button type="button" aria-pressed="' + (k === s.k) + '" data-a="band" data-v="' + k + '" class="' + (k === s.k ? 'on' : '') + '"><b>' + esc(bandLbl(k)) + '+<small>CTW</small></b>' + (f != null ? '<i>from ' + money(f) + '</i>' : '') + '</button>'; }).join('') + '</div></div>';
    var lenKey = p.top === 'Rings' ? 'Size ' : '';
    if (s.pieces.length > 1) h += '<div class="' + P + 'pk" aria-live="polite"><h5>PICK YOUR PIECE · ' + s.pieces.length + ' AT ' + esc(bandLbl(s.k)) + '+ CTW</h5>' + s.pieces.map(function (x) {
      var qn = S.qty[x.ref] || 1;
      var meta = [x.s ? lenKey + x.s : '', x.b ? '<img src="assets/jewelry/' + (/screw/i.test(x.b) ? 'backing-screw' : 'backing-push') + '.png" alt="">' + esc(x.b) : '', x.x ? 'IGI certified' : '', (x.sh || []).length > 1 ? esc(x.sh.join(' + ')) : ''].filter(Boolean).join(' · ');
      return '<div class="' + P + 'pc' + (x === v ? ' on' : '') + '" data-ref="' + esc(x.ref) + '"><button type="button" class="a" data-a="pickpc" data-ref="' + esc(x.ref) + '" aria-pressed="' + (x === v) + '"><b>' + esc(fmtCt(x.c)) + ' CTW</b>' + (meta ? '<span>' + meta + '</span>' : '') + '<em class="' + (x.a === 0 ? 'so' : x.a === 2 ? 'mto' : '') + '">' + esc(availWord(x).toUpperCase()) + '</em></button>' +
        '<div class="pr2">' + (price(p, x) != null ? money2(price(p, x)) : 'On request') + '</div>' +
        '<div class="ad">' + (x.a !== 0 ? '<span class="q"><button type="button" data-a="pq" data-ref="' + esc(x.ref) + '" data-d="-1" aria-label="Fewer">−</button><span>' + qn + '</span><button type="button" data-a="pq" data-ref="' + esc(x.ref) + '" data-d="1" aria-label="More">+</button></span><button type="button" class="add" data-a="add" data-ref="' + esc(x.ref) + '">ADD</button>' : '<button type="button" class="add alt" data-a="ask" data-ref="' + esc(x.ref) + '">TELL ME WHEN IT’S BACK</button>') + '</div></div>';
    }).join('') + '</div>';
    h += '<div class="' + P + 'big"><div><b>' + (pr != null ? money2(pr) : 'Price on request') + (pr != null && p.finalSale ? '<em class="' + P + 'fs">Final sale</em>' : '') + '</b><span class="sub">' + (pr != null && +v.c ? '<em>' + money(pr / v.c) + '</em>/CT · ' : '') + (+v.c ? esc(fmtCt(v.c)) + ' CTW · ' : '') + esc(METAL_LBL(v.m)) + '</span></div><span class="sh">' + (v.a === 1 ? 'In stock' : v.a === 2 ? 'Made to order · ' + esc(CFG.mtoLead) : 'Sold out') + (/^(14|18|10)K/.test(v.m) ? ' · ' + v.m.slice(0, 3) + ' stamped' : '') + '</span></div>';
    h += '<div class="' + P + 'buy">' + (v.a === 0 ? '<button type="button" class="go" data-a="ask" data-ref="' + esc(v.ref) + '">TELL ME WHEN IT’S BACK</button>' : ic ? '<div class="inb">' + IC.cart + '<span>IN YOUR CART · ' + ic.qty + '</span><button type="button" data-a="cartrm">Remove</button></div>' : '<button type="button" class="go" data-a="mainadd">ADD TO CART</button>') + '<button type="button" class="hr' + (w ? ' on' : '') + (S.pop === p.id ? ' pop' : '') + '" data-a="wish" data-pid="' + esc(p.id) + '" aria-pressed="' + w + '" aria-label="' + (w ? 'Saved — click to remove' : 'Save to wishlist') + '">' + (w ? IC.heartOn : IC.heart) + '</button></div>';
    if (S.saved === p.id) h += '<span class="' + P + 'saved">Saved to your wishlist</span>';
    h += '<div class="' + P + 'lnk">' + '<button type="button" data-a="askopen">Ask a question</button></div>';
    if (S.askOpen) h += '<div class="' + P + 'ask"><p>Real photos, another metal, a bigger run? Ask and a specialist answers the same day.</p><div class="' + P + 'zb"><a class="' + P + 'btn pri" href="tel:' + PHONE_TEL + '">CALL ' + PHONE + '</a><a class="' + P + 'btn" href="sms:' + PHONE_TEL + '?body=' + encodeURIComponent('Question about ' + p.title + ' (style ' + v.ref + ')') + '">TEXT US</a><a class="' + P + 'btn" target="_blank" rel="noopener" href="' + WA + '?text=' + encodeURIComponent('Question about ' + p.title + ' (style ' + v.ref + ')') + '">WHATSAPP</a><a class="' + P + 'btn" href="mailto:' + MAIL + '?subject=' + encodeURIComponent('Question about style ' + v.ref) + '">EMAIL</a></div></div>';
    var sp = p.spec || {}; var stones = uniq([].concat.apply([], p.v.map(function (x) { return x.st || []; }))).map(function (x) { return STONE_LBL[x] ? STONE_LBL[x].replace(' Lab', ' lab-grown diamond').replace('White lab-grown diamond', 'Lab-grown diamond') : x; });
    var rows = [['METAL', metalName(v.m)], ['TOTAL CARAT WEIGHT', +v.c ? fmtCt(v.c) + ' CTW' : null], ['STONES', [stones.join(' · '), (v.sh || []).join(', ')].filter(Boolean).join(' · ')], ['COLOR · CLARITY', q ? q.col + ' · ' + q.clar : null], ['SETTING', p.setting], [p.top === 'Rings' ? 'RING SIZE' : 'LENGTH', v.s ? (p.top === 'Rings' ? 'Size ' : '') + v.s : null], ['CLASP', null], ['BACKING', v.b], ['GOLD WEIGHT', sp.gw ? (sp.gw[0] === sp.gw[1] ? sp.gw[0] : sp.gw[0] + '–' + sp.gw[1]) + ' g' : null], ['CERTIFICATE', v.x ? 'IGI' : null], ['ALSO IN', p.places.slice(1).map(function (x) { return x.join(' › '); }).join(' · ')]];
    rows = rows.map(function (x) { var o = tx['row:' + x[0]]; return [x[0], o != null ? o : x[1]]; });
    h += '<dl class="' + P + 'specs">' + rows.filter(function (x) { return x[1]; }).map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>';
    h += '</section>';
    var leafId = pid2(p.path); var leaf = S.nodes[leafId]; var more = leaf ? leaf.prods.filter(function (x) { return x.id !== p.id; }).slice(0, 4) : [];
    if (more.length < 4 && S.nodes[pid2(p.path.slice(0, 2))]) more = more.concat(S.nodes[pid2(p.path.slice(0, 2))].prods.filter(function (x) { return x.id !== p.id && more.indexOf(x) < 0; })).slice(0, 4);
    var also = more.length ? '<section class="' + P + 'also" aria-label="You may also like"><div class="hd"><span class="ofl">YOU MAY ALSO LIKE</span><a href="' + nodeHash(leafId) + '" data-go="' + nodeHash(leafId) + '">See all ' + esc(leaf ? leaf.label.toLowerCase() : '') + '</a></div><div class="' + P + 'grid also" style="--jwmin:230px">' + more.map(miniCard).join('') + '</div></section>' : '';
    return catbar() + '<main class="' + P + 'pdpw">' + crumbs(p.path, null) + '<div class="' + P + 'pdp">' + h + '</div>' + also + '</main>';
  }

  /* ---------- tree (how it's organised; the owner edits it in Organise mode) ---------- */

  /* ---------- Organise mode (owner only; rule AB) ---------- */
  function pickedIds() { return Object.keys(S.picked).filter(function (k) { return S.picked[k] && S.byId[k]; }); }

  /* ---------- cart ---------- */
  function J() { return window.SJ && window.SJ.J; }
  function addToCart(p, v, n, memo) {
    var j = J(); if (!j) { toast('The cart isn’t ready yet — try again in a second.'); return false; }
    if (S.mode === 'preview') { toast('Design preview — sample pieces can’t be added to a cart.'); return false; } var id = cartId(p, v); var pr = price(p, v); var im = v.im && v.im.length ? p.g[v.im[0]].u : (hero(p) || {}).u || '';
    var lines = j.readX ? j.readX() : j.read(); var ex = lines.find(function (l) { return l.id === id; });
    if (ex) { ex.qty = (Number(ex.qty) || 0) + n; if (memo) ex.memo = true; }
    else lines.push({ id: id, product: 'spc', coll: 'Jewelry', name: p.title, cut: [p.shape, p.setting].filter(Boolean).join(' · '), sku: v.ref, qty: n, price: pr || 0, lineTotal: (pr || 0) * n, ctw: fmtCt(v.c), gold: metalName(v.m), setting: p.setting || '', backing: v.b || '', mto: v.a === 2, lead: v.a === 2 ? 'Made to order · ' + CFG.mtoLead : '', memo: !!memo, unit: p.unit, img: im, jw: 1, size: v.s || '', cert: !!v.x, sample: isSample(p, v) ? 1 : 0, por: pr == null ? 1 : 0 });
    lines.forEach(function (l) { if (l.id === id) l.lineTotal = Number(l.price) * Number(l.qty); });
    if (j.writeX) j.writeX(lines); else j.write(lines);
    try { var a = app(); a && a.setState && a.setState(function (s0) { return { jl: j.read(), jlRev: (s0.jlRev || 0) + 1 }; }); } catch (e) {}
    emit('jw-add', { pid: p.id, ref: v.ref, qty: n, memo: !!memo }); return true;
  }
  function patchCart() {
    var j = J(); if (!j || j.__jw) return; j.__jw = 1; var sub0 = j.sub, lab0 = j.label;
    j.sub = function (l) { if (l && l.jw) return [l.cut, l.ctw ? l.ctw + ' CT total' : '', l.gold, l.size ? (/″/.test(l.size) ? l.size : 'Size ' + l.size) : '', l.backing, l.cert ? 'certified' : '', l.mto ? 'made to order' : '', l.sample ? 'SAMPLE PRICE' : '', l.por ? 'price on request' : ''].filter(Boolean).join(' · '); return sub0.apply(this, arguments); };
    j.label = function (l) { if (l && l.jw) return String(l.name || 'Jewelry').toUpperCase() + (l.ctw ? ' · ' + l.ctw + ' CT TOTAL' : '') + (l.gold ? ' · ' + String(l.gold).toUpperCase() : '') + (l.sample ? ' · SAMPLE PRICE' : ''); return lab0.apply(this, arguments); };
  }
  function fixCart() {
    var sh = document.getElementById('bag-sheet'); if (!sh) return; var j = J(); if (!j) return; var L = (j.readX ? j.readX() : []).filter(function (l) { return l.jw; }); if (!L.length) return;
    [].forEach.call(sh.querySelectorAll('.sjOLine'), function (ln) { var t = ln.textContent || ''; var me = L.find(function (l) { return t.indexOf(l.name) >= 0; }); if (!me) return;
      var w = document.createTreeWalker(ln, NodeFilter.SHOW_TEXT, null), n; while ((n = w.nextNode())) { var v = n.nodeValue, o = v; if (v.indexOf('Catalogue · ') >= 0 || v.indexOf('Jewelry · ') >= 0) v = v.replace(/^(Catalogue|Jewelry) · /, '').replace(/\s*·\s*DEF\s*·\s*VS\+/, ''); if (v === 'Tennis' && me.unit !== 'bracelet') v = me.unit === 'pair' ? 'Earrings' : me.unit.charAt(0).toUpperCase() + me.unit.slice(1); if (me.por && /^\s*\$0(\.00)?\s*$/.test(v)) v = 'Price on request'; if (v !== o) n.nodeValue = v; } });
  }
  setInterval(function () { try { patchCart(); fixCart(); renameTab(); keepAttached(); } catch (e) {} }, 700);

  /* the shell can re-create its DOM (and head): keep our styles, observer and menus attached */
  var moBody = null;
  function keepAttached() {
    if (!S.booted) return;
    if (!document.getElementById(P + 'css')) (document.head || document.documentElement).appendChild(css);
    if (moBody !== document.body) { moBody = document.body; try { mo.disconnect(); mo.observe(document.body, { childList: true, subtree: true }); } catch (e) {} }
    if (S.cat && S.P.length) { if (!document.getElementById(P + 'mega')) buildMega(); if (!document.getElementById(P + 'gmega')) buildGemMenu(); }
    if (PREVIEW && !document.getElementById(P + 'chip')) { var ch = document.createElement('div'); ch.id = P + 'chip'; ch.className = P + 'chip'; ch.textContent = 'Design preview — sample pieces'; document.body.appendChild(ch); }
  }
  /* ---------- events ---------- */
  function toggleType(id) {
    var T = (S.f.type || []).slice(); var i = T.indexOf(id);
    if (i >= 0) T.splice(i, 1);
    else { var par = T.filter(function (t) { return id.indexOf(t + '/') === 0; })[0];
      if (par) { T.splice(T.indexOf(par), 1); var pn = S.nodes[par]; pn.kids.forEach(function (k) { if (k !== id && id.indexOf(k + '/') !== 0) T.push(k); }); }   // un-ticking one child of a ticked parent
      else { T = T.filter(function (t) { return t.indexOf(id + '/') !== 0; }); T.push(id); }                                                         // ticking a parent ticks all its children
    }
    S.f.type = T; S.shown = CFG.page; S.pg = 0;
  }
  function onClick(e) {
    var t = e.target.closest('[data-go],[data-a]'); var pg = document.getElementById(P + 'page');
    if (!t || !pg.contains(t)) { if (e.target.closest('.' + P + 'main[data-zoom] img')) openLb(); if (S.pick && !e.target.closest('.' + P + 'pick')) { S.pick = null; render(); } return; }
    if (e.target.closest('[data-stop]') && !(t.closest('[data-stop]'))) return;
    if (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA') return;
    var g = t.getAttribute('data-go'); if (g) { if (e.target.closest('[data-stop]')) return; e.preventDefault(); go(g); return; }
    var a = t.getAttribute('data-a'); var v = S.view || {}; var p = v.pid ? S.byId[v.pid] : null;
    e.preventDefault();
    if (a === 'retry') { S.err = null; return load(true); }
    if (a === 'todiamonds') { try { var a2 = app(); history.replaceState(null, '', location.pathname + location.search); document.documentElement.classList.remove('sjJW_sub'); S.view = null; a2 && a2.setTab && a2.setTab('diamonds'); window.scrollTo(0, 0); } catch (x) {} return; }
    if (a === 'offers') { go('#jw-home'); setTimeout(function () { var hb = document.getElementById('sjHub'); if (hb) hb.scrollIntoView({ block: 'start' }); }, 300); return; }
    if (a === 'ftog') { var k2 = t.getAttribute('data-k'), v2 = t.getAttribute('data-v'); var c = S.f[k2] || []; S.f[k2] = c.indexOf(v2) >= 0 ? c.filter(function (x) { return x !== v2; }) : c.concat([v2]); S.shown = CFG.page; S.pg = 0; render(); return; }
    if (a === 'shape') { var s = t.getAttribute('data-v'); var ix = S.shx.items.map(function (x) { return x.s; }).indexOf(s); if (ix >= 0) removeShape(ix); else S.shx.items.push({ s: s, c: 'or' }); S.shown = CFG.page; S.pg = 0; render(); return; }
    if (a === 'unshape') { removeShape(+t.getAttribute('data-i')); render(); return; }

    if (a === 'untype') { S.f.type = (S.f.type || []).filter(function (x) { return x !== t.getAttribute('data-n'); }); render(); return; }
    if (a === 'unct') { S.f.cmin = S.f.cmax = null; render(); return; }
    if (a === 'unpr') { S.f.pmin = S.f.pmax = null; render(); return; }
    if (a === 'funset') { var k3 = t.getAttribute('data-k'); S.f[k3] = (S.f[k3] || []).filter(function (x) { return x !== t.getAttribute('data-v'); }); render(); return; }
    if (a === 'fclear') { S.f = {}; S.shx = { mode: 'inc', items: [] }; render(); return; }
    if (a === 'panel') { S.panel = !S.panel; LS(P + 'panel', S.panel ? '1' : '0'); render(); return; }
    if (a === 'cols') { S.cols = +t.getAttribute('data-v'); LS(P + 'cols', String(S.cols)); render(); return; }
    if (a === 'sheet') { S.sheet = true; render(); return; }
    if (a === 'sheetx') { S.sheet = false; render(); return; }
    if (a === 'more') { S.shown += CFG.page; render(); return; }
    if (a === 'gi') { S.gi = +t.getAttribute('data-i'); render(); return; }
    if (a === 'lb') { openLb(); return; }
    if (a === 'mc' && p) { S.sel.mc = t.getAttribute('data-v'); S.sel.ref = null; S.gi = null; render(); return; }
    if (a === 'band' && p) { S.sel.k = +t.getAttribute('data-v'); if (!S.sel.mc) S.sel.mc = pdpState(p, v).mc; S.sel.ref = null; S.gi = null; render(); return; }
    if (a === 'pq') { var rf = t.getAttribute('data-ref'); S.qty[rf] = Math.max(1, (S.qty[rf] || 1) + (+t.getAttribute('data-d'))); S.sel.ref = rf; S.gi = null; render(); return; }
    if ((a === 'add' || a === 'ask') && p) { var rf2 = t.getAttribute('data-ref'); var pc = p.v.filter(function (x) { return x.ref === rf2; })[0]; if (a === 'ask') { S.askOpen = true; S.sel.ref = rf2; render(); var ta = document.querySelector('#' + P + 'page textarea'); if (ta) { ta.value = 'Please tell me when this is back: ' + p.title + ', ' + fmtCt(pc.c) + ' ct, ' + metalName(pc.m) + '.'; ta.focus(); } return; } if (addToCart(p, pc, S.qty[rf2] || 1)) { S.sel.ref = rf2; toast('Added ' + (S.qty[rf2] || 1) + ' × ' + p.title + (+pc.c ? ' · ' + fmtCt(pc.c) + ' ct' : '') + ' · ' + metalName(pc.m) + ' to your cart.'); render(); } return; }
    if (a === 'askopen') { S.askOpen = !S.askOpen; render(); return; }
    if (a === 'back') { if (history.length > 1) history.back(); else go('#jw-home'); return; }

    if (a === 'offer') { var oid = t.getAttribute('data-id'); document.documentElement.classList.remove('sjJW_sub'); S.view = null; setTimeout(function () { location.hash = '#/offer/' + oid; }, 30); return; }
    if (a === 'tilego' || a === 'subtile') { var tn = t.getAttribute('data-n'); if (S.tileAnim) return; S.tileAnim = tn; render(); setTimeout(function () { S.tileAnim = null; if (a === 'tilego') go(nodeHash(tn)); else { toggleType(tn); render(); } }, 430); return; }
    if (a === 'navdd') { e.stopPropagation(); var nd0 = t.getAttribute('data-n'); S.navOpen = S.navOpen === nd0 ? null : nd0; render(); return; }
    if (a === 'instock') { S.vw = 'stock'; S.navOpen = null; go(nodeHash(t.getAttribute('data-n'))); return; }
    if (a === 'unvw') { S.vw = 'all'; render(); return; }
    if (a === 'selall') { var shown0 = [].map.call(document.querySelectorAll('#' + P + 'page .' + P + 'grid .' + P + 'card[data-pid]'), function (c) { return c.getAttribute('data-pid'); }); var all0 = shown0.every(function (id) { return S.picked[id]; }); shown0.forEach(function (id) { S.picked[id] = !all0; }); render(); return; }
    if (a === 'cartrm' && p) { var cv = pdpState(p, v).cur; var j0 = J(); if (j0) { j0.writeX(j0.readX().filter(function (l) { return l.id !== cartId(p, cv); })); try { var a1 = app(); a1 && a1.setState && a1.setState(function (s0) { return { jl: j0.read(), jlRev: (s0.jlRev || 0) + 1 }; }); } catch (x) {} } S.lastHtml = null; render(); return; }
    if (a === 'cm') { S.cm[t.getAttribute('data-pid')] = t.getAttribute('data-v'); render(); return; }
    if (a === 'wish') { var wid = t.getAttribute('data-pid'); var on = !isWish(wid); toggleWish([wid], on); S.pop = on ? wid : null; S.saved = on ? wid : null; clearTimeout(S.savedT); if (on) S.savedT = setTimeout(function () { S.saved = null; S.pop = null; render(); }, 3000); if (!p) toast(on ? 'Saved to your wishlist.' : 'Removed from your wishlist.'); S.lastHtml = null; render(); return; }
    if (a === 'qadd') { var qp = S.byId[t.getAttribute('data-pid')]; var qc = cardPick(qp); if (qc.best && qc.best.a !== 0 && addToCart(qp, qc.best, 1)) toast('Added 1 × ' + qp.title + (+qc.best.c ? ' · ' + fmtCt(qc.best.c) + ' CTW' : '') + ' · ' + metalName(qc.best.m) + ' to your cart.'); return; }
    if (a === 'bulkwish' || a === 'bulkcart') { var bids = pickedIds(); if (!bids.length) return; if (a === 'bulkwish') { toggleWish(bids, true); toast(bids.length + ' saved to your wishlist.'); } else { var nadd = 0, nskip = 0; bids.forEach(function (id) { var bp = S.byId[id], bc = cardPick(bp); if (bc.best && bc.best.a !== 0 && addToCart(bp, bc.best, 1)) nadd++; else nskip++; }); toast(nadd + ' added to your cart' + (nskip ? ' · ' + nskip + ' sold out, skipped' : '') + '.'); } S.lastHtml = null; render(); return; }
    if (a === 'pg') { S.pg = Math.max(0, (S.pg || 0) + (+t.getAttribute('data-d'))); render(); var gtop = document.querySelector('#' + P + 'page .' + P + 'tb'); if (gtop) window.scrollTo(0, gtop.getBoundingClientRect().top + window.pageYOffset - 120); return; }
    if (a === 'pickpc' && p) { S.sel.ref = t.getAttribute('data-ref'); S.gi = null; render(); return; }
    if (a === 'mainadd' && p) { var mcur = pdpState(p, v).cur; if (mcur && mcur.a !== 0 && addToCart(p, mcur, S.qty[mcur.ref] || 1)) toast('Added ' + (S.qty[mcur.ref] || 1) + ' × ' + p.title + (+mcur.c ? ' · ' + fmtCt(mcur.c) + ' CTW' : '') + ' · ' + metalName(mcur.m) + ' to your cart.'); return; }
  }

  function removeShape(i) { var it = S.shx.items; var gone = it.splice(i, 1)[0]; if (i === 0 && it.length) it[0].c = 'or'; else if (gone && it[i] && gone.c === 'or') it[i].c = 'or'; if (!it.length) S.shx.mode = 'inc'; }
  function setRange(a, raw, lo, hi) {
    var key = a.charAt(0) === 'c' ? 'c' : 'p', w = a.slice(1); var n = parseFloat(String(raw).replace(/[^0-9.]/g, ''));
    var f = key === 'c' ? ['cmin', 'cmax'] : ['pmin', 'pmax']; var cur = [S.f[f[0]] != null ? S.f[f[0]] : lo, S.f[f[1]] != null ? S.f[f[1]] : hi];
    if (!isNaN(n)) cur[w === 'min' ? 0 : 1] = Math.min(hi, Math.max(lo, n)); if (cur[0] > cur[1]) { if (w === 'max') cur[0] = cur[1]; else cur[1] = cur[0]; }
    S.f[f[0]] = cur[0] <= lo ? null : cur[0]; S.f[f[1]] = cur[1] >= hi ? null : cur[1]; S.shown = CFG.page; S.pg = 0;
  }
  /* her slider: drag the star handles; live while dragging, applied on release */
  function onDrag(e) {
    var hd = e.target.closest && e.target.closest('[data-drag]'); if (!hd) return; e.preventDefault();
    var box = hd.closest('.' + P + 'rng'), tr = hd.parentElement, lo = +box.getAttribute('data-lo'), hi = +box.getAttribute('data-hi'), a = hd.getAttribute('data-drag'), kind = a.charAt(0);
    var inp = box.querySelector('[data-a=' + a + ']'), fl = box.querySelector('.fl'), other = box.querySelector('[data-drag=' + kind + (a.slice(1) === 'min' ? 'max' : 'min') + ']');
    var val = null;
    var move = function (ev) { var r = tr.getBoundingClientRect(); var pc = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)); var ov = parseFloat(other.style.left) / 100; if (a.slice(1) === 'min') pc = Math.min(pc, ov); else pc = Math.max(pc, ov); val = lo + pc * (hi - lo); val = kind === 'c' ? Math.round(val * 100) / 100 : Math.round(val / 5) * 5; hd.style.left = (pc * 100) + '%'; if (a.slice(1) === 'min') fl.style.left = (pc * 100) + '%'; else fl.style.right = (100 - pc * 100) + '%'; inp.value = kind === 'c' ? val.toFixed(2) : val.toLocaleString('en-US'); };
    var up = function () { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); if (val != null) { setRange(a, val, lo, hi); render(); } };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); move(e);
  }
  function onDragKey(e) { var hd = e.target.closest && e.target.closest('[data-drag]'); if (!hd || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; e.preventDefault(); var box = hd.closest('.' + P + 'rng'), lo = +box.getAttribute('data-lo'), hi = +box.getAttribute('data-hi'), a = hd.getAttribute('data-drag'); var inp = box.querySelector('[data-a=' + a + ']'); var cur = parseFloat(String(inp.value).replace(/[^0-9.]/g, '')); var step = (hi - lo) / 40; setRange(a, cur + (e.key === 'ArrowRight' ? step : -step), lo, hi); render(); var nh = document.querySelector('#' + P + 'page [data-drag=' + a + ']'); if (nh) nh.focus(); }
  function onChange(e) {
    var t = e.target; var a = t.getAttribute('data-a');
    if (t.getAttribute('data-fk')) { var k = t.getAttribute('data-fk'); var c = S.f[k] || []; S.f[k] = t.checked ? c.concat([t.value]) : c.filter(function (x) { return x !== t.value; }); S.shown = CFG.page; S.pg = 0; render(); return; }
    if (a === 'type') { toggleType(t.getAttribute('data-n')); render(); return; }
    if (a === 'sort') { S.sort = t.value; render(); return; }
    if (a === 'shmode') { S.shx.mode = t.value; render(); return; }
    if (a === 'conn') { S.shx.items[+t.getAttribute('data-i')].c = t.value; render(); return; }
    if (a === 'selall') { var pg0 = document.querySelectorAll('#' + P + 'page .' + P + 'grid [data-a=pick]'); [].forEach.call(pg0, function (i) { S.picked[i.getAttribute('data-pid')] = t.checked; }); render(); return; }
    if (a === 'per') { S.per = t.value === 'all' ? 'all' : +t.value; S.pg = 0; render(); return; }
    if (a === 'rcmin') a = 'cmin'; if (a === 'rcmax') a = 'cmax'; if (a === 'rpmin') a = 'pmin'; if (a === 'rpmax') a = 'pmax';
    if (/^[cp](min|max)$/.test(a)) { setRange(a, t.value, +t.getAttribute('data-lo'), +t.getAttribute('data-hi')); render(); return; }
    if (a === 'pick') { S.picked[t.getAttribute('data-pid')] = t.checked; render(); return; }
  }
  function onInput(e) {
    var t = e.target, a = t.getAttribute('data-a');
    if (/^r[cp](min|max)$/.test(a)) { var box = t.closest('.' + P + 'rng'); var nb = box.querySelector('[data-a=' + a.slice(1) + ']'); if (nb) nb.value = t.value; return; }
    if (a === 'pickq') { if (S.pick) S.pick.q = t.value; var q = t.value.toLowerCase(); t.parentNode.querySelectorAll('[data-a=pickgo]').forEach(function (b) { b.hidden = !!q && b.getAttribute('data-t').indexOf(q) < 0; }); }
  }
  function onKey(e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role=link][data-go]')) { e.preventDefault(); go(e.target.getAttribute('data-go')); } }
  function onZoom(e) {
    var m = e.target.closest && e.target.closest('.' + P + 'main[data-zoom]'); var img = m && m.querySelector('img');
    document.querySelectorAll('.' + P + 'main[data-zoom] img').forEach(function (i) { if (i !== img || e.type === 'mouseleave') { i.style.transform = ''; } });
    if (!img || e.type !== 'mousemove' || !matchMedia('(hover:hover)').matches) return; var r = m.getBoundingClientRect(); img.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%'; img.style.transform = 'scale(2)';
  }
  function openLb() { var img = document.querySelector('.' + P + 'main img'); if (!img) return; var d = document.createElement('div'); d.id = P + 'lb'; d.setAttribute('data-polskip', ''); d.innerHTML = '<img alt="" src="' + esc(img.getAttribute('src')) + '"><button type="button" aria-label="Close">×</button>'; d.addEventListener('click', function () { d.remove(); }); document.body.appendChild(d); }
  var MEDIA_OK = { 'image/jpeg': 15, 'image/png': 15, 'image/webp': 15, 'image/avif': 15, 'video/mp4': 200, 'video/quicktime': 200, 'video/webm': 200 };
  var tt = null; function toast(msg) { var d = document.getElementById(P + 'toast'); if (!d) { d = document.createElement('div'); d.id = P + 'toast'; d.setAttribute('data-polskip', ''); d.className = P + 'toast'; d.setAttribute('role', 'status'); document.body.appendChild(d); } var m0 = /^Added (.*) to your cart\.$/.exec(msg); if (m0) { d.innerHTML = '<span><b>ADDED</b>' + esc(m0[1]) + '</span><button type="button">View cart</button>'; d.querySelector('button').onclick = function () { try { app().openBag(); } catch (x) {} d.remove(); }; } else d.textContent = msg; clearTimeout(tt); tt = setTimeout(function () { d.remove(); }, 3200); }

  var moT = null; var mo = new MutationObserver(function () { if (moT) return; moT = setTimeout(function () { moT = null; renameTab(); var a = app(); var onTab = a && a.state && a.state.tab === 'jewelry'; if (onTab && S.cat) { if (!S.view) S.view = parse() || { v: 'home' }; var pg = document.getElementById(P + 'page'); if (!pg || pg.parentNode !== host()) { S.lastHtml = null; render(); } } }, 120); });

  function boot() { var n = 0; (function w() { var a = app(); if (a && a.setTab && a.state && document.getElementById('tab-jewelry')) { patchCart(); return boot2(); } if (++n < 300) setTimeout(w, 100); })(); }
  function boot2() {
    if (!document.getElementById(P + 'css')) (document.head || document.documentElement).appendChild(css);
    if (!/^#jw-/.test(location.hash || '') && /^#jw-/.test(INIT_HASH)) { try { history.replaceState(null, '', INIT_HASH); } catch (e) {} }
    S.booted = 1; renameTab(); patchCart();
    if (PREVIEW && !document.getElementById(P + 'chip')) { var ch = document.createElement('div'); ch.id = P + 'chip'; ch.className = P + 'chip'; ch.textContent = 'Design preview — sample pieces'; document.body.appendChild(ch); }
    try { mo.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    if (CFG.defaultLanding && (!location.hash || /^#jw-/.test(location.hash))) { if (!location.hash) try { history.replaceState(null, '', '#jw-home'); } catch (e) {} var n = 0; var tour = setInterval(function () { try { var a = app(); a && a.endTour && a.endTour(false); } catch (e) {} if (++n > 30) clearInterval(tour); }, 200); }
    if (/^#jw-/.test(location.hash || '')) { var n2 = 0; var tour = setInterval(function () { try { var a = app(); a && a.endTour && a.endTour(false); } catch (e) {} if (++n2 > 15) clearInterval(tour); }, 200); }
    load(); route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
  window.SJ_JW = { open: function (h) { go(h || '#jw-home'); }, load: load, state: S, cfg: CFG, price: price, _classify: classify, _rowProduct: rowProduct, addToCart: addToCart, showMenu: showMenu, shapeEval: shapeEval, shSummary: shSummary, _render: render, _index: index };
})();


} catch (e) { (window.__sjModErr = window.__sjModErr || []).push('jewelry-v1: ' + (e && e.message)); }
