import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DISPLAY_DEFAULTS,
  companionBounds,
  displayConfigEquals,
  displaySummary,
  normalizeDisplayConfig,
  pickSecondScreen,
  readDisplayConfig,
  screenRect,
  surfaceLabel,
  writeDisplayConfig
} from '../app/display-config.js';

test('display configuration normalizes unknown values back to defaults', () => {
  assert.deepEqual(normalizeDisplayConfig(null), DISPLAY_DEFAULTS);
  assert.deepEqual(normalizeDisplayConfig({layout: 'diagonal', surface: 'video', fit: 'huge', borderless: 'yes'}), DISPLAY_DEFAULTS);
  assert.deepEqual(
    normalizeDisplayConfig({layout: 'left', surface: 'result', fit: 'full', borderless: false, topmost: true}),
    {version: 1, layout: 'left', surface: 'result', fit: 'full', borderless: false, topmost: true}
  );
  assert.equal(displayConfigEquals(DISPLAY_DEFAULTS, {layout: 'right', surface: 'split', fit: 'roomy'}), true);
  assert.equal(displayConfigEquals(DISPLAY_DEFAULTS, {layout: 'left'}), false);
});

test('display configuration survives storage and ignores corrupt JSON', () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
  writeDisplayConfig({layout: 'above', surface: 'code', fit: 'compact'}, storage);
  assert.equal(readDisplayConfig(storage).layout, 'above');
  assert.equal(readDisplayConfig(storage).surface, 'code');
  storage.setItem('codefield.displays.v1', '{not json');
  assert.deepEqual(readDisplayConfig(storage), DISPLAY_DEFAULTS);
});

test('writes only announce a real configuration change', () => {
  const previousWindow = globalThis.window;
  const previousCustomEvent = globalThis.CustomEvent;
  const events = [];
  if (typeof globalThis.CustomEvent !== 'function') {
    globalThis.CustomEvent = class CustomEvent {
      constructor(type, init) { this.type = type; this.detail = init?.detail; }
    };
  }
  globalThis.window = {dispatchEvent: event => events.push(event.detail)};
  try {
    const values = new Map();
    const storage = {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value)
    };
    const config = {...DISPLAY_DEFAULTS, layout: 'left'};
    writeDisplayConfig(config, storage);
    writeDisplayConfig({...config}, storage);
    assert.equal(events.length, 1);
    writeDisplayConfig({...config, fit: 'compact'}, storage);
    assert.equal(events.length, 2);
    assert.equal(events[1].fit, 'compact');
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
    if (previousCustomEvent === undefined) delete globalThis.CustomEvent;
    else globalThis.CustomEvent = previousCustomEvent;
  }
});

test('screen rectangles validate work areas and pick the secondary display', () => {
  assert.equal(screenRect(null), null);
  assert.equal(screenRect({width: 0, height: 1080}), null);
  assert.deepEqual(screenRect({availLeft: -1920, availTop: 0, availWidth: 1920, availHeight: 1040}), {
    left: -1920, top: 0, width: 1920, height: 1040
  });
  assert.equal(pickSecondScreen([{isPrimary: true}]), null);
  assert.deepEqual(
    pickSecondScreen([
      {isPrimary: true, availWidth: 1920, availHeight: 1080},
      {isPrimary: false, availLeft: 1920, availWidth: 2560, availHeight: 1440}
    ]),
    {left: 1920, top: 0, width: 2560, height: 1440}
  );
  assert.equal(pickSecondScreen([{isPrimary: true}, {isPrimary: true}]), null);
  assert.deepEqual(screenRect({left: -1280, top: 24, width: 1280, height: 1024}), {
    left: -1280,
    top: 24,
    width: 1280,
    height: 1024
  });
});

test('the chosen edge picks the matching secondary monitor', () => {
  const screens = [
    {isPrimary: true, availLeft: 0, availTop: 0, availWidth: 1920, availHeight: 1080},
    {isPrimary: false, availLeft: 1920, availTop: 0, availWidth: 1920, availHeight: 1080},
    {isPrimary: false, availLeft: -1280, availTop: 0, availWidth: 1280, availHeight: 1024},
    {isPrimary: false, availLeft: 0, availTop: -900, availWidth: 1600, availHeight: 900},
    {isPrimary: false, availLeft: 0, availTop: 1080, availWidth: 1600, availHeight: 900}
  ];
  assert.equal(pickSecondScreen(screens, 'right').width, 1920);
  assert.equal(pickSecondScreen(screens, 'left').left, -1280);
  assert.equal(pickSecondScreen(screens, 'above').top, -900);
  assert.equal(pickSecondScreen(screens, 'below').top, 1080);
  assert.equal(pickSecondScreen(screens).left, 1920);
  assert.equal(pickSecondScreen([screens[0], screens[2]], 'right').left, -1280);
  assert.deepEqual(companionBounds({layout: 'left', fit: 'compact'}, screens[0], pickSecondScreen(screens, 'left')), {
    left: -1000,
    top: 242,
    width: 720,
    height: 540
  });
});

test('display summary reports detected screens without inventing a second one', () => {
  assert.equal(displaySummary({}).label, 'One display detected');
  assert.equal(displaySummary({extended: true}).label, 'Second display detected');
  assert.equal(displaySummary({screens: [{}, {}]}).label, '2 displays detected');
  assert.equal(displaySummary({screens: [{}], extended: true}).extended, false);
  assert.equal(surfaceLabel('code'), 'Code');
  assert.equal(surfaceLabel('split'), 'Code + result');
  assert.equal(surfaceLabel('result'), 'Live result');
});

test('companion bounds sit beyond the chosen primary edge when no second screen is known', () => {
  const primary = {availLeft: 0, availTop: 0, availWidth: 1920, availHeight: 1040};
  const right = companionBounds({layout: 'right', fit: 'compact'}, primary, null);
  assert.deepEqual(right, {left: 1920, top: 0, width: 720, height: 540});
  const left = companionBounds({layout: 'left', fit: 'compact'}, primary, null);
  assert.deepEqual(left, {left: -720, top: 0, width: 720, height: 540});
  const above = companionBounds({layout: 'above', fit: 'compact'}, primary, null);
  assert.deepEqual(above, {left: 0, top: -540, width: 720, height: 540});
  const below = companionBounds({layout: 'below', fit: 'compact'}, primary, null);
  assert.deepEqual(below, {left: 0, top: 1040, width: 720, height: 540});
});

test('companion bounds centre a known second screen and fill it when asked', () => {
  const primary = {availLeft: 0, availTop: 0, availWidth: 1920, availHeight: 1040};
  const secondary = {availLeft: 1920, availTop: 0, availWidth: 2560, availHeight: 1400};
  const roomy = companionBounds({fit: 'roomy'}, primary, secondary);
  assert.equal(roomy.width, 1040);
  assert.equal(roomy.height, 760);
  assert.equal(roomy.left, 1920 + (2560 - 1040) / 2);
  assert.equal(roomy.top, (1400 - 760) / 2);
  const full = companionBounds({fit: 'full'}, primary, secondary);
  assert.deepEqual(full, {left: 1920, top: 0, width: 2560, height: 1400});
});

test('companion bounds never exceed a small second screen', () => {
  const bounds = companionBounds({fit: 'roomy'}, {width: 1920, height: 1040}, {
    availLeft: 1920, availTop: 0, availWidth: 1024, availHeight: 768
  });
  assert.equal(bounds.width, 1000);
  assert.equal(bounds.height, 744);
  assert.equal(bounds.left, 1932);
  assert.equal(bounds.top, 12);
});
