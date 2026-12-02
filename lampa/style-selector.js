(function () {
  'use strict';

  const id = 'lampa-focus-selector';
  if (document.getElementById(id)) return;

  const accent = '#00FF00';
  const css = `
    .torrent-serial {
        background: rgba(0, 0, 0, 0.25);
        border: 0.4em solid #ffffff00 !important;
        border-radius: 1em;
    }
    .torrent-serial.focus {
        background-color: rgba(0, 0, 0, 0.25);;
        border: 0.4em solid ${accent} !important;
        border-radius: 1em;
    }
    .torrent-item.focus::after,
    .card-more__box .card__view::after, 
    .card.focus .card__view::after,
    .card.hover .card__view::after {
        top: -0.6em !important;
        left: -0.6em !important;
        right: -0.6em !important;
        bottom: -0.6em !important;
        border-width: 0.4em !important;
        border-color: ${accent} !important;
    }
  `;

  function start() {
    window.plugin_lampa_focus_selector_ready = true;

    const style = document.createElement('style');
    style.id = id;
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  if (window.appready) {
    start();
  } else {
    Lampa.Listener.follow('app', function (e) {
      if (e.type === 'ready') start();
    });
  }
})();
