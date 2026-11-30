(function () {
    const STYLE_ID = 'lampa-style-selector';
    if (document.getElementById(STYLE_ID)) return;

    const accent = '#00ff00';
    // const scriptUrl = new URL(document.currentScript.src);
    // const accent = scriptUrl.searchParams.get('accent') || '#00ff00';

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

/* стандартную рамку карточки прячем */
.card.focus .card__view::after,
.card.hover .card__view::after {
    border: none !important;
    box-shadow: none !important;
    background: none !important;
}

/* и рисуем свою */
.card.focus .card__view,
.card.hover .card__view {
    box-shadow: 0 0 0 0.3em ${accent} !important;
    border-radius: 1em;
}
`;
    (document.head || document.documentElement).appendChild(style);
})();