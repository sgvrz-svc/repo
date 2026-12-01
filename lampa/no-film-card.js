(function () {
    if (!window.Lampa || !Lampa.Activity || window.__torrent_direct) return;
    window.__torrent_direct = true;

    var originalPush = Lampa.Activity.push;

    function isTv(card, activity) {
        if (activity.method) return activity.method === 'tv';
        return !!(card.name || card.first_air_date || card.number_of_seasons || card.episode_run_time);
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
            openTorrents(movie || card);
        }

        if (card.runtime || (card.episode_run_time && card.episode_run_time.length)) {
            return open(card);
        }

        // страховка: если догрузка зависла, открываем с тем, что есть
        setTimeout(function () { open(card); }, 3000);

        try {
            Lampa.Api.full({
                id: card.id,
                method: isTv(card, activity) ? 'tv' : 'movie',
                source: activity.source || card.source || 'tmdb',
                card: card
            }, function (data) {
                open((data && data.movie) || data || card);
            }, function () {
                open(card);
            });
        } catch (e) {
            open(card);
        }
    };
})();