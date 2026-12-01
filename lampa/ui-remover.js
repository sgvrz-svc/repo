(function () {
    'use strict';

    const MIN_SEEDS = 3;
    const MAX_SIZE_GB = 15;
    const BLOCKED_TITLE = ['tsrip', 'camrip', 'ts-rip', 'cam-rip', 'telesynch'];
    const BLOCKED_TRACKER = ['toloka', 'mazepa'];

    const RULES = [
        { container: '.menu', selector: '.menu__split, .menu__case.nosort' },
        { container: '.head', selector: '.head__body, .head__backward, .head__logo-icon, .head__menu-icon, .head__markers, .head__time' },
        { container: '.head__body', selector: '.head__title', level: 1 },
        { container: '.head__actions', selector: '.black-friday__button, .open--broadcast, .open--friends, .open--profile, .full--screen, .notice--icon' },
        { container: '.full-start-new__buttons', selector: '.button--book, .button--subscribe, .button--options' },
        { container: '.torrent-item', selector: '.torrent-item__grabs' },
        { container: '.torrent-list', selector: '.watched-history' },
        { container: '.full-descr', selector: '.full-descr__tags' },
        { container: '.explorer-card', selector: '.explorer-card__head' },
        { container: '.explorer__files', selector: '.explorer__files-head' },
        { container: '.explorer__files-body', selector: '.empty', level: -1 },
        { container: '.items-line__title', level: -2, partial: true, text: ['сезон'] },
        {
            container: '.items-line__title', level: -2,
            text: ['комментарии', 'метаданные', 'настроения', 'коллекция', 'рекомендации', 'похожие']
            // 'режиссер', 'актеры',
        }
    ];

    const SIZE_REGEX = /(\d+(?:[.,]\d+)?)\s*(tb|тб|gb|гб)/i;

    function find(root, selector) {
        const result = new Set(root.querySelectorAll(selector));
        if (root.matches(selector)) result.add(root);
        return Array.from(result);
    }

    function textOf(node, selector) {
        const el = node.querySelector(selector);
        return el ? el.textContent : '';
    }

    function hasWord(text, words) {
        text = text.toLowerCase();
        return words.some(function (w) { return text.indexOf(w) !== -1; });
    }

    function shift(element, level) {
        if (!level) return [element];

        if (level < 0) {
            for (let i = 0; i < -level && element; i++) element = element.parentElement;
            return element ? [element] : [];
        }

        let nodes = [element];
        for (let i = 0; i < level; i++) {
            nodes = nodes.reduce(function (acc, n) { return acc.concat(Array.from(n.childNodes)); }, []);
        }
        return nodes;
    }

    function ruleElements(rule, container) {
        if (!rule.text) return find(container, rule.selector);

        const text = container.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
        const match = rule.text.some(function (t) {
            return rule.partial ? text.indexOf(t) !== -1 : text === t;
        });
        return match ? [container] : [];
    }

    function collectUi(root, targets) {
        RULES.forEach(function (rule) {
            const containers = new Set(find(root, rule.container));
            const parent = root.closest(rule.container);
            if (parent) containers.add(parent);

            containers.forEach(function (container) {
                ruleElements(rule, container).forEach(function (el) {
                    shift(el, rule.level || 0).forEach(function (t) { targets.add(t); });
                });
            });
        });
    }

    function isTooBig(node) {
        const match = textOf(node, '.torrent-item__size').match(SIZE_REGEX);
        if (!match || !MAX_SIZE_GB) return false;

        const isTb = /^(tb|тб)$/i.test(match[2]);
        return parseFloat(match[1].replace(',', '.')) * (isTb ? 1024 : 1) > MAX_SIZE_GB;
    }

    function isBadTorrent(node) {
        const seeds = textOf(node, '.torrent-item__seeds').match(/\d+/);

        return (seeds && parseInt(seeds[0], 10) < MIN_SEEDS) ||
            isTooBig(node) ||
            hasWord(textOf(node, '.torrent-item__title, .torrent-item__name'), BLOCKED_TITLE) ||
            hasWord(textOf(node, '.torrent-item__tracker'), BLOCKED_TRACKER);
    }

    function destroyAll(targets) {
        let removed = false;

        targets.forEach(function (node) {
            if (!node.isConnected || node === document.body || node === document.documentElement) return;

            if (node.nodeType === 1) {
                [node].concat(Array.from(node.querySelectorAll('*'))).forEach(function (n) {
                    n.classList.remove('selector', 'focus', 'hover');
                });
                try {
                    if (window.$) $(node).find('*').off().end().off();
                } catch (e) { }
            }

            node.remove();
            removed = true;
        });

        return removed;
    }

    let timer;

    function rebuild() {
        clearTimeout(timer);
        timer = setTimeout(function () {
            try {
                const enabled = Lampa.Controller.enabled();
                if (enabled && enabled.name) Lampa.Controller.toggle(enabled.name);
            } catch (e) { }
        }, 30);
    }

    function isCardOpen() {
        const card = document.querySelector('.full-start-new');
        return Boolean(card && card.offsetParent);
    }

    function guardItemsLine() {
        const original = Lampa.Controller.toggle;

        Lampa.Controller.toggle = function (name) {
            if (name === 'items_line' && isCardOpen()) arguments[0] = 'full_descr';
            return original.apply(this, arguments);
        };
    }

    function blockDownOnCard() {
        window.addEventListener('keydown', function (e) {
            if (e.keyCode !== 40 && e.key !== 'ArrowDown') return;
            if (!isCardOpen()) return;

            const enabled = Lampa.Controller.enabled();
            const name = enabled && enabled.name;

            if (name === 'full_descr' || name === 'items_line') {
                e.preventDefault();
                e.stopImmediatePropagation();
            }
        }, true);
    }

    function process(root) {
        if (!root || root.nodeType !== 1) return;

        const ui = new Set();
        collectUi(root, ui);
        let removed = destroyAll(ui);

        if (root.isConnected) {
            const torrents = new Set(find(root, '.torrent-item').filter(isBadTorrent));
            removed = destroyAll(torrents) || removed;
        }

        if (removed) rebuild();
    }

    function start() {
        try {
            guardItemsLine();
            blockDownOnCard();
        } catch (e) { }

        process(document.body);

        new MutationObserver(function (mutations) {
            mutations.forEach(function (m) {
                m.addedNodes.forEach(function (n) {
                    process(n.nodeType === 3 ? n.parentElement : n);
                });
            });
        }).observe(document.body, { childList: true, subtree: true });
    }

    function onBody(fn) {
        if (document.body) fn();
        else document.addEventListener('DOMContentLoaded', fn, { once: true });
    }

    if (!window.Lampa || window.appready) {
        onBody(start);
    } else {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') onBody(start);
        });
    }
})();