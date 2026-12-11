import test from 'node:test';
import assert from 'node:assert/strict';

import {LANGUAGE_MANUALS, MANUAL_METHOD_GROUPS, manualFor} from '../app/language-manuals.js';
import {REFERENCE_ORDER, referenceFor} from '../app/reference-docs.js';
import {instanceMembers, memberMethods, sharedCompletion} from '../app/shared-completion.js';
import {content} from '../app/content.js';
import {methodInfo} from '../app/method-info.js';
import {isAllowedDocsUrl} from '../server/docs.js';

test('every supported language has a substantial original field guide', () => {
  assert.deepEqual(Object.keys(LANGUAGE_MANUALS).sort(), [...REFERENCE_ORDER].sort());
  for (const language of REFERENCE_ORDER) {
    const manual = manualFor(language);
    assert.ok(manual.title.length > 5, language);
    assert.ok(manual.intro.length > 80, `${language} intro`);
    assert.ok(manual.facts.length >= 4, `${language} facts`);
    assert.ok(manual.sections.length >= 7, `${language} sections`);
    for (const section of manual.sections) {
      assert.ok(section.title, `${language} section title`);
      assert.ok(section.lead.length > 30, `${language} ${section.title} lead`);
      assert.ok(section.points.length >= 2, `${language} ${section.title} points`);
      if (section.code) assert.ok(section.code.trim().length > 20, `${language} ${section.title} code`);
    }
  }
});

test('the method index uses the same catalogues as editor completion', () => {
  assert.deepEqual(Object.keys(MANUAL_METHOD_GROUPS).sort(), [...REFERENCE_ORDER].sort());
  for (const language of REFERENCE_ORDER) {
    const groups = MANUAL_METHOD_GROUPS[language];
    assert.ok(groups.length >= 2, language);
    let total = 0;
    for (const group of groups) {
      const names = instanceMembers(language, group.type);
      assert.ok(names.length > 0, `${language} ${group.type} has methods`);
      const suggestions = new Set(sharedCompletion(language, 'value.', 6, {receiver: 'value', chain: [], prefix: ''}, {value: group.type}).map(item => item.label));
      total += names.length;
      for (const name of names) {
        assert.ok(suggestions.has(name), `${language} ${group.type} ${name} appears in suggestions`);
        const info = methodInfo(language, group.type, name, null);
        assert.ok(info.description.length >= 8, `${language} ${group.type} ${name}`);
        assert.doesNotMatch(
          info.description,
          /(?:^Explore this|^Open the official reference|^Performs the .* operation on this .* value|^Tests the .* value:|^Returns the .* form of this .* value|^Reads .* from this .* value|^Updates this .* by |^Removes .* from this .* value)/i,
          `${language} ${group.type} ${name} uses generic fallback copy`
        );
        assert.ok(info.signature.length > 3, `${language} ${group.type} ${name} signature`);
        if (info.url) assert.equal(isAllowedDocsUrl(info.url), true, `${language} ${group.type} ${name} url`);
      }
    }
    assert.ok(total >= 30, `${language} method index has enough methods`);
  }
});

test('official reference shelves are deep enough for every language', () => {
  for (const language of REFERENCE_ORDER) {
    const reference = referenceFor(language);
    const pages = reference.groups.flatMap(group => group.pages);
    assert.ok(pages.length >= 10, `${language} official pages`);
    assert.ok(reference.examples.length >= 2, `${language} examples`);
    for (const page of pages) assert.equal(isAllowedDocsUrl(page.url), true, `${language} ${page.url}`);
  }
});

test('static helpers stay out of instance method suggestions and the index', () => {
  const names = instanceMembers('csharp', 'Array');
  for (const name of ['BinarySearch', 'Copy', 'IndexOf', 'Reverse', 'Sort']) {
    assert.equal(names.includes(name), false, `instance Array must not offer static ${name}`);
    assert.equal(memberMethods('csharp', 'Array').includes(name), true, `the raw catalogue keeps ${name}`);
  }
  assert.ok(names.includes('Clone'));
  assert.doesNotMatch(methodInfo('csharp', 'Array', 'Clone', null).description, /string/i);
  assert.equal(instanceMembers('rust', 'usize').includes('abs'), false);
  assert.equal(instanceMembers('rust', 'usize').includes('is_negative'), false);
});

test('quick reference examples load complete programs where the language needs one', () => {
  for (const doc of content.c.docs) {
    assert.match(doc.insert, /#include </, `C ${doc.name} needs its header`);
    assert.match(doc.insert, /int main\(/, `C ${doc.name} needs a main function`);
  }
  for (const doc of content.go.docs) {
    assert.match(doc.insert, /^package main/, `Go ${doc.name} needs package main`);
    assert.match(doc.insert, /func main\(/, `Go ${doc.name} needs func main`);
  }
  for (const doc of content.java.docs) {
    assert.match(doc.insert, /class Main/, `Java ${doc.name} needs a class`);
    assert.match(doc.insert, /static void main\(/, `Java ${doc.name} needs main`);
  }
});