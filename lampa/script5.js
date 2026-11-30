(function () {
    'use strict';

    Lampa.Listener.follow('full', function (e) {
        if (e.type !== 'complete') return;

        setTimeout(function () {
            var render = e.object.activity.render();
            var out = [];

            render.find('.selector').each(function () {
                var el = $(this);
                out.push(
                    (el.attr('class') || '').replace(/\s+/g, '.') +
                    ' | ' + $.trim(el.text()).slice(0, 30)
                );
            });

            console.log('CARD SELECTORS:\n' + out.join('\n'));

            Lampa.Modal.open({
                title: 'Элементы карточки',
                html: $('<div style="font-size:.8em;white-space:pre-wrap;word-break:break-all">' +
                        out.join('\n').replace(/</g, '&lt;') + '</div>'),
                size: 'large',
                onBack: function () {
                    Lampa.Modal.close();
                    Lampa.Controller.toggle('full_start');
                }
            });
        }, 1500);
    });
})();