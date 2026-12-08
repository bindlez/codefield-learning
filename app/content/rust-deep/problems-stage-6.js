import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'rust',
    id: 'rsd-26-parser-expr',
    title: 'Evaluate an arithmetic expression',
    statement: 'Evaluate an integer expression containing +, -, *, /, parentheses, and unary minus. Operators have the usual precedence, division truncates toward zero, and division by zero returns 0. Assume the input is otherwise well formed.',
    difficulty: 'Hard',
    functionName: 'evalExpr',
    params: [{ name: 'expression', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Parser', 'Recursion', 'Interpreter'],
    examples: [{ input: 'expression = "2 + 3 * 4"', output: '14' }],
    hints: ['Write one function per precedence level: expression, term, factor.', 'A parenthesized factor calls expression recursively.', 'Handle unary minus inside factor before reading a number.'],
    constraints: ['0 <= expression length <= 1000', 'The expression is non-empty and otherwise valid', 'Intermediate and final values fit in an i32'],
    explanation: 'Recursive descent encodes precedence in the call graph. expression handles + and -, term handles * and /, and factor handles numbers, unary minus, and parentheses. The cursor advances monotonically, so the parse is O(n).',
    starter: 'impl Solution {\n    pub fn eval_expr(expression: String) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`struct Parser {
    chars: Vec<char>,
    position: usize,
}

impl Parser {
    fn new(input: &str) -> Self {
        Self { chars: input.chars().collect(), position: 0 }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.position).copied()
    }

    fn skip_spaces(&mut self) {
        while self.peek() == Some(' ') {
            self.position += 1;
        }
    }

    fn expression(&mut self) -> i32 {
        let mut value = self.term();
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('+') => {
                    self.position += 1;
                    value += self.term();
                }
                Some('-') => {
                    self.position += 1;
                    value -= self.term();
                }
                _ => return value,
            }
        }
    }

    fn term(&mut self) -> i32 {
        let mut value = self.factor();
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('*') => {
                    self.position += 1;
                    value *= self.factor();
                }
                Some('/') => {
                    self.position += 1;
                    let divisor = self.factor();
                    value = if divisor == 0 { 0 } else { value / divisor };
                }
                _ => return value,
            }
        }
    }

    fn factor(&mut self) -> i32 {
        self.skip_spaces();
        if self.peek() == Some('-') {
            self.position += 1;
            return -self.factor();
        }
        if self.peek() == Some('(') {
            self.position += 1;
            let value = self.expression();
            self.skip_spaces();
            if self.peek() == Some(')') {
                self.position += 1;
            }
            return value;
        }
        let mut number: i32 = 0;
        let mut found = false;
        while let Some(character) = self.peek() {
            if let Some(digit) = character.to_digit(10) {
                number = number * 10 + digit as i32;
                self.position += 1;
                found = true;
            } else {
                break;
            }
        }
        if found { number } else { 0 }
    }
}

