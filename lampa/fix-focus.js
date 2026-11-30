(function () {
    'use strict';

    if (window.plugin_focus_fix) return;
    window.plugin_focus_fix = true;

    var log = [];
    var LOG_LIMIT = 300;
    var lastRestore = 0;
    var domTimer = null;
    var lastActivityEvent = 0;
    var busy = false;
    var busyTimer = null;

    function dbg() {
        try { return Lampa.Storage.get('focusfix_debug', false); } catch (e) { return false; }
    }

    function push(type, text, toast) {
        var line = new Date().toLocaleTimeString() + ' [' + type + '] ' + text;
        log.push(line);
        if (log.length > LOG_LIMIT) log.shift();
        try { console.log('[FocusFix]', line); } catch (e) {}
        if (toast && dbg()) {
            try { Lampa.Noty.show('FocusFix: ' + text); } catch (e) {}
        }
    }

    function enabledName() {
        try {
            var en = Lampa.Controller.enabled();
            return en && en.name ? en.name : 'НЕТ АКТИВНОГО КОНТРОЛЛЕРА';
        } catch (e) { return 'ошибка enabled()'; }
    }

    function focusInfo() {
        try {
            var f = $('body').find('.selector.focus').filter(':visible').first();
            if (!f.length) return 'фокуса нет';
            var cls = String(f.attr('class') || '')
                .replace(/selector|focus/g, '').replace(/\s+/g, ' ').trim();
            var r = f[0].getBoundingClientRect();
            return cls.slice(0, 50) + ' rect(' + Math.round(r.left) + ',' +
                Math.round(r.top) + ' → ' + Math.round(r.right) + ',' + Math.round(r.bottom) + ')';
        } catch (e) { return '?'; }
    }

    function focusLost() {
        try {
            var f = $('body').find('.selector.focus').filter(':visible');
            if (!f.length) {
                return $('body').find('.selector:visible').length > 0;
            }
            var r = f[0].getBoundingClientRect();
            var m = 150;
            if (r.left < -m || r.top < -m ||
                r.right > window.innerWidth + m || r.bottom > window.innerHeight + m) {
                return true;
            }
            var acts = $('body').find('.activity');
            if (acts.length > 1) {
                var mine = f.first().closest('.activity');
                if (mine.length && !mine.is(acts.last())) return true;
            }
            return false;
        } catch (e) { return false; }
    }

    function modalOnScreen() {
        try { return $('body').find('.modal').filter(':visible').length > 0; }
        catch (e) { return false; }
    }

    // ищем пункт «Главная» по всему DOM, БЕЗ фильтра :visible —
    // меню уехало за экран, но элементы в нём живые
    function findMainMenuItem() {
        try {
            var items = $('body').find('.menu__item');
            if (!items.length) return null;
            var want = '';
            try { want = (Lampa.Lang && Lampa.Lang.translate('title_main')) || ''; } catch (e) {}
            if (want) {
                var found = items.filter(function () {
                    var t = String($(this).text() || '').trim().toLowerCase();
                    return t && t.indexOf(String(want).toLowerCase()) !== -1;
                });
                if (found.length) return found.first();
            }
            return items.first();
        } catch (e) {
            return null;
        }
    }

    function refocusScreen() {
        var en = null;
        try { en = Lampa.Controller.enabled(); } catch (e) {}
        if (en && en.controller && typeof en.controller.toggle === 'function') {
            try { en.controller.toggle(); } catch (e) {}
        }
    }

    function busyRelease(cooldown) {
        busy = false;
        lastRestore = Date.now() + (cooldown || 0);
    }

    // ТИХОЕ нажатие «Главная»: клик по пункту меню без открытия самого меню
    function pressMainSilently(fallback) {
        var item = findMainMenuItem();
        if (!item || !item.length) {
            push('restore', 'пункт Главная не найден в DOM', true);
            busyRelease(3000);
            fallback();
            return;
        }

        var before = lastActivityEvent;

        try { item[0].click(); } catch (e) {}

        // если клик ничего не сделал — пробуем штатное hover:enter,
        // на которое опирается контроллер Lampa
        setTimeout(function () {
            if (lastActivityEvent === before) {
                push('restore', 'клик молчит, пробую hover:enter', false);
                try { item.trigger('hover:enter'); } catch (e) {}
            }

            // проверка результата: экран мог ещё грузиться — даём время
            setTimeout(function () {
                if (!focusLost()) {
                    push('restore', 'ОК: главная открыта, меню не открывалось', true);
                    busyRelease(3000);
                    return;
                }
                setTimeout(function () {
                    if (!focusLost()) {
                        push('restore', 'ОК: главная догрузилась', true);
                    } else {
                        busyRelease(3000);
                        fallback();
                    }
                }, 2000);
            }, 700);
        }, 300);
    }

    // запасной путь: прямой push на главную
    function goToMainDirect() {
        var active = null;
        try { active = Lampa.Activity.active(); } catch (e) {}

        if (active && active.component === 'main') {
            refocusScreen();
            setTimeout(function () {
                if (!focusLost()) {
                    push('restore', 'ОК: фокус на главной', true);
                    busyRelease(3000);
                } else {
                    busyRelease(3000);
                    hardFail('на главной фокус не собрался');
                }
            }, 150);
            return;
        }

        var since = Date.now() - lastActivityEvent;
        if (since < 1000) {
            setTimeout(goToMainDirect, 1000 - since + 100);
            return;
        }

        try {
            Lampa.Activity.push({
                url: '',
                title: (Lampa.Lang && Lampa.Lang.translate('title_main')) || 'Главная',
                component: 'main'
            });
        } catch (e) {
            busyRelease(3000);
            hardFail('push main кинул ошибку');
            return;
        }

        setTimeout(function () {
            if (!focusLost()) {
                push('restore', 'ОК: открыта главная (push)', true);
                busyRelease(3000);
                return;
            }
            setTimeout(function () {
                if (!focusLost()) {
                    push('restore', 'ОК: главная догрузилась (push)', true);
                    busyRelease(3000);
                } else {
                    busyRelease(3000);
                    hardFail('главная не ожила за 2,5 секунды');
                }
            }, 2500);
        }, 600);
    }

    function hardFail(why) {
        push('restore', 'НЕ ВОССТАНОВЛЕНО: ' + why, true);
        if (!Lampa.Storage.get('focusfix_reload', true)) {
            push('restore', 'автоперезагрузка выключена — пришлите лог!', true);
            return;
        }

        // защита от цикла перезагрузок: не больше двух за две минуты
        try {
            var now = Date.now();
            var hist = JSON.parse(sessionStorage.getItem('ff_reloads') || '[]');
            hist = hist.filter(function (t) { return now - t < 120000; });
            hist.push(now);
            sessionStorage.setItem('ff_reloads', JSON.stringify(hist));
            if (hist.length > 2) {
                push('restore', 'слишком много перезагрузок подряд — жду ваших команд', true);
                return;
            }
        } catch (e) {}

        push('restore', 'перезагружаю приложение через 2 секунды', true);
        setTimeout(function () {
            try { location.reload(); } catch (e) {}
        }, 2000);
    }

    function doRestore(reason) {
        // ЗАЩИТА ОТ ЦИКЛА: пока идёт восстановление или не прошёл
        // перерыв после него — все новые триггеры игнорируем
        if (busy) return;
        if (Date.now() - lastRestore < 3000) return;

        if (!window.Lampa || !window.$) return;
        if (!focusLost()) return;

        busy = true;
        clearTimeout(busyTimer);
        busyTimer = setTimeout(function () {
            // страховка: если что-то зависло, снимаем флаг через 10 секунд
            if (busy) { busy = false; lastRestore = Date.now(); }
        }, 10000);

        push('restore', 'ПОТЕРЯ: ' + reason + ' | ctrl: ' + enabledName() +
            ' | фокус: ' + focusInfo(), true);

        var en = null;
        try { en = Lampa.Controller.enabled(); } catch (e) {}

        // застрявший modal: окна на экране нет — закрываем штатно
        if (en && en.name === 'modal' && !modalOnScreen()) {
            push('restore', 'застрял modal, закрываем', true);
            try { Lampa.Modal.close(); } catch (e) {}
            if (!focusLost()) {
                push('restore', 'ОК: modal закрыт', true);
                busyRelease(3000);
                return;
            }
        }

        pressMainSilently(goToMainDirect);
    }

    function restoreNow(reason) {
        doRestore(reason);
    }

    function restoreLater(reason) {
        clearTimeout(domTimer);
        domTimer = setTimeout(function () {
            doRestore(reason);
        }, 250);
    }

    if (Lampa.Controller && !Lampa.Controller.__ff_wrapped) {
        Lampa.Controller.__ff_wrapped = true;
        var origToggle = Lampa.Controller.toggle;
        Lampa.Controller.toggle = function (name) {
            push('toggle', enabledName() + ' → ' + name, false);
            return origToggle.apply(this, arguments);
        };
    }

    var navCodes = [13, 37, 38, 39, 40, 8, 27, 4, 461, 10009, 166];
    document.addEventListener('keydown', function (e) {
        if (navCodes.indexOf(e.keyCode) === -1 || e.repeat) return;
        push('key', 'код ' + e.keyCode + ' | ctrl: ' + enabledName() +
            ' | фокус: ' + focusInfo(), false);
        restoreNow('нажатие ' + e.keyCode);
    }, true);

    Lampa.Listener.follow('activity', function (e) {
        lastActivityEvent = Date.now();
        push('activity', String(e.type), false);
        restoreLater('activity ' + e.type);
    });

    var observer = new MutationObserver(function () {
        restoreLater('DOM');
    });

    Lampa.SettingsApi.addComponent({
        component: 'focus_fix',
        name: 'Focus Fix',
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>'
    });

    Lampa.SettingsApi.addParam({
        component: 'focus_fix',
        param: { name: 'focusfix_debug', type: 'trigger', default: false },
        field: { name: 'Отладка (тосты на экране)' }
    });

    Lampa.SettingsApi.addParam({
        component: 'focus_fix',
        param: { name: 'focusfix_reload', type: 'trigger', default: true },
        field: {
            name: 'Перезапуск приложения, если фокус не спасли',
            description: 'Крайний случай: перезагрузка через 2 секунды после неудачи'
        }
    });

    Lampa.SettingsApi.addParam({
        component: 'focus_fix',
        param: { name: 'focusfix_log', type: 'trigger', default: false },
        field: { name: 'Показать лог последних событий' },
        onChange: function () {
            try {
                Lampa.Modal.open({
                    title: 'Лог FocusFix (последние ' + log.length + ')',
                    html: $('<div style="font-size:0.75em;white-space:pre-wrap;max-height:70vh;overflow:auto">' + (log.join('<br>') || 'пусто') + '</div>'),
                    onBack: function () {
                        Lampa.Modal.close();
                        try { Lampa.Controller.toggle('settings'); } catch (e) {}
                    }
                });
            } catch (e) {}
        }
    });

    function start() {
        observer.observe(document.body, { childList: true, subtree: true });
        push('init', 'плагин v11 запущен', false);
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) {
        if (e.type === 'ready') start();
    });
})();
