import {coachPanel} from './coach-panel.js';
import {formatCoachContext} from './ai-context.js';
import {reviewBrainChange} from './brain.js';
import {activeEditor} from '../src/editor.js';
import {brainRecovery} from './brain-model.js';
import {browserProviders, chatResponse, discover, askConnected} from './connection.js';
import { drills } from './ai-drills.js';
import { CHAT_KEY, SUMMARY_KEY, compactHistory, summaryText } from './chat-history.js';
import { LOCAL_PROVIDERS, probeLocalModels, describeLocal } from './local-models.js';
import { renderMarkdown } from './markdown.js';
import { highlightCode } from './code-tokens.js';
import { apiBase, modelCandidates, STRATA_DESKTOP, STRATA_TERMINAL } from './provider-utils.js';

const settingsKey = 'codefield.ai.settings.v1';
const fallbackProviders = [
  ...LOCAL_PROVIDERS.slice(0, 3),
  { id: 'llamacpp', label: 'llama.cpp', kind: 'openai', baseUrl: 'http://127.0.0.1:8080/v1', note: 'llama-server.' },
  { id: 'custom', label: 'Custom', kind: 'openai', baseUrl: 'http://127.0.0.1:8000/v1', note: 'Any OpenAI-compatible server.' }
];

const levelBrief = {
  guided: 'Teach Socratically. Ask one focused question before giving code, and reveal at most one hint at a time. Never paste a complete solution unless the learner explicitly asks for it twice.',
  balanced: 'Explain the idea first, then give a short example. Offer a complete solution only when the learner asks for one.',
  expert: 'Be direct and assume fluency. Skip beginner explanations unless the learner asks for them.'
};

const quickActions = {
  practice: [
    ['Hint, not the answer', 'Give me a hint for this problem that does not reveal the full solution. Point at the next thing I should try.'],
    ['Review my code', 'Review my current solution. Say what works, what breaks, and the smallest next fix. Do not rewrite it unless I ask.'],
    ['Why is it failing?', 'My tests are failing. Use the test results in the context to explain the most likely cause, then ask me one question that helps me find it.'],
    ['Complexity', 'What are the time and space complexity of my current solution? Show the reasoning briefly.'],
    ['Edge cases', 'List the edge cases I should test next, ordered by how likely they are to break my code.']
  ],
  lesson: [
    ['Unstick me', 'I am working on the checkpoint. Give me one small next step, not the solution.'],
    ['Explain simpler', 'Explain the main idea of this lesson in plain language, with one tiny example.'],
    ['Check my attempt', 'Look at my checkpoint attempt. Tell me what is right, what is missing, and one question to consider. Do not give the answer.'],
    ['Quiz me', 'Ask me three short questions that test whether I understood this lesson. Wait for my answers.'],
    ['Go deeper', 'What is one subtle thing about this topic that beginners usually get wrong?']
  ],
  playground: [
    ['Explain this code', 'Explain what my current code does, line by line, in plain language.'],
    ['Find a bug', 'Look for likely bugs in my current code. Ask me what I expected before you reveal a fix.'],
    ['Make it clearer', 'Suggest three small readability improvements to my code. Show the smallest diff that helps.'],
    ['Add tests', 'Write a few small test cases for my code, including one edge case I probably missed.'],
    ['Teach this code', 'Teach the main concept with a worked example and a short exercise.'],
    ['Debug last run', 'Use the latest result to diagnose the problem and suggest a minimal check.'],
    ['Challenge hint', 'Give a hint for the current challenge.'],
    ['What next?', 'Given where I am, what is one concrete thing I should learn or try next?']
  ]
};

function savedSettings() {
  const current = JSON.parse(localStorage.getItem(settingsKey) || 'null');
  if (current) {
    if (current.apiKey) {
      sessionStorage.setItem('codefield.tabKey.' + current.provider + '.' + (current.baseUrl || ''), current.apiKey);
      delete current.apiKey;
      localStorage.setItem(settingsKey, JSON.stringify(current));
    }
    return current;
  }
  const old = JSON.parse(localStorage.getItem('codefield.ai.connection') || 'null');
  if (!old) return {};
  const provider = ['openai','remote'].includes(old.provider)
    ? (/^https:/.test(old.base) ? 'hosted' : 'strata') : old.provider;
  return {provider, baseUrl:old.base, model:old.model};
}

function readSettings() {
  try {
    return { ...{ provider: 'gemini', model: '', baseUrl: '', apiKey: '', level: 'guided', includeCode: true, think: false }, ...savedSettings() };
  } catch {
    return { provider: 'gemini', model: '', baseUrl: '', apiKey: '', level: 'guided', includeCode: true, think: false };
  }
}

function readChat() {
  try {
    const saved = JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(message => message && message.content) : [];
  } catch {
    return [];
  }
}

function readSummary() {
  try {
    return JSON.parse(localStorage.getItem(SUMMARY_KEY) || '{}') || {};
  } catch {
    return {};
  }
}

