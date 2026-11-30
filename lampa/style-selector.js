(function () {
    const id = 'lampa-focus-selector';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    const accent = '#00FF00';
    style.id = id;
    style.textContent = `
    .torrent-item.focus::after,
    .torrent-item.selector.focus,
    .torrent-file.selector.focus,
    .torrent-serial.selector.focus {
        border: none;
        box-shadow: 0 0 0 0.3em #FF0000 !important;
    }
    .card.focus .card__view::after,
    .card.hover .card__view::after,
    .selector.focus::after {
        border: none !important;
        box-shadow: none !important;
        background: none !important;
        border-color: #0000FF !important;
    }
    .card.focus .card__view,
    .card.hover .card__view {
        box-shadow: none !important;
        border-radius: 1em;
        border-color: #0000FF !important;
    }
    `;
    (document.head || document.documentElement).appendChild(style);
})();