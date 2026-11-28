(function () {
    'use strict';

    if (window.remove_shots_plugin) return;
    window.remove_shots_plugin = true;

    var RE = /(^|[^a-z0-9])shots?([^a-z0-9]|$)|шотс|шоты/i;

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

    var ATTR_SEL = '[class*="shot"],[data-action*="shot"],[data-component*="shot"],[id*="shot"],[data-name*="shot"]';

    function attrHit(el) {
        var attrs = el.attributes;
        for (var i = 0; i < attrs.length; i++) {
            var n = attrs[i].name;
            if ((n === 'class' || n === 'id' || n.indexOf('data-') === 0) && RE.test(attrs[i].value)) return true;
        }
        return false;
    }

    function textHit(el) {
        var t = (el.textContent || '').trim();
        return t.length > 0 && t.length < 40 && RE.test(t);
    }

    function kill(el, state) {
        if (el.classList && el.classList.contains('focus')) state.focused = true;
        else if (el.querySelector && el.querySelector('.focus')) state.focused = true;
        el.remove();
        state.removed = true;
    }

    function clean(root, state) {
        if (!root || root.nodeType !== 1) return;

        // сам узел
        if (root.matches && (root.matches(ATTR_SEL) && attrHit(root) || root.matches(TEXT_SEL) && textHit(root))) {
            return kill(root, state);
        }

        var i, list;

        list = root.querySelectorAll(ATTR_SEL);
        for (i = 0; i < list.length; i++) if (attrHit(list[i])) kill(list[i], state);

        list = root.querySelectorAll(TEXT_SEL);
        for (i = 0; i < list.length; i++) if (textHit(list[i])) kill(list[i], state);

        list = root.querySelectorAll('.items-line');
        for (i = 0; i < list.length; i++) {
            var t = list[i].querySelector('.items-line__title');
            if (t && RE.test(t.textContent)) kill(list[i], state);
        }
    }

    function refreshController() {
        try {
            var c = Lampa.Controller.enabled();
            if (c && c.name) Lampa.Controller.toggle(c.name);
        } catch (e) {}
    }

    function run(root) {
        var state = { removed: false, focused: false };
        clean(root, state);
        if (state.focused) setTimeout(refreshController, 0);
    }

    function addStyle() {
        // страховка: пока узел не удалён, он не виден
        var s = document.createElement('style');
        s.textContent = [
            '.settings-folder[data-component*="shot" i]',
            '.menu__item[data-action*="shot" i]',
            '[data-component*="shots" i]',
            '[data-action*="shots" i]'
        ].join(',') + '{display:none!important}';
        document.head.appendChild(s);
    }

    function start() {
        addStyle();

        // перехват открытия Shots
        var push = Lampa.Activity.push;
        Lampa.Activity.push = function (params) {
            if (params && (RE.test(params.component || '') || RE.test(params.url || ''))) return;
            return push.apply(this, arguments);
        };

        // настройки: чистим сразу при открытии, до показа
        try {
            Lampa.Settings.listener.follow('open', function (e) {
                if (e && e.body) run(e.body[0] || e.body);
            });
        } catch (e) {}

        // карточка фильма
        Lampa.Listener.follow('full', function (e) {
            if (e.type == 'complite') run(e.object.activity.render()[0] || e.object.activity.render());
        });

        // без debounce: колбэк MutationObserver идёт до отрисовки кадра
        new MutationObserver(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                var added = muts[i].addedNodes;
                for (var j = 0; j < added.length; j++) run(added[j]);
            }
        }).observe(document.body, { childList: true, subtree: true });

        run(document.body);
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) { if (e.type == 'ready') start(); });
})();