impl Solution {
    pub fn eval_expr(expression: String) -> i32 {
        let mut parser = Parser::new(&expression);
        parser.expression()
    }
}`,
    tests: [
      { args: ['2 + 3 * 4'], expected: 14 },
      { args: ['(2 + 3) * 4'], expected: 20 },
      { args: ['10 / 3'], expected: 3 },
      { args: ['2 * (3 + 4) - 5'], expected: 9 },
      { args: ['-(3 + 4)'], expected: -7 },
      { args: ['8 / 0'], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-27-diagnostic-span',
    title: 'Map an offset to a diagnostic position',
    statement: 'Given source text and a byte offset, return [line, column] using one-based positions. Clamp an offset past the end to the end of the text. Columns count characters, not bytes, and an offset inside a multi-byte character is clamped back to that character boundary.',
    difficulty: 'Medium',
    functionName: 'lineColumn',
    params: [{ name: 'source', type: 'string' }, { name: 'offset', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Diagnostics', 'Unicode', 'Source maps'],
    examples: [{ input: 'source = "let x = ;", offset = 8', output: '[1, 9]' }],
    hints: ['Find the last newline before the offset.', 'Count characters, not bytes, in the line prefix.', 'Use is_char_boundary to avoid slicing inside a character.'],
    constraints: ['0 <= source length <= 10000', '0 <= offset <= 100000'],
    explanation: 'The line is one plus the number of newlines before the offset. The column is one plus the number of characters between the start of that line and the offset. Clamping to a character boundary keeps the slice valid for UTF-8.',
    starter: 'impl Solution {\n    pub fn line_column(source: String, offset: i32) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn line_column(source: String, offset: i32) -> Vec<i32> {
        let mut end = (offset.max(0) as usize).min(source.len());
        while !source.is_char_boundary(end) {
            end -= 1;
        }
        let prefix = &source[..end];
        let line = prefix.matches('\n').count() as i32 + 1;
        let line_start = prefix.rfind('\n').map(|index| index + 1).unwrap_or(0);
        let column = prefix[line_start..].chars().count() as i32 + 1;
        vec![line, column]
    }
}`,
    tests: [
      { args: ['let x = ;', 8], expected: [1, 9] },
      { args: ['a\nbb\nccc', 5], expected: [3, 1] },
      { args: ['', 0], expected: [1, 1] },
      { args: ['abc', 100], expected: [1, 4] },
      { args: ['é', 1], expected: [1, 1] },
      { args: ['é', 2], expected: [1, 2] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-28-router',
    title: 'Route a tiny HTTP-style request',
    statement: 'Return the response for a request. GET /health returns "200 ok", GET / returns "200 home", an unknown path returns "404 not found", and a non-GET request to a known path returns "405 method not allowed". A non-GET request to an unknown path is also 404.',
    difficulty: 'Medium',
    functionName: 'route',
    params: [{ name: 'method', type: 'string' }, { name: 'path', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Service', 'Routing', 'Protocol'],
    examples: [{ input: 'method = "GET", path = "/health"', output: '"200 ok"' }],
    hints: ['Match on the pair (method, path).', 'Check whether the path is known before deciding 405 versus 404.'],
    constraints: ['method and path are non-empty', 'Comparisons are case-sensitive'],
    explanation: 'The router is a pure function. It first classifies the path, then checks the method, so a known path with the wrong method is a 405 while an unknown path is always a 404.',
    starter: 'impl Solution {\n    pub fn route(method: String, path: String) -> String {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn route(method: String, path: String) -> String {
        let known = path == "/" || path == "/health";
        if !known {
            return String::from("404 not found");
        }
        if method != "GET" {
            return String::from("405 method not allowed");
        }
        match path.as_str() {
            "/health" => String::from("200 ok"),
            "/" => String::from("200 home"),
            _ => String::from("404 not found"),
        }
    }
}`,
    tests: [
      { args: ['GET', '/health'], expected: '200 ok' },
      { args: ['GET', '/'], expected: '200 home' },
      { args: ['POST', '/health'], expected: '405 method not allowed' },
      { args: ['GET', '/missing'], expected: '404 not found' },
      { args: ['POST', '/missing'], expected: '404 not found' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-29-rate-limit',
    title: 'Rolling-window rate limit',
    statement: 'A limiter allows at most capacity requests in any window of window seconds, inclusive of both ends. Given sorted arrival timestamps, return how many requests are allowed. A request is allowed when fewer than capacity accepted requests fall inside its window.',
    difficulty: 'Hard',
    functionName: 'allowedCount',
    params: [
      { name: 'capacity', type: 'integer' },
      { name: 'window', type: 'integer' },
      { name: 'arrivals', type: 'integer[]' }
    ],
    returns: { type: 'integer' },
    tags: ['Rust', 'Rate limits', 'VecDeque', 'Sliding window'],
    examples: [{ input: 'capacity = 2, window = 3, arrivals = [0, 1, 2, 3]', output: '2' }],
    hints: ['Keep the timestamps of allowed requests in a VecDeque.', 'Remove timestamps outside the window before checking the capacity.', 'Timestamps are sorted, so the queue is ordered.'],
    constraints: ['0 <= capacity <= 100000', '1 <= window <= 100000', '0 <= arrivals.length <= 100000', 'arrivals is sorted in non-decreasing order'],
    explanation: 'The queue holds only accepted timestamps. Before each arrival, discard accepted requests older than t - window; if the remaining count is below capacity, accept and push. Each arrival is pushed and popped at most once, so the total cost is O(n).',
    starter: 'impl Solution {\n    pub fn allowed_count(capacity: i32, window: i32, arrivals: Vec<i32>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`use std::collections::VecDeque;

impl Solution {
    pub fn allowed_count(capacity: i32, window: i32, arrivals: Vec<i32>) -> i32 {
        if capacity <= 0 {
            return 0;
        }
        let capacity = capacity as usize;
        let window = window.max(1);
        let mut accepted: VecDeque<i32> = VecDeque::new();
        let mut allowed = 0;
        for time in arrivals {
            while let Some(front) = accepted.front().copied() {
                if front < time.saturating_sub(window) {
                    accepted.pop_front();
                } else {
                    break;
                }
            }
            if accepted.len() < capacity {
                accepted.push_back(time);
                allowed += 1;
            }
        }
        allowed
    }
}`,
    tests: [
      { args: [2, 3, [0, 1, 2, 3]], expected: 2 },
      { args: [3, 2, [0, 0, 1, 2]], expected: 3 },
      { args: [2, 3, []], expected: 0 },
      { args: [0, 5, [1, 2, 3]], expected: 0 },
      { args: [1, 1, [1, 2, 3]], expected: 2 },
      { args: [2, 2, [5, 6, 7, 8]], expected: 3 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-30-cli-flags',
    title: 'Implement the expression CLI contract',
    statement: 'Run the expression command-line contract and return [stdout, stderr, exit_code] as three strings. `--help` prints "usage: expr [--json] &lt;expression&gt;" to stdout and exits 0; `--version` prints "expr 1.0.0" to stdout and exits 0. `--json` changes a successful result to {"value":N}. An unknown option, a missing expression, or more than one expression writes an error to stderr and exits 2. An expression parse error writes "error: parse error at column C" to stderr and exits 1. A successful expression writes its value to stdout and exits 0.',
    difficulty: 'Hard',
    functionName: 'runCli',
    params: [{ name: 'args', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'CLI', 'Exit codes', 'Parser', 'Streams'],
    examples: [{ input: 'args = ["--json", "2 + 3 * 4"]', output: '["{\\"value\\":14}\\n", "", "0"]' }],
    hints: ['Check --help and --version before parsing the remaining arguments.', 'Keep stdout and stderr separate, and return the exit code as a string.', 'The parser reports the zero-based character position where parsing failed.'],
    constraints: ['0 <= args.length <= 1000', 'Each argument is valid UTF-8', 'Intermediate values fit in an i32'],
    explanation: 'A CLI is a data contract: arguments become options, the pure evaluator produces a value or a position, and the edge chooses the stream and exit code. Building the whole result as three strings makes the contract testable without spawning a process.',
    starter: 'impl Solution {\n    pub fn run_cli(args: Vec<String>) -> Vec<String> {\n        todo!()\n    }\n}',
    solution: String.raw`struct Parser {
    chars: Vec<char>,
    position: usize,
}

impl Parser {
    fn new(input: &str) -> Self {
        Self { chars: input.chars().collect(), position: 0 }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.position).copied()
    }

    fn skip_spaces(&mut self) {
        while self.peek().is_some_and(|character| character.is_whitespace()) {
            self.position += 1;
        }
    }

    fn expression(&mut self) -> Result<i32, usize> {
        let mut value = self.term()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('+') => {
                    self.position += 1;
                    value += self.term()?;
                }
                Some('-') => {
                    self.position += 1;
                    value -= self.term()?;
                }
                _ => return Ok(value),
            }
        }
    }

    fn term(&mut self) -> Result<i32, usize> {
        let mut value = self.factor()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('*') => {
                    self.position += 1;
                    value *= self.factor()?;
                }
                Some('/') => {
                    self.position += 1;
                    let divisor = self.factor()?;
                    value = if divisor == 0 { 0 } else { value / divisor };
                }
                _ => return Ok(value),
            }
        }
    }

    fn factor(&mut self) -> Result<i32, usize> {
        self.skip_spaces();
        match self.peek() {
            Some('-') => {
                self.position += 1;
                Ok(-self.factor()?)
            }
            Some('(') => {
                self.position += 1;
                let value = self.expression()?;
                self.skip_spaces();
                if self.peek() == Some(')') {
                    self.position += 1;
                    Ok(value)
                } else {
                    Err(self.position)
                }
            }
            Some(character) if character.is_ascii_digit() => {
                let mut number: i32 = 0;
                while let Some(character) = self.peek() {
                    if let Some(digit) = character.to_digit(10) {
                        number = number
                            .checked_mul(10)
                            .and_then(|value| value.checked_add(digit as i32))
                            .ok_or(self.position)?;
                        self.position += 1;
                    } else {
                        break;
                    }
                }
                Ok(number)
            }
            _ => Err(self.position),
        }
    }

    fn parse(&mut self) -> Result<i32, usize> {
        let value = self.expression()?;
        self.skip_spaces();
        if self.position == self.chars.len() {
            Ok(value)
        } else {
            Err(self.position)
        }
    }
}

