// Book Lab definitions. Each lab is inserted into its mission as an editable
// mini-editor with a hidden reference solution. The prose and tasks are
// original; the topics follow the chapter arc of Learn Enough Ruby.
//
// The companion code listings for the book are MIT licensed by Michael Hartl.
// These labs are independent exercises, not reproductions of the book text.

export const labsByLesson = {
  'rm-01-repl': {
    title: 'Book Lab · Speak Ruby',
    task: 'Print 12, then the integer quotient 7 / 2, then the float quotient 7.0 / 2. Three lines, in that order.',
    starter: `# Print the three values.\n`,
    expected: '12\n3\n3.5',
    hints: ['Use three puts calls.', 'The decimal point changes the division.'],
    solution: `puts 7 + 5\nputs 7 / 2\nputs 7.0 / 2\n`,
    loot: 'The receiver decides the operation: `7 / 2` is integer division, while `7.0 / 2` is float division.'
  },
  'rm-02-files': {
    title: 'Book Lab · The fallback argument',
    task: 'Set args to an empty array, choose "world" when the first argument is missing, and print Hello, world!.',
    starter: `args = []\n# The first argument is nil. Choose a fallback and print.\n`,
    expected: 'Hello, world!',
    hints: ['`args.first` is nil.', 'Use `||` to choose the fallback.'],
    solution: `args = []\nname = args.first || "world"\nputs "Hello, #{name}!"\n`,
    loot: '`ARGV.first || "default"` is the smallest useful command-line contract: accept an argument, but never crash when it is absent.'
  },
  'rm-03-first-web': {
    title: 'Book Lab · Build a Rack response',
    task: 'Create a response with status 201, a content-type header, and the body "Created". Print the status, then the first body string.',
    starter: `response = [201, { "content-type" => "text/plain" }, ["Created"]]\n# Print the status and the first body value.\n`,
    expected: '201\nCreated',
    hints: ['The status is index 0.', 'The body is an array; take its first element.'],
    solution: `response = [201, { "content-type" => "text/plain" }, ["Created"]]\nputs response[0]\nputs response[2].first\n`,
    loot: 'A Rack response is a triple: status, headers, body. Sinatra is a pleasant layer over that contract.'
  },
  'rm-04-strings': {
    title: 'Book Lab · Interpolate a sentence',
    task: 'Set city to "New York" and state to "NY". Print I live in New York, NY. Use interpolation.',
    starter: `city = "New York"\nstate = "NY"\n# Print the sentence with double-quoted interpolation.\n`,
    expected: 'I live in New York, NY.',
    hints: ['Double quotes interpolate.', 'Put the comma after the city.'],
    solution: `city = "New York"\nstate = "NY"\nputs "I live in #{city}, #{state}."\n`,
    loot: 'Interpolation is not concatenation with nicer syntax: Ruby calls `to_s` on each expression, which keeps the sentence readable.'
  },
  'rm-05-truth': {
    title: 'Book Lab · The truthiness trap',
    task: 'Print "zero is truthy" when 0 is truthy, and print "nil is falsey" when nil is falsey. The output must be exactly two lines.',
    starter: `# Use two guard clauses.\n`,
    expected: 'zero is truthy\nnil is falsey',
    hints: ['In Ruby, only nil and false are falsey.', '`puts "..." if 0` is enough.'],
    solution: `puts "zero is truthy" if 0\nputs "nil is falsey" unless nil\n`,
    loot: 'Ruby has exactly two falsey values: `nil` and `false`. Zero and the empty string are true, which makes guard clauses dependable.'
  },
  'rm-06-string-iteration': {
    title: 'Book Lab · Count the vowels',
    task: 'Count the vowels in "Racecar" by walking its characters. Print just the number.',
    starter: `word = "Racecar"\ncount = 0\n# Walk each character and count a, e, i, o, u.\n`,
    expected: '3',
    hints: ['Use `each_char`.', 'Compare `"aeiou".include?(character.downcase)`.'],
    solution: `word = "Racecar"\ncount = 0\nword.each_char do |character|\n  count += 1 if "aeiou".include?(character.downcase)\nend\nputs count\n`,
    loot: '`each_char` is the honest iterator when the unit is a character. It keeps the loop about text, not indexes.'
  },
  'rm-07-arrays': {
    title: 'Book Lab · Split a line',
    task: 'Split "To be or not to be" into words. Print the word count, the first word, and the last word, each on its own line.',
    starter: `line = "To be or not to be"\n# Split, then print count, first, last.\n`,
    expected: '6\nTo\nbe',
    hints: ['`split` without an argument splits on whitespace.', 'Use `length`, `first`, and `last`.'],
    solution: `line = "To be or not to be"\nwords = line.split\nputs words.length\nputs words.first\nputs words.last\n`,
    loot: '`split` turns text into an ordered collection. Once it is an array, `first`, `last`, and `length` replace index arithmetic.'
  },
  'rm-08-array-toolbox': {
    title: 'Book Lab · Deduplicate and sort',
    task: 'Start with ["ruby", "rails", "ruby"]. Remove the duplicate, sort the result, and print rails, ruby.',
    starter: `words = ["ruby", "rails", "ruby"]\n# uniq, sort, join with a comma and a space.\n`,
    expected: 'rails, ruby',
    hints: ['`uniq` removes duplicates.', '`sort` is alphabetical by default.'],
    solution: `words = ["ruby", "rails", "ruby"]\nputs words.uniq.sort.join(", ")\n`,
    loot: '`uniq`, `sort`, and `join` are a complete little pipeline. Each returns a new array or string; none of them needs an index variable.'
  },
  'rm-09-array-iteration': {
    title: 'Book Lab · Squares of the evens',
    task: 'For [1, 2, 3, 4], keep the even numbers, square each one, and print the total: 20.',
    starter: `numbers = [1, 2, 3, 4]\n# select, map, then sum.\n`,
    expected: '20',
    hints: ['`select(&:even?)` keeps the evens.', '`map` builds the squares; `sum` folds them.'],
    solution: `numbers = [1, 2, 3, 4]\nputs numbers.select(&:even?).map { |number| number * number }.sum\n`,
    loot: 'A readable enumerable chain names the shape of the work: keep, transform, total. The data flow is the documentation.'
  },
  'rm-10-math-time': {
    title: 'Book Lab · Human duration',
    task: 'Convert 3661 seconds to 1h 01m 01s. Use divmod and format the minutes and seconds with two digits.',
    starter: `seconds = 3661\n# Split into hours, minutes, and seconds, then format.\n`,
    expected: '1h 01m 01s',
    hints: ['`divmod(3600)` gives hours and the remainder.', '`format("%02d", value)` pads to two digits.'],
    solution: `seconds = 3661\nhours, rest = seconds.divmod(3600)\nminutes, secs = rest.divmod(60)\nputs "#{hours}h #{format("%02dm", minutes)} #{format("%02ds", secs)}"\n`,
    loot: '`divmod` returns the quotient and remainder together. It makes unit conversion a two-step story instead of a pile of modulo expressions.'
  },
  'rm-11-regex': {
    title: 'Book Lab · Pull the hashtags',
    task: 'Extract every hashtag from "Ruby #ruby and #rails" and print each on its own line.',
    starter: `text = "Ruby #ruby and #rails"\n# scan for # followed by word characters.\n`,
    expected: '#ruby\n#rails',
    hints: ['`scan` returns every match.', '`\\w+` matches letters, digits, and underscores.'],
    solution: `text = "Ruby #ruby and #rails"\nputs text.scan(/#\\w+/)\n`,
    loot: '`scan` is the right tool for every match. `match` is for the first match and its captures; choosing the right method keeps the data shape obvious.'
  },
  'rm-12-hashes': {
    title: 'Book Lab · Count the words',
    task: 'Count the words in ["to", "be", "or", "not", "to", "be"]. Print be=2, then to=2.',
    starter: `words = ["to", "be", "or", "not", "to", "be"]\n# tally, then print the two counts.\n`,
    expected: 'be=2\nto=2',
    hints: ['`tally` returns a hash of word to count.', 'Read with `counts["be"]`.'],
    solution: `words = ["to", "be", "or", "not", "to", "be"]\ncounts = words.tally\nputs "be=#{counts["be"]}"\nputs "to=#{counts["to"]}"\n`,
    loot: '`tally` is a one-word frequency table. It is the shortest bridge from a list of things to a hash of facts.'
  },
  'rm-13-methods': {
    title: 'Book Lab · A palindrome predicate',
    task: 'Write palindrome?(text) so it ignores case. Print true for "Racecar" and false for "Ruby".',
    starter: `def palindrome?(text)\n  # Compare normalized text with its reverse.\nend\n\nputs palindrome?("Racecar")\nputs palindrome?("Ruby")\n`,
    expected: 'true\nfalse',
    hints: ['downcase before comparing.', '`text.downcase == text.downcase.reverse`.'],
    solution: `def palindrome?(text)\n  normalized = text.downcase\n  normalized == normalized.reverse\nend\n\nputs palindrome?("Racecar")\nputs palindrome?("Ruby")\n`,
    loot: 'A predicate name ends with a question mark and returns a boolean. The call site then reads like the question you are asking.'
  },
  'rm-14-chaining': {
    title: 'Book Lab · Clean the tag pipeline',
    task: 'Turn " Ruby, rails ,ruby " into rails, ruby. Split, trim, lowercase, drop blanks, deduplicate, sort, and join.',
    starter: `raw = " Ruby, rails ,ruby "\n# Build the clean pipeline.\n`,
    expected: 'rails, ruby',
    hints: ['Split before trimming.', '`reject(&:empty?)` removes blank tags.'],
    solution: `raw = " Ruby, rails ,ruby "\ntags = raw.split(",").map { |tag| tag.strip.downcase }.reject(&:empty?).uniq.sort\nputs tags.join(", ")\n`,
    loot: 'A chain is good when each link has one job. If a link needs a comment to explain it, name the intermediate value.'
  },
  'rm-15-blocks': {
    title: 'Book Lab · Yield three sparks',
    task: 'Write three_times so it yields three times. Call it with a block that prints spark. The output is spark three times.',
    starter: `def three_times\n  # yield three times\nend\n\nthree_times { puts "spark" }\n`,
    expected: 'spark\nspark\nspark',
    hints: ['`3.times` runs a block three times.', 'Inside three_times, call `yield`.'],
    solution: `def three_times\n  3.times { yield }\nend\n\nthree_times { puts "spark" }\n`,
    loot: 'A block is deferred behaviour. The method owns the repetition; the caller owns the action. That split is why Ruby iterators feel like syntax.'
  },
  'rm-16-map': {
    title: 'Book Lab · State name lengths',
    task: 'For ["California", "New York"], print an array of the name lengths with p: [10, 8].',
    starter: `states = ["California", "New York"]\n# map each state to its length, then p the result.\n`,
    expected: '[10, 8]',
    hints: ['`map(&:length)` is the short form.', 'Use `p`, not `puts`, to see the brackets.'],
    solution: `states = ["California", "New York"]\np states.map(&:length)\n`,
    loot: '`map` returns a new array with one result per input. It is the cleanest way to change the shape of every item without mutating the original.'
  },
  'rm-17-select': {
    title: 'Book Lab · Keep the palindromes',
    task: 'From ["level", "ruby", "noon"], keep the words that read the same backward. Print them joined by a comma: level,noon.',
    starter: `words = ["level", "ruby", "noon"]\n# select palindromes and join them.\n`,
    expected: 'level,noon',
    hints: ['A word is a palindrome when it equals its reverse.', '`select { |word| word == word.reverse }`.'],
    solution: `words = ["level", "ruby", "noon"]\nputs words.select { |word| word == word.reverse }.join(",")\n`,
    loot: '`select` keeps the items for which the block is truthy. The original order survives, which is usually exactly what a report needs.'
  },
  'rm-18-reduce': {
    title: 'Book Lab · Fold the total',
    task: 'Use reduce with an initial value to sum [1, 2, 3, 4]. Print the total: 10.',
    starter: `numbers = [1, 2, 3, 4]\n# reduce with 0 as the starting accumulator.\n`,
    expected: '10',
    hints: ['The block receives the accumulator and the current number.', 'Return `sum + number`.'],
    solution: `numbers = [1, 2, 3, 4]\nputs numbers.reduce(0) { |sum, number| sum + number }\n`,
    loot: 'The initial value is the identity of the fold: 0 for a sum, 1 for a product, an empty hash for a report. It also defines the empty case.'
  },
  'rm-19-objects': {
    title: 'Book Lab · A Phrase object',
    task: 'Define Phrase with initialize(text) and palindrome?. Print true for Phrase.new("Racecar").palindrome?.',
    starter: `class Phrase\n  # Store the text and expose palindrome?.\nend\n\nputs Phrase.new("Racecar").palindrome?\n`,
    expected: 'true',
    hints: ['Store `@text` in initialize.', 'Normalize with downcase before comparing.'],
    solution: `class Phrase\n  def initialize(text)\n    @text = text\n  end\n\n  def palindrome?\n    normalized = @text.downcase\n    normalized == normalized.reverse\n  end\nend\n\nputs Phrase.new("Racecar").palindrome?\n`,
    loot: 'An object bundles state with the behaviour that protects it. The caller asks a question; it does not reach into the object and reverse the string itself.'
  },
  'rm-20-classes': {
    title: 'Book Lab · A Word is a String',
    task: 'Define Word < String with palindrome?. Print true for Word.new("level").palindrome?.',
    starter: `class Word < String\n  # Add palindrome? using self.\nend\n\nputs Word.new("level").palindrome?\n`,
    expected: 'true',
    hints: ['The receiver is already a String.', '`self == reverse` is enough for a simple word.'],
    solution: `class Word < String\n  def palindrome?\n    self == reverse\n  end\nend\n\nputs Word.new("level").palindrome?\n`,
    loot: 'Inheritance is honest only when the is-a sentence is true. A Word is a String; a Report is not a CSV writer.'
  },
  'rm-21-modules-errors': {
    title: 'Book Lab · Mix in Palindrome',
    task: 'Define a Palindrome module with palindrome?, include it in String, and print true for "Racecar".downcase.palindrome?.',
    starter: `module Palindrome\n  # Define palindrome? using self.\nend\n\nclass String\n  # include the module\nend\n\nputs "Racecar".downcase.palindrome?\n`,
    expected: 'true',
    hints: ['Inside the module, `self` is the String receiver.', '`include Palindrome` adds the method to String.'],
    solution: `module Palindrome\n  def palindrome?\n    self == reverse\n  end\nend\n\nclass String\n  include Palindrome\nend\n\nputs "Racecar".downcase.palindrome?\n`,
    loot: 'A module is shared behaviour without a fake family tree. Include it when the capability is real, not when the inheritance diagram looks tidy.'
  },
  'rm-22-files': {
    title: 'Book Lab · Read like a file',
    task: 'Treat the text as file contents. Split it into non-empty lines, deduplicate, sort, and print each color on its own line.',
    starter: `text = "red\\nblue\\nred\\n"\n# Split into lines, strip, reject blanks, uniq, sort, print.\n`,
    expected: 'blue\nred',
    hints: ['`lines` gives you each line.', 'Strip before rejecting blanks.'],
    solution: `text = "red\\nblue\\nred\\n"\ncolors = text.lines.map(&:strip).reject(&:empty?).uniq.sort\nputs colors\n`,
    loot: 'File processing is line processing at scale. Strip, reject blanks, then shape the data; the file source should not leak into the rules.'
  },
  'rm-23-gems': {
    title: 'Book Lab · A versioned namespace',
    task: 'Define Palindrome::VERSION as "1.0.0" and print it. This is the seam a real gem exposes.',
    starter: `module Palindrome\n  # Add VERSION.\nend\n\n# Print the version.\n`,
    expected: '1.0.0',
    hints: ['Constants start with an uppercase letter.', 'Read it with `Palindrome::VERSION`.'],
    solution: `module Palindrome\n  VERSION = "1.0.0"\nend\n\nputs Palindrome::VERSION\n`,
    loot: 'A gem needs a namespace and a version. The namespace prevents collisions; the version lets Bundler reason about compatibility.'
  },
  'rm-24-testing': {
    title: 'Book Lab · Make a test pass',
    task: 'Write assert_equal so it raises on a mismatch. Use it to check 2 + 2 and "level".reverse, then print 2 examples pass.',
    starter: `def assert_equal(expected, actual)\n  # Raise unless they match.\nend\n\n# Add two assertions.\nputs "2 examples pass"\n`,
    expected: '2 examples pass',
    hints: ['Use `raise` with the expected and actual values.', 'A correct assertion prints nothing.'],
    solution: `def assert_equal(expected, actual)\n  return if expected == actual\n  raise "expected #{expected.inspect}, got #{actual.inspect}"\nend\n\nassert_equal(4, 2 + 2)\nassert_equal("level", "level".reverse)\nputs "2 examples pass"\n`,
    loot: 'A test is a claim that can fail. If an assertion cannot fail, it is decoration; if it fails for the right reason, it is a specification.'
  },
  'rm-25-shell': {
    title: 'Book Lab · A command-line summary',
    task: 'Count non-empty lines and words in the text, then print lines=2 words=3.',
    starter: `text = "one two\\nthree\\n"\n# Count non-empty lines and words.\n`,
    expected: 'lines=2 words=3',
    hints: ['`lines` returns each line.', '`split` counts whitespace-separated words.'],
    solution: `text = "one two\\nthree\\n"\nlines = text.lines.map(&:strip).reject(&:empty?)\nputs "lines=#{lines.length} words=#{text.split.length}"\n`,
    loot: 'A small stdin/stdout tool composes: data on stdout, diagnostics on stderr, one transformation per program. That is a durable interface.'
  },
  'rm-26-urls': {
    title: 'Book Lab · Parse an origin',
    task: 'Parse https://example.com/docs?page=2 and print its origin: https://example.com.',
    starter: `require "uri"\nurl = "https://example.com/docs?page=2"\n# Print scheme://host.\n`,
    expected: 'https://example.com',
    hints: ['`URI.parse(url)` gives named parts.', 'Interpolate scheme and host.'],
    solution: `require "uri"\nurl = "https://example.com/docs?page=2"\nuri = URI.parse(url)\nputs "#{uri.scheme}://#{uri.host}"\n`,
    loot: 'A URL is structured data. Parse it before comparing it; the origin is scheme, host, and port, not the whole string.'
  },
  'rm-27-cli-html': {
    title: 'Book Lab · Parse a flag',
    task: 'Set args to ["--name", "Ada"]. Read the value after --name and print name=Ada.',
    starter: `args = ["--name", "Ada"]\n# The flag is args[0], its value is args[1].\n`,
    expected: 'name=Ada',
    hints: ['Remove the leading -- from the flag.', 'Use the following token as the value.'],
    solution: `args = ["--name", "Ada"]\nkey = args[0].delete_prefix("--")\nvalue = args[1]\nputs "#{key}=#{value}"\n`,
    loot: 'Parse the command line once at the edge. The core method should accept ordinary values, not raw ARGV strings.'
  },
  'rm-28-sinatra': {
    title: 'Book Lab · The palindrome route',
    task: 'Write route_response so GET /palindrome/racecar returns "true", /palindrome/ruby returns "false", and an unknown path returns "404". Print both results.',
    starter: `def route_response(method, path)\n  # Match GET /palindrome/:word and test the word.\nend\n\nputs route_response("GET", "/palindrome/racecar")\nputs route_response("GET", "/palindrome/ruby")\n`,
    expected: 'true\nfalse',
    hints: ['Capture the word with a regex.', 'Compare the word with its reverse.'],
    solution: `def route_response(method, path)\n  return "404" unless method == "GET"\n  match = path.match(%r{\\A/palindrome/([A-Za-z0-9]+)\\z})\n  return "404" unless match\n  word = match[1].downcase\n  (word == word.reverse).to_s\nend\n\nputs route_response("GET", "/palindrome/racecar")\nputs route_response("GET", "/palindrome/ruby")\n`,
    loot: 'A route is a small decision: match the shape, capture the value, return the body. The server is the wrapper, not the idea.'
  },
  'rm-29-web-audit': {
    title: 'Book Lab · Audit the links',
    task: 'Extract the unique href values from the HTML, sort them, and print each on its own line.',
    starter: `html = '<a href="/docs">Docs</a><a href="/about">About</a><a href="/docs">Again</a>'\n# scan, flatten, uniq, sort, print.\n`,
    expected: '/about\n/docs',
    hints: ['A capture group returns only the href.', '`scan(...).flatten.uniq.sort`.'],
    solution: `html = '<a href="/docs">Docs</a><a href="/about">About</a><a href="/docs">Again</a>'\nlinks = html.scan(/href=["']([^"']+)["']/).flatten.uniq.sort\nputs links\n`,
    loot: 'A narrow regex can audit a controlled fragment; arbitrary HTML needs a parser. Knowing the difference is the real web skill.'
  },
  'rm-30-final': {
    title: 'Book Lab · Final boss: palindrome report',
    task: 'For ["racecar", "ruby", "level"], print one line per word in the form word: true or word: false. Use a method and a map.',
    starter: `words = ["racecar", "ruby", "level"]\n# Write palindrome? and print the report.\n`,
    expected: 'racecar: true\nruby: false\nlevel: true',
    hints: ['Define a predicate first.', 'Map each word to an interpolated line, then puts the array.'],
    solution: `def palindrome?(word)\n  word == word.reverse\nend\n\nwords = ["racecar", "ruby", "level"]\nreport = words.map { |word| "#{word}: #{palindrome?(word)}" }\nputs report\n`,
    loot: 'You can now take a raw list, apply a named rule, format the result, and prove it. That is the whole shape of a useful Ruby program.'
  }
};
