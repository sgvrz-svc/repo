(function () {
    'use strict';

    // защита от повторной загрузки
    if (window.plugin_focus_fix) return;
    window.plugin_focus_fix = true;

    var lastFocused = null;

    // все видимые элементы, доступные для фокуса
    function visibleSelectors() {
        return $('body').find('.selector:visible');
    }

    // фокус потерян, если ни один видимый .selector не имеет .focus
    function focusLost() {
        return visibleSelectors().filter('.focus').length === 0;
    }

    // не лезем, когда активен плеер или экранный ввод — там своя логика фокуса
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
        if (focusLost() === false || skipZone()) return;

        // 1) возвращаем фокус на последний активный элемент, если он ещё на экране
        if (lastFocused && tryFocus(lastFocused)) return;

        // 2) перезапускаем активный контроллер — он сам пересоберёт коллекцию
        //    и поставит фокус на целевой элемент
        var en = Lampa.Controller.enabled();
        if (en && en.controller && typeof en.controller.toggle === 'function') {
            try {
                en.controller.toggle();
                if (!focusLost()) return;
            } catch (e) {}
        }

        // 3) крайний случай — фокус на первый видимый .selector
        tryFocus(visibleSelectors().eq(0));
    }

    // запоминаем, где фокус стоял в последний раз
    $('body').on('hover:focus', function (e) {
        var el = $(e.target).closest('.selector');
        if (el.length) lastFocused = el;
    });

    // перехватываем пульт/клавиатуру в фазе захвата — раньше обработчика Lampa.
    // восстанавливаем фокус синхронно, и уже это же нажатие
    // двигает фокус дальше по восстановленному элементу
    document.addEventListener('keydown', function (e) {
        var codes = [13, 37, 38, 39, 40]; // Enter + стрелки
        if (codes.indexOf(e.keyCode) === -1 || e.repeat) return;
        restore();
    }, true);

    // после каждого открытия экрана даём Lampa время дорисовать всё,
    // и проверяем, не потерялся ли фокус сам
    function scheduleRestore(delay) {
        setTimeout(restore, delay);
    }

    function start() {
        // проверка на старте приложения — ваш основной случай
        scheduleRestore(500);
        scheduleRestore(1500);
        scheduleRestore(3000);

        // и после каждой смены экрана
        Lampa.Listener.follow('activity', function () {
            scheduleRestore(300);
            scheduleRestore(800);
        });
    }

    if (window.appready) {
        start();
    } else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();