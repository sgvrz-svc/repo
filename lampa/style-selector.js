(function () {
    const id = 'lampa-focus-selector';
    if (document.getElementById(id)) return;
    const accent = '#ff00ff';
    const style = document.createElement('style');
    style.id = id;
    style.textContent = `
    .focus, .hover {
        border: 0 0 0 0.3em ${accent} !important;
        background: none !important;
        box-shadow: none !important;
    }
    `;
    (document.head || document.documentElement).appendChild(style);
})();