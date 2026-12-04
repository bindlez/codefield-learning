import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'rust',
    id: 'rsm-parse-total',
    title: 'Sum the valid settings',
    statement: 'Each line has the form "key=value". Sum every value that parses as an integer, ignoring lines with no equals sign, an empty key, or a non-numeric value.',
    difficulty: 'Medium',
    functionName: 'parseTotal',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Result', 'Option', 'filter_map'],
    examples: [{ input: 'lines = ["a=1", "b=x", "c=3"]', output: '4' }],
    hints: ['filter_map is for a per-item parse that may fail.', 'The ? operator works inside a closure that returns Option.'],
    starter: 'impl Solution {\n    pub fn parse_total(lines: Vec<String>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn parse_total(lines: Vec<String>) -> i32 {
        lines
            .iter()
            .filter_map(|line| {
                let mut parts = line.split('=');
                let key = parts.next().unwrap_or("");
                let value = parts.next()?;
                if key.trim().is_empty() {
                    return None;
                }
                value.trim().parse::<i32>().ok()
            })
            .sum()
    }
}`,
    tests: [
      { args: [['a=1', 'b=x', 'c=3']], expected: 4 },
      { args: [['bad']], expected: 0 },
      { args: [[]], expected: 0 },
      { args: [['=5', 'x= 7 ']], expected: 7 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-boxed-sum',
    title: 'Sum a boxed list',
    statement: 'Build a singly linked list whose nodes are boxed, then return the sum of its values.',
    difficulty: 'Medium',
    functionName: 'boxedSum',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Box', 'Recursive types'],
    examples: [{ input: 'values = [1, 2, 3]', output: '6' }],
    hints: ['A recursive node needs an indirection: next: Option<Box<Node>>.', 'Build the list by prepending values in reverse.'],
    starter: 'impl Solution {\n    pub fn boxed_sum(values: Vec<i32>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`struct Node {
    value: i32,
    next: Option<Box<Node>>,
}

