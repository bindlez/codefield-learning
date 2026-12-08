import { authoredProblem } from '../building-blocks.js';

// The graded problem set for Rustlings Rebuilt. Every problem is expressible
// with the Content SDK's compiled-practice types (integer, string, double,
// boolean and arrays of those), so the same tests run locally and remotely.
export const problems = [
  authoredProblem({
    language: 'rust',
    id: 'rlb-greet',
    title: 'A greeting with a contract',
    statement: 'Return a greeting in the form "Hello, NAME!" after trimming surrounding whitespace from NAME. An empty name becomes "friend".',
    difficulty: 'Easy',
    functionName: 'greet',
    params: [{ name: 'name', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Strings', 'Functions'],
    examples: [
      { input: 'name = "Ada"', output: '"Hello, Ada!"' },
      { input: 'name = "  "', output: '"Hello, friend!"' }
    ],
    constraints: ['0 <= name.length <= 200'],
    hints: ['Trim first, then test whether the result is empty.', 'format! can interpolate a trimmed &str.'],
    explanation: 'The function owns a String parameter but only reads it. Trimming returns a slice; format! builds the owned result.',
    starter: String.raw`impl Solution {
    pub fn greet(name: String) -> String {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn greet(name: String) -> String {
        let name = name.trim();
        if name.is_empty() {
            String::from("Hello, friend!")
        } else {
            format!("Hello, {name}!")
        }
    }
}`,
    tests: [
      { args: ['Ada'], expected: 'Hello, Ada!' },
      { args: ['  Rust  '], expected: 'Hello, Rust!' },
      { args: [''], expected: 'Hello, friend!' },
      { args: ['   '], expected: 'Hello, friend!' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-clamp',
    title: 'Clamp a score',
    statement: 'Return value clamped into the inclusive range [min, max]. You may assume min <= max.',
    difficulty: 'Easy',
    functionName: 'clampScore',
    params: [
      { name: 'value', type: 'integer' },
      { name: 'min', type: 'integer' },
      { name: 'max', type: 'integer' }
    ],
    returns: { type: 'integer' },
    tags: ['Rust', 'Control flow', 'i32'],
    examples: [
      { input: 'value = 12, min = 0, max = 10', output: '10' },
      { input: 'value = -3, min = 0, max = 10', output: '0' }
    ],
    constraints: ['min <= max', 'All values fit in i32.'],
    hints: ['Compare against max first, then min.', 'i32 has max and min methods, but explicit branches are clearer for a first pass.'],
    explanation: 'Clamping is an order-sensitive operation: apply the upper bound and the lower bound, and the result is unchanged when the value already fits.',
    starter: String.raw`impl Solution {
    pub fn clamp_score(value: i32, min: i32, max: i32) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn clamp_score(value: i32, min: i32, max: i32) -> i32 {
        value.max(min).min(max)
    }
}`,
    tests: [
      { args: [12, 0, 10], expected: 10 },
      { args: [-3, 0, 10], expected: 0 },
      { args: [5, 0, 10], expected: 5 },
      { args: [10, 10, 10], expected: 10 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-running-total',
    title: 'A running total',
    statement: 'Return a new vector where each position contains the sum of the input values up to and including that position. Return an empty vector for empty input.',
    difficulty: 'Easy',
    functionName: 'runningTotal',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Vectors', 'Loops', 'Mutation'],
    examples: [
      { input: 'values = [1, 2, 3]', output: '[1, 3, 6]' },
      { input: 'values = []', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 10000', 'Each partial sum fits in i32.'],
    hints: ['Create a mutable Vec with the same capacity as values.', 'Keep one mutable total and push it after each addition.'],
    explanation: 'A single pass with one accumulator is O(n) time. Reserving capacity avoids repeated reallocations without changing the result.',
    starter: String.raw`impl Solution {
    pub fn running_total(values: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn running_total(values: Vec<i32>) -> Vec<i32> {
        let mut total = 0;
        let mut output = Vec::with_capacity(values.len());
        for value in values {
            total += value;
            output.push(total);
        }
        output
    }
}`,
    tests: [
      { args: [[1, 2, 3]], expected: [1, 3, 6] },
      { args: [[]], expected: [] },
      { args: [[5]], expected: [5] },
      { args: [[-1, 1, -1]], expected: [-1, 0, -1] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-longest-word',
    title: 'The longest word',
    statement: 'Return the longest whitespace-separated word in the text. If several words tie, return the first one. Return an empty string when there are no words.',
    difficulty: 'Easy',
    functionName: 'longestWord',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Strings', 'Iterators', 'Borrowing'],
    examples: [
      { input: 'text = "the quick brown fox"', output: '"quick"' },
      { input: 'text = "a bb cc"', output: '"bb"' }
    ],
    constraints: ['0 <= text.length <= 10000', 'Words are separated by whitespace.', 'Compare by byte length.'],
    hints: ['split_whitespace gives you borrowed words.', 'Keep the current winner as a &str; do not clone every word.'],
    explanation: 'The winner is a slice of the input, so borrowing it avoids allocation. Ties keep the earlier word because the replacement is strictly longer.',
    starter: String.raw`impl Solution {
    pub fn longest_word(text: String) -> String {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn longest_word(text: String) -> String {
        let mut best = "";
        for word in text.split_whitespace() {
            if word.len() > best.len() {
                best = word;
            }
        }
        best.to_string()
    }
}`,
    tests: [
      { args: ['the quick brown fox'], expected: 'quick' },
      { args: ['a bb cc'], expected: 'bb' },
      { args: ['   '], expected: '' },
      { args: ['rust'], expected: 'rust' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-word-count',
    title: 'Count words in order',
    statement: 'Count whitespace-separated words, ignoring case. Return entries formatted "word:count" sorted by word in ascending order.',
    difficulty: 'Medium',
    functionName: 'wordCounts',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'HashMap', 'BTreeMap', 'Strings'],
    examples: [
      { input: 'text = "Rust rust Go"', output: '["go:1", "rust:2"]' },
      { input: 'text = ""', output: '[]' }
    ],
    constraints: ['0 <= text.length <= 10000', 'Words contain no whitespace.'],
    hints: ['Use a BTreeMap so iteration is already sorted.', 'to_lowercase creates an owned key for the map.', 'format! each key/value pair into the required string.'],
    explanation: 'The map owns its keys because the lowercase form may allocate. A BTreeMap trades the average-case speed of a HashMap for deterministic ordered output without a separate sort.',
    starter: String.raw`impl Solution {
    pub fn word_counts(text: String) -> Vec<String> {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn word_counts(text: String) -> Vec<String> {
        let mut counts = std::collections::BTreeMap::new();
        for word in text.split_whitespace() {
            *counts.entry(word.to_lowercase()).or_insert(0) += 1;
        }
        counts.into_iter().map(|(word, count)| format!("{word}:{count}")).collect()
    }
}`,
    tests: [
      { args: ['Rust rust Go'], expected: ['go:1', 'rust:2'] },
      { args: [''], expected: [] },
      { args: ['b a b'], expected: ['a:1', 'b:2'] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-parse-port',
    title: 'Validate a port',
    statement: 'Parse text as an integer. Return the port when it is in the inclusive range 1..=65535; otherwise return -1. Return -1 when parsing fails.',
    difficulty: 'Easy',
    functionName: 'parsePort',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Result', 'Option', 'Parsing'],
    examples: [
      { input: 'text = "8080"', output: '8080' },
      { input: 'text = "70000"', output: '-1' }
    ],
    constraints: ['0 <= text.length <= 20', 'The port range is 1 through 65535 inclusive.'],
    hints: ['parse::<u32>() returns a Result.', 'Use .ok()? to turn a parse failure into None, then validate the range.', 'Return i32 at the boundary with an explicit invalid sentinel.'],
    explanation: 'Parsing and validation are separate steps: the parser proves the text is a number, and the range check proves the number is a legal port. Returning an Option internally makes the invalid path explicit.',
    starter: String.raw`impl Solution {
    pub fn parse_port(text: String) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn parse_port(text: String) -> i32 {
        let port = text.trim().parse::<u32>().ok();
        match port {
            Some(value) if (1..=65535).contains(&value) => value as i32,
            _ => -1,
        }
    }
}`,
    tests: [
      { args: ['8080'], expected: 8080 },
      { args: ['70000'], expected: -1 },
      { args: ['0'], expected: -1 },
      { args: ['nope'], expected: -1 },
      { args: [' 443 '], expected: 443 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-safe-divide',
    title: 'Errors as data',
    statement: 'Return an encoded Result: "Ok(<quotient>)" when right is nonzero, or "Err(division by zero)" otherwise. Implement checked_divide with a real Result and format its two variants at the boundary.',
    difficulty: 'Easy',
    functionName: 'safeDivide',
    params: [
      { name: 'left', type: 'integer' },
      { name: 'right', type: 'integer' }
    ],
    returns: { type: 'string' },
    tags: ['Rust', 'Result', 'Errors', 'Control flow'],
    examples: [
      { input: 'left = 7, right = 2', output: '"Ok(3)"' },
      { input: 'left = 7, right = 0', output: '"Err(division by zero)"' }
    ],
    constraints: ['left and right fit in i32.', 'Integer division truncates toward zero.'],
    hints: ['checked_divide returns Result<i32, String>.', 'A guard before dividing keeps the panic unreachable.', 'Match the Result to format Ok(value) or Err(message).'],
    explanation: 'The helper returns a real Result, so the failure is part of its signature instead of a sentinel. The judged boundary formats that Result as a string because the harness compares JSON values, but the implementation still has to construct and match both variants.',
    starter: String.raw`impl Solution {
    fn checked_divide(left: i32, right: i32) -> Result<i32, String> {
        todo!()
    }

    pub fn safe_divide(left: i32, right: i32) -> String {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    fn checked_divide(left: i32, right: i32) -> Result<i32, String> {
        if right == 0 {
            Err("division by zero".to_string())
        } else {
            Ok(left / right)
        }
    }

    pub fn safe_divide(left: i32, right: i32) -> String {
        match Self::checked_divide(left, right) {
            Ok(value) => format!("Ok({value})"),
            Err(error) => format!("Err({error})"),
        }
    }
}`,
    tests: [
      { args: [7, 2], expected: 'Ok(3)' },
      { args: [7, 0], expected: 'Err(division by zero)' },
      { args: [-7, 2], expected: 'Ok(-3)' },
      { args: [0, 5], expected: 'Ok(0)' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-shape-area',
    title: 'A shape registry',
    statement: 'Each shape is "circle R", "rect W H", or "square S". Return the total area using 3 * R * R, W * H, and S * S. Ignore malformed entries and unknown kinds.',
    difficulty: 'Medium',
    functionName: 'shapeArea',
    params: [{ name: 'shapes', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Enums', 'Parsing', 'Methods'],
    examples: [
      { input: 'shapes = ["circle 2", "rect 3 4", "square 5"]', output: '49' },
      { input: 'shapes = ["triangle 3 4"]', output: '0' }
    ],
    constraints: ['0 <= shapes.length <= 10000', 'Dimensions are non-negative integers that fit in i32.'],
    hints: ['Parse every entry into an enum before computing anything.', 'split_whitespace plus next() and parse() gives each field.', 'A malformed entry should return None, not a zero shape.'],
    explanation: 'Parsing at the boundary into an enum removes repeated string matching from the area calculation. Each temporary parse failure becomes a skipped entry rather than a panic.',
    starter: String.raw`impl Solution {
    pub fn shape_area(shapes: Vec<String>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`enum Shape {
    Circle(i32),
    Rect(i32, i32),
    Square(i32),
}

impl Shape {
    fn parse(text: &str) -> Option<Self> {
        let mut parts = text.split_whitespace();
        let kind = parts.next()?;
        let shape = match kind {
            "circle" => Self::Circle(parts.next()?.parse().ok()?),
            "rect" => Self::Rect(parts.next()?.parse().ok()?, parts.next()?.parse().ok()?),
            "square" => Self::Square(parts.next()?.parse().ok()?),
            _ => return None,
        };
        if parts.next().is_some() {
            return None;
        }
        Some(shape)
    }

    fn area(&self) -> i32 {
        match self {
            Self::Circle(radius) => 3 * radius * radius,
            Self::Rect(width, height) => width * height,
            Self::Square(side) => side * side,
        }
    }
}

impl Solution {
    pub fn shape_area(shapes: Vec<String>) -> i32 {
        shapes.iter()
            .filter_map(|shape| Shape::parse(shape))
            .map(|shape| shape.area())
            .sum()
    }
}`,
    tests: [
      { args: [['circle 2', 'rect 3 4', 'square 5']], expected: 49 },
      { args: [['triangle 3 4']], expected: 0 },
      { args: [[]], expected: 0 },
      { args: [['rect 2 3', 'rect 4 5']], expected: 26 },
      { args: [['circle 2 junk', 'rect 3 4 extra', 'square 4 9']], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-top-k',
    title: 'Generic top-k',
    statement: 'Implement top_k_generic<T: Ord + Clone>(values: &[T], k: i32), then wrap it for Vec<i32>. Return the k largest values in descending order, including duplicates. For k <= 0 return empty; if k exceeds the length return all values.',
    difficulty: 'Medium',
    functionName: 'topK',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'k', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Generics', 'Trait bounds', 'Sorting'],
    examples: [
      { input: 'values = [3, 1, 4, 1, 5], k = 3', output: '[5, 4, 3]' },
      { input: 'values = [2, 2], k = 5', output: '[2, 2]' }
    ],
    constraints: ['0 <= values.length <= 10000', 'values[i] fits in i32.'],
    hints: ['The helper needs T: Ord + Clone; the wrapper passes &[i32].', 'Sort a cloned Vec in descending order, then truncate.', 'Compare k against the length before taking a slice.'],
    explanation: 'The generic helper is the reusable part: Ord supplies the comparison and Clone supplies the owned copy. The public wrapper only adapts the judged i32 boundary, so the same code shape would work for strings or custom types that implement those bounds.',
    starter: String.raw`impl Solution {
    fn top_k_generic<T: Ord + Clone>(values: &[T], k: i32) -> Vec<T> {
        todo!()
    }

    pub fn top_k(values: Vec<i32>, k: i32) -> Vec<i32> {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    fn top_k_generic<T: Ord + Clone>(values: &[T], k: i32) -> Vec<T> {
        if k <= 0 {
            return Vec::new();
        }
        let mut sorted = values.to_vec();
        sorted.sort_unstable_by(|left, right| right.cmp(left));
        sorted.truncate(k as usize);
        sorted
    }

    pub fn top_k(values: Vec<i32>, k: i32) -> Vec<i32> {
        Self::top_k_generic(&values, k)
    }
}`,
    tests: [
      { args: [[3, 1, 4, 1, 5], 3], expected: [5, 4, 3] },
      { args: [[2, 2], 5], expected: [2, 2] },
      { args: [[1, 2, 3], 0], expected: [] },
      { args: [[1, 2, 3], -2], expected: [] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-normalize',
    title: 'Normalize a slug',
    statement: 'Trim the text, lowercase it, replace every run of whitespace with one hyphen, and keep only ASCII letters, digits, and hyphens. Remove leading and trailing hyphens.',
    difficulty: 'Medium',
    functionName: 'normalize',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Strings', 'Iterators', 'Text'],
    examples: [
      { input: 'text = "  Hello, Rust World!  "', output: '"hello-rust-world"' },
      { input: 'text = "---"', output: '""' }
    ],
    constraints: ['0 <= text.length <= 10000'],
    hints: ['Convert to lowercase first so filtering is predictable.', 'Build the output by hand: track whether the last emitted character was a hyphen.', 'Only emit a hyphen when the output already has content.'],
    explanation: 'The filter runs after lowercasing, and the hyphen guard prevents runs from becoming multiple separators. Trimming the final string removes both boundaries without a second regex pass.',
    starter: String.raw`impl Solution {
    pub fn normalize(text: String) -> String {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn normalize(text: String) -> String {
        let mut output = String::new();
        let mut pending_hyphen = false;
        for character in text.trim().to_lowercase().chars() {
            if character.is_ascii_alphanumeric() {
                if pending_hyphen && !output.is_empty() {
                    output.push('-');
                }
                pending_hyphen = false;
                output.push(character);
            } else if character == '-' || character.is_whitespace() {
                pending_hyphen = true;
            }
        }
        output
    }
}`,
    tests: [
      { args: ['  Hello, Rust World!  '], expected: 'hello-rust-world' },
      { args: ['---'], expected: '' },
      { args: ['Rust   ~~~~  OS'], expected: 'rust-os' },
      { args: [''], expected: '' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-parallel-sum',
    title: 'Sum in parallel',
    statement: 'Return the sum of the values using at least two worker threads. The result must be independent of completion order.',
    difficulty: 'Medium',
    functionName: 'parallelSum',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Threads', 'Channels', 'Ownership'],
    examples: [
      { input: 'values = [1, 2, 3, 4]', output: '10' },
      { input: 'values = []', output: '0' }
    ],
    constraints: ['0 <= values.length <= 10000', 'The total fits in i32.'],
    hints: ['Split the vector into chunks and give each chunk to a thread.', 'Move the chunk into the worker closure; the vector is consumed.', 'Join every handle and add the partial sums on the main thread.'],
    explanation: 'Each worker owns its chunk, so no shared mutable state is needed. Joining the handles establishes a happens-before edge before the main thread reads the totals.',
    starter: String.raw`impl Solution {
    pub fn parallel_sum(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`use std::thread;

impl Solution {
    pub fn parallel_sum(values: Vec<i32>) -> i32 {
        if values.is_empty() {
            return 0;
        }
        let chunk_size = (values.len() + 1) / 2;
        let mut chunks = values.chunks(chunk_size).map(|chunk| chunk.to_vec());
        let first = chunks.next().unwrap_or_default();
        let second = chunks.next().unwrap_or_default();
        let a = thread::spawn(move || first.iter().sum::<i32>());
        let b = thread::spawn(move || second.iter().sum::<i32>());
        a.join().unwrap_or(0) + b.join().unwrap_or(0)
    }
}`,
    tests: [
      { args: [[1, 2, 3, 4]], expected: 10 },
      { args: [[]], expected: 0 },
      { args: [[7]], expected: 7 },
      { args: [[-1, 1, -2, 2]], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-capstone-report',
    title: 'The capstone report',
    statement: 'Each line is "name:amount"; skip malformed lines. Sum amounts per name and return "name=total" entries sorted by name, joined by semicolons. Return an empty string when nothing valid remains.',
    difficulty: 'Hard',
    functionName: 'report',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'string' },
    tags: ['Rust', 'HashMap', 'Result', 'Capstone'],
    examples: [
      { input: 'lines = ["ada:2", "rust:3", "ada:5"]', output: '"ada=7;rust=3"' },
      { input: 'lines = ["bad", "x:nope"]', output: '""' }
    ],
    constraints: ['0 <= lines.length <= 10000', 'Amounts fit in i32.'],
    hints: ['Split once with split_once(\':\') so a name may contain other characters.', 'Parse the amount and use the entry API to accumulate.', 'A BTreeMap makes the final order automatic.'],
    explanation: 'This is the whole course in miniature: parse a boundary, represent absence with Option, own map keys, accumulate through the entry API, and format a deterministic result.',
    starter: String.raw`impl Solution {
    pub fn report(lines: Vec<String>) -> String {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn report(lines: Vec<String>) -> String {
        let mut totals = std::collections::BTreeMap::new();
        for line in lines {
            let Some((name, amount)) = line.split_once(':') else { continue };
            let Ok(amount) = amount.parse::<i32>() else { continue };
            *totals.entry(name.to_string()).or_insert(0) += amount;
        }
        totals.into_iter()
            .map(|(name, total)| format!("{name}={total}"))
            .collect::<Vec<_>>()
            .join(";")
    }
}`,
    tests: [
      { args: [['ada:2', 'rust:3', 'ada:5']], expected: 'ada=7;rust=3' },
      { args: [['bad', 'x:nope']], expected: '' },
      { args: [[]], expected: '' },
      { args: [['b:1', 'a:2', 'b:3']], expected: 'a=2;b=4' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-first-word',
    title: 'A borrowed first word',
    statement: 'Implement first_word_ref<\'a>(text: &\'a str) -> &\'a str, then wrap it for an owned String. Return the first whitespace-separated word, or an empty borrow when there is none.',
    difficulty: 'Easy',
    functionName: 'firstWord',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Lifetimes', 'Strings', 'Iterators'],
    examples: [
      { input: 'text = "  ownership borrows  "', output: '"ownership"' },
      { input: 'text = "   "', output: '""' }
    ],
    constraints: ['0 <= text.length <= 10000'],
    hints: ['`split_whitespace` already ignores leading and trailing gaps.', 'The returned &str must live no longer than &\'a str; name that relationship once.', '`unwrap_or("")` states the empty case.'],
    explanation: 'The helper returns a slice borrowed from its input, so the lifetime parameter says the result cannot outlive the text. The public wrapper returns String only because the judged boundary owns its JSON output; the lifetime relationship is still exercised in the helper.',
    starter: String.raw`impl Solution {
    fn first_word_ref<'a>(text: &'a str) -> &'a str {
        todo!()
    }

    pub fn first_word(text: String) -> String {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    fn first_word_ref<'a>(text: &'a str) -> &'a str {
        text.split_whitespace()
            .next()
            .unwrap_or("")
    }

    pub fn first_word(text: String) -> String {
        Self::first_word_ref(&text).to_string()
    }
}`,
    tests: [
      { args: ['  ownership borrows  '], expected: 'ownership' },
      { args: ['   '], expected: '' },
      { args: ['one'], expected: 'one' },
      { args: ['  first\nsecond'], expected: 'first' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-test-median',
    title: 'Test-first median',
    statement: 'Return the median of a non-empty slice. Sort a copy; for an even length choose the lower of the two middle values. The starter includes model tests for the odd and even-length contract; the judge supplies independent cases, so use those tests as a model when you add your own in the lab.',
    difficulty: 'Medium',
    functionName: 'median',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Tests', 'Sorting', 'Slices'],
    examples: [
      { input: 'values = [7, 1, 5]', output: '5' },
      { input: 'values = [4, 1, 9, 2]', output: '2' }
    ],
    constraints: ['1 <= values.length <= 10000', 'values[i] fits in i32.'],
    hints: ['Sort a clone so the caller keeps its order.', 'The lower middle index is (length - 1) / 2.', 'Test one odd length, one even length, duplicates, and the smallest input.'],
    explanation: 'The implementation is short; the exercise is the contract. Even-length medians have two defensible answers, so the tests must choose one. Sorting a copy also preserves the caller’s slice, which is cheaper to reason about than an in-place API here. The included `#[cfg(test)]` module is a model of the contract, not a claim that this button runs cargo test; the judge’s independent cases are what the Check path observes.',
    starter: String.raw`impl Solution {
    pub fn median(values: Vec<i32>) -> i32 {
        todo!()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn odd_length() {
        assert_eq!(Solution::median(vec![7, 1, 5]), 5);
    }

    #[test]
    fn even_length_uses_lower_middle() {
        assert_eq!(Solution::median(vec![4, 1, 9, 2]), 2);
    }
}`,
    solution: String.raw`impl Solution {
    pub fn median(values: Vec<i32>) -> i32 {
        let mut sorted = values;
        sorted.sort_unstable();
        sorted[(sorted.len() - 1) / 2]
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn odd_length() {
        assert_eq!(Solution::median(vec![7, 1, 5]), 5);
    }

    #[test]
    fn even_length_uses_lower_middle() {
        assert_eq!(Solution::median(vec![4, 1, 9, 2]), 2);
    }

    #[test]
    fn duplicates_and_single() {
        assert_eq!(Solution::median(vec![3, 3, 3]), 3);
        assert_eq!(Solution::median(vec![-4]), -4);
    }
}`,
    tests: [
      { args: [[7, 1, 5]], expected: 5 },
      { args: [[4, 1, 9, 2]], expected: 2 },
      { args: [[3, 3, 3]], expected: 3 },
      { args: [[-4]], expected: -4 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-even-squares',
    title: 'Even squares pipeline',
    statement: 'Return the squares of the even values, preserving input order. Build the result with an iterator pipeline; do not mutate a vector in a loop.',
    difficulty: 'Easy',
    functionName: 'evenSquares',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Iterators', 'map', 'filter'],
    examples: [
      { input: 'values = [1, 2, 3, 4]', output: '[4, 16]' },
      { input: 'values = [-2, 0, 5]', output: '[4, 0]' }
    ],
    constraints: ['0 <= values.length <= 10000', 'Squared values fit in i32.'],
    hints: ['Chain filter and map, then collect.', 'The closure receives &i32 when iterating a slice; dereference before squaring.', 'Keep the input order: no sort is needed.'],
    explanation: 'The pipeline separates three decisions: which values qualify, what each becomes, and how the results are collected. That is easier to test and change than one loop that mixes the filter, the transform, and the output buffer.',
    starter: String.raw`impl Solution {
    pub fn even_squares(values: Vec<i32>) -> Vec<i32> {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn even_squares(values: Vec<i32>) -> Vec<i32> {
        values.iter()
            .filter(|value| *value % 2 == 0)
            .map(|value| value * value)
            .collect()
    }
}`,
    tests: [
      { args: [[1, 2, 3, 4]], expected: [4, 16] },
      { args: [[-2, 0, 5]], expected: [4, 0] },
      { args: [[]], expected: [] },
      { args: [[2, 4, 6]], expected: [4, 16, 36] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rlb-shared-total',
    title: 'A shared running total',
    statement: 'Accumulate the values into a single counter shared through Rc<RefCell<i32>>. Return the final total; refactor the borrow, not the result.',
    difficulty: 'Medium',
    functionName: 'sharedTotal',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Rc', 'RefCell', 'Interior mutability'],
    examples: [
      { input: 'values = [1, 2, 3]', output: '6' },
      { input: 'values = []', output: '0' }
    ],
    constraints: ['0 <= values.length <= 10000', 'The total fits in i32.'],
    hints: ['Create Rc<RefCell<i32>> and clone the Rc for each helper.', 'Borrow mutably only for the moment of the addition.', 'Drop the borrow before the next iteration; a held borrow across a call is a common panic.'],
    explanation: 'Rc shares ownership and RefCell moves the borrow check to runtime. That combination is useful for a small graph of owners that need to update one value, but it is not a thread-safe substitute for Arc<Mutex<_>>. The borrow should be as short as possible.',
    starter: String.raw`use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn shared_total(values: Vec<i32>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`use std::cell::RefCell;
use std::rc::Rc;

impl Solution {
    pub fn shared_total(values: Vec<i32>) -> i32 {
        let total = Rc::new(RefCell::new(0));
        for value in values {
            let mirror = Rc::clone(&total);
            *mirror.borrow_mut() += value;
        }
        let result = *total.borrow();
        result
    }
}`,
    tests: [
      { args: [[1, 2, 3]], expected: 6 },
      { args: [[]], expected: 0 },
      { args: [[-5, 5]], expected: 0 },
      { args: [[10]], expected: 10 }
    ]
  })
];
