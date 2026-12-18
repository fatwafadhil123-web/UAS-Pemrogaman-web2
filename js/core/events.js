/* core/events.js - event bus sederhana untuk komunikasi antar modul */
(function (BK) {
  'use strict';

  const listeners = {};

  function on(name, fn) {
    (listeners[name] = listeners[name] || []).push(fn);
    return () => off(name, fn);
  }

  function off(name, fn) {
    listeners[name] = (listeners[name] || []).filter((f) => f !== fn);
  }

  function emit(name, payload) {
    (listeners[name] || []).slice().forEach((fn) => {
      try { fn(payload); } catch (err) { console.error('[events]', name, err); }
    });
  }

  BK.core.events = { on, off, emit };
})(window.BK);
