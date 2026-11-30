(function () {
    'use strict';

    if (window.plugin_focus_fix) return;
    window.plugin_focus_fix = true;

    var lastFocused = null;

    function visibleSelectors() {
        return $('body').find('.selector:visible');
    }

    // фокус потерян: среди видимых селекторов нет ни одного с классом .focus
    function focusLost() {
        return visibleSelectors().filter('.focus').length === 0;
    }

    // не лезем в плеер и экранный ввод — там своя логика фокуса
    function skipZone() {
        var en = Lampa.Controller.enabled();
        if (!en || !en.name) return false;
        var n = String(en.name).toLowerCase();
        return n.indexOf('video') !== -1 ||
               n.indexOf('player') !== -1 ||
               n.indexOf('input') !== -1 ||
               n.indexOf('keyboard') !== -1;
    }

    function tryFocus(elem) {
        if (!elem || !elem.length) return false;
        if (!$.contains(document.body, elem[0])) return false;
        if (!elem.is(':visible')) return false;
        try {
            Navigator.focus(elem);
            return true;
        } catch (e) {
            return false;
        }
    }

    function restore() {
        if (!window.Lampa || !window.$) return;
        if (!focusLost() || skipZone()) return;

        // 1) возвращаем фокус туда, где он стоял в последний раз
        if (lastFocused && tryFocus(lastFocused)) return;

        // 2) перезапускаем активный контроллер — он пересоберёт экран
        var en = Lampa.Controller.enabled();
        if (en && en.controller && typeof en.controller.toggle === 'function') {
            try {
                en.controller.toggle();
                if (!focusLost()) return;
            } catch (e) {}
        }

        // 3) крайний случай — первый видимый селектор на экране
        tryFocus(visibleSelectors().eq(0));
    }

    // запоминаем последний фокус
    $('body').on('hover:focus', function (e) {
        var el = $(e.target).closest('.selector');
        if (el.length) lastFocused = el;
    });

    // === ГЛАВНОЕ ИЗМЕНЕНИЕ: перехват ВСЕХ навигационных клавиш, включая «Назад» ===
    var navCodes = [13, 37, 38, 39, 40, 8, 27, 4, 461, 10009, 166];

    document.addEventListener('keydown', function (e) {
        if (navCodes.indexOf(e.keyCode) === -1 || e.repeat) return;
        // восстанавливаем фокус синхронно — текущее нажатие
        // продолжит работать уже по восстановленному элементу
        restore();
    }, true);

    // === наблюдатель: следим за DOM вместо таймеров ===
    // когда Lampa дорисовывает экран или удаляет старый, мы видим это сразу
    var observer = new MutationObserver(function () {
        restore();
    });

    function start() {
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class']
        });

        // страховка от скрытых экранов: раз в секунду тихая проверка
        setInterval(restore, 1000);
    }

    if (window.appready) {
        start();
    } else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();
