(function () {
    'use strict';

    var DEBUG = true; // выключите, когда заработает

    function press_enter() {
        Lampa.Keypad.listener.send('keydown', { code: 13, enabled: true, event: {} });
    }

    function init() {
        var done = false;

        Lampa.Listener.follow('torrent_file', function (e) {
            if (DEBUG) console.log('[torrent_autoplay]', e.type, e);

            if (e.type == 'list_close') {
                done = false;
                return;
            }

            if (e.type == 'list_open' || e.type == 'render') {
                var count = e.items ? e.items.length : (e.files ? e.files.length : $('.torrent-file').length);

                if (count == 1 && !done) {
                    done = true;
                    setTimeout(press_enter, 300);
                }
            }
        });
    }

    if (window.appready) init();
    else Lampa.Listener.follow('app', function (e) {
        if (e.type == 'ready') init();
    });
})();