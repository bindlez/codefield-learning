import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'rust',
    id: 'rsd-21-macro-assert',
    title: 'Assert positivity with a macro',
    statement: 'Return true when every value is greater than zero. Implement the per-value check with a local `all_positive!` macro that expands to a boolean expression; an empty list is vacuously true.',
    difficulty: 'Medium',
    functionName: 'macroAllPositive',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'boolean' },
    tags: ['Rust', 'Macros', 'macro_rules', 'Boolean'],
    examples: [
      { input: 'values = [1, 2, 3]', output: 'true' },
      { input: 'values = [1, 0]', output: 'false' }
    ],
    constraints: ['0 <= values.length <= 10000', '-1000000000 <= values[i] <= 1000000000'],
    hints: [
      'Define the macro outside the impl block, then invoke it inside the loop or closure.',
      'A repetition with `$(&& $value > 0)*` produces a boolean conjunction.'
    ],
    explanation: 'The macro turns each expression into a positive-value check joined by `&&`. The iterator short-circuits on the first false value, so the implementation is O(n) time and O(1) extra space.',
    starter: 'macro_rules! all_positive {\n    ($($value:expr),*) => {\n        todo!()\n    };\n}\n\nimpl Solution {\n    pub fn macro_all_positive(values: Vec<i32>) -> bool {\n        todo!()\n    }\n}',
    solution: String.raw`macro_rules! all_positive {
    ($($value:expr),*) => {
        true $(&& $value > 0)*
    };
}

impl Solution {
    pub fn macro_all_positive(values: Vec<i32>) -> bool {
        values.iter().all(|value| all_positive!(*value))
    }
}`,
    tests: [
      { args: [[1, 2, 3]], expected: true },
      { args: [[]], expected: true },
      { args: [[1, 0]], expected: false, hidden: true },
      { args: [[-1]], expected: false, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-22-matrix-ops',
    title: 'Add matrices through the Add trait',
    statement: 'Add two rectangular matrices element by element. Return an empty matrix when either input is empty or when the dimensions differ.',
    difficulty: 'Medium',
    functionName: 'addMatrices',
    params: [{ name: 'a', type: 'integer[][]' }, { name: 'b', type: 'integer[][]' }],
    returns: { type: 'integer[][]' },
    tags: ['Rust', 'Traits', 'Operator overloading', 'Matrices'],
    examples: [
      { input: 'a = [[1, 2], [3, 4]], b = [[5, 6], [7, 8]]', output: '[[6, 8], [10, 12]]' }
    ],
    constraints: ['0 <= rows, columns <= 200', '-1000000 <= value <= 1000000', 'Both matrices must have the same shape to produce a result.'],
    hints: [
      'Define a Matrix newtype and implement `Add` for it with `type Output = Matrix`.',
      'Check the row count and every row length before doing any arithmetic.'
    ],
    explanation: 'The Add implementation owns both matrices, zips their rows, and zips each pair of rows. A shape check at the boundary turns incompatible inputs into an empty result instead of a partial matrix.',
    starter: 'use std::ops::Add;\n\nstruct Matrix(Vec<Vec<i32>>);\n\nimpl Add for Matrix {\n    type Output = Matrix;\n    fn add(self, other: Matrix) -> Matrix {\n        todo!()\n    }\n}\n\nimpl Solution {\n    pub fn add_matrices(a: Vec<Vec<i32>>, b: Vec<Vec<i32>>) -> Vec<Vec<i32>> {\n        todo!()\n    }\n}',
    solution: String.raw`use std::ops::Add;

struct Matrix(Vec<Vec<i32>>);

impl Add for Matrix {
    type Output = Matrix;

    fn add(self, other: Matrix) -> Matrix {
        let rows = self.0.into_iter()
            .zip(other.0)
            .map(|(left, right)| {
                left.into_iter()
                    .zip(right)
                    .map(|(a, b)| a + b)
                    .collect()
            })
            .collect();
        Matrix(rows)
    }
}

impl Solution {
    pub fn add_matrices(a: Vec<Vec<i32>>, b: Vec<Vec<i32>>) -> Vec<Vec<i32>> {
        if a.is_empty() || b.is_empty() || a.len() != b.len() {
            return Vec::new();
        }
        let columns = a[0].len();
        if a.iter().any(|row| row.len() != columns) || b.iter().any(|row| row.len() != columns) {
            return Vec::new();
        }
        (Matrix(a) + Matrix(b)).0
    }
}`,
    tests: [
      { args: [[[1, 2], [3, 4]], [[5, 6], [7, 8]]], expected: [[6, 8], [10, 12]] },
      { args: [[], []], expected: [] },
      { args: [[[1, 2]], [[1, 2], [3, 4]]], expected: [], hidden: true },
      { args: [[[1, 2], [3, 4]], [[1, 2], [3]]], expected: [], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-23-typestate-builder',
    title: 'Build a request with a typestate builder',
    statement: 'Combine a host and a path into one URL. Return "invalid" when the host is empty or the path does not start with a slash. Use a typestate builder so build is available only after host has been supplied.',
    difficulty: 'Medium',
    functionName: 'buildRequest',
    params: [{ name: 'host', type: 'string' }, { name: 'path', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Rust', 'API design', 'Typestate', 'PhantomData'],
    examples: [
      { input: 'host = "https://api.example", path = "/v1"', output: '"https://api.example/v1"' }
    ],
    constraints: ['0 <= host.length, path.length <= 2000'],
    hints: [
      'Use separate `NoHost` and `HasHost` marker types with `PhantomData`.',
      'Validate host and path before constructing the builder; typestate controls order, not content.'
    ],
    explanation: 'The builder encodes the required order in the type system: only Builder<HasHost> has build. The public function validates the values first, then walks the typed builder path. The marker types are zero-sized.',
    starter: 'use std::marker::PhantomData;\n\nstruct NoHost;\nstruct HasHost;\n\nstruct Builder<State> {\n    host: Option<String>,\n    path: String,\n    state: PhantomData<State>,\n}\n\nimpl Builder<NoHost> {\n    fn new(path: &str) -> Self { todo!() }\n    fn host(self, host: &str) -> Builder<HasHost> { todo!() }\n}\n\nimpl Builder<HasHost> {\n    fn build(self) -> String { todo!() }\n}\n\nimpl Solution {\n    pub fn build_request(host: String, path: String) -> String {\n        todo!()\n    }\n}',
    solution: String.raw`use std::marker::PhantomData;

struct NoHost;
struct HasHost;

struct Builder<State> {
    host: Option<String>,
    path: String,
    state: PhantomData<State>,
}

impl Builder<NoHost> {
    fn new(path: &str) -> Self {
        Self { host: None, path: path.to_string(), state: PhantomData }
    }

    fn host(self, host: &str) -> Builder<HasHost> {
        Builder { host: Some(host.to_string()), path: self.path, state: PhantomData }
    }
}

impl Builder<HasHost> {
    fn build(self) -> String {
        format!("{}{}", self.host.unwrap_or_default(), self.path)
    }
}

impl Solution {
    pub fn build_request(host: String, path: String) -> String {
        if host.is_empty() || !path.starts_with('/') {
            return String::from("invalid");
        }
        Builder::new(&path).host(&host).build()
    }
}`,
    tests: [
      { args: ['https://api.example', '/v1'], expected: 'https://api.example/v1' },
      { args: ['', '/v1'], expected: 'invalid' },
      { args: ['https://api.example', 'v1'], expected: 'invalid', hidden: true },
      { args: ['https://api.example', '/'], expected: 'https://api.example/', hidden: true }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-24-cache-friendly',
    title: 'Deduplicate a sorted vector in place',
    statement: 'Remove duplicates from a sorted vector using an in-place two-pointer pass. Return the deduplicated vector without allocating a second output vector.',
    difficulty: 'Easy',
    functionName: 'dedupSorted',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Performance', 'Two pointers', 'Vec'],
    examples: [
      { input: 'values = [1, 1, 2, 2, 3]', output: '[1, 2, 3]' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1000000000 <= values[i] <= 1000000000', 'The input is sorted in non-decreasing order.'],
    hints: [
      'Keep a write index for the next unique position.',
      'Compare each read value with the last value already kept, then truncate.'
    ],
    explanation: 'The read pointer visits every element once, while the write pointer only advances on a new value. The vector is truncated at the end, so no second allocation is needed. Time is O(n) and extra space is O(1).',
    starter: 'impl Solution {\n    pub fn dedup_sorted(values: Vec<i32>) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn dedup_sorted(mut values: Vec<i32>) -> Vec<i32> {
        if values.len() < 2 {
            return values;
        }
        let mut write = 1;
        for read in 1..values.len() {
            if values[read] != values[write - 1] {
                values[write] = values[read];
                write += 1;
            }
        }
        values.truncate(write);
        values
    }
}`,
    tests: [
      { args: [[1, 1, 2, 2, 3]], expected: [1, 2, 3] },
      { args: [[]], expected: [] },
      { args: [[5]], expected: [5], hidden: true },
      { args: [[-2, -2, -1]], expected: [-2, -1], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-25-tokenize',
    title: 'Tokenize a small expression',
    statement: 'Turn an expression into deterministic token strings. Integers become "num:&lt;value&gt;", identifiers become "id:&lt;text&gt;", and the operators + - * / ( ) are returned as themselves. Whitespace is skipped; any other character becomes "?".',
    difficulty: 'Medium',
    functionName: 'tokenize',
    params: [{ name: 'source', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Lexer', 'Parsing', 'Strings'],
    examples: [
      { input: 'source = "12 + x"', output: '["num:12", "+", "id:x"]' }
    ],
    constraints: ['0 <= source.length <= 10000'],
    hints: [
      'Use `chars().peekable()` and consume a whole number or identifier at a time.',
      'A token is emitted only after its full text has been consumed.'
    ],
    explanation: 'The lexer scans each character once. Numbers and identifiers consume their full runs, while punctuation is mapped directly. The output is a flat token stream that a later parser can consume without looking at raw characters.',
    starter: 'impl Solution {\n    pub fn tokenize(source: String) -> Vec<String> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn tokenize(source: String) -> Vec<String> {
        let mut tokens = Vec::new();
        let mut chars = source.chars().peekable();
        while let Some(character) = chars.next() {
            if character.is_whitespace() {
                continue;
            }
            if character.is_ascii_digit() {
                let mut number = String::from(character);
                while chars.peek().is_some_and(|next| next.is_ascii_digit()) {
                    number.push(chars.next().unwrap());
                }
                tokens.push(format!("num:{}", number));
            } else if character.is_alphabetic() || character == '_' {
                let mut name = String::from(character);
                while chars.peek().is_some_and(|next| next.is_alphanumeric() || *next == '_') {
                    name.push(chars.next().unwrap());
                }
                tokens.push(format!("id:{}", name));
            } else if "+-*/()".contains(character) {
                tokens.push(character.to_string());
            } else {
                tokens.push(String::from("?"));
            }
        }
        tokens
    }
}`,
    tests: [
      { args: ['12 + x'], expected: ['num:12', '+', 'id:x'] },
      { args: ['7*8'], expected: ['num:7', '*', 'num:8'] },
      { args: [''], expected: [] },
      { args: ['a_b + 3'], expected: ['id:a_b', '+', 'num:3'], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s5-gat-lending',
    title: 'Run lengths through a lending trait',
    statement: 'Return the lengths of consecutive runs in a list. Use a trait with a generic associated type to lend a slice of the input before scanning it.',
    difficulty: 'Medium',
    functionName: 'runLengths',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'GATs', 'Traits', 'Runs'],
    examples: [
      { input: 'values = [1, 1, 2, 3, 3, 3]', output: '[2, 1, 3]' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1000000000 <= values[i] <= 1000000000'],
    hints: [
      'A GAT can express `type Item<\'a> = &\'a [i32]`.',
      'Scan the borrowed slice and start a new run whenever the value changes.'
    ],
    explanation: 'The lending trait ties the returned slice to the borrow of the wrapper, so no copy is needed. The scan keeps one current length and pushes it when the next value differs or the slice ends. Time is O(n) and extra space is O(number of runs).',
    starter: 'trait Lender {\n    type Item<\'a> where Self: \'a;\n    fn lend<\'a>(&\'a self) -> Self::Item<\'a>;\n}\n\nstruct Numbers(Vec<i32>);\n\nimpl Lender for Numbers {\n    type Item<\'a> = &\'a [i32];\n    fn lend<\'a>(&\'a self) -> &\'a [i32] { todo!() }\n}\n\nimpl Solution {\n    pub fn run_lengths(values: Vec<i32>) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`trait Lender {
    type Item<'a> where Self: 'a;
    fn lend<'a>(&'a self) -> Self::Item<'a>;
}

struct Numbers(Vec<i32>);

impl Lender for Numbers {
    type Item<'a> = &'a [i32];
    fn lend<'a>(&'a self) -> &'a [i32] {
        &self.0
    }
}

impl Solution {
    pub fn run_lengths(values: Vec<i32>) -> Vec<i32> {
        let numbers = Numbers(values);
        let values = numbers.lend();
        if values.is_empty() {
            return Vec::new();
        }
        let mut runs = Vec::new();
        let mut length = 1;
        for index in 1..values.len() {
            if values[index] == values[index - 1] {
                length += 1;
            } else {
                runs.push(length);
                length = 1;
            }
        }
        runs.push(length);
        runs
    }
}`,
    tests: [
      { args: [[1, 1, 2, 3, 3, 3]], expected: [2, 1, 3] },
      { args: [[]], expected: [] },
      { args: [[7]], expected: [1], hidden: true },
      { args: [[1, 2, 3]], expected: [1, 1, 1], hidden: true }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s5-small-vec',
    title: 'Sum a small fixed-capacity buffer',
    statement: 'Copy at most the first four values into a fixed-size array, then return their sum. An empty input returns zero.',
    difficulty: 'Easy',
    functionName: 'smallSum',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Arrays', 'Slices', 'Performance'],
    examples: [
      { input: 'values = [1, 2, 3, 4, 5]', output: '10' }
    ],
    constraints: ['0 <= values.length <= 10000', '-1000000 <= values[i] <= 1000000'],
    hints: [
      'Create `[0i32; 4]` and copy the prefix with `copy_from_slice`.',
      'The number of copied elements is `values.len().min(4)`.'
    ],
    explanation: 'The fixed array avoids a heap allocation for a deliberately small input. `copy_from_slice` copies the prefix in one operation, and the slice sum visits at most four elements. Time is O(1) in the input limit and extra space is O(1).',
    starter: 'impl Solution {\n    pub fn small_sum(values: Vec<i32>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn small_sum(values: Vec<i32>) -> i32 {
        let mut buffer = [0i32; 4];
        let take = values.len().min(4);
        buffer[..take].copy_from_slice(&values[..take]);
        buffer[..take].iter().sum()
    }
}`,
    tests: [
      { args: [[1, 2, 3, 4, 5]], expected: 10 },
      { args: [[]], expected: 0 },
      { args: [[7]], expected: 7, hidden: true },
      { args: [[-1, -2, -3, -4, -5]], expected: -10, hidden: true }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s5-parser-preview',
    title: 'Evaluate an expression with precedence',
    statement: 'Evaluate an expression made of non-negative integers, +, *, parentheses, and whitespace. Multiplication binds tighter than addition. The input is always a valid expression.',
    difficulty: 'Hard',
    functionName: 'evalExpr',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Parser', 'Recursive descent', 'Precedence'],
    examples: [
      { input: 'text = "2 + 3 * 4"', output: '14' },
      { input: 'text = "(2 + 3) * 4"', output: '20' }
    ],
    constraints: ['0 <= text.length <= 10000', 'Every intermediate value fits in i64.'],
    hints: [
      'Write one function for sums and one for products.',
      'A factor is a number or a parenthesised sum; skip whitespace before every token.'
    ],
    explanation: 'The parser has one function per precedence level. `expr` sums terms, `term` multiplies factors, and `factor` handles a number or a parenthesised expression. The call stack encodes precedence, so no explicit operator table is needed.',
    starter: 'struct Parser<\'a> {\n    bytes: &\'a [u8],\n    position: usize,\n}\n\nimpl Solution {\n    pub fn eval_expr(text: String) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`struct Parser<'a> {
    bytes: &'a [u8],
    position: usize,
}

impl<'a> Parser<'a> {
    fn skip_space(&mut self) {
        while self.position < self.bytes.len() && self.bytes[self.position].is_ascii_whitespace() {
            self.position += 1;
        }
    }

    fn number(&mut self) -> i64 {
        self.skip_space();
        let start = self.position;
        while self.position < self.bytes.len() && self.bytes[self.position].is_ascii_digit() {
            self.position += 1;
        }
        std::str::from_utf8(&self.bytes[start..self.position])
            .unwrap()
            .parse()
            .unwrap()
    }

    fn factor(&mut self) -> i64 {
        self.skip_space();
        if self.bytes.get(self.position) == Some(&b'(') {
            self.position += 1;
            let value = self.expr();
            self.skip_space();
            if self.bytes.get(self.position) == Some(&b')') {
                self.position += 1;
            }
            return value;
        }
        self.number()
    }

    fn term(&mut self) -> i64 {
        let mut value = self.factor();
        loop {
            self.skip_space();
            match self.bytes.get(self.position) {
                Some(b'*') => {
                    self.position += 1;
                    value *= self.factor();
                }
                _ => return value,
            }
        }
    }

    fn expr(&mut self) -> i64 {
        let mut value = self.term();
        loop {
            self.skip_space();
            match self.bytes.get(self.position) {
                Some(b'+') => {
                    self.position += 1;
                    value += self.term();
                }
                _ => return value,
            }
        }
    }
}

impl Solution {
    pub fn eval_expr(text: String) -> i32 {
        let mut parser = Parser { bytes: text.as_bytes(), position: 0 };
        parser.expr() as i32
    }
}`,
    tests: [
      { args: ['2 + 3 * 4'], expected: 14 },
      { args: ['(2 + 3) * 4'], expected: 20 },
      { args: [' 7 '], expected: 7 },
      { args: ['10 + 2 * 3'], expected: 16, hidden: true }
    ]
  })
];
