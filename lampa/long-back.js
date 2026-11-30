// Плагин для Lampa: долгое нажатие "назад" -> перезагрузка приложения
(function () {
    'use strict';

    var HOLD_TIME = 700; // мс удержания, после которого срабатывает перезагрузка

    // Клавиши "назад" на разных платформах: Escape (ПК/Android), 461 (Tizen/LG), 10009 (webOS)
    function isBackKey(e) {
        return e.key === 'Escape' || e.key === 'GoBack' ||
               e.keyCode === 27 || e.keyCode === 461 || e.keyCode === 10009;
    }

    function reload() {
        window.location.reload();
    }

    document.addEventListener('keydown', function (e) {
        if (!isBackKey(e)) return;

        // Метка, чтобы пропустить уже переотправленное нами событие
        if (e.__backRelay) return;

        // Удержание: браузер шлёт повторные keydown (e.repeat)
        if (e.repeat) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }

        // Первое нажатие: гасим его и запускаем таймер.
        // До истечения HOLD_TIME Lampa не увидит событие.
        e.preventDefault();
        e.stopPropagation();

        clearTimeout(window.__backHold);
        window.__backHold = setTimeout(function () {
            reload();
        }, HOLD_TIME);
    }, true); // capture — сработаем раньше обработчиков Lampa

    document.addEventListener('keyup', function (e) {
        if (!isBackKey(e)) return;

        clearTimeout(window.__backHold);

        // Отпустили раньше HOLD_TIME — обычное нажатие.
        // Переотправляем событие, чтобы Lampa обработала "назад" как обычно.
        var relay = new KeyboardEvent('keydown', {
            key: e.key || 'Escape',
            keyCode: e.keyCode,
            bubbles: true,
            cancelable: true
        });
        relay.__backRelay = true;
        document.body.dispatchEvent(relay);
    }, true);
})();
