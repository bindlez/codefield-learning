import { p, code, note, quiz, retrieval, mission, drill, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-16-map',
    title: 'Map: transform every item',
    summary: 'Replace hand-written result arrays with map, and use flat_map when one input becomes many outputs.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Map', 'Enumerable'],
    objectives: [
      'Use map to transform each element.',
      'Distinguish map from each.',
      'Use flat_map to flatten one level of nested results.'
    ],
    sections: [
      p('map answers one question: what should each item become? It returns a new array with one result per input, in the same order. The original array is untouched. That predictability is why map is one of the safest and most useful methods in Ruby.'),
      code(String.raw`numbers = [1, 2, 3]
p numbers.map { |number| number * 2 }
p numbers.map(&:to_s)

sentences = ["one two", "three"]
p sentences.map(&:split)
p sentences.flat_map(&:split)

p numbers.map { |number| number.even? ? "even" : "odd" }`, 'map keeps one result per input. flat_map concatenates the arrays returned by the block, flattening one level.'),
      p('When the block returns an array for every input, map gives you an array of arrays. Sometimes that is exactly the shape you need; sometimes you want a flat list. flat_map is not a more advanced map; it is a different contract. Choose by the shape of the result you want, not by which method looks cleverer.'),
      quiz('What does map return?', ['The original array', 'A new array with one block result per element', 'Only the truthy results', 'A single accumulated value'], 1, 'map returns a new array of block results in input order.'),
      retrieval('Explain the difference between map and each, including what each returns. Why does that difference matter in a chain?', '`map` returns a new array of block results. `each` returns the original collection after yielding each item. In a chain, map lets the next method receive transformed data; each leaves you with the original collection, so a following map or select would operate on the old values. Use each for side effects, map for transformation.'),
      mission([
        'Run the map example and print the original numbers to prove they are unchanged.',
        'Change the block to return strings and inspect the new array.',
        'Answer the retrieval prompt from memory.',
        'Solve the price-formatting problem and test an empty list.',
        'Write one sentence about when flat_map is the honest name for the job.'
      ]),
      quiz('Which method should you use when each input can produce zero, one, or many outputs and you want one flat array?', ['map', 'flat_map', 'select', 'reduce'], 1, 'flat_map flattens one level of the arrays returned by the block.'),
      note('Name the shape', 'Before writing a loop, say the shape out loud: transform every item, keep some items, or fold to one value. The method name follows from the shape. This one habit removes most index bugs.', 'note'),
      note('Common mistake: map with a side effect', '`map { |x| puts x }` returns an array of nils, one per item, because `puts` returns nil. If you only want the printing, use `each`. If you want the transformed values, make the block return them. The block result is the contract.', 'warn'),
      drill([
        'Turn `["a", "b"].map { |s| puts s }` into an each, then into a map that returns upcased strings.',
        'Map numbers to their squares, then flat_map words to their letters. Say the output shape before running.',
        'Take an array of hashes and map each to one formatted line; test an empty array.',
        'Write a map that returns nil for every item, then decide whether filter_map is the better tool.'
      ]),
      bookMap('section 6.1')
    ],
    checkpoint: checkpoint(
      'Format the cents as prices with two decimal places, one per line.',
      'cents = [125, 5]\n# map to strings, then print each one',
      '$1.25\n$0.05',
      ['Divide by 100.0 and use format("%.2f", value).', 'puts an array prints each element on its own line.'],
      'cents = [125, 5]\nprices = cents.map { |amount| format("$%.2f", amount / 100.0) }\nputs prices'
    ),
    problem: 'rm-format-prices'
  },
  {
    id: 'rm-17-select',
    title: 'Select: keep what matters',
    summary: 'Filter a collection by a predicate, reject the inverse, and use filter_map when filtering and transforming are one decision.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Select', 'Enumerable'],
    objectives: [
      'Use select and reject with blocks and symbol predicates.',
      'Split a collection into matching and non-matching parts.',
      'Use filter_map to parse only the valid rows.'
    ],
    sections: [
      p('select keeps the items for which the block is truthy. reject keeps the items for which it is falsey. They are the same decision viewed from opposite sides, so choose the one that reads as the positive rule. A predicate should answer a question, not perform a side effect.'),
      code(String.raw`numbers = [1, 2, 3, 4, 5]
p numbers.select(&:even?)
p numbers.reject(&:even?)
p numbers.partition(&:even?)

rows = ["2026-01-02:deploy", "not a row", "2026-02-03:review"]
events = rows.filter_map do |row|
  match = row.match(/\A\d{4}-\d{2}-\d{2}:([a-z_]+)\z/)
  match && match[1]
end
p events`, 'partition returns two arrays. filter_map drops falsey block results and keeps the truthy transformed values.'),
      p('A predicate can be a symbol when the method takes no arguments and returns a boolean: &:even? is shorthand for a block that calls even?. Use the long form when the condition needs context, and extract a named predicate when the same rule appears twice. Filtering is where unclear domain rules become scattered bugs.'),
      quiz('What does reject(&:even?) return?', ['Only even numbers', 'Only odd numbers', 'A boolean', 'Two arrays'], 1, 'reject keeps the items for which the predicate is false, so it keeps the odd numbers.'),
      retrieval('When is `filter_map` clearer than calling `select` and then `map`? What does it assume about the block?', '`filter_map` is clearer when one parse produces either a useful value or nothing, such as a valid row or nil. It assumes the block returns nil or false for rejected items and the desired value for kept items. It avoids a two-pass pipeline and keeps the accept-and-transform decision in one place.'),
      mission([
        'Run the filtering example and add a case where the predicate is false for every item.',
        'Rewrite a select plus map as filter_map and check the result.',
        'Answer the retrieval prompt before revealing it.',
        'Solve the event-filtering problem and test a malformed row.',
        'Write one sentence about why a filter should not mutate the collection.'
      ]),
      quiz('What does partition return?', ['One array of matches', 'Two arrays: matches and non-matches', 'A hash of counts', 'nil'], 1, 'partition returns a pair of arrays, one for truthy block results and one for falsey results.'),
      note('Common mistake: filtering with a side effect', 'A predicate should answer a question. If the block pushes to another array, mutates the item, or prints, the filter becomes a hidden loop. Keep the block pure, then use `each` separately for the side effect. This is what makes `select` easy to test and safe to reorder.', 'warn'),
      drill([
        'Rewrite `numbers.select { |n| n.even? }` with `reject` and prove both arrays partition the input.',
        'Filter valid emails, then filter invalid ones with the same predicate. Use `partition` to get both in one pass.',
        'Turn a select-then-map into filter_map and compare the intermediate shapes.',
        'Write a predicate that rejects nil, empty strings, and whitespace-only strings; test each case.'
      ]),
      bookMap('section 6.2')
    ],
    checkpoint: checkpoint(
      'Keep only the even numbers and print them separated by commas.',
      'numbers = [1, 2, 3, 4]\n# select even, join with commas',
      '2,4',
      ['select(&:even?) keeps the evens.', 'join(",") has no space.'],
      'numbers = [1, 2, 3, 4]\nputs numbers.select(&:even?).join(",")'
    ),
    problem: 'rm-valid-events'
  },
  {
    id: 'rm-18-reduce',
    title: 'Reduce and the stage-two boss fight',
    summary: 'Fold a collection into one value, choose an honest initial value, and combine the whole enumerable toolkit.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Reduce', 'Enumerable', 'Boss fight'],
    objectives: [
      'Use reduce with and without an initial value.',
      'Choose an initial value that matches the operation.',
      'Read a pipeline that maps, filters, and folds.'
    ],
    sections: [
      p('reduce carries an accumulator through a collection and returns the final accumulator. A sum starts at zero, a product starts at one, and a hash of counts starts empty. The initial value is not decoration; it defines the identity of the operation and prevents an empty collection from returning nil.'),
      code(String.raw`p [1, 2, 3, 4].reduce(0) { |sum, number| sum + number }
p [2, 3, 4].reduce(1) { |product, number| product * number }

counts = %w[a b a].reduce(Hash.new(0)) do |hash, word|
  hash[word] += 1
  hash
end
p counts

p [1, 2, 3].reduce(:+)`, 'The block receives the accumulator and the current item, and must return the next accumulator.'),
      p('You can now read a complete data pipeline: select the valid rows, map them into the shape you need, and reduce the result to a total. Each step has one job. If a step needs two jobs, split it and name the intermediate. The stage-two boss fight is not a new syntax trick; it is a clear chain you can explain.'),
      quiz('What is the result of [].reduce(0) { |sum, n| sum + n }?', ['nil', '0', 'an error', '1'], 1, 'With an initial value, an empty collection returns that value. Without one, reduce returns nil.'),
      retrieval('Why does the initial value of reduce matter? Give examples for sum, product, and counting.', 'The initial value is the identity for the operation: 0 for addition, 1 for multiplication, and an empty hash for counting. It also defines what an empty collection returns. Without an initial value, an empty reduce returns nil, which can break code that expects a number or a hash.'),
      mission([
        'Run the reduce examples and change the initial value to see the effect.',
        'Build a hash of counts from an array of words.',
        'Answer the retrieval prompt from memory.',
        'Solve the line-total problem and test empty arrays.',
        'Boss fight: explain a select-map-reduce pipeline in three sentences without reading the code.'
      ]),
      quiz('Which initial value is correct for a product?', ['0', '1', 'nil', 'an empty array'], 1, 'One is the multiplicative identity. Starting at zero would make every product zero.'),
      note('Boss fight · stage 2', 'You can now shape data instead of merely visiting it. The win condition is explanation: pick one problem, solve it without hints, and narrate why each enumerable method is there. If you cannot name a step’s job, remove or split it.', 'warn'),
      note('Common mistake: forgetting to return the accumulator', 'The reduce block must return the next accumulator. A block ending in `hash[word] += 1` returns the new count, not the hash, so the next iteration receives an integer. Add `hash` as the last line, or use `each_with_object` when mutation is the point.', 'warn'),
      drill([
        'Run a reduce whose block ends in `sum + n`; then add a stray `puts` after it and watch the accumulator change.',
        'Build word counts with reduce, then with each_with_object. Compare which reads better.',
        'Reduce an empty array with and without an initial value; print both results.',
        'Write a select-map-reduce pipeline for total revenue, then split it into named steps and test each one.'
      ]),
      bookMap('section 6.3, including its TDD application, and a stage-two review')
    ],
    checkpoint: checkpoint(
      'Multiply the numbers together with reduce and print the product.',
      'numbers = [2, 3, 4]\n# reduce with a product identity',
      '24',
      ['Use an initial value of 1.', 'The block returns accumulator * number.'],
      'numbers = [2, 3, 4]\nputs numbers.reduce(1) { |product, number| product * number }'
    ),
    problem: 'rm-line-total'
  }
];
