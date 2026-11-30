(function () {
    const DIR = 'core/';
    const SCRIPTS = [
        'no-censor.js', 
        'no-autostart.js'
    ];

    SCRIPTS.forEach(function (name) {
        const script = document.createElement('script');
        script.src = new URL(DIR + name, document.currentScript.src).href;
        script.async = false;
        document.head.appendChild(script);
    });
})();