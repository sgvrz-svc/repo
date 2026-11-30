(function () {
    const ACCENT = '#ff00ff';

    const coreUrl = new URL('../core/focus-border-style.js', document.currentScript.src);
    coreUrl.searchParams.set('accent', ACCENT);

    const script = document.createElement('script');
    script.src = coreUrl.href;
    document.head.appendChild(script);
})();