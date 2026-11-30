(function () {
    'use strict';

    if (window.plugin_focus_fix) return;
    window.plugin_focus_fix = true;

    function boot() {
        if (!window.Lampa || !window.$ || !document.body) return;

        try {
            var cool = 0;
            var lastActivity = 0;

            // фокус потерян: нет .focus, он за экраном или в неактивной активности
            function lost() {
                var f = $('body').find('.selector.focus:visible');
                if (!f.length) return $('body').find('.selector:visible').length > 0;

                var r = f[0].getBoundingClientRect();
                if (r.left < -150 || r.top < -150 ||
                    r.right > innerWidth + 150 || r.bottom > innerHeight + 150) return true;

                var acts = $('body').find('.activity');
                return acts.length > 1 && f.closest('.activity').not(acts.last()).length > 0;
            }

            function restore() {
                if (Date.now() < cool || !lost()) return;

                var en = Lampa.Controller.enabled();

                // застрявший modal: окна на экране нет — закрываем штатно
                if (en && en.name === 'modal' && !$('body').find('.modal:visible').length) {
                    Lampa.Modal.close();
                    if (!lost()) return;
                }

                // шаг 1: сброс контроллера — пересобирает коллекцию и фокус
                if (en && en.controller && en.controller.toggle) en.controller.toggle();
                if (!lost()) return;

                // шаг 2: фокус на первый видимый селектор текущего экрана
                var acts = $('body').find('.activity');
                var sel = (acts.length ? acts.last() : $('body')).find('.selector:visible').first();
                if (sel.length) {
                    try { Navigator.focus(sel); } catch (e) {}
                    if (!lost()) return;
                }

                // шаг 3: только если потеря реальна, а не «экран ещё грузится»:
                // сразу после перехода активностей не вмешиваемся,
                // а перед кликом перепроверяем через полсекунды
                if (Date.now() - lastActivity < 2000) return;

                cool = Date.now() + 1000;
                setTimeout(function () {
                    if (lost()) {
                        var item = $('body').find('.menu__item').first();
                        if (item.length) {
                            try { item[0].click(); item.trigger('hover:enter'); } catch (e) {}
                        }
                        cool = Date.now() + 3000;
                    }
                }, 500);
            }

            document.addEventListener('keydown', function (e) {
                if ([13, 37, 38, 39, 40, 8, 27, 4, 461, 10009, 166].indexOf(e.keyCode) === -1) return;
                restore();
            }, true);

            Lampa.Listener.follow('activity', function () {
                lastActivity = Date.now();
                setTimeout(restore, 300);
            });

            new MutationObserver(function () {
                setTimeout(restore, 250);
            }).observe(document.body, { childList: true, subtree: true });
        } catch (e) {
            // плагин не должен никогда ронять Lampa
        }
    }

    if (window.appready) {
        boot();
    } else if (window.Lampa && Lampa.Listener) {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') boot();
        });
    } else {
        document.addEventListener('lampa-ready', boot, { once: true });
        window.addEventListener('load', function () { setTimeout(boot, 2000); });
    }
})();
