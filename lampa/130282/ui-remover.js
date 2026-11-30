(function () {
    // Торренты с числом сидов меньше этого значения удаляются
    const MIN_SEEDS = 5;

    // Слова в названии торрента (без учёта регистра)
    const BLOCKED_TITLE_WORDS = ['TSRip', 'CAMRip', 'TS-Rip', 'CAM-Rip'];

    // container — класс контейнера, внутри которого ищем.
    // elements  — классы, которые должны быть у элемента одновременно.
    // level     — на сколько уровней вверх подняться перед удалением
    //             (знак игнорируется: -1 и 1 означают одно и то же).
    const RULES = [
        { container: 'head',                 elements: ['head__head__backward'],      level: 0 },
        { container: 'head',                 elements: ['head__logo-icon'],           level: 0 },
        { container: 'head',                 elements: ['head__menu-icon'],           level: 0 },
        { container: 'head',                 elements: ['head__markers'],             level: 0 },
        { container: 'head',                 elements: ['head__time'],                level: 0 },

        { container: 'head__actions',        elements: ['black-friday__button'],      level: 0 },
        { container: 'head__actions',        elements: ['open--broadcast'],           level: 0 },
        { container: 'head__actions',        elements: ['notice--icon'],              level: 0 },
        { container: 'head__actions',        elements: ['open--friends'],             level: 0 },
        { container: 'head__actions',        elements: ['open--open--profile'],       level: 0 },
        { container: 'head__actions',        elements: ['full--screen'],              level: 0 },

        { container: 'torrent-list',         elements: ['watched-history'],           level: 0 }

        // { container: 'menu',                 elements: ['menu__split'],               level: 0 },
        // { container: 'menu',                 elements: ['menu__case', 'nosort'],      level: 0 },
        // { container: 'explorer-card',        elements: ['explorer-card__head'],       level: 0 },

        // { container: 'explorer__files',      elements: ['explorer__files-head'],      level: 0 },
        // { container: 'explorer__files-body', elements: ['empty'],                     level: -1 }
    ];

    const coreUrl = new URL('../core/ui-remover.js', document.currentScript.src);
    coreUrl.searchParams.set('minSeeds', MIN_SEEDS);
    coreUrl.searchParams.set('blockedTitleWords', JSON.stringify(BLOCKED_TITLE_WORDS));
    coreUrl.searchParams.set('rules', JSON.stringify(RULES));

    const script = document.createElement('script');
    script.src = coreUrl.href;
    document.head.appendChild(script);
})();