
(function () {
    'use strict';

    Lampa.Listener.follow('full', function (e) {
        if (e.type !== 'complite' || !e.object) return;

        var root = e.object.activity.render();
        var play = root.find('.button--play').first();
        var torrent = root.find('.view--torrent').first();

        if (!play.length || !torrent.length) return;

        torrent.detach()
            .removeClass('hide')
            .addClass('selector');

        play.replaceWith(torrent);
    });
})();
