(function () {
    const STYLE_ID = 'lampa-focus-highlight';

    const scriptUrl = new URL(document.currentScript.src);
    const accent = scriptUrl.searchParams.get('accent') || 'rgb(222, 222, 222)';

    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
    .torrent-item.selector.focus,
    .torrent-serial.selector.focus,
    .torrent-file.selector.focus {
        box-shadow: 0 0 0 0.3em ${accent} !important;
        opacity: 1 !important;
        filter: none !important;
        mix-blend-mode: normal !important;
    }

    .card.focus .card__view::after,
    .card.hover .card__view::after,
    .selector.focus::after {
        border-color: ${accent} !important;
        box-shadow: none !important;
        opacity: 1 !important;
        filter: none !important;
        mix-blend-mode: normal !important;
    }
    `;

    (document.head || document.documentElement).appendChild(style);
})();