import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'rust',
    id: 'rsd-11-borrowed-split',
    title: 'Split a borrowed string at a character',
    statement: 'Split text into two owned strings at a character index. Clamp the index into 0 through the number of characters, so the result always contains exactly two strings. Count characters, not bytes, so a multi-byte character is never split.',
    difficulty: 'Medium',
    functionName: 'borrowedSplit',
    params: [{ name: 'text', type: 'string' }, { name: 'index', type: 'integer' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Lifetimes', 'UTF-8', 'Slicing'],
    examples: [
      { input: 'text = "borrow", index = 2', output: '["bo", "rrow"]' },
      { input: 'text = "héllo", index = 3', output: '["hél", "lo"]' }
    ],
    hints: ['Collect the characters first, or find the byte offset of the nth character.', 'Clamp the index before splitting so both boundary cases return two strings.'],
    constraints: ['0 <= text length <= 10000 characters', '-100 <= index <= 100'],
    explanation: 'Character positions are not byte offsets in UTF-8. Clamping the requested position and splitting on a character boundary gives a total function that never panics and never splits a code point.',
    starter: `impl Solution {
    pub fn borrowed_split(text: String, index: i32) -> Vec<String> {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn borrowed_split(text: String, index: i32) -> Vec<String> {
        let chars: Vec<char> = text.chars().collect();
        let at = index.max(0).min(chars.len() as i32) as usize;
        let left: String = chars[..at].iter().collect();
        let right: String = chars[at..].iter().collect();
        vec![left, right]
    }
}`,
    tests: [
      { args: ['borrow', 2], expected: ['bo', 'rrow'] },
      { args: ['héllo', 3], expected: ['hél', 'lo'] },
      { args: ['rust', 0], expected: ['', 'rust'] },
      { args: ['rust', 99], expected: ['rust', ''] },
      { args: ['', 3], expected: ['', ''] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-12-config-errors',
    title: 'Sum the valid configuration values',
    statement: 'Each line is either key=value or text with no equals sign. Sum the values that parse as integers, ignoring lines with a missing or empty key and lines whose value is not an integer. Return 0 when nothing is valid.',
    difficulty: 'Medium',
    functionName: 'configTotal',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Result', 'Option', 'Error boundaries'],
    examples: [
      { input: 'lines = ["workers=4", "retries=x", "timeout=30"]', output: '34' }
    ],
    hints: ['split_once returns Option<(&str, &str)>.', 'Parse the value with i64 so a large valid value does not overflow the accumulator early.'],
    constraints: ['0 <= lines.length <= 1000', 'Each value fits in a signed 64-bit integer.'],
    explanation: 'Treating a malformed line as absent is a policy decision made at the boundary. The parser stays total: no line can panic, and the caller receives a sum that reflects only the settings it can trust.',
    starter: `impl Solution {
    pub fn config_total(lines: Vec<String>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn config_total(lines: Vec<String>) -> i32 {
        let mut total: i64 = 0;
        for line in lines {
            let Some((key, value)) = line.split_once('=') else {
                continue;
            };
            if key.trim().is_empty() {
                continue;
            }
            if let Ok(number) = value.trim().parse::<i64>() {
                total += number;
            }
        }
        total as i32
    }
}`,
    tests: [
      { args: [['workers=4', 'retries=x', 'timeout=30']], expected: 34 },
      { args: [['=5', 'x=7']], expected: 7 },
      { args: [['bad', 'a=1', 'b=2']], expected: 3 },
      { args: [[]], expected: 0 },
      { args: [['a=-3', 'b= 10 ']], expected: 7 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-13-rc-tree',
    title: 'Sum a shared tree',
    statement: 'Values and parents describe a rooted tree: parents[i] is the index of node i\'s parent, or -1 for the root. Build the tree with shared owning handles and return the sum of every value. Assume exactly one root and no cycles.',
    difficulty: 'Hard',
    functionName: 'rcTreeSum',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'parents', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Rc', 'RefCell', 'Trees'],
    examples: [
      { input: 'values = [1, 2, 3], parents = [-1, 0, 0]', output: '6' }
    ],
    hints: ['Create every node first as Rc<RefCell<Node>>, then attach children.', 'A parent can own its children with Rc; the child does not need a back-edge for this problem.'],
    constraints: ['1 <= values.length == parents.length <= 1000', 'Exactly one parent is -1, and the parent graph is acyclic.'],
    explanation: 'Shared ownership is useful when several parts of a graph must keep a node alive. Building all nodes before linking them avoids holding a mutable borrow while creating the next node, and a recursive borrow of each child reads the structure without cloning it.',
    starter: `impl Solution {
    pub fn rc_tree_sum(values: Vec<i32>, parents: Vec<i32>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    value: i32,
    children: Vec<Rc<RefCell<Node>>>,
}

fn node_sum(node: &Rc<RefCell<Node>>) -> i32 {
    let current = node.borrow();
    current.value + current.children.iter().map(node_sum).sum::<i32>()
}

impl Solution {
    pub fn rc_tree_sum(values: Vec<i32>, parents: Vec<i32>) -> i32 {
        let nodes: Vec<Rc<RefCell<Node>>> = values
            .iter()
            .map(|&value| Rc::new(RefCell::new(Node { value, children: Vec::new() })))
            .collect();
        let mut root = None;
        for (index, &parent) in parents.iter().enumerate() {
            if parent < 0 {
                root = Some(Rc::clone(&nodes[index]));
            } else if let Some(parent_node) = nodes.get(parent as usize) {
                parent_node.borrow_mut().children.push(Rc::clone(&nodes[index]));
            }
        }
        root.map(|node| node_sum(&node)).unwrap_or(0)
    }
}`,
    tests: [
      { args: [[1, 2, 3], [-1, 0, 0]], expected: 6 },
      { args: [[5], [-1]], expected: 5 },
      { args: [[1, 2, 3, 4], [-1, 0, 1, 1]], expected: 10 },
      { args: [[-2, 7, -1], [-1, 0, 0]], expected: 4 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-14-feature-api',
    title: 'Resolve requested features',
    statement: 'Given the feature names a crate exposes and the names a caller requests, return the requested names that are available, preserving request order. Matching is case-insensitive, but the returned strings keep the caller\'s casing.',
    difficulty: 'Easy',
    functionName: 'enabledFeatures',
    params: [{ name: 'available', type: 'string[]' }, { name: 'requested', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Modules', 'Features', 'HashSet'],
    examples: [
      { input: 'available = ["serde", "cli"], requested = ["CLI", "missing"]', output: '["CLI"]' }
    ],
    hints: ['Normalize the available names once into a HashSet<String>.', 'Filter the requested vector instead of mutating it.'],
    constraints: ['0 <= available.length, requested.length <= 1000', 'Feature names contain no whitespace.'],
    explanation: 'A feature check is a membership query. Normalizing the available set once and filtering the request preserves caller order and casing while keeping the lookup independent of the number of features.',
    starter: `impl Solution {
    pub fn enabled_features(available: Vec<String>, requested: Vec<String>) -> Vec<String> {
        todo!()
    }
}`,
    solution: String.raw`use std::collections::HashSet;

impl Solution {
    pub fn enabled_features(available: Vec<String>, requested: Vec<String>) -> Vec<String> {
        let available: HashSet<String> = available
            .into_iter()
            .map(|name| name.to_lowercase())
            .collect();
        requested
            .into_iter()
            .filter(|name| available.contains(&name.to_lowercase()))
            .collect()
    }
}`,
    tests: [
      { args: [['serde', 'cli'], ['CLI', 'missing']], expected: ['CLI'] },
      { args: [['serde'], ['serde', 'serde']], expected: ['serde', 'serde'] },
      { args: [[], ['cli']], expected: [] },
      { args: [['CLI', 'serde'], ['serde', 'cli']], expected: ['serde', 'cli'] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-15-test-plan',
    title: 'List the failing tests',
    statement: 'Each result is a string of the form name:pass or name:fail. Return the names whose result is fail, in the original order. Ignore malformed results and results with an unknown status.',
    difficulty: 'Easy',
    functionName: 'failingTests',
    params: [{ name: 'results', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Testing', 'filter_map', 'Strings'],
    examples: [
      { input: 'results = ["parse:pass", "empty:fail"]', output: '["empty"]' }
    ],
    hints: ['Use split_once(\':\') so a name containing a colon is not split twice.', 'Return the name as an owned String only after the status matches.'],
    constraints: ['0 <= results.length <= 10000', 'A name is non-empty and contains no colon.'],
    explanation: 'A test result is a tiny sum type encoded as text. The parser accepts only the two known statuses, so an unknown status is ignored rather than reported as a failure or a pass.',
    starter: `impl Solution {
    pub fn failing_tests(results: Vec<String>) -> Vec<String> {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn failing_tests(results: Vec<String>) -> Vec<String> {
        results
            .into_iter()
            .filter_map(|result| {
                let (name, status) = result.split_once(':')?;
                (status == "fail").then(|| name.to_string())
            })
            .collect()
    }
}`,
    tests: [
      { args: [['parse:pass', 'empty:fail']], expected: ['empty'] },
      { args: [['a:fail', 'b:pass', 'c:fail']], expected: ['a', 'c'] },
      { args: [['bad', 'x:unknown']], expected: [] },
      { args: [[]], expected: [] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s3-error-chain',
    title: 'Find the first bad configuration key',
    statement: 'Each line should be key=value with a non-empty key and an integer value. Return the key of the first invalid line. If the line has no equals sign, return the trimmed line instead. Return an empty string when every line is valid.',
    difficulty: 'Medium',
    functionName: 'firstBadKey',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Result', 'Option', 'Diagnostics'],
    examples: [
      { input: 'lines = ["a=1", "=2"]', output: '=2' },
      { input: 'lines = ["a=1", "b=x"]', output: 'b' }
    ],
    hints: ['Handle the missing equals sign with split_once and ? in a helper.', 'Return early on the first invalid line; later lines cannot change the answer.'],
    constraints: ['0 <= lines.length <= 1000'],
    explanation: 'A diagnostic should name the smallest useful source element. A valid key with a bad value reports the key, while a line with no structure reports the line itself, which is the only stable identifier it has.',
    starter: `impl Solution {
    pub fn first_bad_key(lines: Vec<String>) -> String {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn first_bad_key(lines: Vec<String>) -> String {
        for line in lines {
            let Some((key, value)) = line.split_once('=') else {
                return line.trim().to_string();
            };
            let key = key.trim();
            if key.is_empty() || value.trim().parse::<i64>().is_err() {
                return if key.is_empty() {
                    line.trim().to_string()
                } else {
                    key.to_string()
                };
            }
        }
        String::new()
    }
}`,
    tests: [
      { args: [['a=1', '=2']], expected: '=2' },
      { args: [['a=1', 'b=x']], expected: 'b' },
      { args: [['a=1', 'bad']], expected: 'bad' },
      { args: [['a=1', 'b=-2']], expected: '' }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s3-shared-cache',
    title: 'Count shared cache hits',
    statement: 'Build a cache containing the given keys with value 1. Then process the requests: count how many are present in the cache. Use shared ownership so the cache can be inspected through more than one handle.',
    difficulty: 'Medium',
    functionName: 'cacheHits',
    params: [{ name: 'keys', type: 'string[]' }, { name: 'requests', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Rc', 'RefCell', 'HashMap'],
    examples: [
      { input: 'keys = ["a", "b"], requests = ["a", "c", "b"]', output: '2' }
    ],
    hints: ['Rc<RefCell<HashMap<String, i32>>> gives shared ownership plus interior mutability.', 'Clone the Rc handle before borrowing the map.'],
    constraints: ['0 <= keys.length, requests.length <= 1000', 'Keys are compared exactly.'],
    explanation: 'The cache is shared by ownership, while the map inside is mutated through a checked runtime borrow. Cloning the Rc changes only the reference count; it does not clone the map, which is the point of shared ownership.',
    starter: `impl Solution {
    pub fn cache_hits(keys: Vec<String>, requests: Vec<String>) -> i32 {
        todo!()
    }
}`,
    solution: String.raw`use std::cell::RefCell;
use std::collections::HashMap;
use std::rc::Rc;

impl Solution {
    pub fn cache_hits(keys: Vec<String>, requests: Vec<String>) -> i32 {
        let cache = Rc::new(RefCell::new(HashMap::new()));
        let writer = Rc::clone(&cache);
        for key in keys {
            writer.borrow_mut().insert(key, 1);
        }
        let reader = Rc::clone(&cache);
        requests
            .into_iter()
            .filter(|request| reader.borrow().contains_key(request))
            .count() as i32
    }
}`,
    tests: [
      { args: [['a', 'b'], ['a', 'c', 'b']], expected: 2 },
      { args: [[], ['a']], expected: 0 },
      { args: [['rust'], ['rust', 'rust']], expected: 2 },
      { args: [['a', 'a'], ['a']], expected: 1 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s3-doc-example',
    title: 'Write a documentation assertion',
    statement: 'Return a Rust assertion line of the form assert_eq!(name, value); with the supplied identifier and integer. The identifier is already valid; do not add quotes around it.',
    difficulty: 'Easy',
    functionName: 'docExample',
    params: [{ name: 'name', type: 'string' }, { name: 'value', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Rust', 'Documentation', 'format!'],
    examples: [
      { input: 'name = "answer", value = 42', output: '"assert_eq!(answer, 42);"' }
    ],
    hints: ['format! returns a String.', 'The semicolon and parentheses are part of the output.'],
    constraints: ['name is a non-empty identifier', '-1000000 <= value <= 1000000'],
    explanation: 'A documentation example should be copyable and compile. Generating the assertion from the same name and value keeps the example tied to the value it documents instead of duplicating both by hand.',
    starter: `impl Solution {
    pub fn doc_example(name: String, value: i32) -> String {
        todo!()
    }
}`,
    solution: String.raw`impl Solution {
    pub fn doc_example(name: String, value: i32) -> String {
        format!("assert_eq!({}, {});", name, value)
    }
}`,
    tests: [
      { args: ['answer', 42], expected: 'assert_eq!(answer, 42);' },
      { args: ['total', 0], expected: 'assert_eq!(total, 0);' },
      { args: ['x', -7], expected: 'assert_eq!(x, -7);' }
    ]
  })
];
