import test from 'node:test';
import assert from 'node:assert/strict';
import {jsMethods} from '../app/js-methods.js';
import {pythonMethods, pythonGuide} from '../app/python-methods.js';
import {methodInfo} from '../app/method-info.js';
import {instanceMembers} from '../app/shared-completion.js';

const generic = /(?:^Explore this|^Open the official reference|^Performs the .* operation on this .* value|^Tests the .* value:|^Returns the .* form of this .* value|^Reads .* from this .* value|^Updates this .* by |^Removes .* from this .* value)/i;
const placeholder = /^(?:todo|tbd|n\/a|method|description|no description)$/i;

function assertReal(description, label) {
  assert.equal(typeof description, 'string', `${label} has no description`);
  const copy = description.trim();
  assert.ok(copy.length >= 16, `${label} description is too short: ${copy}`);
  assert.doesNotMatch(copy, generic, `${label} still uses generic fallback copy`);
  assert.doesNotMatch(copy, placeholder, `${label} is a placeholder`);
}

test('every JavaScript catalogue method has a real, unique description and example', () => {
  let count = 0;
  for (const [type, methods] of Object.entries(jsMethods)) {
    const seen = new Set();
    for (const method of methods) {
      count += 1;
      const label = `${type}.${method.name}`;
      assertReal(method.description, label);
      assert.ok(method.example, `${label} has no example`);
      assert.equal(seen.has(method.description), false, `${label} duplicates another description`);
      seen.add(method.description);
    }
  }
  assert.equal(count, 78, `expected the full JavaScript catalogue, found ${count}`);
});

test('every Python catalogue method has a type-aware, real description', () => {
  let count = 0;
  for (const [type, names] of Object.entries(pythonMethods)) {
    const seen = new Set();
    for (const name of names) {
      count += 1;
      const label = `${type}.${name}`;
      const guide = pythonGuide(name, type);
      assertReal(guide.description, label);
      assert.equal(seen.has(guide.description), false, `${label} duplicates another ${type} description`);
      seen.add(guide.description);
      const info = methodInfo('python', type, name, null);
      assertReal(info.description, `methodInfo ${label}`);
      assert.doesNotMatch(info.description, /Explore this Python/, `${label} exposes the old fallback`);
    }
  }
  assert.equal(count, 90);
});

test('every local catalogue member resolves without the generic fallback', () => {
  const catalogues = {
    rust: ['String', '&str', 'Vec', 'Iterator', 'Option', 'Result', 'HashMap', 'HashSet', 'char', 'usize', 'u32', 'i32', 'i64', 'f64', 'bool'],
    cpp: ['CppString', 'CppVector'],
    python: Object.keys(pythonMethods),
    csharp: ['String', 'Array', 'List', 'Dictionary', 'HashSet', 'Integer', 'Double'],
    java: ['String', 'Array', 'List', 'Map', 'Set', 'Integer', 'Double'],
    crystal: ['String', 'Array', 'Hash', 'Set', 'Integer', 'Float'],
    ruby: ['String', 'Array', 'Hash', 'Set', 'Integer', 'Float'],
    go: ['string', '[]string', '[]int', 'map[string]int', 'int'],
    c: ['String', 'Array', 'int', 'double'],
    elixir: ['String', 'List', 'Map', 'MapSet', 'Integer']
  };
  let count = 0;
  for (const [language, types] of Object.entries(catalogues)) {
    for (const type of types) {
      for (const name of instanceMembers(language, type)) {
        count += 1;
        assertReal(methodInfo(language, type, name, null).description, `${language}.${type}.${name}`);
      }
    }
  }
  assert.equal(count, 1305, `expected the full local catalogue, found ${count}`);
});

test('representative methods in every catalogue resolve without the generic fallback', () => {
  const samples = [
    ['javascript', 'String', 'padStart'],
    ['javascript', 'Array', 'flatMap'],
    ['python', 'String', 'removeprefix'],
    ['python', 'Array', 'extend'],
    ['python', 'Hash', 'setdefault'],
    ['python', 'Set', 'symmetric_difference'],
    ['rust', 'String', 'chars'],
    ['ruby', 'String', 'casecmp'],
    ['cpp', 'String', 'starts_with'],
    ['java', 'String', 'strip'],
    ['csharp', 'String', 'Trim']
  ];
  for (const [language, type, name] of samples) {
    const info = methodInfo(language, type, name, null);
    assertReal(info.description, `${language}.${type}.${name}`);
  }
});
