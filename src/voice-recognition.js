// Speech recognition providers are deliberately separate from command parsing.
// A provider turns audio into transcript callbacks; src/voice-commands.js and
// src/voice-compose.js decide what the transcript means. No provider may edit
// the editor directly or evaluate transcript text as code.

export const VOICE_PROVIDER_SCHEMA = 1;

const PROVIDER_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const TRANSPORTS = new Set(['browser', 'local', 'network', 'unknown']);
const FATAL_ERRORS = new Set(['not-allowed', 'service-not-allowed', 'audio-capture', 'network']);

const ERROR_MESSAGES = {
  'not-allowed': 'Microphone permission was denied.',
  'service-not-allowed': 'Speech recognition is blocked by this browser or its policy.',
  'audio-capture': 'No microphone was found.',
  network: 'Speech recognition lost its network connection.',
  'no-speech': 'No speech was heard.',
  aborted: 'Speech recognition stopped.',
  'language-not-supported': 'That speech language is not supported.'
};

export function normalizeVoiceProvider(provider) {
  if (!provider || typeof provider !== 'object') throw new TypeError('A voice provider must be an object.');
  const schema = provider.schema ?? VOICE_PROVIDER_SCHEMA;
  if (schema !== VOICE_PROVIDER_SCHEMA) {
    throw new Error(`Voice provider schema ${schema} is not supported; Codefield expects ${VOICE_PROVIDER_SCHEMA}.`);
  }
  const id = String(provider.id ?? '').trim();
  if (!PROVIDER_ID.test(id)) {
    throw new TypeError('A voice provider id must be 1-64 lowercase letters, numbers, dots, dashes or underscores.');
  }
  const label = String(provider.label ?? '').trim();
  if (!label) throw new TypeError(`Voice provider "${id}" needs a label.`);
  if (typeof provider.createRecognizer !== 'function') {
    throw new TypeError(`Voice provider "${id}" needs a createRecognizer(options) function.`);
  }
  return Object.freeze({
    schema,
    id,
    label,
    version: String(provider.version ?? '').trim(),
    transport: TRANSPORTS.has(provider.transport) ? provider.transport : 'unknown',
    priority: Number.isFinite(provider.priority) ? provider.priority : 0,
    privacy: String(provider.privacy ?? '').trim(),
    createRecognizer: provider.createRecognizer
  });
}

export function createVoiceProviderRegistry() {
  const providers = new Map();
  const listeners = new Set();
  const notify = () => {
    const snapshot = [...providers.values()];
    for (const listener of [...listeners]) {
      try {
        listener(snapshot);
      } catch {
        // A UI subscriber must not break provider registration.
      }
    }
  };
  return {
    register(provider) {
      const normalized = normalizeVoiceProvider(provider);
      providers.set(normalized.id, normalized);
      notify();
      return () => {
        if (providers.get(normalized.id) !== normalized) return;
        providers.delete(normalized.id);
        notify();
      };
    },
    unregister(id) {
      if (providers.delete(id)) notify();
    },
    get(id) {
      return providers.get(id) || null;
    },
    list() {
      return [...providers.values()];
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  };
}

export function chooseVoiceProvider(providers, preferred = 'auto') {
  const list = [...(providers || [])];
  if (preferred && preferred !== 'auto') {
    return list.find(provider => provider.id === preferred) || null;
  }
  return list.sort((a, b) => b.priority - a.priority || a.label.localeCompare(b.label))[0] || null;
}

export function normalizeSpeechResults(event) {
  const results = event?.results;
  if (!results || typeof results.length !== 'number') return {partial: '', finals: []};
  const start = Math.max(0, Math.min(results.length, Number.isInteger(event.resultIndex) ? event.resultIndex : 0));
  let partial = '';
  const finals = [];
  for (let index = start; index < results.length; index += 1) {
    const result = results[index];
    const transcript = String(result?.[0]?.transcript ?? '').trim();
    if (!transcript) continue;
    if (result.isFinal) finals.push(transcript);
    else partial = transcript;
  }
  return {partial, finals};
}

export function normalizeRecognitionError(error) {
  const code = String(error?.error ?? error?.code ?? 'unknown').trim() || 'unknown';
  return {
    code,
    fatal: typeof error?.fatal === 'boolean' ? error.fatal : FATAL_ERRORS.has(code),
    message: String(error?.message ?? '').trim() || ERROR_MESSAGES[code] || `Speech recognition error: ${code}.`
  };
}

export function createBrowserVoiceProvider(scope = globalThis) {
  const Recognition = scope?.SpeechRecognition || scope?.webkitSpeechRecognition;
  if (typeof Recognition !== 'function') return null;
  return {
    schema: VOICE_PROVIDER_SCHEMA,
    id: 'browser',
    label: 'Browser speech',
    version: '',
    transport: 'browser',
    priority: -100,
    privacy: 'Your browser decides whether audio is processed on this device or online.',
    createRecognizer({
      continuous = true,
      interimResults = true,
      language = '',
      onstart,
      onpartial,
      onfinal,
      onerror,
      onend
    } = {}) {
      const raw = new Recognition();
      raw.continuous = continuous;
      raw.interimResults = interimResults;
      if (language) raw.lang = language;
      raw.onstart = () => onstart?.();
      raw.onresult = event => {
        const {partial, finals} = normalizeSpeechResults(event);
        if (partial) onpartial?.(partial);
        for (const text of finals) onfinal?.(text);
      };
      raw.onerror = event => onerror?.(normalizeRecognitionError(event));
      raw.onend = () => onend?.();
      return {
        start() {
          return raw.start();
        },
        stop() {
          raw.stop();
        },
        abort() {
          if (typeof raw.abort === 'function') raw.abort();
          else raw.stop();
        },
        setLanguage(next) {
          if (next) raw.lang = next;
        }
      };
    }
  };
}

// The SDK can call registerProvider before or after the voice module loads.
// voice.html installs a tiny queue first; this function drains it and replaces
// the queue with the live API. Providers registered later go straight in.
export function installVoiceProviderBridge(registry, scope = globalThis) {
  if (!registry || typeof registry.register !== 'function') {
    throw new TypeError('installVoiceProviderBridge needs a provider registry.');
  }
  if (!scope || (typeof scope !== 'object' && typeof scope !== 'function')) {
    throw new TypeError('installVoiceProviderBridge needs a global scope.');
  }
  const existing = scope.CodefieldVoice && typeof scope.CodefieldVoice === 'object'
    ? scope.CodefieldVoice
    : {};
  const pending = Array.isArray(existing._pending) ? existing._pending.splice(0) : [];
  const api = existing;
  Object.assign(api, {
    schema: VOICE_PROVIDER_SCHEMA,
    registerProvider(provider) {
      registry.register(provider);
      return provider?.id ?? '';
    },
    listProviders() {
      return registry.list().map(({id, label, version, transport, priority}) => ({
        id, label, version, transport, priority
      }));
    }
  });
  delete api._pending;
  scope.CodefieldVoice = api;
  for (const provider of pending) {
    try {
      registry.register(provider);
    } catch (error) {
      if (typeof console !== 'undefined') console.warn('CodefieldVoice ignored a queued provider:', error);
    }
  }
  return api;
}
