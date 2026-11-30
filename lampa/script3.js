(function () {
    'use strict';

    // Селекторы-кандидаты (поправьте по DevTools, если что-то останется)
    var SELECTORS = [
        '.button--recommend', '.view--recommend', '.full-start__button.share',
        '.button--share', '.view--share',
        '.ai-assistant', '.ai-recommend', '.button--ai', '.view--ai',
        '.full-facts', '.facts', '.button--facts', '.view--facts', '.interesting-facts'
    ].join(',');

    // Запасной вариант: по тексту кнопки/заголовка блока
    var TEXT_RE = /друзьям|посоветовать|ai[\s-]*ассистент|рекомендаци\w*\s+ai|интересные\s+факты|интересные\s+факты/i;

    function clean(render) {
        render.find(SELECTORS).remove();

        // кнопки по тексту
        render.find('.full-start__button, .full-start-new__button, .button').each(function () {
            var el = $(this);
            if (TEXT_RE.test(el.text())) el.remove();
        });

        // блоки-секции по заголовку (напр. «Интересные факты», «AI-рекомендации»)
        render.find('.items-line, .full-descr, .full-start__block').each(function () {
            var el = $(this);
            var title = el.find('.items-line__title, .full-descr__title, h2, h3').first().text();
            if (title && TEXT_RE.test(title)) el.remove();
        });

        try { Lampa.Controller.collectionSet(render); } catch (e) {}
    }

    Lampa.Listener.follow('full', function (e) {
        if (e.type !== 'complete') return;

        var render = e.object.activity.render();
        clean(render);

        // плагины добавляют эти элементы с задержкой
        var obs = new MutationObserver(function () { clean(render); });
        obs.observe(render[0], { childList: true, subtree: true });
        setTimeout(function () { obs.disconnect(); }, 8000);
    });
})();