(function () {
    const id = 'lampa-focus-selector';
    if (document.getElementById(id)) return;
    const accent = '#ff00ff';
    const style = document.createElement('style');
    style.id = id;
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