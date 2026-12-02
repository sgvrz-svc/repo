(function () {
  function stop() {
    setTimeout(function () {
      Lampa.Keypad.listener.send('keydown', { code: 13, enabled: true, event: {} });
      Lampa.Keypad.listener.send('keyup', { code: 13, enabled: true, event: {} });
    }, 0);
  }

  function init() {
    var opened = false;

    Lampa.Listener.follow('torrent_file', function (e) {
      if (e.type == 'list_close') {
        opened = false;
        return;
      }
      if (e.type == 'list_open') opened = true;

      if (opened && (e.type == 'list_open' || e.type == 'render') && e.items && e.items.length == 1) {
        stop();
      }
    });
  }

  if (window.appready) init();
  else Lampa.Listener.follow('app', function (e) {
    if (e.type == 'ready') init();
  });
})();