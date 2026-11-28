(function () {
    'use strict';

    if (window.remove_shots_plugin) return;
    window.remove_shots_plugin = true;

    // "shots" как отдельное слово/токен (не "screenshots")
    var RE = /(^|[^a-z0-9])shots?([^a-z0-9]|$)|шотс|шоты/i;

    function attrHit(el) {
        var attrs = el.attributes;
        for (var i = 0; i < attrs.length; i++) {
            var n = attrs[i].name;
            if (n === 'class' || n.indexOf('data-') === 0 || n === 'id') {
                if (RE.test(attrs[i].value)) return true;
            }
        }
        return false;
    }

    function textHit(el) {
        var t = (el.textContent || '').trim();
        return t.length > 0 && t.length < 40 && RE.test(t);
    }

    // элементы, у которых проверяем и текст (кнопки, пункты меню, настройки)
    var TEXT_SEL = [
        '.menu__item',
        '.settings-folder',
        '.settings-param',
        '.full-start__button',
        '.full-start-new__button',
        '.head__action',
        '.navigation-bar__item',
        '.tag-count',
        '.selector'
    ].join(',');

    var timer;

    function clean(root) {
        root = root || document;
        var removed = false;

        // 1) по атрибутам где угодно
        var byAttr = root.querySelectorAll('[class*="shot"],[data-action*="shot"],[data-component*="shot"],[id*="shot"],[data-name*="shot"]');
        for (var i = 0; i < byAttr.length; i++) {
            if (attrHit(byAttr[i])) { byAttr[i].remove(); removed = true; }
        }

        // 2) по тексту у интерактивных элементов
        var byText = root.querySelectorAll(TEXT_SEL);
        for (var j = 0; j < byText.length; j++) {
            if (textHit(byText[j])) { byText[j].remove(); removed = true; }
        }

        // 3) строки на главной / в категориях
        var lines = root.querySelectorAll('.items-line');
        for (var k = 0; k < lines.length; k++) {
            var title = lines[k].querySelector('.items-line__title');
            if (title && RE.test(title.textContent)) { lines[k].remove(); removed = true; }
        }

        // убрать «призрачные» селекторы из контроллера
        if (removed) {
            clearTimeout(timer);
            timer = setTimeout(function () {
                try {
                    var c = Lampa.Controller.enabled();
                    if (c && c.name) Lampa.Controller.toggle(c.name);
                } catch (e) {}
            }, 50);
        }
    }

    function blockActivity() {
        // запрещаем открывать экран Shots откуда бы то ни было
        var push = Lampa.Activity.push;
        Lampa.Activity.push = function (params) {
            if (params && (RE.test(params.component || '') || RE.test(params.url || ''))) return;
            return push.apply(this, arguments);
        };
    }

    function start() {
        blockActivity();
        clean();

        // карточка фильма
        Lampa.Listener.follow('full', function (e) {
            if (e.type == 'complite') clean(e.object.activity.render()[0] || e.object.activity.render());
        });

        // всё, что дорисовывается позже (меню, главная, настройки)
        var scheduled = false;
        new MutationObserver(function () {
            if (scheduled) return;
            scheduled = true;
            setTimeout(function () { scheduled = false; clean(); }, 100);
        }).observe(document.body, { childList: true, subtree: true });
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type == 'ready') start(); });
})();