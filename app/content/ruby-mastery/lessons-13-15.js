import { p, code, note, quiz, retrieval, mission, drill, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-13-methods',
    title: 'Methods with intent',
    summary: 'Give a calculation a name, choose the right argument style, and fail at the boundary instead of three calls later.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Methods'],
    objectives: [
      'Define methods with defaults, keyword arguments, and splats.',
      'Use implicit return and early guards.',
      'Validate input where it enters a method.'
    ],
    sections: [
      p('A method gives a name to a calculation and a boundary around it. Good methods have one job, a name that predicts the return value, and a small number of arguments. Ruby is permissive about argument styles, so the design work is choosing the style that makes the call site obvious.'),
      code(String.raw`def greet(name = "friend")
  "Hello, #{name}!"
end

def area(width:, height: 1)
  width * height
end

def total(*numbers)
  numbers.sum
end

def half(number)
  raise ArgumentError, "number required" unless number.is_a?(Numeric)
  number / 2.0
end

puts greet
puts greet("Ada")
puts area(width: 3, height: 4)
p total(1, 2, 3)
puts half(9)`, 'Keyword arguments make a call read like labelled data. A splat collects any number of positional arguments.'),
      p('The last expression is returned automatically. A guard clause can leave early when the input cannot be handled. Raise a specific exception at the boundary, or return a deliberate sentinel when absence is part of the contract. Do not let a nil drift into arithmetic and become a confusing NoMethodError later.'),
      quiz('What does a Ruby method return when it has no explicit return?', ['nil', 'the last expression', 'the first argument', 'true'], 1, 'Ruby returns the value of the last expression evaluated.'),
      retrieval('Why use a keyword argument instead of a positional boolean in a method call such as `publish(true, false)`?', 'A keyword argument names the meaning at the call site: `publish(public: true, notify: false)`. Two bare booleans are easy to swap, and the reader has to look up the method signature. Keywords trade a little verbosity for a call that documents itself.'),
      mission([
        'Call each method with valid input, then break one argument and read the error.',
        'Add a default to area and call it with only width.',
        'Answer the retrieval prompt from memory.',
        'Solve the grade problem and test every boundary.',
        'Write a one-sentence rule for when an input deserves a raise.'
      ]),
      quiz('What does a guard clause do?', ['Repeats the method', 'Leaves early when a condition is already decided', 'Rescues every exception', 'Creates a new object'], 1, 'A guard removes an easy or invalid case before the main path, keeping the main path flat.'),
      note('Common mistake: a positional boolean at the call site', '`publish(true, false)` is impossible to read without opening the method. Two booleans are also easy to swap. Prefer `publish(public: true, notify: false)` so the call documents itself. If a method needs three positional flags, it is usually two methods waiting to happen.', 'warn'),
      drill([
        'Rewrite `greet("Ada", true)` as a keyword call and read both versions aloud.',
        'Call `area(width: 3)` and then `area(3)`; explain the error in one sentence.',
        'Add a guard to `half` for a negative number and choose whether zero is valid.',
        'Write a method with one required and two optional keywords; call it three ways.'
      ]),
      bookMap('sections 5.1–5.2')
    ],
    checkpoint: checkpoint(
      'Write safe_divide so it returns nil when the divisor is zero. Print nil, then 2.5.',
      'def safe_divide(a, b)\n  # return nil for zero, otherwise divide\nend\n\np safe_divide(10, 0)\np safe_divide(10.0, 4)',
      'nil\n2.5',
      ['Check b before dividing.', 'Use a float for the second call so the result is 2.5.'],
      'def safe_divide(a, b)\n  return nil if b.zero?\n  a.to_f / b\nend\n\np safe_divide(10, 0)\np safe_divide(10.0, 4)'
    ),
    problem: 'rm-grade'
  },
  {
    id: 'rm-14-chaining',
    title: 'Method chaining and pipelines',
    summary: 'Make a data transformation read from left to right, and know when a chain has become a puzzle.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Methods', 'Chaining'],
    objectives: [
      'Build a short transformation pipeline.',
      'Use then to name an intermediate value.',
      'Recognise when to extract a method instead of adding another link.'
    ],
    sections: [
      p('Method chaining works because each method returns an object that can receive the next message. A good chain reads like a recipe: split, clean, remove duplicates, sort, join. A bad chain reads like a sentence with too many clauses. The goal is not the shortest chain; it is the clearest data flow.'),
      code(String.raw`raw = " Ruby, rails ,ruby "
tags = raw.split(",")
           .map(&:strip)
           .reject(&:empty?)
           .uniq
           .sort
p tags

summary = tags.then { |list| list.join(" | ") }
puts summary

enriched = tags.tap { |list| puts "count=#{list.length}" }
p enriched`, 'then passes the receiver into the block. tap runs a side effect and returns the receiver unchanged.'),
      p('When a chain needs a comment to explain the middle, name the middle. A local variable or a small method turns hidden intermediate data into something a reader can inspect. That is also where you put a breakpoint or a test. Readable code is not a contest for the fewest lines.'),
      quiz('What does `value.then { |v| v * 2 }` return?', ['The original value', 'The block result', 'nil', 'A new proc'], 1, 'then yields the receiver and returns the block result.'),
      retrieval('How do you decide whether to keep a method chain or split it into named intermediate values?', 'Keep the chain when each step has one obvious job and the whole line reads as a single transformation. Split it when a step needs explanation, when two steps depend on the same intermediate, when you need to inspect or test the middle, or when the chain no longer fits on one screen. Naming the intermediate turns implicit data into a visible idea.'),
      mission([
        'Run the chain and then insert a tap in the middle to inspect the value.',
        'Rewrite the chain with named variables and compare readability.',
        'Answer the retrieval prompt before revealing it.',
        'Solve the tag-cleaning problem and test blank and duplicate tags.',
        'Write one sentence about the cost of an extra link in a chain.'
      ]),
      quiz('Which method is best for observing a value without changing it?', ['then', 'tap', 'map', 'select'], 1, 'tap performs a side effect and returns the receiver unchanged.'),
      note('Common mistake: using tap when you meant then', '`tap` returns the receiver; `then` returns the block result. A chain that needs the transformed value but uses `tap` silently keeps passing the old object. If the next link receives the wrong shape, check which of these two methods is in the middle.', 'warn'),
      drill([
        'Replace `then` with `tap` in the summary line and print the class of the result.',
        'Insert a `tap` before and after `uniq`; predict both counts before running.',
        'Rewrite the chain with three named variables, then shorten it again without losing a step.',
        'Build a five-link chain that cleans a list of email addresses; stop when a step needs a comment.'
      ]),
      bookMap('section 5.3')
    ],
    checkpoint: checkpoint(
      'Split, trim, lowercase, deduplicate, and sort the tags, then print them joined by a comma and a space.',
      'raw = " Ruby, rails, ,Ruby "\n# build the clean tag list and print it',
      'rails, ruby',
      ['Split on commas before trimming.', 'reject(&:empty?) removes the blank tag.'],
      'raw = " Ruby, rails, ,Ruby "\nclean = raw.split(",").map { |tag| tag.strip.downcase }.reject(&:empty?).uniq.sort\nputs clean.join(", ")'
    ),
    problem: 'rm-clean-tags'
  },
  {
    id: 'rm-15-blocks',
    title: 'Blocks and yield',
    summary: 'Pass behaviour into a method, let the caller decide what happens, and use block_given? to keep an API honest.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Blocks', 'Methods'],
    objectives: [
      'Write a method that yields to a block.',
      'Use block_given? for an optional block.',
      'Explain why each and map are block-based APIs.'
    ],
    sections: [
      p('A block is a chunk of code passed to a method. The method decides when to run it. That division of labour is the heart of Ruby style: the method owns the structure, and the caller owns the action. each, map, select, and reduce are all built on this idea.'),
      code(String.raw`def twice
  yield
  yield
end

twice { puts "again" }

def with_total(items)
  total = items.sum
  yield total if block_given?
  total
end

result = with_total([2, 3, 5]) { |total| puts "total=#{total}" }
p result`, 'yield runs the block. block_given? tells the method whether the caller supplied one.'),
      p('A block can take parameters. The method sends values to the block with yield, and the block names them between vertical bars. This is how iteration feels like a language feature even though it is just a method call. When you write your own yield-based method, document what the block receives.'),
      quiz('What does yield do inside a method?', ['Defines a new method', 'Runs the block supplied by the caller', 'Returns from the method', 'Creates a new array'], 1, 'yield transfers control to the block, then returns to the method with the block result.'),
      retrieval('Explain the division of responsibility between a method that yields and the block it receives. Use `each` as an example.', 'The method owns the traversal and decides when to yield each element. The block owns what to do with each element. In `each`, the array method walks the collection and yields one item at a time; the caller’s block prints, accumulates, or performs a side effect. The method returns the original collection, not the block results.'),
      mission([
        'Run the twice example, then make the block print something different each time.',
        'Remove the block from with_total and predict the result.',
        'Answer the retrieval prompt without notes.',
        'Solve the batching problem and test a final partial group.',
        'Write one sentence about what a block should not need to know.'
      ]),
      quiz('What does block_given? return?', ['The block object', 'true when a block was supplied', 'The number of block arguments', 'nil always'], 1, 'block_given? returns a boolean, which lets a method make the block optional.'),
      note('Common mistake: yielding when no block was given', 'A bare `yield` with no block raises `LocalJumpError`. If the block is optional, guard the yield with `block_given?` and define what the method returns without one. If the block is required, say so in the method name or documentation and let the error be immediate.', 'warn'),
      drill([
        'Call `twice` without a block, read the error, then add `return "no block" unless block_given?`.',
        'Write `each_with_index` yourself using `each` and `yield(item, index)`.',
        'Change `with_total` to yield the count as a second block argument.',
        'Write a method that yields only when the block returns truthy; decide what it returns when the block says stop.'
      ]),
      bookMap('section 5.4, including yield')
    ],
    checkpoint: checkpoint(
      'Write three_times so it yields to the caller three times. Use it to print ruby on three lines.',
      'def three_times\n  # yield three times\nend\n\nthree_times { puts "ruby" }',
      'ruby\nruby\nruby',
      ['3.times runs a block three times.', 'Inside three_times, yield once per iteration.'],
      'def three_times\n  3.times { yield }\nend\n\nthree_times { puts "ruby" }'
    ),
    problem: 'rm-batch-items'
  }
];
