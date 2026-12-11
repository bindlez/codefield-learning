// Handoff between Visual Studio (blocks) and Algorithm Studio (plans).
//
// Both studios can be the source of truth. This module keeps the handoff in
// one small record: the origin, the code, and the block tree when blocks
// produced the code. The record lives in localStorage so a normal link works
// and nothing is sent to a server.

export const STUDIO_BRIDGE_KEY = 'codefield.studio.bridge.v1';
export const STUDIO_BRIDGE_VERSION = 1;
export const BRIDGE_ORIGINS = ['blocks', 'algorithm'];

export function countBridgeBlocks(nodes) {
  if (!Array.isArray(nodes)) return 0;
  return nodes.reduce((total, node) => {
    if (!node || typeof node !== 'object') return total;
    const children = Array.isArray(node.slots)
      ? node.slots.flatMap(slot => Array.isArray(slot) ? slot : slot && typeof slot === 'object' ? [slot] : [])
      : [];
    return total + 1 + countBridgeBlocks(children);
  }, 0);
}

export function bridgeHeadline(payload) {
  if (!payload) return '';
  const blocks = countBridgeBlocks(payload.nodes);
  const parts = [
    payload.origin === 'algorithm' ? 'Algorithm Studio' : 'Visual Studio',
    payload.language || '',
    blocks ? `${blocks} block${blocks === 1 ? '' : 's'}` : '',
    payload.name || ''
  ].filter(Boolean);
  return parts.join(' · ');
}

export function saveStudioBridge(payload, storage = globalThis.localStorage) {
  if (!payload || !BRIDGE_ORIGINS.includes(payload.origin)) {
    throw new Error('The bridge needs a known origin.');
  }
  if (typeof payload.code !== 'string' || !payload.code.trim()) {
    throw new Error('The bridge needs code to carry.');
  }
  const record = {
    version: STUDIO_BRIDGE_VERSION,
    origin: payload.origin,
    language: String(payload.language || 'javascript'),
    code: payload.code,
    plan: typeof payload.plan === 'string' ? payload.plan : '',
    name: typeof payload.name === 'string' ? payload.name : '',
    nodes: Array.isArray(payload.nodes) ? payload.nodes : [],
    savedAt: new Date().toISOString()
  };
  try {
    storage.setItem(STUDIO_BRIDGE_KEY, JSON.stringify(record));
  } catch {
    throw new Error('Browser storage is unavailable, so the handoff cannot be saved.');
  }
  return record;
}

export function readStudioBridge(storage = globalThis.localStorage) {
  let record;
  try {
    record = JSON.parse(storage.getItem(STUDIO_BRIDGE_KEY) || 'null');
  } catch {
    return null;
  }
  if (!record || typeof record !== 'object') return null;
  if (!BRIDGE_ORIGINS.includes(record.origin)) return null;
  if (typeof record.code !== 'string' || !record.code.trim()) return null;
  return {
    version: record.version === STUDIO_BRIDGE_VERSION ? record.version : 1,
    origin: record.origin,
    language: typeof record.language === 'string' && record.language ? record.language : 'javascript',
    code: record.code,
    plan: typeof record.plan === 'string' ? record.plan : '',
    name: typeof record.name === 'string' ? record.name : '',
    nodes: Array.isArray(record.nodes) ? record.nodes : [],
    savedAt: typeof record.savedAt === 'string' ? record.savedAt : ''
  };
}

export function clearStudioBridge(storage = globalThis.localStorage) {
  try {
    storage.removeItem(STUDIO_BRIDGE_KEY);
  } catch {}
}
