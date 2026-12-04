import { p, code, note, quiz, retrieval, drill, mission, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-04-strings',
    title: 'Strings are objects',
    summary: 'Interpolate, quote, inspect, and transform text without guessing what Ruby will do.',
    level: 'beginner', minutes: 80, language: 'ruby', tags: ['Ruby', 'Strings'],
    objectives: [
      'Choose single or double quotes deliberately.',
      'Use interpolation and common string methods.',
      'Predict when a method returns a new string.'
    ],
    sections: [
      p('A string is not a special container; it is an object with methods. Quotes decide how Ruby reads the literal, and methods decide what you can ask the resulting object to do. The fastest way to stop guessing is to run a tiny example and inspect the result.'),
      code(String.raw`name = "Ada"
puts "Hello, #{name}"
puts 'Hello, #{name}'

word = "  Ruby  "
puts word.strip.upcase
puts word.length
puts word.reverse`, 'Double quotes interpolate; single quotes are literal. strip returns a cleaned copy; it does not change word.'),
      p('Many methods come in pairs. upcase returns a new string, while upcase! changes the receiver when it can. The bang is a warning, not magic: read the method contract. Prefer the non-mutating version until you have a reason to change an object in place.'),
      quiz('What does single-quoted Hello, #{name} print when name is Ada?', ['Hello, Ada', 'Hello, #{name}', 'An error', 'Ada'], 1, 'Single quotes do not interpolate. The characters are printed literally.'),
      retrieval('Explain the difference between `upcase` and `upcase!`, and give one reason to prefer each.', '`upcase` returns a new uppercase string and leaves the receiver unchanged, which is safer when other code still needs the original. `upcase!` mutates the receiver in place and returns nil when no change was needed; use it when the mutation is the point and the object is not shared.'),
      code(String.raw`phrase = "  Ruby makes hard ideas simple  "
p phrase.strip.split
p phrase.include?("hard")
p phrase.strip.split.map(&:capitalize).join(" ")`, 'Each line returns a new value. The original phrase still has its spaces and lowercase words.'),
      note('Common mistake: expecting a non-bang method to mutate', '`strip`, `upcase`, `gsub`, and `split` return new objects. If you ignore the return value, it looks as though nothing happened. Use the result, or use the bang version when mutation is genuinely what you want. A method name is a contract, not a hint.', 'warn'),
      drill([
        'Print the original phrase after every transformation and point to the line where a new object was created.',
        'Rewrite the capitalized sentence without `map`, then explain which version is easier to read.',
        'Find a string where `strip` changes the value and one where it returns an equal string.'
      ]),
      mission([
        'Run the example, then print the original word after strip to prove it was not changed.',
        'Try interpolation inside single quotes and explain the result.',
        'Answer the retrieval prompt from memory.',
        'Solve the linked problem and test a value that already contains punctuation.',
        'Write a two-line summary of when text is data and when it is display.'
      ]),
      quiz('Which method removes whitespace from both ends of a string?', ['chomp', 'strip', 'trim', 'clean'], 1, 'strip removes leading and trailing whitespace. chomp removes a trailing record separator such as a newline.'),
      note('Inspect, do not assume', 'When the display and the value differ, p is the honest window. A quoted string and a bare string look different for a reason. Run it, then explain the difference in one sentence.', 'note'),
      bookMap('sections 2.1–2.2')
    ],
    checkpoint: checkpoint(
      'Print RUBY in uppercase, then the reverse of the same word.',
      'word = "Ruby"\n# print uppercase, then the reverse',
      'RUBY\nybuR',
      ['upcase and reverse both return new strings.', 'Use two puts calls.'],
      'word = "Ruby"\nputs word.upcase\nputs word.reverse'
    ),
    problem: 'rm-shout'
  },
  {
    id: 'rm-05-truth',
    title: 'Printing, truth, and control flow',
    summary: 'Choose the right output method, then make Ruby choose a branch using its very small definition of false.',
    level: 'beginner', minutes: 80, language: 'ruby', tags: ['Ruby', 'Booleans', 'Control flow'],
    objectives: [
      'Choose puts, print, or p for a purpose.',
      'Apply Ruby’s truthiness rule.',
      'Use if, unless, and guard clauses without extra nesting.'
    ],
    sections: [
      p('Output and logic are separate skills. puts is for a person reading a line, print avoids the newline, and p is for inspecting a value. Logic is separate again: Ruby treats only nil and false as falsey. Zero, the empty string, and an empty array are all true.'),
      code(String.raw`puts "puts adds a newline"
print "print stays on "
print "the same line\n"
p "p keeps the quotes"

score = 72
if score >= 60
  puts "pass"
else
  puts "retry"
end

puts "zero is truthy" if 0`, 'The final line runs because 0 is truthy in Ruby.'),
      p('A guard clause removes the easy case before the main path. It keeps the happy path flat and makes the rule visible. Use unless when the condition is naturally negative, and avoid stacking negations that force the reader to decode the sentence.'),
      quiz('Which values are falsey in Ruby?', ['0 and the empty string', 'nil and false', 'false and 0', 'nil and the empty array'], 1, 'Only nil and false are falsey. Everything else, including empty collections and zero, is truthy.'),
      retrieval('What are the two falsey values in Ruby, and why does that make `if 0` surprising to programmers coming from other languages?', 'Only `nil` and `false` are falsey. In many languages 0 is false, so `if 0` feels wrong at first; in Ruby it is true, so the branch runs. The rule is small and consistent, which is why it is worth memorising.'),
      code(String.raw`[0, "", [], nil, false].each do |value|
  puts "#{value.inspect} => #{!!value}"
end`, 'inspect makes the value visible; !! converts truthiness into an explicit boolean.'),
      note('Common mistake: using and/or for a value-producing condition', '`and` and `or` have very low precedence, so `result = ready and valid` assigns `ready` to result and then evaluates `valid` separately. Use `&&` and `||` for expressions, and reserve the word forms for control flow. When in doubt, add parentheses or split the line.', 'warn'),
      drill([
        'Predict the truthiness of every value in the array before running the example.',
        'Rewrite `if !user` as `unless user`, then as a guard clause.',
        'Write two conditions that differ only in precedence and explain the result of each.'
      ]),
      mission([
        'Run the output example and mark which lines end with a newline.',
        'Change score to 59 and predict both branches before running.',
        'Answer the retrieval prompt without looking.',
        'Solve the linked problem and test the exact age boundary.',
        'Explain why a guard clause is easier to read than nested ifs.'
      ]),
      quiz('What does !!\"false\" return?', ['false', 'true', 'nil', 'an error'], 1, 'The string "false" is truthy; ! turns it into false, and the second ! turns it back into true.'),
      note('Write the rule before the branch', 'A condition is easier to trust when you can name it. If the expression is longer than a short phrase, extract a predicate such as adult? or member?. The branch then reads like the policy.', 'note'),
      bookMap('sections 2.3–2.4')
    ],
    checkpoint: checkpoint(
      'Set score to 72. Print pass when the score is at least 60, otherwise print retry.',
      'score = 72\n# choose the branch',
      'pass',
      ['Use an if/else with score >= 60.', 'Only one branch should print.'],
      'score = 72\nif score >= 60\n  puts "pass"\nelse\n  puts "retry"\nend'
    ),
    problem: 'rm-club-entry'
  },
  {
    id: 'rm-06-string-iteration',
    title: 'String methods and iteration',
    summary: 'Read method names as contracts, walk a string one character at a time, and build a palindrome detector.',
    level: 'beginner', minutes: 80, language: 'ruby', tags: ['Ruby', 'Strings', 'Iteration'],
    objectives: [
      'Use predicate and bang method names correctly.',
      'Iterate over characters with each_char.',
      'Combine normalization and comparison into a small method.'
    ],
    sections: [
      p('Ruby method names carry grammar. A question mark means the method answers a yes/no question; a bang signals a more dangerous or mutating variant; no punctuation usually means a normal transformation. That convention is not enforced by the parser, but good Ruby follows it because it lets the call site read like a sentence.'),
      code(String.raw`word = "level"
puts word.include?("eve")
puts word.start_with?("lev")
puts word.chars.join("-")

word.each_char do |character|
  print character.upcase
end
puts`, 'each_char hands you one character at a time. chars returns an array when you need array methods.'),
      p('A palindrome is a useful small program because it combines several habits: normalize the input, define the comparison, and test the boundary. Remove case and non-letters first, then compare the normalized string with its reverse. The method is short because each step has one job.'),
      quiz('Which call changes the receiver in place?', ['word.upcase', 'word.upcase!', 'word.include?("x")', 'word.chars'], 1, 'The bang version may mutate the receiver. The others return a new value or a boolean.'),
      retrieval('Why can a method named `valid?` be easier to use than a method named `check`? What does the question mark promise?', 'The question mark promises a boolean answer, so the call site reads as a condition: `if valid?`. `check` could return a boolean, a string, or nothing. The name is part of the interface; consistency reduces the amount of code a reader must hold in working memory.'),
      code(String.raw`word = "café"
p word.length
p word.bytesize
p word.chars
p word.each_char.to_a`, 'length counts characters; bytesize counts UTF-8 bytes. chars and each_char.to_a both give you characters, but one is eager and one is an enumerator.'),
      note('Common mistake: assuming one byte is one character', 'A UTF-8 character can use several bytes. Indexing a string gives you a byte, while `chars` gives you characters. For ASCII the difference is invisible, which is exactly why it surprises you later. Choose `each_char` or `chars` when the unit is a character.', 'warn'),
      drill([
        'Add an emoji to the word and compare `length`, `bytesize`, and the number of characters.',
        'Rewrite the uppercase walk with `chars.map` and join the result.',
        'Write a method that returns the middle character of an odd-length string.'
      ]),
      mission([
        'Run the character walk and then replace each_char with chars.map.',
        'Predict what include? returns before running it.',
        'Answer the retrieval prompt from memory.',
        'Solve the linked palindrome problem and test an empty string.',
        'Write a one-sentence rule for when you reach for chars instead of each_char.'
      ]),
      quiz('What does each_char return?', ['An array of characters', 'The original string', 'nil', 'A boolean'], 1, 'Like each, each_char returns the receiver after yielding each character.'),
      note('A method is a promise', 'The name should predict the return value. If a method sometimes returns a string and sometimes returns nil for the same kind of input, the caller has to remember a hidden story. Make the story explicit in the name or the documentation.', 'note'),
      bookMap('sections 2.5–2.6')
    ],
    checkpoint: checkpoint(
      'Write a predicate that ignores case and punctuation, then print true for the phrase Never odd or even.',
      'def palindrome?(text)\n  # normalize and compare\nend\n\nputs palindrome?("Never odd or even")',
      'true',
      ['downcase the text, remove characters that are not letters or digits, then compare with reverse.', 'A predicate method can end with a question mark in Ruby.'],
      'def palindrome?(text)\n  clean = text.downcase.gsub(/[^a-z0-9]/, "")\n  clean == clean.reverse\nend\n\nputs palindrome?("Never odd or even")'
    ),
    problem: 'rm-palindrome'
  }
];
