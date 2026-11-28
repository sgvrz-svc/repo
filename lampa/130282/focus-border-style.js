(function () {
    const STYLE_ID = 'lampa-focus-highlight';
    const ACCENT = 'rgb(222, 222, 222)';

    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
        .torrent-item.selector.focus,
        .torrent-serial.selector.focus,
        .torrent-file.selector.focus {
            box-shadow: 0 0 0 0.3em ${ACCENT} !important;
        }

        .card.focus .card__view::after,
        .card.hover .card__view::after,
        .selector.focus::after {
            box-shadow: 0 0 0 0.0em ${ACCENT} !important;
        }
    `;

    (document.head || document.documentElement).appendChild(style);
})();