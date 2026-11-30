(function () {
    if (!window.Lampa || !Lampa.Activity || window.skipDescriptionTorrentsLoaded) return;
    // window.skipDescriptionTorrentsLoaded = true;

    const originalPush = Lampa.Activity.push;

    function buildTorrentsActivity(movie, page) {
        const originalTitle = movie.original_title || movie.title;
        const localTitle = movie.title || originalTitle;

        return {
            component: 'torrents',
            search: originalTitle,
            search_one: localTitle,
            search_two: originalTitle
        };
    }

    Lampa.Activity.push = function (activity) {
        if (!activity || activity.component !== 'full' || !activity.card) {
            return originalPush.apply(this, arguments);
        }

        return originalPush.call(this, buildTorrentsActivity(activity.card, activity.page));
    };
})();