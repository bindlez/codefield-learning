import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    id: 'rm-introduction',
    title: 'Self-introduction',
    statement: 'Return a sentence in the form "Hello, Ada. You are learning Ruby." Trim the name and use "friend" when it is blank.',
    difficulty: 'Easy',
    functionName: 'introduction',
    params: [{ name: 'name', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Strings', 'Methods'],
    language: 'ruby',
    examples: [{ input: 'name = "Ada"', output: '"Hello, Ada. You are learning Ruby."' }],
    hints: ['Strip the input before testing whether it is empty.', 'Interpolation is shorter than concatenation here.'],
    starter: `def introduction(name)\n  # Return the greeting, using "friend" for a blank name.\nend`,
    solution: `def introduction(name)\n  clean = name.to_s.strip\n  clean = "friend" if clean.empty?\n  "Hello, #{clean}. You are learning Ruby."\nend`,
    tests: [
      { args: ['Ada'], expected: 'Hello, Ada. You are learning Ruby.' },
      { args: ['  Grace '], expected: 'Hello, Grace. You are learning Ruby.' },
      { args: [''], expected: 'Hello, friend. You are learning Ruby.' }
    ]
  }),
  authoredProblem({
    id: 'rm-command-greeting',
    title: 'Command-line greeting',
    statement: 'Return "Hello, world!" when name is empty, otherwise return "Hello, name!".',
    difficulty: 'Easy',
    functionName: 'command_greeting',
    params: [{ name: 'name', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Strings', 'Command line'],
    language: 'ruby',
    examples: [{ input: 'name = "Ada"', output: '"Hello, Ada!"' }],
    hints: ['A default value or an if/else both work.', 'The empty string is still an object, so compare it with empty?.'],
    starter: `def command_greeting(name)\n  # Handle the blank name before interpolating.\nend`,
    solution: `def command_greeting(name)\n  name = name.to_s.strip\n  return "Hello, world!" if name.empty?\n  "Hello, #{name}!"\nend`,
    tests: [
      { args: ['Ada'], expected: 'Hello, Ada!' },
      { args: [''], expected: 'Hello, world!' },
      { args: ['  Ruby '], expected: 'Hello, Ruby!' }
    ]
  }),
  authoredProblem({
    id: 'rm-query-value',
    title: 'Read a query parameter',
    statement: 'Given a query string such as "name=Ada&lang=ruby" and a key, return the matching value. Return "missing" when the key is absent or has no value.',
    difficulty: 'Easy',
    functionName: 'query_value',
    params: [{ name: 'query', type: 'string' }, { name: 'key', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Strings', 'Web'],
    language: 'ruby',
    examples: [{ input: 'query = "name=Ada&lang=ruby", key = "lang"', output: '"ruby"' }],
    hints: ['Split the query on &, then split each pair on the first = only.', 'Use split("=", 2) so a value may contain an equals sign.'],
    starter: `def query_value(query, key)\n  # Return the first matching value, or "missing".\nend`,
    solution: `def query_value(query, key)\n  query.to_s.split("&").each do |pair|\n    name, value = pair.split("=", 2)\n    return value if name == key && !value.to_s.empty?\n  end\n  "missing"\nend`,
    tests: [
      { args: ['name=Ada&lang=ruby', 'lang'], expected: 'ruby' },
      { args: ['name=Ada', 'lang'], expected: 'missing' },
      { args: ['token=a=b', 'token'], expected: 'a=b' }
    ]
  }),
  authoredProblem({
    id: 'rm-shout',
    title: 'Shout it',
    statement: 'Trim a phrase, convert it to uppercase, and add exactly one exclamation mark.',
    difficulty: 'Easy',
    functionName: 'shout',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Strings'],
    language: 'ruby',
    examples: [{ input: 'text = "  ready "', output: '"READY!"' }],
    hints: ['String methods can be chained.', 'Remove an existing exclamation mark before adding one if you want the result to be stable.'],
    starter: `def shout(text)\n  # Normalize the phrase, then make it loud.\nend`,
    solution: `def shout(text)\n  text.to_s.strip.sub(/!+$/, "").upcase + "!"\nend`,
    tests: [
      { args: ['  ready '], expected: 'READY!' },
      { args: ['Already!'], expected: 'ALREADY!' },
      { args: [''], expected: '!' }
    ]
  }),
  authoredProblem({
    id: 'rm-club-entry',
    title: 'Club entry',
    statement: 'Return "welcome" when age is at least 18 and member is true. Return "join first" when age is at least 18 but member is false. Otherwise return "too young".',
    difficulty: 'Easy',
    functionName: 'entry_status',
    params: [{ name: 'age', type: 'integer' }, { name: 'member', type: 'boolean' }],
    returns: { type: 'string' },
    tags: ['Control flow', 'Booleans'],
    language: 'ruby',
    examples: [{ input: 'age = 20, member = true', output: '"welcome"' }],
    hints: ['Check the age boundary first.', 'Use && for the two conditions that must both be true.'],
    starter: `def entry_status(age, member)\n  # Return the three possible outcomes.\nend`,
    solution: `def entry_status(age, member)\n  return "too young" if age < 18\n  member ? "welcome" : "join first"\nend`,
    tests: [
      { args: [20, true], expected: 'welcome' },
      { args: [18, false], expected: 'join first' },
      { args: [17, true], expected: 'too young' }
    ]
  }),
  authoredProblem({
    id: 'rm-palindrome',
    title: 'Palindrome detector',
    statement: 'Return true when a phrase reads the same forward and backward, ignoring case and characters that are not letters or digits.',
    difficulty: 'Easy',
    functionName: 'palindrome',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'boolean' },
    tags: ['Strings', 'Regular expressions'],
    language: 'ruby',
    examples: [{ input: 'text = "A man, a plan, a canal: Panama"', output: 'true' }],
    hints: ['Normalize once, then compare the string with its reverse.', 'gsub can remove everything that is not a letter or digit.'],
    starter: `def palindrome(text)\n  # Normalize, then compare.\nend`,
    solution: `def palindrome(text)\n  clean = text.to_s.downcase.gsub(/[^a-z0-9]/, "")\n  clean == clean.reverse\nend`,
    tests: [
      { args: ['A man, a plan, a canal: Panama'], expected: true },
      { args: ['Ruby'], expected: false },
      { args: ['Was it a car or a cat I saw?'], expected: true }
    ]
  }),
  authoredProblem({
    id: 'rm-word-slice',
    title: 'Slice a list of words',
    statement: 'Return length words starting at start. Return an empty array when the start is outside the list or length is zero.',
    difficulty: 'Easy',
    functionName: 'word_slice',
    params: [{ name: 'words', type: 'string[]' }, { name: 'start', type: 'integer' }, { name: 'length', type: 'integer' }],
    returns: { type: 'string[]' },
    tags: ['Arrays', 'Slices'],
    language: 'ruby',
    examples: [{ input: 'words = ["a", "b", "c", "d"], start = 1, length = 2', output: '["b", "c"]' }],
    hints: ['Array#slice accepts a start and a length.', 'Guard a negative start or a zero length if the slice would surprise you.'],
    starter: `def word_slice(words, start, length)\n  # Return the requested slice, safely.\nend`,
    solution: `def word_slice(words, start, length)\n  return [] if length <= 0 || start < 0 || start >= words.length\n  words.slice(start, length) || []\nend`,
    tests: [
      { args: [['a', 'b', 'c', 'd'], 1, 2], expected: ['b', 'c'] },
      { args: [['a', 'b'], 4, 2], expected: [] },
      { args: [['a', 'b'], 0, 0], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-leaderboard',
    title: 'Leaderboard',
    statement: 'Pair each name with its score, then return the names sorted by score from highest to lowest. Break ties alphabetically.',
    difficulty: 'Medium',
    functionName: 'leaderboard',
    params: [{ name: 'names', type: 'string[]' }, { name: 'scores', type: 'integer[]' }],
    returns: { type: 'string[]' },
    tags: ['Arrays', 'Sorting'],
    language: 'ruby',
    examples: [{ input: 'names = ["Ada", "Grace", "Linus"], scores = [90, 95, 90]', output: '["Grace", "Ada", "Linus"]' }],
    hints: ['zip pairs the two arrays by position.', 'sort_by can return an array of keys: [-score, name].'],
    starter: `def leaderboard(names, scores)\n  # Combine, order, then return only the names.\nend`,
    solution: `def leaderboard(names, scores)\n  names.zip(scores)\n       .sort_by { |name, score| [-score, name] }\n       .map(&:first)\nend`,
    tests: [
      { args: [['Ada', 'Grace', 'Linus'], [90, 95, 90]], expected: ['Grace', 'Ada', 'Linus'] },
      { args: [['zoe', 'Amy'], [10, 10]], expected: ['Amy', 'zoe'] },
      { args: [[], []], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-numbered-list',
    title: 'Numbered list',
    statement: 'Return each word prefixed with its one-based position, for example ["1. ruby", "2. rails"].',
    difficulty: 'Easy',
    functionName: 'numbered_list',
    params: [{ name: 'words', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Arrays', 'Iteration'],
    language: 'ruby',
    examples: [{ input: 'words = ["ruby", "rails"]', output: '["1. ruby", "2. rails"]' }],
    hints: ['each_with_index gives you the item and its zero-based position.', 'map transforms each pair into a string.'],
    starter: `def numbered_list(words)\n  # Build the numbered strings.\nend`,
    solution: `def numbered_list(words)\n  words.each_with_index.map { |word, index| "#{index + 1}. #{word}" }\nend`,
    tests: [
      { args: [['ruby', 'rails']], expected: ['1. ruby', '2. rails'] },
      { args: [[]], expected: [] },
      { args: [['one']], expected: ['1. one'] }
    ]
  })
];