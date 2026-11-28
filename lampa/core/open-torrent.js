(function () {
    if (!window.Lampa || !Lampa.Activity || window.skipDescriptionTorrentsLoaded) return;
    window.skipDescriptionTorrentsLoaded = true;

    const WATCH_SELECTOR = '.view--online, .view--torrent';

    const SHOW_CARD = new URL(document.currentScript.src).searchParams.get('show_card') === 'true';

    const originalPush = Lampa.Activity.push;

    function buildTorrentsActivity(movie) {
        const originalTitle = movie.original_title || movie.original_name || movie.title || movie.name || '';
        const localTitle = movie.title || movie.name || originalTitle;

        return {
            url: '',
            title: 'Торренты',
            component: 'torrents',
            search: localTitle,
            search_one: localTitle,
            search_two: originalTitle,
            movie: movie,
            page: 1
        };
    }

    Lampa.Activity.push = function (activity) {
        if (SHOW_CARD || !activity || activity.component !== 'full' || !activity.card) {
            return originalPush.apply(this, arguments);
        }

        return originalPush.call(this, buildTorrentsActivity(activity.card));
    };

    Lampa.Listener.follow('full', function (e) {
        if (!SHOW_CARD || e.type !== 'complite') return;

        const movie = e.data && (e.data.movie || e.data.card);
        if (!movie) return;

        e.object.activity.render().find(WATCH_SELECTOR)
            .unbind('hover:enter click')
            .on('hover:enter click', function (ev) {
                ev.preventDefault();
                ev.stopImmediatePropagation();
                originalPush.call(Lampa.Activity, buildTorrentsActivity(movie));
            });
    });
})();