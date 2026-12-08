import test from 'node:test';
import assert from 'node:assert/strict';
import {offlineReplyAsync, offlineTaskForLabel} from '../app/offline-coach.js';
import {resetOfflineKnowledgeForTests, resetOfflineSession} from '../app/offline-knowledge.js';
import {renderMarkdown} from '../app/markdown.js';

const lesson = (id, extra = '') => `./learn.html?lesson=${id}${extra}`;

test('the free coach answers a concept from the authored lesson and cites real practice', async () => {
  const reply = await offlineReplyAsync({question: 'What is a hash map?'});
  assert.match(reply, /Hash maps: trade memory for speed/);
  assert.match(reply, /A hash map stores values under keys/);
  assert.match(reply, /learn\.html\?lesson=hash-maps/);
  assert.match(reply, /problems-v2\.html\?p=/);
  assert.match(reply, /worked example/i);
  assert.match(reply, /Every link above is part of this workspace/);
});

test('a language question uses that language field guide, not a JavaScript lesson', async () => {
  const reply = await offlineReplyAsync({question: 'How do I write a loop in Rust?'});
  assert.match(reply, /Rust field guide: Control flow and pattern matching/);
  assert.match(reply, /if, loop, while and for are expressions/);
  assert.doesNotMatch(reply, /Arrays and loops without fear/);
  assert.match(reply, /language-reference\.html\?language=rust/);
});

test('a recommendation ranks real catalog problems and explains the stage', async () => {
  const reply = await offlineReplyAsync({question: 'Recommend a problem for binary search'});
  assert.match(reply, /Binary search/);
  assert.match(reply, /Binary Search/);
  assert.match(reply, /problems-v2\.html\?p=binary-search/);
  assert.match(reply, /Easy/);
  assert.match(reply, /Search a sorted range|Read first/);
});

test('quiz mode asks a real recall card, and the next turn checks the answer', async () => {
  resetOfflineKnowledgeForTests();
  const quiz = await offlineReplyAsync({question: 'Quiz me', context: {mode: 'lesson', title: 'Hash maps: trade memory for speed'}});
  assert.match(quiz, /Quick check · Hash maps/);
  assert.match(quiz, /1\. /);
  assert.match(quiz, /Reply with the option number/);
  const answer = await offlineReplyAsync({question: '1', context: {mode: 'lesson', title: 'Hash maps: trade memory for speed'}});
  assert.match(answer, /(?:Correct|Not quite)/);
  assert.match(answer, /Review:/);
  // The answer is consumed once, not remembered forever.
  const after = await offlineReplyAsync({question: '1', context: {mode: 'lesson', title: 'Hash maps: trade memory for speed'}});
  assert.doesNotMatch(after, /Quick check ·/);
});

test('a follow-up containing an option does not count as a quiz answer', async () => {
  resetOfflineKnowledgeForTests();
  await offlineReplyAsync({question: 'Quiz me on hash maps', context: {title: 'Hash maps: trade memory for speed'}});
  const followUp = await offlineReplyAsync({question: 'Explain target - x', context: {title: 'Hash maps: trade memory for speed'}});
  assert.doesNotMatch(followUp, /Correct|Not quite/);
  const answer = await offlineReplyAsync({question: '1', context: {title: 'Hash maps: trade memory for speed'}});
  assert.match(answer, /Correct · Hash maps/);
});

test('clearing a conversation also clears the pending quiz', async () => {
  resetOfflineKnowledgeForTests();
  await offlineReplyAsync({question: 'Quiz me', context: {title: 'Hash maps: trade memory for speed'}});
  resetOfflineSession();
  const reply = await offlineReplyAsync({question: '1', context: {title: 'Hash maps: trade memory for speed'}});
  assert.doesNotMatch(reply, /Correct|Not quite/);
  assert.doesNotMatch(reply, /Quick check/);
});

test('context words in a quiz request keep the current lesson', async () => {
  resetOfflineKnowledgeForTests();
  for (const question of ['Quiz me on this lesson', 'Quiz me on the current topic', 'Quiz me on this page']) {
    const reply = await offlineReplyAsync({question, context: {title: 'Hash maps: trade memory for speed'}});
    assert.match(reply, /Quick check · Hash maps/);
    assert.doesNotMatch(reply, /No quiz card/);
  }
});

