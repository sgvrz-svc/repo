(function () {
    if (!window.Lampa || !Lampa.Activity || !Lampa.Activity.push) return;

    const originalPush = Lampa.Activity.push;

    function buildTorrentsActivity(card) {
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

    // добираем детали карточки тем же методом, что и в оригинале,
    // с фолбэком на tmdb-источник напрямую
    function fetchFull(card, onComplite, onError) {
        let callFull = null;

        try {
            if (Lampa.Api && typeof Lampa.Api.full === 'function') {
                callFull = Lampa.Api.full.bind(Lampa.Api);
            } else if (Lampa.Api && Lampa.Api.sources && Lampa.Api.sources.tmdb &&
                       typeof Lampa.Api.sources.tmdb.full === 'function') {
                callFull = Lampa.Api.sources.tmdb.full.bind(Lampa.Api.sources.tmdb);
            }
        } catch (e) {
            callFull = null;
        }

        if (!callFull) return onError();

        const params = {
            id:     card.id,
            method: (card.name || card.original_name || card.first_air_date) ? 'tv' : 'movie'
        };
        if (card.source) params.source = card.source;

        try {
            callFull(params, onComplite, onError);
        } catch (e) {
            onError();
        }
    }

    function openTorrents(activity) {
        const card = Object.assign({}, activity.card);

        const hasRuntime = card.runtime
            || (Array.isArray(card.episode_run_time) && card.episode_run_time.length);

        // дотягивать нечего — открываем сразу
        if (!card.id || hasRuntime) {
            return originalPush.call(Lampa.Activity, buildTorrentsActivity(card));
        }

        fetchFull(card, function (full) {
            try {
                if (full) {
                    if (full.runtime)          card.runtime          = full.runtime;
                    if (full.episode_run_time) card.episode_run_time = full.episode_run_time;
                }
            } catch (e) {}
            originalPush.call(Lampa.Activity, buildTorrentsActivity(card));
        }, function () {
            // детали не пришли — открываем без битрейта, но без падения
            originalPush.call(Lampa.Activity, buildTorrentsActivity(card));
        });
    }

    Lampa.Activity.push = function (activity) {
        try {
            if (!activity || activity.component !== 'full' || !activity.card) {
                return originalPush.apply(this, arguments);
            }
            return openTorrents(activity);
        } catch (e) {
            // любая ошибка плагина не должна ломать открытие карточки
            try { return originalPush.apply(this, arguments); } catch (e2) { return; }
        }
    };
})();
