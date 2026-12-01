(function () {
    'use strict';

    var ID = 'fullpreload';

    // защита от повторной инициализации
    if (window.plugin_fullpreload_ready) return;
    window.plugin_fullpreload_ready = true;

    function start() {
        // --- раздел в настройках ---
        Lampa.SettingsApi.addComponent({
            component: ID,
            name: 'Полная прогрузка',
            icon: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3v13"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/></svg>',
            before: 'more'
        });

        Lampa.SettingsApi.addParam({
            component: ID,
            param: { name: ID + '_enabled', type: 'trigger', default: true },
            field: {
                name: 'Прогружать списки целиком',
                description: 'Автоматически загружать все страницы каталога сразу, без ожидания скролла'
            }
        });

        Lampa.SettingsApi.addParam({
            component: ID,
            param: { name: ID + '_max', type: 'input', default: '50', placeholder: '50' },
            field: { name: 'Максимум страниц', description: 'Сколько страниц максимум догружать на одном экране (защита от вечных каталогов)' }
        });

        Lampa.SettingsApi.addParam({
            component: ID,
            param: {
                name: ID + '_delay',
                type: 'select',
                values: { '0': 'Без паузы', '300': '300 мс', '800': '800 мс', '2000': '2 секунды' },
                default: '300'
            },
            field: { name: 'Пауза между страницами', description: 'Чтобы не грузить API десятками запросов в секунду' }
        });

        var processed = []; // экраны, которые уже прогрузили

        function enabled() {
            return !!Lampa.Storage.field(ID + '_enabled');
        }

        function delay() {
            var d = parseInt(Lampa.Storage.field(ID + '_delay'), 10);
            return isNaN(d) ? 300 : d;
        }

        function maxPages() {
            var m = parseInt(Lampa.Storage.field(ID + '_max'), 10);
            return (isNaN(m) || m < 2) ? 50 : m;
        }

        // текущий экземпляр компонента экрана (если доступен)
        function currentComponent() {
            var act = Lampa.Activity.activity();
            if (!act) return null;
            // в разных сборках instance лежит в activity.component,
            // а сам объект экрана умеет render()
            if (act.component && typeof act.component === 'object' && typeof act.component.render === 'function') {
                return act.component;
            }
            if (typeof act.render === 'function') return act;
            return null;
        }

        // это экран-каталог (список карточек с постраничной догрузкой)?
        function isListScreen(comp) {
            if (!comp) return false;
            // главный признак: есть метод загрузки следующей страницы
            if (typeof comp.next === 'function') return true;
            // запасной: вертикальный список с карточками
            try {
                var render = comp.render ? comp.render() : null;
                return !!(render && render.find && render.find('.scroll__body .card').length > 4);
            } catch (e) {
                return false;
            }
        }

        function cardCount(comp) {
            try {
                var render = comp.render();
                if (render.find) return render.find('.card').length;
            } catch (e) {}
            return -1;
        }

        function notify(text) {
            try { Lampa.Noty.show('Полная прогрузка: ' + text); } catch (e) {}
        }

        // ---------- стратегия 1: дергаем встроенный next() ----------
        function pumpNext(comp) {
            var max = maxPages();
            var attempt = 0, prevCount = -1, same = 0;

            function tick() {
                if (!enabled() || currentComponent() !== comp) return; // ушли с экрана
                if (attempt >= max) { notify('лимит страниц (' + max + ')'); return; }
                if (comp.more === false) { notify('все страницы загружены'); return; }

                attempt++;
                try {
                    if (typeof comp.next === 'function') comp.next();
                    else { done(); return; }
                } catch (e) {
                    done();
                    return;
                }

                setTimeout(function () {
                    if (currentComponent() !== comp) return;
                    var cnt = cardCount(comp);
                    if (cnt <= prevCount) {
                        same++;
                        // карточки не растут — либо конец списка, либо API не отдал новую страницу
                        if (same >= 2) { done(); return; }
                    } else {
                        same = 0;
                    }
                    prevCount = cnt;
                    tick();
                }, delay());
            }

            function done() {
                if (attempt > 1) notify('все страницы загружены');
            }

            tick();
        }

        // ---------- стратегия 2: программный скролл до конца ----------
        // работает на браузерных платформах, где список листается нативным scrollTop:
        // доводим до низа — Lampa сама срабатывает как будто вы долистали руками
        function pumpScroll(comp) {
            var render;
            try { render = comp.render(); } catch (e) { return; }
            if (!render || !render.find) return;

            var scrollBody = render.find('.scroll__body').eq(0);
            if (!scrollBody.length) return;
            var el = scrollBody[0];
            var max = maxPages();
            var page = 0;

            function tick() {
                if (!enabled()) return;
                var now;
                try { now = currentComponent(); } catch (e) { now = null; }
                if (now !== comp) return; // экран сменился
                if (page >= max) { notify('лимит страниц (' + max + ')'); return; }

                var before = el.scrollHeight;
                var prev = el.scrollTop;
                el.scrollTop = el.scrollHeight; // «долистываем» до конца

                setTimeout(function () {
                    if (currentComponent() !== comp) return;
                    // контент вырос — вернём пользователя на прежнюю позицию
                    if (el.scrollHeight > before && el.scrollTop > prev + 5) {
                        el.scrollTop = prev;
                    }
                    if (el.scrollHeight <= before) {
                        // страница не подгрузилась — конец списка или ошибка
                        if (page > 0) notify('все страницы загружены');
                        return;
                    }
                    page++;
                    tick();
                }, delay());
            }

            tick();
        }

        // ---------- наблюдатель ----------
        setInterval(function () {
            if (!enabled() || busy()) return;

            var comp = currentComponent();
            if (!comp) return;

            var known = false;
            for (var i = 0; i < processed.length; i++) {
                if (processed[i] === comp) { known = true; break; }
            }
            if (known) return;

            if (!isListScreen(comp)) return;

            processed.push(comp);
            // не храним мёртвые экраны вечно
            if (processed.length > 20) processed.shift();

            if (typeof comp.next === 'function') pumpNext(comp);
            else if (!Lampa.Platform.screen('tv')) pumpScroll(comp);
        }, 800);

        function busy() { return false; } // зарезервировано: одновременная прогрузка одного экрана и так исключается флагом processed

        notify('плагин активен');
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) {
        if (e.type === 'ready') start();
    });
})();
