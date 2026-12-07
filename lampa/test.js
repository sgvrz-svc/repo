(function () {
    'use strict';

    if (window.surs_rus_rows_ready) return;
    window.surs_rus_rows_ready = true;

    var CONFIG = {
        cacheLife: 1000 * 60 * 30,
        minVotes: 30,
        minRating: 4.0,
        indexes: [4, 6, 8, 10, 12, 14, 16, 18, 20, 22],
        genresIndex: 1,
        rusShare: 0.5,
        rowSize: 20,
        mixSource: 'rus_genre_mix'
    };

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

    var RANDOM_SORTS = [
        'popularity.desc',
        'vote_average.desc',
        'vote_count.desc',
        'revenue.desc',
        'primary_release_date.desc'
    ];

    var GENRE_CSS = [
        '.rus-genre-tile{width:12.75em!important}',
        '.rus-genre-tile .card__view{height:6.4em!important;padding-bottom:0!important;border-radius:1em;display:flex;align-items:center;justify-content:center;overflow:hidden}',
        '.rus-genre-tile .card__title,.rus-genre-tile .card__age,.rus-genre-tile .card__img{display:none!important}',
        '.rus-genre-tile.focus .card__view,.rus-genre-tile.hover .card__view{outline:0.35em solid rgb(255,255,255)!important;outline-offset:0.5em!important}',
        '.rus-genre-tile__text{color:#fff;font-size:1.6em;font-weight:700;text-align:center;padding:0 .5em;text-shadow:0 2px 6px rgba(0,0,0,.35);line-height:1.15}'
    ].join('');

    function tmdb() {
        return Lampa.Api.sources.tmdb;
    }

    function rand(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function shuffle(arr) {
        for (var i = arr.length - 1; i > 0; i--) {
            var j = rand(0, i);
            var t = arr[i];
            arr[i] = arr[j];
            arr[j] = t;
        }
        return arr;
    }

    function emptyRow(title) {
        return { title: title, results: [] };
    }

    function discoverUrl(type, sort, minVotes, extra) {
        return 'discover/' + type + '?sort_by=' + sort +
            '&vote_count.gte=' + minVotes +
            '&include_adult=false' + (extra || '');
    }

    function rowUrl(row) {
        var url = discoverUrl(
            row.type === 'tv' ? 'tv' : 'movie',
            row.sort,
            row.minVotes || CONFIG.minVotes,
            '&with_origin_country=RU&with_original_language=ru&vote_average.gte=' + CONFIG.minRating
        );
        return row.randomPage ? url + '&page=' + rand(1, 5) : url;
    }

    function genreUrl(genreId, russian) {
        return discoverUrl(
            'movie',
            RANDOM_SORTS[rand(0, RANDOM_SORTS.length - 1)],
            CONFIG.minVotes,
            '&with_genres=' + genreId + (russian ? '&with_origin_country=RU&with_original_language=ru' : '')
        );
    }

    function rowLoader(row) {
        var fn = function (call) {
            tmdb().get(rowUrl(row), {}, function (json) {
                if (!json || !Array.isArray(json.results)) return call(emptyRow(row.title));
                json.title = row.title;
                json.results = shuffle(json.results.slice()).slice(0, CONFIG.rowSize);
                call(json);
            }, function () {
                call(emptyRow(row.title));
            }, { life: CONFIG.cacheLife });
        };
        fn.__surs_spread = row.name;
        return fn;
    }

    function mergeMixed(ru, other) {
        var out = [];
        var seen = {};
        var i = 0;
        var r = 0;

        shuffle(ru);
        shuffle(other);

        while (i < other.length || r < ru.length) {
            var takeRu = r < ru.length && (i >= other.length || Math.random() < CONFIG.rusShare);
            var item = takeRu ? ru[r++] : other[i++];
            if (item && !seen[item.id]) {
                seen[item.id] = true;
                out.push(item);
            }
        }

        return out;
    }

    function mixGenre(genreId, page, done) {
        var ru = [];
        var other = [];
        var left = 2;

        function finish() {
            if (--left > 0) return;
            var results = mergeMixed(ru, other);
            done({ results: results, page: page, total_pages: 50, total_results: results.length });
        }

        function load(russian, onItems) {
            tmdb().get(genreUrl(genreId, russian) + '&page=' + page, {}, function (json) {
                if (json && Array.isArray(json.results)) onItems(json.results);
                finish();
            }, finish, { life: CONFIG.cacheLife });
        }

        load(true, function (items) {
            ru = items;
        });
        load(false, function (items) {
            other = items.filter(function (m) {
                return m.original_language !== 'ru';
            });
        });
    }

    function registerMixSource() {
        var source = Object.assign({}, tmdb());
        source.list = function (params, oncomplete) {
            mixGenre(params.genre || params.url, params.page || 1, oncomplete);
        };
        Lampa.Api.sources[CONFIG.mixSource] = source;
    }

    function openGenre(genre) {
        Lampa.Activity.push({
            url: String(genre.id),
            genre: genre.id,
            title: genre.title,
            component: 'category_full',
            source: CONFIG.mixSource,
            card_type: true,
            page: rand(1, 5)
        });
    }

    function addGenreStyles() {
        if (document.getElementById('rus-genre-css')) return;
        var style = document.createElement('style');
        style.id = 'rus-genre-css';
        style.textContent = GENRE_CSS;
        document.head.appendChild(style);
    }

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
                        addGenreStyles();
                        this.html.addClass('rus-genre-tile');

                        var view = this.html.find('.card__view');
                        var text = document.createElement('div');

                        view.style.background = genre.grad;
                        text.className = 'rus-genre-tile__text';
                        text.textContent = genre.title;
                        view.appendChild(text);
                    },
                    onlyEnter: function () {
                        openGenre(genre);
                    }
                }
            }
        };
    }

    function genresLoader() {
        var fn = function (call) {
            call({
                title: 'Жанры: случайная подборка',
                results: GENRE_TILES.map(genreTile),
                params: { items: { view: CONFIG.rowSize, mapping: 'line' } }
            });
        };
        fn.__surs_spread = 'rus_genres_buttons';
        return fn;
    }

    function addRow(name, title, index, createLoader) {
        Lampa.ContentRows.add({
            index: index,
            name: name,
            title: title,
            screen: ['main'],
            call: createLoader
        });
    }

    function start() {
        if (!window.Lampa || !Lampa.ContentRows || !Lampa.Api || !Lampa.Api.sources || !tmdb()) return;

        var indexes = shuffle(CONFIG.indexes.slice());

        ROWS.forEach(function (row, i) {
            var loader = rowLoader(row);
            addRow(row.name, row.title, indexes[i % indexes.length], function () {
                return loader;
            });
        });

        addRow('rus_genres_buttons', 'Жанры', CONFIG.genresIndex, genresLoader);
        registerMixSource();
    }

    if (window.appready) start();
    else Lampa.Listener.follow('app', function (e) {
        if (e.type === 'ready') start();
    });
})();