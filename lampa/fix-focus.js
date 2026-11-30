(function () {
    'use strict';

    if (window.plugin_focus_fix) return;
    window.plugin_focus_fix = true;

    var log = [];
    var LOG_LIMIT = 150;
    var lastRestore = 0;

    function dbg() {
        try { return Lampa.Storage.get('focusfix_debug', false); } catch (e) { return false; }
    }

    function push(type, text, silent) {
        var line = new Date().toLocaleTimeString() + ' [' + type + '] ' + text;
        log.push(line);
        if (log.length > LOG_LIMIT) log.shift();
        try { console.log('[FocusFix]', line); } catch (e) {}
        if (!silent && dbg()) {
            try { Lampa.Noty.show('FocusFix: ' + text); } catch (e) {}
        }
    }

    function enabledName() {
        try {
            var en = Lampa.Controller.enabled();
            return en && en.name ? en.name : 'НЕТ АКТИВНОГО КОНТРОЛЛЕРА';
        } catch (e) { return 'ошибка enabled()'; }
    }

    function snapshot() {
        try {
            var all = $('body').find('.selector');
            var vis = all.filter(':visible');
            return { vis: vis.length, focused: vis.filter('.focus').length };
        } catch (e) { return { vis: -1, focused: -1 }; }
    }

    // считаем потерю только когда селекторы на экране есть, а фокуса нет
    function focusLost() {
        var s = snapshot();
        return s.vis > 0 && s.focused === 0;
    }

    function restore(reason) {
        if (Date.now() - lastRestore < 200) return;
        lastRestore = Date.now();

        if (!window.Lampa || !window.$) return;
        if (!focusLost()) return;

        push('restore', 'ПОТЕРЯ: ' + reason + ' | ctrl: ' + enabledName() + ' | ' + JSON.stringify(snapshot()));

        var en = null;
        try { en = Lampa.Controller.enabled(); } catch (e) {
            push('restore', 'enabled() ошибка: ' + e);
        }

        // 1) принудительный перезапуск активного контроллера
        if (en && en.controller && typeof en.controller.toggle === 'function') {
            try { en.controller.toggle(); } catch (e) {
                push('restore', 'toggle упал: ' + (e && e.message ? e.message : e));
            }
        }
        if (!focusLost()) { push('restore', 'ОК: перезапуск контроллера'); return; }

        // 2) радикально: переключиться на контроллер меню и обратно —
        //    обратный toggle принудительно пересобирает коллекцию и фокус
        if (en && en.name) {
            try {
                Lampa.Controller.toggle('menu');
                setTimeout(function () {
                    try { Lampa.Controller.toggle(en.name); } catch (e) {}
                    if (!focusLost()) push('restore', 'ОК: переключение через menu');
                    else push('restore', 'НЕ ВОССТАНОВЛЕНО — пришлите этот лог!');
                }, 50);
            } catch (e) { push('restore', 'ошибка toggle(menu): ' + e); }
            return;
        }

        push('restore', 'НЕ ВОССТАНОВЛЕНО: контроллер неактивен — пришлите этот лог!');
    }

    // тихое логирование переключений контроллеров — основная улика
    if (Lampa.Controller && !Lampa.Controller.__ff_wrapped) {
        Lampa.Controller.__ff_wrapped = true;

        var origToggle = Lampa.Controller.toggle;
        Lampa.Controller.toggle = function (name) {
            push('toggle', enabledName() + ' → ' + name, true);
            return origToggle.apply(this, arguments);
        };

        var origAdd = Lampa.Controller.add;
        Lampa.Controller.add = function (name, calls) {
            push('add', 'контроллер: ' + name + (calls && calls.invisible ? ' (invisible)' : ''), true);
            return origAdd.apply(this, arguments);
        };
    }

    // клавиши пульта
    var navCodes = [13, 37, 38, 39, 40, 8, 27, 4, 461, 10009, 166];
    document.addEventListener('keydown', function (e) {
        if (navCodes.indexOf(e.keyCode) === -1 || e.repeat) return;
        push('key', 'код ' + e.keyCode + ' | ctrl: ' + enabledName() + ' | ' + JSON.stringify(snapshot()), true);
        restore('нажатие ' + e.keyCode);
    }, true);

    // смена экранов
    Lampa.Listener.follow('activity', function (e) {
        push('activity', String(e.type), true);
    });

    // следим за DOM
    var observer = new MutationObserver(function () { restore('DOM'); });

    Lampa.SettingsApi.addComponent({
        component: 'focus_fix',
        name: 'Focus Fix',
        icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>'
    });

    Lampa.SettingsApi.addParam({
        component: 'focus_fix',
        param: { name: 'focusfix_debug', type: 'trigger', default: false },
        field: { name: 'Отладка (тосты на экране)', description: 'Показывать события восстановления фокуса' }
    });

    Lampa.SettingsApi.addParam({
        component: 'focus_fix',
        param: { name: 'focusfix_log', type: 'trigger', default: false },
        field: { name: 'Показать лог последних событий' },
        onChange: function () {
            try {
                Lampa.Modal.open({
                    title: 'Лог FocusFix',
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
        push('init', 'плагин запущен', true);
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) {
        if (e.type === 'ready') start();
    });
})();
