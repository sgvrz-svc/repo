(function () {
  function play() {
    // 1. Гасим встроенный автозапуск Lampa, чтобы файл не открылся дважды
    Lampa.Keypad.listener.send('keydown', { code: 0, enabled: false, event: {} });

    // 2. Даём списку поставить фокус на файл, затем эмулируем нажатие OK (Enter = код 13)
    setTimeout(function () {
      Lampa.Keypad.listener.send('keydown', { code: 13, enabled: true, event: {} });
    }, 300);
  }

  function init() {
    var opened = false;
    var played = false;

    Lampa.Listener.follow('torrent_file', function (e) {
      if (e.type == 'list_close') {
        opened = false;
        played = false;
        return;
      }
      if (e.type == 'list_open') opened = true;

      if (opened && !played && (e.type == 'list_open' || e.type == 'render') && e.items && e.items.length == 1) {
        played = true;
        play();
      }
    });
  }

  if (window.appready) init();
  else Lampa.Listener.follow('app', function (e) {
    if (e.type == 'ready') init();
  });
})();
