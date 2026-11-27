(function () {
    'use strict';

    // =====================================================================
    // Настройки
    // =====================================================================

    const PLUGIN_ID = 'torrent_styles_mod';
    const STYLE_ID = 'torrent-styles-mod-style';

    const THRESHOLDS = {
        highSeeds: 10,   // сидов больше этого значения — подсветка
        highBitrate: 50  // битрейт больше этого значения — подсветка
    };

    const ACCENT = '#1aff00';

    const STYLES = {
        '.torrent-item__seeds span.high-seeds': {
            color: '#00b300',
            'font-weight': 'bold'
        },
        '.torrent-item__bitrate span.high-bitrate': {
            color: '#b30000',
            'font-weight': 'bold'
        },
        '.torrent-item.selector.focus': {
            'box-shadow': '0 0 0 0.3em ' + ACCENT
        },
        '.torrent-serial.selector.focus': {
            'box-shadow': '0 0 0 0.25em ' + ACCENT
        },
        '.torrent-file.selector.focus': {
            'box-shadow': '0 0 0 0.25em ' + ACCENT
        },
        '.torrent-item.focus::after': {
            border: 'none'
        },
        '.selector.focus::after': {
            'border-color': ACCENT
        },
        '.scroll__body': {
            margin: '5px'
        },
        '.wrap__content': {
            'padding-top': '0'
        },
        '.card.focus .card__view::after, .card.hover .card__view::after': {
            'border-color': ACCENT
        }
    };

    // Какие числа в списке торрентов подсвечивать классом
    const HIGHLIGHTS = [
        {
            selector: '.torrent-item__seeds span',
            className: 'high-seeds',
            parse: parseInt,
            threshold: THRESHOLDS.highSeeds
        },
        {
            selector: '.torrent-item__bitrate span',
            className: 'high-bitrate',
            parse: parseFloat,
            threshold: THRESHOLDS.highBitrate
        }
    ];

    // =====================================================================
    // CSS
    // =====================================================================

    function buildCss(styles) {
        return Object.keys(styles).map(function (selector) {
            const declarations = Object.keys(styles[selector]).map(function (prop) {
                return prop + ': ' + styles[selector][prop] + ' !important';
            }).join('; ');

            return selector + ' { ' + declarations + ' }';
        }).join('\n');
    }

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;

        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = buildCss(STYLES);

        (document.head || document.documentElement).appendChild(style);
    }

    // =====================================================================
    // Подсветка значений в списке торрентов
    // =====================================================================

    function updateHighlights() {
        HIGHLIGHTS.forEach(function (item) {
            document.querySelectorAll(item.selector).forEach(function (span) {
                const value = item.parse(span.textContent, 10) || 0;
                span.classList.toggle(item.className, value > item.threshold);
            });
        });
    }

    let updateScheduled = false;

    // Объединяем серию мутаций в одно обновление за кадр
    function scheduleUpdate() {
        if (updateScheduled) return;
        updateScheduled = true;

        requestAnimationFrame(function () {
            updateScheduled = false;
            updateHighlights();
        });
    }

    function observeDom() {
        const observer = new MutationObserver(function (mutations) {
            const hasAddedNodes = mutations.some(function (mutation) {
                return mutation.addedNodes.length > 0;
            });

            if (hasAddedNodes) scheduleUpdate();
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }

    // =====================================================================
    // Запуск
    // =====================================================================

    function registerManifest() {
        if (!window.Lampa) return;

        Lampa.Manifest = Lampa.Manifest || {};
        Lampa.Manifest.plugins = Lampa.Manifest.plugins || {};
        Lampa.Manifest.plugins[PLUGIN_ID] = {
            type: 'other',
            name: 'Torrent Styles MOD',
            version: '2.0.0',
            description: 'Стили интерфейса и подсветка сидов и битрейта.'
        };
    }

    function start() {
        if (window['plugin_' + PLUGIN_ID + '_ready']) return;
        window['plugin_' + PLUGIN_ID + '_ready'] = true;

        injectStyles();
        updateHighlights();
        observeDom();
        registerManifest();
    }

    if (document.body) {
        start();
    } else {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    }
})();