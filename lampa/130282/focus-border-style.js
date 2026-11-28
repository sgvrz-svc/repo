(function () {
    'use strict';

    var ACCENT = 'rgb(222, 222, 222)';

    var STYLE_ID = 'focus_style_plugin';
    if (document.getElementById(STYLE_ID)) return;

    var css = [
        '.torrent-item.selector.focus,',
        '.torrent-serial.selector.focus,',
        '.torrent-file.selector.focus {',
        '    box-shadow: 0 0 0 0.3em ' + ACCENT + ' !important;',
        '}',
        '',
        '.card.focus .card__view::after,',
        '.card.hover .card__view::after,',
        '.selector.focus::after {',
        '    box-shadow: 0 0 0 0.0em ' + ACCENT + ' !important;',
        '}'
    ].join('\n');

    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
})();