import { p, code, note, quiz, retrieval, drill, mission, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-10-math-time',
    title: 'Math and Time',
    summary: 'Use Ruby’s numeric toolbox and make time concrete, testable, and readable.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Math', 'Time'],
    objectives: [
      'Use Math module methods and rounding deliberately.',
      'Create and format a Time value.',
      'Measure a duration without relying on the wall clock in tests.'
    ],
    sections: [
      p('Ruby’s numeric objects know more than arithmetic. Math adds square roots, trigonometry, and constants. Time turns an instant into a value you can compare, format, and subtract. Both are ordinary objects, which means you can inspect them in the REPL before you build a feature around them.'),
      code(String.raw`puts Math.sqrt(81)
puts Math::PI.round(4)
puts 7.8.floor
puts 7.2.ceil
puts Time.at(0).utc.strftime("%Y-%m-%d %H:%M")
puts (Time.at(90) - Time.at(0)).to_i`, 'Time.at(0) is a fixed instant, so this example is deterministic. The difference between two Times is measured in seconds.'),
      p('A timestamp is data; a formatted date is display. Keep them separate. Store the instant, format only at the edge, and use UTC for tests and logs unless the user’s time zone is part of the requirement. A fixed Time.at value makes a test reproducible; Time.now makes it depend on when the test runs.'),
      quiz('Which call gives the largest integer less than or equal to 7.8?', ['7.8.ceil', '7.8.floor', '7.8.round', 'Math.sqrt(7.8)'], 1, 'floor moves down; ceil moves up; round chooses the nearest integer.'),
      retrieval('Why should a test avoid calling Time.now directly when it checks a date calculation?', '`Time.now` changes every time the test runs, so the expected value can drift across a second, minute, or day boundary. Pass a fixed time into the calculation, or build the value with `Time.at`, so the test has one known input and one stable output.'),
      code(String.raw`seconds = 3663
hours, rest = seconds.divmod(3600)
minutes, secs = rest.divmod(60)
puts format("%02d:%02d:%02d", hours, minutes, secs)`, 'divmod returns the quotient and remainder together, which keeps the unit conversion readable.'),
      note('Common mistake: measuring with the wall clock in a test', 'A test that calls `Time.now` depends on the moment it runs. Pass a fixed instant into the method, or build it with `Time.at`. The production caller can still pass `Time.now`; the test passes a value it controls. The boundary is the input, not the clock.', 'warn'),
      drill([
        'Convert 3663 seconds with divmod and with separate division and modulo; compare the results.',
        'Print the same instant in UTC and in a fixed offset, then explain which one belongs in a log.',
        'Write a method that accepts a Time and returns only its UTC date.'
      ]),
      mission([
        'Run the math and time example, then print the same instant in UTC and local time.',
        'Change the duration to 3663 seconds and predict the formatted result.',
        'Answer the retrieval prompt from memory.',
        'Solve the duration problem and test zero, one minute, and one hour.',
        'Write one sentence about which values should be stored and which should be formatted.'
      ]),
      quiz('What does subtracting two Time objects return?', ['A string', 'A number of seconds', 'A new Time zone', 'An error'], 1, 'Time subtraction returns a numeric difference in seconds, which you can round or format.'),
      bookMap('sections 4.1–4.2')
    ],
    checkpoint: checkpoint(
      'Print the UTC date for the Unix epoch in YYYY-MM-DD form.',
      'instant = Time.at(0)\n# format the date in UTC',
      '1970-01-01',
      ['Call utc before strftime.', 'strftime("%Y-%m-%d") formats year, month, and day.'],
      'instant = Time.at(0)\nputs instant.utc.strftime("%Y-%m-%d")'
    ),
    problem: 'rm-duration'
  },
  {
    id: 'rm-11-regex',
    title: 'Regular expressions without fear',
    summary: 'Describe a text pattern, capture the useful part, and replace text without writing a character-by-character parser.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Regular expressions', 'Text'],
    objectives: [
      'Match and capture with a regular expression.',
      'Use scan and gsub for repeated work.',
      'Prefer anchors and explicit character classes over wishful patterns.'
    ],
    sections: [
      p('A regular expression is a small language for describing text. It is useful when the shape of the text is stable, such as a date, an email address, or a key/value line. It is dangerous when the shape is fuzzy: a clever pattern can look correct while quietly accepting the wrong input. Start with the smallest pattern that expresses the rule.'),
      code(String.raw`line = "Ada: ada@example.com"
match = line.match(/(\w+):\s+(\S+)/)
p match[1]
p match[2]

p "a1 b22 c333".scan(/\d+/)
puts "  ruby   rails ".strip.split(/\s+/).join("-")

date = "2026-01-02"
puts date.gsub(/(\d{4})-(\d{2})-(\d{2})/, '\3/\2/\1')`, 'Parentheses capture; \\d means a digit; \\s means whitespace; + means one or more.'),
      p('Anchors make a pattern honest. Without \\A and \\z, a match can succeed on a fragment of a longer string. When validating input, anchor the whole value. When searching inside prose, do not anchor. Decide which job you are doing before writing the pattern.'),
      quiz('What does \\d+ match?', ['One optional digit', 'One or more digits', 'A decimal point', 'Any word character'], 1, '\\d matches a digit and + requires at least one, so the pattern matches a run of digits.'),
      retrieval('When should you anchor a regular expression, and what bug does an anchor prevent?', 'Anchor with `\\A` and `\\z` when the whole string must match a format, such as a date or an identifier. Without anchors, a pattern can match a small valid fragment inside a larger invalid string. Use unanchored patterns only when a substring match is the actual requirement.'),
      code(String.raw`html = '<a href="/docs">Docs</a><a href="/about">About</a>'
p html.scan(/href="([^"]+)"/).flatten
p html.match(/href="([^"]+)"/)[1]
p "a1 b22 c333".scan(/\d+/)`, 'scan finds every match. match returns the first match object; [1] is its first capture. Characters inside a character class are not special in the same way.'),
      note('Common mistake: letting a pattern match a fragment', 'Without `\\A` and `\\z`, a date pattern can match the valid prefix of an invalid string. Anchor when the whole value must have a shape. Leave the pattern unanchored only when a substring search is the requirement. State which one you mean before writing the regex.', 'warn'),
      drill([
        'Write one anchored and one unanchored version of the same date check; find an input that distinguishes them.',
        'Capture the key and value from a `key=value` line, then print both captures.',
        'Replace every run of whitespace with one space using gsub.'
      ]),
      mission([
        'Run the capture example and print the full match as well as the captures.',
        'Change the date to an invalid value and explain why the pattern may still match.',
        'Answer the retrieval prompt before revealing it.',
        'Solve the email problem and test repeated addresses with different case.',
        'Write a strict pattern for one format you use, and one sentence about what it rejects.'
      ]),
      quiz('Which method returns every non-overlapping match of a pattern?', ['match', 'scan', 'gsub', 'split'], 1, 'scan collects all matches. gsub replaces them; match returns the first match object.'),
      note('Readable beats clever', 'A pattern that needs a comment to explain it is still allowed, but it should be rare. Name the pattern, test the accepted and rejected examples, and keep the surrounding code simple.', 'note'),
      bookMap('section 4.3, including splitting on regexes')
    ],
    checkpoint: checkpoint(
      'Normalize the whitespace in the phrase so the words are joined by single hyphens.',
      'phrase = "  ruby   makes   hard  ideas simple "\n# strip, split on whitespace, join with hyphens',
      'ruby-makes-hard-ideas-simple',
      ['strip removes the edges before split.', 'split(/\\s+/) handles one or more whitespace characters.'],
      'phrase = "  ruby   makes   hard  ideas simple "\nputs phrase.strip.split(/\\s+/).join("-")'
    ),
    problem: 'rm-extract-emails'
  },
  {
    id: 'rm-12-hashes',
    title: 'Hashes, symbols, nested data',
    summary: 'Store named values, choose a safe lookup, and turn a flat list into a useful index.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Hashes', 'Symbols'],
    objectives: [
      'Use symbol keys and read with brackets or fetch.',
      'Work with nested hashes without losing the shape.',
      'Count and group data with tally and group_by.'
    ],
    sections: [
      p('A hash maps keys to values. Symbols such as :ruby are lightweight names, which makes them the usual choice for keys. A hash is not ordered by insertion in the way an array is indexed, but Ruby preserves insertion order when you iterate, which is useful for reports and predictable output.'),
      code(String.raw`stock = { ruby: 3, rails: 2 }
puts stock[:ruby]
p stock.fetch(:git, 0)
p stock.transform_values { |count| count * 2 }

profile = {
  name: "Ada",
  skills: { ruby: "strong", sql: "working" }
}
puts profile[:skills][:ruby]

words = %w[to be or not to be]
p words.tally`, 'fetch lets you choose a default. transform_values returns a new hash. tally counts repeated values.'),
      p('Use brackets when missing data is normal, and fetch when missing data is a bug. The difference is not style; it is where the failure happens. A missing key at the boundary should produce a useful error or a deliberate fallback, not a nil that travels three methods before exploding.'),
      quiz('Which lookup raises when the key is missing?', ['hash[:missing]', 'hash.fetch(:missing)', 'hash.dig(:missing)', 'hash.key?(:missing)'], 1, 'fetch raises KeyError unless you provide a default. Brackets return nil.'),
      retrieval('Explain the difference between `[]`, `fetch`, and `fetch` with a default. When is each appropriate?', '`[]` returns nil for a missing key, which is fine when absence is expected. `fetch` raises KeyError, which is useful when the key is required and a missing value is a bug. `fetch(key, default)` returns the default instead of raising, which is useful for optional configuration.'),
      code(String.raw`profile = { name: "Ada", skills: ["ruby", "sql"] }
p profile.dig(:skills, 0)
p profile.fetch(:missing, "n/a")
p profile.key?(:name)
p profile.dig(:missing, :anything)`, 'dig walks nested data and returns nil when a step is missing. fetch chooses its own fallback.'),
      note('Common mistake: mixing string and symbol keys', '`{name: "Ada"}` uses the symbol `:name`, while `{"name" => "Ada"}` uses the string `"name"`. `profile[:name]` and `profile["name"]` are different lookups. Pick one convention at the boundary—often strings for JSON and symbols for internal Ruby—and convert deliberately.', 'warn'),
      drill([
        'Build the same profile with string keys and read it correctly.',
        'Use dig to retrieve a nested value and to survive a missing branch.',
        'Count words with tally, then sort the counts by frequency.'
      ]),
      mission([
        'Build a three-key hash and read it with brackets and fetch.',
        'Add a nested hash and print one inner value.',
        'Answer the retrieval prompt from memory.',
        'Solve the word-index problem and test an empty list.',
        'Write one sentence about why a symbol is a good key name but a poor user-facing label.'
      ]),
      quiz('What does words.tally return?', ['An array of words', 'A hash of value-to-count', 'A sorted array', 'The most common word'], 1, 'tally counts each distinct value and returns a hash.'),
      bookMap('sections 4.4–4.5 and the unique-words application')
    ],
    checkpoint: checkpoint(
      'Count the votes and print the count for ruby as ruby=2.',
      'votes = ["ruby", "rails", "ruby"]\n# tally, then print ruby=count',
      'ruby=2',
      ['tally returns a hash.', 'Read the count with the string key "ruby".'],
      'votes = ["ruby", "rails", "ruby"]\ncounts = votes.tally\nputs "ruby=#{counts["ruby"]}"'
    ),
    problem: 'rm-word-index'
  }
];