test('weak topic questions never answer with an unrelated lesson', async () => {
  for (const question of ['stack in Rust', 'how do stacks work', 'What is a stack?']) {
    const reply = await offlineReplyAsync({question});
    assert.match(reply, /### Stack/);
    assert.match(reply, /last-in, first-out/);
    assert.doesNotMatch(reply, /The first Rust program|Complexity you can defend|defer as a stack/);
  }
});

test('explicit topics beat the page context for recommendations and plans', async () => {
  const context = {title: 'Hash maps: trade memory for speed', details: 'Topics: Array, Hash Table'};
  const lists = await offlineReplyAsync({question: 'Recommend a problem for linked lists', context, label: 'Recommend a problem'});
  assert.match(lists, /Reverse Linked List/);
  assert.doesNotMatch(lists, /Hash maps|Contains Duplicate/);
  const absent = await offlineReplyAsync({question: 'Recommend a problem for quantum computing', context, label: 'Recommend a problem'});
  assert.match(absent, /No matching practice found/);
  assert.doesNotMatch(absent, /Hash maps and sets|Contains Duplicate|problem you named/);
  const plan = await offlineReplyAsync({question: 'What should I learn next about recursion?', context});
  assert.match(plan, /Your next 30 minutes/);
  assert.match(plan, /Recursion and backtracking/);
  assert.doesNotMatch(plan, /Hash maps: trade memory for speed/);
  const named = await offlineReplyAsync({question: 'Recommend a problem for Reverse Linked List', context, label: 'Recommend a problem'});
  assert.match(named, /Start with the problem you named/);
  assert.doesNotMatch(named, /Hash maps|Contains Duplicate/);
  const noPlan = await offlineReplyAsync({question: 'What should I learn next about quantum computing?', context});
  assert.match(noPlan, /No plan for that topic yet/);
  assert.doesNotMatch(noPlan, /Your next 30 minutes/);
  assert.doesNotMatch(noPlan, /\*\*Read the idea\.\*\* \[Hash maps/);
});

test('common definitions use the shared glossary instead of a nearby lesson', async () => {
  const expected = [
    ['What is a variable?', /### Variable/, /Functions, scope/],
    ['What is a queue?', /### Queue/, /Trees and graphs/],
    ['What is a pointer in C++?', /### Pointer/, /Two pointers/],
    ['What is big O?', /### Big O/, /Complexity you can defend/],
    ['What is a tuple?', /### Tuple/, /Values, types/],
    ['What is a closure?', /### Closure/, /Closures, procs/],
    ['What is a stack?', /### Stack/, /Min Stack/],
    ['What is a linked list?', /### Linked list/, /Reverse Linked List/],
    ['What is a loop?', /### Loop/, /Iterators: a plan/],
    ['What is a binary tree?', /### Binary tree/, /Binary search beyond/],
    ['What is a binary search tree?', /### Binary tree/, /Binary search beyond/],
    ['What is a stack trace?', /### Stack trace/, /No failing result/],
    ['What is big-O?', /### Big O/, /No local note/]
  ];
  for (const [question, title, wrong] of expected) {
    const reply = await offlineReplyAsync({question});
    assert.match(reply, title);
    assert.doesNotMatch(reply, wrong);
  }
  const guided = await offlineReplyAsync({question: 'Diagnose this stack trace', context: {error: 'TypeError: x is undefined'}});
  assert.match(guided, /stack trace|TypeError/i);
  assert.doesNotMatch(guided, /### Stack trace/);
});

test('a short follow-up keeps the previous topic', async () => {
  const previous = await offlineReplyAsync({question: 'What is a hash map?'});
  const reply = await offlineReplyAsync({
    question: 'What about in Rust?',
    messages: [{role: 'user', content: 'What is a hash map?'}, {role: 'assistant', content: previous}, {role: 'user', content: 'What about in Rust?'}]
  });
  assert.match(reply, /Rust field guide/);
  assert.doesNotMatch(reply, /The first Rust program/);
});

test('a recommendation with no topic asks for one instead of ranking prompt words', async () => {
  const question = 'Recommend a specific LeetCode problem for my current topic and level. Explain the skill it practices and give a first hint.';
  const reply = await offlineReplyAsync({question, label: 'Recommend a problem'});
  assert.match(reply, /What should I practice\?/);
  assert.match(reply, /hash maps/);
  assert.doesNotMatch(reply, /problems-v2\.html\?p=/);
});

test('a question that starts with a number does not consume the pending quiz', async () => {
  resetOfflineKnowledgeForTests();
  await offlineReplyAsync({question: 'Quiz me', context: {mode: 'lesson', title: 'Hash maps: trade memory for speed'}});
  const question = await offlineReplyAsync({question: '2 pointers now', context: {mode: 'lesson', title: 'Hash maps: trade memory for speed'}});
  assert.doesNotMatch(question, /Correct|Not quite/);
  const answer = await offlineReplyAsync({question: '1', context: {mode: 'lesson', title: 'Hash maps: trade memory for speed'}});
  assert.match(answer, /(?:Correct|Not quite)/);
});

test('code sharing off routes code questions to the no-sharing answer', async () => {
  const reply = await offlineReplyAsync({
    question: 'Explain this code',
    includeCode: false,
    context: {language: 'javascript', code: 'SECRET_ASYNC_TOKEN', title: 'Scratch'}
  });
  assert.doesNotMatch(reply, /SECRET_ASYNC_TOKEN/);
  assert.match(reply, /Code sharing is off/i);
});

test('a topic quiz respects the topic instead of silently using the current lesson', async () => {
  resetOfflineKnowledgeForTests();
  const recursion = await offlineReplyAsync({question: 'Quiz me on recursion', context: {mode: 'lesson', title: 'Hash maps: trade memory for speed'}});
  assert.match(recursion, /Recursion and backtracking, one frame at a time/);
  assert.doesNotMatch(recursion, /Hash maps/);
  const absent = await offlineReplyAsync({question: 'Quiz me on quantum computing', context: {mode: 'lesson', title: 'Hash maps: trade memory for speed'}});
  assert.match(absent, /No quiz card for that topic yet/);
  assert.match(absent, /will not make one up/);
  assert.doesNotMatch(absent, /Quick check · Hash maps/);
});

test('a topic recommendation uses real catalog neighbors, not a fake lesson or direct hit', async () => {
  const list = await offlineReplyAsync({question: 'Recommend a problem for linked lists'});
  assert.match(list, /Reverse Linked List/);
  assert.match(list, /Merge Two Sorted Lists/);
  assert.doesNotMatch(list, /Direct match|problem your question names|Capstone/);
  const hard = await offlineReplyAsync({question: 'Recommend a hard linked list problem'});
  assert.match(hard, /Reverse Nodes in k-Group/);
  assert.doesNotMatch(hard, /· Easy/);
  const maps = await offlineReplyAsync({question: 'Recommend a problem for hash maps'});
  assert.match(maps, /Hash maps and sets/);
  assert.doesNotMatch(maps, /Design HashMap/);
});

test('a study plan uses the practice topic line to pick the distinctive skill', async () => {
  const reply = await offlineReplyAsync({
    question: 'What should I learn next?',
    context: {
      mode: 'practice',
      title: 'Contains Duplicate',
      details: 'Difficulty: Easy\nTopics: Array, Hash Table'
    }
  });
  assert.match(reply, /Your next 30 minutes/);
  assert.match(reply, /Hash maps: trade memory for speed/);
  assert.match(reply, /Contains Duplicate/);
  assert.match(reply, /learn\.html\?lesson=hash-maps/);
});

test('a definition question never pretends a problem title is a definition', async () => {
  const definition = await offlineReplyAsync({question: 'What is a linked list?'});
  assert.match(definition, /### Linked list/);
  assert.match(definition, /node with a value/);
  assert.doesNotMatch(definition, /direct match for your question/);
  assert.doesNotMatch(definition, /reverse-linked-list/);
  const named = await offlineReplyAsync({question: 'Reverse Linked List'});
  assert.match(named, /direct match for your question/);
  assert.match(named, /reverse-linked-list/);
});

test('a topic that is also a problem title is not called a named problem', async () => {
  const reply = await offlineReplyAsync({
    question: 'Recommend a problem for binary search',
    context: {title: 'Hash maps: trade memory for speed'},
    label: 'Recommend a problem'
  });
  assert.match(reply, /Binary search/);
  assert.doesNotMatch(reply, /problem you named/);
});

test('an unsupported concept gets an honest local menu, never an invented answer', async () => {
  const reply = await offlineReplyAsync({question: 'What is quantum computing?'});
  assert.match(reply, /No local note for that yet/);
  assert.match(reply, /will not invent a definition/);
  assert.match(reply, /What is a sliding window\?/);
  assert.doesNotMatch(reply, /quantum computing is/i);
});

test('a code-specific question still uses the deterministic code walkthrough', async () => {
  const reply = await offlineReplyAsync({
    question: 'Explain this code',
    context: {language: 'javascript', code: 'function add(a, b) {\n  return a + b;\n}', title: 'My scratch'}
  });
  assert.match(reply, /What this code is/);
  assert.match(reply, /Walkthrough/);
  assert.doesNotMatch(reply, /What it is\./);
});

test('a typed error question is knowledge, while a failure report stays diagnosis', () => {
  assert.equal(offlineTaskForLabel('', 'How do I debug an error in Go?'), '');
  assert.equal(offlineTaskForLabel('', 'Why is it failing?'), 'diagnose');
  assert.equal(offlineTaskForLabel('Find a bug'), 'diagnose');
});

test('relative workspace citations render as links while external links stay safe', () => {
  const html = renderMarkdown('Read [the lesson](./learn.html?lesson=hash-maps&language=javascript) or [MDN](https://developer.mozilla.org/).');
  assert.match(html, /<a href="\.\/learn\.html\?lesson=hash-maps&amp;language=javascript">the lesson<\/a>/);
  assert.match(html, /<a href="https:\/\/developer\.mozilla\.org\/" target="_blank" rel="noopener noreferrer">MDN<\/a>/);
});
