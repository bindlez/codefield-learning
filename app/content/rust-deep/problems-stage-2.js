import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'rust',
    id: 'rsd-06-word-index',
    title: 'Word index in first-seen order',
    statement: 'Return one entry for each distinct word, in the order the word first appears: "word:position", where position is one-based. Matching is case-sensitive. Return an empty list for empty input.',
    difficulty: 'Easy',
    functionName: 'wordIndex',
    params: [{ name: 'words', type: 'string[]' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Collections', 'HashSet', 'Strings'],
    examples: [{ input: 'words = ["rust", "go", "rust"]', output: '["rust:1", "go:2"]' }],
    constraints: ['0 <= words.length <= 10000', 'each word is non-empty ASCII'],
    hints: ['You need to remember which words you have already emitted.', 'A HashSet insert returns true only for a new value.'],
    explanation: 'A HashSet answers the “have I seen this?” query in average O(1). Iterating in input order and pushing on the first insert preserves first-seen order without a second sort.',
    starter: 'impl Solution {\n    pub fn word_index(words: Vec<String>) -> Vec<String> {\n        todo!()\n    }\n}',
    solution: String.raw`use std::collections::HashSet;

impl Solution {
    pub fn word_index(words: Vec<String>) -> Vec<String> {
        let mut seen = HashSet::new();
        let mut result = Vec::new();
        for (index, word) in words.iter().enumerate() {
            if seen.insert(word.clone()) {
                result.push(format!("{}:{}", word, index + 1));
            }
        }
        result
    }
}`,
    tests: [
      { args: [['rust', 'go', 'rust']], expected: ['rust:1', 'go:2'] },
      { args: [[]], expected: [] },
      { args: [['a', 'A', 'a']], expected: ['a:1', 'A:2'] },
      { args: [['x']], expected: ['x:1'] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-07-run-length',
    title: 'Run-length encode characters',
    statement: 'Encode each maximal run of identical characters as "character:count". Return the runs in order. An empty string returns an empty list.',
    difficulty: 'Easy',
    functionName: 'runLength',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string[]' },
    tags: ['Rust', 'Iterators', 'Strings', 'UTF-8'],
    examples: [{ input: 'text = "aaabbc"', output: '["a:3", "b:2", "c:1"]' }],
    constraints: ['0 <= text.chars().count() <= 10000'],
    hints: ['Iterate over chars, not bytes.', 'A peekable iterator lets you inspect the next character before consuming it.'],
    explanation: 'One pass with a peekable character iterator groups consecutive equal characters. Each character is visited once, so the work is O(n) in the number of characters and the output preserves input order.',
    starter: 'impl Solution {\n    pub fn run_length(text: String) -> Vec<String> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn run_length(text: String) -> Vec<String> {
        let mut chars = text.chars().peekable();
        let mut result = Vec::new();
        while let Some(character) = chars.next() {
            let mut count = 1;
            while chars.peek() == Some(&character) {
                chars.next();
                count += 1;
            }
            result.push(format!("{}:{}", character, count));
        }
        result
    }
}`,
    tests: [
      { args: ['aaabbc'], expected: ['a:3', 'b:2', 'c:1'] },
      { args: [''], expected: [] },
      { args: ['éé'], expected: ['é:2'] },
      { args: ['abcd'], expected: ['a:1', 'b:1', 'c:1', 'd:1'] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-08-compose-pipeline',
    title: 'Compose a lazy pipeline',
    statement: 'Keep the non-negative values, add the supplied offset to each, then multiply by the supplied factor. Return the transformed values in their original order. Use a lazy iterator pipeline rather than a manual indexed loop.',
    difficulty: 'Easy',
    functionName: 'composePipeline',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'add', type: 'integer' }, { name: 'factor', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Closures', 'Iterators', 'filter', 'map'],
    examples: [{ input: 'values = [1, -2, 3], add = 10, factor = 2', output: '[22, 26]' }],
    constraints: ['0 <= values.length <= 10000', '-1000 <= add, factor, values[i] <= 1000'],
    hints: ['A closure can capture add and factor.', 'filter then map then collect keeps the pipeline lazy.'],
    explanation: 'The pipeline visits each value once. filter skips negatives, map applies the captured offset and factor, and collect materializes only the final results. No intermediate vector is created.',
    starter: 'impl Solution {\n    pub fn compose_pipeline(values: Vec<i32>, add: i32, factor: i32) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn compose_pipeline(values: Vec<i32>, add: i32, factor: i32) -> Vec<i32> {
        values
            .into_iter()
            .filter(|value| *value >= 0)
            .map(|value| (value + add) * factor)
            .collect()
    }
}`,
    tests: [
      { args: [[1, -2, 3], 10, 2], expected: [22, 26] },
      { args: [[], 10, 2], expected: [] },
      { args: [[-1, -2], 5, 3], expected: [] },
      { args: [[0], -5, 2], expected: [-10] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-09-generic-median',
    title: 'Upper median through a generic helper',
    statement: 'Return the upper median of the list: sort it, then take the value at index len / 2. Return 0 for an empty list. Put the sorting logic in a generic helper bounded by the traits it actually needs.',
    difficulty: 'Medium',
    functionName: 'genericMedian',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Generics', 'Trait bounds', 'Sorting'],
    examples: [{ input: 'values = [3, 1, 2]', output: '2' }],
    constraints: ['0 <= values.length <= 10000', '-1000000 <= values[i] <= 1000000'],
    hints: ['The helper needs ordering to sort and Copy to return an element by value.', 'Return Option<T> for the empty case, or handle empty before calling.'],
    explanation: 'A generic helper `upper_median<T: Ord + Copy>` can sort a copy of any ordered, copyable slice. The public function decides that an empty list maps to zero. Bounds are exactly the capabilities the helper uses.',
    starter: 'impl Solution {\n    pub fn generic_median(values: Vec<i32>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`fn upper_median<T: Ord + Copy>(values: &[T]) -> Option<T> {
    if values.is_empty() {
        return None;
    }
    let mut sorted = values.to_vec();
    sorted.sort();
    Some(sorted[sorted.len() / 2])
}

impl Solution {
    pub fn generic_median(values: Vec<i32>) -> i32 {
        upper_median(&values).unwrap_or(0)
    }
}`,
    tests: [
      { args: [[3, 1, 2]], expected: 2 },
      { args: [[4, 1, 3, 2]], expected: 3 },
      { args: [[]], expected: 0 },
      { args: [[7]], expected: 7 },
      { args: [[-3, -1, -2]], expected: -2 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-10-trait-budget',
    title: 'Area budget through a trait',
    statement: 'Each shape is "rect W H", "square S", or "tri B H". Return the total area. Rectangles and squares use width times height; triangles use base times height divided by two. Unknown or malformed shapes contribute zero.',
    difficulty: 'Medium',
    functionName: 'traitBudget',
    params: [{ name: 'shapes', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Traits', 'Dynamic dispatch', 'Parsing'],
    examples: [{ input: 'shapes = ["rect 3 4", "square 5", "tri 4 5"]', output: '47' }],
    constraints: ['0 <= shapes.length <= 10000', 'dimensions are non-negative integers that fit i32'],
    hints: ['Define an Area trait with one method.', 'Store each parsed shape in a Box<dyn Area> before summing.'],
    explanation: 'The parser turns text into concrete shape values, the trait gives each a uniform area operation, and the total loop depends only on the capability. Invalid specs are filtered before they enter the collection.',
    starter: 'impl Solution {\n    pub fn trait_budget(shapes: Vec<String>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`trait Area {
    fn area(&self) -> i32;
}

struct Rect {
    width: i32,
    height: i32,
}

struct Square {
    side: i32,
}

struct Triangle {
    base: i32,
    height: i32,
}

impl Area for Rect {
    fn area(&self) -> i32 {
        self.width * self.height
    }
}

impl Area for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

impl Area for Triangle {
    fn area(&self) -> i32 {
        self.base * self.height / 2
    }
}

impl Solution {
    pub fn trait_budget(shapes: Vec<String>) -> i32 {
        let mut parsed: Vec<Box<dyn Area>> = Vec::new();
        for spec in shapes {
            let parts: Vec<&str> = spec.split_whitespace().collect();
            let number = |index: usize| parts.get(index).and_then(|value| value.parse::<i32>().ok());
            let shape: Option<Box<dyn Area>> = match parts.first().copied() {
                Some("rect") => match (number(1), number(2)) {
                    (Some(width), Some(height)) if width >= 0 && height >= 0 => {
                        Some(Box::new(Rect { width, height }))
                    }
                    _ => None,
                },
                Some("square") => match number(1) {
                    Some(side) if side >= 0 => Some(Box::new(Square { side })),
                    _ => None,
                },
                Some("tri") => match (number(1), number(2)) {
                    (Some(base), Some(height)) if base >= 0 && height >= 0 => {
                        Some(Box::new(Triangle { base, height }))
                    }
                    _ => None,
                },
                _ => None,
            };
            if let Some(shape) = shape {
                parsed.push(shape);
            }
        }
        parsed.iter().map(|shape| shape.area()).sum()
    }
}`,
    tests: [
      { args: [['rect 3 4', 'square 5', 'tri 4 5']], expected: 47 },
      { args: [[]], expected: 0 },
      { args: [['circle 3', 'rect x 4']], expected: 0 },
      { args: [['rect 0 9', 'square 3']], expected: 9 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s2-matrix-sums',
    title: 'Matrix row and column sums',
    statement: 'Return all row sums followed by all column sums. Rows may be ragged; a missing cell contributes zero to its column. Return an empty list for an empty matrix.',
    difficulty: 'Medium',
    functionName: 'matrixSums',
    params: [{ name: 'matrix', type: 'integer[][]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Collections', 'Vec', 'Indexing'],
    examples: [{ input: 'matrix = [[1, 2], [3, 4]]', output: '[3, 7, 4, 6]' }],
    constraints: ['0 <= matrix.length <= 1000', '0 <= row.length <= 1000'],
    hints: ['Compute row sums while finding the widest row.', 'For columns, use get to treat a missing cell as zero.'],
    explanation: 'One pass over the matrix builds row sums and discovers the column count. A second pass over the column indices uses get for ragged rows. The output is deterministic because row and column order are fixed.',
    starter: 'impl Solution {\n    pub fn matrix_sums(matrix: Vec<Vec<i32>>) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn matrix_sums(matrix: Vec<Vec<i32>>) -> Vec<i32> {
        if matrix.is_empty() {
            return Vec::new();
        }
        let mut result = Vec::new();
        let mut columns = 0;
        for row in &matrix {
            result.push(row.iter().sum());
            columns = columns.max(row.len());
        }
        for column in 0..columns {
            let total = matrix
                .iter()
                .filter_map(|row| row.get(column))
                .sum();
            result.push(total);
        }
        result
    }
}`,
    tests: [
      { args: [[[1, 2], [3, 4]]], expected: [3, 7, 4, 6] },
      { args: [[]], expected: [] },
      { args: [[[1, 2, 3], [4]]], expected: [6, 4, 5, 2, 3] },
      { args: [[[0], [0]]], expected: [0, 0, 0] }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s2-closure-cache',
    title: 'Distinct values above a threshold',
    statement: 'Return the sum of distinct values strictly greater than threshold. Keep a closure that captures the threshold, and use a HashSet to remember which values have already been counted.',
    difficulty: 'Medium',
    functionName: 'closureCache',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'threshold', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Closures', 'HashSet', 'Iterators'],
    examples: [{ input: 'values = [5, 5, 2, 8], threshold = 3', output: '13' }],
    constraints: ['0 <= values.length <= 10000', '-1000000 <= values[i], threshold <= 1000000'],
    hints: ['A closure can capture threshold by shared reference.', 'HashSet::insert returns true only for a value not seen before.'],
    explanation: 'The predicate closure captures the threshold and reads it without mutation. The HashSet is mutable state outside the closure, so the filter chain stays simple while deduplicating as it goes.',
    starter: 'impl Solution {\n    pub fn closure_cache(values: Vec<i32>, threshold: i32) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`use std::collections::HashSet;

impl Solution {
    pub fn closure_cache(values: Vec<i32>, threshold: i32) -> i32 {
        let is_kept = |value: i32| value > threshold;
        let mut seen = HashSet::new();
        values
            .into_iter()
            .filter(|value| is_kept(*value))
            .filter(|value| seen.insert(*value))
            .sum()
    }
}`,
    tests: [
      { args: [[5, 5, 2, 8], 3], expected: 13 },
      { args: [[1, 2, 3], 5], expected: 0 },
      { args: [[], 0], expected: 0 },
      { args: [[-1, -1, 4], -2], expected: 3 }
    ]
  }),
  authoredProblem({
    language: 'rust',
    id: 'rsd-s2-dyn-registry',
    title: 'Sort shapes through a trait object registry',
    statement: 'Each shape is "rect W H", "square S", or "circle R". Return the areas sorted from largest to smallest. Use 3 for pi, so a circle contributes 3 * R * R. Unknown or malformed shapes are skipped. Return an empty list for no valid shapes.',
    difficulty: 'Hard',
    functionName: 'dynRegistry',
    params: [{ name: 'shapes', type: 'string[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Traits', 'Trait objects', 'Sorting', 'Parsing'],
    examples: [{ input: 'shapes = ["rect 2 3", "square 2", "circle 2"]', output: '[12, 6, 4]' }],
    constraints: ['0 <= shapes.length <= 10000', 'dimensions are non-negative integers'],
    hints: ['A registry of Box<dyn Area> can hold different concrete shapes.', 'Sort the extracted areas, not the trait objects.'],
    explanation: 'The parser produces concrete shapes, the trait object erases their types into one registry, and the final sort makes the output deterministic. The vtable handles area dispatch without an enum.',
    starter: 'impl Solution {\n    pub fn dyn_registry(shapes: Vec<String>) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`trait Area {
    fn area(&self) -> i32;
}

struct Rect {
    width: i32,
    height: i32,
}

struct Square {
    side: i32,
}

struct Circle {
    radius: i32,
}

impl Area for Rect {
    fn area(&self) -> i32 {
        self.width * self.height
    }
}

impl Area for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

impl Area for Circle {
    fn area(&self) -> i32 {
        3 * self.radius * self.radius
    }
}

impl Solution {
    pub fn dyn_registry(shapes: Vec<String>) -> Vec<i32> {
        let mut registry: Vec<Box<dyn Area>> = Vec::new();
        for spec in shapes {
            let parts: Vec<&str> = spec.split_whitespace().collect();
            let number = |index: usize| parts.get(index).and_then(|value| value.parse::<i32>().ok());
            let shape: Option<Box<dyn Area>> = match parts.first().copied() {
                Some("rect") => match (number(1), number(2)) {
                    (Some(width), Some(height)) if width >= 0 && height >= 0 => {
                        Some(Box::new(Rect { width, height }))
                    }
                    _ => None,
                },
                Some("square") => match number(1) {
                    Some(side) if side >= 0 => Some(Box::new(Square { side })),
                    _ => None,
                },
                Some("circle") => match number(1) {
                    Some(radius) if radius >= 0 => Some(Box::new(Circle { radius })),
                    _ => None,
                },
                _ => None,
            };
            if let Some(shape) = shape {
                registry.push(shape);
            }
        }
        let mut areas: Vec<i32> = registry.iter().map(|shape| shape.area()).collect();
        areas.sort_unstable_by(|left, right| right.cmp(left));
        areas
    }
}`,
    tests: [
      { args: [['rect 2 3', 'square 2', 'circle 2']], expected: [12, 6, 4] },
      { args: [[]], expected: [] },
      { args: [['rect x 2', 'circle 1']], expected: [3] },
      { args: [['square 0', 'rect 1 5', 'circle 0']], expected: [5, 0, 0] }
    ]
  })
];
