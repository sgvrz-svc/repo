(function () {
    'use strict';

    // =====================================================================
    // НАСТРОЙКИ
    // =====================================================================

    const MIN_SEEDS = 3;

    // Максимальный размер раздачи в ГБ (0 — фильтр отключён)
    const MAX_SIZE_GB = 15;

    // Регистр не важен
    const BLOCKED_TITLE_WORDS = [
        'TSRip',
        'CAMRip',
        'TS-Rip',
        'CAM-Rip',
        'TeleSynch'
    ];

    const BLOCKED_TRACKER_WORDS = [
        'toloka',
        'mazepa'
    ];

    // partial: true — искать вхождение текста (иначе точное совпадение)
    const RULES_CONFIG = [
        { container: 'menu',                 elements: ['menu__split'],               level: 0  },
        { container: 'menu',                 elements: ['menu__case', 'nosort'],      level: 0  },
        { container: 'head',                 elements: ['head__body'],                level: 0  },
        { container: 'head',                 elements: ['head__backward'],            level: 0  },
        { container: 'head',                 elements: ['head__logo-icon'],           level: 0  },
        { container: 'head',                 elements: ['head__menu-icon'],           level: 0  },
        { container: 'head',                 elements: ['head__markers'],             level: 0  },
        { container: 'head',                 elements: ['head__time'],                level: 0  },
        { container: 'head__body',           elements: ['head__title'],               level: 1  },
        { container: 'head__actions',        elements: ['black-friday__button'],      level: 0  },
        { container: 'head__actions',        elements: ['open--broadcast'],           level: 0  },
        { container: 'head__actions',        elements: ['open--friends'],             level: 0  },
        { container: 'head__actions',        elements: ['open--profile'],             level: 0  },
        { container: 'head__actions',        elements: ['full--screen'],              level: 0  },
        { container: 'head__actions',        elements: ['notice--icon'],              level: 0  },
        { container: 'full-start-new__buttons',  elements: ['button--book'],          level: 0  },
        { container: 'full-start-new__buttons',  elements: ['button--subscribe'],     level: 0  },
        { container: 'full-start-new__buttons',  elements: ['button--options'],       level: 0  },
        // { container: 'torrent-item',         elements: ['torrent-item__size'],        level: 0  },
        { container: 'torrent-item',         elements: ['torrent-item__grabs'],       level: 0  },
        { container: 'torrent-list',         elements: ['watched-history'],           level: 0  },
        { container: 'full-descr',           elements: ['full-descr__tags'],          level: 0  },
        { container: 'items-line__title',    text: ['Сезон'], partial: true,          level: -2 },
        { container: 'items-line__title',    text: ['Комментарии'],                   level: -2 },
        { container: 'items-line__title',    text: ['Метаданные'],                    level: -2 },
        { container: 'items-line__title',    text: ['Настроения'],                    level: -2 },
        { container: 'items-line__title',    text: ['Режиссер'],                      level: -2 },
        { container: 'items-line__title',    text: ['Актеры'],                        level: -2 },
        { container: 'items-line__title',    text: ['Коллекция'],                     level: -2 },
        { container: 'items-line__title',    text: ['Рекомендации'],                  level: -2 },
        { container: 'items-line__title',    text: ['Похожие'],                       level: -2 },
        { container: 'explorer-card',        elements: ['explorer-card__head'],       level: 0  },
        { container: 'explorer__files',      elements: ['explorer__files-head'],      level: 0  },
        { container: 'explorer__files-body', elements: ['empty'],                     level: -1 }
    ];

    const CONFIG = {
        minSeeds: MIN_SEEDS,
        maxSizeGb: MAX_SIZE_GB,
        blockedTitleWords: BLOCKED_TITLE_WORDS,
        blockedTrackerWords: BLOCKED_TRACKER_WORDS,
        rebuildDelay: 30
    };

    const TORRENT_SELECTORS = {
        item: '.torrent-item',
        title: '.torrent-item__title, .torrent-item__name',
        seeds: '.torrent-item__seeds',
        tracker: '.torrent-item__tracker',
        size: '.torrent-item__size'
    };

    // =====================================================================
    // DOM-утилиты
    // =====================================================================

    // Классы в правиле — «любой из», поэтому через запятую
    function classSelector(classes) {
        return [].concat(classes)
            .map(function (name) { return '.' + CSS.escape(name); })
            .join(',');
    }

    function normalizeText(value) {
        return String(value || '').replace(/\s+/g, ' ').trim().toLowerCase();
    }

    // Сам root (если подходит) + все подходящие потомки
    function queryWithSelf(root, selector) {
        const result = Array.from(root.querySelectorAll(selector));
        if (root.matches(selector)) result.unshift(root);
        return result;
    }

    // Предок, сам root и потомки root, подходящие под селектор
    function findContainers(root, selector) {
        const result = new Set(queryWithSelf(root, selector));
        const ancestor = root.closest(selector);
        if (ancestor) result.add(ancestor);
        return result;
    }

    function resolveTargets(element, level) {
        if (level === 0) return [element];

        if (level < 0) {
            let target = element;

            for (let i = 0; i < -level; i++) {
                target = target.parentElement;
                if (!target) return [];
            }

            return [target];
        }

        let nodes = [element];

        for (let i = 0; i < level; i++) {
            nodes = nodes.reduce(function (acc, node) {
                return acc.concat(Array.from(node.childNodes));
            }, []);
        }

        return nodes;
    }

    function isRemovable(node) {
        return Boolean(
            node &&
            node.isConnected &&
            node !== document.body &&
            node !== document.documentElement
        );
    }

    // =====================================================================
    // Правила интерфейса
    // =====================================================================

    function compileRule(rule) {
        const compiled = {
            containerSelector: classSelector(rule.container),
            level: Math.trunc(Number(rule.level) || 0),
            texts: null,
            partial: Boolean(rule.partial),
            elementSelector: null
        };

        if (rule.text !== undefined) {
            // filter(Boolean) — пустая строка при поиске по вхождению совпала бы со всем
            compiled.texts = [].concat(rule.text).map(normalizeText).filter(Boolean);
        } else {
            compiled.elementSelector = classSelector(rule.elements);
        }

        return compiled;
    }

    const RULES = RULES_CONFIG.map(compileRule);

    function matchesText(rule, containerText) {
        const text = normalizeText(containerText);

        return rule.texts.some(function (t) {
            return rule.partial ? text.indexOf(t) !== -1 : text === t;
        });
    }

    function collectRuleTargets(root, targets) {
        RULES.forEach(function (rule) {
            findContainers(root, rule.containerSelector).forEach(function (container) {
                if (!container.isConnected) return;

                let elements;

                if (rule.texts) {
                    elements = matchesText(rule, container.textContent) ? [container] : [];
                } else {
                    elements = queryWithSelf(container, rule.elementSelector);
                }

                elements.forEach(function (element) {
                    resolveTargets(element, rule.level).forEach(function (target) {
                        if (isRemovable(target)) targets.add(target);
                    });
                });
            });
        });
    }

    // =====================================================================
    // Удаление и навигация
    // =====================================================================

    function destroyNode(target) {
        if (target.nodeType === 1) {
            const nodes = [target].concat(Array.from(target.querySelectorAll('*')));

            nodes.forEach(function (node) {
                node.classList.remove('selector', 'focus', 'hover');
            });

            try {
                if (window.$) {
                    const $target = $(target);
                    $target.find('*').off();
                    $target.off();
                }
            } catch (e) { }
        }

        target.remove();
    }

    function destroyAll(targets) {
        let removed = false;

        targets.forEach(function (target) {
            if (!target.isConnected) return;

            destroyNode(target);
            removed = true;
        });

        return removed;
    }

    let rebuildTimer = null;

    function scheduleRebuild() {
        clearTimeout(rebuildTimer);

        rebuildTimer = setTimeout(function () {
            try {
                const controller = window.Lampa && Lampa.Controller;
                if (!controller || !controller.enabled) return;

                const enabled = controller.enabled();
                if (!enabled || !enabled.name) return;

                // 1. Запоминаем живой фокус ДО пересборки
                const focused = document.querySelector('.focus');
                const keep = (focused && focused.isConnected && focused.classList.contains('selector'))
                    ? focused
                    : null;

                // 2. Пересобираем коллекцию активного контроллера.
                //    Сначала пробуем пересобрать напрямую без toggle —
                //    это убирает лишний перескок фокуса на первый элемент
                let rebuilt = false;

                try {
                    const ctrl = enabled.controller || enabled.html;
                    const root = ctrl && (ctrl.length !== undefined ? ctrl[0] : ctrl);

                    if (root && root.nodeType === 1 && root.isConnected) {
                        controller.collectionSet(root, false, true);
                        rebuilt = true;
                    }
                } catch (e) { }

                // 3. Запасной путь — переактивация контроллера
                if (!rebuilt) controller.toggle(enabled.name);

                // 4. Возвращаем фокус на прежний элемент —
                //    hover:focus заставит scroll пересчитаться под новую разметку
                if (keep && keep.isConnected && keep.classList.contains('selector')) {
                    controller.collectionFocus(keep);
                }
            } catch (e) { }
        }, CONFIG.rebuildDelay);
    }

    function updateHeights() {
        try {
            if (window.Lampa && Lampa.Layer && Lampa.Layer.update) {
                Lampa.Layer.update();
            }
        } catch (e) { }
    }

    // =====================================================================
    // Фильтр торрентов
    // =====================================================================

    function getText(node, selector) {
        const element = node.querySelector(selector);
        return element ? (element.textContent || '') : '';
    }

    function hasBlockedTitleWord(node) {
        if (!CONFIG.blockedTitleWords.length) return false;

        const title = getText(node, TORRENT_SELECTORS.title).toLowerCase();

        return CONFIG.blockedTitleWords.some(function (word) {
            return title.indexOf(String(word).toLowerCase()) !== -1;
        });
    }

    function hasBlockedTrackerWord(node) {
        if (!CONFIG.blockedTrackerWords.length) return false;

        const tracker = getText(node, TORRENT_SELECTORS.tracker).toLowerCase();

        return CONFIG.blockedTrackerWords.some(function (word) {
            return tracker.indexOf(String(word).toLowerCase()) !== -1;
        });
    }

    function hasTooFewSeeds(node) {
        const seedsElement = node.querySelector(TORRENT_SELECTORS.seeds);
        if (!seedsElement) return false;

        const match = (seedsElement.textContent || '').match(/\d+/);
        return Boolean(match) && parseInt(match[0], 10) < CONFIG.minSeeds;
    }

    // Размер в ГБ из текста вида "12.5 GB", "15,3 Гб", "800 MB"; null — не распознан
    const SIZE_REGEX = /(\d+(?:[.,]\d+)?)\s*(tb|тб|gb|гб|mb|мб|kb|кб)/i;

    const SIZE_TO_GB = {
        tb: 1024,
        'тб': 1024,
        gb: 1,
        'гб': 1,
        mb: 1 / 1024,
        'мб': 1 / 1024,
        kb: 1 / (1024 * 1024),
        'кб': 1 / (1024 * 1024)
    };

    function parseSizeGb(text) {
        const match = String(text || '').match(SIZE_REGEX);
        if (!match) return null;

        const value = parseFloat(match[1].replace(',', '.'));
        const factor = SIZE_TO_GB[match[2].toLowerCase()];

        if (isNaN(value) || !factor) return null;
        return value * factor;
    }

    function isTooBig(node) {
        if (!(CONFIG.maxSizeGb > 0)) return false;

        const sizeElement = node.querySelector(TORRENT_SELECTORS.size);
        if (!sizeElement) return false;

        const sizeGb = parseSizeGb(sizeElement.textContent);
        return sizeGb !== null && sizeGb > CONFIG.maxSizeGb;
    }

    function collectTorrentTargets(root, targets) {
        queryWithSelf(root, TORRENT_SELECTORS.item).forEach(function (node) {
            if (
                hasTooFewSeeds(node) ||
                isTooBig(node) ||
                hasBlockedTitleWord(node) ||
                hasBlockedTrackerWord(node)
            ) {
                targets.add(node);
            }
        });
    }

    // =====================================================================
    // Обработка и запуск
    // =====================================================================

    function process(root) {
        if (!root || root.nodeType !== 1) return;

        const uiTargets = new Set();
        collectRuleTargets(root, uiTargets);
        const removedUi = destroyAll(uiTargets);

        let removedTorrents = false;

        if (root.isConnected) {
            const torrentTargets = new Set();
            collectTorrentTargets(root, torrentTargets);
            removedTorrents = destroyAll(torrentTargets);
        }

        if (removedUi || removedTorrents) {
            updateHeights();
            scheduleRebuild();
        }
    }

    function observe() {
        let frame = null;
        const roots = new Set();

        const observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                if (mutation.type !== 'childList' || !mutation.addedNodes.length) return;

                mutation.addedNodes.forEach(function (node) {
                    roots.add(node.nodeType === 1 ? node : (node.parentElement || document.body));
                });
            });

            if (!frame) {
                frame = requestAnimationFrame(function () {
                    frame = null;
                    roots.forEach(process);
                    roots.clear();
                });
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }

    function start() {
        process(document.body);
        observe();
    }

    function whenBodyReady(callback) {
        if (document.body) callback();
        else document.addEventListener('DOMContentLoaded', callback, { once: true });
    }

    function registerManifest() {
        Lampa.Manifest = Lampa.Manifest || {};
        Lampa.Manifest.plugins = Lampa.Manifest.plugins || {};
        Lampa.Manifest.plugins.cleanup_ui_torrents = {
            type: 'other',
            name: 'UI cleanup + torrent filters',
            version: '2.6.0',
            description: 'Удаляет элементы интерфейса и торренты по сидам, размеру и словам в названии'
        };
    }

    function init() {
        if (window.Lampa) registerManifest();

        if (window.appready || !window.Lampa) {
            whenBodyReady(start);
        } else {
            Lampa.Listener.follow('app', function (event) {
                if (event.type === 'ready') whenBodyReady(start);
            });
        }
    }

    init();
})();
