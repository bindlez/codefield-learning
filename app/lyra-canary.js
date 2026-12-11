// Versioned Lyra canary loader for the voice workspace.
//
// This stays a classic script so it does not enter the route bundle. It uses the
// boot queue in voice.html, or the live bridge after that module loads. The
// command parser and editor are not part of this path.
(function () {
  'use strict';

  var VERSION = '1.1.0';
  var STORAGE_KEY = 'codefield.voice.provider';
  var PROVIDER_PATH = 'lyra/' + VERSION + '/lyra-codefield.js';

  function shouldLoad(search, choice) {
    if (choice === 'lyra') return true;
    try {
      return new URLSearchParams(search || '').get('lyra') === '1';
    } catch {
      return false;
    }
  }

  function bundleUrl(base) {
    var fallback = typeof location !== 'undefined' ? location.href : 'https://codefield.invalid/app/voice.html';
    return new URL(PROVIDER_PATH, base || fallback).href;
  }

  function start(options) {
    var settings = options || {};
    var choice = settings.choice;
    if (choice === undefined) {
      choice = 'auto';
      try {
        choice = localStorage.getItem(STORAGE_KEY) || 'auto';
      } catch {
        // Storage can be blocked. The browser fallback still works.
      }
    }
    var search = settings.search !== undefined ? settings.search : location.search;
    if (!shouldLoad(search, choice)) return Promise.resolve(false);

    var url = bundleUrl(settings.base || document.baseURI);
    var load = typeof settings.importer === 'function'
      ? settings.importer
      : function (target) { return import(target); };
    var reload = typeof settings.reload === 'function'
      ? settings.reload
      : function () { location.reload(); };

    return load(url).then(
      function () {
        return true;
      },
      function (error) {
        if (choice === 'lyra') {
          // A saved Lyra choice would otherwise leave the page without any
          // provider. Put Browser speech back and reload once.
          try {
            localStorage.setItem(STORAGE_KEY, 'auto');
          } catch {
            // Reload still restores Auto for this page.
          }
          try {
            reload();
          } catch {
            // The page remains usable with Browser speech.
          }
        } else {
          try {
            console.warn('Lyra canary did not load; Browser speech remains available.', error);
          } catch {
            // No console is not a failure.
          }
        }
        return false;
      },
    );
  }

  window.CodefieldLyraCanary = Object.freeze({
    version: VERSION,
    path: PROVIDER_PATH,
    shouldLoad: shouldLoad,
    bundleUrl: bundleUrl,
    start: start,
  });

  start();
})();
