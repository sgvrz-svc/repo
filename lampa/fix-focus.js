(function () {
    'use strict';

    if (window.plugin_focus_fix) return;
    window.plugin_focus_fix = true;

    var busy = false;
    var lastRun = 0;
    var lastActivity = 0;
    var domTimer = null;

    // фокус потерян: нет .focus среди видимых селекторов,
    // либо он уехал за экран, либо живёт в неактивной активности
    function focusLost() {
        var f = $('body').find('.selector.focus:visible');
        if (!f.length) return $('body').find('.selector:visible').length > 0;

        var r = f[0].getBoundingClientRect();
        var m = 150; // допуск на анимации
        if (r.left < -m || r.top < -m ||
            r.right > window.innerWidth + m || r.bottom > window.innerHeight + m) return true;

        var acts = $('body').find('.activity');
        if (acts.length > 1 && f.closest('.activity').not(acts.last()).length) return true;

        return false;
    }

    function enabledName() {
        var en = Lampa.Controller.enabled();
        return en && en.name ? en.name : null;
    }

    function refocus() {
        var en = Lampa.Controller.enabled();
        if (en && en.controller && en.controller.toggle) en.controller.toggle();
    }

    // тихий клик по пункту «Главная»: сам пункт меню всегда в DOM,
    // открывать само меню не нужно
    function goMainDirect() {
        var item = $('body').find('.menu__item').first();
        var want = '';
        try { want = (Lampa.Lang.translate('title_main') || '').toLowerCase(); } catch (e) {}

        if (want) {
            var found = $('body').find('.menu__item').filter(function () {
                return $(this).text().trim().toLowerCase().indexOf(want) !== -1;
            });
            if (found.length) item = found.first();
        }

        var before = lastActivity;
        item[0].click();

        // клик молчит — пробуем штатный обработчик контроллера
        setTimeout(function () {
            if (lastActivity !== before) return;
            item.trigger('hover:enter');

            setTimeout(function () {
                if (focusLost()) refocus();
                busy = false;
                lastRun = Date.now();
            }, 700);
        }, 300);
    }

    function restore() {
        if (busy || Date.now() - lastRun < 3000) return;
        if (!focusLost()) return;

        busy = true;

        var en = enabledName();

        // застрявший modal: окна на экране нет — закрываем штатно
        if (en === 'modal' && !$('body').find('.modal:visible').length) {
            Lampa.Modal.close();
            if (!focusLost()) { busy = false; lastRun = Date.now(); return; }
            en = enabledName();
        }

        // если мы уже на главной — просто пересобираем контроллер
        var active = Lampa.Activity.active();
        if (active && active.component === 'main') {
            refocus();
            setTimeout(function () {
                if (focusLost()) {
                    // контроллер не спас — открываем главную штатным кликом
                    Lampa.Activity.push({ url: '', title: 'Главная', component: 'main' });
                }
                busy = false;
                lastRun = Date.now();
            }, 300);
            return;
        }

        // на другой активности — кликаем пункт «Главная»
        if (en) goMainDirect();
        else { refocus(); busy = false; lastRun = Date.now(); }
    }

    document.addEventListener('keydown', function (e) {
        var nav = [13, 37, 38, 39, 40, 8, 27, 4, 461, 10009, 166];
        if (nav.indexOf(e.keyCode) === -1 || e.repeat) return;
        restore();
    }, true);

    Lampa.Listener.follow('activity', function (e) {
        lastActivity = Date.now();
        clearTimeout(domTimer);
        domTimer = setTimeout(restore, 300);
    });

    new MutationObserver(function () {
        clearTimeout(domTimer);
        domTimer = setTimeout(restore, 250);
    }).observe(document.body, { childList: true, subtree: true });
})();
