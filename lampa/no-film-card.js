(function () {
    if (!window.Lampa || !Lampa.Activity || window.__torrent_direct) return;
    window.__torrent_direct = true;

    var originalPush = Lampa.Activity.push;

    function openTorrents(movie) {
        originalPush.call(Lampa.Activity, {
            url: '',
            title: Lampa.Lang.translate('title_torrents'),
            component: 'torrents',
            search_one: movie.title || movie.name,
            search_two: movie.original_title || movie.original_name,
            movie: movie,
            page: 1
        });
    }

    Lampa.Activity.push = function (activity) {
        if (!activity || activity.component !== 'full' || !activity.card) {
            return originalPush.apply(this, arguments);
        }

        var card = activity.card;

        // если runtime уже есть, открываем сразу
        if (card.runtime || (card.episode_run_time && card.episode_run_time.length)) {
            return openTorrents(card);
        }

        // иначе догружаем полные данные (нужны runtime для битрейта и описание)
        try {
            Lampa.Api.full({
                id: card.id,
                method: activity.method || (card.name ? 'tv' : 'movie'),
                source: activity.source || card.source || 'tmdb',
                card: card
            }, function (data) {
                openTorrents((data && data.movie) || card);
            }, function () {
                openTorrents(card);
            });
        } catch (e) {
            openTorrents(card);
        }
    };
})();