// The one editor model.
//
// Every surface mounts the same base editor from `src/editor.js` and the same
// workspace wrapper from `app/workspace-editor.js`. A surface is a named preset
// of layers, not a second editor implementation. Layers only add behavior on
// top of the base model:
//
//   core -> language -> values -> preview -> insights -> workspace -> execution
//
// Popout is intentionally the one lean surface: it keeps the core editor,
// language behavior, and the shared model, but no side panels.

import { sourceVersion } from '../src/trace-contract.js';

export const EDITOR_LAYERS = Object.freeze({
  language: 'Tokenizer, completion, formatting, and inference',
  values: 'Current value, method preview, and value explorer',
  preview: 'Expression preview under the editor',
  insights: 'Insights panel and semantic code map',
  workspace: 'Editor tools, file manager, and mobile pad',
  history: 'Value history panel',
  execution: 'Trace steps, stories, and recorded output'
});

const FULL = ['language', 'values', 'preview', 'insights', 'workspace', 'execution'];

export const EDITOR_SURFACES = Object.freeze({
  default: FULL,
  playground: [...FULL, 'history'],
  practice: FULL,
  learn: FULL,
  notebook: FULL,
  extension: FULL,
  voice: FULL,
  algorithm: FULL,
  studio: FULL,
  documentation: FULL,
  projects: FULL,
  example: FULL,
  popout: ['language']
});

export function editorPlan(surface = 'default', options = {}) {
  const name = Object.hasOwn(EDITOR_SURFACES, surface) ? surface : 'default';
  let layers = new Set(EDITOR_SURFACES[name]);
  // `minimal` remains supported for embedded references and legacy hosts.
  if (options.minimal) layers = new Set(['language']);
  if (Array.isArray(options.layers)) layers = new Set(options.layers.filter(layer => Object.hasOwn(EDITOR_LAYERS, layer)));
  return {
    surface: name,
    layers,
    has: layer => layers.has(layer),
    minimal: !layers.has('values') && !layers.has('insights') && !layers.has('workspace'),
    flags: Object.fromEntries(Object.keys(EDITOR_LAYERS).map(layer => [layer, layers.has(layer)]))
  };
}

/**
 * One editor session's state. Layers read it; hosts may subscribe to changes.
 * This module never touches the DOM and never parses a trace.
 */
export function createEditorModel({ surface = 'default', language = '', source = '', options = {} } = {}) {
  const plan = editorPlan(surface, options);
  const state = {
    surface: plan.surface,
    language: language || '',
    source: String(source ?? ''),
    observation: null,
    trace: null,
    steps: [],
    stepIndex: 0,
    traceSource: null,
    stale: false
  };
  const listeners = new Set();

  function emit(reason) {
    const snapshot = api.snapshot();
    for (const listener of listeners) {
      try { listener(reason, snapshot); } catch { /* A host listener must not break the editor. */ }
    }
  }

  const api = {
    plan,
    get surface() { return state.surface; },
    get language() { return state.language; },
    get source() { return state.source; },
    get observation() { return state.observation; },
    get trace() { return state.trace; },
    get steps() { return state.steps; },
    get stepIndex() { return state.stepIndex; },
    get stale() { return state.stale; },
    get layers() { return [...plan.layers]; },
    has: plan.has,
    setLanguage(language, source = state.source) {
      state.language = language || '';
      state.source = String(source ?? '');
      state.stale = Boolean(state.traceSource && sourceVersion(state.source) !== state.traceSource);
      emit('language');
    },
    setSource(source, info = {}) {
      state.source = String(source ?? '');
      state.stale = Boolean(state.traceSource && sourceVersion(state.source) !== state.traceSource);
      emit('source', info);
    },
    observe(values, label = '') {
      state.observation = { values: values || [], label };
      emit('observation');
    },
    clearObservation() {
      state.observation = null;
      emit('observation');
    },
    recordTrace(trace) {
      state.trace = trace || null;
      state.steps = Array.isArray(trace?.steps) ? trace.steps : [];
      state.stepIndex = 0;
      state.traceSource = trace?.sourceVersion || (trace ? sourceVersion(state.source) : null);
      state.stale = Boolean(state.traceSource && state.traceSource !== sourceVersion(state.source));
      emit('trace');
    },
    setSteps(steps, index = 0, handler = null) {
      state.steps = Array.isArray(steps) ? steps : [];
      state.stepIndex = Number.isInteger(index) ? index : 0;
      state.onStep = handler;
      emit('steps');
    },
    selectStep(index) {
      if (!state.steps.length) return null;
      state.stepIndex = Math.max(0, Math.min(state.steps.length - 1, Number(index) || 0));
      emit('step');
      return state.steps[state.stepIndex] || null;
    },
    stepBack() { return api.selectStep(state.stepIndex - 1); },
    stepForward() { return api.selectStep(state.stepIndex + 1); },
    clearTrace() {
      state.trace = null;
      state.steps = [];
      state.stepIndex = 0;
      state.traceSource = null;
      state.stale = false;
      emit('trace');
    },
    isStale(source = state.source) {
      return Boolean(state.traceSource && sourceVersion(source) !== state.traceSource);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot() {
      return {
        ...state,
        steps: state.steps.slice(),
        plan: { surface: plan.surface, layers: [...plan.layers], flags: { ...plan.flags }, minimal: plan.minimal }
      };
    },
    destroy() { listeners.clear(); }
  };
  return api;
}
