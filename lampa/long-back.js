(function () {
    'use strict';

    // Показывает на экране все клавиши и события, которые приходят в приложение.
    // Удерживайте «Назад» и смотрите, что появится.

    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:999999;' +
        'max-width:70%;padding:10px 14px;background:rgba(0,0,0,.85);color:#0f0;' +
        'font:14px/1.4 monospace;white-space:pre-wrap;pointer-events:none;border-radius:6px;';
    document.body.appendChild(box);

    var lines = [];
    var t0 = 0;

    function log(text) {
        var now = Date.now();
        if (!t0 || now - t0 > 3000) { lines = []; t0 = now; }
        lines.push(((now - t0) + 'ms').padStart(7) + '  ' + text);
        if (lines.length > 14) lines.shift();
        box.textContent = lines.join('\n');
    }

    ['keydown', 'keyup'].forEach(function (type) {
        window.addEventListener(type, function (e) {
            log(type + ' key=' + e.key + ' code=' + e.code + ' keyCode=' + e.keyCode +
                (e.repeat ? ' repeat' : ''));
        }, true);
    });

    ['contextmenu', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'pointerdown', 'pointerup']
        .forEach(function (type) {
            window.addEventListener(type, function (e) {
                log(type + ' target=' + (e.target && (e.target.className || e.target.tagName)));
            }, true);
        });
})();
