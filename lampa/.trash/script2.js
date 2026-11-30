(function () {
    'use strict';

    var WATCH_SEL = '.view--online, .button--play'; // «Смотреть»
    var TORRENT_SEL = '.view--torrent';             // «Торренты»

    function apply(render) {
        var torrent = render.find(TORRENT_SEL).first();
        if (!torrent.length) return;

        var watch = render.find(WATCH_SEL);
        if (watch.length) {
            // торренты встают на место первой кнопки «Смотреть»
            torrent.detach().insertBefore(watch.first());
            watch.remove(); // удаляем из DOM, а не прячем
        }

        // чтобы удалённые кнопки не оставались «призраками» в контроллере
        try {
            Lampa.Controller.collectionSet(render);
            Lampa.Controller.collectionFocus(torrent[0], render);
        } catch (e) {}
    }

    Lampa.Listener.follow('full', function (e) {
        if (e.type !== 'complete') return;

        var render = e.object.activity.render();
        apply(render);

        // другие плагины (онлайн) добавляют свою кнопку с задержкой
        var box = render.find('.full-start__buttons, .full-start-new__buttons')[0];
        if (box) {
            var obs = new MutationObserver(function () {
                if (render.find(WATCH_SEL).length) apply(render);
            });
            obs.observe(box, { childList: true, subtree: true });
            setTimeout(function () { obs.disconnect(); }, 5000);
        }
    });
})();