const escapeHtml = text => String(text).replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]));

export function initCoach({ context = () => ({}), insert = null } = {}) {
  if (document.querySelector('#coach')) return null;
  const pageMode = location.pathname.endsWith('learn.html') ? 'lesson' : location.pathname.endsWith('problems-v2.html') ? 'practice' : 'playground';
  const settings = readSettings();
  // One transcript shared by every page, folded into a running summary as it
  // grows, so a session that crosses pages keeps its context.
  settings.messages = readChat();
  let conversationSummary = readSummary();
  let providers = [...fallbackProviders, ...browserProviders];
  let backend = false;
  let models = [];
  let streaming = false;
  let controller = null;
  let lastAssistant = null;
  let renderTimer = 0;
  let modelRequest = 0;
  let stagedRequest = null;

  const aside = document.createElement('aside');
  aside.className = 'coach';
  aside.id = 'coach';
  aside.setAttribute('aria-label', 'AI coach');
  aside.setAttribute('aria-hidden', 'true');
  aside.innerHTML = coachPanel;
  aside.querySelector('.coach-heading strong').textContent = 'Codefield Brain';
  document.body.append(aside);

  const $ = selector => aside.querySelector(selector);
  // The tutor never reflows the page: it floats over the layout like a glass
  // tile that slots into the corner. The dock button only picks the edge.
  const dockButton = $('#coach-dock');
  const peekButton = $('#coach-peek');
  let side = 'right';
  let chosenSide = false;
  const sideKey = `codefield.coach.side.${pageMode}`;
  try {
    const savedSide = localStorage.getItem(sideKey);
    if (savedSide === 'left' || savedSide === 'right') { side = savedSide; chosenSide = true; }
  } catch {}
  let peek = false;
  const applyDock = () => {
    // Slot the panel in at the top of the workspace itself, so it shares an
    // edge with the editor instead of cutting through the toolbar.
    const lessonBench = document.querySelector('.learn-workbench');
    const anchor = lessonBench
      || document.querySelector('.editor-panel')
      || document.querySelector('.practice-display');
    const box = anchor?.getBoundingClientRect();
    const top = box ? Math.max(64, Math.round(box.top)) : 92;
    document.documentElement.style.setProperty('--coach-top', `${top}px`);
    // Fit the panel into the gap beside the code, never across it. A lesson's
    // workbench is the only editor that matters there; its example snippets
    // are not the thing being written.
    const bench = document.querySelector('.learn-workbench');
    const editors = (bench
      ? [bench.querySelector('.code-editor, .code-input')]
      : ['#practice-editor', '.code-editor', '.code-input'].map(selector => document.querySelector(selector))
    ).filter(Boolean);
    const boxes = editors.map(el => el.getBoundingClientRect());
    const code = boxes.length ? {
      left: Math.min(...boxes.map(box => box.left)),
      right: Math.max(...boxes.map(box => box.right))
    } : null;
    const gapRight = code ? Math.round(window.innerWidth - code.right - 16) : 999;
    const gapLeft = code ? Math.round(code.left - 16) : 999;
    const fitsRight = !code || gapRight >= 240;
    const fitsLeft = !code || gapLeft >= 240;
    // With no free column at all a side strip would sit on the code, so the
    // panel becomes the compact bottom sheet instead (still an overlay).
    const sheetMode = code ? !fitsRight && !fitsLeft : window.innerWidth <= 760;
    let width = 404;
    if (code && !sheetMode) {
      if (chosenSide && ((side === 'right' && fitsRight) || (side === 'left' && fitsLeft))) {
        width = Math.min(404, side === 'right' ? gapRight : gapLeft);
      } else if (fitsRight && (!fitsLeft || gapRight >= gapLeft)) {
        side = 'right';
        width = Math.min(404, gapRight);
      } else {
        side = 'left';
        width = Math.min(404, gapLeft);
      }
    }
    document.documentElement.classList.toggle('coach-sheet', sheetMode);
    if (dockButton) {
      const otherFits = !sheetMode && (side === 'right' ? fitsLeft : fitsRight);
      // A switch with nowhere to go is not a control; hide it rather than
      // showing a button that can never act.
      dockButton.hidden = !otherFits;
      dockButton.disabled = !otherFits;
      dockButton.setAttribute('aria-disabled', String(!otherFits));
      if (!otherFits) dockButton.title = 'No room beside the code on that side';
    }
    document.documentElement.style.setProperty('--coach-width', `${Math.round(width)}px`);
    document.documentElement.classList.toggle('coach-left', side === 'left');
    document.documentElement.classList.toggle('coach-right', side === 'right');
    document.documentElement.classList.toggle('coach-peek', peek);
    if (dockButton) {
      const label = side === 'left' ? 'Move the tutor to the right' : 'Move the tutor to the left';
      dockButton.setAttribute('aria-label', label);
      if (!dockButton.disabled) dockButton.title = label;
      dockButton.textContent = side === 'left' ? '⇥' : '⇤';
      dockButton.setAttribute('aria-pressed', String(side === 'left'));
    }
    if (peekButton) {
      const label = peek ? 'Show the tutor fully' : 'See the code behind';
      peekButton.setAttribute('aria-pressed', String(peek));
      peekButton.setAttribute('aria-label', label);
      peekButton.title = label;
    }
  };
  applyDock();
  // The editor settles after fonts and layout; refit when its box changes.
  if ('ResizeObserver' in window) {
    const fit = new ResizeObserver(() => applyDock());
    document.querySelectorAll('.code-editor, .code-input, #practice-editor, .learn-workbench, .editor-panel, .practice-display, main').forEach(el => fit.observe(el));
  }
  if (document.fonts?.ready) document.fonts.ready.then(() => applyDock()).catch(() => {});
  window.addEventListener('load', () => applyDock());
  dockButton?.addEventListener('click', () => {
    if (dockButton.disabled) return;
    side = side === 'left' ? 'right' : 'left';
    chosenSide = true;
    try { localStorage.setItem(sideKey, side); } catch {}
    applyDock();
  });
  peekButton?.addEventListener('click', () => { peek = !peek; applyDock(); });

  const status = $('#coach-status');
  const log = $('#coach-log');
  const input = $('#coach-input');
  const send = $('#coach-send');
  const stop = $('#coach-stop');
  const providerSelect = $('#coach-provider');
  const modelInput = $('#coach-model');
  const modelList = $('#coach-models');
  const baseInput = $('#coach-base');
  const keyInput = $('#coach-key');
  const keyField = $('#coach-key-field');
  const includeCode = $('#coach-include');
  const levelSelect = $('#coach-level');
  const toggle = document.querySelector('#coach-toggle');
  const connect = $('#gemini-connect');
  status.setAttribute('role','status');
  toggle?.setAttribute('aria-controls','coach');
  toggle?.setAttribute('aria-expanded','false');

  providerSelect.innerHTML = providers.map(provider => `<option value="${provider.id}">${escapeHtml(provider.label)}</option>`).join('');
  providerSelect.value = settings.provider;
  modelInput.value = settings.model;
  baseInput.value = settings.baseUrl;
  const keySlot = () => 'codefield.tabKey.' + providerSelect.value + '.' + baseInput.value.trim();
  try { keyInput.value = sessionStorage.getItem(keySlot()) || ''; } catch {}
  includeCode.checked = settings.includeCode;
  levelSelect.value = settings.level;
  $('#coach-think').checked = settings.think === true;

  const persist = () => {
    try {
      sessionStorage.setItem(keySlot(), keyInput.value.trim());
      localStorage.setItem(settingsKey, JSON.stringify({
        provider: providerSelect.value,
        model: modelInput.value.trim(),
        baseUrl: baseInput.value.trim(),
        level: levelSelect.value,
        includeCode: includeCode.checked,
        think: $('#coach-think').checked
      }));
    } catch {}
    try {
      const compacted = compactHistory(settings.messages, {keep: 24, carried: conversationSummary});
      settings.messages = compacted.messages;
      conversationSummary = compacted.summary;
      localStorage.setItem(CHAT_KEY, JSON.stringify(compacted.messages));
      localStorage.setItem(SUMMARY_KEY, JSON.stringify(compacted.summary));
    } catch {}
  };

  let verified=false;
  let triedLocal=false;
  let suggestedLocal=null;
  function showView(view){
    $('#coach-connection').hidden=view!=='setup';
    $('#coach-conversation').hidden=view!=='chat';
    for(const button of aside.querySelectorAll('[data-view]')){
      button.setAttribute('aria-pressed',String(button.dataset.view===view));
    }
  }
  for(const button of aside.querySelectorAll('[data-view]')){
    button.onclick=()=>showView(button.dataset.view);
  }
  showView('setup');
  const setStatus = (text, tone = '') => {
    status.textContent = text;
    status.dataset.tone = tone;
    if(toggle){
      toggle.textContent=verified?'✓ Brain':'✦ Brain';
      toggle.title=text;
    }
  };

  const updateKeyVisibility = () => {
    const provider = providers.find(item => item.id === providerSelect.value);
    keyField.hidden = !provider || provider.kind === 'ollama';
    $('#gemini-setup').hidden=provider?.id!=='gemini';
    $('#coach-address').hidden=provider?.id==='gemini';
    baseInput.disabled = provider?.id === 'gemini';
  };

  function renderQuick() {
    let mode = 'playground';
    try {
      mode = context().mode || 'playground';
    } catch {}
    const actions = [...(quickActions[mode] || quickActions.playground)];
    actions.push(['Syntax lesson','Teach one useful feature of my current language with a runnable example and a practice question.'],['Recommend a problem','Recommend a specific LeetCode problem for my current topic and level. Explain the skill it practices and give a first hint.']);
    if (mode !== 'playground') actions.push(...drills);
    $('#coach-quick').innerHTML = '';
    for (const [label, prompt] of actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'coach-quick-button';
      button.textContent = label;
      button.onclick = () => ask(prompt, label);
      $('#coach-quick').append(button);
    }
  }

  function addMessage(role, text, { pending = false } = {}) {
    const article = document.createElement('article');
    article.className = `coach-message coach-message--${role}`;
    const meta = document.createElement('div');
    meta.className = 'coach-message-meta';
    meta.innerHTML = `<span>${role === 'assistant' ? 'Coach' : 'You'}</span>`;
    const body = document.createElement('div');
    body.className = 'coach-message-body';
    article.append(meta, body);
    if (role === 'assistant' && !pending) {
      const actions = document.createElement('div');
      actions.className = 'coach-message-actions';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'text-button';
      copy.textContent = 'Copy';
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(body.dataset.raw || body.textContent || '');
          copy.textContent = 'Copied';
          setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
        } catch {
          copy.textContent = 'Copy failed';
        }
      };
      actions.append(copy);
      article.append(actions);
    }
    if (pending) {
      body.innerHTML = '<span class="coach-thinking"><i></i><i></i><i></i></span>';
    } else if (role === 'assistant') {
      body.dataset.raw = text;
      body.innerHTML = renderMarkdown(text);
      decorateCodeBlocks(body);
    } else {
      body.textContent = text;
    }
    log.append(article);
    log.scrollTop = log.scrollHeight;
    return { article, body };
  }

  function decorateCodeBlocks(root) {
    for (const pre of root.querySelectorAll('pre.md-code')) {
      if (pre.dataset.ready) continue;
      pre.dataset.ready = '1';
      const code = pre.querySelector('code');
      if (code && !code.dataset.tokens) {
        code.dataset.tokens = '1';
        const painted = highlightCode(code.textContent, pre.dataset.language || '');
        if (painted) code.innerHTML = painted;
      }
      const bar = document.createElement('div');
      bar.className = 'md-code-bar';
      const label = document.createElement('span');
      label.textContent = pre.dataset.language || 'code';
      bar.append(label);
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'md-code-action';
      copy.textContent = 'Copy';
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(pre.querySelector('code').textContent);
          copy.textContent = 'Copied';
          setTimeout(() => { copy.textContent = 'Copy'; }, 1400);
        } catch {}
      };
      bar.append(copy);
      if (pre.querySelector('code') && activeEditor()) {
        const review=document.createElement('button');review.type='button';review.className='md-code-action';review.textContent='Review change';
        review.onclick=()=>{try{reviewBrainChange(pre.querySelector('code').textContent)}catch(error){notify(error.message,true)}};
        bar.append(review);
      }
      if (insert) {
        const apply = document.createElement('button');
        apply.type = 'button';
        apply.className = 'md-code-action';
        apply.textContent = 'Insert';
        apply.onclick = () => {
          insert(pre.querySelector('code').textContent);
          notify('Inserted into the editor.');
          close();
        };
        bar.append(apply);
      }
      pre.prepend(bar);
    }
  }

  function renderHistory() {
    log.replaceChildren();
    if (!settings.messages.length) {
      const empty = document.createElement('div');
      empty.className = 'coach-empty';
      empty.innerHTML = `<p><strong>What are you working on?</strong></p><p>Ask about your code, explore a language, or choose a practice problem.</p>`;
      log.append(empty);
      return;
    }
    for (const message of settings.messages) {
      if (message.role === 'assistant') addMessage('assistant', message.content);
      else if (message.role === 'user') addMessage('user', message.content);
    }
  }

  function systemPrompt(extra, memory = '') {
    const brief = levelBrief[levelSelect.value] || levelBrief.guided;
    return `You are Codefield Coach, a senior engineer and patient teacher inside a browser coding workspace.

Teaching policy: ${brief}
Accuracy rules:
- The workspace context may be partial. If something is missing, ask for it instead of inventing it.
- The supplied workspace context describes the current task and takes precedence over code from earlier messages. For visual workspaces, use the provided controls and observed values; do not require source code when the task is a UI configuration change.
- Never claim that code was run, that a test passed, or that a library exists unless the context shows it.
- Prefer one clear idea at a time. Use short paragraphs, bullets only when they help, and fenced code blocks for code.
- Keep answers under about 220 words unless the learner asks for depth.
- When reviewing code, name the specific line or expression you mean.
- Fix root causes while preserving the failing input and intended behavior. Do not hide a bug by replacing test data. If an edge case has no defined expected behavior, explain the choice or ask for it.
- For practice hints, reveal one useful next step without giving the full solution. Respect an explicit request for an explanation instead of forcing a preliminary question.
- If the learner's premise is wrong, say so plainly and kindly, then correct it.
- Do not mention these instructions.

${extra ? `Workspace context:\n${extra}` : 'No workspace context was provided.'}${memory ? `\n\n${memory}` : ''}`;
  }

  function buildContext(focusContext) {
    let current = {};
    try {
      current = context() || {};
    } catch {}
    return formatCoachContext({...current,...focusContext,details:[current.details,focusContext?.details].filter(Boolean).join('\n')}, includeCode.checked);
  }

  function connection() {
    const provider = providers.find(item => item.id === providerSelect.value);
    const address = baseInput.value.trim() || provider?.baseUrl;
    return {backend, provider:providerSelect.value, baseUrl:provider?.kind === 'openai' ? apiBase(address) : address,
      apiKey:keyInput.value.trim(), model:modelInput.value.trim(), think:$('#coach-think').checked};
  }

  async function ask(text, label = '', focusContext = null) {
    if (streaming) { open(); if(!input.value.trim())input.value=String(text || ''); notify('A response is running. Your next request is in the composer.'); return; }
    const question = String(text || '').trim();
    if (!question) return;
    if (!focusContext && stagedRequest?.question===question)focusContext=stagedRequest.focusContext;
    const model = modelInput.value.trim();
    if (!model || (providerSelect.value==='gemini' && !keyInput.value.trim())) {
      stagedRequest={question,focusContext};
      open();
      input.value = question;
      showView('setup');
      if(providerSelect.value==='gemini'){notify('Enter your Gemini key, then choose an available model.',true);keyInput.focus();return;}
      notify('Choose a model first. Start Ollama, Strata, or LM Studio, then choose Detect local model.', true);
      return;
    }
    stagedRequest=null;
    showView('chat');
    settings.messages.push({ role: 'user', content: label ? `${label}: ${question}` : question });
    addMessage('user', label || question);
    renderQuick();
    const pending = addMessage('assistant', '', { pending: true });
    pending.body.dataset.raw = '';
    settings.messages.push({ role: 'assistant', content: '' });
    lastAssistant = settings.messages.at(-1);
    log.scrollTop = log.scrollHeight;
    streaming = true;
    send.disabled = true;
    stop.hidden = false;
    controller = new AbortController();
    const requestedConnection=connection();
    const connectionIsCurrent=()=>{const now=connection();return now.provider===requestedConnection.provider && now.model===requestedConnection.model && now.baseUrl===requestedConnection.baseUrl && now.apiKey===requestedConnection.apiKey;};
    let answer = '';
    const paint = () => {
      pending.body.dataset.raw = answer;
      pending.body.innerHTML = renderMarkdown(answer);
      decorateCodeBlocks(pending.body);
      log.scrollTop = log.scrollHeight;
    };
    try {
      const response = await chatResponse({ ...requestedConnection, signal:controller.signal, stream:true,
          messages: [
            { role: 'system', content: systemPrompt(buildContext(focusContext), summaryText(conversationSummary)) },
            ...settings.messages.slice(-12).filter(message => message.content).map(message => ({ role: message.role, content: message.content }))
          ]
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail.error || `The model server returned HTTP ${response.status}.`);
      }
      if (!response.body || !(response.headers.get('content-type') || '').includes('text/event-stream')) {
        const data = await response.json();
        answer = data.text || '';
        paint();
      } else {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let index;
          while ((index = buffer.indexOf('\n\n')) >= 0) {
            const frame = buffer.slice(0, index);
            buffer = buffer.slice(index + 2);
            const line = frame.split('\n').find(item => item.startsWith('data:'));
            if (!line) continue;
            let event;
            try {
              event = JSON.parse(line.slice(5).trim());
            } catch {
              continue;
            }
            if (event.error) throw new Error(event.error);
            if (event.delta) {
              answer += event.delta;
              if (!renderTimer) {
                renderTimer = setTimeout(() => {
                  renderTimer = 0;
                  paint();
                }, 70);
              }
            }
            if (event.done) break;
          }
        }
        clearTimeout(renderTimer);
        renderTimer = 0;
        paint();
      }
      if (!answer.trim()) throw Error('The model returned an empty reply. Try another model in Connection.');
      pending.body.dataset.raw = answer;
      pending.body.innerHTML = renderMarkdown(answer);
      decorateCodeBlocks(pending.body);
      if(connectionIsCurrent()){verified=true;setStatus('✓ Verified · '+model,'ok');}
      lastAssistant.content = answer;
      persist();
      const finished = addMessage('assistant', answer);
      pending.article.remove();
      finished.article.dataset.final = '1';
    } catch (error) {
      const aborted = error.name === 'AbortError';
      const recovery=brainRecovery(error.message);
      if(!aborted && connectionIsCurrent()){verified=false;setStatus(recovery.title,'warn');}
      const message = aborted
        ? 'Stopped.'
        : /HTTP 40[13]/.test(error.message)
          ? 'The model server rejected the API key. Paste it in the API key field above, then send again.'
          : error.message;
      pending.body.innerHTML = `<div class="coach-error">${escapeHtml(message)}</div>`;
      if(!aborted){
        const actions=document.createElement('div');actions.className='coach-message-actions';
        const retry=document.createElement('button');retry.type='button';retry.className='md-code-action';retry.textContent=recovery.action==='connection'?'Open connection settings':'Retry request';
        retry.onclick=()=>{if(recovery.action==='connection')showView('setup');else ask(question,label,focusContext);};
        const local=document.createElement('button');local.type='button';local.className='md-code-action';local.textContent='Keep going without AI';
        local.onclick=()=>{let tip=pending.body.querySelector('.brain-local-tip');if(!tip){tip=document.createElement('p');tip.className='brain-local-tip';tip.textContent=recovery.tip;pending.body.append(tip);}};
        actions.append(retry,local);pending.body.append(actions);
      }
      if (lastAssistant) lastAssistant.content = message;
      persist();
    } finally {
      streaming = false;
      send.disabled = false;
      stop.hidden = true;
      controller = null;
      log.scrollTop = log.scrollHeight;
      input.focus();
    }
  }

  async function loadProviders() {
    try {
      const localServer = /^(?:127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname) || location.port === '8765';
      if (!localServer) throw new Error('offline');
      const response = await fetch('/api/ai/providers');
      if (!response.ok) throw new Error('offline');
      const data = await response.json();
      backend = Array.isArray(data.providers);
      providers = [...(backend ? data.providers : fallbackProviders), ...browserProviders];
      const current = providerSelect.value;
      providerSelect.innerHTML = providers.map(provider => `<option value="${provider.id}">${escapeHtml(provider.label)}</option>`).join('');
      providerSelect.value = providers.some(provider => provider.id === current) ? current : providers[0].id;
      updateKeyVisibility();
    } catch {
      providers = [...fallbackProviders, ...browserProviders];
      providerSelect.innerHTML = providers.map(provider => `<option value="${provider.id}">${escapeHtml(provider.label)}</option>`).join('');
      providerSelect.value = providers.some(item => item.id === settings.provider) ? settings.provider : 'ollama';
      updateKeyVisibility();

    }
    await loadModels();
  }

  async function loadModels(verify=false) {
    verified=false;
    const request = ++modelRequest;
    if(providerSelect.value==='gemini'){
      if(!navigator.onLine){setStatus('Offline · reconnect to check Gemini.','warn');return;}
      if(!keyInput.value.trim()){setStatus('Key needed · paste your Gemini API key.');return;}
    }
    setStatus('Finding available models…');
    const provider = providers.find(item => item.id === providerSelect.value);
    const typed = baseInput.value.trim();
    const remembered = !keyInput.value.trim() && providerSelect.value === 'strata' && [STRATA_DESKTOP, STRATA_TERMINAL].includes(typed.replace(/\/+$/, ''));
    const candidates = remembered
      ? [...new Set([provider?.baseUrl, STRATA_DESKTOP, STRATA_TERMINAL].filter(Boolean))]
      : modelCandidates({ providerId: providerSelect.value, kind: provider?.kind, typed, preferred: provider?.baseUrl });
    try {
      let data = null;
      let usedBase = '';
      for (const candidate of candidates) {
        let payload;
        try { payload = await discover({...connection(), baseUrl:candidate || provider?.baseUrl}); }
        catch (error) { if (candidates.length === 1) throw error; continue; }
        if (request !== modelRequest) return;
        const reachable = payload.ok || /returned HTTP/i.test(payload.error || '');
        if (!reachable) continue;
        if (payload.ok && payload.models?.length) {
          data = payload;
          usedBase = payload.baseUrl || candidate || '';
          break;
        }
        if (!data) {
          data = payload;
          usedBase = payload.baseUrl || candidate || '';
        }
      }
      if (!data) throw new Error('No local model server answered.');
      if (usedBase && (!typed || remembered)) {
        baseInput.value = usedBase;
        settings.baseUrl = usedBase;
        persist();
      }
      if (!data.ok && /HTTP 40[13]/.test(data.error || '')) {
        setStatus(`${data.label} needs an API key. Paste it in the API key field above, then choose Find models.`, 'error');
        return;
      }
      models = [...new Set(data.models || [])].filter(name => !/embed/i.test(name));
      modelList.innerHTML = '';
      for (const model of models) {
        const option = document.createElement('option');
        option.value = model;
        modelList.append(option);
      }
      if (models.length && (!modelInput.value || !models.includes(modelInput.value))) {
        modelInput.value = data.suggested && models.includes(data.suggested) ? data.suggested : models[0];
      }
      persist();
      if(models.length){
        if(verify)await verifyModel(request);
        else setStatus('Ready to check · '+modelInput.value);
      }
      else if (data.ok) setStatus(`${data.label} is running, but no model is loaded.`, 'warn');
      else setStatus(`${data.label} is reachable at ${usedBase || stateFallback()} · type the model name.`, 'warn');
    } catch (error) {
      if (request !== modelRequest) return;
      setStatus(error.message || 'No model server answered.', 'warn');
      if(verify)showView('setup');
    }
  }

  function testConnection(options){
    return askConnected({...options,signal:AbortSignal.timeout(30000),think:false,maxOutputTokens:256,
      messages:[{role:'user',content:'Reply with the single word ready.'}]});
  }
  async function verifyModel(request){
    setStatus('Testing '+modelInput.value+'…');
    await testConnection(connection());
    if(request!==modelRequest)return;
    verified=true;
    setStatus('✓ Verified · '+modelInput.value,'ok');
    persist();
    showView('chat');
    if(aside.classList.contains('open'))input.focus();
    if(stagedRequest && input.value.trim()===stagedRequest.question){const pending=stagedRequest;input.value='';await ask(pending.question,'',pending.focusContext);}
  }

  const stateFallback = () => providerSelect.value === 'strata' ? '47831' : 'the default port';


  function notify(text, bad = false) {
    let toast = document.querySelector('.coach-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'coach-toast';
      toast.setAttribute('role', 'status');
      document.body.append(toast);
    }
    toast.textContent = text;
    toast.dataset.bad = bad ? '1' : '';
    toast.classList.add('visible');
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => toast.classList.remove('visible'), 3600);
  }

  function open() {
    updateKeyVisibility();
    showView(verified?'chat':'setup');
        if (!verified && !triedLocal) {
      triedLocal = true;
      providersReady.then(()=>{
        if(verified || !aside.classList.contains('open') || location.hash==='#gemini')return;
        if(providerSelect.value==='gemini' && !keyInput.value.trim()){
          setStatus('Connect Gemini, or find a local model already running.');
          probeLocal().catch(()=>{});
        } else loadModels(true);
      });
    }
    aside.classList.add('open');
    document.body.classList.add('coach-open');
    aside.removeAttribute('aria-hidden');
    applyDock();
    requestAnimationFrame(applyDock);
    setTimeout(applyDock, 300);
    setTimeout(applyDock, 1200);
    renderQuick();
    if (!settings.messages.length) renderHistory();
    toggle?.setAttribute('aria-expanded','true');
    setTimeout(() => {if(aside.classList.contains('open'))(providerSelect.value==='gemini' && !keyInput.value ? keyInput : input).focus();}, 120);
  }

  function close() {
    if (peek) { peek = false; applyDock(); }
    toggle?.setAttribute('aria-expanded','false');
    recognition?.abort();
    aside.classList.remove('open');
    document.body.classList.remove('coach-open');
    aside.setAttribute('aria-hidden', 'true');
  }

  aside.querySelector('#coach-close').onclick = close;
  $('#coach-new').onclick = () => {
    if (streaming) return;
    settings.messages = [];
    conversationSummary = {};
    persist();
    renderHistory();
    input.focus();
  };

  providerSelect.onchange = () => {
    settings.provider = providerSelect.value;
    modelInput.value = '';
    baseInput.value = '';
    keyInput.value = '';
    settings.baseUrl = '';
    settings.apiKey = '';
    updateKeyVisibility();
    persist();
    loadModels();
  };
  modelInput.onchange = () => {
    ++modelRequest;verified=false;setStatus('Check the selected model.');
    settings.model = modelInput.value.trim();
    persist();
  };
  levelSelect.onchange = () => {
    settings.level = levelSelect.value;
    persist();
  };
  includeCode.onchange = () => {
    settings.includeCode = includeCode.checked;
    persist();
  };
  $('#coach-think').onchange = () => persist();
  baseInput.oninput = () => {
    ++modelRequest;verified=false;setStatus('Check the server address.');
    keyInput.value = '';
    modelInput.value = '';
    modelList.replaceChildren();
  };
  baseInput.onchange = () => { persist(); loadModels(); };
  keyInput.oninput = () => {
    verified=false;
    ++modelRequest;
    modelInput.value='';
    setStatus(keyInput.value.trim()?'Check your connection to continue.':'Key needed · paste your Gemini API key.');
  };
  keyInput.onchange = () => { if(providerSelect.value!=='gemini'){persist();loadModels();} };
  connect.onclick = () => {persist();loadModels(true);};
  keyInput.onkeydown = event => {if(event.key==='Enter' && !connect.hidden){event.preventDefault();connect.click();}};
  function openGemini(){
    if(providerSelect.value!=='gemini'){providerSelect.value='gemini';providerSelect.onchange();}
    open();
    showView('setup');
  }

  window.addEventListener('offline',()=>{if(providerSelect.value==='gemini'){++modelRequest;verified=false;setStatus('Offline · reconnect to check Gemini.','warn');}});
  window.addEventListener('online',()=>{if(providerSelect.value==='gemini')loadModels();});
  // Look for already-running local servers so a fresh session mentions them
  // instead of only asking for a Gemini key. Probing is read-only.
  async function probeLocal(){
    const local = LOCAL_PROVIDERS;
    const running = await probeLocalModels(local, provider => {
      try { return modelCandidates({providerId:provider.id, kind:provider.kind, preferred:provider.baseUrl})[0] || provider.baseUrl; } catch { return provider.baseUrl; }
    }, options => discover({backend, ...options})).catch(() => []);
    if(!running.length){ setStatus('Connect Gemini, or start Ollama / LM Studio and use Find a local model.','warn'); return []; }
    suggestedLocal = running.find(attempt => attempt.models.length) || running[0];
    const note = running.map(describeLocal).join(' ');
    setStatus(note + ' Use Find a local model to connect.','warn');
    return running;
  }
  async function detectLocal(){
    const request = ++modelRequest;
    verified=false;
    setStatus('Checking local model servers…');
    const candidates = providers.filter(item => ['ollama','strata','lmstudio','llamacpp'].includes(item.id));
    for (const provider of candidates) {
      const addresses = modelCandidates({providerId:provider.id, kind:provider.kind, preferred:provider.baseUrl});
      for (const address of addresses) {
        let result;
        try { result = await discover({backend, provider:provider.id, baseUrl:address || provider.baseUrl,signal:AbortSignal.timeout(4000)}); } catch {}
        if (request !== modelRequest) return;
        const names=(result?.models || []).filter(name=>!/embed/i.test(name));
        names.sort((a,b)=>Number(/fast|mini|small/i.test(b))-Number(/fast|mini|small/i.test(a)));
        for(const model of names){
          setStatus('Testing '+model+'…');
          try{
            await testConnection({backend,provider:provider.id,baseUrl:address || provider.baseUrl,model});
          }catch{if(request!==modelRequest)return;continue;}
          if(request!==modelRequest)return;
          providerSelect.value=provider.id;
          settings.provider=provider.id;
          baseInput.value=address || provider.baseUrl || '';
          keyInput.value='';
          modelInput.value=model;
          modelList.replaceChildren(...names.map(name=>new Option(name)));
          updateKeyVisibility();
          verified=true;
          persist();
          setStatus('✓ Verified · '+model,'ok');
          showView('chat');
          return;
        }
      }
    }
    if(request===modelRequest){
      setStatus('No local model replied. Connect Gemini or start a local server.','warn');
      showView('setup');
    }
  }
  $('#coach-detect').onclick=detectLocal;
  const Recognition=window.SpeechRecognition || window.webkitSpeechRecognition;
  const microphone=$('#coach-mic');
  let recognition=null;
  microphone.onclick=()=>{
    if(recognition){recognition.abort();return;}
    if(!Recognition){notify('Voice input is unavailable in this browser. Type a question below.',true);return;}
    const session=new Recognition();
    recognition=session;
    session.lang=document.documentElement.lang || 'en-US';
    session.onresult=event=>{
      const spoken=event.results[0][0].transcript.trim();
      const routes={playground:'index.html',learn:'learn.html',practice:'problems-v2.html',problems:'problems-v2.html?mode=problem',projects:'projects.html',visualization:'visualization.html',voice:'voice.html',beginner:'learn.html','python course':'learn.html?course=python','rust course':'learn.html?course=rust','go course':'learn.html?course=go'};
      const command=/^(?:open|go to|show me) (?:the )?(.+?)[.!?]?$/i.exec(spoken);
      const destination=command?.[1].toLowerCase();
      if(Object.hasOwn(routes,destination)){location.assign(routes[destination]);return;}
      input.value=spoken;
      if(!streaming && modelInput.value.trim())$('#coach-form').requestSubmit();
    };
    session.onerror=event=>notify('Microphone: '+event.error,true);
    session.onend=()=>{recognition=null;microphone.textContent='Voice';microphone.setAttribute('aria-pressed','false');};
    try{session.start();microphone.textContent='Listening…';microphone.setAttribute('aria-pressed','true');}
    catch{recognition=null;notify('Microphone could not start.',true);}
  };
  $('#coach-form').onsubmit = event => {
    event.preventDefault();
    const text = input.value;
    input.value = '';
    ask(text);
  };
  input.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      $('#coach-form').requestSubmit();
    }
  });
  stop.onclick = () => controller?.abort();

  toggle?.addEventListener('click', () => {
    if (aside.classList.contains('open')) close();
    else open();
  });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'j') {
      event.preventDefault();
      if (aside.classList.contains('open')) close();
      else open();
    }
    if (event.key === 'Escape' && aside.classList.contains('open')) {
      if (peek) { peek = false; applyDock(); } else close();
    }
  });

  settings.messages = Array.isArray(settings.messages) ? settings.messages.slice(-16) : [];
  renderHistory();
  renderQuick();
  const providersReady=loadProviders();
  if(location.hash==='#gemini')openGemini();
  window.addEventListener('hashchange',()=>{if(location.hash==='#gemini')openGemini();});
  const api = { connection, open, close, isOpen: () => aside.classList.contains('open'), notify, ask,
    setSide: value => { if (value === 'left' || value === 'right') { side = value; chosenSide = true; applyDock(); } } };
  window.codefieldCoach = api;
  return api;
}
