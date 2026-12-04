(function () {
    if (!window.Lampa || !Lampa.Activity || window.__torrent_direct) return;
    window.__torrent_direct = true;

    var originalPush = Lampa.Activity.push;

    function isTv(card, activity) {
        if (activity.method) return activity.method === 'tv';
        return !!(card.name || card.first_air_date || card.number_of_seasons || card.episode_run_time);
    }

    function hasRuntime(card) {
        return !!(card.runtime || (card.episode_run_time && card.episode_run_time.length));
    }

    // объединяем догруженные данные с исходной карточкой, чтобы не потерять даты (год для парсера)
    function mergeMovie(card, data) {
        var full = (data && data.movie) || data || {};
        var movie = $.extend({}, card, full);

        if (!movie.release_date) movie.release_date = card.release_date || full.release_date;
        if (!movie.first_air_date) movie.first_air_date = card.first_air_date || full.first_air_date;

        if (!movie.runtime && movie.episode_run_time && movie.episode_run_time.length) {
            movie.runtime = movie.episode_run_time[0];
        }
        return movie;
    }

    function openTorrents(movie) {
        var title = movie.title || movie.name || '';
        var original = movie.original_title || movie.original_name || '';

        originalPush.call(Lampa.Activity, {
            url: '',
            title: Lampa.Lang.translate('title_torrents'),
            component: 'torrents',
            search: title,
            search_one: title,
            search_two: original,
            movie: movie,
            page: 1
        });
    }

    Lampa.Activity.push = function (activity) {
        if (!activity || activity.component !== 'full' || !activity.card) {
            return originalPush.apply(this, arguments);
        }

        var card = activity.card;
        var done = false;

        function open(movie) {
            if (done) return;
            done = true;
            openTorrents(movie);
        }

        // карточка уже полная: открываем сразу
        if (hasRuntime(card)) {
            return open(mergeMovie(card, null));
        }

        // страховка: если догрузка зависла, открываем с тем, что есть
        setTimeout(function () { open(mergeMovie(card, null)); }, 3000);

        try {
            Lampa.Api.full({
                id: card.id,
                method: isTv(card, activity) ? 'tv' : 'movie',
                source: activity.source || card.source || 'tmdb',
                card: card
            }, function (data) {
                open(mergeMovie(card, data));
            }, function () {
                open(mergeMovie(card, null));
            });
        } catch (e) {
            open(mergeMovie(card, null));
        }
    };
})();