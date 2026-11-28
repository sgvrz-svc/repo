(function () {
    const ACCENT = 'rgb(0, 255, 0)';
    const STYLES = {
        '.torrent-item.selector.focus, .torrent-serial.selector.focus, .torrent-file.selector.focus': {
            'box-shadow': '0 0 0 0.3em ' + ACCENT
        },
        '.card.focus .card__view::after, .card.hover .card__view::after, .selector.focus::after': {
            'border-color': '0 0 0 0.3em ' + ACCENT
        }
    };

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

    function observeDom() {
        const observer = new MutationObserver(function (mutations) {
            const hasAddedNodes = mutations.some(function (mutation) {
                return mutation.addedNodes.length > 0;
            });

            if (hasAddedNodes) scheduleUpdate();
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }

    function start() {
        if (window['plugin_' + PLUGIN_ID + '_ready']) return;
        window['plugin_' + PLUGIN_ID + '_ready'] = true;

        injectStyles();
        observeDom();
    }

    if (document.body) {
        start();
    } else {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    }
})();