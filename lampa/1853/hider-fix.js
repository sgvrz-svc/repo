(function () {
    const STYLE_ID = 'lampa-header-fox';

    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
        .wrap__content: {
            padding-top: 0;
        }
    `;
    
    (document.head || document.documentElement).appendChild(style);
})();