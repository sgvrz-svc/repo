(function () {
    const id = 'lampa-focus-selector';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    const accent = '#00FF00';
    style.id = id;
    style.textContent = `
    .torrent-item.focus::after,
    .torrent-item.selector.focus::after,
    .torrent-file.selector.focus::after,
    .torrent-serial.selector.focus::after,
    .selector.focus::after {
        box-shadow: 0 0 0 0.3em ${accent} !important;
    }
    `;
    (document.head || document.documentElement).appendChild(style);
})();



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
    //     border: none !important;
    //     box-shadow: none !important;
    //     background: none !important;
    //     border-color: ${accent} !important;
    // }
    // .card.focus .card__view,
    // .card.hover .card__view {
    //     box-shadow: 0 0 0 0.3em ${accent} !important;
    //     border-radius: 1em;
    // }