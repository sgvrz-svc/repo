
    // .torrent-item.focus::after,
    // .torrent-item.selector.focus,
    // .torrent-file.selector.focus,
    // .torrent-serial.selector.focus {
    //     border: none;
    //     box-shadow: 0 0 0 0.3em ${accent} !important;
    // }

    // .card.focus .card__view::after,
    // .card.hover .card__view::after,
    // .selector.focus::after {
    //     border-color: ${accent} !important;
    //     box-shadow: none !important;
    //     background: none !important;
    // }



(function () {
    const STYLE_ID = 'lampa-focus-highlight';
    if (document.getElementById(STYLE_ID)) return;

    function getAccent() {
        const fallback = 'rgb(255, 255, 255)';
        try {
            let src = document.currentScript && document.currentScript.src;

            if (!src) {
                // запасной путь: ищем скрипт по имени файла
                const scripts = document.getElementsByTagName('script');
                for (let i = scripts.length - 1; i >= 0; i--) {
                    if (scripts[i].src && scripts[i].src.indexOf('accent=') !== -1) {
                        src = scripts[i].src;
                        break;
                    }
                }
            }

            if (!src) return fallback;
            return new URL(src).searchParams.get('accent') || fallback;
        } catch (e) {
            return fallback;
        }
    }

    const accent = getAccent();

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
    .torrent-item.focus::after,
    .torrent-item.selector.focus,
    .torrent-file.selector.focus,
    .torrent-serial.selector.focus {
        border: none;
        box-shadow: 0 0 0 0.3em ${accent} !important;
    }

    .card.focus .card__view::after,
    .card.hover .card__view::after,
    .selector.focus::after {
        border-color: ${accent} !important;
        box-shadow: none !important;
    }
    `;

    (document.head || document.documentElement).appendChild(style);
})();