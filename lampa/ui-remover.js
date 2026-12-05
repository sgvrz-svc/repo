(function () {
    'use strict';

    const MIN_SEEDS = 0;
    const MAX_SIZE_GB = 1024;
    const BLOCKED_TITLE = ['tsrip', 'camrip', 'telesynch', 'telecine', 'ts-rip', 'cam-rip', 'tele-synch', 'tele-cine'];
    const BLOCKED_TRACKER = ['toloka', 'mazepa'];
    const RULES = [
        { container: '.head',                    selector: '.head__backward',                                     },
        { container: '.head',                    selector: '.head__logo-icon',                                    },
        { container: '.head',                    selector: '.head__menu-icon',                                    },
        { container: '.head',                    selector: '.head__markers',                                      },
        { container: '.head',                    selector: '.head__time' ,                                        },
        { container: '.head__actions',           selector: '.black-friday__button',                               },
        { container: '.head__actions',           selector: '.open--broadcast',                                    },
        { container: '.head__actions',           selector: '.open--friends',                                      },
        { container: '.head__actions',           selector: '.open--profile',                                      },
        { container: '.head__actions',           selector: '.full--screen',                                       },
        { container: '.head__actions',           selector: '.notice--icon',                                       },
        { container: '.menu',                    selector: '.menu__item[data-action="about"]'                     },
        { container: '.menu',                    selector: '.menu__item[data-action="console"]'                   },
        { container: '.full-start-new__buttons', selector: '.button--options'                                     },
        { container: '.torrent-item',            selector: '.torrent-item__grabs',                                },
        { container: '.torrent-list',            selector: '.watched-history',                                    },
        { container: '.explorer__files',         selector: '.explorer__files-head',                               },
        { container: '.explorer__files-body',    selector: '.empty',                                        up: 1 }, 
        { container: '.search__body',            selector: '.head-backward__button',                              }, 
        { container: '.search__body',            selector: '.simple-keyboard-mic',                                }, 
        { container: '.search__body',            selector: '.search-source__tab',    text: 'AI-ассистент',  up: 1 },
    ];
    const SIZE_REGEX = /(\d+(?:[.,]\d+)?)\s*(tb|тб|gb|гб)/i;

    let cardLink = null;
    let timer;

    const find = (root, sel) => {
        const set = new Set(root.querySelectorAll(sel));
        if (root.matches(sel)) set.add(root);
        return [...set];
    };

    const text = (node, sel) => (node.querySelector(sel) || {}).textContent || '';
    const hasWord = (str, words) => words.some((w) => str.toLowerCase().includes(w));

    function collectUi(root) {
        const targets = new Set();
        RULES.forEach(({ container, selector, up = 0, text: targetText }) => {
            const containers = new Set(find(root, container));
            const parent = root.closest(container);
            if (parent) containers.add(parent);

            containers.forEach((c) => find(c, selector).forEach((el) => {
                if (targetText && !el.textContent.includes(targetText)) {
                    return;
                }
                for (let i = 0; i < up && el; i++) el = el.parentElement;
                if (el) targets.add(el);
            }));
        });
        return targets;
    }

    function isBadTorrent(node) {
        const seeds = text(node, '.torrent-item__seeds').match(/\d+/);
        const size = text(node, '.torrent-item__size').match(SIZE_REGEX);
        const gb = size ? parseFloat(size[1].replace(',', '.')) * (/^(tb|тб)$/i.test(size[2]) ? 1024 : 1) : 0;

        return (
            (seeds && +seeds[0] < MIN_SEEDS) ||
            (MAX_SIZE_GB && gb > MAX_SIZE_GB) ||
            hasWord(text(node, '.torrent-item__title, .torrent-item__name'), BLOCKED_TITLE) ||
            hasWord(text(node, '.torrent-item__tracker'), BLOCKED_TRACKER)
        );
    }

    function destroyAll(targets) {
        let removed = false;
        targets.forEach((node) => {
            if (!node.isConnected) return;

            [node, ...node.querySelectorAll('*')].forEach((n) => n.classList.remove('selector', 'focus', 'hover'));
            if (window.$) $(node).find('*').off().end().off();

            node.remove();
            removed = true;
        });
        return removed;
    }

    function findHolder(root) {
        const seen = new Set();
        const queue = [[root, 0]];

        while (queue.length) {
            const [obj, depth] = queue.shift();
            if (!obj || typeof obj !== 'object' || obj.nodeType || obj.jquery || seen.has(obj)) continue;
            seen.add(obj);

            if (Array.isArray(obj.items) && obj.items.some((i) => i && typeof i.render === 'function')) return obj;

            if (depth < 2) {
                Object.keys(obj).forEach((k) => queue.push([obj[k], depth + 1]));
            }
        }
        return null;
    }

    function syncItems() {
        const holder = cardLink && findHolder(cardLink);
        if (!holder) return;

        const items = holder.items;
        const current = items[holder.active];
        const alive = items.filter((i) => {
            try { return !i || typeof i.render !== 'function' || i.render(true).isConnected; }
            catch (e) { return true; }
        });
        if (alive.length === items.length) return;

        items.splice(0, items.length, ...alive);
        const index = alive.indexOf(current);
        holder.active = index >= 0 ? index : Math.max(0, Math.min(holder.active, alive.length - 1));
    }

    function rebuild() {
        clearTimeout(timer);
        timer = setTimeout(() => {
            try {
                syncItems();
                const enabled = Lampa.Controller.enabled();
                if (enabled && enabled.name) Lampa.Controller.toggle(enabled.name);
            } catch (e) { }
        }, 30);
    }

    function process(root) {
        if (!root || root.nodeType !== 1) return;

        let removed = destroyAll(collectUi(root));
        if (root.isConnected) removed = destroyAll(new Set(find(root, '.torrent-item').filter(isBadTorrent))) || removed;
        if (removed) rebuild();
    }

    function start() {
        Lampa.Listener.follow('full', (e) => {
            if (e.type === 'build' && e.link) cardLink = e.link;
        });

        process(document.body);

        new MutationObserver((mutations) => {
            mutations.forEach((m) => m.addedNodes.forEach((n) => process(n)));
        }).observe(document.body, { childList: true, subtree: true });
    }

    const onBody = (fn) => document.body ? fn() : document.addEventListener('DOMContentLoaded', fn, { once: true });

    if (!window.Lampa || window.appready) onBody(start);
    else Lampa.Listener.follow('app', (e) => { if (e.type === 'ready') onBody(start); });
})();