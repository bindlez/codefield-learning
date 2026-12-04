import test from 'node:test';
import assert from 'node:assert/strict';

import {LANGUAGE_MANUALS} from '../app/language-manuals.js';
import {REFERENCE_ORDER, referenceFor} from '../app/reference-docs.js';
import {content} from '../app/content.js';
import {isAllowedDocsUrl} from '../server/docs.js';

test('every field guide has eight developed sections and several examples', () => {
  for (const language of REFERENCE_ORDER) {
    const manual = LANGUAGE_MANUALS[language];
    assert.ok(manual, language);
    assert.equal(manual.sections.length, 8, `${language} sections`);
    assert.ok(manual.sections.filter(section => section.code).length >= 3, `${language} examples`);
    for (const section of manual.sections) {
      assert.ok(section.lead.length > 30, `${language} ${section.title} lead`);
      assert.ok(section.points.length >= 2, `${language} ${section.title} points`);
      if (section.code) {
        assert.ok(section.code.trim().length > 50, `${language} ${section.title} code`);
        assert.doesNotMatch(section.code, /TODO|FIXME/, `${language} ${section.title} is complete`);
      }
    }
  }
});

test('compiled field-guide examples include an entry point where required', () => {
  for (const language of ['c', 'cpp', 'go', 'rust', 'java']) {
    for (const section of LANGUAGE_MANUALS[language].sections.filter(item => item.code)) {
      assert.match(section.code, /(?:int|void|func|fn)\s+main\s*\(/, `${language} ${section.title} main`);
    }
  }
  for (const section of LANGUAGE_MANUALS.csharp.sections.filter(item => item.code)) {
    assert.match(section.code, /using System;/, `csharp ${section.title} using`);
    assert.match(section.code, /Console\./, `csharp ${section.title} output`);
  }
});

test('quick-reference inserts are complete for compiled languages', () => {
  for (const doc of content.c.docs) assert.match(doc.insert, /int main\(/);
  for (const doc of content.cpp.docs) assert.match(doc.insert, /int main\(/);
  for (const doc of content.go.docs) {
    assert.match(doc.insert, /^package main/);
    assert.match(doc.insert, /func main\(/);
  }
  for (const doc of content.rust.docs) assert.match(doc.insert, /fn main\(/);
  for (const doc of content.java.docs) assert.match(doc.insert, /static void main\(/);
  for (const doc of content.csharp.docs) assert.match(doc.insert, /(?:using System;|Console\.)/);
});

test('quick-reference descriptions and static markers stay accurate', () => {
  const csharp = Object.fromEntries(content.csharp.docs.map(doc => [doc.name, doc]));
  assert.doesNotMatch(csharp['List.Add'].description, /returns the new index/i);
  assert.equal(csharp['int.Parse'].static, true);
  assert.equal(csharp['Console.WriteLine'].static, true);
  assert.equal(csharp['String.Join'].static, true);
  const java = Object.fromEntries(content.java.docs.map(doc => [doc.name, doc]));
  assert.equal(java['Integer.parseInt'].static, true);
});

test('the thinnest official shelves now have extra depth', () => {
  for (const [language, minimum] of [['c', 16], ['crystal', 17]]) {
    const pages = referenceFor(language).groups.flatMap(group => group.pages);
    assert.ok(pages.length >= minimum, `${language} has ${pages.length} pages`);
    for (const page of pages) assert.equal(isAllowedDocsUrl(page.url), true, `${language} ${page.url}`);
  }
});