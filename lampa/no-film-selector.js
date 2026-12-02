(function () {

function play() {
  setTimeout(function () {
    var item = document.querySelector('.selector.focus') || document.querySelector('.focus');
    if (item) item.click();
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
