// Pure state transitions for the Rustlings lab UI. The DOM remains in learn.js,
// but the failure, boss, triage and scout decisions live here so regressions can
// be tested without a browser.

import { canLogFailure, momentumSignature, recordMiss } from './rustlings-momentum.js';

const count = value => Math.max(0, Number(value) || 0);
const text = value => typeof value === 'string' ? value : '';

export function failureTransition({ repairLab = false, passed = false, bossMode = false, attempts = 0, momentum = null } = {}) {
  const logged = canLogFailure({ repairLab, passed, bossMode });
  if (!logged) {
    return { logged: false, attempts: count(attempts), momentum, refreshPanel: false };
  }
  const nextAttempts = count(attempts) + 1;
  if (passed) {
    return { logged: true, attempts: nextAttempts, momentum, refreshPanel: false };
  }
  const nextMomentum = recordMiss(momentum);
  return {
    logged: true,
    attempts: nextAttempts,
    momentum: nextMomentum,
    refreshPanel: momentumSignature(nextMomentum) !== momentumSignature(momentum)
  };
}

export function bossEntry({ code = '', attempts = 0, hintUsed = false, confidence = '', hintOpen = false, saved = null } = {}) {
  const snapshot = {
    code: text(code),
    attempts: count(attempts),
    hintUsed: Boolean(hintUsed),
    confidence: text(confidence),
    hintOpen: Boolean(hintOpen),
    saved: saved ? {...saved} : null
  };
  return {
    snapshot,
    backup: {
      code: snapshot.code,
      attempts: snapshot.attempts,
      hintUsed: snapshot.hintUsed,
      confidence: snapshot.confidence,
      hintOpen: snapshot.hintOpen
    },
    attempts: 0,
    hintUsed: false,
    confidence: ''
  };
}

export function bossExit(saved, snapshot) {
  if (!snapshot) return null;
  const next = saved && snapshot.saved
    ? {...saved, ...snapshot.saved, bossCleared: Boolean(saved.bossCleared || snapshot.saved.bossCleared), code: snapshot.code}
    : saved;
  if (next) delete next.bossBackup;
  return {
    saved: next,
    code: snapshot.code,
    attempts: count(snapshot.attempts),
    hintUsed: Boolean(snapshot.hintUsed),
    confidence: text(snapshot.confidence),
    hintOpen: Boolean(snapshot.hintOpen)
  };
}

export function restoreInterruptedBoss(saved) {
  if (!saved?.bossBackup || typeof saved.bossBackup !== 'object') return null;
  const backup = saved.bossBackup;
  const restored = {...saved};
  if (typeof backup.code === 'string') restored.code = backup.code;
  restored.attempts = count(backup.attempts);
  restored.hintUsed = Boolean(backup.hintUsed);
  restored.confidence = text(backup.confidence);
  delete restored.bossBackup;
  return { saved: restored, hintOpen: Boolean(backup.hintOpen) };
}

export function recordTriage(saved, date = new Date()) {
  if (!saved || saved.triage) return { saved, awarded: false };
  return {
    saved: {...saved, triage: true, triageAt: date.toISOString()},
    awarded: true
  };
}

export function scoutOptionView(index, answer, solved) {
  const correct = Number(index) === Number(answer);
  return {
    pressed: Boolean(solved && correct),
    disabled: Boolean(solved),
    correct
  };
}

export function scoutAriaPressed(index, answer, solved) {
  return scoutOptionView(index, answer, solved).pressed ? 'true' : 'false';
}
