import { p, code, note, quiz, retrieval, drill, mission, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-07-arrays',
    title: 'Arrays: split, index, slice',
    summary: 'Turn text into an ordered list, address positions from both ends, and take exactly the slice you mean.',
    level: 'beginner', minutes: 80, language: 'ruby', tags: ['Ruby', 'Arrays'],
    objectives: [
      'Split a string into an array of words.',
      'Use positive and negative indexes.',
      'Read a slice with a start and a length.'
    ],
    sections: [
      p('An array is an ordered collection with an index for every position. Ruby indexes from zero, and negative indexes count backward from the end. That one rule explains first, last, and most of the surprising answers you will meet while learning.'),
      code(String.raw`words = "ruby makes hard ideas simple".split
p words
puts words[0]
puts words[-1]
p words[1, 2]
p words[1..3]
puts words.first
puts words.last`, 'split without an argument splits on whitespace. A comma slice takes a start and a length; a range uses two endpoints.'),
      p('A slice is a new array; it does not remove anything from the original. That distinction matters when you build a pipeline: words[1, 2] is data you can pass onward, while words still holds the whole sentence. Prefer named variables when a slice represents a meaningful part of the input.'),
      quiz('What is ["a", "b", "c"][-1]?', ['"a"', '"b"', '"c"', 'nil'], 2, 'A negative index counts from the end, so -1 is the last element.'),
      retrieval('Explain the difference between `words[1]`, `words[1, 2]`, and `words[1..2]` without running them.', '`words[1]` returns the single element at index 1. `words[1, 2]` starts at index 1 and takes two elements. `words[1..2]` is a range and includes both endpoints, also returning two elements here. The comma form uses a length; the range form uses an ending index.'),
      code(String.raw`words = %w[alpha beta gamma delta]
p words[1..2]
p words[-2, 2]
words[1, 2] = ["B", "C"]
p words`, 'A range uses two endpoints; a comma slice uses a start and a length. Slice assignment can replace a middle section.'),
      note('Common mistake: reading a length as an ending index', '`words[1, 2]` starts at 1 and takes two elements. `words[1..2]` starts at 1 and ends at 2, also two elements here. Change the numbers and the two forms diverge. Say “start and length” or “start and end” out loud before you type.', 'warn'),
      drill([
        'Take three different slices of the same array and label each as index, length, or range.',
        'Replace the middle two words with one word using slice assignment.',
        'Try an out-of-range index and explain why nil is a value, not an empty string.'
      ]),
      mission([
        'Split a sentence into words and print the first, last, and middle slice.',
        'Try a start outside the array and explain the result.',
        'Answer the retrieval prompt before revealing it.',
        'Solve the linked slice problem and test a zero length.',
        'Write one rule for choosing an index, a length, or a range.'
      ]),
      quiz('What does words[10] return when the array has four elements?', ['An error', 'nil', 'the last element', 'an empty array'], 1, 'Out-of-range indexes return nil. You can choose a default or guard the access when nil would be a bug.'),
      bookMap('sections 3.1–3.3')
    ],
    checkpoint: checkpoint(
      'Split the sentence into words, then print the second word, the last word, and the first two words joined by a space.',
      'words = "one two three".split\n# print second, last, and first two',
      'two\nthree\none two',
      ['Remember that indexes start at zero.', 'slice(0, 2) returns the first two words.'],
      'words = "one two three".split\nputs words[1]\nputs words[-1]\nputs words[0, 2].join(" ")'
    ),
    problem: 'rm-word-slice'
  },
  {
    id: 'rm-08-array-toolbox',
    title: 'Sort, push, pop, join',
    summary: 'Use the array methods that replace most hand-written loops, and learn which ones change the receiver.',
    level: 'beginner', minutes: 80, language: 'ruby', tags: ['Ruby', 'Arrays', 'Sorting'],
    objectives: [
      'Sort and reverse a list.',
      'Use push, pop, shift, and unshift correctly.',
      'Join an array into display text.'
    ],
    sections: [
      p('Arrays ship with a toolbox. sort orders comparable values, sort_by orders by a computed key, reverse flips the order, and join turns a list into text. Learn the return value of each method: some mutate, some return a new array, and some return the removed element.'),
      code(String.raw`scores = [72, 95, 88]
puts scores.sort.join(", ")
puts scores.sort.reverse.join(", ")

stack = ["first", "second"]
stack.push("third")
puts stack.pop
puts stack.join(" | ")

words = ["ruby", "rails", "ruby"]
p words.uniq
p words.compact`, 'pop removes and returns the last element. uniq and compact return new arrays.'),
      p('sort_by is usually clearer than sort when the ordering key is not the value itself. For a leaderboard, sort by negative score to put the highest first, then by name for stable ties. The block tells the whole story, and the original collection stays unchanged.'),
      quiz('What does pop return?', ['The whole array', 'The first element', 'The removed last element', 'nil always'], 2, 'pop removes the last element and returns it. shift does the same at the front.'),
      retrieval('When would you use `sort_by` instead of `sort`, and what does the block need to return?', 'Use `sort_by` when the ordering depends on a property or a computed key. The block returns the key to sort by; Ruby compares those keys. Returning an array such as `[-score, name]` gives you a primary and a tie-breaker ordering.'),
      code(String.raw`scores = [72, 95, 88]
p scores.sort
p scores
scores.sort!
p scores`, 'sort returns a new array; sort! changes the receiver. Print the original after each call to see the difference.'),
      note('Common mistake: sorting in the wrong direction by accident', 'Ruby sorts ascending by default. For a leaderboard, `sort.reverse` is easy to read; `sort_by { |row| -row.score }` is better when the key is computed. Do not negate a string to reverse it; return an array of keys or use a comparison that states the rule.', 'warn'),
      drill([
        'Sort the scores ascending and descending, then print the original after each version.',
        'Sort words by length, then alphabetically for ties.',
        'Use `push`, `pop`, and `join` to turn an array into a sentence.'
      ]),
      mission([
        'Run the array toolbox and print the array after each mutating call.',
        'Sort a list twice: once by value and once by length.',
        'Answer the retrieval prompt from memory.',
        'Solve the leaderboard problem and test a tie.',
        'Write one sentence about why mutating and non-mutating methods need different names in your head.'
      ]),
      quiz('Which method adds an element to the end of an array?', ['push', 'pop', 'shift', 'join'], 0, 'push appends one or more elements. The shovel operator << does the same job.'),
      note('Prefer a key to a clever comparison', 'A sort block full of branches is hard to debug. Return a simple key and let Ruby compare it. If one key is not enough, return an array of keys in priority order.', 'note'),
      bookMap('section 3.4')
    ],
    checkpoint: checkpoint(
      'Sort the scores from highest to lowest and print them separated by a comma and a space.',
      'scores = [72, 95, 88]\n# sort, reverse, join',
      '95, 88, 72',
      ['sort ascending, then reverse.', 'join takes the separator as an argument.'],
      'scores = [72, 95, 88]\nputs scores.sort.reverse.join(", ")'
    ),
    problem: 'rm-leaderboard'
  },
  {
    id: 'rm-09-array-iteration',
    title: 'Array iteration and the first boss fight',
    summary: 'Replace index bookkeeping with each, map, select, and reduce, then combine them into a readable pipeline.',
    level: 'beginner', minutes: 80, language: 'ruby', tags: ['Ruby', 'Arrays', 'Enumerable', 'Boss fight'],
    objectives: [
      'Choose each, map, select, or reduce by intent.',
      'Explain what each returns.',
      'Read a short enumerable chain aloud.'
    ],
    sections: [
      p('Most loops are one of four ideas: visit every item, transform every item, keep some items, or fold the list into one value. Ruby gives each idea a name. When you can name the shape of the work, the loop almost writes itself and the reader does not have to track an index.'),
      code(String.raw`numbers = [1, 2, 3, 4, 5, 6]
puts numbers.map { |n| n * n }.inspect
puts numbers.select(&:even?).inspect
puts numbers.reduce(0) { |sum, n| sum + n }

numbers.each_with_index do |number, index|
  puts "#{index + 1}: #{number}"
end`, 'map transforms, select keeps, reduce folds. each_with_index adds position when the position is part of the answer.'),
      p('A chain is readable when each step has one job: keep the valid items, transform them, then total them. If a chain becomes a puzzle, name an intermediate value. Readable Ruby is not about writing the shortest line; it is about making the data flow obvious.'),
      quiz('What does each return?', ['A new array of block results', 'The original collection', 'nil', 'The last block value'], 1, 'each returns its receiver. Use map when you need the transformed array.'),
      retrieval('Explain the difference between map, select, and reduce using a sentence for each. Include what the block receives and what the method returns.', '`map` transforms every item and returns a new array of block results. `select` keeps items whose block result is truthy and returns a new array. `reduce` carries an accumulator through the collection and returns the final accumulator, such as a sum.'),
      code(String.raw`numbers = [1, 2, 3, 4]
squares_of_evens = numbers.each_with_object([]) do |number, result|
  result << number * number if number.even?
end
p squares_of_evens
p numbers.sum`, 'each_with_object carries an explicit result container. sum is the short form when the operation is addition.'),
      note('Common mistake: using each when you wanted the results', '`each` returns the original collection. If you build an array inside the block and forget to return it, the chain continues with the input, not the output. Use `map` for transformation, `select` for filtering, and `each_with_object` when you need a different container.', 'warn'),
      drill([
        'Rewrite the squares-of-evens example with `select` and `map`, then compare the two versions.',
        'Print the running total after each number with `each`.',
        'Explain why `numbers.each { |n| n * 2 }` does not change numbers.'
      ]),
      mission([
        'Run the four operations and change the numbers.',
        'Rewrite the reduce as a sum and explain why the initial value matters.',
        'Answer the retrieval prompt before revealing the answer.',
        'Solve the numbered-list problem twice: once with each_with_index, once with map.with_index.',
        'Complete the boss fight: explain the whole chain out loud without reading the code.'
      ]),
      quiz('Which method keeps only the values that satisfy a condition?', ['map', 'select', 'reduce', 'each_with_index'], 1, 'select returns the items for which the block is truthy.'),
      note('Boss fight · stage 1', 'You now have the core vocabulary: values, strings, arrays, iterations, conditions, methods, and a web boundary. Before moving on, solve one problem without hints and explain your solution in three sentences. That explanation is the real checkpoint.', 'warn'),
      bookMap('section 3.5 and a stage-one review')
    ],
    checkpoint: checkpoint(
      'Print the running total after each number in [2, 4, 6]. Put each total on its own line.',
      'numbers = [2, 4, 6]\ntotal = 0\n# add each number and print the new total',
      '2\n6\n12',
      ['Keep total outside the block.', 'Add first, then puts inside the block.'],
      'numbers = [2, 4, 6]\ntotal = 0\nnumbers.each do |number|\n  total += number\n  puts total\nend'
    ),
    problem: 'rm-numbered-list'
  }
];
