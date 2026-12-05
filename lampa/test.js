(function () {
    'use strict';

    Lampa.Listener.follow('full', function (e) {
        if (e.type !== 'complite' || !e.object) return;

        var root = e.object.activity.render();
        var play = root.find('.button--play').first();
        
        play.off('hover:enter').on('hover:enter', function (event) {
            if (event) event.preventDefault();

            var torrent = root.find('.view--torrent').first();

            if (torrent.length) {
                torrent.trigger('hover:enter', [{}]);
            }
        });
    });
})();