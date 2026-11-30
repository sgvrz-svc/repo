(function () {
    'use strict';

    // =====================================================================
    // НАСТРОЙКИ
    // =====================================================================

    const AUTOLOAD = {
        enabled: true,
        delay: 350,      // пауза между шагами, мс
        maxSteps: 40,    // максимум шагов на один экран
        idleLimit: 3,    // сколько шагов подряд без новых элементов до остановки
        wheelDelta: 600  // «сила» прокрутки за шаг
    };

    const ITEM_SELECTOR = '.card, .torrent-item, .torrent-file';
    const ACTIVITY_SELECTOR = '.activity--active';

    // =====================================================================
    // Состояние
    // =====================================================================

    let timer = null;
    let currentActivity = null;
    let steps = 0;
    let idle = 0;
    let lastCount = -1;

    function resetState(activity) {
        currentActivity = activity;
        steps = 0;
        idle = 0;
        lastCount = -1;
    }

    // =====================================================================
    // Подгрузка
    // =====================================================================

    function countItems(activity) {
        return activity.querySelectorAll(ITEM_SELECTOR).length;
    }

    // Lampa листает через transform, поэтому имитируем колесо мыши
    // на всех .scroll активного экрана: это запускает её штатную подгрузку
    function pushScroll(activity) {
        activity.querySelectorAll('.scroll').forEach(function (element) {
            element.dispatchEvent(new WheelEvent('wheel', {
                deltaY: AUTOLOAD.wheelDelta,
                bubbles: true,
                cancelable: true
            }));
        });
    }

    function tick() {
        timer = null;

        const activity = document.querySelector(ACTIVITY_SELECTOR);
        if (!activity) return;

        // Новый экран: счётчики с нуля
        if (activity !== currentActivity) resetState(activity);

        if (steps >= AUTOLOAD.maxSteps) return;

        const count = countItems(activity);
        idle = count === lastCount ? idle + 1 : 0;
        lastCount = count;

        if (idle >= AUTOLOAD.idleLimit) return;

        steps++;
        pushScroll(activity);
        schedule();
    }

    function schedule() {
        if (!AUTOLOAD.enabled || timer) return;
        timer = setTimeout(tick, AUTOLOAD.delay);
    }

    // =====================================================================
    // Запуск
    // =====================================================================

    function observe() {
        const observer = new MutationObserver(function () {
            // Любое изменение DOM (новая порция, смена экрана) снова запускает цикл
            schedule();
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }

    function start() {
        observe();
        schedule();
    }

    function whenBodyReady(callback) {
        if (document.body) callback();
        else document.addEventListener('DOMContentLoaded', callback, { once: true });
    }

    function registerManifest() {
        Lampa.Manifest = Lampa.Manifest || {};
        Lampa.Manifest.plugins = Lampa.Manifest.plugins || {};
        Lampa.Manifest.plugins.autoload_content = {
            type: 'other',
            name: 'Autoload content',
            version: '1.0.0',
            description: 'Автоматически подгружает контент без прокрутки'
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