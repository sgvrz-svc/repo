(function () {
    'use strict';

    // =====================================================================
    // Настройки
    // =====================================================================

    const CONFIG = {
        // Торренты с числом сидов меньше этого значения удаляются
        minSeeds: 5,

        // Слова в названии торрента (без учёта регистра)
        blockedTitleWords: ['TSRip', 'CAMRip', 'TS-Rip', 'CAM-Rip'],

        // Задержка перед пересборкой навигации после удаления, мс
        rebuildDelay: 30
    };

    // container — класс контейнера, внутри которого ищем.
    // elements  — классы, которые должны быть у элемента одновременно.
    // level     — на сколько уровней вверх подняться перед удалением
    //             (знак игнорируется: -1 и 1 означают одно и то же).
    const RULES = [
        { container: 'head',                 elements: ['head__head__backward'],      level: 0 },
        { container: 'head',                 elements: ['head__logo-icon'],           level: 0 },
        { container: 'head',                 elements: ['head__menu-icon'],           level: 0 },
        { container: 'head',                 elements: ['head__markers'],             level: 0 },
        { container: 'head',                 elements: ['head__time'],                level: 0 },

        { container: 'head__actions',        elements: ['black-friday__button'],      level: 0 },
        { container: 'head__actions',        elements: ['open--broadcast'],           level: 0 },
        { container: 'head__actions',        elements: ['notice--icon'],              level: 0 },
        { container: 'head__actions',        elements: ['open--friends'],             level: 0 },
        { container: 'head__actions',        elements: ['open--open--profile'],       level: 0 },
        { container: 'head__actions',        elements: ['full--screen'],              level: 0 },

        { container: 'torrent-list',         elements: ['watched-history'],           level: 0 }

        // { container: 'menu',                 elements: ['menu__split'],               level: 0 },
        // { container: 'menu',                 elements: ['menu__case', 'nosort'],      level: 0 },
        // { container: 'explorer-card',        elements: ['explorer-card__head'],       level: 0 },

        // { container: 'explorer__files',      elements: ['explorer__files-head'],      level: 0 },
        // { container: 'explorer__files-body', elements: ['empty'],                     level: -1 }

        
    ].map(compileRule);

    const TORRENT_SELECTORS = {
        item: '.torrent-item',
        title: '.torrent-item__title, .torrent-item__name',
        seeds: '.torrent-item__seeds'
    };

    // =====================================================================
    // DOM-утилиты
    // =====================================================================

    function classSelector(classes) {
        return [].concat(classes)
            .map(function (name) { return '.' + CSS.escape(name); })
            .join('');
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

    function climb(element, levels) {
        let target = element;

        for (let i = 0; i < levels; i++) {
            target = target.parentElement;
            if (!target) return null;
        }

        return target;
    }

    function isRemovable(element) {
        return Boolean(
            element &&
            element.isConnected &&
            element !== document.body &&
            element !== document.documentElement
        );
    }

    // =====================================================================
    // Удаление и навигация
    // =====================================================================

    // Убираем элемент и всё внутри из навигации Lampa, затем удаляем из DOM
    function destroyNode(target) {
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
        } catch (e) {}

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
    function scheduleRebuild() {
        clearTimeout(rebuildTimer);

        rebuildTimer = setTimeout(function () {
            try {
                const controller = window.Lampa && Lampa.Controller;
                const enabled = controller && controller.enabled();

                if (enabled && enabled.name) controller.toggle(enabled.name);
            } catch (e) {}
        }, CONFIG.rebuildDelay);
    }

    // =====================================================================
    // Правила интерфейса
    // =====================================================================

    function compileRule(rule) {
        return {
            containerSelector: classSelector(rule.container),
            elementSelector: classSelector(rule.elements),
            levels: Math.abs(rule.level)
        };
    }

    function collectRuleTargets(root, targets) {
        RULES.forEach(function (rule) {
            findContainers(root, rule.containerSelector).forEach(function (container) {
                if (!container.isConnected) return;

                queryWithSelf(container, rule.elementSelector).forEach(function (element) {
                    const target = climb(element, rule.levels);
                    if (isRemovable(target)) targets.add(target);
                });
            });
        });
    }

    // =====================================================================
    // Фильтр торрентов
    // =====================================================================

    function getText(node, selector) {
        const element = node.querySelector(selector);
        return (element || node).textContent || '';
    }

    function hasBlockedTitleWord(node) {
        const title = getText(node, TORRENT_SELECTORS.title).toLowerCase();

        return CONFIG.blockedTitleWords.some(function (word) {
            return title.indexOf(word.toLowerCase()) !== -1;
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
            if (hasTooFewSeeds(node) || hasBlockedTitleWord(node)) {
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
                mutation.addedNodes.forEach(process);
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
            version: '2.1.0',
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