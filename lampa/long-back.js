(function () {
    'use strict';

    // ============ НАСТРОЙКИ ============
    var HOLD_MS = 600; // сколько удерживать «Назад», мс

    // Долгое нажатие «Назад» — перезапуск приложения
    function onLongBack() {
        window.location.reload();
    }
    // ===================================

    var BACK_CODES = [8, 27, 4, 461, 10009, 166]; // Backspace, Esc, Android, webOS, Tizen, browser back
    var BACK_KEYS = ['Escape', 'Backspace', 'BrowserBack', 'GoBack', 'XF86Back'];

    var pressed = false;
    var fired = false;
    var timer = null;

    function isBack(e) {
        return BACK_CODES.indexOf(e.keyCode) !== -1 || BACK_KEYS.indexOf(e.key) !== -1;
    }

    function isEditable(e) {
        var t = e.target;
        if (!t || !t.tagName) return false;
        var tag = t.tagName.toLowerCase();
        return tag === 'input' || tag === 'textarea' || t.isContentEditable;
    }

    function shortBack() {
        try {
            Lampa.Controller.back();
        } catch (err) {
            window.history.back();
        }
    }

    function onKeyDown(e) {
        if (!isBack(e) || isEditable(e)) return;

        // гасим событие, чтобы штатное меню по удержанию не открылось
        e.preventDefault();
        e.stopImmediatePropagation();

        if (pressed) return; // автоповтор при удержании
        pressed = true;
        fired = false;

        timer = setTimeout(function () {
            fired = true;
            onLongBack();
        }, HOLD_MS);
    }

    function onKeyUp(e) {
        if (!isBack(e) || !pressed) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        clearTimeout(timer);
        pressed = false;

        // короткое нажатие — обычный «Назад»
        if (!fired) shortBack();
    }

    // capture на document — срабатывает раньше обработчиков Lampa
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('keyup', onKeyUp, true);

    // если окно потеряло фокус во время удержания — сбросить состояние
    window.addEventListener('blur', function () {
        clearTimeout(timer);
        pressed = false;
    });
})();