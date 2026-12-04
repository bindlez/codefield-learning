import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    id: 'rm-line-stats',
    title: 'Line statistics',
    statement: 'Return a summary in the form "lines=<n> words=<n>" for the text. Count non-empty lines and whitespace-separated words.',
    difficulty: 'Easy',
    functionName: 'line_stats',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Files', 'Shell', 'Strings'],
    language: 'ruby',
    examples: [{ input: 'text = "one two\nthree\n"', output: '"lines=2 words=3"' }],
    hints: ['split lines and reject blank ones.', 'split without an argument separates on whitespace.'],
    starter: `def line_stats(text)
  # Count useful lines and words, then format the summary.
end`,
    solution: `def line_stats(text)
  lines = text.to_s.lines.map(&:strip).reject(&:empty?)
  "lines=#{lines.length} words=#{text.to_s.split.length}"
end`,
    tests: [
      { args: ['one two\nthree\n'], expected: 'lines=2 words=3' },
      { args: ['single'], expected: 'lines=1 words=1' },
      { args: [''], expected: 'lines=0 words=0' }
    ]
  }),
  authoredProblem({
    id: 'rm-url-origin',
    title: 'URL origin',
    statement: 'Return the scheme, host, and non-default port of a URL, without a path or query. Omit the port when it is the default for the scheme.',
    difficulty: 'Medium',
    functionName: 'url_origin',
    params: [{ name: 'url', type: 'string' }],
    returns: { type: 'string' },
    tags: ['URLs', 'Parsing', 'Web'],
    language: 'ruby',
    examples: [{ input: 'url = "https://example.com/docs?page=2"', output: '"https://example.com"' }],
    hints: ['URI.parse gives you scheme, host, and port.', 'The default port is 443 for https and 80 for http.'],
    starter: `require "uri"\n\ndef url_origin(url)\n  # Parse the URL and rebuild the origin.\nend`,
    solution: `require "uri"\n\ndef url_origin(url)\n  uri = URI.parse(url)\n  origin = "#{uri.scheme}://#{uri.host}"\n  default = uri.scheme == "https" ? 443 : 80\n  origin += ":#{uri.port}" unless uri.port == default\n  origin\nend`,
    tests: [
      { args: ['https://example.com/docs?page=2'], expected: 'https://example.com' },
      { args: ['http://localhost:8080/a'], expected: 'http://localhost:8080' },
      { args: ['https://example.com:8443/'], expected: 'https://example.com:8443' }
    ]
  }),
  authoredProblem({
    id: 'rm-parse-options',
    title: 'Parse command-line options',
    statement: 'Parse an argument array into sorted "key=value" entries. A flag with no following value is true; a following token that does not start with -- is its value.',
    difficulty: 'Medium',
    functionName: 'parse_options',
    params: [{ name: 'args', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['CLI', 'ARGV', 'Parsing'],
    language: 'ruby',
    examples: [{ input: 'args = ["--name", "Ada", "--verbose"]', output: '["name=Ada", "verbose=true"]' }],
    hints: ['Walk the array with an index so you can consume a value.', 'Skip tokens that do not start with --.'],
    starter: `def parse_options(args)
  # Collect option names and values, then sort the entries.
end`,
    solution: `def parse_options(args)
  options = {}
  index = 0
  while index < args.length
    token = args[index]
    if token.start_with?("--")
      key = token[2..]
      following = args[index + 1]
      if following && !following.start_with?("--")
        options[key] = following
        index += 1
      else
        options[key] = "true"
      end
    end
    index += 1
  end
  options.map { |key, value| "#{key}=#{value}" }.sort
end`,
    tests: [
      { args: [['--name', 'Ada', '--verbose']], expected: ['name=Ada', 'verbose=true'] },
      { args: [['--port', '8080']], expected: ['port=8080'] },
      { args: [['file.txt']], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-html-links',
    title: 'Extract HTML links',
    statement: 'Return every unique href value in the HTML, sorted alphabetically. Handle both single and double quotes.',
    difficulty: 'Medium',
    functionName: 'html_links',
    params: [{ name: 'html', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['HTML', 'Regular expressions', 'Web'],
    language: 'ruby',
    examples: [{ input: 'html = \'<a href="/docs">Docs</a><a href="/about">About</a>\'', output: '["/about", "/docs"]' }],
    hints: ['scan with a capture group returns arrays of captures.', 'flatten, uniq, and sort the results.'],
    starter: `def html_links(html)
  # Find href values, then deduplicate and sort them.
end`,
    solution: `def html_links(html)
  html.to_s.scan(/href=["']([^"']+)["']/).flatten.uniq.sort
end`,
    tests: [
      { args: ['<a href="/docs">Docs</a><a href="/about">About</a>'], expected: ['/about', '/docs'] },
      { args: ["<a href='/docs'>Docs</a><a href=\"/docs\">Again</a>"], expected: ['/docs'] },
      { args: ['<p>no links</p>'], expected: [] }
    ]
  }),
  authoredProblem({
    id: 'rm-route-response',
    title: 'Mini router',
    statement: 'Return the response body for GET /, GET /health, or GET /hello/:name. Return "404" for an unknown path and "405" for a non-GET method.',
    difficulty: 'Medium',
    functionName: 'route_response',
    params: [{ name: 'method', type: 'string' }, { name: 'path', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Web', 'Sinatra', 'Routing'],
    language: 'ruby',
    examples: [{ input: 'method = "GET", path = "/hello/Ada"', output: '"Hello, Ada!"' }],
    hints: ['Check the method first, then match the path shapes.', 'A path segment can be captured with a regular expression.'],
    starter: `def route_response(method, path)
  # Match the method and path, then return the body.
end`,
    solution: `def route_response(method, path)
  return "405" unless method == "GET"
  return "Hello, world!" if path == "/"
  return "ok" if path == "/health"

  match = path.match(%r{\\A/hello/([A-Za-z0-9_-]+)\\z})
  match ? "Hello, #{match[1]}!" : "404"
end`,
    tests: [
      { args: ['GET', '/'], expected: 'Hello, world!' },
      { args: ['GET', '/hello/Ada'], expected: 'Hello, Ada!' },
      { args: ['GET', '/missing'], expected: '404' },
      { args: ['POST', '/'], expected: '405' }
    ]
  }),
  authoredProblem({
    id: 'rm-order-summary',
    title: 'Capstone: order summary',
    statement: 'Each row is "name:quantity:unit_cents". Return one "name:total_cents" entry per customer, sorted by total descending and name ascending. Skip malformed rows.',
    difficulty: 'Hard',
    functionName: 'order_summary',
    params: [{ name: 'rows', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Capstone', 'Hashes', 'Parsing', 'Sorting'],
    language: 'ruby',
    examples: [{ input: 'rows = ["Ada:2:125", "Grace:1:300", "Ada:1:50"]', output: '["Ada:300", "Grace:300"]' }],
    hints: ['Parse all three fields and skip a row that does not have them.', 'Total by customer in a hash, then sort by [-total, name].'],
    starter: `def order_summary(rows)
  # Parse rows, total by customer, then format a sorted report.
end`,
    solution: `def order_summary(rows)
  totals = rows.each_with_object(Hash.new(0)) do |row, result|
    name, quantity, cents = row.split(":", 3)
    next unless name && quantity && cents
    next unless quantity.match?(/\\A\\d+\\z/) && cents.match?(/\\A\\d+\\z/)
    result[name] += quantity.to_i * cents.to_i
  end
  totals.sort_by { |name, total| [-total, name] }
        .map { |name, total| "#{name}:#{total}" }
end`,
    tests: [
      { args: [['Ada:2:125', 'Grace:1:300', 'Ada:1:50']], expected: ['Ada:300', 'Grace:300'] },
      { args: [['Ada:bad', 'Grace:2:100']], expected: ['Grace:200'] },
      { args: [[]], expected: [] }
    ]
  })
];
