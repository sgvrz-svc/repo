(function () {
    'use strict';

    const MIN_SEEDS = 3;
    const MAX_SIZE_GB = 15;
    const BLOCKED_TITLE = ['tsrip', 'camrip', 'ts-rip', 'cam-rip', 'telesynch'];
    const BLOCKED_TRACKER = ['toloka', 'mazepa'];

    const RULES = [
        { container: 'menu',                    elements: ['menu__split'],           level: 0  },
        { container: 'menu',                    elements: ['menu__case', 'nosort'],  level: 0  },
        { container: 'head',                    elements: ['head__body'],            level: 0  },
        { container: 'head',                    elements: ['head__backward'],        level: 0  },
        { container: 'head',                    elements: ['head__logo-icon'],       level: 0  },
        { container: 'head',                    elements: ['head__menu-icon'],       level: 0  },
        { container: 'head',                    elements: ['head__markers'],         level: 0  },
        { container: 'head',                    elements: ['head__time'],            level: 0  },
        { container: 'head__body',              elements: ['head__title'],           level: 1  },
        { container: 'head__actions',           elements: ['black-friday__button'],  level: 0  },
        { container: 'head__actions',           elements: ['open--broadcast'],       level: 0  },
        { container: 'head__actions',           elements: ['open--friends'],         level: 0  },
        { container: 'head__actions',           elements: ['open--profile'],         level: 0  },
        { container: 'head__actions',           elements: ['full--screen'],          level: 0  },
        { container: 'head__actions',           elements: ['notice--icon'],          level: 0  },
        { container: 'full-start-new__buttons', elements: ['button--book'],          level: 0  },
        { container: 'full-start-new__buttons', elements: ['button--subscribe'],     level: 0  },
        { container: 'full-start-new__buttons', elements: ['button--options'],       level: 0  },
        { container: 'torrent-item',            elements: ['torrent-item__grabs'],   level: 0  },
        { container: 'torrent-list',            elements: ['watched-history'],       level: 0  },
        { container: 'full-descr',              elements: ['full-descr__tags'],      level: 0  },
        { container: 'items-line__title',       text: ['Сезон'], partial: true,      level: -2 },
        { container: 'items-line__title',       text: ['Комментарии'],               level: -2 },
        { container: 'items-line__title',       text: ['Метаданные'],                level: -2 },
        { container: 'items-line__title',       text: ['Настроения'],                level: -2 },
        { container: 'items-line__title',       text: ['Режиссер'],                  level: -2 },
        { container: 'items-line__title',       text: ['Актеры'],                    level: -2 },
        { container: 'items-line__title',       text: ['Коллекция'],                 level: -2 },
        { container: 'items-line__title',       text: ['Рекомендации'],              level: -2 },
        { container: 'items-line__title',       text: ['Похожие'],                   level: -2 },
        { container: 'explorer-card',           elements: ['explorer-card__head'],   level: 0  },
        { container: 'explorer__files',         elements: ['explorer__files-head'],  level: 0  },
        { container: 'explorer__files-body',    elements: ['empty'],                 level: -1 }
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