fn run(args: &[String]) -> (String, String, i32) {
    if args.iter().any(|argument| argument == "--help") {
        return (String::from("usage: expr [--json] <expression>\n"), String::new(), 0);
    }
    if args.iter().any(|argument| argument == "--version") {
        return (String::from("expr 1.0.0\n"), String::new(), 0);
    }
    let mut json = false;
    let mut expression: Option<String> = None;
    for argument in args {
        match argument.as_str() {
            "--json" => json = true,
            other if other.starts_with("--") => {
                return (String::new(), format!("error: unknown option {}\n", other), 2);
            }
            other => {
                if expression.is_some() {
                    return (String::new(), String::from("error: expected one expression\n"), 2);
                }
                expression = Some(other.to_string());
            }
        }
    }
    let Some(expression) = expression else {
        return (String::new(), String::from("error: expected an expression\n"), 2);
    };
    match Parser::new(&expression).parse() {
        Ok(value) if json => (format!("{{\"value\":{}}}\n", value), String::new(), 0),
        Ok(value) => (format!("{}\n", value), String::new(), 0),
        Err(column) => (String::new(), format!("error: parse error at column {}\n", column), 1),
    }
}

impl Solution {
    pub fn run_cli(args: Vec<String>) -> Vec<String> {
        let (stdout, stderr, exit_code) = run(&args);
        vec![stdout, stderr, exit_code.to_string()]
    }
}`,
    tests: [
      { args: [['2 + 3 * 4']], expected: ['14\n', '', '0'] },
      { args: [['--json', '2 + 3 * 4']], expected: ['{"value":14}\n', '', '0'] },
      { args: [['--help']], expected: ['usage: expr [--json] <expression>\n', '', '0'] },
      { args: [['--version']], expected: ['expr 1.0.0\n', '', '0'] },
      { args: [[]], expected: ['', 'error: expected an expression\n', '2'] },
      { args: [['--bogus', '1']], expected: ['', 'error: unknown option --bogus\n', '2'] },
      { args: [['1 +']], expected: ['', 'error: parse error at column 3\n', '1'] },
      { args: [['--json']], expected: ['', 'error: expected an expression\n', '2'] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s6-interpreter',
    title: 'Evaluate postfix notation',
    statement: 'Evaluate a reverse Polish expression. Tokens are integers or one of + - * /. Division truncates toward zero. Return 0 for an invalid expression, including division by zero or too few operands.',
    difficulty: 'Hard',
    functionName: 'evalPostfix',
    params: [{ name: 'tokens', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Interpreter', 'Stack', 'Error handling'],
    examples: [{ input: 'tokens = ["2", "3", "+", "4", "*"]', output: '20' }],
    hints: ['Push parsed integers onto a Vec<i32>.', 'For an operator, pop the right operand first.', 'Check that exactly one value remains at the end.'],
    constraints: ['0 <= tokens.length <= 10000', 'Every intermediate value fits in an i32'],
    explanation: 'Postfix needs no precedence table. Numbers push; operators pop two values and push one. The stack depth is the expression depth, and a final stack with exactly one value proves the expression consumed all operands.',
    starter: 'impl Solution {\n    pub fn eval_postfix(tokens: Vec<String>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn eval_postfix(tokens: Vec<String>) -> i32 {
        if tokens.is_empty() {
            return 0;
        }
        let mut stack: Vec<i32> = Vec::new();
        for token in tokens {
            match token.as_str() {
                "+" | "-" | "*" | "/" => {
                    let Some(right) = stack.pop() else { return 0; };
                    let Some(left) = stack.pop() else { return 0; };
                    let value = match token.as_str() {
                        "+" => left + right,
                        "-" => left - right,
                        "*" => left * right,
                        _ => {
                            if right == 0 {
                                return 0;
                            }
                            left / right
                        }
                    };
                    stack.push(value);
                }
                _ => match token.parse::<i32>() {
                    Ok(value) => stack.push(value),
                    Err(_) => return 0,
                },
            }
        }
        if stack.len() == 1 { stack[0] } else { 0 }
    }
}`,
    tests: [
      { args: [['2', '3', '+', '4', '*']], expected: 20 },
      { args: [['4', '13', '5', '/', '+']], expected: 6 },
      { args: [['5']], expected: 5 },
      { args: [['1', '0', '/']], expected: 0 },
      { args: [[]], expected: 0 },
      { args: [['2', '+']], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s6-service-state',
    title: 'Count service responses',
    statement: 'Each request is "METHOD PATH". Count responses as [ok, not_found, method_not_allowed]. GET / and GET /health are ok; a non-GET request to a known path is method_not_allowed; every request to an unknown path is not_found.',
    difficulty: 'Medium',
    functionName: 'routeCounts',
    params: [{ name: 'requests', type: 'string[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Service', 'State', 'Protocol'],
    examples: [{ input: 'requests = ["GET /health", "POST /"]', output: '[1, 0, 1]' }],
    hints: ['Split each request once with split_whitespace.', 'Classify the path before the method.', 'Keep three counters.'],
    constraints: ['0 <= requests.length <= 10000', 'Each request has exactly two whitespace-separated parts'],
    explanation: 'The protocol is a pure classifier. Path validity is checked first, then method validity, then the route table. Counting is independent of transport, which is what makes the service testable.',
    starter: 'impl Solution {\n    pub fn route_counts(requests: Vec<String>) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn route_counts(requests: Vec<String>) -> Vec<i32> {
        let mut ok = 0;
        let mut not_found = 0;
        let mut method_not_allowed = 0;
        for request in requests {
            let mut parts = request.split_whitespace();
            let method = parts.next().unwrap_or("");
            let path = parts.next().unwrap_or("");
            let known = path == "/" || path == "/health";
            if !known {
                not_found += 1;
            } else if method != "GET" {
                method_not_allowed += 1;
            } else {
                ok += 1;
            }
        }
        vec![ok, not_found, method_not_allowed]
    }
}`,
    tests: [
      { args: [['GET /health', 'POST /']], expected: [1, 0, 1] },
      { args: [['GET /', 'GET /health']], expected: [2, 0, 0] },
      { args: [['POST /missing']], expected: [0, 1, 0] },
      { args: [[]], expected: [0, 0, 0] },
      { args: [['DELETE /health', 'GET /missing']], expected: [0, 1, 1] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s6-pipeline',
    title: 'Integrated expression service',
    statement: 'Process requests of the form "METHOD /evaluate EXPR" through the shared capstone service. Return "404" for an unknown path, "405" for a non-GET request to /evaluate, "429" after limit evaluations, "200 &lt;value&gt;" for a successful evaluation, or "400 error@&lt;column&gt;" with the zero-based character position where parsing failed. Only a valid GET /evaluate request consumes the limit; limit <= 0 means no request is evaluated. Division by zero evaluates to 0, and intermediate values fit in i32.',
    difficulty: 'Hard',
    functionName: 'runService',
    params: [
      { name: 'requests', type: 'string[]' },
      { name: 'limit', type: 'integer' }
    ],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Service', 'Interpreter', 'Diagnostics', 'Rate limit'],
    examples: [{ input: 'requests = ["GET /evaluate 2 + 3 * 4", "POST /evaluate 1 + 1", "GET /missing"], limit = 5', output: '["200 14", "405", "404"]' }],
    hints: ['Classify the path, then the method, then the limit, then parse the expression.', 'Only a valid GET /evaluate request consumes the limit.', 'Check that the parser consumed the whole expression; a trailing token is an error at its position.'],
    constraints: ['0 <= requests.length <= 10000', 'Each request has a method, a path, and an optional expression', 'Expression length <= 1000', 'Intermediate values fit in an i32'],
    explanation: 'This is the capstone in one function: the router owns path and method classification, the limiter owns admission, the parser owns precedence and positions, the evaluator owns arithmetic, and the formatter owns the response contract. Front-loading 404 and 405 means malformed routes never consume the evaluation budget, which is exactly the layering the service seminar describes.',
    starter: 'impl Solution {\n    pub fn run_service(requests: Vec<String>, limit: i32) -> Vec<String> {\n        todo!()\n    }\n}',
    solution: String.raw`struct Parser {
    chars: Vec<char>,
    position: usize,
}

impl Parser {
    fn new(input: &str) -> Self {
        Self { chars: input.chars().collect(), position: 0 }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.position).copied()
    }

    fn skip_spaces(&mut self) {
        while self.peek().is_some_and(|character| character.is_whitespace()) {
            self.position += 1;
        }
    }

    fn expression(&mut self) -> Result<i32, usize> {
        let mut value = self.term()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('+') => {
                    self.position += 1;
                    value += self.term()?;
                }
                Some('-') => {
                    self.position += 1;
                    value -= self.term()?;
                }
                _ => return Ok(value),
            }
        }
    }

    fn term(&mut self) -> Result<i32, usize> {
        let mut value = self.factor()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('*') => {
                    self.position += 1;
                    value *= self.factor()?;
                }
                Some('/') => {
                    self.position += 1;
                    let divisor = self.factor()?;
                    value = if divisor == 0 { 0 } else { value / divisor };
                }
                _ => return Ok(value),
            }
        }
    }

    fn factor(&mut self) -> Result<i32, usize> {
        self.skip_spaces();
        match self.peek() {
            Some('-') => {
                self.position += 1;
                Ok(-self.factor()?)
            }
            Some('(') => {
                self.position += 1;
                let value = self.expression()?;
                self.skip_spaces();
                if self.peek() == Some(')') {
                    self.position += 1;
                    Ok(value)
                } else {
                    Err(self.position)
                }
            }
            Some(character) if character.is_ascii_digit() => {
                let mut number: i32 = 0;
                while let Some(character) = self.peek() {
                    if let Some(digit) = character.to_digit(10) {
                        number = number
                            .checked_mul(10)
                            .and_then(|value| value.checked_add(digit as i32))
                            .ok_or(self.position)?;
                        self.position += 1;
                    } else {
                        break;
                    }
                }
                Ok(number)
            }
            _ => Err(self.position),
        }
    }

    fn parse(&mut self) -> Result<i32, usize> {
        let value = self.expression()?;
        self.skip_spaces();
        if self.position == self.chars.len() {
            Ok(value)
        } else {
            Err(self.position)
        }
    }
}

