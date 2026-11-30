(function () {
    if (!window.Lampa || !Lampa.Activity) return;

    const originalPush = Lampa.Activity.push;

    function buildTorrentsActivity(movie, page) {
        return {
            component: 'torrents',
            search: movie.original_title,
            search_one: movie.title 
        };
    }

    Lampa.Activity.push = function (activity) {
        if (!activity || activity.component !== 'full' || !activity.card) {
            return originalPush.apply(this, arguments);
        }

        return originalPush.call(this, buildTorrentsActivity(activity.card, activity.page));
    };
})();