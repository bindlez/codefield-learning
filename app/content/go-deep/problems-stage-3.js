import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'go',
    id: 'god-swap-ends',
    title: 'Swap the ends of a slice',
    statement: 'Return a new slice with the first and last values swapped. A slice with fewer than two values is returned unchanged as a new slice.',
    difficulty: 'Easy',
    functionName: 'swapEnds',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Pointers', 'Slices'],
    examples: [
      { input: 'values = [1, 2, 3]', output: '[3, 2, 1]' },
      { input: 'values = [7]', output: '[7]' }
    ],
    constraints: ['0 <= values.length <= 100000'],
    hints: ['Copy the input first.', 'Return the copy for short slices.', 'Swap indexes 0 and len-1.'],
    explanation: 'Copying separates the result from the caller’s backing array. The swap is a single assignment pair, not a pointer trick.',
    starter: 'func swapEnds(values []int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func swapEnds(values []int) []int {\n    result := make([]int, len(values))\n    copy(result, values)\n    if len(result) >= 2 {\n        result[0], result[len(result)-1] = result[len(result)-1], result[0]\n    }\n    return result\n}',
    tests: [{ args: [[1, 2, 3]], expected: [3, 2, 1] }, { args: [[7]], expected: [7] }, { args: [[]], expected: [] }, { args: [[1, 2]], expected: [2, 1] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-describe-embedded',
    title: 'Describe an embedded identity',
    statement: 'Return "name=<name> id=<id>" for the given values.',
    difficulty: 'Easy',
    functionName: 'describeEmbedded',
    params: [{ name: 'name', type: 'string' }, { name: 'id', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Go', 'Composition', 'Strings'],
    examples: [
      { input: 'name = "ada", id = 7', output: '"name=ada id=7"' },
      { input: 'name = "", id = 0', output: '"name= id=0"' }
    ],
    constraints: ['0 <= name.length <= 1000', '-1,000,000 <= id <= 1,000,000'],
    hints: ['Build the string in the required order.', 'Use strconv.Itoa or a small integer formatter.', 'Keep the space between the two fields.'],
    explanation: 'Promoted fields behave like fields of the outer struct. This problem fixes the presentation contract independently of the embedding mechanism.',
    starter: 'func describeEmbedded(name string, id int) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func describeEmbedded(name string, id int) string {\n    return "name=" + name + " id=" + itoa(id)\n}\n\nfunc itoa(n int) string {\n    if n == 0 {\n        return "0"\n    }\n    negative := n < 0\n    if negative {\n        n = -n\n    }\n    digits := ""\n    for n > 0 {\n        digits = string(byte(\'0\'+n%10)) + digits\n        n /= 10\n    }\n    if negative {\n        return "-" + digits\n    }\n    return digits\n}',
    tests: [{ args: ['ada', 7], expected: 'name=ada id=7' }, { args: ['', 0], expected: 'name= id=0' }, { args: ['x', -2], expected: 'name=x id=-2' }, { args: ['go', 42], expected: 'name=go id=42' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-classify-error',
    title: 'Classify a domain error',
    statement: 'Return "404" when the text contains "not found", "400" when it contains "invalid", "409" when it contains "conflict", and "500" otherwise. Check in that order.',
    difficulty: 'Easy',
    functionName: 'classifyError',
    params: [{ name: 'message', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Errors', 'Strings'],
    examples: [
      { input: 'message = "load user: not found"', output: '"404"' },
      { input: 'message = "invalid email"', output: '"400"' }
    ],
    constraints: ['0 <= message.length <= 10000'],
    hints: ['Use strings.Contains or a manual substring search.', 'The order matters if a message contains two categories.', 'Return 500 only after all checks fail.'],
    explanation: 'A classifier maps a category to a transport code. The fixed order is part of the contract; a message containing both “not found” and “invalid” maps to 404.',
    starter: 'func classifyError(message string) string {\n    // Write your solution here.\n    return "500"\n}',
    solution: 'func classifyError(message string) string {\n    if contains(message, "not found") {\n        return "404"\n    }\n    if contains(message, "invalid") {\n        return "400"\n    }\n    if contains(message, "conflict") {\n        return "409"\n    }\n    return "500"\n}\n\nfunc contains(text, part string) bool {\n    if len(part) == 0 { return true }\n    for i := 0; i+len(part) <= len(text); i++ {\n        match := true\n        for j := 0; j < len(part); j++ {\n            if text[i+j] != part[j] { match = false; break }\n        }\n        if match { return true }\n    }\n    return false\n}',
    tests: [{ args: ['load user: not found'], expected: '404' }, { args: ['invalid email'], expected: '400' }, { args: ['conflict: ada'], expected: '409' }, { args: ['boom'], expected: '500' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-pass-rate',
    title: 'Pass rate as a fraction',
    statement: 'Scores are integers. Return the fraction of scores that are at least 60, as a double between 0 and 1. Return 0 for an empty slice.',
    difficulty: 'Easy',
    functionName: 'passRate',
    params: [{ name: 'scores', type: 'integer[]' }],
    returns: { type: 'double' },
    tags: ['Go', 'Testing', 'Floats'],
    examples: [
      { input: 'scores = [50, 60, 90]', output: '0.6666666666666666' },
      { input: 'scores = []', output: '0' }
    ],
    constraints: ['0 <= scores.length <= 100000'],
    hints: ['Count passes in one loop.', 'Divide by float64(len(scores)).', 'Guard the empty slice before dividing.'],
    explanation: 'The pass rate is a ratio of counts. Converting only at the division avoids integer truncation.',
    starter: 'func passRate(scores []int) float64 {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func passRate(scores []int) float64 {\n    if len(scores) == 0 {\n        return 0\n    }\n    passed := 0\n    for _, score := range scores {\n        if score >= 60 {\n            passed++\n        }\n    }\n    return float64(passed) / float64(len(scores))\n}',
    tests: [{ args: [[50, 60, 90]], expected: 0.6666666666666666 }, { args: [[]], expected: 0 }, { args: [[60, 70]], expected: 1 }, { args: [[10, 20]], expected: 0 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-canonical-import',
    title: 'Canonicalize an import path',
    statement: 'Trim trailing slashes from the path and collapse repeated internal slashes to one. Preserve a leading slash if present.',
    difficulty: 'Easy',
    functionName: 'canonicalImport',
    params: [{ name: 'path', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Modules', 'Strings'],
    examples: [
      { input: 'path = "example.com//ledger//store/"', output: '"example.com/ledger/store"' },
      { input: 'path = "/internal//x"', output: '"/internal/x"' }
    ],
    constraints: ['0 <= path.length <= 10000'],
    hints: ['Walk the bytes once.', 'Keep at most one slash in a row.', 'Drop trailing slashes.'],
    explanation: 'A single pass with a previous-byte check produces a canonical path without allocating intermediate slices.',
    starter: 'func canonicalImport(path string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func canonicalImport(path string) string {\n    result := make([]byte, 0, len(path))\n    for i := 0; i < len(path); i++ {\n        c := path[i]\n        if c == \'/\' && len(result) > 0 && result[len(result)-1] == \'/\' {\n            continue\n        }\n        result = append(result, c)\n    }\n    for len(result) > 0 && result[len(result)-1] == \'/\' {\n        result = result[:len(result)-1]\n    }\n    return string(result)\n}',
    tests: [{ args: ['example.com//ledger//store/'], expected: 'example.com/ledger/store' }, { args: ['/internal//x'], expected: '/internal/x' }, { args: ['a/'], expected: 'a' }, { args: [''], expected: '' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-json-kind',
    title: 'Classify a JSON value by its first token',
    statement: 'Skip leading ASCII whitespace and return "object" for {, "array" for [, "string" for ", "boolean" for t or f, "null" for n, "number" for a digit or minus, and "invalid" otherwise.',
    difficulty: 'Easy',
    functionName: 'jsonKind',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'JSON', 'Parsing'],
    examples: [
      { input: 'text = "  {\"a\":1}"', output: '"object"' },
      { input: 'text = "true"', output: '"boolean"' }
    ],
    constraints: ['0 <= text.length <= 100000'],
    hints: ['Skip spaces, tabs, newlines, and carriage returns.', 'Inspect only the first non-space byte.', 'Return invalid for an empty or unrecognized start.'],
    explanation: 'The first token determines the JSON value kind. This is a lexer-level check, not full validation.',
    starter: 'func jsonKind(text string) string {\n    // Write your solution here.\n    return "invalid"\n}',
    solution: 'func jsonKind(text string) string {\n    i := 0\n    for i < len(text) && (text[i] == \' \' || text[i] == \'\\t\' || text[i] == \'\\n\' || text[i] == \'\\r\') {\n        i++\n    }\n    if i == len(text) {\n        return "invalid"\n    }\n    switch text[i] {\n    case \'{\': return "object"\n    case \'[\': return "array"\n    case \'"\': return "string"\n    case \'t\', \'f\': return "boolean"\n    case \'n\': return "null"\n    }\n    if text[i] == \'-\' || (text[i] >= \'0\' && text[i] <= \'9\') {\n        return "number"\n    }\n    return "invalid"\n}',
    tests: [{ args: ['  {"a":1}'], expected: 'object' }, { args: ['true'], expected: 'boolean' }, { args: [' -2.5'], expected: 'number' }, { args: ['null'], expected: 'null' }, { args: ['x'], expected: 'invalid' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s3-dedupe',
    title: 'Dedupe while preserving order',
    statement: 'Return a new slice containing the first occurrence of each value, in original order.',
    difficulty: 'Easy',
    functionName: 'dedupe',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Maps', 'Slices'],
    examples: [
      { input: 'values = [3, 1, 3, 2, 1]', output: '[3, 1, 2]' },
      { input: 'values = []', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 100000'],
    hints: ['Track seen values in a map.', 'Append only the first occurrence.', 'Allocate the result once.'],
    explanation: 'A set plus the original scan preserves first-occurrence order, which a map iteration cannot guarantee.',
    starter: 'func dedupe(values []int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func dedupe(values []int) []int {\n    seen := make(map[int]bool, len(values))\n    result := make([]int, 0, len(values))\n    for _, value := range values {\n        if !seen[value] {\n            seen[value] = true\n            result = append(result, value)\n        }\n    }\n    return result\n}',
    tests: [{ args: [[3, 1, 3, 2, 1]], expected: [3, 1, 2] }, { args: [[]], expected: [] }, { args: [[1, 1, 1]], expected: [1] }, { args: [[1, 2, 3]], expected: [1, 2, 3] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s3-quote',
    title: 'Quote a string with escapes',
    statement: 'Wrap the text in double quotes and escape backslashes and double quotes with a backslash. Leave other bytes unchanged.',
    difficulty: 'Medium',
    functionName: 'quoteText',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Strings', 'Escaping'],
    examples: [
      { input: 'text = "a\\"b"', output: '"\\"a\\\\\\"b\\""' },
      { input: 'text = "go"', output: '"\\"go\\""' }
    ],
    constraints: ['0 <= text.length <= 100000'],
    hints: ['Start with a quote byte.', 'Escape backslash before quote so the output is deterministic.', 'End with a quote byte.'],
    explanation: 'Escaping is a sink-specific encoding. This quoted form is suitable for a JSON-like string, not for HTML or SQL.',
    starter: 'func quoteText(text string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func quoteText(text string) string {\n    result := make([]byte, 0, len(text)+2)\n    result = append(result, \'"\')\n    for i := 0; i < len(text); i++ {\n        if text[i] == \'\\\\\' || text[i] == \'"\' {\n            result = append(result, \'\\\\\')\n        }\n        result = append(result, text[i])\n    }\n    result = append(result, \'"\')\n    return string(result)\n}',
    tests: [{ args: ['a"b'], expected: '"a\\"b"' }, { args: ['go'], expected: '"go"' }, { args: [''], expected: '""' }, { args: ['a\\b'], expected: '"a\\\\b"' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s3-semver-compare',
    title: 'Compare two semantic versions',
    statement: 'Compare versions of the form MAJOR.MINOR.PATCH using integer components. Return -1 if left < right, 0 if equal, and 1 if left > right. Ignore a leading v.',
    difficulty: 'Medium',
    functionName: 'semverCompare',
    params: [{ name: 'left', type: 'string' }, { name: 'right', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Modules', 'Parsing'],
    examples: [
      { input: 'left = "v1.2.3", right = "1.10.0"', output: '-1' },
      { input: 'left = "2.0.0", right = "2.0.0"', output: '0' }
    ],
    constraints: ['Each component fits in an integer.', 'Inputs have exactly three numeric components.'],
    hints: ['Strip a leading v.', 'Parse the first three dot-separated numbers.', 'Compare major, then minor, then patch.'],
    explanation: 'Semantic versions compare numerically per component, not lexicographically; 1.10.0 is newer than 1.2.3.',
    starter: 'func semverCompare(left string, right string) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func semverCompare(left string, right string) int {\n    a := parseVersion(left)\n    b := parseVersion(right)\n    for i := 0; i < 3; i++ {\n        if a[i] < b[i] { return -1 }\n        if a[i] > b[i] { return 1 }\n    }\n    return 0\n}\n\nfunc parseVersion(text string) [3]int {\n    if len(text) > 0 && (text[0] == \'v\' || text[0] == \'V\') {\n        text = text[1:]\n    }\n    parts := [3]int{}\n    index := 0\n    number := 0\n    for i := 0; i < len(text) && index < 3; i++ {\n        if text[i] == \'.\' {\n            parts[index] = number\n            index++\n            number = 0\n        } else if text[i] >= \'0\' && text[i] <= \'9\' {\n            number = number*10 + int(text[i]-\'0\')\n        }\n    }\n    if index < 3 {\n        parts[index] = number\n    }\n    return parts\n}',
    tests: [{ args: ['v1.2.3', '1.10.0'], expected: -1 }, { args: ['2.0.0', '2.0.0'], expected: 0 }, { args: ['1.2.10', '1.2.9'], expected: 1 }, { args: ['0.1.0', '0.0.9'], expected: 1 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s3-error-code',
    title: 'Extract an error code',
    statement: 'An error starts with E followed by digits, such as E404. Return the numeric code, or -1 if the format is invalid or the number does not fit in an integer.',
    difficulty: 'Medium',
    functionName: 'errorCode',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Errors', 'Parsing'],
    examples: [
      { input: 'text = "E404"', output: '404' },
      { input: 'text = "404"', output: '-1' }
    ],
    constraints: ['0 <= text.length <= 100', 'Return -1 on overflow.'],
    hints: ['Require a leading E.', 'Require at least one digit after it.', 'Check overflow before multiplying.'],
    explanation: 'A code parser validates the prefix, the digit run, and the numeric range. Returning -1 makes failure explicit without an error type.',
    starter: 'func errorCode(text string) int {\n    // Write your solution here.\n    return -1\n}',
    solution: 'func errorCode(text string) int {\n    if len(text) < 2 || text[0] != \'E\' {\n        return -1\n    }\n    value := 0\n    for i := 1; i < len(text); i++ {\n        if text[i] < \'0\' || text[i] > \'9\' {\n            return -1\n        }\n        digit := int(text[i]-\'0\')\n        if value > (1000000000-digit)/10 {\n            return -1\n        }\n        value = value*10 + digit\n    }\n    return value\n}',
    tests: [{ args: ['E404'], expected: 404 }, { args: ['404'], expected: -1 }, { args: ['E'], expected: -1 }, { args: ['E12x'], expected: -1 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s3-validate-field',
    title: 'Validate a required field',
    statement: 'Return "ok" when the trimmed name is non-empty and at most 20 bytes. Return "missing" for an empty trimmed name, and "too long" otherwise.',
    difficulty: 'Easy',
    functionName: 'validateField',
    params: [{ name: 'name', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Validation', 'Strings'],
    examples: [
      { input: 'name = "  ada "', output: '"ok"' },
      { input: 'name = "   "', output: '"missing"' }
    ],
    constraints: ['0 <= name.length <= 1000'],
    hints: ['Trim ASCII spaces and tabs.', 'Check empty before length.', 'Compare the trimmed length with 20.'],
    explanation: 'Validation trims presentation whitespace before applying the required and length rules, so the policy is consistent across callers.',
    starter: 'func validateField(name string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func validateField(name string) string {\n    start, end := 0, len(name)\n    for start < end && (name[start] == \' \' || name[start] == \'\\t\') { start++ }\n    for end > start && (name[end-1] == \' \' || name[end-1] == \'\\t\') { end-- }\n    trimmed := name[start:end]\n    if len(trimmed) == 0 {\n        return "missing"\n    }\n    if len(trimmed) > 20 {\n        return "too long"\n    }\n    return "ok"\n}',
    tests: [{ args: ['  ada '], expected: 'ok' }, { args: ['   '], expected: 'missing' }, { args: ['abcdefghijklmnopqrstu'], expected: 'too long' }, { args: ['go'], expected: 'ok' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s3-merge-intervals',
    title: 'Merge overlapping intervals',
    statement: 'Intervals are [start, end] with start <= end, given in ascending start order. Merge every overlapping or touching interval and return the merged list.',
    difficulty: 'Hard',
    functionName: 'mergeIntervals',
    params: [{ name: 'intervals', type: 'integer[][]' }],
    returns: { type: 'integer[][]' },
    tags: ['Go', 'Slices', 'Intervals'],
    examples: [
      { input: 'intervals = [[1, 3], [2, 6], [8, 10]]', output: '[[1, 6], [8, 10]]' },
      { input: 'intervals = []', output: '[]' }
    ],
    constraints: ['0 <= intervals.length <= 100000', 'Each interval has exactly two values.', 'Input is sorted by start.'],
    hints: ['Start with the first interval.', 'If the next start <= current end, extend the end.', 'Otherwise append the current interval and start a new one.'],
    explanation: 'Because the input is sorted, one pass suffices. Touching intervals merge when the next start equals the current end.',
    starter: 'func mergeIntervals(intervals [][]int) [][]int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func mergeIntervals(intervals [][]int) [][]int {\n    result := [][]int{}\n    if len(intervals) == 0 {\n        return result\n    }\n    current := []int{intervals[0][0], intervals[0][1]}\n    for i := 1; i < len(intervals); i++ {\n        next := intervals[i]\n        if next[0] <= current[1] {\n            if next[1] > current[1] {\n                current[1] = next[1]\n            }\n        } else {\n            result = append(result, current)\n            current = []int{next[0], next[1]}\n        }\n    }\n    result = append(result, current)\n    return result\n}',
    tests: [{ args: [[[1, 3], [2, 6], [8, 10]]], expected: [[1, 6], [8, 10]] }, { args: [[]], expected: [] }, { args: [[[1, 2], [2, 3]]], expected: [[1, 3]] }, { args: [[[1, 2], [5, 6]]], expected: [[1, 2], [5, 6]] }]
  })
];
