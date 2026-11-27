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

    // Возвращает true, если что-то удалили
    function processRoot(root) {
        if (!root || root.nodeType !== 1) return false;

        var items = [];

        if (root.classList.contains('torrent-item')) items.push(root);

        if (root.querySelectorAll) {
            items.push.apply(items, root.querySelectorAll('.torrent-item'));
        }

        var removedFrom = null;

        items.forEach(function (node) {
            if (!node.parentNode) return;
            if (!shouldRemove(node)) return;

            removedFrom = node.parentNode;
            node.parentNode.removeChild(node);
        });

        if (removedFrom) refreshFocus(removedFrom);

        return !!removedFrom;
    }

    var focusTimer = null;

    // Обновляем коллекцию контроллера, чтобы пульт не ссылался на удалённые элементы
    function refreshFocus(parent) {
        clearTimeout(focusTimer);

        focusTimer = setTimeout(function () {
            try {
                if (!window.Lampa || !Lampa.Controller) return;

                var scope = parent.closest('.explorer__files-body, .torrent-list') || parent;
                if (!scope.isConnected) return;

                var first = scope.querySelector('.selector');
                if (!first) return;

                var collection = window.$ ? $(scope) : scope;

                Lampa.Controller.collectionSet(collection);
                Lampa.Controller.collectionFocus(first, collection);
            } catch (e) {}
        }, 50);
    }

    function start() {
        processRoot(document.body);

        var observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                mutation.addedNodes.forEach(function (node) {
                    processRoot(node);
                });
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
            version: '1.3.0',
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