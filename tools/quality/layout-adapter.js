#!/usr/bin/env node
// Layout probe adapter.
//
// The score model is domain-neutral. This adapter turns a layout probe result
// (surfaces plus named observations) into the input the model expects. A future
// lesson or document adapter uses the same observe() shape.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const DEFAULT_CONFIG_PATH = fileURLToPath(new URL('./config/layout.json', import.meta.url));

export async function loadLayoutConfig(path = DEFAULT_CONFIG_PATH) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export function adaptLayoutProbe(probe, config) {
  const surfaces = Array.isArray(probe) ? probe : probe?.surfaces;
  if (!Array.isArray(surfaces) || !surfaces.length) {
    throw new Error('Layout probe needs a non-empty surfaces array.');
  }
  if (probe?.domain && probe.domain !== config.domain) {
    throw new Error(`Probe domain "${probe.domain}" does not match config domain "${config.domain}".`);
  }
  const checkIds = new Set(config.dimensions.flatMap(dimension => dimension.checks.map(check => check.id)));
  return surfaces.map((surface, index) => {
    const observations = surface.observations || surface.checks;
    if (!observations || typeof observations !== 'object') {
      throw new Error(`Surface ${surface.id || index + 1} has no observations.`);
    }
    const unknown = Object.keys(observations).filter(id => !checkIds.has(id));
    if (unknown.length) {
      throw new Error(`Surface ${surface.id || index + 1} has unknown checks: ${unknown.join(', ')}.`);
    }
    return {
      id: surface.id || `surface-${index + 1}`,
      route: surface.route || surface.id || `surface-${index + 1}`,
      viewport: surface.viewport || '',
      evidence: surface.evidence || '',
      observations: { ...observations }
    };
  });
}

export function describeVector(config) {
  const routes = config.vector?.routes || [];
  const viewports = config.vector?.viewports || [];
  return {
    routes: [...routes],
    viewports: [...viewports],
    surfaces: routes.length * viewports.length
  };
}