impl Solution {
    pub fn boxed_sum(values: Vec<i32>) -> i32 {
        let mut head: Option<Box<Node>> = None;
        for value in values.into_iter().rev() {
            head = Some(Box::new(Node { value, next: head }));
        }
        let mut total = 0;
        let mut current = head;
        while let Some(node) = current {
            total += node.value;
            current = node.next;
        }
        total
    }
}`,
    tests: [
      { args: [[1, 2, 3]], expected: 6 },
      { args: [[]], expected: 0 },
      { args: [[-4, 4]], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-median',
    title: 'Upper median',
    statement: 'Return the middle value of the sorted list. For an even-length list return the upper of the two middle values. Return 0 for an empty list.',
    difficulty: 'Easy',
    functionName: 'median',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Sorting', 'Tests'],
    examples: [{ input: 'values = [3, 1, 2]', output: '2' }],
    hints: ['Sort a mutable copy of the vector.', 'Index at len / 2; guard the empty case first.'],
    starter: 'impl Solution {\n    pub fn median(values: Vec<i32>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn median(values: Vec<i32>) -> i32 {
        if values.is_empty() {
            return 0;
        }
        let mut sorted = values;
        sorted.sort();
        sorted[sorted.len() / 2]
    }
}`,
    tests: [
      { args: [[3, 1, 2]], expected: 2 },
      { args: [[4, 1, 3, 2]], expected: 3 },
      { args: [[]], expected: 0 },
      { args: [[7]], expected: 7 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-version-compare',
    title: 'Compare semantic versions',
    statement: 'Compare two dotted numeric versions and return -1 when the first is lower, 1 when it is higher, and 0 when they are equal. Missing parts count as zero.',
    difficulty: 'Medium',
    functionName: 'compareVersions',
    params: [{ name: 'a', type: 'string' }, { name: 'b', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Crates', 'Parsing'],
    examples: [{ input: 'a = "1.2.3", b = "1.2.4"', output: '-1' }],
    hints: ['Parse each part into a Vec<i32>.', 'Compare three positions and treat missing ones as zero.'],
    starter: 'impl Solution {\n    pub fn compare_versions(a: String, b: String) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn compare_versions(a: String, b: String) -> i32 {
        let parse = |text: &str| -> Vec<i32> {
            text.split('.').map(|part| part.parse().unwrap_or(0)).collect()
        };
        let left = parse(&a);
        let right = parse(&b);
        for index in 0..3 {
            let x = *left.get(index).unwrap_or(&0);
            let y = *right.get(index).unwrap_or(&0);
            if x < y {
                return -1;
            }
            if x > y {
                return 1;
            }
        }
        0
    }
}`,
    tests: [
      { args: ['1.2.3', '1.2.4'], expected: -1 },
      { args: ['2.0.0', '1.9.9'], expected: 1 },
      { args: ['1.0', '1.0.0'], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-log-counts',
    title: 'Count log levels',
    statement: 'Count lines whose first whitespace-separated token is INFO, WARN, or ERROR. Return the counts as [info, warn, error]. Other lines and other levels are ignored.',
    difficulty: 'Easy',
    functionName: 'countLevels',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'I/O', 'Match'],
    examples: [{ input: 'lines = ["INFO boot", "ERROR disk"]', output: '[1, 0, 1]' }],
    hints: ['Read the first whitespace-separated token.', 'Use three mutable counters or a small array.'],
    starter: 'impl Solution {\n    pub fn count_levels(lines: Vec<String>) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn count_levels(lines: Vec<String>) -> Vec<i32> {
        let mut counts = vec![0, 0, 0];
        for line in lines {
            match line.split_whitespace().next().unwrap_or("") {
                "INFO" => counts[0] += 1,
                "WARN" => counts[1] += 1,
                "ERROR" => counts[2] += 1,
                _ => {}
            }
        }
        counts
    }
}`,
    tests: [
      { args: [['INFO boot', 'ERROR disk']], expected: [1, 0, 1] },
      { args: [['INFO a', 'WARN b', 'ERROR c', 'ERROR d']], expected: [1, 1, 2] },
      { args: [[' INFO boot', 'ERROR disk', ' INFO again']], expected: [2, 0, 1] },
      { args: [[]], expected: [0, 0, 0] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-flags',
    title: 'Parse a tiny command line',
    statement: 'Read arguments in the form ["--name", value] and ["--verbose"]. Return "name=NAME verbose=BOOL", using "world" and false as defaults.',
    difficulty: 'Medium',
    functionName: 'parseFlags',
    params: [{ name: 'args', type: 'string[]' }],
    returns: { type: 'string' },
    tags: ['Rust', 'CLI', 'Loops'],
    examples: [{ input: 'args = ["--name", "Ada", "--verbose"]', output: '"name=Ada verbose=true"' }],
    hints: ['Walk the arguments with an index so you can consume a value.', 'Skip the value after --name by incrementing the index once more.'],
    starter: 'impl Solution {\n    pub fn parse_flags(args: Vec<String>) -> String {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn parse_flags(args: Vec<String>) -> String {
        let mut name = String::from("world");
        let mut verbose = false;
        let mut index = 0;
        while index < args.len() {
            match args[index].as_str() {
                "--name" => {
                    if let Some(value) = args.get(index + 1) {
                        name = value.clone();
                        index += 1;
                    }
                }
                "--verbose" => verbose = true,
                _ => {}
            }
            index += 1;
        }
        format!("name={} verbose={}", name, verbose)
    }
}`,
    tests: [
      { args: [[]], expected: 'name=world verbose=false' },
      { args: [['--name', 'Ada']], expected: 'name=Ada verbose=false' },
      { args: [['--verbose']], expected: 'name=world verbose=true' },
      { args: [['--name', 'Ada', '--verbose']], expected: 'name=Ada verbose=true' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-threaded-total',
    title: 'Sum in two threads',
    statement: 'Split the values into two halves and sum each half in its own scoped thread. Return the combined total.',
    difficulty: 'Medium',
    functionName: 'threadedTotal',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Threads', 'Scoped threads'],
    examples: [{ input: 'values = [1, 2, 3, 4]', output: '10' }],
    hints: ['split_at gives two borrowed slices.', 'thread::scope guarantees both threads finish before it returns.'],
    starter: 'impl Solution {\n    pub fn threaded_total(values: Vec<i32>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn threaded_total(values: Vec<i32>) -> i32 {
        let middle = values.len() / 2;
        let (left, right) = values.split_at(middle);
        std::thread::scope(|scope| {
            let first = scope.spawn(|| left.iter().sum::<i32>());
            let second = scope.spawn(|| right.iter().sum::<i32>());
            first.join().unwrap_or(0) + second.join().unwrap_or(0)
        })
    }
}`,
    tests: [
      { args: [[]], expected: 0 },
      { args: [[1, 2, 3, 4]], expected: 10 },
      { args: [[-5, 5, 10]], expected: 10 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-shared-total',
    title: 'Share a total across threads',
    statement: 'Share one counter behind Arc and Mutex. Add each value to it from scoped worker threads, then return the total.',
    difficulty: 'Medium',
    functionName: 'sharedTotal',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Arc', 'Mutex', 'Send and Sync'],
    examples: [{ input: 'values = [1, 2, 3, 4]', output: '10' }],
    hints: ['Clone the Arc for each worker.', 'Lock the mutex, then add through the guard.'],
    starter: 'impl Solution {\n    pub fn shared_total(values: Vec<i32>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`use std::sync::{Arc, Mutex};

impl Solution {
    pub fn shared_total(values: Vec<i32>) -> i32 {
        if values.is_empty() {
            return 0;
        }
        let total = Arc::new(Mutex::new(0));
        let size = (values.len() + 1) / 2;
        std::thread::scope(|scope| {
            for chunk in values.chunks(size) {
                let total = Arc::clone(&total);
                scope.spawn(move || {
                    *total.lock().unwrap() += chunk.iter().sum::<i32>();
                });
            }
        });
        let result = *total.lock().unwrap();
        result
    }
}`,
    tests: [
      { args: [[]], expected: 0 },
      { args: [[1, 2, 3, 4]], expected: 10 },
      { args: [[-1, 1]], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-retry-delay',
    title: 'Retry backoff',
    statement: 'A retry policy starts at 100 milliseconds and doubles after each attempt, capped at 5000. Return the delay used for the given attempt, where attempt 1 is the first retry. Zero attempts means no retry.',
    difficulty: 'Easy',
    functionName: 'retryDelay',
    params: [{ name: 'attempts', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Async', 'Policy'],
    examples: [{ input: 'attempts = 3', output: '400' }],
    hints: ['Start at 100 and double attempts - 1 times.', 'Use min(5000) to cap the delay.'],
    starter: 'impl Solution {\n    pub fn retry_delay(attempts: i32) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn retry_delay(attempts: i32) -> i32 {
        if attempts <= 0 {
            return 0;
        }
        let mut delay = 100;
        for _ in 1..attempts {
            delay = (delay * 2).min(5000);
        }
        delay
    }
}`,
    tests: [
      { args: [0], expected: 0 },
      { args: [1], expected: 100 },
      { args: [3], expected: 400 },
      { args: [10], expected: 5000 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-async-sum',
    title: 'Drive a future',
    statement: 'Return the sum by wrapping it in `std::future::ready` and driving that future with the supplied block_on. The point is to see a future polled to completion without a runtime; do not replace the block_on call with a plain addition.',
    difficulty: 'Medium',
    functionName: 'asyncSum',
    params: [{ name: 'a', type: 'integer' }, { name: 'b', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Async', 'Futures'],
    examples: [{ input: 'a = 2, b = 3', output: '5' }],
    hints: ['`std::future::ready(value)` is a future that is immediately ready.', '`block_on` polls the future until `Poll::Ready`.'],
    starter: String.raw`use std::future::Future;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};

struct Noop;
impl Wake for Noop {
    fn wake(self: Arc<Self>) {}
}

fn block_on<F: Future>(future: F) -> F::Output {
    let waker = Waker::from(Arc::new(Noop));
    let mut context = Context::from_waker(&waker);
    let mut future = Box::pin(future);
    loop {
        match future.as_mut().poll(&mut context) {
            Poll::Ready(value) => return value,
            Poll::Pending => std::thread::yield_now(),
        }
    }
}

impl Solution {
    pub fn async_sum(a: i32, b: i32) -> i32 {
        block_on(std::future::ready(a + b))
    }
}`,
    solution: String.raw`use std::future::Future;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};

struct Noop;
impl Wake for Noop {
    fn wake(self: Arc<Self>) {}
}

fn block_on<F: Future>(future: F) -> F::Output {
    let waker = Waker::from(Arc::new(Noop));
    let mut context = Context::from_waker(&waker);
    let mut future = Box::pin(future);
    loop {
        match future.as_mut().poll(&mut context) {
            Poll::Ready(value) => return value,
            Poll::Pending => std::thread::yield_now(),
        }
    }
}

impl Solution {
    pub fn async_sum(a: i32, b: i32) -> i32 {
        block_on(std::future::ready(a + b))
    }
}`,
    tests: [
      { args: [2, 3], expected: 5 },
      { args: [-4, 1], expected: -3 },
      { args: [0, 0], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-sum-squares',
    title: 'Sum squares with a macro',
    statement: 'Write a macro that squares an expression, then use it to return the sum of the squares of the values.',
    difficulty: 'Easy',
    functionName: 'sumSquares',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Macros', 'Iterators'],
    examples: [{ input: 'values = [1, 2, 3]', output: '14' }],
    hints: ['macro_rules! arms use ($value:expr) => { ... };', 'Apply the macro inside map, then sum.'],
    starter: 'impl Solution {\n    pub fn sum_squares(values: Vec<i32>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`macro_rules! square {
    ($value:expr) => {
        $value * $value
    };
}

impl Solution {
    pub fn sum_squares(values: Vec<i32>) -> i32 {
        values.iter().map(|value| square!(*value)).sum()
    }
}`,
    tests: [
      { args: [[1, 2, 3]], expected: 14 },
      { args: [[]], expected: 0 },
      { args: [[-2, 3]], expected: 13 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-swap-pairs',
    title: 'Swap adjacent pairs',
    statement: 'Swap values in adjacent pairs, starting at index 0. If the list has an odd length, leave the final value in place.',
    difficulty: 'Easy',
    functionName: 'swapPairs',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Slices', 'In place'],
    examples: [{ input: 'values = [1, 2, 3, 4]', output: '[2, 1, 4, 3]' }],
    hints: ['Walk with an index that jumps by two.', 'Vec::swap exchanges two positions in place.'],
    starter: 'impl Solution {\n    pub fn swap_pairs(values: Vec<i32>) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn swap_pairs(mut values: Vec<i32>) -> Vec<i32> {
        let mut index = 0;
        while index + 1 < values.len() {
            values.swap(index, index + 1);
            index += 2;
        }
        values
    }
}`,
    tests: [
      { args: [[1, 2, 3, 4]], expected: [2, 1, 4, 3] },
      { args: [[1]], expected: [1] },
      { args: [[]], expected: [] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-unchecked-read',
    title: 'Unchecked read with a proof',
    statement: 'Return the value at index in values, using a raw-pointer read or get_unchecked inside one unsafe block. Every in-range index must work, and index 0 of an empty list returns 0. Reject any out-of-range index with 0 so the wrapper is safe for every caller.',
    difficulty: 'Medium',
    functionName: 'readUnchecked',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'index', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Unsafe', 'Slices'],
    examples: [{ input: 'values = [10, 20, 30], index = 1', output: '20' }],
    hints: ['Check `index < values.len()` before the unsafe block.', 'Use `*values.get_unchecked(index)` and write the safety comment above it.'],
    starter: 'impl Solution {\n    pub fn read_unchecked(values: Vec<i32>, index: i32) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn read_unchecked(values: Vec<i32>, index: i32) -> i32 {
        if index < 0 {
            return 0;
        }
        let index = index as usize;
        if index >= values.len() {
            return 0;
        }
        // SAFETY: the checks above prove index < values.len().
        unsafe { *values.get_unchecked(index) }
    }
}`,
    tests: [
      { args: [[10, 20, 30], 1], expected: 20 },
      { args: [[7], 0], expected: 7 },
      { args: [[1, 2], 2], expected: 0 },
      { args: [[1, 2], -1], expected: 0 },
      { args: [[], 0], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-pair-sum',
    title: 'Pair sum in a sorted list',
    statement: 'Return the indices of two values that add up to the target, using a single pass from both ends. Return an empty list when no pair exists. Use [left, right] with left < right.',
    difficulty: 'Medium',
    functionName: 'pairSum',
    params: [{ name: 'numbers', type: 'integer[]' }, { name: 'target', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Two pointers', 'Performance'],
    examples: [{ input: 'numbers = [2, 7, 11, 15], target = 9', output: '[0, 1]' }],
    hints: ['Start one index at each end.', 'Move the left index when the sum is too small; move the right index when it is too large.'],
    starter: 'impl Solution {\n    pub fn pair_sum(numbers: Vec<i32>, target: i32) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn pair_sum(numbers: Vec<i32>, target: i32) -> Vec<i32> {
        let mut left = 0;
        let mut right = numbers.len().saturating_sub(1);
        while left < right {
            let sum = numbers[left] + numbers[right];
            if sum == target {
                return vec![left as i32, right as i32];
            }
            if sum < target {
                left += 1;
            } else {
                right -= 1;
            }
        }
        Vec::new()
    }
}`,
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[1, 2], 3], expected: [0, 1] },
      { args: [[1, 2], 10], expected: [] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-order-total',
    title: 'Order total with a newtype mindset',
    statement: 'Each order line is "name:quantity:unit_cents". Sum quantity times unit price for every valid line. A line is invalid when a field is missing, a number does not parse, or either number is negative.',
    difficulty: 'Medium',
    functionName: 'orderTotal',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Architecture', 'Parse don\'t validate'],
    examples: [{ input: 'lines = ["widget:3:250", "gadget:1:999"]', output: '1749' }],
    hints: ['Give Order a parse constructor that returns Option<Order>.', 'Once an Order exists, its total cannot be negative.'],
    starter: 'impl Solution {\n    pub fn order_total(lines: Vec<String>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`struct Order {
    quantity: i32,
    unit_cents: i32,
}

impl Order {
    fn parse(line: &str) -> Option<Order> {
        let mut parts = line.split(':');
        let _name = parts.next()?;
        let quantity = parts.next()?.parse().ok()?;
        let unit_cents = parts.next()?.parse().ok()?;
        if quantity < 0 || unit_cents < 0 {
            return None;
        }
        Some(Order { quantity, unit_cents })
    }

    fn total(&self) -> i32 {
        self.quantity * self.unit_cents
    }
}

impl Solution {
    pub fn order_total(lines: Vec<String>) -> i32 {
        lines
            .iter()
            .filter_map(|line| Order::parse(line))
            .map(|order| order.total())
            .sum()
    }
}`,
    tests: [
      { args: [['widget:3:250', 'gadget:1:999']], expected: 1749 },
      { args: [['bad']], expected: 0 },
      { args: [[]], expected: 0 },
      { args: [['x:2:100', 'y:-1:500']], expected: 200 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-evaluate',
    title: 'Evaluate an arithmetic expression',
    statement: 'Evaluate an expression containing non-negative integers, +, -, *, /, parentheses, and spaces. Division truncates toward zero. Return 0 for an empty expression. Multiplication and division bind tighter than addition and subtraction.',
    difficulty: 'Hard',
    functionName: 'evaluate',
    params: [{ name: 'expression', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Capstone', 'Parser'],
    examples: [{ input: 'expression = "(3 + 4) * 2"', output: '14' }],
    hints: ['Write one function per precedence level: expression, term, factor.', 'A factor is either a parenthesized expression or a number.'],
    starter: 'impl Solution {\n    pub fn evaluate(expression: String) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn evaluate(expression: String) -> i32 {
        fn skip(tokens: &[char], position: &mut usize) {
            while tokens.get(*position) == Some(&' ') {
                *position += 1;
            }
        }

        fn parse_expression(tokens: &[char], position: &mut usize) -> i32 {
            let mut value = parse_term(tokens, position);
            loop {
                skip(tokens, position);
                match tokens.get(*position) {
                    Some('+') => {
                        *position += 1;
                        value += parse_term(tokens, position);
                    }
                    Some('-') => {
                        *position += 1;
                        value -= parse_term(tokens, position);
                    }
                    _ => break,
                }
            }
            value
        }

        fn parse_term(tokens: &[char], position: &mut usize) -> i32 {
            let mut value = parse_factor(tokens, position);
            loop {
                skip(tokens, position);
                match tokens.get(*position) {
                    Some('*') => {
                        *position += 1;
                        value *= parse_factor(tokens, position);
                    }
                    Some('/') => {
                        *position += 1;
                        let divisor = parse_factor(tokens, position);
                        if divisor != 0 {
                            value /= divisor;
                        }
                    }
                    _ => break,
                }
            }
            value
        }

        fn parse_factor(tokens: &[char], position: &mut usize) -> i32 {
            skip(tokens, position);
            if tokens.get(*position) == Some(&'(') {
                *position += 1;
                let value = parse_expression(tokens, position);
                skip(tokens, position);
                if tokens.get(*position) == Some(&')') {
                    *position += 1;
                }
                return value;
            }
            let mut number = 0;
            let mut found = false;
            while let Some(character) = tokens.get(*position) {
                if let Some(digit) = character.to_digit(10) {
                    number = number * 10 + digit as i32;
                    *position += 1;
                    found = true;
                } else {
                    break;
                }
            }
            if found { number } else { 0 }
        }

        let tokens: Vec<char> = expression.chars().collect();
        let mut position = 0;
        parse_expression(&tokens, &mut position)
    }
}`,
    tests: [
      { args: ['3 + 4 * 2'], expected: 11 },
      { args: ['(3 + 4) * 2'], expected: 14 },
      { args: ['10 / 2 - 3'], expected: 2 },
      { args: [''], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-top-words',
    title: 'Top words report',
    statement: 'Normalize words by lowercasing and trimming non-alphanumeric characters from both ends. Return up to three "word:count" strings ordered by count descending, then word ascending.',
    difficulty: 'Medium',
    functionName: 'topWords',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Capstone', 'HashMap', 'Strings'],
    examples: [{ input: 'text = "the cat and the dog"', output: '["the:2", "and:1", "cat:1"]' }],
    hints: ['Trim with a character predicate before counting.', 'Sort by count descending, then word ascending, before taking three.'],
    starter: 'impl Solution {\n    pub fn top_words(text: String) -> Vec<String> {\n        todo!()\n    }\n}',
    solution: String.raw`use std::collections::HashMap;

impl Solution {
    pub fn top_words(text: String) -> Vec<String> {
        let mut counts: HashMap<String, i32> = HashMap::new();
        for word in text.split_whitespace() {
            let clean = word
                .trim_matches(|character: char| !character.is_alphanumeric())
                .to_lowercase();
            if !clean.is_empty() {
                *counts.entry(clean).or_insert(0) += 1;
            }
        }
        let mut rows: Vec<(String, i32)> = counts.into_iter().collect();
        rows.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));
        rows.into_iter()
            .take(3)
            .map(|(word, count)| format!("{}:{}", word, count))
            .collect()
    }
}`,
    tests: [
      { args: ['the cat and the dog'], expected: ['the:2', 'and:1', 'cat:1'] },
      { args: ['Rust, rust!'], expected: ['rust:2'] },
      { args: [''], expected: [] }
    ]
  })
];
