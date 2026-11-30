(function () {
    if (!window.Lampa || window.autoPlaySingleFileLoaded) return;
    window.autoPlaySingleFileLoaded = true;

    const FILE_SELECTOR = '.torrent-file.selector';
    const SERIAL_SELECTOR = '.torrent-serial.selector';
    const SETTLE_MS = 800; // ждём, пока список файлов перестанет меняться

    let timer = null;

    function check() {
        timer = null;

        const files = document.querySelectorAll(FILE_SELECTOR);
        const serials = document.querySelectorAll(SERIAL_SELECTOR);

        // ровно один файл, никаких серий и папок
        if (files.length !== 1 || serials.length !== 0) return;

        const file = files[0];
        if (file.dataset.autoPlayed) return;
        file.dataset.autoPlayed = '1';

        $(file).trigger('hover:enter');
    }

    new MutationObserver(function () {
        if (!document.querySelector(FILE_SELECTOR)) return;
        clearTimeout(timer);
        timer = setTimeout(check, SETTLE_MS);
    }).observe(document.body, { childList: true, subtree: true });
})();