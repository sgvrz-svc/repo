(function () {
  var MIN_SEEDS = 5;
  var BAD_WORDS = ['TSRip', 'TS-Rip', 'CAMRip', 'CAM-Rip']; // без учёта регистра
  var timer;

  function isBad(node) {
    var seeds = node.querySelector('.torrent-item__seeds');
    var m = seeds && seeds.textContent.match(/\d+/);
    if (m && parseInt(m[0], 10) < MIN_SEEDS) return true;

    var title = node.querySelector('.torrent-item__title, .torrent-item__name') || node;
    var text = title.textContent.toLowerCase();

    return BAD_WORDS.some(function (word) {
      return text.indexOf(word.toLowerCase()) !== -1;
    });
  }

  // Пересобираем коллекцию контроллера, чтобы удалённые элементы не оставались кликабельными
  function rebuild() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var c = Lampa.Controller.enabled();
      if (c && c.name) Lampa.Controller.toggle(c.name);
    }, 30);
  }

  function process(root) {
    if (root.nodeType !== 1) return;

    var items = [].slice.call(root.querySelectorAll('.torrent-item'));
    if (root.classList.contains('torrent-item')) items.push(root);

    var removed = false;

    items.forEach(function (node) {
      if (!node.parentNode || !isBad(node)) return;
      node.classList.remove('selector', 'focus');
      node.parentNode.removeChild(node);
      removed = true;
    });

    if (removed) rebuild();
  }

  function start() {
    process(document.body);

    new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(process);
      });
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (window.appready) start();
  else Lampa.Listener.follow('app', function (e) {
    if (e.type == 'ready') start();
  });
})();