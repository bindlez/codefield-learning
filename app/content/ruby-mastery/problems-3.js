import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    id: 'rm-temperature-average',
    title: 'Average temperature',
    statement: 'Given Fahrenheit temperatures, return their average in Celsius, rounded to one decimal place.',
    difficulty: 'Medium',
    functionName: 'average_celsius',
    params: [{ name: 'temperatures', type: 'integer[]' }],
    returns: { type: 'double' },
    tags: ['Math', 'Arrays', 'Rounding'],
    language: 'ruby',
    examples: [{ input: 'temperatures = [32, 212]', output: '50.0' }],
    hints: ['Convert each value with (f - 32) * 5.0 / 9.', 'Round after dividing by the count.'],
    starter: `def average_celsius(temperatures)
  # Convert every temperature, average them, and round to one decimal.
end`,
    solution: `def average_celsius(temperatures)
  return 0.0 if temperatures.empty?
  average = temperatures.sum { |f| (f - 32) * 5.0 / 9 } / temperatures.length
  (average * 10).round / 10.0
end`,
    tests: [
      { args: [[32, 212]], expected: 50.0 },
      { args: [[50]], expected: 10.0 },
      { args: [[32]], expected: 0.0 },
      { args: [[]], expected: 0.0 }
    ]
  }),
  authoredProblem({
    id: 'rm-parse-integer',
    title: 'Parse an integer',
    statement: 'Return the integer represented by the text after trimming whitespace. Return nil when the text is not a valid integer. Do not accept decimal fractions.',
    difficulty: 'Medium',
    functionName: 'parse_integer',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Exceptions', 'Strings', 'Validation'],
    language: 'ruby',
    examples: [{ input: 'text = " 42 "', output: '42' }],
    hints: ['Integer(text, exception: false) returns nil instead of raising.', 'Strip the text first so surrounding spaces are allowed.'],
    starter: `def parse_integer(text)
  # Return an integer or nil without letting the parse raise.
end`,
    solution: `def parse_integer(text)
  Integer(text.to_s.strip, exception: false)
end`,
    tests: [
      { args: [' 42 '], expected: 42 },
      { args: ['-7'], expected: -7 },
      { args: ['3.5'], expected: null },
      { args: ['nope'], expected: null }
    ]
  }),
  authoredProblem({
    id: 'rm-counter',
    title: 'A counter object',
    statement: 'Define a Counter class with a count reader, an increment method, and an optional increment amount. Then count the tick events.',
    difficulty: 'Medium',
    functionName: 'count_events',
    params: [{ name: 'events', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Classes', 'Objects', 'State'],
    language: 'ruby',
    examples: [{ input: 'events = ["tick", "skip", "tick"]', output: '2' }],
    hints: ['Store @count in initialize.', 'increment can take a default argument of 1.'],
    starter: `class Counter
  # Add a reader, initialize, and increment.
end

def count_events(events)
  # Create a Counter, increment it for each tick, and return the count.
end`,
    solution: `class Counter
  attr_reader :count

  def initialize
    @count = 0
  end

  def increment(amount = 1)
    @count += amount
    self
  end
end

def count_events(events)
  counter = Counter.new
  events.each { |event| counter.increment if event == "tick" }
  counter.count
end`,
    tests: [
      { args: [['tick', 'skip', 'tick']], expected: 2 },
      { args: [['skip']], expected: 0 },
      { args: [[]], expected: 0 }
    ]
  }),
  authoredProblem({
    id: 'rm-filter-logs',
    title: 'Filter logs by level',
    statement: 'Each row looks like "12:30 INFO started". Return rows at or above the given level in the original order. Levels from lowest to highest are debug, info, warn, error.',
    difficulty: 'Medium',
    functionName: 'filter_logs',
    params: [{ name: 'rows', type: 'string[]' }, { name: 'level', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['Hashes', 'Parsing', 'Objects'],
    language: 'ruby',
    examples: [{ input: 'rows = ["12:30 INFO start", "12:31 DEBUG detail", "12:32 WARN slow"], level = "warn"', output: '["12:32 WARN slow"]' }],
    hints: ['Turn the level names into a numeric rank.', 'split(" ", 3) keeps the message as one field.'],
    starter: `def filter_logs(rows, level)
  # Keep rows whose level is at least as severe as the requested level.
end`,
    solution: `def filter_logs(rows, level)
  rank = { "debug" => 0, "info" => 1, "warn" => 2, "error" => 3 }
  minimum = rank[level.to_s.downcase] || 0
  rows.filter_map do |row|
    time, severity, message = row.split(" ", 3)
    next unless message
    value = rank[severity.to_s.downcase]
    "#{time} #{severity.upcase} #{message}" if value && value >= minimum
  end
end`,
    tests: [
      { args: [['12:30 INFO start', '12:31 DEBUG detail', '12:32 WARN slow'], 'warn'], expected: ['12:32 WARN slow'] },
      { args: [['12:30 INFO start', '12:31 DEBUG detail'], 'debug'], expected: ['12:30 INFO start', '12:31 DEBUG detail'] },
      { args: [['bad row'], 'debug'], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-gem-names',
    title: 'Read a Gemfile',
    statement: 'Return the names of direct gem declarations in a Gemfile-style string, in order. Ignore comments and lines that are not gem declarations.',
    difficulty: 'Easy',
    functionName: 'gem_names',
    params: [{ name: 'gemfile', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['Gems', 'Text', 'Regular expressions'],
    language: 'ruby',
    examples: [{ input: 'gemfile = "gem \"rails\", \"~> 8.0\"\ngem \"pg\""', output: '["rails", "pg"]' }],
    hints: ['Process the string line by line.', 'Anchor the pattern to the start of the line so comments do not match.'],
    starter: `def gem_names(gemfile)
  # Scan each line for a direct gem declaration.
end`,
    solution: `def gem_names(gemfile)
  gemfile.lines.filter_map do |line|
    match = line.match(/^\\s*gem\\s+["']([^"']+)["']/)
    match && match[1]
  end
end`,
    tests: [
      { args: ['source "https://rubygems.org"\ngem "rails", "~> 8.0"\n# gem "skip"\ngem \'pg\''], expected: ['rails', 'pg'] },
      { args: ['group :test do\n  gem "rspec"\nend'], expected: ['rspec'] },
      { args: ['# no gems here'], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-todo-report',
    title: 'Todo report',
    statement: 'Process commands in order. "add:text" appends an incomplete item; "done:n" marks item n complete, where n starts at 1. Return one line per item in the form "1 [x] text" (or a space when incomplete).',
    difficulty: 'Hard',
    functionName: 'todo_report',
    params: [{ name: 'commands', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Classes', 'Objects', 'State', 'Projects'],
    language: 'ruby',
    examples: [{ input: 'commands = ["add:write tests", "add:ship", "done:1"]', output: '["1 [x] write tests", "2 [ ] ship"]' }],
    hints: ['Keep an array of hashes inside a TodoStore object.', 'A missing or bad index should not crash the report.'],
    starter: `class TodoStore
  # Store items, add them, complete them by number, and format a report.
end

def todo_report(commands)
  # Apply each command and return the report lines.
end`,
    solution: `class TodoStore
  def initialize
    @items = []
  end

  def add(text)
    @items << { text: text, done: false }
  end

  def complete(number)
    item = @items[number - 1]
    item[:done] = true if item
  end

  def report
    @items.each_with_index.map do |item, index|
      mark = item[:done] ? "x" : " "
      "#{index + 1} [#{mark}] #{item[:text]}"
    end
  end
end

def todo_report(commands)
  store = TodoStore.new
  commands.each do |command|
    action, argument = command.split(":", 2)
    store.add(argument) if action == "add" && argument
    store.complete(argument.to_i) if action == "done"
  end
  store.report
end`,
    tests: [
      { args: [['add:write tests', 'add:ship', 'done:1']], expected: ['1 [x] write tests', '2 [ ] ship'] },
      { args: [['add:one']], expected: ['1 [ ] one'] },
      { args: [['done:9', 'add:later']], expected: ['1 [ ] later'] }
    ]
  })
];
