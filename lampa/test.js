/*
 * SURS RUS ROWS — дополнительные ряды с российскими фильмами на главной странице.
 * Ряды добавляются через штатный Lampa.ContentRows (тот же механизм, что у surs_rows.js),
 * поэтому выводятся внутри существующей главной SURS, а не на отдельной странице.
 * Порядок: ряды ставятся между рядами SURS (индексы 4, 6, 8, 10, 12 ...).
 */
(function () {
    'use strict';

    if (window.surs_rus_rows_ready) return;
    window.surs_rus_rows_ready = true;

    var CONFIG = {
        cacheLife: 1000 * 60 * 30,   // кеш запросов 30 минут
        minVotes: 30,                // минимальное число голосов
        minRating: 4.0,              // минимальный рейтинг
        // индексы рядов: между рядами SURS (3, 5, 7, 9, 11)
        indexes: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22]
    };

    // Ряды русских фильмов: разная сортировка — получаются разные подборки
    var ROWS = [
        { name: 'rus_mix_new',     title: 'Российские фильмы: новинки', sort: 'primary_release_date.desc' },
        { name: 'rus_tv_new',      title: 'Российские сериалы: новинки', type: 'tv', sort: 'first_air_date.desc' },
        { name: 'rus_mix_popular', title: 'Российские фильмы: популярные', sort: 'popularity.desc' },
        { name: 'rus_tv_popular',  title: 'Российские сериалы: популярные', type: 'tv', sort: 'popularity.desc' },
        { name: 'rus_mix_rating',  title: 'Российские фильмы: высокий рейтинг', sort: 'vote_average.desc', minVotes: 300 },
        { name: 'rus_tv_rating',   title: 'Российские сериалы: высокий рейтинг', type: 'tv', sort: 'vote_average.desc', minVotes: 300 },
        { name: 'rus_mix_random',  title: 'Российские фильмы: подборка', sort: 'popularity.desc', randomPage: true },
        { name: 'rus_tv_random',   title: 'Российские сериалы: подборка', type: 'tv', sort: 'popularity.desc', randomPage: true },
        { name: 'rus_mix_votes',   title: 'Российские фильмы: много голосов', sort: 'vote_count.desc' },
        { name: 'rus_mix_revenue', title: 'Российские фильмы: кассовые сборы', sort: 'revenue.desc' },
    ];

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

    function buildUrl(row) {
        var type = row.type === 'tv' ? 'tv' : 'movie';
        var url = 'discover/' + type + '?with_origin_country=RU' +
            '&with_original_language=ru' +
            '&sort_by=' + row.sort +
            '&vote_count.gte=' + (row.minVotes || CONFIG.minVotes) +
            '&vote_average.gte=' + CONFIG.minRating +
            '&include_adult=false';
        if (row.randomPage) url += '&page=' + rand(1, 5);
        return url;
    }

    function empty(title) {
        return { title: title, results: [] };
    }

    // Загрузчик ряда — тот же контракт, что row() в surs.js
    function loader(row) {
        return function (call) {
            var owner = Lampa.Api.sources.tmdb;
            owner.get(buildUrl(row), {}, function (json) {
                if (!json || !Array.isArray(json.results)) return call(empty(row.title));
                json.title = row.title;
                json.results = shuffle(json.results.slice()).slice(0, 20);
                call(json);
            }, function () {
                call(empty(row.title));
            }, { life: CONFIG.cacheLife });
        };
    }

    function register() {
        var idx = shuffle(CONFIG.indexes.slice());

        ROWS.forEach(function (row, i) {
            var loaderFn = loader(row);
            loaderFn.__surs_spread = row.name;

            Lampa.ContentRows.add({
                index: idx[i % idx.length],
                name: row.name,
                title: row.title,
                screen: ['main'],
                call: function () {
                    return loaderFn;
                }
            });
        });
    }

    function start() {
        if (!window.Lampa || !Lampa.ContentRows || !Lampa.Api || !Lampa.Api.sources || !Lampa.Api.sources.tmdb) {
            console.error('SURS RUS ROWS', 'Lampa не готова');
            return;
        }
        register();
        console.log('SURS RUS ROWS: ряды добавлены');
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) {
        if (e.type === 'ready') start();
    });
})();