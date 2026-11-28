(function () {
    const ACCENT = 'rgb(255, 0, 155)';

    const coreUrl = new URL('../core/focus-border-style.js', document.currentScript.src);
    coreUrl.searchParams.set('accent', ACCENT);

    const script = document.createElement('script');
    script.src = coreUrl.href;
    document.head.appendChild(script);
})();