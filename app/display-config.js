// Two-display configuration.
//
// Everything in this module is pure and browser-optional so the same rules
// drive the settings dialog, the companion window and the unit tests. The
// configuration is intentionally small: where the other monitor sits, what it
// shows, how much of it to use, and the two Windows-only window treatments.

export const DISPLAY_STORAGE_KEY = 'codefield.displays.v1';
export const DISPLAY_LAYOUTS = ['right', 'left', 'above', 'below'];
export const DISPLAY_SURFACES = ['code', 'split', 'result'];
export const DISPLAY_FITS = ['compact', 'roomy', 'full'];

export const DISPLAY_DEFAULTS = Object.freeze({
  version: 1,
  layout: 'right',
  surface: 'split',
  fit: 'roomy',
  borderless: true,
  topmost: false
});

const FIT_WIDTH = {compact: 720, roomy: 1040, full: Infinity};
const FIT_HEIGHT = {compact: 540, roomy: 760, full: Infinity};

export function normalizeDisplayConfig(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    version: 1,
    layout: DISPLAY_LAYOUTS.includes(source.layout) ? source.layout : DISPLAY_DEFAULTS.layout,
    surface: DISPLAY_SURFACES.includes(source.surface) ? source.surface : DISPLAY_DEFAULTS.surface,
    fit: DISPLAY_FITS.includes(source.fit) ? source.fit : DISPLAY_DEFAULTS.fit,
    borderless: typeof source.borderless === 'boolean' ? source.borderless : DISPLAY_DEFAULTS.borderless,
    topmost: typeof source.topmost === 'boolean' ? source.topmost : DISPLAY_DEFAULTS.topmost
  };
}

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try { return globalThis.localStorage; } catch { return null; }
}

export function readDisplayConfig(storage) {
  const store = resolveStorage(storage);
  try {
    return normalizeDisplayConfig(JSON.parse(store?.getItem(DISPLAY_STORAGE_KEY) || 'null'));
  } catch {
    return normalizeDisplayConfig(null);
  }
}

// Writing the same configuration is common (opening the dialog materializes
// defaults, a popup re-applies its surface). Only announce a real change so
// listeners do not re-place the window or restart the companion's program.
export function writeDisplayConfig(value, storage) {
  const config = normalizeDisplayConfig(value);
  const store = resolveStorage(storage);
  const previous = readDisplayConfig(store);
  try { store?.setItem(DISPLAY_STORAGE_KEY, JSON.stringify(config)); } catch {}
  if (!displayConfigEquals(config, previous) && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('codefield:display-config', {detail: config}));
  }
  return config;
}

export function screenRect(screenLike) {
  if (!screenLike || typeof screenLike !== 'object') return null;
  const width = Number(screenLike.availWidth ?? screenLike.width);
  const height = Number(screenLike.availHeight ?? screenLike.height);
  if (!(width > 0) || !(height > 0)) return null;
  return {
    left: Number.isFinite(Number(screenLike.availLeft))
      ? Number(screenLike.availLeft)
      : Number.isFinite(Number(screenLike.left)) ? Number(screenLike.left) : 0,
    top: Number.isFinite(Number(screenLike.availTop))
      ? Number(screenLike.availTop)
      : Number.isFinite(Number(screenLike.top)) ? Number(screenLike.top) : 0,
    width: Math.round(width),
    height: Math.round(height)
  };
}

// Screen Details exposes isPrimary and the virtual-desktop coordinates. The
// chosen edge is how we pick between several secondary monitors; with one
// secondary it simply confirms that screen. Layout is not used to offset the
// window inside the monitor (the companion is centred there).
export function pickSecondScreen(screens, layout = 'right') {
  if (!Array.isArray(screens) || screens.length < 2) return null;
  const primary = screens.find(screen => screen && screen.isPrimary === true) || screens[0];
  const primaryRect = screenRect(primary);
  const flagged = screens.some(screen => screen && typeof screen.isPrimary === 'boolean');
  const candidates = flagged
    ? screens.filter(screen => screen && screen.isPrimary === false)
    : screens.slice(1);
  if (!candidates.length) return null;
  if (!primaryRect) return screenRect(candidates[0]);
  const directional = candidates.filter(screen => {
    const rect = screenRect(screen);
    if (!rect) return false;
    if (layout === 'left') return rect.left + rect.width <= primaryRect.left;
    if (layout === 'above') return rect.top + rect.height <= primaryRect.top;
    if (layout === 'below') return rect.top >= primaryRect.top + primaryRect.height;
    return rect.left >= primaryRect.left + primaryRect.width;
  });
  return screenRect(directional[0] || candidates[0]);
}

export function displaySummary(snapshot = {}) {
  const screens = Array.isArray(snapshot.screens) ? snapshot.screens.filter(Boolean) : null;
  if (screens && screens.length) {
    const count = screens.length;
    return {
      count,
      extended: count > 1,
      label: count === 1 ? 'One display detected' : `${count} displays detected`
    };
  }
  if (snapshot.extended) return {count: 2, extended: true, label: 'Second display detected'};
  return {count: 1, extended: false, label: 'One display detected'};
}

export function surfaceLabel(surface) {
  if (surface === 'code') return 'Code';
  if (surface === 'result') return 'Live result';
  return 'Code + result';
}

// Bounds are in the browser's virtual-desktop coordinates. When the second
// screen is known we centre a fixed-size window inside its work area (or fill
// it); when it is not, we place the window just beyond the chosen edge of the
// primary display and let the local helper correct the exact position.
export function companionBounds(value, primary, secondary) {
  const config = normalizeDisplayConfig(value);
  const base = screenRect(primary) || {left: 0, top: 0, width: 1440, height: 900};
  const target = screenRect(secondary);
  const wantedWidth = FIT_WIDTH[config.fit];
  const wantedHeight = FIT_HEIGHT[config.fit];

  if (target) {
    const width = config.fit === 'full'
      ? Math.round(Math.max(320, target.width))
      : Math.round(Math.max(320, Math.min(wantedWidth, target.width - 24)));
    const height = config.fit === 'full'
      ? Math.round(Math.max(300, target.height))
      : Math.round(Math.max(300, Math.min(wantedHeight, target.height - 24)));
    return {
      left: Math.round(target.left + Math.max(0, (target.width - width) / 2)),
      top: Math.round(target.top + Math.max(0, (target.height - height) / 2)),
      width,
      height
    };
  }

  const width = Math.round(Math.max(320, Math.min(wantedWidth, base.width)));
  const height = Math.round(Math.max(300, Math.min(wantedHeight, base.height)));
  const right = base.left + base.width;
  const bottom = base.top + base.height;
  if (config.layout === 'left') return {left: Math.round(base.left - width), top: base.top, width, height};
  if (config.layout === 'above') return {left: base.left, top: Math.round(base.top - height), width, height};
  if (config.layout === 'below') return {left: base.left, top: bottom, width, height};
  return {left: right, top: base.top, width, height};
}

export function displayConfigEquals(a, b) {
  const left = normalizeDisplayConfig(a);
  const right = normalizeDisplayConfig(b);
  return ['version', 'layout', 'surface', 'fit', 'borderless', 'topmost']
    .every(key => left[key] === right[key]);
}
