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
})();