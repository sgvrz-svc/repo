// ==UserScript==
// @name         Fast show page after DOM settles
// @namespace    local
// @version      1.3
// @match        *://*/*
// @run-at       document-start
// @noframes
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const QUIET_MS = 120;
  const MAX_WAIT_MS = 1500;

  const style = document.createElement('style');
  style.textContent = 'body { visibility: hidden !important; }';
  (document.head || document.documentElement).appendChild(style);

  let done = false;
  let timer = null;
  let observer = null;

  const show = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    if (observer) observer.disconnect();
    requestAnimationFrame(() => requestAnimationFrame(() => style.remove()));
  };

  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(show, QUIET_MS);
  };

  observer = new MutationObserver(() => {
    if (document.body) arm();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener('DOMContentLoaded', arm, { once: true });
  window.addEventListener('load', show, { once: true });
  setTimeout(show, MAX_WAIT_MS);
})();