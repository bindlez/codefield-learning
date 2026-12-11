#!/usr/bin/env node
// Pure, domain-neutral quality score model.
//
// The model knows dimensions, checks, weights, critical flags and a floor. It
// knows nothing about routes, selectors or browsers. An adapter supplies
// observations; the same model scores lessons, documents or workflows.

export const SCHEMA = 'codefield.quality.v1';

export function roundScore(value) {
  return Math.round(Number(value) * 10) / 10;
}

export function formatScore(value) {
  return roundScore(value).toFixed(1);
}

function fail(message) {
  throw new Error(message);
}

export function validateConfig(config) {
  const errors = [];
  if (!config || typeof config !== 'object') errors.push('Config must be an object.');
  if (!config?.domain) errors.push('Config needs a domain.');
  if (!Number.isFinite(config?.target) || config.target < 0 || config.target > 100) errors.push('Config target must be 0–100.');
  if (!Number.isFinite(config?.floor) || config.floor < 0 || config.floor > 100) errors.push('Config floor must be 0–100.');
  if (!Array.isArray(config?.dimensions) || !config.dimensions.length) errors.push('Config needs at least one dimension.');
  if (errors.length) return errors;

  const dimensionIds = new Set();
  let dimensionWeight = 0;
  for (const dimension of config.dimensions) {
    if (!dimension?.id || dimensionIds.has(dimension.id)) errors.push(`Dimension id is missing or duplicated: ${dimension?.id || '(none)'}.`);
    dimensionIds.add(dimension?.id);
    if (!Number.isFinite(dimension?.weight) || dimension.weight <= 0) errors.push(`Dimension ${dimension?.id || '(none)'} has an invalid weight.`);
    dimensionWeight += Number(dimension?.weight) || 0;
    if (!Array.isArray(dimension?.checks) || !dimension.checks.length) errors.push(`Dimension ${dimension?.id || '(none)'} has no checks.`);
    const checkIds = new Set();
    for (const check of dimension?.checks || []) {
      if (!check?.id || checkIds.has(check.id)) errors.push(`Check id is missing or duplicated in ${dimension?.id}: ${check?.id || '(none)'}.`);
      checkIds.add(check?.id);
      if (!Number.isFinite(check?.weight) || check.weight <= 0) errors.push(`Check ${check?.id || '(none)'} has an invalid weight.`);
    }
  }
  if (Math.abs(dimensionWeight - 100) > 0.001) errors.push(`Dimension weights must sum to 100; found ${dimensionWeight}.`);
  return errors;
}

function statusOf(value) {
  if (value === true) return 'pass';
  if (value === false) return 'fail';
  if (value && typeof value === 'object') {
    if (value.notApplicable === true) return 'not-applicable';
    if (value.pass === true) return 'pass';
    if (value.pass === false) return 'fail';
  }
  return 'missing';
}

function checkStatus(observations) {
  if (!observations.length) return 'missing';
  const applicable = observations.filter(item => item.status !== 'not-applicable');
  if (!applicable.length) return 'missing';
  if (applicable.some(item => item.status === 'fail')) return 'fail';
  if (applicable.some(item => item.status === 'missing')) return 'missing';
  return 'pass';
}

export function normalizeSurfaces(surfaces, config) {
  const list = Array.isArray(surfaces) ? surfaces : surfaces?.surfaces;
  if (!Array.isArray(list) || !list.length) fail('Quality evidence needs at least one surface.');
  const checkIds = new Set(config.dimensions.flatMap(dimension => dimension.checks.map(check => check.id)));
  return list.map((surface, index) => {
    if (!surface || typeof surface !== 'object') fail(`Surface ${index + 1} must be an object.`);
    const source = surface.observations || surface.checks || {};
    const observations = {};
    for (const checkId of checkIds) observations[checkId] = statusOf(source[checkId]);
    return {
      id: surface.id || `surface-${index + 1}`,
      route: surface.route || surface.id || `surface-${index + 1}`,
      viewport: surface.viewport || '',
      evidence: surface.evidence || '',
      observations
    };
  });
}

