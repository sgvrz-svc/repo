(function () {
    if (!window.Lampa || !Lampa.Activity || !Lampa.Api) return;

    const originalPush = Lampa.Activity.push;

    function openTorrents(card) {
        const movie = Object.assign({}, card);

        movie.title          = card.title || card.name || '';
        movie.original_title = card.original_title || card.original_name || movie.title;
        movie.runtime        = card.runtime
            || (Array.isArray(card.episode_run_time) ? card.episode_run_time[0] : 0)
            || 0;

        if (!movie.genres && Array.isArray(card.genre_ids)) {
            movie.genres = card.genre_ids.map(function (id) { return { id: id }; });
        }

        return {
            component: 'torrents',
            title:     movie.title,
            search:    movie.title,
            movie:     movie
        };
    }

    Lampa.Activity.push = function (activity) {
        if (!activity || activity.component !== 'full' || !activity.card) {
            return originalPush.apply(this, arguments);
        }

        const card = Lampa.Utils.clone(activity.card);

        // runtime в карточках списков нет — добираем детальные данные, как делает full
        if (card.id && !card.runtime && !card.episode_run_time) {
            Lampa.Api.detail(card, function (details) {
                if (details.runtime) card.runtime = details.runtime;
                if (details.episode_run_time) card.episode_run_time = details.episode_run_time;
                originalPush.call(this, openTorrents(card));
            }.bind(this), function () {
                // детализация не загрузилась — открываем всё равно, просто без битрейта
                originalPush.call(this, openTorrents(card));
            }.bind(this));
        } else {
            originalPush.call(this, openTorrents(card));
        }
    };
})();
