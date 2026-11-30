(function () {
    'use strict';

    // Показывает на экране все клавиши и события, которые приходят в приложение.
    // Удерживайте «Назад» и смотрите, что появится.

    function init() {
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:999999;' +
        'max-width:70%;padding:10px 14px;background:rgba(0,0,0,.85);color:#0f0;' +
        'font:14px/1.4 monospace;white-space:pre-wrap;pointer-events:none;border-radius:6px;';
    (document.body || document.documentElement).appendChild(box);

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


    // --- перехват вызовов Lampa: видно, что вызывает кнопка «Назад» ---
    function describe(v) {
        if (typeof v === 'string') return JSON.stringify(v);
        if (typeof v === 'function') return 'fn';
        if (v && typeof v === 'object') {
            var k = Object.keys(v).slice(0, 4).join(',');
            return '{' + k + '}';
        }
        return String(v);
    }

    function wrap(obj, name, label) {
        if (!obj || typeof obj[name] !== 'function' || obj[name].__dbg) return;
        var orig = obj[name];
        var w = function () {
            var args = Array.prototype.slice.call(arguments, 0, 3).map(describe).join(', ');
            log('CALL ' + label + '.' + name + '(' + args + ')');
            return orig.apply(this, arguments);
        };
        w.__dbg = true;
        obj[name] = w;
    }

    function hookLampa() {
        if (!window.Lampa) return false;
        var L = window.Lampa;
        wrap(L.Controller, 'back', 'Controller');
        wrap(L.Controller, 'toggle', 'Controller');
        wrap(L.Controller, 'long', 'Controller');
        wrap(L.Activity, 'backward', 'Activity');
        wrap(L.Activity, 'push', 'Activity');
        wrap(L.Select, 'show', 'Select');
        wrap(L.Modal, 'open', 'Modal');
        wrap(L.Menu, 'open', 'Menu');
        wrap(L.Menu, 'show', 'Menu');
        return true;
    }

    var tries = 0;
    var iv = setInterval(function () {
        if (hookLampa() || ++tries > 40) {
            clearInterval(iv);
            log(window.Lampa ? 'hook Lampa OK' : 'Lampa не найдена');
        }
    }, 500);

    ['popstate', 'hashchange', 'visibilitychange', 'blur', 'focus'].forEach(function (type) {
        window.addEventListener(type, function () { log('event ' + type); }, true);
    });

    log('debug-keys загружен. Подержите «Назад».');
    }

    if (document.body) init();
    else document.addEventListener('DOMContentLoaded', init);
})();