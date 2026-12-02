(function () {
    'use strict';

    const MIN_SEEDS = 3;
    const MAX_SIZE_GB = 15;
    const BLOCKED_TITLE = ['tsrip', 'camrip', 'telesynch', 'telecine', 'ts-rip', 'cam-rip', 'tele-synch', 'tele-cine'];
    const BLOCKED_TRACKER = ['toloka', 'mazepa'];
    const RULES = [
        // { container: '.head__body', selector: '.head__title', level: 1 },
        // { container: '.menu', selector: '.menu__split, .menu__case.nosort' },
        // { container: '.head', selector: '.head__body, .head__backward, .head__logo-icon, .head__menu-icon, .head__markers, .head__time' },
        // { container: '.head__actions', selector: '.black-friday__button, .open--broadcast, .open--friends, .open--profile, .full--screen, .notice--icon' },
        // { container: '.full-start-new__buttons', selector: '.button--book, .button--subscribe, .button--options' },
        { container: '.torrent-item', selector: '.torrent-item__grabs' },
        { container: '.torrent-list', selector: '.watched-history' },
        { container: '.explorer-card', selector: '.explorer-card__head' },
        { container: '.explorer__files', selector: '.explorer__files-head' },
        { container: '.explorer__files-body', selector: '.empty', level: -1 },
        // { container: '.full-descr', selector: '.full-descr__tags' },
        // { container: '.items-line__title', level: -2, partial: true, text: ['сезон'] },
        // {
        //     container: '.items-line__title', level: -2,
        //     text: ['комментарии', 'метаданные', 'настроения', 'коллекция', 'рекомендации', 'похожие']
        //     // 'режиссер', 'актеры',
        // }
    ];

    const SIZE_REGEX = /(\d+(?:[.,]\d+)?)\s*(tb|тб|gb|гб)/i;

    let cardLink = null;
    let warned = false;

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

    function findHolder(root) {
        const seen = new Set();
        const queue = [[root, 0]];

        while (queue.length) {
            const entry = queue.shift();
            const obj = entry[0];

            if (!obj || typeof obj !== 'object' || obj.nodeType || obj.jquery || seen.has(obj)) continue;
            seen.add(obj);

            if (Array.isArray(obj.items) && obj.items.some(function (i) { return i && typeof i.render === 'function'; })) {
                return obj;
            }

            if (entry[1] < 2) {
                Object.keys(obj).forEach(function (key) {
                    try { queue.push([obj[key], entry[1] + 1]); } catch (e) { }
                });
            }
        }

        return null;
    }

    function syncItems() {
        if (!cardLink) return;

        const holder = findHolder(cardLink);

        if (!holder) {
            if (!warned) console.warn('[cleanup] список блоков карточки не найден');
            warned = true;
            return;
        }

        const items = holder.items;
        const current = items[holder.active];

        const alive = items.filter(function (item) {
            try {
                return !item || typeof item.render !== 'function' || item.render(true).isConnected;
            } catch (e) {
                return true;
            }
        });

        if (alive.length === items.length) return;

        Array.prototype.splice.apply(items, [0, items.length].concat(alive));

        const index = alive.indexOf(current);
        holder.active = index >= 0 ? index : Math.max(0, Math.min(holder.active, alive.length - 1));
    }

    let timer;

    function rebuild() {
        clearTimeout(timer);
        timer = setTimeout(function () {
            try {
                syncItems();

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
        try {
            Lampa.Listener.follow('full', function (e) {
                if (e.type === 'build' && e.link && e.link !== cardLink) {
                    cardLink = e.link;
                    warned = false;
                }
            });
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