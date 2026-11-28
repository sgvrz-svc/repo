(function () {
    const SHOW_CARD = false;

    const coreUrl = new URL('../core/open-torrent.js', document.currentScript.src);
    coreUrl.searchParams.set('show_card', SHOW_CARD);

    const script = document.createElement('script');
    script.src = coreUrl.href;
    document.head.appendChild(script);
})();