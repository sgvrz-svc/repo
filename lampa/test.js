(function () {
    'use strict';

    // ===== Настройки =====
    var TMDB_KEY   = '950bc07845bd2bd8f7911baac80efbb7'; // ключ с https://www.themoviedb.org/settings/api
    var API        = 'https://api.themoviedb.org/3';
    var LANG       = 'ru-RU';
    var RUS_RATIO  = 0.3;   // доля русских фильмов в подборке (0..1)
    var PAGE_MAX   = 5;     // случайная страница выборки, чтобы подборки отличались
    var MIN_VOTES  = 1000;  // порог количества голосов (признак «IMDB-уровня» популярности)
    var MIN_RATING = 6.5;   // минимальный рейтинг

    // ===== Утилиты =====
    function rand(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function shuffle(arr) {
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        }
        return arr;
    }

    function toQuery(params) {
        return Object.keys(params).map(function (k) {
            return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
        }).join('&');
    }

    function discover(extra) {
        var base = {
            api_key: TMDB_KEY,
            language: LANG,
            sort_by: 'vote_count.desc',
            'vote_count.gte': MIN_VOTES,
            'vote_average.gte': MIN_RATING,
            include_adult: false,
            page: rand(1, PAGE_MAX)
        };
        Object.keys(extra || {}).forEach(function (k) { base[k] = extra[k]; });
        return API + '/discover/movie?' + toQuery(base);
    }

    function fetchResults(url) {
        return fetch(url)
            .then(function (r) { return r.json(); })
            .then(function (d) { return d.results || []; })
            .catch(function () { return []; });
    }

    // ===== Пулы фильмов =====
    // «IMDB-подобные» — популярные зарубежные фильмы
    function imdbPool() {
        return fetchResults(discover({ 'with_original_language': 'en' }));
    }

    // Русские фильмы — по стране происхождения и языку оригинала
    function russianPool() {
        return fetchResults(discover({
            with_origin_country: 'RU',
            with_original_language: 'ru'
        }));
    }

    // ===== Смешивание =====
    function mix(imdb, rus, ratio) {
        imdb = shuffle(imdb.slice());
        rus  = shuffle(rus.slice());

        var out = [], i = 0, r = 0, seen = {};

        while (i < imdb.length || r < rus.length) {
            var pick;
            if (r < rus.length && (i >= imdb.length || Math.random() < ratio)) {
                pick = rus[r++];
            } else {
                pick = imdb[i++];
            }
            if (pick && !seen[pick.id]) {
                seen[pick.id] = true;
                out.push(pick);
            }
        }
        return out;
    }

    function buildRow() {
        return Promise.all([imdbPool(), russianPool()]).then(function (res) {
            return mix(res[0], res[1], RUS_RATIO);
        });
    }

    // ===== Вставка в главную страницу Lampa =====
    // Lampa отдаёт подборки через Lampa.Api; оборачиваем запрос списка фильмов.
    function patchHome() {
        if (!window.Lampa || !Lampa.Api || !Lampa.Api.sources || !Lampa.Api.sources.tmdb) return;

        var src = Lampa.Api.sources.tmdb;
        if (src.__imdbRusMix) return;
        src.__imdbRusMix = true;

        var originalList = src.list;

        src.list = function (params, oncomplete, onerror) {
            // Перехватываем только подборки главной страницы
            if (!params || !params.url || params.url.indexOf('discover/movie') === -1) {
                return originalList.apply(this, arguments);
            }

            buildRow().then(function (items) {
                oncomplete({
                    results: items,
                    page: 1,
                    total_pages: 1,
                    total_results: items.length
                });
            }).catch(function () {
                originalList.call(src, params, oncomplete, onerror);
            });
        };
    }

    // ===== Старт =====
    function start() {
        if (window.imdb_rus_mix_ready) return;
        window.imdb_rus_mix_ready = true;

        patchHome();

        // Обновляем подборку при каждом нажатии «Главная»
        if (Lampa.Listener) {
            Lampa.Listener.follow('activity', function (e) {
                if (e.type === 'start' && e.component === 'main') patchHome();
            });
        }
    }

    if (window.appready) start();
    else if (window.Lampa && Lampa.Listener) {
        Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') start();
        });
    }
})();
