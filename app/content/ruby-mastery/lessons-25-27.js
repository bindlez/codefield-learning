import { p, code, shell, note, quiz, retrieval, mission, drill, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-25-shell',
    title: 'Ruby as a shell tool',
    summary: 'Read standard input, count lines and words, and use the shell as a composable interface.',
    level: 'advanced', minutes: 80, language: 'ruby', tags: ['Ruby', 'Shell', 'Files', 'CLI'],
    objectives: [
      'Read a stream from standard input.',
      'Count lines and words without loading a huge file.',
      'Explain why a small program with a clean stdin/stdout contract composes well.'
    ],
    sections: [
      p('A Unix program is useful when it reads a stream, writes a stream, and says little else. Ruby can be that kind of program. Standard input arrives in $stdin; standard output is puts; standard error is $stderr. Keeping those separate lets a shell pipe the output into another tool while errors remain visible.'),
      shell(String.raw`printf "one two\nthree\n" | ruby -e 'lines = $stdin.readlines; puts "lines=#{lines.length} words=#{lines.join.split.length}"'
printf "a\nb\n" | ruby -ne 'BEGIN { n = 0 }; n += 1; END { puts n }'`, 'The -n flag wraps the program in a read loop. The BEGIN and END blocks run once.'),
      p('The first version reads every line into memory. The second processes one line at a time with -n. For a large log, the streaming version is the safer default. The contract is the same: text in, a compact summary out.'),
      code(String.raw`text = "one two\nthree\n"
lines = text.lines.map(&:strip).reject(&:empty?)
puts "lines=#{lines.length} words=#{text.split.length}"`, 'The same logic as a normal Ruby method, which is easier to test.'),
      quiz('Where does a shell pipeline send the output of one program into the next?', ['$stderr', 'Standard output, through a pipe', 'The clipboard', 'A temporary file always'], 1, 'The pipe connects the first program’s stdout to the second program’s stdin.'),
      retrieval('Why should a command-line tool send errors to stderr instead of stdout? What breaks when it does not?', 'Stdout is the data channel; stderr is the diagnostics channel. If errors go to stdout, a downstream program may treat an error message as valid input, and a pipe can silently produce corrupt output. Separating them lets the user redirect data and still see errors on the terminal.'),
      mission([
        'Run the shell examples and change the input.',
        'Write a Ruby one-liner that counts only non-empty lines.',
        'Answer the retrieval prompt from memory.',
        'Solve the line-statistics problem and test an empty string.',
        'Write one sentence about why stdin/stdout is a durable interface.'
      ]),
      quiz('Which stream is standard error?', ['$stdin', '$stdout', '$stderr', 'ARGV'], 2, '$stderr is for diagnostics; it stays visible when stdout is redirected.'),
      note('Small tools compose', 'A program that does one transformation well can be chained with other small tools. That is often more flexible than one large program with many flags.', 'note'),
      note('Common mistake: reading the whole stream when one line will do', '`$stdin.readlines` waits for the stream to end and keeps every line. `-n` processes one line at a time, so a huge log starts producing output immediately. Use `readlines` for a small deliberate payload, not as the default shape of a filter.', 'warn'),
      drill([
        'Run the line counter with an empty stream and with a stream that has only blank lines.',
        'Rewrite the one-liner with `-n` and a running counter; compare memory behaviour in words.',
        'Send a warning to `$stderr` and confirm it stays visible when stdout goes to a file.',
        'Build a three-command pipeline where each command does one transformation.'
      ]),
      bookMap('sections 9.1–9.2')
    ],
    checkpoint: checkpoint(
      'Count the non-empty lines and the words, then print lines=2 words=3.',
      'text = "one two\nthree\n"\n# count non-empty lines and words',
      'lines=2 words=3',
      ['lines gives you each line.', 'Reject lines that are empty after strip.'],
      'text = "one two\nthree\n"\nlines = text.lines.map(&:strip).reject(&:empty?)\nputs "lines=#{lines.length} words=#{text.split.length}"'
    ),
    problem: 'rm-line-stats'
  },
  {
    id: 'rm-26-urls',
    title: 'URLs are structured data',
    summary: 'Parse a URL instead of splitting it by hand, and keep the origin separate from the path and query.',
    level: 'advanced', minutes: 80, language: 'ruby', tags: ['Ruby', 'URLs', 'Web'],
    objectives: [
      'Parse a URL with URI.parse.',
      'Read scheme, host, port, path, and query separately.',
      'Rebuild an origin without the path or query.'
    ],
    sections: [
      p('A URL looks like a string but behaves like a small data structure. Scheme, user info, host, port, path, query, and fragment each have rules. URI.parse gives you those parts without a fragile split on colons and slashes.'),
      code(String.raw`require "uri"

url = "https://example.com:8443/docs?page=2#top"
uri = URI.parse(url)

puts uri.scheme
puts uri.host
puts uri.port
puts uri.path
puts uri.query
puts uri.fragment`, 'The port is an integer. The path and query are separate fields.'),
      p('An origin is the scheme, host, and port. Two URLs with the same origin can share cookies and browser storage; a different port is a different origin. Rebuilding the origin is a common job for redirects, allowlists, and API clients. Do not compare whole URLs when the question is whether the origin matches.'),
      quiz('What does URI.parse return?', ['A String', 'A URI object with named parts', 'A hash of query parameters only', 'An HTTP response'], 1, 'URI.parse returns a URI object whose methods expose the parts.'),
      retrieval('Why is comparing full URL strings a weak way to decide whether two requests share an origin?', 'Full URLs include paths, queries, and fragments that do not affect the origin. Two different pages on the same scheme, host, and port share an origin even though their URL strings differ. Comparing full strings would incorrectly treat them as different origins. Parse the URL and compare scheme, host, and port.'),
      mission([
        'Parse three URLs with different ports and paths.',
        'Print the query string and then split it into key/value pairs.',
        'Answer the retrieval prompt before revealing it.',
        'Solve the URL-origin problem and test a default port.',
        'Write one sentence about what an origin does not include.'
      ]),
      quiz('Which part identifies the protocol in https://example.com?', ['host', 'scheme', 'path', 'query'], 1, 'The scheme is https; the host is example.com.'),
      note('Common mistake: rebuilding a URL by hand', 'Concatenating `scheme + "://" + host + path` loses user info, IPv6 brackets, default ports, and escaping rules. `URI.join` and the URI object handle those cases. Split only when you are reading a known field; rebuild with `URI` when the result must be a valid URL.', 'warn'),
      drill([
        'Parse URLs with a default port, an explicit port, a query, and a fragment; print every part.',
        'Compare the origins of two paths on the same host and one URL on a different port.',
        'Use `URI.join` to combine a base with a relative path and a query.',
        'Decode a query string into key/value pairs, then rebuild it in a stable order.'
      ]),
      bookMap('section 9.2, reading from URLs')
    ],
    checkpoint: checkpoint(
      'Parse the URL and print its origin without the path: https://example.com.',
      'require "uri"\nurl = "https://example.com/docs?page=2"\n# print scheme://host',
      'https://example.com',
      ['URI.parse exposes scheme and host.', 'Interpolate both into a string.'],
      'require "uri"\nurl = "https://example.com/docs?page=2"\nuri = URI.parse(url)\nputs "#{uri.scheme}://#{uri.host}"'
    ),
    problem: 'rm-url-origin'
  },
  {
    id: 'rm-27-cli-html',
    title: 'CLI options and HTML links',
    summary: 'Give a script a small, predictable interface, then extract structured data from markup.',
    level: 'advanced', minutes: 80, language: 'ruby', tags: ['Ruby', 'CLI', 'HTML', 'Parsing'],
    objectives: [
      'Parse a simple --key value interface.',
      'Keep option parsing separate from the work.',
      'Extract href values from HTML with a narrow pattern.'
    ],
    sections: [
      p('A command-line interface is an API for humans. Short flags are convenient; long flags are readable; defaults should be safe. Parse the arguments once at the edge, turn them into a configuration object or hash, and pass that into the work. The core method should not know where the values came from.'),
      shell(String.raw`ruby greet.rb --name Ada --shout
ruby greet.rb --name Ada`, 'A missing optional flag should have a documented default, not a stack trace.'),
      code(String.raw`def parse_options(args)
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
end

p parse_options(["--name", "Ada", "--verbose"])`, 'A flag with no value becomes true. A following token becomes the value.'),
      p('HTML is not regular enough for a clever regex in general, but a narrow extraction can be honest when the input is controlled. Match the attribute you need, capture its value, and state the limitation. For arbitrary pages, use a real parser; for a known fragment, a small pattern is fine.'),
      code(String.raw`html = '<a href="/docs">Docs</a><a href="/about">About</a>'
links = html.scan(/href=["']([^"']+)["']/).flatten.uniq.sort
p links`, 'The capture group returns only the href value, not the whole tag.'),
      note('The DOM tool the book uses', 'The book reaches for Nokogiri when it needs a real document tree: `Nokogiri::HTML(html)` lets you search nodes and change attributes without guessing at markup. This mission stays with a narrow string extraction so it runs with no gem, but the decision rule is the same: use a parser when the document is arbitrary, and a small pattern when the fragment is under your control.', 'note'),
      quiz('What does ARGV contain?', ['The current file name', 'The command-line arguments after the script name', 'The environment variables', 'The Ruby version'], 1, 'ARGV is an array of the arguments passed after the script name.'),
      retrieval('Why should option parsing happen at the edge of a CLI program instead of inside the method that does the work?', 'The core method should accept ordinary values and stay easy to test and reuse. Parsing strings from ARGV is a boundary concern with its own failure modes. Keeping it at the edge means the work can be called from a test, a web request, or another script without pretending to be a command line.'),
      mission([
        'Run a script with zero, one, and two options.',
        'Change the parser to treat a missing value as an error and compare the interface.',
        'Answer the retrieval prompt from memory.',
        'Solve the option-parsing problem and test a positional argument.',
        'Write one sentence about when HTML needs a real parser instead of a regex.'
      ]),
      quiz('Which method returns every regex match in a string?', ['match', 'scan', 'gsub', 'split'], 1, 'scan returns all matches; match returns only the first match object.'),
      note('Common mistake: treating a flag value as another flag', 'A parser that assumes every token after `--name` is a value will swallow `--verbose` as the name. Check whether the next token starts with `--` before consuming it. This one boundary is where most tiny CLI parsers become surprising.', 'warn'),
      drill([
        'Parse `--name Ada --verbose` and `--name --verbose`; print both option hashes.',
        'Add a required `--name` check and return a clear error when it is missing.',
        'Extract links from single-quoted, double-quoted, and unquoted hrefs; note which pattern fails.',
        'Write a one-paragraph limitation note for using a regex on arbitrary HTML.'
      ]),
      bookMap('section 9.3, DOM manipulation at the command line')
    ],
    checkpoint: checkpoint(
      'Parse the options and print them sorted as name=Ada and verbose=true, one per line.',
      'args = ["--name", "Ada", "--verbose"]\n# parse and print each entry',
      'name=Ada\nverbose=true',
      ['Walk the array with an index.', 'A flag with no following value becomes true.'],
      'args = ["--name", "Ada", "--verbose"]\noptions = {}\nindex = 0\nwhile index < args.length\n  token = args[index]\n  if token.start_with?("--")\n    key = token[2..]\n    following = args[index + 1]\n    if following && !following.start_with?("--")\n      options[key] = following\n      index += 1\n    else\n      options[key] = "true"\n    end\n  end\n  index += 1\nend\noptions.map { |key, value| "#{key}=#{value}" }.sort.each { |entry| puts entry }'
    ),
    problem: 'rm-parse-options'
  }
];
