import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'rust',
    id: 'rsd-01-cargo-pipeline',
    title: 'Summarize a cargo build log',
    statement: 'A build log is a list of lines. Count the lines that begin with "error" and the lines that begin with "warning", ignoring leading whitespace. Return [errors, warnings].',
    difficulty: 'Easy',
    functionName: 'buildSummary',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Cargo', 'Strings', 'Loops'],
    examples: [
      { input: 'lines = ["error[E0308]: mismatched types", "warning: unused variable"]', output: '[1, 1]' },
      { input: 'lines = ["Finished dev profile"]', output: '[0, 0]' }
    ],
    constraints: ['0 <= lines.length <= 10000', 'Each line has at most 2000 characters.'],
    hints: ['Trim leading whitespace before testing the prefix.', 'An error code such as error[E0308] still starts with error.', 'Use two counters and one pass.'],
    explanation: 'Each line contributes to at most one counter. A single scan is O(n) in the total text and uses constant extra space.',
    starter: String.raw`impl Solution {
    pub fn build_summary(lines: Vec<String>) -> Vec<i32> {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn build_summary(lines: Vec<String>) -> Vec<i32> {
        let mut errors = 0;
        let mut warnings = 0;
        for line in lines {
            let line = line.trim_start();
            if line.starts_with("error") {
                errors += 1;
            } else if line.starts_with("warning") {
                warnings += 1;
            }
        }
        vec![errors, warnings]
    }
}`,
    tests: [
      { args: [['error[E0308]: mismatched types', 'warning: unused variable', 'Finished dev profile']], expected: [1, 1] },
      { args: [['warning: one', 'warning: two']], expected: [0, 2] },
      { args: [[]], expected: [0, 0] },
      { args: [['  error: indented', 'error: again', 'warning: hmm']], expected: [2, 1] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-02-integer-bounds',
    title: 'Checked clamped addition',
    statement: 'Add two signed 32-bit integers without overflowing, then clamp the mathematical result into the inclusive range [min, max]. Return the clamped value.',
    difficulty: 'Easy',
    functionName: 'clampAdd',
    params: [
      { name: 'left', type: 'integer' },
      { name: 'right', type: 'integer' },
      { name: 'min', type: 'integer' },
      { name: 'max', type: 'integer' }
    ],
    returns: { type: 'integer' },
    tags: ['Rust', 'Integers', 'Overflow', 'i64'],
    examples: [
      { input: 'left = 2, right = 3, min = 0, max = 10', output: '5' },
      { input: 'left = i32::MAX, right = 1, min = 0, max = i32::MAX', output: '2147483647' }
    ],
    constraints: ['min <= max', 'Every input fits in i32.'],
    hints: ['Do the addition in i64 so the mathematical sum always fits.', 'Clamp with max then min, or compare explicitly.', 'Convert back to i32 only after clamping.'],
    explanation: 'The mathematical sum of two i32 values always fits in i64. Clamping in the wider type avoids the overflow that the original addition could produce.',
    starter: String.raw`impl Solution {
    pub fn clamp_add(left: i32, right: i32, min: i32, max: i32) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn clamp_add(left: i32, right: i32, min: i32, max: i32) -> i32 {
        let sum = left as i64 + right as i64;
        let low = min as i64;
        let high = max as i64;
        sum.max(low).min(high) as i32
    }
}`,
    tests: [
      { args: [2, 3, 0, 10], expected: 5 },
      { args: [2147483647, 1, 0, 2147483647], expected: 2147483647 },
      { args: [-2147483647, -1, -2147483647, 0], expected: -2147483647 },
      { args: [9, 9, 0, 10], expected: 10 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-03-move-ledger',
    title: 'Consume a token ledger',
    statement: 'You are given a list of owned tokens. Return the total number of bytes in all tokens. Consume the list; do not clone any token.',
    difficulty: 'Easy',
    functionName: 'tokenBytes',
    params: [{ name: 'tokens', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Ownership', 'Iterator', 'UTF-8'],
    examples: [
      { input: 'tokens = ["rust", "go"]', output: '6' },
      { input: 'tokens = ["é"]', output: '2' }
    ],
    constraints: ['0 <= tokens.length <= 10000', 'Each token is valid UTF-8; len() counts its bytes.'],
    hints: ['into_iter consumes the Vec and yields owned Strings.', 'String::len counts bytes, not characters.', 'map then sum is enough; no mutable accumulator is required.'],
    explanation: 'Consuming the vector lets each String be dropped as it is processed. No clone is needed because only the length is read before the token is discarded.',
    starter: String.raw`impl Solution {
    pub fn token_bytes(tokens: Vec<String>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn token_bytes(tokens: Vec<String>) -> i32 {
        tokens.into_iter().map(|token| token.len() as i32).sum()
    }
}`,
    tests: [
      { args: [['rust', 'go']], expected: 6 },
      { args: [[]], expected: 0 },
      { args: [['é']], expected: 2 },
      { args: [['a', 'bc', 'def']], expected: 6 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-04-borrow-window',
    title: 'Longest affordable window',
    statement: 'Values are non-negative costs. Return the length of the longest contiguous window whose sum is at most limit. Return 0 when no non-empty window fits.',
    difficulty: 'Medium',
    functionName: 'bestWindow',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'limit', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Borrowing', 'Slices', 'Sliding window'],
    examples: [
      { input: 'values = [1, 1, 1, 1], limit = 3', output: '3' },
      { input: 'values = [5, 1, 1], limit = 2', output: '2' }
    ],
    constraints: ['0 <= values.length <= 100000', 'values[i] >= 0', '0 <= limit <= 1,000,000,000'],
    hints: ['Keep a left edge and a running sum.', 'Grow the right edge, then shrink until the sum fits.', 'Use i64 for the running sum so many large values cannot overflow.'],
    explanation: 'With non-negative costs, the window sum only grows when the right edge advances and only shrinks when the left edge advances. Each index enters and leaves once, so the scan is O(n).',
    starter: String.raw`impl Solution {
    pub fn best_window(values: Vec<i32>, limit: i32) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn best_window(values: Vec<i32>, limit: i32) -> i32 {
        let mut left = 0;
        let mut sum = 0i64;
        let mut best = 0;
        for right in 0..values.len() {
            sum += values[right] as i64;
            while left <= right && sum > limit as i64 {
                sum -= values[left] as i64;
                left += 1;
            }
            best = best.max(right + 1 - left);
        }
        best as i32
    }
}`,
    tests: [
      { args: [[1, 1, 1, 1], 3], expected: 3 },
      { args: [[5, 1, 1], 2], expected: 2 },
      { args: [[0, 0, 0], 0], expected: 3 },
      { args: [[], 10], expected: 0 },
      { args: [[9], 3], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-05-shape-registry',
    title: 'Area of a shape registry',
    statement: 'Each shape is written as "circle R", "rect W H", or "square S". Return the total area. Use 3 * R * R for a circle, W * H for a rectangle, and S * S for a square. Ignore unknown or malformed entries.',
    difficulty: 'Medium',
    functionName: 'registryArea',
    params: [{ name: 'shapes', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Enums', 'Methods', 'Parsing'],
    examples: [
      { input: 'shapes = ["circle 2", "rect 3 4", "square 5"]', output: '49' },
      { input: 'shapes = ["triangle 3 4"]', output: '0' }
    ],
    constraints: ['0 <= shapes.length <= 10000', 'Dimensions are non-negative integers that fit in i32.'],
    hints: ['Parse one shape into an enum with a payload.', 'Give the enum an area method and match every variant.', 'A malformed entry should be skipped, not treated as zero-sized.'],
    explanation: 'The enum makes each valid payload shape explicit. Parsing happens at the boundary, and the area method is total over the variants, so no string comparison is needed after construction.',
    starter: String.raw`impl Solution {
    pub fn registry_area(shapes: Vec<String>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`enum Shape {
    Circle(i32),
    Rect(i32, i32),
    Square(i32),
}

impl Shape {
    fn area(&self) -> i32 {
        match self {
            Shape::Circle(radius) => 3 * radius * radius,
            Shape::Rect(width, height) => width * height,
            Shape::Square(side) => side * side,
        }
    }
}

impl Solution {
    pub fn registry_area(shapes: Vec<String>) -> i32 {
        let mut total = 0;
        for spec in shapes {
            let parts: Vec<&str> = spec.split_whitespace().collect();
            let shape = match parts.as_slice() {
                ["circle", radius] => radius.parse().ok().map(Shape::Circle),
                ["rect", width, height] => {
                    let width = width.parse().ok();
                    let height = height.parse().ok();
                    match (width, height) {
                        (Some(width), Some(height)) => Some(Shape::Rect(width, height)),
                        _ => None,
                    }
                }
                ["square", side] => side.parse().ok().map(Shape::Square),
                _ => None,
            };
            if let Some(shape) = shape {
                total += shape.area();
            }
        }
        total
    }
}`,
    tests: [
      { args: [['circle 2', 'rect 3 4', 'square 5']], expected: 49 },
      { args: [[]], expected: 0 },
      { args: [['triangle 3 4']], expected: 0 },
      { args: [['rect 0 9', 'square 2']], expected: 4 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s1-token-budget',
    title: 'Sum token budgets',
    statement: 'Lines have the form "tokens=N". Sum every non-negative integer N and ignore malformed lines. Return the total.',
    difficulty: 'Easy',
    functionName: 'tokenBudget',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Parsing', 'Option', 'Strings'],
    examples: [
      { input: 'lines = ["tokens=12", "tokens=x", "other=4", "tokens= 3 "]', output: '15' }
    ],
    constraints: ['0 <= lines.length <= 10000', 'N fits in i32; the sum also fits in i32.'],
    hints: ['split_once separates the key from the value.', 'parse returns a Result; only accept Ok values.', 'trim the value before parsing.'],
    explanation: 'filter_map is the natural composition: each line either produces one number or is skipped. The result is a sum with no mutable counter and no panic path.',
    starter: String.raw`impl Solution {
    pub fn token_budget(lines: Vec<String>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn token_budget(lines: Vec<String>) -> i32 {
        lines
            .iter()
            .filter_map(|line| {
                let (key, value) = line.split_once('=')?;
                if key.trim() != "tokens" {
                    return None;
                }
                value.trim().parse::<i32>().ok().filter(|number| *number >= 0)
            })
            .sum()
    }
}`,
    tests: [
      { args: [['tokens=12', 'tokens=x', 'other=4', 'tokens= 3 ']], expected: 15 },
      { args: [[]], expected: 0 },
      { args: [['tokens=-2', 'tokens=5']], expected: 5 },
      { args: [['tokens=1', 'tokens=2', 'tokens=3']], expected: 6 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s1-slice-rotate',
    title: 'Rotate a slice left',
    statement: 'Return the values rotated left by k positions. A negative k is treated as zero, and k may be larger than the length.',
    difficulty: 'Easy',
    functionName: 'rotateLeft',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'k', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Slices', 'Mutation', 'Modulo'],
    examples: [
      { input: 'values = [1, 2, 3, 4, 5], k = 2', output: '[3, 4, 5, 1, 2]' },
      { input: 'values = [], k = 3', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1,000,000,000 <= k <= 1,000,000,000'],
    hints: ['Normalize k with modulo len.', 'Vec has rotate_left, or you can build from two slices.', 'Guard the empty vector before taking a remainder.'],
    explanation: 'Rotation is a cyclic shift. Reducing k modulo the length avoids repeated full rotations, and rotate_left performs the shift in place.',
    starter: String.raw`impl Solution {
    pub fn rotate_left(values: Vec<i32>, k: i32) -> Vec<i32> {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn rotate_left(mut values: Vec<i32>, k: i32) -> Vec<i32> {
        if values.is_empty() || k <= 0 {
            return values;
        }
        let shift = k as usize % values.len();
        values.rotate_left(shift);
        values
    }
}`,
    tests: [
      { args: [[1, 2, 3, 4, 5], 2], expected: [3, 4, 5, 1, 2] },
      { args: [[1, 2], 0], expected: [1, 2] },
      { args: [[], 3], expected: [] },
      { args: [[1, 2, 3], 4], expected: [2, 3, 1] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s1-enum-command',
    title: 'Run a tiny command language',
    statement: 'Commands are "add N", "sub N", or "reset". Apply them in order to a counter that starts at zero. Ignore unknown or malformed commands. Return the final value.',
    difficulty: 'Easy',
    functionName: 'runCommands',
    params: [{ name: 'commands', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Enums', 'Match', 'Parsing'],
    examples: [
      { input: 'commands = ["add 5", "sub 2", "reset", "add 3"]', output: '3' },
      { input: 'commands = ["sub 4"]', output: '-4' }
    ],
    constraints: ['0 <= commands.length <= 10000', 'N fits in i32; the counter also fits in i32.'],
    hints: ['Parse each command into an enum first.', 'A reset carries no number; add and sub do.', 'split_whitespace avoids accidental empty tokens.'],
    explanation: 'Parsing into a command enum separates syntax from execution. The execution loop only matches variants, so malformed input never reaches the state machine.',
    starter: String.raw`impl Solution {
    pub fn run_commands(commands: Vec<String>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`enum Command {
    Add(i32),
    Sub(i32),
    Reset,
}

impl Solution {
    pub fn run_commands(commands: Vec<String>) -> i32 {
        let mut value = 0;
        for spec in commands {
            let mut parts = spec.split_whitespace();
            let command = match parts.next() {
                Some("add") => parts.next().and_then(|n| n.parse().ok()).map(Command::Add),
                Some("sub") => parts.next().and_then(|n| n.parse().ok()).map(Command::Sub),
                Some("reset") => Some(Command::Reset),
                _ => None,
            };
            match command {
                Some(Command::Add(n)) => value += n,
                Some(Command::Sub(n)) => value -= n,
                Some(Command::Reset) => value = 0,
                None => {}
            }
        }
        value
    }
}`,
    tests: [
      { args: [['add 5', 'sub 2', 'reset', 'add 3']], expected: 3 },
      { args: [[]], expected: 0 },
      { args: [['sub 4']], expected: -4 },
      { args: [['add x', 'mul 3', 'add 2']], expected: 2 }
    ]
  })
];
