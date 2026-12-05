(function () {
  'use strict';

  Lampa.Listener.follow('full', function (e) {
    if (e.type !== 'complite' || !e.object || !e.object.activity) return;

    var root = e.object.activity.render();
    var play = root.find('.button--play').first();
    var torrent = root.find('.buttons--container > .view--torrent').first();

    if (!play.length || !torrent.length) return;

    play.off('hover:enter').on('hover:enter', function (event) {
      if (event && event.preventDefault) event.preventDefault();
      torrent.trigger('hover:enter', [{}]);
    });
  });
})();
