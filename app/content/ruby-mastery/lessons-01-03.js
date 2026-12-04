import { p, code, shell, sinatra, note, quiz, retrieval, drill, mission, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-01-repl',
    title: 'Start here: Ruby in the REPL',
    summary: 'Run your first expressions, see Ruby as an object system, and learn the 80-minute loop that powers this path.',
    level: 'beginner', minutes: 80, language: 'ruby', tags: ['Ruby', 'REPL', 'Orientation'],
    objectives: [
      'Use a REPL to test one expression at a time.',
      'Predict the difference between integer and float division.',
      'Explain why p is useful while learning.'
    ],
    sections: [
      p('Ruby is a language of small experiments. You type an expression, Ruby evaluates it, and the answer comes back. A REPL (read-eval-print loop) turns that exchange into a conversation. This path uses the same rhythm for all 30 missions: a quick win, a short explanation, a retrieval check, and one problem that makes the idea yours.'),
      code(String.raw`puts RUBY_VERSION
p 7 + 5
p 7 / 2
p 7.0 / 2
p "Ruby".length
p nil`, 'Integer division and float division are different operations. p shows the value Ruby actually produced.'),
      p('Everything you just touched is an object: the number, the string, nil, even the result of an expression. Methods are messages sent to those objects. 7 / 2 asks the integer 7 for a quotient; 7.0 / 2 asks a float. The receiver decides the behaviour, which is the central mental model for the rest of Ruby.'),
      quiz('Which expression produces a Float?', ['7 / 2', '7.0 / 2', '7 + 2', 'nil'], 1, 'One operand is a Float, so Ruby uses floating-point division and returns 3.5.'),
      retrieval('In your own words, what does a REPL do, and why is p more useful than puts when you are checking a value?', 'A REPL reads an expression, evaluates it, prints the result, and waits for the next expression. `p` prints the programmer-facing representation: strings keep their quotes, nil is visible, and arrays show their structure. `puts` is for people reading output.', 'Think about the difference between a value and a display of that value.'),
      code(String.raw`values = [1, 2, 3]
p values.map { |number| number * 10 }
p values`, 'The original array is still [1, 2, 3]. A transformation returns a new object.'),
      note('Common mistake: confusing a value with its display', '`puts nil` prints a blank line, while `p nil` prints nil. When an answer looks empty, ask whether the value is missing or the display method is hiding it. In the REPL, use `p` for inspection and `puts` for the final human-facing output.', 'warn'),
      drill([
        'Predict `p 7 / 2` and `p 7.0 / 2` before running either one.',
        'Change the array to `[2, 4, 6]`, add one inside the block, and prove the receiver did not change.',
        'Write three expressions that return nil, true, and a string; inspect each with `p`.'
      ]),
      mission([
        'Spend 10 minutes: run every example in the REPL and change one value each time.',
        'Write the retrieval answer from memory before revealing the model answer.',
        'Solve the linked problem without looking at its hints. Say the input, output, and boundary aloud.',
        'Break one expression on purpose, read the error, and repair it.',
        'Finish with a three-sentence summary: what Ruby is, how it evaluates code, and what you will practice next.'
      ]),
      quiz('What does p return to the program after it prints?', ['nil', 'true', 'the object it printed', 'the previous line'], 2, 'Printing is a side effect. p returns its argument, which makes it easy to insert into an expression while debugging.'),
      note('Momentum without manipulation', 'This path uses quick wins, visible progress, variable challenge, and a clear next action. It does not use fake urgency, loss-framed streaks, or loot-box randomness. The goal is a durable habit, not a compulsion.', 'note'),
      note('Sparks, combo, and loot', 'Every Book Lab is an editor challenge: clear it for +25 sparks. Checkpoints are +50, and correct quizzes build a combo that makes the next spark bonus bigger. Loot is not random—it is the one Ruby idea from the lab worth keeping. No timer, no punishment for leaving, no fake scarcity. The fun is in the next clear win.', 'tip'),
      bookMap('sections 1.1–1.2', 'You are also learning the study loop used throughout the course.')
    ],
    checkpoint: checkpoint(
      'Print the word Ruby, then print the sum of 2 and 3.',
      'language = "Ruby"\n# print the language, then the sum',
      'Ruby\n5',
      ['puts writes each value on its own line.', 'puts 2 + 3 evaluates the arithmetic before printing.'],
      'language = "Ruby"\nputs language\nputs 2 + 3'
    ),
    problem: 'rm-introduction'
  },
  {
    id: 'rm-02-files',
    title: 'Files, scripts, and the command line',
    summary: 'Move from a one-line experiment to a real Ruby file, then make it behave like a command-line tool.',
    level: 'beginner', minutes: 80, language: 'ruby', tags: ['Ruby', 'Files', 'Shell'],
    objectives: [
      'Run a Ruby program from a file.',
      'Read the first command-line argument safely.',
      'Explain what a shebang and an executable bit do.'
    ],
    sections: [
      p('A REPL is excellent for a question. A file is better for a program you want to keep, test, and run again. The move is small: put Ruby expressions in a file, then ask the ruby command to execute the file from top to bottom.'),
      shell(String.raw`echo 'puts "Hello from a file"' > hello.rb
ruby hello.rb

chmod +x hello.rb
./hello.rb`, 'The chmod line marks the file executable. A shebang inside the file would name the interpreter.'),
      code(String.raw`name = "Ada"
greeting = "Hello, #{name}!"
puts greeting
puts "This file is #{__FILE__}"`, 'A Ruby file is still Ruby: variables, interpolation, and method calls behave the same as in the REPL.'),
      p('A shell script adds a contract with the operating system. The first line, #!/usr/bin/env ruby, tells the system which interpreter to use. Arguments arrive in ARGV. Read them as data: a missing argument should produce a useful fallback, not a stack trace.'),
      quiz('What is ARGV?', ['A Ruby gem', 'An array of command-line arguments', 'The current file name', 'A shell variable'], 1, 'ARGV is an array. ARGV.first is the first argument, and it is nil when no argument was supplied.'),
      retrieval('You have a file called greet.rb and want to run it with the argument Ada. What command do you type, and how does the program read that argument?', 'Run `ruby greet.rb Ada`. Inside the program, `ARGV` is `["Ada"]`; `ARGV.first` returns `"Ada"`, or `nil` when the argument is absent. A guard such as `ARGV.first || "world"` supplies a fallback.'),
      code(String.raw`args = ["Ada", "--verbose"]
name = args.first || "world"
puts "Hello, #{name}!"
puts "You passed #{args.length} argument(s)."`, 'An array stands in for ARGV here. The first element is a String, not a number.'),
      note('Common mistake: treating ARGV like typed data', 'Every command-line argument is a string. `ARGV.first + 1` raises a TypeError because Ruby will not guess that "41" means 41. Validate the shape, then convert deliberately with `Integer` or `to_i`; a failed conversion should produce a useful message.', 'warn'),
      drill([
        'Run the greeting with zero, one, and two arguments; write down what `args.first` returns each time.',
        'Add a second positional argument and print both without using a loop.',
        'Pass a numeric string, convert it with `Integer`, and handle a non-numeric value with a clear fallback.'
      ]),
      mission([
        'Create a file, run it twice, and change one output line between runs.',
        'Add an ARGV fallback and try zero, one, and two arguments.',
        'Answer the retrieval prompt before revealing the model answer.',
        'Solve the linked problem and test the blank-input case.',
        'Write one sentence about why a file is easier to keep than a REPL session.'
      ]),
      quiz('A script starts with #!/usr/bin/env ruby. What is that line for?', ['It prints a comment', 'It makes Ruby start faster', 'It tells the shell which interpreter to use', 'It imports the Ruby standard library'], 2, 'The shebang is read by the operating system when the file is executed directly.'),
      bookMap('sections 1.3–1.4')
    ],
    checkpoint: checkpoint(
      'Use an empty arguments array to choose a fallback name, then print Hello, world!.',
      'args = []\nname = args.first || "world"\n# print the greeting',
      'Hello, world!',
      ['args.first is nil because the array is empty.', 'Use interpolation inside double quotes.'],
      'args = []\nname = args.first || "world"\nputs "Hello, #{name}!"'
    ),
    problem: 'rm-command-greeting'
  },
  {
    id: 'rm-03-first-web',
    title: 'Your first live web app',
    summary: 'See the request/response contract under every web page, then build the smallest Sinatra app that answers a browser.',
    level: 'beginner', minutes: 80, language: 'ruby', tags: ['Ruby', 'Web', 'Sinatra'],
    objectives: [
      'Describe a web request and response in plain language.',
      'Read a minimal Sinatra route.',
      'Recognise a Rack response triple.'
    ],
    sections: [
      p('A browser asks for a URL; a server answers with a status, headers, and a body. Ruby can sit on both sides of that exchange. Sinatra makes the server side small enough to read in one screen, while Rack shows the raw contract underneath.'),
      sinatra(String.raw`require "sinatra"

get "/" do
  "Hello, world!"
end

get "/hello/:name" do
  "Hello, #{params[:name]}!"
end`, 'A route matches a method and a path. The block returns the response body.'),
      shell(String.raw`curl http://localhost:4567/
curl http://localhost:4567/hello/Ada`, 'curl is a browser without a window: it sends a request and prints the response body.'),
      code(String.raw`status = 200
headers = { "content-type" => "text/plain" }
body = ["Hello from Rack"]
response = [status, headers, body]

puts response[0]
puts response[1]["content-type"]
puts response[2].first`, 'Rack describes a response as three values. Sinatra builds this triple for you.'),
      p('Deployment is part of the first chapter because a web app is not real until another machine can reach it. The exact host matters less than the loop: install dependencies, start the server, check the URL, read the logs, and repeat. Never commit secrets; use the host’s environment variables.'),
      quiz('Which status code means a request succeeded?', ['200', '301', '404', '500'], 0, '200 OK is the normal success status. 301 redirects, 404 is missing, and 500 is a server error.'),
      retrieval('Explain a web request and response as if you were describing a restaurant order. Where do the method, path, status, and body fit?', 'The method and path are the order: what you want and where you want it. The status says whether the kitchen could fulfil it. Headers are notes about the order, and the body is what comes back. A 200 with an HTML body is a normal successful response.'),
      code(String.raw`status = 404
headers = { "content-type" => "text/plain" }
body = ["Not found"]
response = [status, headers, body]
p response`, 'A Rack response is ordinary data: an integer, a hash, and an array of strings.'),
      note('Common mistake: returning a full response from a route', 'A Sinatra route block returns the body, not `[status, headers, body]`. Sinatra builds the triple for you. If you return an array by accident, the browser receives a string representation of that array. Use `status`, `headers`, and `body` helpers inside the route when you need to change the defaults.', 'warn'),
      drill([
        'Change the status to 201 and the body to "Created"; print all three parts.',
        'Write the route that would produce a 404 body for an unknown path, without starting a server.',
        'Explain which part of the triple a browser renders and which parts it mostly hides.'
      ]),
      mission([
        'Read the Sinatra app aloud: route, params, block, response.',
        'Run the Rack triple and change the status and body.',
        'Use the retrieval prompt to explain the request/response contract without notes.',
        'Solve the query-string problem and test a missing key.',
        'Write down one thing you would check before deploying any web app.'
      ]),
      quiz('What does the block in a Sinatra route return?', ['A Ruby file', 'The response body', 'The HTTP method', 'A status code only'], 1, 'Sinatra uses the block’s return value as the body, then wraps it in status and headers.'),
      bookMap('section 1.5, including deployment')
    ],
    checkpoint: checkpoint(
      'Build a Rack-style response with status 201 and body Created. Print the status, then the first body value.',
      'response = [201, { "content-type" => "text/plain" }, ["Created"]]\n# print the status and the first body value',
      '201\nCreated',
      ['The status is response[0].', 'The body is an array, so take its first element.'],
      'response = [201, { "content-type" => "text/plain" }, ["Created"]]\nputs response[0]\nputs response[2].first'
    ),
    problem: 'rm-query-value'
  }
];
