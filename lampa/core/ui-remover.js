(function () {
    'use strict';

    // =====================================================================
    // Параметры из URL скрипта (должно быть прочитано синхронно)
    // =====================================================================

    const params = new URL(document.currentScript.src).searchParams;

    function readJson(name, fallback) {
        try {
            const raw = params.get(name);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    const CONFIG = {
        minSeeds: Number(params.get('minSeeds')) || 0,
        blockedTitleWords: readJson('blockedTitleWords', []),
        blockedTrackerWords: readJson('blockedTrackerWords', []),
        rebuildDelay: 30
    };

    const TORRENT_SELECTORS = {
        item: '.torrent-item',
        title: '.torrent-item__title, .torrent-item__name',
        seeds: '.torrent-item__seeds',
        tracker: '.torrent-item__tracker'
    };

    // =====================================================================
    // DOM-утилиты
    // =====================================================================

    function classSelector(classes) {
        return [].concat(classes)
            .map(function (name) { return '.' + CSS.escape(name); })
            .join('');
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

    // level = 0 : сам элемент
    // level < 0 : подняться на |level| родителей
    // level > 0 : спуститься на level уровней вглубь (включая текстовые узлы)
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

    // Два вида правил:
    //   { container, elements, level } - элементы с классами `elements` внутри `container`
    //   { container, text,     level } - сам элемент с классом `container`, если его текст
    //                                    совпадает (без учёта регистра) с одним из `text`
    function compileRule(rule) {
        const compiled = {
            containerSelector: classSelector(rule.container),
            level: Math.trunc(Number(rule.level) || 0),
            texts: null,
            elementSelector: null
        };

        if (rule.text !== undefined) {
            compiled.texts = [].concat(rule.text).map(normalizeText);
        } else {
            compiled.elementSelector = classSelector(rule.elements);
        }

        return compiled;
    }

    const RULES = readJson('rules', []).map(compileRule);

    function collectRuleTargets(root, targets) {
        RULES.forEach(function (rule) {
            findContainers(root, rule.containerSelector).forEach(function (container) {
                if (!container.isConnected) return;

                let elements;

                if (rule.texts) {
                    // Правило по тексту: проверяем сам элемент
                    elements = rule.texts.indexOf(normalizeText(container.textContent)) !== -1
                        ? [container]
                        : [];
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

    // Убираем элемент и всё внутри из навигации Lampa, затем удаляем из DOM
    function destroyNode(target) {
        // Текстовые и прочие не-элементы: просто удаляем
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
            // Мог исчезнуть вместе с ранее удалённым родителем
            if (!target.isConnected) return;

            destroyNode(target);
            removed = true;
        });

        return removed;
    }

    let rebuildTimer = null;

    // Просим активный контроллер заново собрать коллекцию элементов
    let rebuildTimer = null;

    // Пересчёт слоёв и размеров после удаления элементов
    function refreshLayout() {
        try {
            if (window.Lampa && Lampa.Layer) {
                if (Lampa.Layer.update) Lampa.Layer.update();

                const active = Lampa.Activity && Lampa.Activity.active();
                if (Lampa.Layer.visible && active && active.activity) {
                    Lampa.Layer.visible(active.activity.render());
                }
            }
        } catch (e) { }

        try {
            window.dispatchEvent(new Event('resize'));
        } catch (e) { }
    }

    // Просим Lampa пересчитать раскладку и заново собрать коллекцию элементов
    function scheduleRebuild() {
        clearTimeout(rebuildTimer);

        rebuildTimer = setTimeout(function () {
            refreshLayout();

            try {
                const controller = window.Lampa && Lampa.Controller;
                const enabled = controller && controller.enabled();

                if (enabled && enabled.name) controller.toggle(enabled.name);
            } catch (e) { }
        }, CONFIG.rebuildDelay);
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

    function collectTorrentTargets(root, targets) {
        queryWithSelf(root, TORRENT_SELECTORS.item).forEach(function (node) {
            if (hasTooFewSeeds(node) || hasBlockedTitleWord(node) || hasBlockedTrackerWord(node)) {
                targets.add(node);
            }
        });
    }

    // =====================================================================
    // Обработка и запуск
    // =====================================================================

    function process(root) {
        if (!root || root.nodeType !== 1) return;

        // Сначала правила интерфейса: если контейнер удалён,
        // торренты внутри него уже не обрабатываются
        const uiTargets = new Set();
        collectRuleTargets(root, uiTargets);
        const removedUi = destroyAll(uiTargets);

        let removedTorrents = false;

        if (root.isConnected) {
            const torrentTargets = new Set();
            collectTorrentTargets(root, torrentTargets);
            removedTorrents = destroyAll(torrentTargets);
        }

        if (removedUi || removedTorrents) scheduleRebuild();
    }

    function observe() {
        const observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                mutation.addedNodes.forEach(function (node) {
                    // Новый текстовый узел (например, заголовок) обрабатываем через родителя
                    process(node.nodeType === 3 ? node.parentElement : node);
                });
            });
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
            version: '2.3.0',
            description: 'Удаляет элементы интерфейса и торренты по сидам и словам в названии'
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