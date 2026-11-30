(function () {
    if (!window.Lampa || !Lampa.Activity || !Lampa.Activity.push) return;

    const originalPush = Lampa.Activity.push;
    const CACHE_KEY  = 'my_plugin_runtime_cache';
    const CACHE_TTL  = 30 * 86400 * 1000; // 30 дней
    const WAIT_LIMIT = 1000;              // мс — максимум ожидания деталей
    const DEBUG      = false;             // true — логи runtime в консоль

    let cache = {};
    try { cache = Lampa.Storage.get(CACHE_KEY, {}) || {}; } catch (e) { cache = {}; }

    function cacheSave() {
        try {
            const now = Date.now();
            Object.keys(cache).forEach(function (k) {
                if (!cache[k] || !cache[k].v || now - cache[k].t > CACHE_TTL) delete cache[k];
            });
            Lampa.Storage.set(CACHE_KEY, cache);
        } catch (e) {}
    }

    function cardType(card) {
        return (card.name || card.original_name || card.first_air_date) ? 'tv' : 'movie';
    }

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

        if (DEBUG) console.log('[skip-full] runtime =', movie.runtime, 'для', movie.title);

        return {
            component: 'torrents',
            title:     movie.title,
            search:    movie.title,
            movie:     movie
        };
    }

    // runtime может лежать и в корне, и в ответе вида { movie: {...} }
    function extractRuntime(json) {
        if (!json) return 0;
        const data = (json.movie && json.movie.runtime !== undefined) ? json.movie : json;
        return data.runtime
            || (Array.isArray(data.episode_run_time) && data.episode_run_time[0])
            || 0;
    }

    // один лёгкий запрос вместо тяжёлого full из шести запросов
    function fetchRuntime(card, onReady) {
        const type = cardType(card);
        const cacheKey = card.id + ':' + type;
        let finished = false;

        const finish = function (runtime) {
            if (finished) return;
            finished = true;

            if (runtime) {
                cache[cacheKey] = { v: runtime, t: Date.now() };
                cacheSave();
            }
            onReady(runtime || 0);
        };

        // 1) кэш — мгновенное открытие
        const hit = cache[cacheKey];
        if (hit && hit.v && Date.now() - hit.t < CACHE_TTL) return finish(hit.v);

        // 2) обёртка Tmdb (учитывает прокси-плагины)
        let wrapped = false;
        try {
            if (Lampa.Tmdb && typeof Lampa.Tmdb.get === 'function') {
                wrapped = true;
                const result = Lampa.Tmdb.get(type + '/' + card.id, {},
                    function (json) { finish(extractRuntime(json)); },
                    function () { finish(0); });
                if (result && typeof result.then === 'function') {
                    result.then(function (json) { finish(extractRuntime(json)); })
                          .catch(function () { finish(0); });
                }
            }
        } catch (e) { wrapped = false; }

        // 3) прямой запрос к TMDB с ключом из лампы
        try {
            if (!wrapped && Lampa.Reguest) {
                const network = new Lampa.Reguest();
                const key  = (Lampa.Tmdb && Lampa.Tmdb.key) || '3ef7fcd355fa0d85a1d115819a39fdbb';
                const lang = (Lampa.Storage && Lampa.Storage.get('tmdb_lang')) || 'ru';
                network.silent(
                    'https://api.themoviedb.org/3/' + type + '/' + card.id +
                    '?api_key=' + key + '&language=' + lang,
                    function (json) { finish(extractRuntime(json)); },
                    function () { finish(0); },
                    false,
                    { timeout: WAIT_LIMIT }
                );
            }
        } catch (e) {}

        // 4) жёсткий потолок ожидания — открытие не блокируется дольше WAIT_LIMIT
        setTimeout(function () { finish(0); }, WAIT_LIMIT + 200);
    }

    Lampa.Activity.push = function (activity) {
        try {
            if (!activity || activity.component !== 'full' || !activity.card) {
                return originalPush.apply(this, arguments);
            }

            const card = Object.assign({}, activity.card);
            const hasRuntime = card.runtime
                || (Array.isArray(card.episode_run_time) && card.episode_run_time.length);

            if (!card.id || hasRuntime) {
                return originalPush.call(Lampa.Activity, buildTorrentsActivity(card));
            }

            fetchRuntime(card, function () {
                originalPush.call(Lampa.Activity, buildTorrentsActivity(card));
            });
        } catch (e) {
            try { return originalPush.apply(this, arguments); } catch (e2) {}
        }
    };
})();
