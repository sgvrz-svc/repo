(function () {
    const STYLE_ID = 'lampa-style-selector';
    if (document.getElementById(STYLE_ID)) return;
    // const scriptUrl = new URL(document.currentScript.src);
    // const accent = scriptUrl.searchParams.get('accent') || '#00ff00';
    const accent = '#00ff00';

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
    .selector.focus
    .card.focus,
    .card.hover {
        border: none;
        border-radius: 1em;
        box-shadow: 0 0 0 0.3em ${accent} !important;
    }
    `;
    
    (document.head || document.documentElement).appendChild(style);
})();