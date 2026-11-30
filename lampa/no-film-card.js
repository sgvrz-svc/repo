(function () {
    if (!window.Lampa || !Lampa.Activity) return;

    const originalPush = Lampa.Activity.push;

    function buildTorrentsActivity(card) {
        const movie = Object.assign({}, card);

        // как в full/start.js: у сериалов название в name, время — в episode_run_time
        movie.title          = card.title || card.name || '';
        movie.original_title = card.original_title || card.original_name || movie.title;
        movie.runtime        = card.runtime
            || (Array.isArray(card.episode_run_time) ? card.episode_run_time[0] : 0)
            || 0;

        // для детекта аниме компонент смотрит genres; в списках TMDB есть только genre_ids
        if (!movie.genres && Array.isArray(card.genre_ids)) {
            movie.genres = card.genre_ids.map(function (id) { return { id: id }; });
        }

        return {
            component: 'torrents',
            title:     movie.title,
            search:    movie.title,
            movie:     movie
            // from_search намеренно НЕ передаём — иначе выставится params.noinfo
            // и инфоблок с описанием скроется
        };
    }

    Lampa.Activity.push = function (activity) {
        if (!activity || activity.component !== 'full' || !activity.card) {
            return originalPush.apply(this, arguments);
        }

        return originalPush.call(this, buildTorrentsActivity(activity.card));
    };
})();
