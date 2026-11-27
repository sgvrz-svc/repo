(function () {
    'use strict';

    var MIN_SEEDS = 5000;

    // Сравнение без учёта регистра
    var BLOCKED_TITLE_WORDS = [
        'TSRip',
        'CAMRip',
        'TS-Rip',
        'CAM-Rip'
    ];

    function hasBlockedTitleWord(node) {
        var titleElement = node.querySelector(
            '.torrent-item__title, .torrent-item__name'
        );

        var title = (titleElement
            ? titleElement.textContent || ''
            : node.textContent || '').toLowerCase();

        return BLOCKED_TITLE_WORDS.some(function (word) {
            return title.indexOf(word.toLowerCase()) !== -1;
        });
    }

    function hasTooFewSeeds(node) {
        var seedsElement = node.querySelector('.torrent-item__seeds');
        if (!seedsElement) return false;

        var match = (seedsElement.textContent || '').match(/\d+/);
        if (!match) return false;

        return parseInt(match[0], 10) < MIN_SEEDS;
    }

    function shouldRemove(node) {
        return hasTooFewSeeds(node) || hasBlockedTitleWord(node);
    }

    function destroyNode(node) {
        // Делаем элемент неактивным, даже если он остался в старой коллекции
        node.classList.remove('selector', 'focus', 'hover');

        try {
            if (window.$) $(node).off().find('*').off();
        } catch (e) {}

        if (node.parentNode) node.parentNode.removeChild(node);
    }

    var rebuildTimer = null;

    // Заставляем текущий контроллер заново собрать коллекцию элементов
    function rebuildCollection() {
        clearTimeout(rebuildTimer);

        rebuildTimer = setTimeout(function () {
            try {
                if (!window.Lampa || !Lampa.Controller) return;

                var enabled = Lampa.Controller.enabled();
                if (enabled && enabled.name) {
                    Lampa.Controller.toggle(enabled.name);
                }
            } catch (e) {}
        }, 30);
    }

    function processRoot(root) {
        if (!root || root.nodeType !== 1) return;

        var items = [];

        if (root.classList.contains('torrent-item')) items.push(root);

        if (root.querySelectorAll) {
            items.push.apply(items, root.querySelectorAll('.torrent-item'));
        }

        var removed = false;

        items.forEach(function (node) {
            if (!node.parentNode) return;
            if (!shouldRemove(node)) return;

            destroyNode(node);
            removed = true;
        });

        if (removed) rebuildCollection();
    }

    function start() {
        processRoot(document.body);

        var observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                mutation.addedNodes.forEach(processRoot);
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    function init() {
        if (document.body) start();
        else document.addEventListener('DOMContentLoaded', start, { once: true });
    }

    if (window.Lampa) {
        Lampa.Manifest = Lampa.Manifest || {};
        Lampa.Manifest.plugins = Lampa.Manifest.plugins || {};
        Lampa.Manifest.plugins.hide_filtered_torrents = {
            type: 'other',
            name: 'Torrent filters',
            version: '1.4.0',
            description: 'Удаляет торренты по числу сидов и словам в названии'
        };
    }

    if (window.appready) {
        init();
    } else if (window.Lampa) {
        Lampa.Listener.follow('app', function (event) {
            if (event.type === 'ready') init();
        });
    } else {
        init();
    }
})();