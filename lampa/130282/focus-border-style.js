(function () {
    const ACCENT = 'rgb(230, 230, 230)';

    const coreUrl = new URL('../core/style.js', document.currentScript.src);
    coreUrl.searchParams.set('accent', ACCENT);

    const script = document.createElement('script');
    script.src = coreUrl.href;
    document.head.appendChild(script);
})();