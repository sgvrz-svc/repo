(function () {
    'use strict';

    if (window.plugin_focus_fix) return;
    window.plugin_focus_fix = true;

    var log = [];
    var LOG_LIMIT = 300;
    var lastRestore = 0;
    var domTimer = null;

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
            var m = 150; // допуск на анимации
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

    // переход на главную штатным способом;
    // если мы уже на главной — только пересобираем фокус
    function goToMain(reason) {
        push('restore', 'фокус потерян/за экраном, открываю главную', true);

        var active = null;
        try { active = Lampa.Activity.active(); } catch (e) {}

        if (active && active.component === 'main') {
            // уже на главной — новую активность не пушим,
            // просто перезапускаем контроллер экрана
            var en0 = null;
            try { en0 = Lampa.Controller.enabled(); } catch (e) {}
            if (en0 && en0.controller && typeof en0.controller.toggle === 'function') {
                try { en0.controller.toggle(); } catch (e) {}
            }
            setTimeout(function () {
                if (!focusLost()) {
                    push('restore', 'ОК: фокус на главной', true);
                } else {
                    push('restore', 'НЕ ВОССТАНОВЛЕНО на главной — пришлите лог!', true);
                }
            }, 100);
            return;
        }

        try {
            Lampa.Activity.push({
                url: '',
                title: (Lampa.Lang && Lampa.Lang.translate('title_main')) || 'Главная',
                component: 'main'
            });
        } catch (e) {
            push('restore', 'ошибка push main: ' + e, true);
            return;
        }

        // главной нужен момент, чтобы отрисоваться, — затем проверяем
        setTimeout(function () {
            if (!focusLost()) {
                push('restore', 'ОК: открыта главная', true);
            } else {
                push('restore', 'НЕ ВОССТАНОВЛЕНО после главной — пришлите лог!', true);
            }
        }, 300);
    }

    function doRestore(reason) {
        if (!window.Lampa || !window.$) return;
        if (!focusLost()) return;

        var en = null;
        try { en = Lampa.Controller.enabled(); } catch (e) {}

        // застрявший modal: окна на экране нет — закрываем штатно
        if (en && en.name === 'modal' && !modalOnScreen()) {
            push('restore', 'застрял modal, закрываем', true);
            try { Lampa.Modal.close(); } catch (e) {}
            if (!focusLost()) { push('restore', 'ОК: modal закрыт', true); return; }
            try { en = Lampa.Controller.enabled(); } catch (e) {}
        }

        goToMain(reason);
    }

    function restoreNow(reason) {
        var now = Date.now();
        if (now - lastRestore < 400) return;
        lastRestore = now;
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
        push('init', 'плагин v7 запущен', false);
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) {
        if (e.type === 'ready') start();
    });
})();
