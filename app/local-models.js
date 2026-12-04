// Read-only discovery of the local model servers Codefield can talk to.
//
// Starting a local server is the learner's job; the coach can only look. Each
// probe asks the server for its loaded models and never starts, loads or
// downloads anything, so a fresh session shows what is already available
// instead of asking for a Gemini key before mentioning local models.

export const LOCAL_PROVIDERS = [
  { id: 'ollama', label: 'Ollama', kind: 'ollama', baseUrl: 'http://127.0.0.1:11434', note: 'Native Ollama API.' },
  { id: 'strata', label: 'Strata', kind: 'openai', baseUrl: 'http://127.0.0.1:47831/v1', note: 'Strata Desktop; terminal port detected too.' },
  { id: 'lmstudio', label: 'LM Studio', kind: 'openai', baseUrl: 'http://127.0.0.1:1234/v1', note: 'LM Studio local server.' },
  { id: 'llamacpp', label: 'llama.cpp', kind: 'openai', baseUrl: 'http://127.0.0.1:8080/v1', note: 'llama-server.' }
];

// Try every local server in parallel and report which ones answered. The
// discover() callback only lists models, so a server without a loaded model is
// reported as "running" rather than as a usable connection.
export async function probeLocalModels(sources = LOCAL_PROVIDERS, addressFor = () => null, discover = null, timeoutMs = 3500) {
  const attempts = await Promise.all(sources.map(async source => {
    const address = addressFor(source) || source.baseUrl;
    try {
      const result = await discover({ provider: source.id, baseUrl: address, signal: AbortSignal.timeout(timeoutMs) });
      const models = (result?.models || []).filter(name => typeof name === 'string' && name && !/embed/i.test(name));
      return { provider: source.id, label: source.label, baseUrl: address, running: true, models };
    } catch {
      return { provider: source.id, label: source.label, baseUrl: address, running: false, models: [] };
    }
  }));
  return attempts.filter(attempt => attempt.running);
}

export function describeLocal(attempt) {
  if (!attempt) return '';
  if (!attempt.models.length) return `${attempt.label} is running at ${attempt.baseUrl}, but no model is loaded.`;
  return `${attempt.label} is ready with ${attempt.models.length === 1 ? attempt.models[0] : `${attempt.models.length} models`}.`;
}
