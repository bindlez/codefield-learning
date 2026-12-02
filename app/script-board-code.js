// Code visualization for Script Board.
//
// Keeps the source text and field-to-scene effects separate from the DOM so the
// inspector's Code tab can be tested as data, not markup.

import {formatFieldValue} from './script-board-model.js';

const EFFECTS = Object.freeze({
  backdrop: {
    hue: 'wash hue',
    stars: 'star density',
    grid: 'floor grid',
    vignette: 'edge falloff',
    glow: 'center bloom'
  },
  orbit: {
    radius: 'ellipse radius',
    squash: 'vertical squash',
    speed: 'angular speed',
    size: 'body radius',
    trail: 'comet tail',
    direction: 'orbit direction',
    color: 'body + tail color'
  },
  pulse: {
    bpm: 'ring tempo',
    reach: 'ring travel',
    rings: 'ring count',
    thickness: 'ring weight',
    style: 'rings or halo',
    color: 'ring + core color'
  },
  particles: {
    count: 'particle count',
    shape: 'motion field',
    speed: 'drift speed',
    spread: 'field radius',
    size: 'particle size',
    gravity: 'vertical pull',
    color: 'light color'
  },
  wave: {
    amplitude: 'line height',
    frequency: 'wave count',
    speed: 'travel speed',
    lines: 'line count',
    mirror: 'secondary wave',
    color: 'line color'
  },
  scan: {
    direction: 'sweep axis',
    speed: 'sweep speed',
    thickness: 'band width',
    opacity: 'band strength',
    color: 'band color'
  },
  label: {
    text: 'rendered string',
    x: 'horizontal position',
    y: 'vertical position',
    size: 'type size',
    align: 'text anchor',
    glow: 'text halo',
    color: 'type color'
  }
});

function literalFor(field, value) {
  if (field.type === 'text' || field.type === 'select') return JSON.stringify(String(value));
  if (field.type === 'boolean') return value ? 'true' : 'false';
  if (field.type === 'color') return JSON.stringify(String(value));
  return String(Number(value));
}

export function fieldEffect(scriptId, key) {
  return EFFECTS[scriptId]?.[key] || 'drives the scene';
}

export function buildScriptView(component, script) {
  const fields = script.fields.map(field => {
    const value = component.values[field.key];
    return {
      key: field.key,
      label: field.label,
      type: field.type,
      value,
      literal: literalFor(field, value),
      display: formatFieldValue(field, value),
      effect: fieldEffect(script.id, field.key)
    };
  });
  const lines = [
    {kind: 'comment', text: '// ' + script.group.toLowerCase() + ' behaviour attached to scene'},
    {kind: 'signature', script: script.name},
    ...fields.map(field => ({kind: 'field', ...field})),
    {kind: 'close'},
    {kind: 'comment', text: '// ' + fields.length + ' live properties · edits apply on input'}
  ];
  return {
    filename: script.id + '.script',
    name: script.name,
    lines,
    fields,
    bindings: fields.map(field => ({key: field.key, label: field.label, display: field.display, effect: field.effect}))
  };
}

export function sourceText(view) {
  return view.lines.map(line => {
    if (line.kind === 'comment') return line.text;
    if (line.kind === 'signature') return 'script ' + line.script + ' {';
    if (line.kind === 'close') return '}';
    return '  ' + line.key + ': ' + line.literal + ', // ' + line.effect;
  }).join('\n');
}
