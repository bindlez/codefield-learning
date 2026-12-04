import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'rust',
    id: 'rsm-greet',
    title: 'A first formatted greeting',
    statement: 'Return a greeting in the form "Hello, {name}!" using the supplied name.',
    difficulty: 'Easy',
    functionName: 'greet',
    params: [{ name: 'name', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Strings', 'format!'],
    examples: [{ input: 'name = "Ada"', output: '"Hello, Ada!"' }],
    hints: ['format! returns a String; println! only prints.', 'The exclamation mark is part of the greeting.'],
    starter: 'impl Solution {\n    pub fn greet(name: String) -> String {\n        todo!()\n    }\n}',
    solution: 'impl Solution {\n    pub fn greet(name: String) -> String {\n        format!("Hello, {}!", name)\n    }\n}',
    tests: [
      { args: ['Ada'], expected: 'Hello, Ada!' },
      { args: [''], expected: 'Hello, !' },
      { args: ['Rust'], expected: 'Hello, Rust!' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-duration-format',
    title: 'Format a duration',
    statement: 'Convert a non-negative number of seconds into the form "Hh MMm SSs", where minutes and seconds are always two digits. Hours are not padded and may exceed 23.',
    difficulty: 'Easy',
    functionName: 'formatDuration',
    params: [{ name: 'seconds', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Integers', 'format!'],
    examples: [{ input: 'seconds = 3661', output: '"1h 01m 01s"' }],
    hints: ['Divide by 3600 for hours, then work on the remainder.', 'Use {:02} to pad a number to two digits.'],
    starter: 'impl Solution {\n    pub fn format_duration(seconds: i32) -> String {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn format_duration(seconds: i32) -> String {
        let hours = seconds / 3600;
        let minutes = (seconds % 3600) / 60;
        let secs = seconds % 60;
        format!("{}h {:02}m {:02}s", hours, minutes, secs)
    }
}`,
    tests: [
      { args: [3661], expected: '1h 01m 01s' },
      { args: [0], expected: '0h 00m 00s' },
      { args: [59], expected: '0h 00m 59s' },
      { args: [86399], expected: '23h 59m 59s' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-collatz',
    title: 'Collatz steps',
    statement: 'For a positive integer n, repeatedly halve it when it is even and replace it with 3n + 1 when it is odd. Return how many steps it takes to reach 1.',
    difficulty: 'Easy',
    functionName: 'collatzSteps',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Functions', 'Loops'],
    examples: [{ input: 'n = 6', output: '8' }],
    hints: ['Keep a mutable counter and a mutable n.', 'An if expression can choose the next value in one assignment.'],
    starter: 'impl Solution {\n    pub fn collatz_steps(n: i32) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn collatz_steps(mut n: i32) -> i32 {
        let mut steps = 0;
        while n != 1 {
            n = if n % 2 == 0 { n / 2 } else { 3 * n + 1 };
            steps += 1;
        }
        steps
    }
}`,
    tests: [
      { args: [6], expected: 8 },
      { args: [1], expected: 0 },
      { args: [27], expected: 111 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-unique-words',
    title: 'Unique words in order',
    statement: 'Return the words with duplicates removed, keeping the first occurrence of each word.',
    difficulty: 'Easy',
    functionName: 'uniqueWords',
    params: [{ name: 'words', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Ownership', 'HashSet'],
    examples: [{ input: 'words = ["rust", "go", "rust"]', output: '["rust", "go"]' }],
    hints: ['Consume the Vec with into_iter so each word can be moved.', 'A HashSet can remember which words were already kept.'],
    starter: 'impl Solution {\n    pub fn unique_words(words: Vec<String>) -> Vec<String> {\n        todo!()\n    }\n}',
    solution: String.raw`use std::collections::HashSet;

impl Solution {
    pub fn unique_words(words: Vec<String>) -> Vec<String> {
        let mut seen = HashSet::new();
        let mut result = Vec::new();
        for word in words {
            if seen.insert(word.clone()) {
                result.push(word);
            }
        }
        result
    }
}`,
    tests: [
      { args: [['rust', 'go', 'rust']], expected: ['rust', 'go'] },
      { args: [[]], expected: [] },
      { args: [['a', 'a', 'a']], expected: ['a'] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-common-prefix',
    title: 'Longest common prefix',
    statement: 'Return the longest common prefix of a list of words. Return an empty string when there is no common prefix or the list is empty.',
    difficulty: 'Medium',
    functionName: 'longestCommonPrefix',
    params: [{ name: 'words', type: 'string[]' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Borrowing', 'Slices'],
    examples: [{ input: 'words = ["flower", "flow", "flight"]', output: '"fl"' }],
    hints: ['Start from the first word and shrink a prefix length.', 'Compare bytes so multi-byte characters are never split.'],
    starter: 'impl Solution {\n    pub fn longest_common_prefix(words: Vec<String>) -> String {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn longest_common_prefix(words: Vec<String>) -> String {
        if words.is_empty() {
            return String::new();
        }
        let first = words[0].as_bytes();
        let mut end = first.len();
        for word in &words[1..] {
            let bytes = word.as_bytes();
            let mut index = 0;
            while index < end && index < bytes.len() && first[index] == bytes[index] {
                index += 1;
            }
            end = index;
            if end == 0 {
                break;
            }
        }
        String::from_utf8_lossy(&first[..end]).to_string()
    }
}`,
    tests: [
      { args: [['flower', 'flow', 'flight']], expected: 'fl' },
      { args: [['dog', 'racecar']], expected: '' },
      { args: [[]], expected: '' },
      { args: [['rust']], expected: 'rust' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-bank-balance',
    title: 'Bank balance with methods',
    statement: 'Operations are strings such as "deposit 50" and "withdraw 20". Apply them in order to an account that starts at zero. A withdrawal larger than the balance is ignored. Return the final balance.',
    difficulty: 'Easy',
    functionName: 'finalBalance',
    params: [{ name: 'operations', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Structs', 'Methods'],
    examples: [{ input: 'operations = ["deposit 50", "withdraw 20"]', output: '30' }],
    hints: ['Model the account as a struct with a balance field.', 'Give the struct deposit and withdraw methods that borrow it mutably.'],
    starter: 'impl Solution {\n    pub fn final_balance(operations: Vec<String>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`struct Account {
    balance: i32,
}

impl Account {
    fn new() -> Self {
        Account { balance: 0 }
    }

    fn deposit(&mut self, amount: i32) {
        self.balance += amount;
    }

    fn withdraw(&mut self, amount: i32) {
        if self.balance >= amount {
            self.balance -= amount;
        }
    }
}

impl Solution {
    pub fn final_balance(operations: Vec<String>) -> i32 {
        let mut account = Account::new();
        for operation in operations {
            let mut parts = operation.split_whitespace();
            let kind = parts.next().unwrap_or("");
            let amount = parts.next().and_then(|value| value.parse().ok()).unwrap_or(0);
            match kind {
                "deposit" => account.deposit(amount),
                "withdraw" => account.withdraw(amount),
                _ => {}
            }
        }
        account.balance
    }
}`,
    tests: [
      { args: [['deposit 50', 'withdraw 20']], expected: 30 },
      { args: [['withdraw 10', 'deposit 5']], expected: 5 },
      { args: [[]], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-rpn',
    title: 'Evaluate reverse Polish notation',
    statement: 'Evaluate an arithmetic expression written in reverse Polish notation. Tokens are integers, or one of + - * /. Division truncates toward zero. Return the final value on the stack.',
    difficulty: 'Medium',
    functionName: 'evalRpn',
    params: [{ name: 'tokens', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Enums', 'Match', 'Stack'],
    examples: [{ input: 'tokens = ["2", "1", "+", "3", "*"]', output: '9' }],
    hints: ['Push parsed numbers onto a Vec.', 'For an operator, pop the right operand first.'],
    starter: 'impl Solution {\n    pub fn eval_rpn(tokens: Vec<String>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn eval_rpn(tokens: Vec<String>) -> i32 {
        let mut stack: Vec<i32> = Vec::new();
        for token in tokens {
            match token.as_str() {
                "+" | "-" | "*" | "/" => {
                    let right = stack.pop().unwrap_or(0);
                    let left = stack.pop().unwrap_or(0);
                    let value = match token.as_str() {
                        "+" => left + right,
                        "-" => left - right,
                        "*" => left * right,
                        _ => left / right,
                    };
                    stack.push(value);
                }
                _ => stack.push(token.parse().unwrap_or(0)),
            }
        }
        stack.pop().unwrap_or(0)
    }
}`,
    tests: [
      { args: [['2', '1', '+', '3', '*']], expected: 9 },
      { args: [['4', '13', '5', '/', '+']], expected: 6 },
      { args: [['5']], expected: 5 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-fizzbuzz',
    title: 'FizzBuzz with tuple patterns',
    statement: 'Return the numbers from 1 through n as strings, replacing multiples of 3 with "Fizz", multiples of 5 with "Buzz", and multiples of both with "FizzBuzz".',
    difficulty: 'Easy',
    functionName: 'fizzBuzz',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Patterns', 'Iterators'],
    examples: [{ input: 'n = 5', output: '["1", "2", "Fizz", "4", "Buzz"]' }],
    hints: ['Match on the tuple (n % 3, n % 5).', 'The (0, 0) arm must come before the other zero arms.'],
    starter: 'impl Solution {\n    pub fn fizz_buzz(n: i32) -> Vec<String> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn fizz_buzz(n: i32) -> Vec<String> {
        (1..=n)
            .map(|number| match (number % 3, number % 5) {
                (0, 0) => String::from("FizzBuzz"),
                (0, _) => String::from("Fizz"),
                (_, 0) => String::from("Buzz"),
                _ => number.to_string(),
            })
            .collect()
    }
}`,
    tests: [
      { args: [5], expected: ['1', '2', 'Fizz', '4', 'Buzz'] },
      { args: [15], expected: ['1', '2', 'Fizz', '4', 'Buzz', 'Fizz', '7', '8', 'Fizz', 'Buzz', '11', 'Fizz', '13', '14', 'FizzBuzz'] },
      { args: [0], expected: [] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-slugify',
    title: 'Slugify a title',
    statement: 'Lowercase ASCII letters and digits, replace every run of other characters with a single hyphen, and remove leading or trailing hyphens. Return the resulting slug.',
    difficulty: 'Medium',
    functionName: 'slugify',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Modules', 'Strings'],
    examples: [{ input: 'text = "  Hello, Rust World! "', output: '"hello-rust-world"' }],
    hints: ['Build the slug one character at a time.', 'Only add a hyphen when the result is non-empty and does not already end with one.'],
    starter: 'impl Solution {\n    pub fn slugify(text: String) -> String {\n        todo!()\n    }\n}',
    solution: String.raw`mod text {
    pub fn slugify(input: &str) -> String {
        let mut result = String::new();
        for character in input.chars() {
            if character.is_ascii_alphanumeric() {
                result.push(character.to_ascii_lowercase());
            } else if !result.is_empty() && !result.ends_with('-') {
                result.push('-');
            }
        }
        while result.ends_with('-') {
            result.pop();
        }
        result
    }
}

impl Solution {
    pub fn slugify(text: String) -> String {
        text::slugify(&text)
    }
}`,
    tests: [
      { args: ['  Hello, Rust World! '], expected: 'hello-rust-world' },
      { args: ['---'], expected: '' },
      { args: ['a__b'], expected: 'a-b' },
      { args: ['Rust 2024'], expected: 'rust-2024' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-top-k',
    title: 'Top k frequent words',
    statement: 'Return the k most frequent words. Break ties alphabetically, and return fewer than k words when there are not enough distinct words.',
    difficulty: 'Medium',
    functionName: 'topKFrequent',
    params: [{ name: 'words', type: 'string[]' }, { name: 'k', type: 'integer' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'HashMap', 'Sorting'],
    examples: [{ input: 'words = ["i", "love", "rust", "i", "rust"], k = 2', output: '["i", "rust"]' }],
    hints: ['Count with a HashMap, then collect the entries into a Vec.', 'Sort by count descending, then by word ascending.'],
    starter: 'impl Solution {\n    pub fn top_k_frequent(words: Vec<String>, k: i32) -> Vec<String> {\n        todo!()\n    }\n}',
    solution: String.raw`use std::collections::HashMap;

impl Solution {
    pub fn top_k_frequent(words: Vec<String>, k: i32) -> Vec<String> {
        let mut counts: HashMap<String, i32> = HashMap::new();
        for word in words {
            *counts.entry(word).or_insert(0) += 1;
        }
        let mut entries: Vec<(String, i32)> = counts.into_iter().collect();
        entries.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));
        entries
            .into_iter()
            .take(k.max(0) as usize)
            .map(|(word, _)| word)
            .collect()
    }
}`,
    tests: [
      { args: [['i', 'love', 'rust', 'i', 'rust'], 2], expected: ['i', 'rust'] },
      { args: [['i', 'love', 'rust', 'i', 'rust'], 1], expected: ['i'] },
      { args: [['i', 'love', 'rust', 'i', 'rust'], 10], expected: ['i', 'rust', 'love'] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-chunk-sums',
    title: 'Chunk sums',
    statement: 'Split the values into consecutive chunks of the given size and return the sum of each chunk. A size of zero or less returns an empty list.',
    difficulty: 'Easy',
    functionName: 'chunkSums',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'size', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Iterators', 'Slices'],
    examples: [{ input: 'values = [1, 2, 3, 4, 5], size = 2', output: '[3, 7, 5]' }],
    hints: ['slice::chunks does the splitting.', 'The final chunk may be shorter than the requested size.'],
    starter: 'impl Solution {\n    pub fn chunk_sums(values: Vec<i32>, size: i32) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn chunk_sums(values: Vec<i32>, size: i32) -> Vec<i32> {
        if size <= 0 {
            return Vec::new();
        }
        values
            .chunks(size as usize)
            .map(|chunk| chunk.iter().sum())
            .collect()
    }
}`,
    tests: [
      { args: [[1, 2, 3, 4, 5], 2], expected: [3, 7, 5] },
      { args: [[], 3], expected: [] },
      { args: [[7], 5], expected: [7] },
      { args: [[1, 2], 0], expected: [] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-discount-total',
    title: 'Closure discount',
    statement: 'Apply a percentage discount to every price and return the total in whole units, truncating each discounted price. A percentage outside 0 through 100 is clamped into that range.',
    difficulty: 'Easy',
    functionName: 'discountedTotal',
    params: [{ name: 'prices', type: 'integer[]' }, { name: 'percent', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Closures', 'Iterators'],
    examples: [{ input: 'prices = [100, 50], percent = 10', output: '135' }],
    hints: ['Capture the clamped percentage in a closure.', 'Map each price through the closure, then sum.'],
    starter: 'impl Solution {\n    pub fn discounted_total(prices: Vec<i32>, percent: i32) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn discounted_total(prices: Vec<i32>, percent: i32) -> i32 {
        let rate = percent.max(0).min(100);
        let apply = |price: i32| price * (100 - rate) / 100;
        prices.iter().map(|price| apply(*price)).sum()
    }
}`,
    tests: [
      { args: [[100, 50], 10], expected: 135 },
      { args: [[], 10], expected: 0 },
      { args: [[100], 100], expected: 0 },
      { args: [[100], -5], expected: 100 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-shape-areas',
    title: 'Total area through a trait',
    statement: 'Each shape is written as "rect W H" or "square S". Return the total area. Unknown shapes contribute nothing.',
    difficulty: 'Medium',
    functionName: 'totalArea',
    params: [{ name: 'shapes', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Traits', 'Dynamic dispatch'],
    examples: [{ input: 'shapes = ["rect 3 4", "square 5"]', output: '37' }],
    hints: ['Define a Shape trait with an area method.', 'Store each parsed shape as a Box<dyn Shape>.'],
    starter: 'impl Solution {\n    pub fn total_area(shapes: Vec<String>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`trait Shape {
    fn area(&self) -> i32;
}

struct Rect {
    width: i32,
    height: i32,
}

struct Square {
    side: i32,
}

impl Shape for Rect {
    fn area(&self) -> i32 {
        self.width * self.height
    }
}

impl Shape for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

impl Solution {
    pub fn total_area(shapes: Vec<String>) -> i32 {
        let mut total = 0;
        for spec in shapes {
            let parts: Vec<&str> = spec.split_whitespace().collect();
            let shape: Box<dyn Shape> = match parts.first().copied() {
                Some("rect") => Box::new(Rect {
                    width: parts.get(1).and_then(|value| value.parse().ok()).unwrap_or(0),
                    height: parts.get(2).and_then(|value| value.parse().ok()).unwrap_or(0),
                }),
                Some("square") => Box::new(Square {
                    side: parts.get(1).and_then(|value| value.parse().ok()).unwrap_or(0),
                }),
                _ => continue,
            };
            total += shape.area();
        }
        total
    }
}`,
    tests: [
      { args: [['rect 3 4', 'square 5']], expected: 37 },
      { args: [[]], expected: 0 },
      { args: [['circle 3']], expected: 0 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-min-max',
    title: 'Min and max together',
    statement: 'Return [minimum, maximum] for a non-empty list. Return [0, 0] for an empty list.',
    difficulty: 'Easy',
    functionName: 'minMax',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Generics', 'Iterators'],
    examples: [{ input: 'values = [4, 9, 2]', output: '[2, 9]' }],
    hints: ['Write one generic helper bounded by Ord and Copy.', 'Seed both extremes with the first value.'],
    starter: 'impl Solution {\n    pub fn min_max(values: Vec<i32>) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`fn extremes<T: Ord + Copy>(values: &[T]) -> Option<(T, T)> {
    let mut iter = values.iter().copied();
    let first = iter.next()?;
    let mut low = first;
    let mut high = first;
    for value in iter {
        if value < low {
            low = value;
        }
        if value > high {
            high = value;
        }
    }
    Some((low, high))
}

impl Solution {
    pub fn min_max(values: Vec<i32>) -> Vec<i32> {
        match extremes(&values) {
            Some((low, high)) => vec![low, high],
            None => vec![0, 0],
        }
    }
}`,
    tests: [
      { args: [[4, 9, 2]], expected: [2, 9] },
      { args: [[]], expected: [0, 0] },
      { args: [[7]], expected: [7, 7] },
      { args: [[-4, -1, -9]], expected: [-9, -1] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-truncate',
    title: 'Truncate by characters',
    statement: 'Return at most the first limit characters of the text. A limit of zero or less returns an empty string. Never split a multi-byte character.',
    difficulty: 'Easy',
    functionName: 'truncateChars',
    params: [{ name: 'text', type: 'string' }, { name: 'limit', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Rust', 'UTF-8', 'Lifetimes'],
    examples: [{ input: 'text = "héllo", limit = 3', output: '"hél"' }],
    hints: ['String lengths are bytes; chars() yields characters.', 'take(limit) plus collect builds the new String.'],
    starter: 'impl Solution {\n    pub fn truncate_chars(text: String, limit: i32) -> String {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn truncate_chars(text: String, limit: i32) -> String {
        if limit <= 0 {
            return String::new();
        }
        text.chars().take(limit as usize).collect()
    }
}`,
    tests: [
      { args: ['héllo', 3], expected: 'hél' },
      { args: ['rust', 10], expected: 'rust' },
      { args: ['rust', 0], expected: '' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsm-first-word',
    title: 'Borrow the first word',
    statement: 'Return the first whitespace-separated word of text, or an empty string when text is blank. Inside your solution, write a helper with an explicit lifetime that borrows from text and returns a &str; convert to String only at the public boundary.',
    difficulty: 'Easy',
    functionName: 'firstWord',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Lifetimes', 'Borrowing'],
    examples: [{ input: 'text = "borrow the value"', output: '"borrow"' }],
    hints: ['`split_whitespace().next()` yields an `Option<&str>`.', 'A helper `fn first<\'a>(text: &\'a str) -> &\'a str` ties the output to the input.'],
    starter: String.raw`impl Solution {
    pub fn first_word(text: String) -> String {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn first_word(text: String) -> String {
        fn first<'a>(text: &'a str) -> &'a str {
            text.split_whitespace().next().unwrap_or("")
        }
        first(&text).to_string()
    }
}`,
    tests: [
      { args: ['borrow the value'], expected: 'borrow' },
      { args: ['one'], expected: 'one' },
      { args: ['   '], expected: '' },
      { args: ['héllo world'], expected: 'héllo' }
    ]
  })
];