impl Solution {
    pub fn run_service(requests: Vec<String>, limit: i32) -> Vec<String> {
        let capacity = limit.max(0) as usize;
        let mut evaluated = 0;
        let mut output = Vec::with_capacity(requests.len());
        for request in requests {
            let mut parts = request.splitn(3, ' ');
            let method = parts.next().unwrap_or("");
            let path = parts.next().unwrap_or("");
            let expression = parts.next().unwrap_or("");
            if path != "/evaluate" {
                output.push("404".to_string());
                continue;
            }
            if method != "GET" {
                output.push("405".to_string());
                continue;
            }
            if evaluated >= capacity {
                output.push("429".to_string());
                continue;
            }
            evaluated += 1;
            let mut parser = Parser::new(expression);
            match parser.parse() {
                Ok(value) => output.push(format!("200 {value}")),
                Err(column) => output.push(format!("400 error@{column}")),
            }
        }
        output
    }
}
`,
    tests: [
      { args: [['GET /evaluate 2 + 3 * 4', 'POST /evaluate 1 + 1', 'GET /missing'], 5], expected: ['200 14', '405', '404'] },
      { args: [['GET /evaluate 1 +', 'GET /evaluate 9 / 0'], 5], expected: ['400 error@3', '200 0'] },
      { args: [['GET /evaluate 1 + 1', 'GET /evaluate 2 + 2', 'GET /evaluate 3 + 3'], 2], expected: ['200 2', '200 4', '429'] },
      { args: [['GET /missing', 'GET /evaluate 1 + 1'], 1], expected: ['404', '200 2'] },
      { args: [['GET /evaluate (1 + 2', 'GET /evaluate 4 @ 5'], 5], expected: ['400 error@6', '400 error@2'] },
      { args: [['GET /evaluate 1 + 1'], 0], expected: ['429'] },
      { args: [[], 5], expected: [] }
    ]
  })
];