export function scoreQuality(config, surfaces) {
  const errors = validateConfig(config);
  if (errors.length) fail(`Invalid quality config:\n${errors.join('\n')}`);
  const normalized = normalizeSurfaces(surfaces, config);
  const dimensions = [];
  const criticalFailures = [];
  const missing = [];

  for (const dimension of config.dimensions) {
    let earned = 0;
    let possible = 0;
    const checks = [];
    for (const check of dimension.checks) {
      possible += check.weight;
      const observed = normalized.map(surface => ({
        surface: surface.id,
        status: surface.observations[check.id] || 'missing'
      })).filter(item => item.status !== 'not-applicable');
      const status = checkStatus(observed);
      if (status === 'pass') earned += check.weight;
      if (status === 'missing') missing.push({ check: check.id, dimension: dimension.id });
      if (status !== 'pass' && check.critical) criticalFailures.push({ check: check.id, dimension: dimension.id, status });
      checks.push({
        id: check.id,
        label: check.label || check.id,
        weight: check.weight,
        critical: check.critical === true,
        status,
        earned: status === 'pass' ? check.weight : 0,
        observed
      });
    }
    dimensions.push({
      id: dimension.id,
      label: dimension.label || dimension.id,
      weight: dimension.weight,
      score: possible ? roundScore((earned / possible) * 100) : 0,
      earned,
      possible,
      checks
    });
  }

  const weighted = dimensions.reduce((sum, dimension) => sum + (dimension.score * dimension.weight) / 100, 0);
  const rawScore = roundScore(weighted);
  const criticalCap = criticalFailures.length ? 89.9 : 100;
  const score = roundScore(Math.min(rawScore, criticalCap));
  const floorFailures = dimensions.filter(dimension => dimension.score < config.floor).map(dimension => ({
    id: dimension.id,
    score: dimension.score,
    floor: config.floor
  }));
  const ready = score >= config.target && !criticalFailures.length && !floorFailures.length && !missing.length;

  // A stable, human-readable identity for this exact evidence set.
  const fingerprintInput = JSON.stringify({
    domain: config.domain,
    version: config.version || 1,
    dimensions: dimensions.map(dimension => [dimension.id, dimension.score]),
    checks: dimensions.flatMap(dimension => dimension.checks.map(check => [check.id, check.status])),
    surfaces: normalized.map(surface => [surface.id, surface.route, surface.viewport, surface.observations])
  });
  let hash = 2166136261;
  for (let index = 0; index < fingerprintInput.length; index += 1) {
    hash ^= fingerprintInput.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const fingerprint = (hash >>> 0).toString(16).padStart(8, '0');

  return {
    schema: SCHEMA,
    domain: config.domain,
    version: config.version || 1,
    target: config.target,
    floor: config.floor,
    score,
    rawScore,
    criticalCap,
    ready,
    criticalFailures,
    floorFailures,
    missing,
    dimensions,
    surfaces: normalized,
    fingerprint
  };
}

export function renderMarkdown(report) {
  const lines = [
    `# ${report.domain[0].toUpperCase()}${report.domain.slice(1)} quality`,
    '',
    `- Score: **${formatScore(report.score)} / 100** (raw ${formatScore(report.rawScore)})`,
    `- Target: **${formatScore(report.target)}** · floor: **${formatScore(report.floor)}**`,
    `- Ready: **${report.ready ? 'yes' : 'no'}**`,
    `- Fingerprint: \`${report.fingerprint}\``,
    `- Surfaces: ${report.surfaces.length}`,
    ''
  ];
  if (report.criticalFailures.length) {
    lines.push(`**Critical failures:** ${report.criticalFailures.map(item => `\`${item.check}\``).join(', ')}`, '');
  }
  if (report.floorFailures.length) {
    lines.push(`**Below floor:** ${report.floorFailures.map(item => `\`${item.id}\` ${formatScore(item.score)}`).join(', ')}`, '');
  }
  if (report.missing.length) {
    lines.push(`**Missing evidence:** ${report.missing.map(item => `\`${item.check}\``).join(', ')}`, '');
  }
  lines.push('| Dimension | Weight | Score | Earned |', '| --- | ---: | ---: | ---: |');
  for (const dimension of report.dimensions) {
    lines.push(`| ${dimension.label} | ${dimension.weight} | ${formatScore(dimension.score)} | ${dimension.earned}/${dimension.possible} |`);
  }
  lines.push('', '| Check | Dimension | Status | Weight |', '| --- | --- | --- | ---: |');
  for (const dimension of report.dimensions) {
    for (const check of dimension.checks) {
      lines.push(`| ${check.label} | ${dimension.label} | ${check.status} | ${check.weight} |`);
    }
  }
  return `${lines.join('\n')}\n`;
}
