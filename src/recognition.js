// Isolate speech recognition behind a mockable adapter. The browser Web Speech
// API is one backend; tests and other backends can supply their own class.
const ERROR_MESSAGES = {
  'not-allowed': 'Microphone permission was denied. Allow microphone access, then start again.',
  'service-not-allowed': 'Speech recognition is blocked by the browser or system settings. Use the editor and buttons instead.',
  'audio-capture': 'No microphone was found. Check your device and try again.',
  'no-speech': 'No speech was heard. Try again or keep typing.',
  network: 'Speech recognition lost its network connection. Check your connection and start again.',
  aborted: 'Speech recognition stopped.',
  'language-not-supported': 'This language is not supported by speech recognition. Choose another language or keep typing.'
};
const FATAL_ERRORS = new Set(['not-allowed', 'service-not-allowed', 'language-not-supported']);
const UNAVAILABLE = 'Speech recognition is unavailable in this browser. You can still use the editor and buttons.';

export function recognitionSupport(scope = globalThis) {
  const Recognition = scope?.SpeechRecognition || scope?.webkitSpeechRecognition;
  if (typeof Recognition !== 'function') {
    return Object.freeze({supported: false, engine: 'none', usesNetwork: false, disclosure: UNAVAILABLE});
  }
  return Object.freeze({
    supported: true,
    engine: 'browser',
    usesNetwork: true,
    disclosure: 'Your browser handles speech recognition and may send audio to its speech service. Audio is not recorded by Codefield.'
  });
}

export function createRecognitionAdapter({Recognition, usesNetwork = true, restartOnEnd = true, language = '', onEvent = () => {}} = {}) {
  const supported = typeof Recognition === 'function';
  const info = Object.freeze(supported
    ? {
        supported: true,
        engine: 'browser',
        usesNetwork: !!usesNetwork,
        disclosure: usesNetwork
          ? 'Speech recognition uses the browser speech service and may send audio over the network.'
          : 'Speech recognition runs locally in this browser.'
      }
    : {supported: false, engine: 'none', usesNetwork: false, disclosure: UNAVAILABLE});
  const state = {status: supported ? 'idle' : 'unsupported', listening: false, partial: '', error: null};
  let recognition = null;
  let active = false;
  let fatal = false;
  let lastPartial = null;
  const finalized = new Set();
  const emit = event => { try { onEvent(event); } catch {} };
  const setStatus = status => { state.status = status; emit({type: 'state', status}); };
  const resetSession = () => { finalized.clear(); lastPartial = null; state.partial = ''; };
  const fail = (code, message, isFatal) => {
    fatal = isFatal;
    if (isFatal) active = false;
    state.listening = active;
    state.error = {code, message, fatal: isFatal};
    setStatus('error');
    emit({type: 'error', code, message, fatal: isFatal});
  };

  function handleResult(event) {
    const results = event?.results || [];
    const start = Number.isInteger(event?.resultIndex) ? event.resultIndex : 0;
    for (let i = start; i < results.length; i++) {
      const item = results[i];
      const text = String(item?.[0]?.transcript ?? '').trim();
      if (item?.isFinal) {
        if (finalized.has(i)) continue;
        finalized.add(i);
        if (!text) continue;
        lastPartial = null;
        state.partial = '';
        emit({type: 'final', text, index: i});
      } else if (text && text !== lastPartial) {
        lastPartial = text;
        state.partial = text;
        emit({type: 'partial', text});
      }
    }
  }

  function handleError(event) {
    const code = event?.error || 'unknown';
    const message = ERROR_MESSAGES[code] || `Speech recognition error: ${code}.`;
    fail(code, message, FATAL_ERRORS.has(code));
  }

  function handleEnd() {
    state.listening = active;
    if (!active) {
      if (!fatal) setStatus('idle');
      return;
    }
    emit({type: 'interruption', reason: state.error ? 'error' : 'ended'});
    if (!restartOnEnd || fatal) {
      active = false;
      state.listening = false;
      setStatus(fatal ? 'error' : 'idle');
      return;
    }
    state.error = null;
    resetSession();
    emit({type: 'restart'});
    try {
      recognition.start();
      setStatus('listening');
    } catch (error) {
      fail('restart-failed', 'Speech recognition could not restart. Start the microphone again.', true);
    }
  }

  function build() {
    recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    if (language) recognition.lang = language;
    if ('maxAlternatives' in recognition) recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      if (!active) return;
      state.listening = true;
      if (state.status !== 'listening') setStatus('listening');
    };
    recognition.onresult = handleResult;
    recognition.onerror = handleError;
    recognition.onend = handleEnd;
    return recognition;
  }

  function start() {
    if (!supported) {
      state.status = 'unsupported';
      emit({type: 'error', code: 'unsupported', message: info.disclosure, fatal: true});
      return false;
    }
    if (active) return false;
    active = true;
    fatal = false;
    state.error = null;
    state.listening = true;
    resetSession();
    try {
      if (!recognition) build();
      recognition.start();
      setStatus('listening');
    } catch (error) {
      active = false;
      state.listening = false;
      fail('start-failed', 'Speech recognition could not start. ' + (error?.message || ''), true);
      return false;
    }
    return true;
  }

  function stop() {
    if (!supported) return;
    active = false;
    fatal = false;
    state.listening = false;
    state.partial = '';
    lastPartial = null;
    try { recognition?.stop(); } catch {}
    setStatus('idle');
  }

  function destroy() {
    active = false;
    state.listening = false;
    if (recognition) {
      recognition.onstart = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try { recognition.abort ? recognition.abort() : recognition.stop?.(); } catch {}
      recognition = null;
    }
    state.status = supported ? 'idle' : 'unsupported';
  }

  return {
    info,
    usesNetwork: info.usesNetwork,
    start,
    stop,
    destroy,
    getState: () => ({...state, error: state.error ? {...state.error} : null})
  };
}
