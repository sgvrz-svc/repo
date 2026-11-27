(function () {
    'use strict';

    const rules = [
        {
            container: 'head',
            elements: ['head__body'],
            level: 0
        },
        {
            container: 'menu',
            elements: ['menu__split'],
            level: 0
        },
        {
            container: 'menu',
            elements: ['menu__case', 'nosort'],
            level: 0
        },
        {
            container: 'explorer__files',
            elements: ['explorer__files-head'],
            level: 0
        },
        {
            container: 'explorer__files-body',
            elements: ['empty'],
            level: -1
        },
        {
            container: 'torrent-list',
            elements: ['watched-history', 'selector'],
            level: 0
        }
    ];

    // Делаем элемент (и всё внутри) неактивным для контроллера и удаляем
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

    let rebuildTimer = null;

    // Заставляем активный контроллер заново собрать коллекцию элементов
    function rebuildCollection() {
        clearTimeout(rebuildTimer);

        rebuildTimer = setTimeout(function () {
            try {
                if (!window.Lampa || !Lampa.Controller) return;

                const enabled = Lampa.Controller.enabled();

                if (enabled && enabled.name) {
                    Lampa.Controller.toggle(enabled.name);
                }
            } catch (e) {}
        }, 30);
    }

    // Возвращает true, если что-то удалили
    function processContainer(container, rule) {
        const selector = rule.elements
            .map(function (className) {
                return '.' + CSS.escape(className);
            })
            .join('');

        const elements = [];

        if (container.matches(selector)) {
            elements.push(container);
        }

        elements.push(...container.querySelectorAll(selector));

        // Сначала собираем цели без дублей, потом удаляем
        const targets = new Set();

        elements.forEach(function (element) {
            let target = element;

            for (let i = 0; i < Math.abs(rule.level); i++) {
                if (!target.parentElement) return;
                target = target.parentElement;
            }

            if (
                target === document.body ||
                target === document.documentElement ||
                !target.isConnected
            ) {
                return;
            }

            targets.add(target);
        });

        let removed = false;

        targets.forEach(function (target) {
            // Мог уже удалиться вместе с родителем, удалённым ранее
            if (!target.isConnected) return;

            destroyNode(target);
            removed = true;
        });

        return removed;
    }

    function process(root) {
        if (!root || root.nodeType !== 1) return;

        let removedAny = false;

        rules.forEach(function (rule) {
            const containerSelector = '.' + CSS.escape(rule.container);
            const containers = new Set();

            const ancestor = root.closest(containerSelector);
            if (ancestor) containers.add(ancestor);

            if (root.matches(containerSelector)) {
                containers.add(root);
            }

            root.querySelectorAll(containerSelector).forEach(function (container) {
                containers.add(container);
            });

            containers.forEach(function (container) {
                if (!container.isConnected) return;
                if (processContainer(container, rule)) removedAny = true;
            });
        });

        if (removedAny) rebuildCollection();
    }

    function start() {
        process(document.body);

        const observer = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                mutation.addedNodes.forEach(function (node) {
                    if (node.nodeType === 1) {
                        process(node);
                    }
                });
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    if (document.body) {
        start();
    } else {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    }
})();