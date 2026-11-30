(function () {
    // const STYLE_ID = 'lampa-style-selector';
    // if (document.getElementById(STYLE_ID)) return;

    // const scriptUrl = new URL(document.currentScript.src);
    // const accent = scriptUrl.searchParams.get('accent') || '#00ff00';
    
    const accent = '#00ff00';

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
        background: none !important;
    }
    `;
    
    (document.head || document.documentElement).appendChild(style);
})();