import { p, rust, broken, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rsd-26-interpreter',
    title: 'Seminar 26 · An interpreter makes semantics executable',
    summary: 'Represent a program as data, give it an environment, and evaluate it with explicit errors instead of a pile of special cases.',
    level: 'advanced',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Interpreter', 'AST', 'Recursion'],
    objectives: [
      'Separate syntax (an AST) from semantics (an evaluator).',
      'Evaluate recursive expressions with owned and borrowed data.',
      'Represent runtime failures as values and test the evaluator without a parser.'
    ],
    sections: [
      note('Capstone thread · the expression service', 'This evaluator is the core of the five-seminar capstone. Seminar 27 adds source spans and a diagnostic renderer; 28 puts the evaluator behind a request/response service; 29 bounds that service with timeouts and limits; 30 packages it as a binary with an operational contract. The runnable shared project is `examples/rust-deep-capstone`; its `src/expr.rs` is the full version of this tree and parser, and each later seminar adds a module rather than starting over. The snippets here are simplified excerpts so each idea fits on one screen.', 'note'),
      p('An interpreter is the clearest proof that a program is data. Once you can represent `2 + 3 * 4` as a tree, you can evaluate it, pretty-print it, optimise it, or send it over a network. The parser is only the front door. The durable idea is the separation between the shape of a program and what that shape means. A test can evaluate a tree without a parser, and a parser can be tested by comparing trees, which makes both halves easier to trust.'),
      p('Start with an abstract syntax tree. Each enum variant is one kind of expression, and recursive variants hold `Box<Expr>` because a value cannot contain itself without an indirection. The evaluator is then a `match` over the tree. If you find yourself writing a long chain of string checks, you have skipped the AST and made the parser do the interpreter\'s job.'),
      rust(String.raw`#[derive(Debug)]
enum Expr {
    Number(i32),
    Add(Box<Expr>, Box<Expr>),
    Mul(Box<Expr>, Box<Expr>),
    Neg(Box<Expr>),
}

fn eval(expr: &Expr) -> Result<i32, String> {
    match expr {
        Expr::Number(value) => Ok(*value),
        Expr::Add(left, right) => {
            let left = eval(left)?;
            let right = eval(right)?;
            left.checked_add(right).ok_or_else(|| String::from("overflow"))
        }
        Expr::Mul(left, right) => {
            let left = eval(left)?;
            let right = eval(right)?;
            left.checked_mul(right).ok_or_else(|| String::from("overflow"))
        }
        Expr::Neg(inner) => {
            let value = eval(inner)?;
            value.checked_neg().ok_or_else(|| String::from("overflow"))
        }
    }
}

fn main() {
    let expr = Expr::Mul(
        Box::new(Expr::Add(Box::new(Expr::Number(2)), Box::new(Expr::Number(3)))),
        Box::new(Expr::Number(4)),
    );
    println!("{:?}", eval(&expr));
}`, 'The AST owns its children through Box. Evaluation borrows the tree, so the same expression can be evaluated again or printed after evaluation.'),
      p('A tree-walking evaluator is recursive by nature. Each call evaluates a subtree and returns its value or an error. That is the whole control flow: no instruction pointer, no bytecode, no VM loop. The recursion depth is the expression depth, which is why production interpreters eventually add a nesting limit or switch to an explicit stack.'),
      p('Expressions alone are a calculator. A language needs names and an environment. The environment maps a name to a value, and lookup can fail. Notice how naturally the failure travels through `Result`: the evaluator does not panic, and the caller decides whether an unknown variable is a user error, a warning, or a bug.'),
      rust(String.raw`use std::collections::HashMap;

#[derive(Debug)]
enum Expr {
    Number(i32),
    Var(String),
    Add(Box<Expr>, Box<Expr>),
}

fn eval(expr: &Expr, env: &HashMap<String, i32>) -> Result<i32, String> {
    match expr {
        Expr::Number(value) => Ok(*value),
        Expr::Var(name) => env
            .get(name)
            .copied()
            .ok_or_else(|| format!("unknown variable {name}")),
        Expr::Add(left, right) => Ok(eval(left, env)? + eval(right, env)?),
    }
}

fn main() {
    let mut env = HashMap::new();
    env.insert(String::from("x"), 7);
    let expr = Expr::Add(
        Box::new(Expr::Var(String::from("x"))),
        Box::new(Expr::Number(5)),
    );
    println!("{:?}", eval(&expr, &env));
}`, 'The environment is borrowed for the whole evaluation. Variables do not move out of it, and a missing name becomes an error the caller can render.'),
      p('Once the evaluator can fail, the boundary between the interpreter and its caller becomes an API. A `Result` with a string is fine for a seminar, but a real interpreter wants a typed error that carries a span and a category: parse error, unknown name, type mismatch, division by zero. The caller can then decide whether to stop, recover, or show a diagnostic. Resist the urge to print inside the evaluator; a library that writes to stdout cannot be embedded in a test harness, a notebook, or a language server. Return the error, and let the outer shell own presentation. That single rule is the difference between a toy evaluator and a component you can reuse.'),
      p('Test the evaluator as a pure function before you test the parser. A table of `(Expr, expected)` cases covers numbers, nesting, precedence already encoded in the tree, overflow, and unknown names without any tokenizer in the way. Then add one property: for every expression the parser accepts, evaluation either returns a value or a typed error, never a panic. Property tests are especially valuable here because the input space is recursive; a generator can build deeper trees than you would write by hand, and a failing seed becomes a regression test. Keep the parser and evaluator tests separate so a failure tells you which half lost the contract.'),
      p('The recursive evaluator is also a performance cliff. Deeply nested input can exhaust the stack, so a public API should enforce a depth limit or an input-size limit before evaluation. The interpreter can then return a `TooDeep` error instead of aborting the process. If profiling shows the tree walk is the bottleneck, flatten the tree into bytecode and write a dispatch loop; do not add memoization to an evaluator with side effects unless you have defined what a repeated name lookup means. Start with the simple tree, measure, and only then pay for a more complex representation.'),
      note('Under the hood', 'A tree-walking interpreter pays for pointer chasing and recursion. Each `Box` is a separate allocation, and each recursive call adds a stack frame. Real language runtimes often compile the tree to bytecode or a control-flow graph so the hot loop is one dispatch over a flat instruction array. Start with the tree; only flatten it after a profile proves the tree is the bottleneck.', 'note'),
      broken(String.raw`#[derive(Debug)]
enum Expr { Number(i32) }

fn eval(expr: Expr) -> i32 {
    match expr {
        Expr::Number(value) => value,
    }
}

fn main() {
    let expr = Expr::Number(5);
    let value = eval(expr);
    println!("{} {:?}", value, expr);
}`, 'error[E0382]: borrow of moved value: `expr`. Passing the tree by value consumes it. Either borrow it for evaluation or stop using it afterwards.'),
      p('The ownership rule is a design question, not an obstacle. `fn eval(expr: &Expr)` lets the caller keep the tree for diagnostics and later evaluation. `fn eval(expr: Expr)` lets the evaluator consume the tree and reuse its allocations. An interpreter that runs once can consume; a REPL or a test harness usually borrows.'),
      note('From another language', 'JavaScript has `eval`, Python has `compile` and `ast`, and Ruby has `eval`; all of them hide a parser and a runtime behind one call. Writing a small tree-walker makes the hidden stages visible: tokenize, parse, resolve names, evaluate. The same pipeline appears in compilers, query planners, and configuration languages.', 'note'),
      quiz('Why does a recursive expression enum need Box?', ['Box makes the value Copy', 'A type cannot contain itself without indirection of known size', 'Box makes evaluation faster', 'Rust requires every enum variant to be boxed'], 1, 'The compiler needs a finite size for every variant. A Box is one pointer, so the recursion terminates in the type layout.'),
      quiz('What does the environment add to a calculator?', ['Precedence', 'Names whose values are resolved at evaluation time', 'A parser', 'Bytecode'], 1, 'The environment maps identifiers to values and makes variable lookup a fallible operation.'),
      quiz('Why does eval borrow the expression instead of taking ownership?', ['Borrowing is always faster', 'The caller may want to inspect or evaluate the tree again', 'Box cannot be moved', 'Result requires a borrow'], 1, 'Borrowing preserves the tree for diagnostics, tests, or a second evaluation. Consuming is valid when the tree is single-use.'),
      retrieval('Explain the separation between an AST and an evaluator, and say where a runtime error belongs.', 'The AST is data: an enum whose variants describe the program\'s structure. The evaluator is a function that matches on that structure and gives it meaning. Runtime failures such as an unknown variable or arithmetic overflow should be returned as values, usually `Result`, so the caller can render them or recover instead of the interpreter panicking.', 'Name the data, the function, and the value that represents failure.'),
      drill([
        'Add a `Div(Box<Expr>, Box<Expr>)` variant and define division by zero as 0, matching the shared evaluator; then name the typed error a production language would return instead.',
        'Add a `Let { name, value, body }` variant and extend the environment for the body only.',
        'Write a `Display` implementation that prints the AST back as parenthesized source, then parse it by eye.'
      ]),
      lab(
        'Book Lab · Evaluate a small tree',
        'Build `2 + 3` as an Expr and print its value. Define the enum and an eval method; do not hard-code 5.',
        '// Define Expr with Number and Add, then evaluate 2 + 3.\n',
        '5',
        ['`Add` holds two `Box<Expr>` values.', 'An `eval(&self)` method can match on `self`.'],
        'enum Expr {\n    Number(i32),\n    Add(Box<Expr>, Box<Expr>),\n}\n\nimpl Expr {\n    fn eval(&self) -> i32 {\n        match self {\n            Expr::Number(value) => *value,\n            Expr::Add(left, right) => left.eval() + right.eval(),\n        }\n    }\n}\n\nlet expr = Expr::Add(Box::new(Expr::Number(2)), Box::new(Expr::Number(3)));\nprintln!("{}", expr.eval());',
        'The tree is the program. Evaluation is a recursive fold over its shape, and borrowing the tree keeps it available for a second pass.'
      ),
      mission([
        'Minutes 0–15: run both examples and draw the AST for `(2 + 3) * 4` on paper.',
        'Minutes 15–35: add a `Div` variant and make division by zero return 0, matching the shared evaluator. Predict the type of every match arm first.',
        'Minutes 35–55: add a `Let` variant and an environment that is extended only for the body. Explain why the outer environment is unchanged.',
        'Minutes 55–85: solve `rsd-26-parser-expr`. Separate tokenizing, parsing, and evaluation in your solution, even if the judge only sees one function.',
        'Minutes 85–105: write three evaluator tests that do not involve parsing: overflow, unknown variable, and a nested expression.',
        'Minutes 105–120: answer the retrieval prompt from memory, then explain why a tree-walker is a good first interpreter and a poor final one.'
      ]),
      bookMap('the chapters on enums, pattern matching, and error handling, plus the Book\'s guessing-game project', 'The Book does not build an interpreter, so this seminar extends its data-modelling and error chapters into a capstone.'),
    ],
    checkpoint: checkpoint(
      'Build `(2 + 3) * 4` as an Expr tree and print its value. Define `Number`, `Add`, and `Mul` variants with an `eval` method.',
      '// Define Expr, build (2 + 3) * 4, and print the result.\n',
      '20',
      ['Wrap the addition in `Box::new` inside the multiplication.', 'Match on `&self` so evaluation borrows the tree.'],
      'enum Expr {\n    Number(i32),\n    Add(Box<Expr>, Box<Expr>),\n    Mul(Box<Expr>, Box<Expr>),\n}\n\nimpl Expr {\n    fn eval(&self) -> i32 {\n        match self {\n            Expr::Number(value) => *value,\n            Expr::Add(left, right) => left.eval() + right.eval(),\n            Expr::Mul(left, right) => left.eval() * right.eval(),\n        }\n    }\n}\n\nlet expr = Expr::Mul(\n    Box::new(Expr::Add(Box::new(Expr::Number(2)), Box::new(Expr::Number(3)))),\n    Box::new(Expr::Number(4)),\n);\nprintln!("{}", expr.eval());'
    ),
    problem: 'rsd-26-parser-expr'
  },
  {
    id: 'rsd-27-diagnostics',
    title: 'Seminar 27 · Diagnostics are part of the language',
    summary: 'Turn a byte offset into a line and column, render a caret that helps instead of scolds, and test error output like any other contract.',
    level: 'advanced',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Diagnostics', 'Spans', 'Compiler design'],
    objectives: [
      'Model a source span and map byte offsets to one-based line and column positions.',
      'Render a diagnostic with a message, a source line, a caret, and a help line.',
      'Test diagnostic output with golden cases, including UTF-8 text.'
    ],
    sections: [
      note('Capstone thread · give the evaluator a voice', 'Return to the Expr tree from Seminar 26. Give each error variant a Span, render it with the caret function here, and keep the evaluator free of stdout. The shared crate\'s `src/expr.rs` carries `ParseError { column }`; the renderer is the layer above it. Seminar 28 will serve that rendered error as a response body, so the diagnostic becomes the service\'s user-facing contract.', 'note'),
      p('A compiler error is a user interface. The parser knows what went wrong and where; the diagnostic layer decides whether the user can fix it in ten seconds or spends ten minutes guessing. Rust\'s own errors are a high bar: a code, a span, a plain-language message, and a help line that names the edit. You can build the same shape in a small project.'),
      p('Start with a span. A span is a byte range into the source, not a line number. Byte offsets survive edits and concatenation; line and column are a rendering detail. A source map stores the byte offset where each line starts, which makes the offset-to-position conversion a binary search instead of a scan.'),
      rust(String.raw`#[derive(Debug, Clone, Copy)]
struct Span {
    start: usize,
    end: usize,
}

struct SourceMap {
    line_starts: Vec<usize>,
}

impl SourceMap {
    fn new(source: &str) -> Self {
        let mut line_starts = vec![0];
        for (index, byte) in source.bytes().enumerate() {
            if byte == b'\n' {
                line_starts.push(index + 1);
            }
        }
        Self { line_starts }
    }

    fn line_col(&self, offset: usize) -> (usize, usize) {
        let line = self.line_starts.partition_point(|start| *start <= offset);
        let start = self.line_starts[line - 1];
        (line, offset - start + 1)
    }
}

fn main() {
    let source = "let x = ;\nprintln!(\"{}\", x);";
    let map = SourceMap::new(source);
    println!("{:?}", map.line_col(8));
}`, 'The source map stores only line starts. `partition_point` finds the last line that begins at or before the offset in O(log n).'),
      p('The renderer should show the smallest useful context. One line of source, a caret under the span, and a help line is usually enough. Do not print the whole file. If the span is empty, use a caret at the insertion point. If the span crosses lines, show the first line and say how many more are involved.'),
      rust(String.raw`struct Diagnostic {
    message: String,
    column: usize,
    help: String,
}

fn render(line: &str, diagnostic: &Diagnostic) -> String {
    format!(
        "error: {}\n  |\n  | {}\n  | {}^\n  = help: {}",
        diagnostic.message,
        line,
        " ".repeat(diagnostic.column),
        diagnostic.help
    )
}

fn main() {
    let diagnostic = Diagnostic {
        message: String::from("expected an expression"),
        column: 8,
        help: String::from("add a value after ="),
    };
    println!("{}", render("let x = ;", &diagnostic));
}`, 'The caret is positioned with spaces, not tabs. A renderer that assumes one byte per column will misplace it on non-ASCII input.'),
      p('Error codes are for search and automation, not for decoration. Give each family a stable code, document it, and keep the message readable without the code. A test suite should assert the code and the line containing the caret, not the entire rendered block; otherwise a wording improvement breaks every test. For the full output, keep a small number of golden files and update them deliberately.'),
      p('Recovery is what separates a compiler from a parser that gives up. After a syntax error, skip tokens until a semicolon or a closing brace, then keep parsing the rest of the file. One mistake should produce one clear diagnostic, not a cascade of errors caused by the parser losing its place. Keep an error budget: report the first few diagnostics in full, then summarise. A user can fix one problem at a time; a wall of noise hides the first, most useful one. The same discipline applies to configuration files and query languages, where a single typo should not invalidate every later line.'),
      p('Test the source map at its boundaries: the first byte, the newline byte, the byte after the newline, the last byte, and an offset equal to the file length. Include `\r\n` input, an empty file, and a file that does not end in a newline. Those cases catch the common off-by-one where the newline belongs to the line it ends rather than the next line. If the renderer computes display columns, add a case with a tab and a case with a combining mark; a byte count will pass the ASCII tests and fail exactly where users notice.'),
      p('A diagnostic format is an interface with consumers: editors, CI annotations, and log pipelines. If you emit JSON, version the schema and keep codes stable; if you emit human text, keep the caret line and the help line in fixed positions. Do not localize the machine-readable fields or put ANSI color into captured output. A `--message-format` flag that switches between human and JSON is a small feature with a large payoff, because it lets tests assert structure while humans keep the readable form. Treat the first line of the diagnostic as a headline, not a place to dump the entire cause chain.'),
      note('Under the hood', 'Rust spans are byte offsets, and `char_indices` is how you translate between bytes and characters. Columns in an editor are often counted in characters or display cells, not bytes, so a diagnostic that prints a byte column can be wrong after a multi-byte character. Decide which unit your renderer promises and test with `é`, an emoji, and a combining mark. Tabs are another lie: one tab may occupy eight columns visually, so a caret renderer must expand tabs or refuse them.', 'note'),
      broken(String.raw`fn first_line(source: &str) -> &str {
    let owned = String::from(source);
    owned.lines().next().unwrap()
}

fn main() {
    println!("{}", first_line("hello"));
}`, 'error[E0515]: cannot return value referencing local variable `owned`. The returned slice borrows a String that is dropped at the end of the function. Return an owned String, or borrow the input instead of creating a local.'),
      p('That error is the lifetime rule in diagnostic clothing. A parser usually keeps the source alive for the whole compilation, so spans can be plain byte ranges and messages can borrow the original text. If a diagnostic must outlive the source, it needs to own the snippet or the relevant line. Choose deliberately; copying the whole file into every error is a memory leak with better manners.'),
      note('Design review', 'A good diagnostic answers three questions: what was expected, what was found, and what should the user do next. A code such as `E0308` is useful only if it resolves to a stable explanation. The help line is not optional; it is the part that turns an error into a repair. If you cannot write a help line, you may not yet understand the failure.', 'note'),
      quiz('Why store byte offsets in a Span instead of line and column?', ['Bytes are faster to print', 'Offsets survive edits and map cleanly to source text', 'Lines are not stable in Rust', 'Columns cannot represent Unicode'], 1, 'Byte offsets are the compact source of truth; line and column are derived for display.'),
      quiz('What is the safest way to position a caret for a multi-byte character?', ['Count bytes', 'Expand tabs and compute the display column from characters', 'Always add one space', 'Use the line number as the column'], 1, 'Display columns depend on characters and tab width, not raw byte counts.'),
      quiz('Which assertion is least brittle for a diagnostic test?', ['The exact full rendered string including wording', 'The error code and the line containing the caret', 'The process exit time', 'The compiler version'], 1, 'Codes and caret lines are stable contracts; full prose changes as the message improves.'),
      retrieval('Explain the pipeline from a byte offset to a rendered caret, including the Unicode trap.', 'The parser records a byte range. A source map finds the line whose start is the greatest start at or before the offset, then subtracts that start to get a byte column. For display, convert the line prefix to characters and expand tabs so the caret aligns with what the user sees. Counting bytes directly misplaces the caret after any multi-byte character.', 'Offset, line start, prefix, display width. Say where each step can be wrong.'),
      drill([
        'Add an `end` offset to the renderer and underline the whole span with `^` characters.',
        'Render a diagnostic for `let café = ;` and check that the caret lands after the equals sign, not inside the é bytes.',
        'Write a golden test that asserts the error code and the caret line, then change the wording and confirm the test still passes.'
      ]),
      lab(
        'Book Lab · Render a caret',
        'Print the source line `let x = ;` and a caret under the semicolon. The caret is at column 8, zero-based.',
        'let source = "let x = ;";\n// Print the line, then a caret under the semicolon.\n',
        'let x = ;\n        ^',
        ['Print the source first.', 'Use `" ".repeat(column)` for the spaces before the caret.'],
        'let source = "let x = ;";\nlet column = 8;\nprintln!("{}", source);\nprintln!("{}^", " ".repeat(column));',
        'A caret is a coordinate. Compute the column from a span and expand tabs before printing; do not hard-code the spaces in a real diagnostic.'
      ),
      mission([
        'Minutes 0–15: run the source-map and renderer examples; change the offset and predict the line and column before running.',
        'Minutes 15–30: write the `line_col` algorithm from memory and explain why a binary search is enough after the line starts are built.',
        'Minutes 30–50: reproduce the E0515 error, then fix it by borrowing the input. Write the lifetime relationship in one sentence.',
        'Minutes 50–80: solve `rsd-27-diagnostic-span`; include an offset on the second line and a non-ASCII prefix in your own test.',
        'Minutes 80–100: add an error enum with two variants and a `render` function that includes a stable code for each.',
        'Minutes 100–120: write a golden test for one diagnostic and one test that only asserts the caret line. Explain when each is appropriate.'
      ]),
      bookMap('chapter 9 (error handling) and the standard library formatting documentation', 'The Book teaches errors as values; this seminar extends that into rendered diagnostics.'),
    ],
    checkpoint: checkpoint(
      'For source "let x = ;" and offset 8, print the one-based line and column as "1:9".',
      'let source = "let x = ;";\nlet offset = 8;\n// Compute the line and column, then print them.\n',
      '1:9',
      ['There is no newline before the offset, so the line is 1.', 'The column is the offset from the start of the line plus one.'],
      'let source = "let x = ;";\nlet offset = 8;\nlet line = source[..offset].matches(\'\\n\').count() + 1;\nlet line_start = source[..offset].rfind(\'\\n\').map(|index| index + 1).unwrap_or(0);\nlet column = offset - line_start + 1;\nprintln!("{}:{}", line, column);'
    ),
    problem: 'rsd-27-diagnostic-span'
  },
  {
    id: 'rsd-28-async-service',
    title: 'Seminar 28 · A service is a protocol plus state',
    summary: 'Separate transport from routing and state, then design the shutdown path before the first request arrives.',
    level: 'advanced',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Service', 'Async', 'State'],
    objectives: [
      'Model a request and response independently of the transport.',
      'Keep shared state behind a synchronization boundary and explain the lock scope.',
      'Design graceful shutdown and test the protocol without opening a socket.'
    ],
    sections: [
      note('Capstone thread · put the evaluator behind the protocol', 'Use the evaluator from Seminar 26 and the renderer from 27 as the service core. The shared crate\'s `src/service.rs` does exactly this: a transport-free `Request`/`Response` router with `POST /evaluate` that returns a value or a diagnostic. Seminar 29 adds a rate limit and deadline around that route; 30 ships the binary.', 'note'),
      p('A service is not a socket. A socket is one transport that happens to deliver bytes. The service is a protocol: requests with a method and a path, responses with a status and a body, and state that survives between requests. If you can test the protocol without opening a port, you can change the transport without rewriting the logic.'),
      p('Start with plain data. A request and a response are enums or structs with no I/O in them. A router is a function from a request and the application state to a response. That function is synchronous even if the transport is asynchronous. Keeping the core synchronous makes it testable and keeps the async boundary at the edge, where it belongs.'),
      rust(String.raw`#[derive(Debug)]
struct Request {
    method: String,
    path: String,
    body: String,
}

#[derive(Debug)]
struct Response {
    status: u16,
    body: String,
}

fn route(request: &Request, evaluate: impl Fn(&str) -> Result<i32, usize>) -> Response {
    let known = matches!(request.path.as_str(), "/" | "/health" | "/evaluate");
    if !known {
        return Response { status: 404, body: String::from("not found") };
    }
    if request.path == "/evaluate" {
        if request.method != "POST" {
            return Response { status: 405, body: String::from("method not allowed") };
        }
        return match evaluate(&request.body) {
            Ok(value) => Response { status: 200, body: value.to_string() },
            Err(column) => Response { status: 400, body: format!("error@{}", column) },
        };
    }
    if request.method != "GET" {
        return Response { status: 405, body: String::from("method not allowed") };
    }
    match request.path.as_str() {
        "/health" => Response { status: 200, body: String::from("ok") },
        _ => Response { status: 200, body: String::from("home") },
    }
}

fn main() {
    let request = Request {
        method: String::from("POST"),
        path: String::from("/evaluate"),
        body: String::from("42"),
    };
    let response = route(&request, |input| input.parse::<i32>().map_err(|_| 0));
    println!("{} {}", response.status, response.body);
}`, 'The router has no socket, no runtime, and no logging. The evaluator is a function parameter; the capstone passes the parser from Seminar 26.'),
      p('State changes the shape. A visit counter, a cache, or a connection pool is shared across requests and must be synchronized. Put the state behind a narrow interface rather than letting every handler lock the same mutex. The lock scope should cover the smallest possible critical section; holding it across an `await` is a classic way to stall every other task.'),
      rust(String.raw`use std::sync::{Arc, Mutex};

#[derive(Default)]
struct State {
    visits: u64,
}

fn handle(state: &Arc<Mutex<State>>, path: &str) -> String {
    if path != "/visit" {
        return String::from("not found");
    }
    let mut state = state.lock().unwrap();
    state.visits += 1;
    format!("visits={}", state.visits)
}

fn main() {
    let state = Arc::new(Mutex::new(State::default()));
    println!("{}", handle(&state, "/visit"));
    println!("{}", handle(&state, "/visit"));
}`, 'The lock is held for two lines: increment and format. The Arc lets the state be shared; the Mutex makes mutation exclusive.'),
      p('A real transport does not deliver one request per read. TCP is a byte stream: a single read may contain half a request, three requests, or a fragment of a header. The protocol layer needs framing, a maximum request size, and a rule for what to do with malformed input. Length-prefixed framing is easy to test; newline-delimited JSON is human-readable and common for internal tools. Choose one, document it, and reject anything that exceeds the limit before allocating. The router should receive a complete request value, never a raw buffer that might be truncated.'),
      p('An async service needs a runtime. Tokio is the common choice: it provides a reactor for I/O, a task scheduler, timers, and synchronization primitives. An async function returns a `Future`, which is a state machine that does nothing until it is polled by an executor. `await` yields control when the future is not ready, allowing other tasks to run. A blocking call inside an async task blocks the executor thread, so file I/O and CPU-heavy work belong on a blocking pool or a separate thread.'),
      rust(String.raw`use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;

#[tokio::main]
async fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:8080").await?;
    loop {
        let (mut socket, _) = listener.accept().await?;
        tokio::spawn(async move {
            let mut buffer = [0u8; 1024];
            let read = socket.read(&mut buffer).await.unwrap_or(0);
            let request = String::from_utf8_lossy(&buffer[..read]);
            let response = if request.starts_with("GET /health") {
                "HTTP/1.1 200 OK\r\ncontent-length: 2\r\n\r\nok"
            } else {
                "HTTP/1.1 404 Not Found\r\ncontent-length: 9\r\n\r\nnot found"
            };
            let _ = socket.write_all(response.as_bytes()).await;
        });
    }
}`, 'A minimal Tokio listener. This example needs an external crate and a runtime, so it is read-only here; the protocol logic should still live in a synchronous function you can test.', { runnable: false, label: 'Tokio service' }),
      p('Shutdown is a protocol feature, not an afterthought. A service should stop accepting new work, let in-flight requests finish up to a deadline, and then abort what remains. In Tokio, a `CancellationToken` or a broadcast channel can signal shutdown; `select!` lets a task race the signal against its normal work. The important design decision is where cancellation is allowed: do not leave a database transaction half-written because a request was cancelled at the wrong await point.'),
      p('Define the request lifecycle before writing the accept loop: read a bounded request, parse it, route it, execute the handler, write the response, and release per-connection state. Each stage should have an error type and a timeout. If a connection sends a partial request and then stalls, the read timeout closes it; if a handler takes too long, the request timeout returns a response instead of leaking a task. This lifecycle is testable with an in-memory transport, which is much faster and more deterministic than binding a port in every test. Use a real socket only for the small number of tests that verify framing.'),
      p('State ownership is the next decision. Per-connection data belongs in the connection task; shared data belongs behind an `Arc` and a narrow synchronization type. Do not put a `Mutex` around the whole application state just because one counter needs updating. If a handler must await while holding a lock, the design is usually wrong: take a snapshot, release the lock, do the work, then reacquire to commit. This keeps the critical section small and makes shutdown easier, because a task cannot be stuck waiting for a lock that a cancelled task will never release.'),
      note('Under the hood', 'An async runtime is a scheduler plus a reactor. The reactor watches file descriptors and timers; the scheduler polls ready tasks. A `Future` is a state machine with a `poll` method that returns `Ready(value)` or `Pending`. `.await` is syntax for polling and yielding. The runtime does not make blocking code concurrent: a task that calls `std::thread::sleep` blocks its executor thread and every task assigned to it.', 'note'),
      broken(String.raw`use std::sync::{Arc, Mutex};

fn main() {
    let state = Arc::new(Mutex::new(0));
    let lock = *state;
    println!("{}", *lock.lock().unwrap());
}`, 'error[E0507]: cannot move out of an `Arc`. The Arc owns the Mutex; dereferencing it attempts to move the Mutex out. Borrow through the Arc, or clone the Arc if another owner is needed.'),
      note('From another language', 'Node.js has one event loop and callback-based I/O; Go has goroutines and a scheduler built into the runtime; Rust has no runtime in the standard library. Tokio is a library, and you choose it explicitly. That is more setup, but it also means a small CLI does not pay for an async runtime it never uses, and a service can choose a runtime that fits its workload.', 'note'),
      quiz('Why should the router be a synchronous function even in an async service?', ['Async functions cannot return values', 'It can be tested without a runtime and the transport can change independently', 'Synchronous code is always faster', 'Rust forbids async routing'], 1, 'Keep the protocol core pure. The async boundary belongs at the transport and I/O edges.'),
      quiz('What happens if a task blocks an executor thread with a long synchronous call?', ['The runtime spawns a new thread automatically', 'Every task assigned to that thread stalls', 'The call becomes async', 'Tokio cancels the task'], 1, 'Executors multiplex many tasks onto a small pool. Blocking one thread prevents it from polling other ready tasks.'),
      quiz('What is graceful shutdown?', ['Killing the process immediately', 'Stopping new work, draining in-flight work, then exiting after a deadline', 'Closing the socket without waiting', 'Restarting the service'], 1, 'Graceful shutdown protects in-flight requests and gives the process a bounded drain period.'),
      retrieval('Describe the layers of an async service and say which layer owns the socket, the routing decision, and the shared state.', 'The transport layer owns the socket and turns bytes into requests. The routing layer is a pure function from request and state to response. The state layer owns shared data behind a narrow synchronization boundary. Keeping those layers separate makes the protocol testable without a runtime and makes the synchronization scope visible.', 'Transport, protocol, state. Name what each one is allowed to know.'),
      drill([
        'Add a `POST /visit` route that increments a counter and returns 405 for `GET`.',
        'Move the lock acquisition below the path check in the state example and explain why the lock scope changed.',
        'Write a test for the router that asserts a 404 without starting a runtime.'
      ]),
      lab(
        'Book Lab · Route an evaluation request',
        'Define Request and Response structs, then route POST /evaluate with body 42 to status 200 and body 42. Print "200 42".',
        '// Define Request, Response, and route; print the evaluation response.\n',
        '200 42',
        ['Check the path first, then the method.', 'Pass a closure that parses the body as an i32; the real capstone passes the expression parser.'],
        'struct Request {\n    method: String,\n    path: String,\n    body: String,\n}\n\nstruct Response {\n    status: u16,\n    body: String,\n}\n\nfn route(request: &Request, evaluate: impl Fn(&str) -> Result<i32, usize>) -> Response {\n    if request.path != "/evaluate" {\n        return Response { status: 404, body: String::from("not found") };\n    }\n    if request.method != "POST" {\n        return Response { status: 405, body: String::from("method not allowed") };\n    }\n    match evaluate(&request.body) {\n        Ok(value) => Response { status: 200, body: value.to_string() },\n        Err(column) => Response { status: 400, body: format!("error@{}", column) },\n    }\n}\n\nlet request = Request {\n    method: String::from("POST"),\n    path: String::from("/evaluate"),\n    body: String::from("42"),\n};\nlet response = route(&request, |input| input.parse::<i32>().map_err(|_| 0));\nprintln!("{} {}", response.status, response.body);',
        'A service begins with a protocol you can test as data. The socket is an adapter; the router is the application.'
      ),
      mission([
        'Minutes 0–15: run the router and the shared-state example; add a `/version` route.',
        'Minutes 15–35: explain the difference between a Future, a task, and an executor in your own words.',
        'Minutes 35–55: write a synchronous request/response test for three routes, including method-not-allowed.',
        'Minutes 55–85: solve `rsd-28-router`, then add a route that returns a computed value from state.',
        'Minutes 85–105: design the shutdown sequence for a service with one in-flight request. Name the deadline and the cancellation point.',
        'Minutes 105–120: answer the retrieval prompt from memory, then list the parts of a real service you have not built yet (TLS, auth, metrics, persistence).'
      ]),
      bookMap('the chapters on concurrency and the Book\'s final project', 'The Book does not cover async runtimes or network services; those are the advanced extension in this seminar.'),
    ],
    checkpoint: checkpoint(
      'Define Request and Response, route GET /health to "200 ok", and print the result.',
      '// Define the request/response types and route GET /health.\n',
      '200 ok',
      ['Represent the status as a number and the body as a String.', 'Print them separated by a space.'],
      'struct Request {\n    method: String,\n    path: String,\n}\n\nstruct Response {\n    status: u16,\n    body: String,\n}\n\nfn route(request: &Request) -> Response {\n    if request.method == "GET" && request.path == "/health" {\n        Response { status: 200, body: String::from("ok") }\n    } else {\n        Response { status: 404, body: String::from("not found") }\n    }\n}\n\nlet request = Request { method: String::from("GET"), path: String::from("/health") };\nlet response = route(&request);\nprintln!("{} {}", response.status, response.body);'
    ),
    problem: 'rsd-28-router'
  },
  {
    id: 'rsd-29-resilience',
    title: 'Seminar 29 · Resilience is designed at the boundary',
    summary: 'Make failure a budget: bound time, bound work, make retries safe, and observe the system before it surprises you.',
    level: 'advanced',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Resilience', 'Timeouts', 'Rate limits'],
    objectives: [
      'Choose timeouts, retry policies, and rate limits from failure modes rather than defaults.',
      'Make a retry safe by separating idempotent operations from unsafe ones.',
      'Explain backpressure and the metrics that reveal it.'
    ],
    sections: [
      note('Capstone thread · bound the expression service', 'The service from Seminar 28 is the system under protection. The shared crate\'s `src/resilience.rs` implements `TokenBucket`, `Deadline`, and `RetryPolicy`, and `Service` owns the bucket in front of `POST /evaluate`; the deadline and retry policy show how to bound the surrounding call. Make evaluation idempotent so retries are safe. Seminar 30 turns this bounded service into an operable binary.', 'note'),
      p('A resilient system is not one that never fails. It is one whose failures are bounded, observable, and recoverable. The boundary is where you decide how long a call may take, how many times it may be retried, how much work may queue, and what the caller sees when the budget is exhausted. Those decisions belong in code, not in an incident review.'),
      p('Time is the first budget. Every network call needs a deadline, every queue needs a maximum depth, and every retry loop needs a maximum attempt count. A timeout that is longer than the caller\'s patience is not a timeout; it is a delayed failure. Propagate deadlines downward so a downstream service does not keep working for a response nobody will read.'),
      rust(String.raw`struct TokenBucket {
    tokens: u32,
    capacity: u32,
}

impl TokenBucket {
    fn new(capacity: u32) -> Self {
        Self { tokens: capacity, capacity }
    }

    fn allow(&mut self) -> bool {
        if self.tokens == 0 {
            false
        } else {
            self.tokens -= 1;
            true
        }
    }

    fn refill(&mut self, amount: u32) {
        self.tokens = self.tokens.saturating_add(amount).min(self.capacity);
    }
}

fn main() {
    let mut bucket = TokenBucket::new(2);
    for _ in 0..3 {
        println!("{}", bucket.allow());
    }
    bucket.refill(1);
    println!("{}", bucket.allow());
}`, 'A token bucket smooths bursts. Capacity bounds the burst; refill rate bounds the sustained load. This example uses an explicit refill call so the policy is visible.'),
      p('Retries are a multiplier on load. A retry policy needs a bound, a delay, and a jitter. Exponential backoff with full jitter prevents a fleet of clients from retrying in lockstep. The dangerous case is a non-idempotent operation: retrying a payment after a timeout may charge twice if the first request succeeded but the response was lost. Give the operation an idempotency key, or do not retry it.'),
      rust(String.raw`fn attempt(number: u32) -> Result<u32, String> {
    if number < 3 {
        Err(format!("transient failure {}", number))
    } else {
        Ok(number)
    }
}

fn with_retry(mut operation: impl FnMut() -> Result<u32, String>, attempts: u32) -> Result<u32, String> {
    let mut last_error = String::from("no attempts made");
    for _ in 0..attempts {
        match operation() {
            Ok(value) => return Ok(value),
            Err(error) => last_error = error,
        }
    }
    Err(last_error)
}

fn main() {
    let mut count = 0;
    let result = with_retry(|| {
        count += 1;
        attempt(count)
    }, 3);
    println!("{:?}", result);
}`, 'The retry loop takes a closure and an attempt bound. The closure owns its own state; the policy does not know what the operation does.'),
      p('Load shedding is the honest alternative to unbounded queueing. When the system is over capacity, it is better to reject a request quickly with a retryable error than to accept it, let it age in a queue, and fail it after the caller has given up. A circuit breaker does the same for a dependency that is already failing: stop sending traffic for a cool-down period, probe occasionally, and close the circuit when the dependency recovers. These patterns are not libraries you install and forget; they encode a policy about which work matters and how long a caller is willing to wait. Write that policy down before you choose the implementation.'),
      p('Backpressure is the rule that a producer may not outrun a consumer forever. A bounded channel makes the limit explicit: when it is full, the producer waits, drops, or fails. An unbounded queue turns a temporary slowdown into an out-of-memory crash. The same reasoning applies to thread pools, database connections, and HTTP concurrency limits. Pick a bound and decide what happens at it.'),
      p('A failure budget makes resilience testable. Count the requests that may fail, the retries they may consume, and the latency the caller will tolerate; then check that one dependency slowdown cannot exhaust the budget for unrelated traffic. Bulkheads isolate pools so a saturated dependency does not consume every worker. A timeout that is shorter than the dependency\'s p99 will fail healthy slow requests, while one longer than the caller\'s deadline wastes work on a response nobody will read. These are numerical decisions, not just library choices, and they belong in a configuration file with defaults you can defend.'),
      p('Instrument the boundary, not every function. Record request count, error count by class, latency at p50/p95/p99, queue depth, and retry count. A rising retry rate with flat success is an early warning; a rising queue depth with flat throughput means the consumer is saturated. Logs should carry a request ID and the decision that was made, not the entire payload. Traces are useful when a request crosses several services, but they are not a substitute for a small set of dashboards that answer whether the service is healthy right now. Alert on symptoms users feel, not on every internal counter.'),
      note('Under the hood', 'A timeout is usually a race between a future and a timer. When the timer wins, the future is dropped; dropping a future is cancellation, so cleanup must be cancellation-safe. Use a monotonic clock for deadlines and elapsed time; wall-clock time can jump backwards when the system clock is adjusted. Measure latency at the percentile that matches the user experience: p50 hides the pain, p99 explains the complaints, and p999 catches the tail that saturates a retry budget.', 'note'),
      broken(String.raw`fn send(request: String) -> Result<(), String> {
    println!("{}", request);
    Ok(())
}

fn main() {
    let request = String::from("payload");
    for _ in 0..3 {
        send(request);
    }
}`, 'error[E0382]: use of moved value: `request`. The first call consumes the String. Clone it if each attempt needs an owned copy, or change `send` to borrow `&str` if it only reads.'),
      p('The ownership error is also a resilience lesson. A retry loop must decide what state is reused and what is rebuilt. Reusing an owned request across attempts is a move; cloning per attempt is a cost; borrowing is usually right. The same question applies to a database transaction: do you retry the whole transaction, one statement, or nothing at all?'),
      note('From another language', 'Node.js has `AbortController` and `setTimeout`; Go has `context.Context` with deadlines and cancellation; Python has `asyncio.timeout` and libraries such as Tenacity. Rust exposes the pieces rather than hiding them: futures are cancellable by dropping, and runtimes provide timers and select. That is more assembly, but the policy is visible in the type signatures and the call sites.', 'note'),
      quiz('Why is a retry without a bound dangerous?', ['It makes the code longer', 'It can multiply load during an outage and amplify the failure', 'Rust retries are always slow', 'It disables timeouts'], 1, 'Retries add load exactly when the system is already struggling. Bound attempts and add jitter.'),
      quiz('When is retrying a payment unsafe?', ['When it uses HTTPS', 'When the operation is not idempotent and a lost response may hide a success', 'When the amount is small', 'When the client uses Rust'], 1, 'A lost success response can cause a duplicate charge unless an idempotency key makes the retry safe.'),
      quiz('What does a bounded queue provide that an unbounded queue does not?', ['More throughput', 'An explicit backpressure point and a memory bound', 'Automatic retries', 'Lower latency'], 1, 'The bound forces a policy when the consumer falls behind, instead of growing until memory runs out.'),
      retrieval('Design a retry policy for an idempotent read. Name four parameters and one thing you would measure.', 'Bound the attempts (for example three), use exponential backoff with full jitter, set a per-attempt timeout and an overall deadline, and cap the total time. Measure the retry rate and the p99 latency, because a rising retry rate often precedes a visible outage.', 'Attempts, delay, jitter, deadline. Then name the signal that tells you the policy is wrong.'),
      drill([
        'Change the token bucket to refill one token every second using a monotonic `Instant`, and test it with a fake clock.',
        'Add a `max_elapsed` check to the retry loop and return the last error with an `attempts` count.',
        'Write down one operation in your own project that must never be retried without an idempotency key.'
      ]),
      lab(
        'Book Lab · Spend a token budget',
        'Create a token bucket with capacity 2. Print `allow()` three times, then refill one token and print `allow()` again.',
        '// Define TokenBucket with allow and refill, then spend the budget.\n',
        'true\ntrue\nfalse\ntrue',
        ['Start with two tokens.', 'Refill clamps at the capacity.'],
        'struct TokenBucket {\n    tokens: u32,\n    capacity: u32,\n}\n\nimpl TokenBucket {\n    fn new(capacity: u32) -> Self {\n        Self { tokens: capacity, capacity }\n    }\n\n    fn allow(&mut self) -> bool {\n        if self.tokens == 0 {\n            false\n        } else {\n            self.tokens -= 1;\n            true\n        }\n    }\n\n    fn refill(&mut self, amount: u32) {\n        self.tokens = self.tokens.saturating_add(amount).min(self.capacity);\n    }\n}\n\nlet mut bucket = TokenBucket::new(2);\nfor _ in 0..3 {\n    println!("{}", bucket.allow());\n}\nbucket.refill(1);\nprintln!("{}", bucket.allow());',
        'A rate limit is a budget with a refill rule. The capacity controls bursts; the refill rate controls sustained load.'
      ),
      mission([
        'Minutes 0–15: run the token bucket and retry examples; change the capacity and attempt bound.',
        'Minutes 15–30: write the four parameters of a retry policy and one operation that must not be retried.',
        'Minutes 30–50: reproduce the moved-request error and fix it by borrowing. Explain which retry attempts share state.',
        'Minutes 50–80: solve `rsd-29-rate-limit`; test a rolling window boundary and an empty arrival list.',
        'Minutes 80–100: add p99 latency and retry-rate metrics to a service design on paper. Say what you would alert on.',
        'Minutes 100–120: answer the retrieval prompt, then write a one-page failure budget for a service you use.'
      ]),
      bookMap('the chapters on error handling, threads, and the standard library\'s time APIs', 'The Book does not cover resilience engineering; this seminar applies its error and concurrency material to production boundaries.'),
    ],
    checkpoint: checkpoint(
      'Create a token bucket with capacity 2, allow two requests, then print the result of a third request.',
      '// Define TokenBucket, spend two tokens, then print the third result.\n',
      'false',
      ['The third call must see zero tokens.', 'Print the boolean returned by allow().'],
      'struct TokenBucket {\n    tokens: u32,\n}\n\nimpl TokenBucket {\n    fn new(capacity: u32) -> Self {\n        Self { tokens: capacity }\n    }\n\n    fn allow(&mut self) -> bool {\n        if self.tokens == 0 {\n            false\n        } else {\n            self.tokens -= 1;\n            true\n        }\n    }\n}\n\nlet mut bucket = TokenBucket::new(2);\nbucket.allow();\nbucket.allow();\nprintln!("{}", bucket.allow());'
    ),
    problem: 'rsd-29-rate-limit'
  },
  {
    id: 'rsd-30-production',
    title: 'Seminar 30 · Ship a Rust program you can operate',
    summary: 'Turn a working binary into a tool with a contract: arguments, exit codes, configuration, logging, tests, packaging, and a release plan.',
    level: 'advanced',
    minutes: 130,
    language: 'rust',
    tags: ['Rust', 'CLI', 'Production', 'Release'],
    objectives: [
      'Design a command-line contract with stable arguments, output streams, and exit codes.',
      'Separate configuration, I/O, pure logic, and diagnostics so each can be tested.',
      'Evaluate an expression through the shared parser and format its result for a CLI.',
      'Build and release a binary with an intentional profile and an operational checklist.'
    ],
    sections: [
      note('Capstone thread · ship the expression tool', 'The final capstone is one small expression tool built across Seminars 26–29: it can evaluate an expression from the command line, or serve the same evaluator over the protocol from Seminar 28. This seminar adds the CLI contract, configuration, diagnostics, tests, and release plan around that core. The runnable reference is `examples/rust-deep-capstone`: `src/expr.rs`, `src/service.rs`, and `src/cli.rs` are the same modules this seminar describes, with tests for every contract. Solve `rsd-s6-pipeline` to prove the router, evaluator, diagnostic positions, and admission limit compose in one end-to-end service, then ship that same core behind the CLI. If you build only one capstone, build this one end to end.', 'note'),
      p('A program becomes a tool when another person can operate it without reading the source. That means a usage message, predictable arguments, a clear separation between data and diagnostics, a stable exit code, and a build someone else can reproduce. None of this is glamorous. All of it is the difference between a demo and a program you trust in a pipeline.'),
      p('Start with the command-line contract. Parse arguments into a small options struct and validate them before touching the filesystem. `--help` goes to stdout and exits 0; a usage error goes to stderr and exits 2; a runtime failure goes to stderr and exits 1. Those three paths are the public API of a CLI, and they deserve tests.'),
      rust(String.raw`#[derive(Debug, PartialEq)]
struct Options {
    expression: Option<String>,
    json: bool,
    help: bool,
    version: bool,
}

fn parse(args: &[String]) -> Result<Options, String> {
    let mut options = Options { expression: None, json: false, help: false, version: false };
    for argument in args {
        match argument.as_str() {
            "--json" => options.json = true,
            "--help" => options.help = true,
            "--version" => options.version = true,
            other if other.starts_with("--") => {
                return Err(format!("unknown option: {}", other));
            }
            other => {
                if options.expression.is_some() {
                    return Err(String::from("expected one expression"));
                }
                options.expression = Some(other.to_string());
            }
        }
    }
    Ok(options)
}

fn main() {
    let args = vec![String::from("--json"), String::from("2 + 3 * 4")];
    println!("{:?}", parse(&args));
}`, 'Argument parsing is a pure function. It returns an Options value or a message; `main` decides which stream and which exit code to use.'),
      p('Keep the pure core separate from the edge. The expression parser and evaluator are functions of their input. Reading arguments, writing stdout or stderr, and choosing an exit code are the edge. This is the same architecture as the capstone service, applied to a local tool. It makes the logic testable and keeps the number of places that can fail small.'),
      rust(String.raw`fn finish(result: Result<i32, usize>, json: bool) -> (String, String, i32) {
    match result {
        Ok(value) if json => (format!("{{\"value\":{}}}\n", value), String::new(), 0),
        Ok(value) => (format!("{}\n", value), String::new(), 0),
        Err(column) => (String::new(), format!("error: parse error at column {}\n", column), 1),
    }
}

fn main() {
    println!("{:?}", finish(Ok(14), true));
    println!("{:?}", finish(Err(3), false));
}`, 'The edge chooses the stream and the exit code; it does not parse or evaluate. The same function can be unit-tested without spawning a process.'),
      p('Configuration is not the same as arguments. Arguments belong to one invocation; configuration belongs to an environment and may come from a file, environment variables, or defaults. Resolve precedence explicitly and document it. A tool that silently reads three sources in an undocumented order is a debugging trap. Parse once, at startup, into a typed configuration, and pass it down.'),
      p('Logging is an operational interface. Use `tracing` or `log` when you need structured events, levels, and spans; use `eprintln!` for a tiny tool. Never print progress to stdout if stdout is the report. A consumer piping your output into `jq` should not have to strip a banner. Make the diagnostic stream boring, stable, and safe to collect.'),
      p('Versioning is part of the contract. A CLI\'s flags, output format, exit codes, and configuration keys are all public API. Removing a flag or changing the meaning of an exit code is a breaking change even if the binary still starts. Keep a changelog, use semantic versioning for the package, and give scripts a stable machine-readable output mode when humans and programs share the same command. For a library, `#[non_exhaustive]` and sealed traits can preserve room to grow; for a binary, a documented deprecation window is usually enough. The goal is not ceremony. It is that a user can upgrade without reading the entire source history.'),
      p('Reproducibility is the difference between “it built on my machine” and a release. Commit `Cargo.lock` for a binary, pin the toolchain in `rust-toolchain.toml`, and build in a clean CI environment with the same target triple. Record the compiler version and the commit hash in `--version` output. If you cross-compile, test the artifact on the target platform or in an emulator; a successful link is not a successful run. Keep the build cache out of the release artifact and make the archive contain the binary, the license, and a short README. A user should be able to verify what they downloaded without recreating your desktop.'),
      p('Write the operational checklist before the launch: how to install, how to upgrade, where configuration lives, which exit codes mean what, how to read logs, and how to roll back. Exercise it on a clean machine or container. Ship a `--help` that fits on one screen and a `--version` that identifies the build. For a service, add a health endpoint and a shutdown signal; for a CLI, add a dry-run mode when the operation is destructive. The final review is not “does it compile?” but “can someone else operate this at 3 a.m. without me?” That is the standard the rest of the path has been preparing you for.'),
      note('Under the hood', 'The release profile defaults to optimisation level 3, no debug assertions, and no overflow checks. `lto = "thin"` or `"fat"`, `codegen-units = 1`, and `panic = "abort"` change size and speed tradeoffs; measure before adopting them globally. A binary built on one machine may not be reproducible on another unless the toolchain, target, and dependency lockfile are pinned. Commit `Cargo.lock` for binaries, publish the toolchain file, and build in a clean environment for releases.', 'note'),
      broken(String.raw`use std::fs;

fn main() -> Result<(), String> {
    let text = fs::read_to_string("input.txt")?;
    println!("{}", text);
    Ok(())
}`, 'error[E0277]: `?` cannot convert the error to `String`. Return `Box<dyn Error>` or map the I/O error explicitly. The compiler is asking you to choose a public error contract.'),
      p('That error is an architecture question disguised as a type error. A tiny tool can return `Box<dyn Error>` and print it at the edge. A library should define a domain error and implement `Display` and `Error`. A CLI that scripts call should map each failure family to a documented exit code. Pick one and keep it consistent; mixed error strategies are how a tool becomes unpredictable.'),
      note('From another language', 'Python and Ruby scripts often treat a traceback as the error report. Go returns errors explicitly and encourages `os.Exit` at the top. Rust is closest to Go in structure and closest to Python in the quality of the default diagnostics. The difference is that Rust makes you choose where ownership, errors, and I/O meet, which is exactly where production bugs hide.', 'note'),
      quiz('Where should a successful report go, and where should a diagnostic go?', ['Both to stdout', 'Report to stdout, diagnostics to stderr', 'Report to stderr, diagnostics to stdout', 'Both to a log file'], 1, 'Separating streams lets a pipeline consume the report without mixing in error text.'),
      quiz('What makes a release build reproducible?', ['Running it twice on the same machine', 'Pinned toolchain, target, dependencies, and a clean build environment', 'Using debug mode', 'Disabling LTO'], 1, 'Reproducibility is a property of the inputs and the environment, not of repeated runs.'),
      quiz('Why is `--help` a success case?', ['It is faster than running', 'The user asked for usage and the program fulfilled the request', 'It bypasses argument validation', 'Rust requires exit code 0 for all flags'], 1, 'Requesting help is a valid invocation. It prints to stdout and exits 0.'),
      retrieval('Describe the command-line contract of a production tool: arguments, streams, exit codes, and configuration precedence.', 'Arguments are parsed once into a typed options value; unknown or missing values produce a usage error. The report goes to stdout, diagnostics to stderr. Exit 0 means success, 1 means a runtime failure, and 2 means a usage error. Configuration is resolved from explicit arguments, then documented environment variables, then a config file, then defaults, with the precedence written down.', 'Name the four channels: argv, stdout, stderr, exit status. Then add configuration.'),
      drill([
        'Add `--version` to the parser, then route it to stdout with exit code 0.',
        'Map parse errors to stderr with exit code 1, and usage errors to exit code 2.',
        'Create a `tests/cli.rs` integration test that runs `--help` and asserts exit code 0 and a stdout line.'
      ]),
      lab(
        'Book Lab · Parse an expression command',
        'Parse the arguments ["--json", "2 + 3"] and print `json=true expression=2 + 3`.',
        '// Parse --json and the expression, then print both values.\n',
        'json=true expression=2 + 3',
        ['A flag changes an option; the remaining argument is the expression.', 'Reject a second expression as a usage error.'],
        'struct Options { expression: String, json: bool }\n\nfn parse(args: &[String]) -> Result<Options, String> {\n    let mut json = false;\n    let mut expression = None;\n    for argument in args {\n        if argument == "--json" {\n            json = true;\n        } else if expression.is_none() {\n            expression = Some(argument.clone());\n        } else {\n            return Err(String::from("expected one expression"));\n        }\n    }\n    Ok(Options { expression: expression.ok_or("expected an expression")?, json })\n}\n\nlet args = vec![String::from("--json"), String::from("2 + 3")];\nlet options = parse(&args).unwrap();\nprintln!("json={} expression={}", options.json, options.expression);',
        'A flag is a small protocol. Parse it once, validate it at the boundary, and pass a typed value inward.'
      ),
      mission([
        'Minutes 0–15: run the argument parser and the pure formatter; add a `--json` case.',
        'Minutes 15–35: write the CLI contract on paper: args, streams, exit codes, configuration precedence.',
        'Minutes 35–55: reproduce the `?` conversion error and repair it twice, once with `Box<dyn Error>` and once with an explicit map.',
        'Minutes 55–85: solve `rsd-30-cli-flags`; test help, version, a usage error, a parse error, and both output modes.',
        'Minutes 85–100: solve `rsd-s6-pipeline`; compose the router, evaluator, diagnostic positions, and request limit in one function.',
        'Minutes 100–120: split a small tool into `src/lib.rs`, `src/main.rs`, and one integration test. Build with `--release`.',
        'Minutes 120–130: write a README with install, usage, exit codes, and one known limitation. That is the release.'
      ]),
      bookMap('the Cargo chapters and the final-project chapters', 'The Book\'s final project is a multithreaded web server; this seminar applies the same shipping discipline to a command-line tool.'),
    ],
    checkpoint: checkpoint(
      'Parse ["--help"] and print whether the help flag is set.',
      '// Parse --help and print true.\n',
      'true',
      ['A help flag is a boolean option, not an expression.', 'Print the boolean from the parsed options.'],
      'let args = vec![String::from("--help")];\nlet mut help = false;\nfor argument in &args {\n    if argument == "--help" {\n        help = true;\n    }\n}\nprintln!("{}", help);'
    ),
    problem: 'rsd-30-cli-flags'
  }
];
