import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'go',
    id: 'god-compact-zeros',
    title: 'Compact zeros in place',
    statement: 'Return a new slice with every zero removed and the non-zero values in their original order. The result must not share its backing array with the input.',
    difficulty: 'Easy',
    functionName: 'compactZeros',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Slices', 'Filtering'],
    examples: [
      { input: 'values = [0, 3, 0, 5]', output: '[3, 5]' },
      { input: 'values = [0, 0]', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 100000'],
    hints: ['Allocate a result with capacity len(values).', 'Append only non-zero values.', 'Do not return values[:0] or reuse the input.'],
    explanation: 'Allocating a fresh result guarantees independence. Appending non-zero values preserves order in one pass.',
    starter: 'func compactZeros(values []int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func compactZeros(values []int) []int {\n    result := make([]int, 0, len(values))\n    for _, value := range values {\n        if value != 0 {\n            result = append(result, value)\n        }\n    }\n    return result\n}',
    tests: [{ args: [[0, 3, 0, 5]], expected: [3, 5] }, { args: [[0, 0]], expected: [] }, { args: [[1, 2, 3]], expected: [1, 2, 3] }, { args: [[]], expected: [] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-first-unique',
    title: 'First unique value',
    statement: 'Return the first value that appears exactly once in the slice. Return -1 if every value repeats or the slice is empty.',
    difficulty: 'Medium',
    functionName: 'firstUnique',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Maps', 'Counting'],
    examples: [
      { input: 'values = [4, 5, 4, 6]', output: '5' },
      { input: 'values = [2, 2]', output: '-1' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1,000,000,000 <= values[i] <= 1,000,000,000'],
    hints: ['Count each value in a map.', 'Scan the slice again in order.', 'Return the first value whose count is one.'],
    explanation: 'Two passes separate counting from ordering. A map provides O(1) average counts, and the second scan preserves the original order.',
    starter: 'func firstUnique(values []int) int {\n    // Write your solution here.\n    return -1\n}',
    solution: 'func firstUnique(values []int) int {\n    counts := make(map[int]int, len(values))\n    for _, value := range values {\n        counts[value]++\n    }\n    for _, value := range values {\n        if counts[value] == 1 {\n            return value\n        }\n    }\n    return -1\n}',
    tests: [{ args: [[4, 5, 4, 6]], expected: 5 }, { args: [[2, 2]], expected: -1 }, { args: [[]], expected: -1 }, { args: [[7, 7, 8, 9, 8]], expected: 9 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-rune-length',
    title: 'Count runes, not bytes',
    statement: 'Return the number of Unicode code points in the text. Invalid UTF-8 bytes count as one rune each, matching Go range behavior.',
    difficulty: 'Easy',
    functionName: 'runeLength',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Strings', 'Unicode'],
    examples: [
      { input: 'text = "gö"', output: '2' },
      { input: 'text = "go"', output: '2' }
    ],
    constraints: ['0 <= text.length <= 100000'],
    hints: ['Range over the string.', 'Each iteration yields one rune, including the replacement rune for an invalid byte.', 'Count the iterations.'],
    explanation: 'A range over a string decodes UTF-8 and yields one rune per code point; len would count bytes.',
    starter: 'func runeLength(text string) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func runeLength(text string) int {\n    count := 0\n    for range text {\n        count++\n    }\n    return count\n}',
    tests: [{ args: ['gö'], expected: 2 }, { args: ['go'], expected: 2 }, { args: [''], expected: 0 }, { args: ['éé'], expected: 2 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-rect-area',
    title: 'Rectangle area with a valid zero',
    statement: 'Return width times height when both are non-negative. Return 0 if either dimension is negative.',
    difficulty: 'Easy',
    functionName: 'rectArea',
    params: [{ name: 'width', type: 'integer' }, { name: 'height', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Structs', 'Methods'],
    examples: [
      { input: 'width = 3, height = 4', output: '12' },
      { input: 'width = -1, height = 4', output: '0' }
    ],
    constraints: ['-1,000,000 <= width, height <= 1,000,000'],
    hints: ['Validate both dimensions.', 'Zero is valid and produces zero area.', 'Multiply only after the check.'],
    explanation: 'A rectangle with a zero side has zero area; a negative side is invalid. The function keeps those cases distinct.',
    starter: 'func rectArea(width int, height int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func rectArea(width int, height int) int {\n    if width < 0 || height < 0 {\n        return 0\n    }\n    return width * height\n}',
    tests: [{ args: [3, 4], expected: 12 }, { args: [-1, 4], expected: 0 }, { args: [0, 9], expected: 0 }, { args: [5, 5], expected: 25 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-shape-area',
    title: 'Area from a shape descriptor',
    statement: 'Return the area for "rect W H", "square S", or "circle R". Use W*H, S*S, and 3*R*R respectively. Return 0 for an unknown shape or malformed input.',
    difficulty: 'Medium',
    functionName: 'shapeArea',
    params: [{ name: 'shape', type: 'string' }, { name: 'a', type: 'integer' }, { name: 'b', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Interfaces', 'Parsing'],
    examples: [
      { input: 'shape = "rect", a = 3, b = 4', output: '12' },
      { input: 'shape = "circle", a = 2, b = 0', output: '12' }
    ],
    constraints: ['0 <= a, b <= 10000', 'Shapes are lowercase.'],
    hints: ['Use a switch on the shape name.', 'Rectangle uses both dimensions; square and circle use a.', 'Reject negative dimensions.'],
    explanation: 'A switch over the shape name keeps the area formula next to the variant. The unused b is ignored for square and circle, which is part of the descriptor contract.',
    starter: 'func shapeArea(shape string, a int, b int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func shapeArea(shape string, a int, b int) int {\n    if a < 0 || b < 0 {\n        return 0\n    }\n    switch shape {\n    case "rect":\n        return a * b\n    case "square":\n        return a * a\n    case "circle":\n        return 3 * a * a\n    default:\n        return 0\n    }\n}',
    tests: [{ args: ['rect', 3, 4], expected: 12 }, { args: ['square', 5, 0], expected: 25 }, { args: ['circle', 2, 0], expected: 12 }, { args: ['triangle', 3, 4], expected: 0 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-max-of',
    title: 'Maximum of a slice',
    statement: 'Return the largest value in the slice, or 0 when the slice is empty.',
    difficulty: 'Easy',
    functionName: 'maxOf',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Generics', 'Slices'],
    examples: [
      { input: 'values = [3, 9, 4]', output: '9' },
      { input: 'values = []', output: '0' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1,000,000,000 <= values[i] <= 1,000,000,000'],
    hints: ['Return 0 for an empty slice.', 'Start with the first element.', 'Update only when a larger value appears.'],
    explanation: 'Starting with the first element handles all-negative slices correctly. A zero sentinel would fail when every value is negative.',
    starter: 'func maxOf(values []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func maxOf(values []int) int {\n    if len(values) == 0 {\n        return 0\n    }\n    best := values[0]\n    for _, value := range values[1:] {\n        if value > best {\n            best = value\n        }\n    }\n    return best\n}',
    tests: [{ args: [[3, 9, 4]], expected: 9 }, { args: [[]], expected: 0 }, { args: [[-5, -2, -9]], expected: -2 }, { args: [[7]], expected: 7 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s2-pair-sum',
    title: 'First pair with a target sum',
    statement: 'Return the indices of the first pair of distinct elements whose sum equals target, in increasing index order. Return an empty slice if no pair exists.',
    difficulty: 'Medium',
    functionName: 'pairSum',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'target', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Maps', 'Two pointers'],
    examples: [
      { input: 'values = [2, 7, 11, 15], target = 9', output: '[0, 1]' },
      { input: 'values = [1, 2], target = 9', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 100000', 'Elements may repeat.'],
    hints: ['Store the index of each value seen so far.', 'For each value, look for target-value.', 'The first pair in scan order is the answer.'],
    explanation: 'A map from value to index gives O(n) expected time. Checking before inserting avoids pairing an element with itself.',
    starter: 'func pairSum(values []int, target int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func pairSum(values []int, target int) []int {\n    seen := make(map[int]int, len(values))\n    for i, value := range values {\n        if j, ok := seen[target-value]; ok {\n            return []int{j, i}\n        }\n        if _, ok := seen[value]; !ok {\n            seen[value] = i\n        }\n    }\n    return []int{}\n}',
    tests: [{ args: [[2, 7, 11, 15], 9], expected: [0, 1] }, { args: [[1, 2], 9], expected: [] }, { args: [[3, 3], 6], expected: [0, 1] }, { args: [[1, 5, 1, 5], 6], expected: [0, 1] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s2-matrix-diagonal',
    title: 'Sum both diagonals',
    statement: 'Return the sum of the main diagonal and the anti-diagonal of a square matrix. The center element of an odd-sized matrix is counted once. Return 0 for an empty matrix.',
    difficulty: 'Medium',
    functionName: 'diagonalSum',
    params: [{ name: 'matrix', type: 'integer[][]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Slices', 'Matrices'],
    examples: [
      { input: 'matrix = [[1, 2], [3, 4]]', output: '10' },
      { input: 'matrix = [[5]]', output: '5' }
    ],
    constraints: ['0 <= matrix.length <= 1000', 'Every row has the same length as the matrix.'],
    hints: ['The main diagonal is matrix[i][i].', 'The anti-diagonal is matrix[i][n-1-i].', 'Skip the center a second time when n is odd.'],
    explanation: 'An index loop visits both diagonals at once. The center is the only cell where the indices coincide, so it is counted once.',
    starter: 'func diagonalSum(matrix [][]int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func diagonalSum(matrix [][]int) int {\n    n := len(matrix)\n    total := 0\n    for i := 0; i < n; i++ {\n        total += matrix[i][i]\n        if i != n-1-i {\n            total += matrix[i][n-1-i]\n        }\n    }\n    return total\n}',
    tests: [{ args: [[[1, 2], [3, 4]]], expected: 10 }, { args: [[[5]]], expected: 5 }, { args: [[]], expected: 0 }, { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: 25 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s2-caesar',
    title: 'Caesar shift ASCII letters',
    statement: 'Shift each ASCII letter by k positions, wrapping within its case. Leave every other character unchanged. A negative k shifts left.',
    difficulty: 'Medium',
    functionName: 'caesar',
    params: [{ name: 'text', type: 'string' }, { name: 'k', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Go', 'Strings', 'Bytes'],
    examples: [
      { input: 'text = "Az", k = 1', output: '"Ba"' },
      { input: 'text = "abc", k = -1', output: '"zab"' }
    ],
    constraints: ['0 <= text.length <= 100000', '-1,000,000 <= k <= 1,000,000'],
    hints: ['Normalize k modulo 26, including negatives.', 'Handle uppercase and lowercase separately.', 'Copy non-letters unchanged.'],
    explanation: 'A Caesar shift is modular arithmetic over a 26-letter alphabet. Normalizing the shift once keeps the per-character math simple.',
    starter: 'func caesar(text string, k int) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func caesar(text string, k int) string {\n    shift := k % 26\n    if shift < 0 {\n        shift += 26\n    }\n    result := make([]byte, len(text))\n    for i := 0; i < len(text); i++ {\n        c := text[i]\n        switch {\n        case c >= \'a\' && c <= \'z\':\n            result[i] = byte(\'a\' + (int(c-\'a\')+shift)%26)\n        case c >= \'A\' && c <= \'Z\':\n            result[i] = byte(\'A\' + (int(c-\'A\')+shift)%26)\n        default:\n            result[i] = c\n        }\n    }\n    return string(result)\n}',
    tests: [{ args: ['Az', 1], expected: 'Ba' }, { args: ['abc', -1], expected: 'zab' }, { args: ['a b!', 2], expected: 'c d!' }, { args: ['xyz', 3], expected: 'abc' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s2-mode',
    title: 'Mode with a deterministic tie-break',
    statement: 'Return the most frequent value. If several values tie, return the smallest one. Return 0 for an empty slice.',
    difficulty: 'Medium',
    functionName: 'mode',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Maps', 'Ties'],
    examples: [
      { input: 'values = [3, 1, 3, 2, 2]', output: '2' },
      { input: 'values = [5, 4]', output: '4' }
    ],
    constraints: ['0 <= values.length <= 100000'],
    hints: ['Count frequencies first.', 'Track the best count and the best value.', 'On a tie, prefer the smaller value.'],
    explanation: 'The tie-break is a second comparison, not a property of map iteration. A deterministic rule makes the result stable.',
    starter: 'func mode(values []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func mode(values []int) int {\n    if len(values) == 0 {\n        return 0\n    }\n    counts := make(map[int]int, len(values))\n    for _, value := range values {\n        counts[value]++\n    }\n    bestValue := values[0]\n    bestCount := counts[bestValue]\n    for value, count := range counts {\n        if count > bestCount || (count == bestCount && value < bestValue) {\n            bestCount = count\n            bestValue = value\n        }\n    }\n    return bestValue\n}',
    tests: [{ args: [[3, 1, 3, 2, 2]], expected: 2 }, { args: [[5, 4]], expected: 4 }, { args: [[7]], expected: 7 }, { args: [[2, 2, 1, 1, 0]], expected: 1 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s2-chunk',
    title: 'Chunk a slice',
    statement: 'Split the values into consecutive chunks of at most size elements. The final chunk may be shorter. Return an empty slice when size is not positive or values is empty.',
    difficulty: 'Medium',
    functionName: 'chunk',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'size', type: 'integer' }],
    returns: { type: 'integer[][]' },
    tags: ['Go', 'Slices', 'Nested slices'],
    examples: [
      { input: 'values = [1, 2, 3, 4, 5], size = 2', output: '[[1, 2], [3, 4], [5]]' },
      { input: 'values = [], size = 2', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1,000,000 <= size <= 1,000,000'],
    hints: ['Return early for size <= 0.', 'Use a loop that advances by size.', 'Clamp the end index to len(values).'],
    explanation: 'Each chunk is a slice of the original values. The result is a slice of headers, so the chunks share the input backing array.',
    starter: 'func chunk(values []int, size int) [][]int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func chunk(values []int, size int) [][]int {\n    result := [][]int{}\n    if size <= 0 {\n        return result\n    }\n    for start := 0; start < len(values); start += size {\n        end := start + size\n        if end > len(values) {\n            end = len(values)\n        }\n        result = append(result, values[start:end])\n    }\n    return result\n}',
    tests: [{ args: [[1, 2, 3, 4, 5], 2], expected: [[1, 2], [3, 4], [5]] }, { args: [[], 2], expected: [] }, { args: [[1, 2, 3], 5], expected: [[1, 2, 3]] }, { args: [[1, 2], 0], expected: [] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s2-compress',
    title: 'Run-length compress text',
    statement: 'Compress runs of the same byte into the byte followed by its run length, for example "aab" becomes "a2b1". Always include the count.',
    difficulty: 'Medium',
    functionName: 'compress',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Strings', 'Runs'],
    examples: [
      { input: 'text = "aab"', output: '"a2b1"' },
      { input: 'text = ""', output: '""' }
    ],
    constraints: ['0 <= text.length <= 100000', 'Text is ASCII for this problem.'],
    hints: ['Track the current byte and its count.', 'Flush when the byte changes.', 'Flush the final run after the loop.'],
    explanation: 'A run-length encoder needs one pending run and a flush operation. The count is decimal text, so a run longer than 9 produces multiple digits.',
    starter: 'func compress(text string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func compress(text string) string {\n    if len(text) == 0 {\n        return ""\n    }\n    result := make([]byte, 0, len(text)*2)\n    current := text[0]\n    count := 1\n    flush := func() {\n        result = append(result, current)\n        digits := ""\n        n := count\n        for n > 0 {\n            digits = string(byte(\'0\'+n%10)) + digits\n            n /= 10\n        }\n        result = append(result, digits...)\n    }\n    for i := 1; i < len(text); i++ {\n        if text[i] == current {\n            count++\n        } else {\n            flush()\n            current = text[i]\n            count = 1\n        }\n    }\n    flush()\n    return string(result)\n}',
    tests: [{ args: ['aab'], expected: 'a2b1' }, { args: [''], expected: '' }, { args: ['aaa'], expected: 'a3' }, { args: ['ab'], expected: 'a1b1' }]
  })
];
