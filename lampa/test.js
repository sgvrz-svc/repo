(function () {
    'use strict';

    if (window.surs_rus_rows_ready) return;
    window.surs_rus_rows_ready = true;

    var CONFIG = {
        cacheLife: 1000 * 60 * 30,                      // кеш запросов 30 минут
        minVotes: 30,                                   // минимальное число голосов
        minRating: 4.0,                                 // минимальный рейтинг
        indexes: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22], // индексы рядов: (3, 5, 7, 9, 11)
        genresIndex: 1,                                 // позиция ряда жанров
        debug: true,                                    // логи в консоль
        screenLog: true                                 // дублировать ключевые логи всплывашками на экране
    };

    var logCounter = 0;

    function log() {
        if (!CONFIG.debug) return;
        var args = Array.prototype.slice.call(arguments);
        var text = args.map(function (a) {
            if (typeof a === 'string') return a;
            try { return JSON.stringify(a); } catch (e) { return String(a); }
        }).join(' ');
        logCounter++;
        if (window.console) console.log('[rus #' + logCounter + ']', text);
        if (CONFIG.screenLog && window.Lampa && Lampa.Noty && Lampa.Noty.show) {
            try { Lampa.Noty.show('[rus #' + logCounter + '] ' + text); } catch (e) {}
        }
    }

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
        { name: 'rus_mix_revenue', title: 'Российские фильмы: кассовые сборы', sort: 'revenue.desc' }
    ];

    var GENRE_TILES = [
        { id: 28,    title: 'Боевик', grad: 'linear-gradient(135deg,#ff512f,#dd2476)' },
        { id: 35,    title: 'Комедия', grad: 'linear-gradient(135deg,#f7971e,#ffd200)' },
        { id: 18,    title: 'Драма', grad: 'linear-gradient(135deg,#373b44,#4286f4)' },
        { id: 53,    title: 'Триллер', grad: 'linear-gradient(135deg,#232526,#414345)' },
        { id: 27,    title: 'Ужасы', grad: 'linear-gradient(135deg,#141e30,#8e0e00)' },
        { id: 878,   title: 'Фантастика', grad: 'linear-gradient(135deg,#00c6ff,#0072ff)' },
        { id: 10749, title: 'Мелодрама', grad: 'linear-gradient(135deg,#ee9ca7,#ffdde1)' },
        { id: 80,    title: 'Криминал', grad: 'linear-gradient(135deg,#434343,#000000)' },
        { id: 12,    title: 'Приключения', grad: 'linear-gradient(135deg,#11998e,#38ef7d)' },
        { id: 14,    title: 'Фэнтези', grad: 'linear-gradient(135deg,#7f00ff,#e100ff)' },
        { id: 16,    title: 'Мультфильмы', grad: 'linear-gradient(135deg,#fc4a1a,#f7b733)' },
        { id: 99,    title: 'Документальные', grad: 'linear-gradient(135deg,#136a8a,#267871)' }
    ];

    var RANDOM_SORTS = ['popularity.desc', 'vote_average.desc', 'vote_count.desc', 'revenue.desc', 'primary_release_date.desc'];

    var RUS_SHARE = 0.5;
    var MIX_SOURCE = 'rus_genre_mix';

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

    function genreUrl(genreId, origin) {
        return 'discover/movie?with_genres=' + genreId +
            (origin ? '&with_origin_country=RU&with_original_language=ru' : '') +
            '&sort_by=' + RANDOM_SORTS[rand(0, RANDOM_SORTS.length - 1)] +
            '&vote_count.gte=' + CONFIG.minVotes +
            '&include_adult=false';
    }

    function mixGenre(genreId, page, done) {
        var owner = Lampa.Api.sources.tmdb;
        var ru = [], other = [], left = 2;

        function finish() {
            if (--left > 0) return;
            var out = [], i = 0, r = 0, seen = {};
            shuffle(ru); shuffle(other);
            while (i < other.length || r < ru.length) {
                var pick = (r < ru.length && (i >= other.length || Math.random() < RUS_SHARE))
                    ? ru[r++] : other[i++];
                if (pick && !seen[pick.id]) { seen[pick.id] = true; out.push(pick); }
            }
            done({ results: out, page: page, total_pages: 50, total_results: out.length });
        }

        function load(url, fn) {
            owner.get(url + '&page=' + page, {}, function (json) {
                if (json && Array.isArray(json.results)) fn(json.results);
                finish();
            }, finish, { life: CONFIG.cacheLife });
        }

        load(genreUrl(genreId, true), function (items) { ru = items; });
        load(genreUrl(genreId, false), function (items) {
            other = items.filter(function (m) { return m.original_language !== 'ru'; });
        });
    }

    function registerMixSource() {
        var src = Object.assign({}, Lampa.Api.sources.tmdb);
        src.list = function (params, oncomplete, onerror) {
            mixGenre(params.genre || params.url, params.page || 1, oncomplete);
        };
        Lampa.Api.sources[MIX_SOURCE] = src;
    }

    function openRandomGenre(genre) {
        Lampa.Activity.push({
            url: String(genre.id),
            genre: genre.id,
            title: genre.title,
            component: 'category_full',
            source: MIX_SOURCE,
            card_type: true,
            page: rand(1, 5)
        });
    }

    var GENRE_CSS = [
        '.rus-genre-tile{width:12.75em!important}',
        '.rus-genre-tile .card__view{height:6.4em!important;padding-bottom:0!important;border-radius:1em;display:flex;align-items:center;justify-content:center;overflow:hidden}',
        '.rus-genre-tile .card__title,.rus-genre-tile .card__age,.rus-genre-tile .card__img{display:none!important}',
        '.rus-genre-tile.focus .card__view,.rus-genre-tile.hover .card__view{outline:0.35em solid rgb(255,255,255)!important;outline-offset:0.5em!important}',
        '.rus-genre-tile__text{color:#fff;font-size:1.6em;font-weight:700;text-align:center;padding:0 .5em;text-shadow:0 2px 6px rgba(0,0,0,.35);line-height:1.15}'
    ].join('');

    function addGenreStyles() {
        if (document.getElementById('rus-genre-css')) return;
        var style = document.createElement('style');
        style.id = 'rus-genre-css';
        style.textContent = GENRE_CSS;
        document.head.appendChild(style);
    }

    var tilesCreated = 0;

    function genreTile(genre) {
        return {
            source: 'custom',
            id: 'rus_genre_' + genre.id,
            title: genre.title,
            name: genre.title,
            params: {
                module: Lampa.Maker.module('Card').only('Card', 'Callback'),
                emit: {
                    onCreate: function () {
                        try {
                            addGenreStyles();
                            tilesCreated++;

                            this.html.addClass('rus-genre-tile');
                            var view = this.html.find('.card__view');
                            view.style.background = genre.grad;
                            var text = document.createElement('div');
                            text.className = 'rus-genre-tile__text';
                            text.textContent = genre.title;
                            view.appendChild(text);
                        } catch (e) {
                            log('tile onCreate ERROR', String(e && e.message || e));
                        }
                    },
                    onlyEnter: function () { openRandomGenre(genre); }
                }
            }
        };
    }

    // Проверка: попали ли плитки в DOM после построения ряда
    function checkDom(stage) {
        setTimeout(function () {
            var n = document.querySelectorAll('.rus-genre-tile').length;
            log(stage + ': плиток в DOM =', n, ', создано onCreate =', tilesCreated);
        }, 2000);
    }

    // Новая функция ряда при каждом запросе (а не одна общая на всё время работы)
    function makeGenresRow() {
        var fn = function (call) {
            log('genresRow вызван');
            tilesCreated = 0;
            try {
                var payload = {
                    title: 'Жанры: случайная подборка',
                    results: GENRE_TILES.map(genreTile),
                    params: { items: { view: 20, mapping: 'line' } }
                };
                call(payload);
                log('genresRow: call(payload) выполнен, карточек =', payload.results.length);
                checkDom('после genresRow');
            } catch (e) {
                log('genresRow ERROR', String(e && e.message || e));
                call({ title: 'Жанры', results: [] });
            }
        };
        fn.__surs_spread = 'rus_genres_buttons'; // та же метка, что у остальных рядов
        return fn;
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

    function registerGenres() {
        Lampa.ContentRows.add({
            index: CONFIG.genresIndex,
            name: 'rus_genres_buttons',
            title: 'Жанры',
            screen: ['main'],
            call: function (params, screen) {
                log('Lampa запросила ряд жанров; screen =', screen, '; params =', params);
                return makeGenresRow();
            }
        });
    }

    function start() {
        if (!window.Lampa || !Lampa.ContentRows || !Lampa.Api || !Lampa.Api.sources || !Lampa.Api.sources.tmdb) {
            return;
        }
        register();
        registerGenres();
        registerMixSource();
        log('плагин запущен, genresIndex =', CONFIG.genresIndex);
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) {
        if (e.type === 'ready') start();
    });
})();