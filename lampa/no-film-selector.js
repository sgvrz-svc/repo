(function () {

function play() {
  setTimeout(function () {Lampa.Keypad.listener.send('keydown', { code: 0, enabled: false, event: {} });}, 0);
  setTimeout(function () {
    var item = document.querySelector('.selector.focus') || document.querySelector('.focus');
    if (item) item.click();
  }, 200);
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
