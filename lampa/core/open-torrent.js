(function () {
    if (!window.Lampa || !Lampa.Activity || window.skipDescriptionTorrentsLoaded) return;
    window.skipDescriptionTorrentsLoaded = true;

    const WATCH_SELECTOR = '.button--play, .view--online, .view--torrent';

    const SHOW_CARD = new URL(document.currentScript.src).searchParams.get('show_card') === 'true';

    const originalPush = Lampa.Activity.push;

    function buildTorrentsActivity(movie, page) {
        const originalTitle = movie.original_title || movie.title || '';
        const localTitle = movie.title || originalTitle;

        return {
            url: '',
            title: 'Торренты',
            component: 'torrents',
            search: originalTitle,
            search_one: localTitle,
            search_two: originalTitle,
            movie: movie,
            page: page || 1
        };
    }

    Lampa.Activity.push = function (activity) {
        if (SHOW_CARD || !activity || activity.component !== 'full' || !activity.card) {
            return originalPush.apply(this, arguments);
        }

        return originalPush.call(this, buildTorrentsActivity(activity.card, activity.page));
    };

    Lampa.Listener.follow('full', function (e) {
        if (!SHOW_CARD || e.type !== 'complite') return;

        const movie = e.data && (e.data.movie || e.data.card);
        if (!movie) return;

        const render = e.object.activity.render();

        function bind() {
            render.find(WATCH_SELECTOR)
                .unbind('hover:enter click')
                .on('hover:enter click', function (ev) {
                    ev.preventDefault();
                    ev.stopImmediatePropagation();
                    originalPush.call(Lampa.Activity, buildTorrentsActivity(movie));
                });
        }

        bind();
        setTimeout(bind, 300);
    });
})();