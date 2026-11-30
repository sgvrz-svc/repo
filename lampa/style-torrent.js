(function () {
  // Apple HIG system colors (dark mode)
  var APPLE = {
    red: '#FF3B30',
    orange: '#FF9500',
    yellow: '#FFCC00',
    green: '#34C759',
    blue: '#007AFF',
    white: '#EBEBF5'
  };

  // Thresholds
  var TH = {
    seeds: { danger_below: 5, good_from: 10, top_from: 20 },
    bitrate: { warn_from: 50, orange_from: 75, danger_from: 100 },
    size: { mid_from_gb: 50, high_from_gb: 100, top_from_gb: 200 },
    peers: { high_from: 10 }
  };

  function paint(el, hex, bg) {
    var rgb = [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }).join(',');
    [['color', hex], ['-webkit-text-fill-color', hex], ['background-color', 'rgba(' + rgb + ',' + bg + ')'],
     ['border', '.1em solid ' + hex], ['border-radius', '.5em'], ['padding', '.15em .45em'], ['font-weight', '700']
    ].forEach(function (p) { el.style.setProperty(p[0], p[1], 'important'); });
  }

  function num(el) {
    var m = (el.textContent || '').replace(',', '.').match(/[\d.]+/);
    return m ? parseFloat(m[0]) : null;
  }

  function gb(el) {
    var m = (el.textContent || '').replace(',', '.').match(/([\d.]+)\s*(tb|gb|mb|тб|гб|мб)/i);
    if (!m) return null;
    var u = m[2].toLowerCase(), n = parseFloat(m[1]);
    return /t|т/.test(u) ? n * 1024 : /g|г/.test(u) ? n : n / 1024;
  }

  function run(root) {
    (root || document).querySelectorAll('.torrent-item__seeds, .torrent-item__grabs, .torrent-item__bitrate, .torrent-item__size').forEach(function (box) {
      var cls = box.className, el = box, v;

      if (!/__size/.test(cls)) {
        el = box.querySelector('span');
        if (!el) return;
        // убрать подпись («Раздают», «Качают»...)
        Array.prototype.slice.call(box.childNodes).forEach(function (n) {
          if (n.nodeType === 3 && n.textContent.trim()) box.removeChild(n);
        });
      }

      v = /__size/.test(cls) ? gb(el) : num(el);
      if (v === null) return;

      if (/__seeds/.test(cls)) {
        paint(el, v < TH.seeds.danger_below ? APPLE.red : v >= TH.seeds.top_from ? APPLE.green :
          v >= TH.seeds.good_from ? APPLE.yellow : APPLE.orange, 0.14);
      } else if (/__grabs/.test(cls)) {
        paint(el, APPLE.blue, v > TH.peers.high_from ? 0.16 : 0.1);
      } else if (/__bitrate/.test(cls)) {
        paint(el, v > TH.bitrate.danger_from ? APPLE.red : v >= TH.bitrate.orange_from ? APPLE.orange :
          v >= TH.bitrate.warn_from ? APPLE.yellow : APPLE.green, 0.14);
      } else {
        paint(el, v > TH.size.top_from_gb ? APPLE.red : v >= TH.size.high_from_gb ? APPLE.orange :
          v >= TH.size.mid_from_gb ? APPLE.yellow : APPLE.green, 0.14);
      }
    });
  }

  function start() {
    Lampa.Listener.follow('torrent', function (e) {
      if (e.type !== 'render') return;
      var n = e.item || e.element;
      run(n && (n[0] || n));
    });
  }

  if (window.appready) start();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
})();