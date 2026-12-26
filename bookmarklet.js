// Runs on a musescore.com score page, in the user's own browser session.
// It scrolls the site's viewer so every page gets loaded, then shows the
// pages in a print-ready overlay. index.html turns this file into the
// bookmarklet, so it has to stay a single self-contained function call.
(async function () {
  var ID = 'mspdf-overlay';
  if (document.getElementById(ID)) return;

  var PAGE_RE = /score_\d+\.(svg|png)/;
  var sleep = function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  };
  var pageImg = function (root) {
    return Array.prototype.find.call(root.querySelectorAll('img'), function (img) {
      return PAGE_RE.test(img.currentSrc || img.src);
    });
  };
  var el = function (tag, props) {
    return Object.assign(document.createElement(tag), props);
  };

  var first = pageImg(document);
  if (!first) {
    alert('No score pages found. Open a score on musescore.com, wait for it to load, then run this again.');
    return;
  }

  // The viewer holds one sibling element per page; only pages near the
  // viewport have their image loaded.
  var sameKind = function (node) {
    return Array.prototype.filter.call(node.parentElement.children, function (c) {
      return c.tagName === node.tagName && c.className === node.className;
    });
  };
  var pages = [first.parentElement];
  var scroller = document.getElementById('jmuse-scroller-component');
  for (var node = first; node.parentElement; node = node.parentElement) {
    var siblings = sameKind(node);
    if (scroller ? node.parentElement === scroller : siblings.length > 1 && node !== first) {
      pages = siblings;
      break;
    }
  }

  var status = el('div', { textContent: 'Loading pages...' });
  status.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;' +
    'background:#111;color:#fff;padding:8px 14px;border-radius:6px;font:14px system-ui,sans-serif';
  document.body.appendChild(status);

  var sources = [];
  var failed = 0;
  for (var i = 0; i < pages.length; i++) {
    status.textContent = 'Loading page ' + (i + 1) + ' of ' + pages.length + '...';
    pages[i].scrollIntoView({ block: 'center' });
    var src = null;
    for (var tries = 0; tries < 100 && !src; tries++) {
      var img = pageImg(pages[i]);
      if (img && img.complete) src = img.currentSrc || img.src;
      else await sleep(100);
    }
    if (src) sources.push(src);
    else failed++;
  }
  pages[0].scrollIntoView({ block: 'start' });
  status.remove();

  var css =
    '#' + ID + '{position:fixed;inset:0;z-index:2147483647;overflow:auto;background:#fff;color:#111;font:15px system-ui,sans-serif}' +
    '#' + ID + ' .mspdf-bar{position:sticky;top:0;display:flex;gap:8px;align-items:center;padding:10px 12px;background:#111;color:#fff}' +
    '#' + ID + ' .mspdf-bar span{flex:1}' +
    '#' + ID + ' button{font:inherit;padding:8px 14px;border:0;border-radius:6px;background:#fff;color:#111;cursor:pointer}' +
    '#' + ID + ' img{display:block;width:100%;max-width:900px;margin:0 auto 12px;box-shadow:0 0 0 1px #ddd}' +
    '@media print{' +
    '@page{margin:0}' +
    'html,body{height:auto!important;overflow:visible!important;margin:0!important;background:#fff!important}' +
    'body>*:not(#' + ID + '){display:none!important}' +
    '#' + ID + '{position:static!important;overflow:visible!important}' +
    '#' + ID + ' .mspdf-bar{display:none!important}' +
    '#' + ID + ' img{max-width:none;width:100%;height:99vh;object-fit:contain;margin:0;box-shadow:none;break-after:page;page-break-after:always}' +
    '#' + ID + ' img:last-of-type{break-after:auto;page-break-after:auto}' +
    '}';

  var overlay = el('div', { id: ID });
  var removeStyle;
  try {
    // Constructed stylesheets are not blocked by a strict style-src policy.
    var sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
    removeStyle = function () {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(function (s) { return s !== sheet; });
    };
  } catch (e) {
    var style = el('style', { textContent: css });
    document.head.appendChild(style);
    removeStyle = function () { style.remove(); };
  }

  var bar = el('div', { className: 'mspdf-bar' });
  var label = sources.length + (sources.length === 1 ? ' page' : ' pages');
  if (failed) label += ' (' + failed + ' failed to load, close and retry)';
  var printButton = el('button', { textContent: 'Print / Save as PDF' });
  var closeButton = el('button', { textContent: 'Close' });
  printButton.onclick = function () { window.print(); };
  closeButton.onclick = function () { overlay.remove(); removeStyle(); };
  bar.append(el('span', { textContent: label }), printButton, closeButton);
  overlay.appendChild(bar);
  sources.forEach(function (src, n) {
    overlay.appendChild(el('img', { src: src, alt: 'Page ' + (n + 1) }));
  });
  document.body.appendChild(overlay);
})();
