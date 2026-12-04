import { p, code, sinatra, shell, erb, note, quiz, retrieval, mission, drill, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-28-sinatra',
    title: 'A live web app with Sinatra',
    summary: 'Read a route, understand params, and see the Rack request/response contract underneath the framework.',
    level: 'advanced', minutes: 80, language: 'ruby', tags: ['Ruby', 'Sinatra', 'Web', 'Rack'],
    objectives: [
      'Read and write a minimal Sinatra route.',
      'Use a named route parameter.',
      'Map a route response onto a Rack status, headers, and body.'
    ],
    sections: [
      p('A web app is a loop: a request arrives, a route matches, a block returns a body, and the server writes a response. Sinatra makes the middle of that loop small enough to read in one screen. The framework is not magic; it is a layer over Rack, which standardises the request and response shapes.'),
      sinatra(String.raw`require "sinatra"

get "/" do
  "Hello, world!"
end

get "/health" do
  "ok"
end

get "/hello/:name" do
  "Hello, #{params[:name]}!"
end`, 'The route block returns the body. params holds named segments and query values.'),
      shell(String.raw`ruby app.rb
curl http://localhost:4567/
curl http://localhost:4567/hello/Ada
curl -i http://localhost:4567/missing`, 'curl -i shows the status line and headers as well as the body.'),
      p('Rack describes a request as a hash-like environment and a response as a triple: status, headers, and a body that responds to each. Once you see the triple, every framework feature becomes a convenience rather than a mystery. A 404 is not a special object; it is a status with a body.'),
      erb(String.raw`<h1><%= @title %></h1>
<ul>
  <% @links.each do |link| %>
    <li><%= link %></li>
  <% end %>
</ul>`, 'ERB is HTML with Ruby. <% %> runs code; <%= %> writes the result. A layout wraps a page with the shared header and footer.'),
      sinatra(String.raw`get "/palindrome" do
  erb :palindrome
end

post "/palindrome" do
  @phrase = params[:phrase].to_s
  normalized = @phrase.downcase.gsub(/[^a-z0-9]/, "")
  @palindrome = normalized == normalized.reverse
  erb :palindrome
end`, 'The form posts a phrase. The route normalizes it, compares it with its reverse, and renders the same page with the result.'),
      code(String.raw`def route_response(method, path)
  return "405" unless method == "GET"
  return "Hello, world!" if path == "/"
  return "ok" if path == "/health"

  match = path.match(%r{\A/hello/([A-Za-z0-9_-]+)\z})
  match ? "Hello, #{match[1]}!" : "404"
end

puts route_response("GET", "/hello/Ada")`, 'This is the routing decision without a server, which makes it easy to test.'),
      quiz('Which status code means the route does not exist?', ['200', '301', '404', '500'], 2, '404 Not Found means no resource matched the request.'),
      retrieval('Explain how a named route such as `/hello/:name` turns a URL into a value inside the block.', 'Sinatra matches the path shape, captures the segment where `:name` appears, and stores it in `params[:name]`. The block can then read the value like a hash lookup. The route owns the shape; the block owns the response.'),
      mission([
        'Run the Sinatra app locally and request all three routes.',
        'Request a missing route with curl -i and read the status line.',
        'Answer the retrieval prompt from memory.',
        'Solve the mini-router problem and test a POST request.',
        'Write one sentence about what Rack adds under Sinatra.'
      ]),
      quiz('What does a Sinatra route block return?', ['A status code only', 'The response body', 'A Rack server', 'A new route'], 1, 'The block’s return value becomes the response body, which Sinatra wraps in status and headers.'),
      note('Deploy is a loop, not a ceremony', 'Install, start, request, read the log, fix, repeat. Keep secrets in environment variables, never in the repository. A live URL is useful only after the request/response loop is understood.', 'note'),
      note('Common mistake: treating params as typed data', 'Everything in `params` arrives as a string, including `"0"`, `"false"`, and `""`. `params[:page] + 1` raises, and `if params[:draft]` is true even for the string `"false"`. Convert at the boundary, then let the route work with real integers and booleans.', 'warn'),
      drill([
        'Run the app and request `/hello/Ada`, `/hello/`, and a POST to `/hello/Ada`. Read each status.',
        'Add a route that reads an integer query parameter and returns 400 for a non-number.',
        'Write the Rack triple for a 201 response with a JSON content type and a one-line body.',
        'Test the mini router with a missing path, a trailing slash, and a bad method.'
      ]),
      bookMap('chapter 10, sections 10.1–10.5')
    ],
    checkpoint: checkpoint(
      'Return the body for GET /hello/Ada using the mini router. Print Hello, Ada!.',
      'def route_response(method, path)\n  # handle GET /hello/:name\nend\n\nputs route_response("GET", "/hello/Ada")',
      'Hello, Ada!',
      ['Return 405 for a non-GET method.', 'Match the path with a regular expression and capture the name.'],
      'def route_response(method, path)\n  return "405" unless method == "GET"\n  match = path.match(%r{\\A/hello/([A-Za-z0-9_-]+)\\z})\n  match ? "Hello, #{match[1]}!" : "404"\nend\n\nputs route_response("GET", "/hello/Ada")'
    ),
    problem: 'rm-route-response'
  },
  {
    id: 'rm-29-web-audit',
    title: 'Capstone: audit a web page',
    summary: 'Treat HTML as input data, extract the links you need, and report on a page without pretending a regex is a browser.',
    level: 'advanced', minutes: 80, language: 'ruby', tags: ['Ruby', 'HTML', 'Web', 'Project'],
    objectives: [
      'Extract href values from a known HTML fragment.',
      'Deduplicate and sort the links.',
      'State the limits of regex extraction and when to use a parser.'
    ],
    sections: [
      p('A web page is data, but it is data with a grammar. For a controlled fragment, a narrow pattern can pull out the links you need. For arbitrary pages, use an HTML parser: malformed markup, comments, scripts, and nested quotes will defeat a clever regex. Knowing which situation you are in is the real skill.'),
      code(String.raw`html = '<a href="/docs">Docs</a><a href="/about">About</a>'
links = html.scan(/href=["']([^"']+)["']/).flatten.uniq.sort
p links`, 'The capture group returns just the href value. uniq removes duplicates; sort makes the report stable.'),
      p('A useful audit reports what it found and what it ignored. Count links, list unique destinations, and keep the source fragment or URL with the result. Do not fetch pages in a tight loop, ignore robots rules, or hammer a site. A polite tool is a tool someone will let you run twice.'),
      code(String.raw`base = "https://example.com"
paths = ["/docs", "/about", "/docs"]
absolute = paths.uniq.map { |path| "#{base}#{path}" }
p absolute`, 'A base URL plus a path is enough for a simple report. URI.join handles the general case.'),
      quiz('What does scan return when the pattern has one capture group?', ['A string', 'An array of arrays of captures', 'A boolean', 'A hash'], 1, 'scan returns an array with one entry per match; each entry is an array of the captured groups.'),
      retrieval('When is a regular expression an acceptable way to extract links, and when must you use an HTML parser?', 'A narrow regex is acceptable for a known, controlled fragment where the href format is stable. Use a parser for arbitrary or untrusted HTML, because comments, scripts, nested quotes, and malformed tags can create false or missed matches. The parser models the document; the regex only models your hope.'),
      mission([
        'Run the link extraction and add a duplicate and a single-quoted link.',
        'Build absolute URLs from a base and the unique paths.',
        'Answer the retrieval prompt before revealing it.',
        'Solve the HTML-link problem and test a page with no links.',
        'Write one sentence about a limit you would document for this tool.'
      ]),
      quiz('Which method removes duplicate array values?', ['compact', 'uniq', 'flatten', 'sort'], 1, 'uniq returns a new array with duplicates removed.'),
      note('Report the shape, not just the count', 'A count without the list is hard to trust. Return the unique links, sorted, so a reader can verify the result and spot an unexpected destination.', 'note'),
      note('Common mistake: trusting a regex on arbitrary HTML', 'A pattern that works on a hand-written fragment can miss links split across lines, inside comments, or in attributes with escaped quotes. For untrusted pages, parse the document and select anchors. For a controlled fragment, keep the regex narrow and write down what it ignores.', 'warn'),
      drill([
        'Add a duplicate link, a single-quoted link, and a comment containing an href; see what the regex catches.',
        'Count links and list unique destinations; make the output stable with sort.',
        'Join each path to a base URL and explain what happens to an absolute href.',
        'Write a paragraph that states the tool’s input contract and one known limitation.'
      ]),
      bookMap('section 9.3 and chapter 10\'s ERB context')
    ],
    checkpoint: checkpoint(
      'Extract the unique links, sort them, and print one per line.',
      'html = \'<a href="/docs">Docs</a><a href="/about">About</a><a href="/docs">Again</a>\'\n# extract, deduplicate, sort, print',
      '/about\n/docs',
      ['scan with a capture group, then flatten.', 'uniq and sort before printing.'],
      'html = \'<a href="/docs">Docs</a><a href="/about">About</a><a href="/docs">Again</a>\'\nlinks = html.scan(/href=["\']([^"\']+)["\']/).flatten.uniq.sort\nputs links'
    ),
    problem: 'rm-html-links'
  },
  {
    id: 'rm-30-final',
    title: 'Final boss: ship a small Ruby program',
    summary: 'Combine parsing, hashes, enumerable pipelines, sorting, and testing into one program you can explain and defend.',
    level: 'advanced', minutes: 80, language: 'ruby', tags: ['Ruby', 'Capstone', 'Review', 'Boss fight'],
    objectives: [
      'Build a complete data pipeline from raw strings to a sorted report.',
      'Explain every step and its failure mode.',
      'Write a small test for the boundary that matters most.'
    ],
    sections: [
      p('The final mission is not a new chapter. It is a chance to use the whole language on one problem without hiding behind a framework. You will parse rows, total by customer, sort with a deliberate tie-breaker, and format a report. Every step is something you have already done; the work is keeping the whole pipeline clear.'),
      code(String.raw`rows = ["Ada:2:125", "Grace:1:300", "Ada:1:50"]
totals = rows.each_with_object(Hash.new(0)) do |row, result|
  name, quantity, cents = row.split(":", 3)
  next unless name && quantity && cents
  next unless quantity.match?(/\A\d+\z/) && cents.match?(/\A\d+\z/)
  result[name] += quantity.to_i * cents.to_i
end

report = totals.sort_by { |name, total| [-total, name] }
               .map { |name, total| "#{name}:#{total}" }
p report`, 'Malformed rows are skipped. The sort puts the largest total first, then breaks ties by name.'),
      p('A complete program has three layers: input parsing, domain calculation, and presentation. Keep them separate enough to test. The parser should reject malformed input explicitly. The calculation should not know about strings from a file. The formatter should not decide what a valid row is.'),
      quiz('Which structure is the best fit for totals keyed by customer name?', ['An array of arrays only', 'A hash with a default value', 'A single string', 'A boolean'], 1, 'A hash maps each customer to a running total; a default of zero removes the missing-key special case.'),
      retrieval('Teach the whole pipeline back in under a minute: parsing, validation, aggregation, sorting, formatting. Name one failure mode for each step.', 'Parsing splits each row into name, quantity, and cents; a failure mode is a missing field. Validation rejects non-numeric quantities and prices; a failure mode is accepting a negative or blank value. Aggregation multiplies and adds into a hash; a failure mode is overwriting instead of accumulating. Sorting uses total descending and name ascending; a failure mode is an unstable tie. Formatting turns each pair into one line; a failure mode is inconsistent spacing.'),
      mission([
        'Run the final pipeline and add a malformed row.',
        'Write one test for a zero quantity and one for a tie.',
        'Answer the retrieval prompt out loud before revealing it.',
        'Solve the order-summary problem and test empty input.',
        'Write a three-sentence retrospective: what you can build, what you still need to look up, and what you will build next.'
      ]),
      quiz('What is the first thing to check when a pipeline returns an unexpected result?', ['Rewrite the whole pipeline', 'Inspect the input and the first intermediate value', 'Add more gems', 'Change the sort order'], 1, 'Inspect the boundary and the first transformation; most bugs are visible there.'),
      note('Final boss · the real win', 'You can read a Ruby program, change it, test it, and explain why it works. That is the durable outcome. The next step is to build something small that you actually want, then return to the path for spaced review.', 'warn'),
      note('Common mistake: letting to_i hide malformed input', '`"abc".to_i` is 0, so a malformed quantity can silently become a free item. Validate with a regex or `Integer(value, exception: false)` before conversion. A parser that skips bad rows is fine; a parser that converts them to zero is lying about the data.', 'warn'),
      drill([
        'Add a row with a non-numeric quantity and one with a missing field; decide whether to skip or raise.',
        'Test the sort tie-breaker with two customers who have the same total.',
        'Split the pipeline into `parse`, `total`, and `format` methods, then test each one alone.',
        'Write a three-sentence README for the program: input, output, and one limitation.'
      ]),
      bookMap('sections 10.5–10.6 and a full-course review')
    ],
    checkpoint: checkpoint(
      'Total each customer and print the report. Ada has 2 × 125 plus 1 × 50; Grace has 1 × 300.',
      'rows = ["Ada:2:125", "Grace:1:300", "Ada:1:50"]\n# parse, total, sort, format',
      'Ada:300\nGrace:300',
      ['Use a hash with a default of 0.', 'Sort by [-total, name] so ties are alphabetical.'],
      'rows = ["Ada:2:125", "Grace:1:300", "Ada:1:50"]\ntotals = rows.each_with_object(Hash.new(0)) do |row, result|\n  name, quantity, cents = row.split(":", 3)\n  next unless name && quantity && cents\n  result[name] += quantity.to_i * cents.to_i\nend\nreport = totals.sort_by { |name, total| [-total, name] }.map { |name, total| "#{name}:#{total}" }\nputs report'
    ),
    problem: 'rm-order-summary'
  }
];
