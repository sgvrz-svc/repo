(function () {
    'use strict';

    if (window.torrent_autoplay_plugin) return;
    window.torrent_autoplay_plugin = true;

    var DELAY = 600;          // мс: ждём, пока список файлов полностью отрисуется
    var SELECTOR = '.torrent-file'; // карточка файла в списке торрента
    var timer = null;

    function playerBusy() {
        try {
            return Lampa.Player && Lampa.Player.opened && Lampa.Player.opened();
        } catch (e) {
            return false;
        }
    }

    function check() {
        timer = null;

        if (playerBusy()) return;

        var items = $(SELECTOR);

        // автозапуск только если файл ровно один
        if (items.length !== 1) return;

        var item = items.eq(0);

        // не запускать повторно один и тот же элемент (например, после выхода из плеера)
        if (item.data('autoplayed')) return;
        item.data('autoplayed', true);

        try {
            item.trigger('hover:enter');
        } catch (e) {
            item.click();
        }
    }

    function schedule() {
        if (timer) clearTimeout(timer);
        timer = setTimeout(check, DELAY);
    }

    function start() {
        var observer = new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
                var added = mutations[i].addedNodes;
                for (var j = 0; j < added.length; j++) {
                    var node = added[j];
                    if (node.nodeType !== 1) continue;
                    if ($(node).is(SELECTOR) || $(node).find(SELECTOR).length) {
                        schedule();
                        return;
                    }
                }
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }

    if (window.appready) start();
    else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();