/*
 * Persistent, framework-free settings panel.
 * Usage:
 *   const settings = GameSettings.mount();
 *   settings.open();
 *   settings.onChange((next, changedKey) => { ... });
 *
 * The state is stored in localStorage and is safe to use when storage is
 * unavailable (for example, in a restricted iframe or file preview).
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'pummel-party.settings.v1';
  var DEFAULTS = Object.freeze({
    quality: 'Medium',
    fpsCap: 60,
    shadows: true,
    sound: true,
    motionReduction: false
  });

  var QUALITY_OPTIONS = ['Low', 'Medium', 'High'];
  var FPS_OPTIONS = [30, 45, 60, 90, 120];
  var listeners = [];

  function readState() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULTS);
      return normalize(Object.assign({}, DEFAULTS, JSON.parse(raw)));
    } catch (_) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function normalize(next) {
    var state = Object.assign({}, DEFAULTS, next || {});
    if (QUALITY_OPTIONS.indexOf(state.quality) === -1) state.quality = DEFAULTS.quality;
    state.fpsCap = Number(state.fpsCap);
    if (FPS_OPTIONS.indexOf(state.fpsCap) === -1) state.fpsCap = DEFAULTS.fpsCap;
    state.shadows = Boolean(state.shadows);
    state.sound = Boolean(state.sound);
    state.motionReduction = Boolean(state.motionReduction);
    return state;
  }

  function saveState(state) {
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function emit(state, changedKey) {
    listeners.slice().forEach(function (listener) {
      try { listener(Object.assign({}, state), changedKey); } catch (_) {}
    });
    if (typeof global.CustomEvent === 'function' && global.dispatchEvent) {
      global.dispatchEvent(new CustomEvent('game-settings-change', {
        detail: { settings: Object.assign({}, state), changed: changedKey }
      }));
    }
  }

  function mount(options) {
    options = options || {};
    var state = readState();
    var root = document.createElement('div');
    root.className = 'settings-root';
    root.innerHTML = [
      '<button class="settings-open" type="button" aria-label="Open settings">⚙ <span>Settings</span></button>',
      '<div class="settings-backdrop" hidden>',
      '  <section class="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title">',
      '    <div class="settings-header"><div><p class="settings-eyebrow">GAME SETTINGS</p><h2 id="settings-title">Settings</h2></div><button class="settings-close" type="button" aria-label="Close settings">×</button></div>',
      '    <div class="settings-body">',
      '      <label class="settings-row"><span><strong>Quality</strong><small>Visual detail and performance</small></span><select data-setting="quality"></select></label>',
      '      <label class="settings-row"><span><strong>FPS cap</strong><small>Maximum frame rate</small></span><select data-setting="fpsCap"></select></label>',
      '      <label class="settings-row"><span><strong>Shadows</strong><small>Dynamic character and world shadows</small></span><input data-setting="shadows" type="checkbox"></label>',
      '      <label class="settings-row"><span><strong>Sound</strong><small>Music and gameplay effects</small></span><input data-setting="sound" type="checkbox"></label>',
      '      <label class="settings-row"><span><strong>Reduce motion</strong><small>Minimize camera shake and transitions</small></span><input data-setting="motionReduction" type="checkbox"></label>',
      '    </div>',
      '    <div class="settings-footer"><button class="settings-reset" type="button">Reset defaults</button><button class="settings-done" type="button">Done</button></div>',
      '  </section>',
      '</div>'
    ].join('');
    (options.container || document.body).appendChild(root);

    var backdrop = root.querySelector('.settings-backdrop');
    var panel = root.querySelector('.settings-panel');
    var openButton = root.querySelector('.settings-open');
    var closeButton = root.querySelector('.settings-close');
    var doneButton = root.querySelector('.settings-done');
    var resetButton = root.querySelector('.settings-reset');
    var quality = root.querySelector('[data-setting="quality"]');
    var fpsCap = root.querySelector('[data-setting="fpsCap"]');
    var fields = root.querySelectorAll('[data-setting]');

    QUALITY_OPTIONS.forEach(function (value) { quality.add(new Option(value, value)); });
    FPS_OPTIONS.forEach(function (value) { fpsCap.add(new Option(value + ' FPS', value)); });

    function sync() {
      fields.forEach(function (field) {
        var key = field.getAttribute('data-setting');
        if (field.type === 'checkbox') field.checked = state[key];
        else field.value = state[key];
      });
    }
    function update(key, value) {
      state = normalize(Object.assign({}, state, (function () { var o = {}; o[key] = value; return o; })()));
      saveState(state);
      emit(state, key);
    }
    function setOpen(open) {
      backdrop.hidden = !open;
      document.body.classList.toggle('settings-is-open', open);
      if (open) { sync(); closeButton.focus(); }
    }

    fields.forEach(function (field) {
      field.addEventListener('change', function () {
        update(field.getAttribute('data-setting'), field.type === 'checkbox' ? field.checked : field.value);
      });
    });
    openButton.addEventListener('click', function () { setOpen(true); });
    closeButton.addEventListener('click', function () { setOpen(false); });
    doneButton.addEventListener('click', function () { setOpen(false); });
    backdrop.addEventListener('click', function (event) { if (event.target === backdrop) setOpen(false); });
    resetButton.addEventListener('click', function () {
      state = Object.assign({}, DEFAULTS);
      saveState(state);
      sync();
      emit(state, 'reset');
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !backdrop.hidden) setOpen(false);
    });

    sync();
    return {
      open: function () { setOpen(true); },
      close: function () { setOpen(false); },
      get: function () { return Object.assign({}, state); },
      set: function (patch) { state = normalize(Object.assign({}, state, patch)); saveState(state); sync(); emit(state, 'api'); },
      reset: function () { resetButton.click(); },
      onChange: function (listener) { if (typeof listener === 'function') listeners.push(listener); return function () { listeners = listeners.filter(function (item) { return item !== listener; }); }; },
      destroy: function () { root.remove(); }
    };
  }

  global.GameSettings = { mount: mount, defaults: Object.assign({}, DEFAULTS), storageKey: STORAGE_KEY };
})(window);
