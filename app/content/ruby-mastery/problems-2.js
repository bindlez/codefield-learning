import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    id: 'rm-duration',
    title: 'Human duration',
    statement: 'Convert a number of seconds into a compact duration. Include hours when present, include minutes when hours or minutes are present, and always include seconds. Pad minutes and seconds to two digits.',
    difficulty: 'Medium',
    functionName: 'duration',
    params: [{ name: 'seconds', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Numbers', 'Time', 'Formatting'],
    language: 'ruby',
    examples: [{ input: 'seconds = 3663', output: '"1h 01m 03s"' }],
    hints: ['Use integer division and modulo to split the total.', 'format("%02d", value) pads a number to two digits.'],
    starter: `def duration(seconds)
  # Split into hours, minutes, and seconds, then format the result.
end`,
    solution: `def duration(seconds)
  seconds = [seconds.to_i, 0].max
  hours = seconds / 3600
  minutes = (seconds % 3600) / 60
  secs = seconds % 60
  parts = []
  parts << "#{hours}h" if hours.positive?
  parts << format("%02dm", minutes) if hours.positive? || minutes.positive?
  parts << format("%02ds", secs)
  parts.join(" ")
end`,
    tests: [
      { args: [3663], expected: '1h 01m 03s' },
      { args: [63], expected: '01m 03s' },
      { args: [5], expected: '05s' },
      { args: [0], expected: '00s' }
    ]
  }),
  authoredProblem({
    id: 'rm-extract-emails',
    title: 'Extract email addresses',
    statement: 'Return every unique email address in the text, lowercased and sorted alphabetically.',
    difficulty: 'Medium',
    functionName: 'extract_emails',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['Regular expressions', 'Strings'],
    language: 'ruby',
    examples: [{ input: 'text = "Ada@example.com and grace@example.com"', output: '["ada@example.com", "grace@example.com"]' }],
    hints: ['scan returns every match of a regular expression.', 'downcase the matches, call uniq, then sort.'],
    starter: `def extract_emails(text)
  # Find, normalize, deduplicate, and sort the addresses.
end`,
    solution: `def extract_emails(text)
  text.to_s.scan(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}/i)
      .map(&:downcase)
      .uniq
      .sort
end`,
    tests: [
      { args: ['Ada@example.com and grace@example.com'], expected: ['ada@example.com', 'grace@example.com'] },
      { args: ['ADA@EXAMPLE.COM ada@example.com'], expected: ['ada@example.com'] },
      { args: ['no addresses here'], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-word-index',
    title: 'Word index',
    statement: 'Group words by their first letter. Return one entry per letter in the form "a: ant, apple", with words sorted alphabetically and letters sorted alphabetically.',
    difficulty: 'Medium',
    functionName: 'word_index',
    params: [{ name: 'words', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Hashes', 'Grouping', 'Strings'],
    language: 'ruby',
    examples: [{ input: 'words = ["ant", "apple", "bee"]', output: '["a: ant, apple", "b: bee"]' }],
    hints: ['group_by returns a hash whose keys are the block results.', 'sort each group before you format it.'],
    starter: `def word_index(words)
  # Group, sort each group, then format one line per letter.
end`,
    solution: `def word_index(words)
  words.group_by { |word| word[0].to_s.downcase }
       .sort_by { |letter, _group| letter }
       .map { |letter, group| "#{letter}: #{group.sort.join(", ")}" }
end`,
    tests: [
      { args: [['ant', 'apple', 'bee']], expected: ['a: ant, apple', 'b: bee'] },
      { args: [['Zoe', 'zebra', 'Ada']], expected: ['a: Ada', 'z: Zoe, zebra'] },
      { args: [[]], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-grade',
    title: 'Grade boundary',
    statement: 'Return A for scores at least 90, B for at least 80, C for at least 70, D for at least 60, and F otherwise.',
    difficulty: 'Easy',
    functionName: 'grade',
    params: [{ name: 'score', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Methods', 'Control flow'],
    language: 'ruby',
    examples: [{ input: 'score = 90', output: '"A"' }],
    hints: ['Guard clauses keep the boundaries visible.', 'Order the checks from highest to lowest or use a case expression.'],
    starter: `def grade(score)
  # Return the letter for the score.
end`,
    solution: `def grade(score)
  return "A" if score >= 90
  return "B" if score >= 80
  return "C" if score >= 70
  return "D" if score >= 60
  "F"
end`,
    tests: [
      { args: [90], expected: 'A' },
      { args: [89], expected: 'B' },
      { args: [60], expected: 'D' },
      { args: [59], expected: 'F' }
    ]
  }),
  authoredProblem({
    id: 'rm-clean-tags',
    title: 'Clean a tag list',
    statement: 'Split a comma-separated tag string, trim every tag, drop blanks and duplicates, then return the tags lowercased, sorted, and joined with a comma and a space.',
    difficulty: 'Easy',
    functionName: 'clean_tags',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Strings', 'Chaining'],
    language: 'ruby',
    examples: [{ input: 'text = " Ruby, rails, ,Ruby "', output: '"rails, ruby"' }],
    hints: ['Split, map to strip and downcase, then reject empties.', 'uniq and sort can be chained in either order here.'],
    starter: `def clean_tags(text)
  # Normalize and join the tags.
end`,
    solution: `def clean_tags(text)
  text.to_s.split(",")
      .map { |tag| tag.strip.downcase }
      .reject(&:empty?)
      .uniq
      .sort
      .join(", ")
end`,
    tests: [
      { args: [' Ruby, rails, ,Ruby '], expected: 'rails, ruby' },
      { args: ['one, two, three'], expected: 'one, three, two' },
      { args: [''], expected: '' }
    ]
  }),
  authoredProblem({
    id: 'rm-batch-items',
    title: 'Batch items',
    statement: 'Split items into consecutive groups of at most size. The final group may be smaller. Return an empty array when size is zero or less.',
    difficulty: 'Medium',
    functionName: 'batch_items',
    params: [{ name: 'items', type: 'integer[]' }, { name: 'size', type: 'integer' }],
    returns: { type: 'integer[][]' },
    tags: ['Blocks', 'Enumerable'],
    language: 'ruby',
    examples: [{ input: 'items = [1, 2, 3, 4, 5], size = 2', output: '[[1, 2], [3, 4], [5]]' }],
    hints: ['each_slice yields each group to a block.', 'Convert the enumerator to an array with to_a.'],
    starter: `def batch_items(items, size)
  # Use a block-based grouping method.
end`,
    solution: `def batch_items(items, size)
  return [] if size <= 0
  items.each_slice(size).to_a
end`,
    tests: [
      { args: [[1, 2, 3, 4, 5], 2], expected: [[1, 2], [3, 4], [5]] },
      { args: [[1, 2, 3], 3], expected: [[1, 2, 3]] },
      { args: [[1, 2], 0], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-format-prices',
    title: 'Format prices',
    statement: 'Given prices in cents, return strings such as "$1.25". Keep two decimal places for every value.',
    difficulty: 'Easy',
    functionName: 'format_prices',
    params: [{ name: 'cents', type: 'integer[]' }],
    returns: { type: 'string[]' },
    tags: ['Map', 'Numbers', 'Formatting'],
    language: 'ruby',
    examples: [{ input: 'cents = [125, 5, 1000]', output: '["$1.25", "$0.05", "$10.00"]' }],
    hints: ['map transforms every value.', 'format("%.2f", cents / 100.0) fixes the decimal places.'],
    starter: `def format_prices(cents)
  # Transform each amount into display text.
end`,
    solution: `def format_prices(cents)
  cents.map { |amount| format("$%.2f", amount / 100.0) }
end`,
    tests: [
      { args: [[125, 5, 1000]], expected: ['$1.25', '$0.05', '$10.00'] },
      { args: [[]], expected: [] },
      { args: [[99]], expected: ['$0.99'] }
    ]
  }),
  authoredProblem({
    id: 'rm-valid-events',
    title: 'Filter valid events',
    statement: 'Each row should look like YYYY-MM-DD:name. Return the names of valid rows in their original order, ignoring malformed rows.',
    difficulty: 'Medium',
    functionName: 'valid_events',
    params: [{ name: 'rows', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Select', 'Regular expressions'],
    language: 'ruby',
    examples: [{ input: 'rows = ["2026-01-02:deploy", "bad", "2026-02-03:review"]', output: '["deploy", "review"]' }],
    hints: ['filter_map both selects and transforms in one pass.', 'A strict regex keeps the date and name in capture groups.'],
    starter: `def valid_events(rows)
  # Keep valid rows and return only their event names.
end`,
    solution: `def valid_events(rows)
  rows.filter_map do |row|
    match = row.match(/\\A\\d{4}-\\d{2}-\\d{2}:([a-z_]+)\\z/)
    match && match[1]
  end
end`,
    tests: [
      { args: [['2026-01-02:deploy', 'bad', '2026-02-03:review']], expected: ['deploy', 'review'] },
      { args: [['2026-01-02:deploy', '2026-01-02:Deploy']], expected: ['deploy'] },
      { args: [[]], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-line-total',
    title: 'Line-item total',
    statement: 'Multiply each price by its quantity and return the total. Both arrays have the same length.',
    difficulty: 'Easy',
    functionName: 'line_total',
    params: [{ name: 'prices', type: 'integer[]' }, { name: 'quantities', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Reduce', 'Arrays'],
    language: 'ruby',
    examples: [{ input: 'prices = [125, 300], quantities = [2, 1]', output: '550' }],
    hints: ['zip pairs the arrays by position.', 'reduce with an initial value of 0 is a clear total.'],
    starter: `def line_total(prices, quantities)
  # Pair, multiply, and fold into one number.
end`,
    solution: `def line_total(prices, quantities)
  prices.zip(quantities).reduce(0) { |total, (price, quantity)| total + price * quantity }
end`,
    tests: [
      { args: [[125, 300], [2, 1]], expected: 550 },
      { args: [[], []], expected: 0 },
      { args: [[10, 20, 30], [1, 2, 3]], expected: 140 }
    ]
  })
];
