/* Jewelry pages: same "fewer boxes" treatment as polish-boxes.js. Offer and product cards lose their outlines;
   the design-preview chip moves to the right so it never covers the help button on phones.
   The page rebuilds its document after load, so the style is re-attached whenever it goes missing. */
(function () {
  if (window.__sjJwBoxes) return; window.__sjJwBoxes = 1;
  var css = 'a.sjJW_of{border:0!important;background:#f6f4f8!important;box-shadow:none!important}' +
    'div.sjJW_card{border:0!important;box-shadow:none!important}' +
    'div.sjJW_chip{left:auto!important;right:12px!important}';
  var ensure = function () {
    var d = document; if (!d.head || d.getElementById('sj-jw-boxes')) return;
    var s = d.createElement('style'); s.id = 'sj-jw-boxes'; s.textContent = css; d.head.appendChild(s);
  };
  ensure(); setInterval(ensure, 700);
})();
