(function () {
    const id = 'lampa-focus-selector';
    if (document.getElementById(id)) return;
    const style = document.createElement('style');
    const accent = '#00FF00';
    style.id = id;
    style.textContent = `
    .torrent-serial {
        background: #ffffff00;
        border: 0.4em solid #ffffff00 !important;
        border-radius: 1em;
    }
        
    .torrent-serial.focus {
        background-color: #ffffff00;
        border: 0.4em solid ${accent} !important;
        border-radius: 1em;
    }

    .torrent-item.focus::after,
    .card.focus .card__view::after, .card.hover .card__view::after {
        top: -0.6em  !important;
        left: -0.6em  !important;
        right: -0.6em  !important;
        bottom: -0.6em  !important;
        border-width: 0.4em  !important;
        border-color: ${accent} !important;
    }
    `;
    (document.head || document.documentElement).appendChild(style);
})();