(function () {
    const DIR = 'core/';
    const SCRIPTS = [
        'no-censor.js',
        'no-trailer.js',
        'no-autostart.js',
        'focus-border-style.js'
    ];

    SCRIPTS.forEach(function (name) {
        const script = document.createElement('script');
        script.src = new URL(DIR + name, document.currentScript.src).href;
        script.async = false;
        document.head.appendChild(script);
    });

    const MIN_SEEDS = 0;
    const BLOCKED_TITLE_WORDS = [
        'TSRip', 
        'CAMRip', 
        'TS-Rip', 
        'CAM-Rip'
    ];
    const RULES = [
        { container: 'head',                 elements: ['head__backward'],            level: 0 },
        { container: 'head',                 elements: ['head__logo-icon'],           level: 0 },
        { container: 'head',                 elements: ['head__menu-icon'],           level: 0 },
        { container: 'head',                 elements: ['head__markers'],             level: 0 },
        { container: 'head',                 elements: ['head__time'],                level: 0 },

        { container: 'head__actions',        elements: ['black-friday__button'],      level: 0 },
        { container: 'head__actions',        elements: ['open--broadcast'],           level: 0 },
        { container: 'head__actions',        elements: ['notice--icon'],              level: 0 },
        { container: 'head__actions',        elements: ['open--friends'],             level: 0 },
        { container: 'head__actions',        elements: ['open--profile'],             level: 0 },
        { container: 'head__actions',        elements: ['full--screen'],              level: 0 },


        { container: 'scroll__content',      elements: ['items-line--type-default'],  level: 0 },

        { container: 'torrent-list',         elements: ['watched-history'],           level: 0 }
    ];

    const coreUrl = new URL('/core/ui-remover.js', document.currentScript.src);
    coreUrl.searchParams.set('minSeeds', MIN_SEEDS);
    coreUrl.searchParams.set('blockedTitleWords', JSON.stringify(BLOCKED_TITLE_WORDS));
    coreUrl.searchParams.set('rules', JSON.stringify(RULES));

    const script = document.createElement('script');
    script.src = coreUrl.href;
    document.head.appendChild(script);
})();