(function () {
    const BASE = document.currentScript.src;
    const DIR = 'core/';

    // const SCRIPTS = [
    //     'no-censor.js',
    //     'no-trailer.js',
    //     'no-autostart.js',
    //     'style-torrent.js'
    // ];

    // function load(url) {
    //     const script = document.createElement('script');
    //     script.src = url.href;
    //     script.async = false;
    //     document.head.appendChild(script);
    // }

    // SCRIPTS.forEach(function (name) {
    //     load(new URL(DIR + name, BASE));
    // });

    const MIN_SEEDS = 0;

    const BLOCKED_TITLE_WORDS = [
        'TSRip',
        'CAMRip',
        'TS-Rip',
        'CAM-Rip'
    ];

    const BLOCKED_TRACKER_WORDS = [
        'toloka',
        'mazepa'
    ];

    const RULES = [
        { container: 'menu',                 elements: ['menu__case'],                level: -1  },
        { container: 'menu',                 elements: ['menu__split'],               level: 0  },
        { container: 'menu',                 elements: ['menu__case', 'nosort'],      level: 0  },
        { container: 'head',                 elements: ['head__backward'],            level: 0  },
        { container: 'head',                 elements: ['head__logo-icon'],           level: 0  },
        { container: 'head',                 elements: ['head__menu-icon'],           level: 0  },
        { container: 'head',                 elements: ['head__markers'],             level: 0  },
        { container: 'head',                 elements: ['head__time'],                level: 0  },
        { container: 'head__body',           elements: ['head__title'],               level: 1  },
        { container: 'head__actions',        elements: ['black-friday__button'],      level: 0  },
        { container: 'head__actions',        elements: ['open--broadcast'],           level: 0  },
        { container: 'head__actions',        elements: ['open--friends'],             level: 0  },
        { container: 'head__actions',        elements: ['open--profile'],             level: 0  },
        { container: 'head__actions',        elements: ['full--screen'],              level: 0  },
        { container: 'head__actions',        elements: ['notice--icon'],              level: 0  },
        { container: 'torrent-item',         elements: ['torrent-item__size'],        level: 0  },
        { container: 'torrent-item',         elements: ['torrent-item__grabs'],       level: 0  }, 
        { container: 'torrent-list',         elements: ['watched-history'],           level: 0  },
        { container: 'items-line__title',    text: ['Комментарии'],                   level: -2 },
        { container: 'items-line__title',    text: ['Метаданные'],                    level: -2 },
        { container: 'items-line__title',    text: ['Настроения'],                    level: -2 },
        { container: 'items-line__title',    text: ['Рекомендации'],                  level: -2 },
        { container: 'items-line__title',    text: ['Похожие'],                       level: -2 }
    ];

    const remover = new URL(DIR + 'ui-remover.js', BASE);
    remover.searchParams.set('minSeeds', MIN_SEEDS);
    remover.searchParams.set('blockedTitleWords', JSON.stringify(BLOCKED_TITLE_WORDS));
    remover.searchParams.set('blockedTrackerWords', JSON.stringify(BLOCKED_TRACKER_WORDS));
    remover.searchParams.set('rules', JSON.stringify(RULES));
    load(remover);
})();