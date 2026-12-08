import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'go',
    id: 'god-module-path',
    title: 'Make an import path relative to its module',
    statement: 'Given a module path and an import path that starts with that module, return the portion after the module prefix and its trailing slash. If the import path does not start with the module, return it unchanged.',
    difficulty: 'Easy',
    functionName: 'moduleRelative',
    params: [{ name: 'module', type: 'string' }, { name: 'importPath', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Modules', 'Strings'],
    examples: [
      { input: 'module = "example.com/ledger", importPath = "example.com/ledger/internal/store"', output: '"internal/store"' },
      { input: 'module = "example.com/ledger", importPath = "example.com/other"', output: '"example.com/other"' }
    ],
    constraints: ['0 <= module.length, importPath.length <= 1000', 'The prefix must end at a slash boundary.'],
    hints: ['Build the prefix module + "/".', 'Use strings.HasPrefix, then slice after the prefix.', 'Do not treat example.com/ledgerx as a child of example.com/ledger.'],
    explanation: 'A module path is a prefix at a path boundary, not an arbitrary string prefix. Checking for the trailing slash prevents ledgerx from matching ledger.',
    starter: 'func moduleRelative(module string, importPath string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func moduleRelative(module string, importPath string) string {\n    prefix := module + "/"\n    if len(importPath) > len(prefix) && importPath[:len(prefix)] == prefix {\n        return importPath[len(prefix):]\n    }\n    return importPath\n}',
    tests: [
      { args: ['example.com/ledger', 'example.com/ledger/internal/store'], expected: 'internal/store' },
      { args: ['example.com/ledger', 'example.com/ledgerx/store'], expected: 'example.com/ledgerx/store' },
      { args: ['example.com/ledger', 'example.com/other'], expected: 'example.com/other' },
      { args: ['m', 'm/pkg'], expected: 'pkg' }
    ]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-clamp-byte',
    title: 'Clamp an integer to a byte',
    statement: 'Return the value clamped into the inclusive range 0 through 255. Negative values become 0; values above 255 become 255.',
    difficulty: 'Easy',
    functionName: 'clampByte',
    params: [{ name: 'value', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Types', 'Ranges'],
    examples: [
      { input: 'value = 42', output: '42' },
      { input: 'value = -3', output: '0' },
      { input: 'value = 900', output: '255' }
    ],
    constraints: ['-1,000,000,000 <= value <= 1,000,000,000'],
    hints: ['Check the lower bound first.', 'Then check the upper bound.', 'Otherwise return the original value.'],
    explanation: 'Clamping is a range policy, not a conversion. A direct byte(value) would wrap or truncate instead of reporting the intended saturation.',
    starter: 'func clampByte(value int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func clampByte(value int) int {\n    if value < 0 {\n        return 0\n    }\n    if value > 255 {\n        return 255\n    }\n    return value\n}',
    tests: [{ args: [42], expected: 42 }, { args: [-3], expected: 0 }, { args: [900], expected: 255 }, { args: [255], expected: 255 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-repeat-text',
    title: 'Repeat with a bounded count',
    statement: 'Return text repeated count times. If count is less than 0 or greater than 1000, return the empty string.',
    difficulty: 'Easy',
    functionName: 'repeatText',
    params: [{ name: 'text', type: 'string' }, { name: 'count', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Go', 'Functions', 'Strings'],
    examples: [
      { input: 'text = "go", count = 3', output: '"gogogo"' },
      { input: 'text = "go", count = 0', output: '""' }
    ],
    constraints: ['0 <= text.length <= 100', '-1,000,000 <= count <= 1,000,000'],
    hints: ['Return early for invalid counts.', 'Use strings.Repeat or a loop.', 'An empty text repeats to an empty string.'],
    explanation: 'A bounded repeat avoids allocating an unbounded string. The invalid-count check is part of the function contract.',
    starter: 'func repeatText(text string, count int) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func repeatText(text string, count int) string {\n    if count < 0 || count > 1000 {\n        return ""\n    }\n    result := ""\n    for i := 0; i < count; i++ {\n        result += text\n    }\n    return result\n}',
    tests: [{ args: ['go', 3], expected: 'gogogo' }, { args: ['go', 0], expected: '' }, { args: ['x', -1], expected: '' }, { args: ['a', 3], expected: 'aaa' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-fizz-count',
    title: 'Count FizzBuzz values',
    statement: 'Count the integers from 1 through n that are divisible by 3 or 5. Return the count.',
    difficulty: 'Easy',
    functionName: 'fizzCount',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Control flow', 'Loops'],
    examples: [
      { input: 'n = 5', output: '2' },
      { input: 'n = 15', output: '7' }
    ],
    constraints: ['0 <= n <= 1,000,000'],
    hints: ['Count each number once even if it is divisible by both.', 'Use a single loop and one condition with ||.', 'Return 0 for n <= 0.'],
    explanation: 'A single condition with logical OR counts each qualifying number exactly once, avoiding the double-count bug of two separate counters.',
    starter: 'func fizzCount(n int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func fizzCount(n int) int {\n    count := 0\n    for i := 1; i <= n; i++ {\n        if i%3 == 0 || i%5 == 0 {\n            count++\n        }\n    }\n    return count\n}',
    tests: [{ args: [5], expected: 2 }, { args: [15], expected: 7 }, { args: [0], expected: 0 }, { args: [3], expected: 1 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-safe-index',
    title: 'Safe slice indexing',
    statement: 'Return the value at index when it is a valid index into values. Otherwise return -1.',
    difficulty: 'Easy',
    functionName: 'safeIndex',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'index', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Slices', 'Errors'],
    examples: [
      { input: 'values = [4, 7, 9], index = 1', output: '7' },
      { input: 'values = [4, 7, 9], index = 5', output: '-1' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1,000,000 <= index <= 1,000,000'],
    hints: ['Check index >= 0 and index < len(values).', 'Return -1 when the check fails.', 'Do not recover from a panic.'],
    explanation: 'Bounds are validated before indexing. Using recover as control flow hides bugs and is much slower than a range check.',
    starter: 'func safeIndex(values []int, index int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func safeIndex(values []int, index int) int {\n    if index < 0 || index >= len(values) {\n        return -1\n    }\n    return values[index]\n}',
    tests: [{ args: [[4, 7, 9], 1], expected: 7 }, { args: [[4, 7, 9], 5], expected: -1 }, { args: [[], 0], expected: -1 }, { args: [[1], -1], expected: -1 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-qualified-symbol',
    title: 'Qualify an exported symbol',
    statement: 'A symbol is exported when its name starts with an uppercase ASCII letter. Return pkg + "." + name for an exported name, and "unexported" otherwise.',
    difficulty: 'Easy',
    functionName: 'qualifySymbol',
    params: [{ name: 'pkg', type: 'string' }, { name: 'name', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Packages', 'Strings'],
    examples: [
      { input: 'pkg = "store", name = "Open"', output: '"store.Open"' },
      { input: 'pkg = "store", name = "close"', output: '"unexported"' }
    ],
    constraints: ['0 <= pkg.length, name.length <= 1000', 'Export status is ASCII uppercase only.'],
    hints: ['Check that name is non-empty.', 'Compare the first byte with A and Z.', 'Otherwise return unexported.'],
    explanation: 'Go export status is determined by the first character’s case. A qualified exported symbol is package.symbol.',
    starter: 'func qualifySymbol(pkg string, name string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func qualifySymbol(pkg string, name string) string {\n    if len(name) > 0 && name[0] >= \'A\' && name[0] <= \'Z\' {\n        return pkg + "." + name\n    }\n    return "unexported"\n}',
    tests: [{ args: ['store', 'Open'], expected: 'store.Open' }, { args: ['store', 'close'], expected: 'unexported' }, { args: ['x', ''], expected: 'unexported' }, { args: ['a', 'Z'], expected: 'a.Z' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s1-rotate-left',
    title: 'Rotate a slice left',
    statement: 'Return a new slice rotated left by k positions. A negative k is treated as zero, and k may exceed the length.',
    difficulty: 'Medium',
    functionName: 'rotateLeft',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'k', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Slices', 'Modulo'],
    examples: [
      { input: 'values = [1, 2, 3, 4], k = 1', output: '[2, 3, 4, 1]' },
      { input: 'values = [], k = 3', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1,000,000 <= k <= 1,000,000'],
    hints: ['Normalize k modulo len(values).', 'Return a copy, not the original backing array.', 'Guard the empty slice before modulo.'],
    explanation: 'Rotation is a cyclic shift. Reducing k modulo the length avoids repeated full rotations and keeps the output independent of the input.',
    starter: 'func rotateLeft(values []int, k int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func rotateLeft(values []int, k int) []int {\n    result := make([]int, len(values))\n    if len(values) == 0 {\n        return result\n    }\n    shift := k % len(values)\n    if shift < 0 {\n        shift = 0\n    }\n    for i := range values {\n        result[i] = values[(i+shift)%len(values)]\n    }\n    return result\n}',
    tests: [{ args: [[1, 2, 3, 4], 1], expected: [2, 3, 4, 1] }, { args: [[1, 2, 3], 4], expected: [2, 3, 1] }, { args: [[], 3], expected: [] }, { args: [[1, 2], -1], expected: [1, 2] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s1-token-budget',
    title: 'Sum token budgets',
    statement: 'Lines have the form "tokens=N". Sum every non-negative integer N and ignore malformed lines. Return the total.',
    difficulty: 'Medium',
    functionName: 'tokenBudget',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Parsing', 'Strings'],
    examples: [
      { input: 'lines = ["tokens=12", "tokens=x", "other=4", "tokens= 3 "]', output: '15' }
    ],
    constraints: ['0 <= lines.length <= 10000', 'The total fits in an integer.'],
    hints: ['Find the "=" and check the key.', 'Trim spaces around the value.', 'Parse with strconv.Atoi only after the prefix check.'],
    explanation: 'Only lines whose key is tokens and whose value parses as a non-negative integer contribute. One pass is O(total text).',
    starter: 'func tokenBudget(lines []string) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func tokenBudget(lines []string) int {\n    total := 0\n    for _, line := range lines {\n        key := ""\n        value := ""\n        found := false\n        for i := 0; i < len(line); i++ {\n            if line[i] == \'=\' {\n                key = line[:i]\n                value = line[i+1:]\n                found = true\n                break\n            }\n        }\n        if !found || key != "tokens" {\n            continue\n        }\n        start, end := 0, len(value)\n        for start < end && (value[start] == \' \' || value[start] == \'\\t\') { start++ }\n        for end > start && (value[end-1] == \' \' || value[end-1] == \'\\t\') { end-- }\n        n := 0\n        valid := start < end\n        for i := start; i < end; i++ {\n            if value[i] < \'0\' || value[i] > \'9\' { valid = false; break }\n            n = n*10 + int(value[i]-\'0\')\n        }\n        if valid {\n            total += n\n        }\n    }\n    return total\n}',
    tests: [{ args: [['tokens=12', 'tokens=x', 'other=4', 'tokens= 3 ']], expected: 15 }, { args: [[]], expected: 0 }, { args: [['tokens=-2', 'tokens=5']], expected: 5 }, { args: [['tokens=1', 'tokens=2']], expected: 3 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s1-gcd',
    title: 'Greatest common divisor',
    statement: 'Return the greatest common divisor of two non-negative integers. gcd(0, 0) is 0.',
    difficulty: 'Easy',
    functionName: 'gcd',
    params: [{ name: 'a', type: 'integer' }, { name: 'b', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Numbers', 'Loops'],
    examples: [
      { input: 'a = 12, b = 18', output: '6' },
      { input: 'a = 0, b = 7', output: '7' }
    ],
    constraints: ['0 <= a, b <= 1,000,000,000'],
    hints: ['Use the Euclidean algorithm.', 'While b != 0, replace a, b with b, a%b.', 'Return a when b is zero.'],
    explanation: 'The Euclidean algorithm terminates because the remainder is strictly smaller than the divisor, and it preserves the gcd invariant.',
    starter: 'func gcd(a int, b int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func gcd(a int, b int) int {\n    for b != 0 {\n        a, b = b, a%b\n    }\n    return a\n}',
    tests: [{ args: [12, 18], expected: 6 }, { args: [0, 7], expected: 7 }, { args: [0, 0], expected: 0 }, { args: [17, 5], expected: 1 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s1-isbn',
    title: 'Validate an ISBN-10',
    statement: 'Return true when the text is a valid ISBN-10. Ignore hyphens. The final character may be X, representing 10. A valid ISBN has exactly 10 digits and a weighted sum divisible by 11, using weights 10 down to 1.',
    difficulty: 'Medium',
    functionName: 'validISBN10',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'boolean' },
    tags: ['Go', 'Strings', 'Validation'],
    examples: [
      { input: 'text = "0-306-40615-2"', output: 'true' },
      { input: 'text = "0-306-40615-3"', output: 'false' }
    ],
    constraints: ['0 <= text.length <= 100', 'Only digits, hyphens, and a final X or x are considered.'],
    hints: ['Collect the non-hyphen characters.', 'Require exactly 10.', 'Use 10 for a final X and reject X elsewhere.'],
    explanation: 'The ISBN-10 checksum is sum((10-i) * digit_i) modulo 11. Validation is a single pass after filtering hyphens.',
    starter: 'func validISBN10(text string) bool {\n    // Write your solution here.\n    return false\n}',
    solution: 'func validISBN10(text string) bool {\n    digits := make([]int, 0, 10)\n    for i := 0; i < len(text); i++ {\n        c := text[i]\n        if c == \'-\' {\n            continue\n        }\n        if c == \'X\' || c == \'x\' {\n            if i != len(text)-1 {\n                return false\n            }\n            digits = append(digits, 10)\n            continue\n        }\n        if c < \'0\' || c > \'9\' {\n            return false\n        }\n        digits = append(digits, int(c-\'0\'))\n    }\n    if len(digits) != 10 {\n        return false\n    }\n    sum := 0\n    for i, digit := range digits {\n        sum += (10 - i) * digit\n    }\n    return sum%11 == 0\n}',
    tests: [{ args: ['0-306-40615-2'], expected: true }, { args: ['0-306-40615-3'], expected: false }, { args: ['0306406152'], expected: true }, { args: ['123'], expected: false }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s1-score-bucket',
    title: 'Bucket a score',
    statement: 'Return "A" for scores 90 through 100, "B" for 80 through 89, "C" for 70 through 79, and "F" otherwise, including out-of-range values.',
    difficulty: 'Easy',
    functionName: 'scoreBucket',
    params: [{ name: 'score', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Go', 'Control flow', 'Switch'],
    examples: [
      { input: 'score = 95', output: '"A"' },
      { input: 'score = 69', output: '"F"' }
    ],
    constraints: ['-1,000,000 <= score <= 1,000,000'],
    hints: ['Check the upper bound first.', 'Use a switch with boolean cases.', 'Anything outside 70..100 is F.'],
    explanation: 'Ordered comparisons make the bucket boundaries explicit. The default catches invalid scores instead of silently assigning a grade.',
    starter: 'func scoreBucket(score int) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func scoreBucket(score int) string {\n    switch {\n    case score >= 90 && score <= 100:\n        return "A"\n    case score >= 80 && score <= 89:\n        return "B"\n    case score >= 70 && score <= 79:\n        return "C"\n    default:\n        return "F"\n    }\n}',
    tests: [{ args: [95], expected: 'A' }, { args: [80], expected: 'B' }, { args: [70], expected: 'C' }, { args: [69], expected: 'F' }, { args: [101], expected: 'F' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s1-binary-gap',
    title: 'Longest binary gap',
    statement: 'Return the length of the longest run of zeros between two 1 bits in the binary representation of a non-negative integer. Return 0 if there is no such run.',
    difficulty: 'Medium',
    functionName: 'binaryGap',
    params: [{ name: 'n', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Bits', 'Loops'],
    examples: [
      { input: 'n = 9', output: '2' },
      { input: 'n = 15', output: '0' }
    ],
    constraints: ['0 <= n <= 1,000,000,000'],
    hints: ['Track the previous position of a 1 bit.', 'Count zeros only after seeing the first 1.', 'Use n & 1 and n >>= 1.'],
    explanation: 'A single pass over the bits tracks the distance since the last 1. The maximum gap is updated when another 1 appears.',
    starter: 'func binaryGap(n int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func binaryGap(n int) int {\n    best := 0\n    last := -1\n    position := 0\n    for n > 0 {\n        if n&1 == 1 {\n            if last >= 0 && position-last-1 > best {\n                best = position - last - 1\n            }\n            last = position\n        }\n        n >>= 1\n        position++\n    }\n    return best\n}',
    tests: [{ args: [9], expected: 2 }, { args: [15], expected: 0 }, { args: [0], expected: 0 }, { args: [20], expected: 1 }]
  })
];
