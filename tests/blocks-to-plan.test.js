import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {parseAlgorithm, sample, generateAlgorithm} from '../app/pseudocode.js';
import {blockLibrary, compileBlocks, instantiate} from '../app/block-language.js';
import {nodesToBasePlan, planToBlocks, structuralBlockLanguages} from '../app/blocks-to-plan.js';

const mapPlan = `FUNCTION twoSum(nums, target)
  CREATE empty map called seen
  FOR EACH i AND number IN nums
    IF seen contains target
      RETURN matching index, current index
    END IF
    STORE i and number IN seen
  END FOR
  RETURN empty result
END FUNCTION`;

test('a plan becomes real blocks and returns the same plan in every supported language', () => {
  const ast = parseAlgorithm(sample);
  assert.deepEqual(ast.errors, []);
  for (const language of structuralBlockLanguages) {
    const converted = planToBlocks(ast, language);
    assert.deepEqual(converted.warnings, [], language);
    assert.equal(converted.nodes.length, 1, language);
    assert.equal(converted.nodes[0].name, 'Function', language);
    assert.ok(Array.isArray(converted.nodes[0].slots[2]), language);
    const back = nodesToBasePlan(converted.nodes, language);
    assert.deepEqual(back.errors, [], language);
    assert.equal(back.source.trim(), sample.trim(), language);
  }
});

test('a nested loop keeps the steps after it', () => {
  const plan = `FUNCTION total(nums)
  SET sum = 0
  FOR EACH number IN nums
    FOR EACH digit IN nums
      SET sum = sum + digit
    END FOR
  END FOR
  RETURN sum
END FUNCTION`;
  const ast = parseAlgorithm(plan);
  assert.deepEqual(ast.errors, []);
  const converted = planToBlocks(ast, 'javascript');
  assert.deepEqual(converted.warnings, []);
  const back = nodesToBasePlan(converted.nodes, 'javascript');
  assert.deepEqual(back.errors, []);
  assert.equal(back.source.trim(), plan.trim());
});

test('the generated block program runs and returns the example value', () => {
  const ast = parseAlgorithm(sample);
  const converted = planToBlocks(ast, 'javascript');
  const code = compileBlocks(converted.nodes, 'javascript');
  const value = runInNewContext(code + '\ntotal([1, -2, 3, 4]);');
  assert.equal(value, 8);
});

test('blocks for functions, loops, returns and assignments exist', () => {
  for (const language of structuralBlockLanguages) {
    const names = new Set(blockLibrary(language).filter(spec => spec.group === 'Program').map(spec => spec.name));
    for (const name of ['Function', 'For each', 'If', 'Return', 'Variable', 'Set variable']) {
      assert.ok(names.has(name), language + ' needs ' + name);
    }
  }
  const js = blockLibrary('javascript').find(spec => spec.name === 'For each');
  assert.equal(js.inputs.join(','), 'item,collection,body');
  assert.match(js.pattern, /for \(const \{1\} of \{2\}\)/);
});

test('a function with Print keeps its output step in real blocks', () => {
  const plan = `FUNCTION total(nums)
  SET sum = 0
  PRINT sum
  RETURN sum
END FUNCTION`;
  const ast = parseAlgorithm(plan);
  assert.deepEqual(ast.errors, []);
  for (const language of structuralBlockLanguages) {
    const converted = planToBlocks(ast, language);
    assert.deepEqual(converted.warnings, [], language);
    assert.ok(converted.nodes[0].slots[2].some(node => node.name === 'Print'), language);
    const back = nodesToBasePlan(converted.nodes, language);
    assert.deepEqual(back.errors, [], language);
    assert.equal(back.source.trim(), plan.trim(), language);
  }
});

test('an If block can hold an otherwise branch and read back as ELSE', () => {
  for (const language of structuralBlockLanguages) {
    const specs = blockLibrary(language);
    const spec = name => specs.find(item => item.name === name);
    assert.deepEqual(spec('If').inputs, ['condition', 'body', 'otherwise'], language);
    const print = value => {
      const node = instantiate(spec('Print'));
      node.slots[0] = value;
      return node;
    };
    const branch = instantiate(spec('If'));
    branch.slots[0] = 'nums > 0';
    branch.slots[1] = [print('nums')];
    branch.slots[2] = [print('0')];
    const fn = instantiate(spec('Function'));
    fn.slots[0] = 'sign';
    fn.slots[1] = 'nums';
    const back = instantiate(spec('Return'));
    back.slots[0] = '0';
    fn.slots[2] = [branch, back];
    const code = compileBlocks([fn], language);
    assert.match(code, /else/, language);
    const plan = nodesToBasePlan([fn], language);
    assert.deepEqual(plan.errors, [], language);
    assert.match(plan.source, /ELSE/, language);
  }
});

test('a printed block value runs and prints', () => {
  const ast = parseAlgorithm('FUNCTION total(nums)\n  SET sum = 2\n  PRINT sum\n  RETURN sum\nEND FUNCTION');
  const converted = planToBlocks(ast, 'javascript');
  const logs = [];
  const value = runInNewContext(compileBlocks(converted.nodes, 'javascript') + '\ntotal([1]);', {
    console: {log: (...args) => logs.push(args.join(' '))}
  });
  assert.equal(value, 2);
  assert.deepEqual(logs, ['2']);
});

test('an else plan becomes an If block with an otherwise branch and returns', () => {
  const plan = `FUNCTION sign(nums)
  SET sum = 0
  IF sum > 0
    PRINT sum
  ELSE
    PRINT 0
  END IF
  RETURN sum
END FUNCTION`;
  const ast = parseAlgorithm(plan);
  assert.deepEqual(ast.errors, []);
  for (const language of structuralBlockLanguages) {
    const converted = planToBlocks(ast, language);
    assert.deepEqual(converted.warnings, [], language);
    const ifNode = converted.nodes[0].slots[2].find(node => node.name === 'If');
    assert.ok(Array.isArray(ifNode.slots[2]) && ifNode.slots[2].length, language);
    const back = nodesToBasePlan(converted.nodes, language);
    assert.deepEqual(back.errors, [], language);
    assert.equal(back.source.trim(), plan.trim(), language);
  }
});

test('a plan with map lookups falls back to one imported code block', () => {
  const ast = parseAlgorithm(mapPlan);
  assert.deepEqual(ast.errors, []);
  const converted = planToBlocks(ast, 'javascript');
  assert.equal(converted.ok, true);
  assert.equal(converted.nodes.length, 1);
  assert.equal(converted.nodes[0].name, 'Imported code');
  assert.equal(converted.nodes[0].raw, true);
  assert.match(converted.warnings[0], /imported code block/);
  assert.equal(compileBlocks(converted.nodes, 'javascript'), generateAlgorithm(ast, 'javascript').lines.join('\n'));
});

test('a language without structural blocks still carries the code', () => {
  const ast = parseAlgorithm(sample);
  const converted = planToBlocks(ast, 'rust');
  assert.equal(converted.ok, true);
  assert.equal(converted.nodes[0].raw, true);
  assert.match(converted.warnings[0], /one imported code block|imported code block/);
});

test('a broken plan is not sent to Visual Studio', () => {
  const ast = parseAlgorithm('FUNCTION total(nums)\n  SET sum = 0');
  assert.ok(ast.errors.length > 0);
  const converted = planToBlocks(ast, 'javascript');
  assert.equal(converted.ok, false);
  assert.deepEqual(converted.nodes, []);
});
