import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'go',
    id: 'god-tag-name',
    title: 'Read a JSON tag name',
    statement: 'A struct tag is written as `json:"name"`. Return the value between the json quotes. Return an empty string when the tag is missing or malformed.',
    difficulty: 'Easy',
    functionName: 'tagName',
    params: [{ name: 'tag', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Reflection', 'Struct tags'],
    examples: [
      { input: 'tag = "json:\\"name\\""', output: '"name"' },
      { input: 'tag = "xml:\\"name\\""', output: '""' }
    ],
    constraints: ['0 <= tag.length <= 1000', 'Tags use double quotes.'],
    hints: ['Find the json: prefix.', 'Require a double quote after the colon.', 'Read until the closing quote.'],
    explanation: 'Struct tags are strings with a small key:"value" grammar. A tag reader validates the key and the quoted value instead of splitting on every colon.',
    starter: 'func tagName(tag string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func tagName(tag string) string {\n    const prefix = "json:\\""\n    if len(tag) < len(prefix) || tag[:len(prefix)] != prefix {\n        return ""\n    }\n    start := len(prefix)\n    for i := start; i < len(tag); i++ {\n        if tag[i] == \'"\' {\n            return tag[start:i]\n        }\n    }\n    return ""\n}',
    tests: [{ args: ['json:"name"'], expected: 'name' }, { args: ['xml:"name"'], expected: '' }, { args: ['json:""'], expected: '' }, { args: ['json:"id,omitempty"'], expected: 'id,omitempty' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-byte-sum',
    title: 'Sum bytes',
    statement: 'Return the sum of the byte values in the text. This models a checksum over a byte stream.',
    difficulty: 'Easy',
    functionName: 'byteSum',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Unsafe', 'Bytes'],
    examples: [
      { input: 'text = "AB"', output: '131' },
      { input: 'text = "é"', output: '364' }
    ],
    constraints: ['0 <= text.length <= 100000'],
    hints: ['Range over bytes, not runes.', 'Accumulate the byte values.', 'An empty string sums to 0.'],
    explanation: 'A byte sum is a simple checksum. Iterating bytes avoids decoding UTF-8 and is the right level for a binary protocol.',
    starter: 'func byteSum(text string) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func byteSum(text string) int {\n    total := 0\n    for i := 0; i < len(text); i++ {\n        total += int(text[i])\n    }\n    return total\n}',
    tests: [{ args: ['AB'], expected: 131 }, { args: ['é'], expected: 364 }, { args: [''], expected: 0 }, { args: ['a'], expected: 97 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-iterator-sum',
    title: 'Sum even-indexed values',
    statement: 'Return the sum of the values at even indexes (0, 2, 4, ...).',
    difficulty: 'Easy',
    functionName: 'iteratorSum',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Generics', 'Iterators'],
    examples: [
      { input: 'values = [1, 2, 3, 4]', output: '4' },
      { input: 'values = []', output: '0' }
    ],
    constraints: ['0 <= values.length <= 100000'],
    hints: ['Step by two.', 'Add values[i].', 'Stop before len(values).'],
    explanation: 'Index-based iteration is appropriate when the position is part of the traversal rule. A generic iterator could yield values, but this function needs indexes.',
    starter: 'func iteratorSum(values []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func iteratorSum(values []int) int {\n    total := 0\n    for i := 0; i < len(values); i += 2 {\n        total += values[i]\n    }\n    return total\n}',
    tests: [{ args: [[1, 2, 3, 4]], expected: 4 }, { args: [[]], expected: 0 }, { args: [[5]], expected: 5 }, { args: [[1, 2, 3]], expected: 4 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-dedupe-sorted',
    title: 'Dedupe a sorted slice in place',
    statement: 'Return a new slice with duplicate adjacent values removed. The input is sorted ascending.',
    difficulty: 'Easy',
    functionName: 'dedupeSorted',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Slices', 'Performance'],
    examples: [
      { input: 'values = [1, 1, 2, 3, 3]', output: '[1, 2, 3]' },
      { input: 'values = []', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 100000', 'Input is sorted ascending.'],
    hints: ['Compare each value with the last kept value.', 'Allocate at most len(values).', 'Append the first value separately or use a sentinel flag.'],
    explanation: 'Sorted input means duplicates are adjacent. A single pass and a write cursor remove them in O(n) time.',
    starter: 'func dedupeSorted(values []int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func dedupeSorted(values []int) []int {\n    result := make([]int, 0, len(values))\n    for i, value := range values {\n        if i == 0 || value != result[len(result)-1] {\n            result = append(result, value)\n        }\n    }\n    return result\n}',
    tests: [{ args: [[1, 1, 2, 3, 3]], expected: [1, 2, 3] }, { args: [[]], expected: [] }, { args: [[4]], expected: [4] }, { args: [[1, 2, 2, 2]], expected: [1, 2] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-constant-equal',
    title: 'Compare secrets',
    statement: 'Return true when the two strings are equal. This models a constant-time secret comparison; do not use early-exit string equality in a real secret check.',
    difficulty: 'Easy',
    functionName: 'constantEqual',
    params: [{ name: 'provided', type: 'string' }, { name: 'expected', type: 'string' }],
    returns: { type: 'boolean' },
    tags: ['Go', 'Security', 'Comparison'],
    examples: [
      { input: 'provided = "token", expected = "token"', output: 'true' },
      { input: 'provided = "token", expected = "other"', output: 'false' }
    ],
    constraints: ['0 <= provided.length, expected.length <= 10000'],
    hints: ['Compare lengths first.', 'Accumulate differences without returning early.', 'Return true only when the accumulated difference is zero.'],
    explanation: 'The result is the same as equality, but the comparison examines every byte. Timing is not visible to this judge; the shape is the lesson.',
    starter: 'func constantEqual(provided string, expected string) bool {\n    // Write your solution here.\n    return false\n}',
    solution: 'func constantEqual(provided string, expected string) bool {\n    if len(provided) != len(expected) {\n        return false\n    }\n    difference := 0\n    for i := 0; i < len(provided); i++ {\n        difference |= int(provided[i] ^ expected[i])\n    }\n    return difference == 0\n}',
    tests: [{ args: ['token', 'token'], expected: true }, { args: ['token', 'other'], expected: false }, { args: ['', ''], expected: true }, { args: ['a', 'ab'], expected: false }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-route-status',
    title: 'Map a route to a status',
    statement: 'Return 200 for "GET /users", 201 for "POST /users", 204 for "DELETE /users/1", and 404 for anything else.',
    difficulty: 'Easy',
    functionName: 'routeStatus',
    params: [{ name: 'route', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Capstone', 'HTTP'],
    examples: [
      { input: 'route = "GET /users"', output: '200' },
      { input: 'route = "POST /users"', output: '201' }
    ],
    constraints: ['0 <= route.length <= 1000'],
    hints: ['Use a switch on the exact route.', 'Return 404 in the default case.', 'Do not parse the path in this small function.'],
    explanation: 'A route table maps a request shape to a response status. The default is explicit, so a missing route cannot silently succeed.',
    starter: 'func routeStatus(route string) int {\n    // Write your solution here.\n    return 404\n}',
    solution: 'func routeStatus(route string) int {\n    switch route {\n    case "GET /users": return 200\n    case "POST /users": return 201\n    case "DELETE /users/1": return 204\n    default: return 404\n    }\n}',
    tests: [{ args: ['GET /users'], expected: 200 }, { args: ['POST /users'], expected: 201 }, { args: ['DELETE /users/1'], expected: 204 }, { args: ['PATCH /users/1'], expected: 404 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s6-safe-path',
    title: 'Join a path under a root',
    statement: 'Join root and name with a slash, then return "denied" if the result escapes root through .. or an absolute name. Return the joined path otherwise.',
    difficulty: 'Medium',
    functionName: 'safePath',
    params: [{ name: 'root', type: 'string' }, { name: 'name', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Security', 'Paths'],
    examples: [
      { input: 'root = "/srv/data", name = "reports/day.txt"', output: '"/srv/data/reports/day.txt"' },
      { input: 'root = "/srv/data", name = "../secret"', output: '"denied"' }
    ],
    constraints: ['0 <= root.length, name.length <= 1000', 'Paths use forward slashes.'],
    hints: ['Reject an absolute name.', 'Track depth while scanning segments.', 'A depth below zero means escape.'],
    explanation: 'Lexical path validation must account for every .. segment, not just the first. An absolute name ignores the root entirely.',
    starter: 'func safePath(root string, name string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func safePath(root string, name string) string {\n    if len(name) > 0 && name[0] == \'/\' {\n        return "denied"\n    }\n    depth := 0\n    start := 0\n    for i := 0; i <= len(name); i++ {\n        if i == len(name) || name[i] == \'/\' {\n            segment := name[start:i]\n            if segment == ".." {\n                depth--\n                if depth < 0 {\n                    return "denied"\n                }\n            } else if segment != "" && segment != "." {\n                depth++\n            }\n            start = i + 1\n        }\n    }\n    return root + "/" + name\n}',
    tests: [{ args: ['/srv/data', 'reports/day.txt'], expected: '/srv/data/reports/day.txt' }, { args: ['/srv/data', '../secret'], expected: 'denied' }, { args: ['/srv/data', '/etc/passwd'], expected: 'denied' }, { args: ['/srv/data', 'a/../b'], expected: '/srv/data/a/../b' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s6-retry-plan',
    title: 'Build a retry schedule',
    statement: 'Return the wait times for retries starting at 1 second and doubling, up to count entries, but never exceeding maxSeconds. Stop early when the next wait would exceed the cap.',
    difficulty: 'Medium',
    functionName: 'retryPlan',
    params: [{ name: 'count', type: 'integer' }, { name: 'maxSeconds', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Retries', 'Backoff'],
    examples: [
      { input: 'count = 4, maxSeconds = 5', output: '[1, 2, 4]' },
      { input: 'count = 0, maxSeconds = 10', output: '[]' }
    ],
    constraints: ['-1,000,000 <= count, maxSeconds <= 1,000,000'],
    hints: ['Return empty for non-positive inputs.', 'Double the wait each round.', 'Stop before adding a wait above the cap.'],
    explanation: 'A capped exponential backoff is a sequence with a stopping condition. The cap is a hard limit, not a clamp that repeats.',
    starter: 'func retryPlan(count int, maxSeconds int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func retryPlan(count int, maxSeconds int) []int {\n    result := []int{}\n    if count <= 0 || maxSeconds <= 0 {\n        return result\n    }\n    wait := 1\n    for i := 0; i < count; i++ {\n        if wait > maxSeconds {\n            break\n        }\n        result = append(result, wait)\n        wait *= 2\n    }\n    return result\n}',
    tests: [{ args: [4, 5], expected: [1, 2, 4] }, { args: [0, 10], expected: [] }, { args: [3, 10], expected: [1, 2, 4] }, { args: [5, 1], expected: [1] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s6-json-escape',
    title: 'Escape a JSON string body',
    statement: 'Escape backslash, double quote, newline, carriage return, and tab as \\\\, \\", \\n, \\r, and \\t. Leave other bytes unchanged. Do not add surrounding quotes.',
    difficulty: 'Medium',
    functionName: 'jsonEscape',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'JSON', 'Security'],
    examples: [
      { input: 'text = "a\\"b"', output: '"a\\\\\\"b"' },
      { input: 'text = "a\\nb"', output: '"a\\\\nb"' }
    ],
    constraints: ['0 <= text.length <= 100000'],
    hints: ['Map each special byte to two bytes.', 'Escape backslash before quote.', 'Copy ordinary bytes unchanged.'],
    explanation: 'JSON string escaping is contextual encoding. It prevents data from breaking the surrounding JSON syntax and is not a substitute for HTML escaping.',
    starter: 'func jsonEscape(text string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func jsonEscape(text string) string {\n    result := make([]byte, 0, len(text))\n    for i := 0; i < len(text); i++ {\n        switch text[i] {\n        case \'\\\\\': result = append(result, \'\\\\\', \'\\\\\')\n        case \'"\': result = append(result, \'\\\\\', \'"\')\n        case \'\\n\': result = append(result, \'\\\\\', \'n\')\n        case \'\\r\': result = append(result, \'\\\\\', \'r\')\n        case \'\\t\': result = append(result, \'\\\\\', \'t\')\n        default: result = append(result, text[i])\n        }\n    }\n    return string(result)\n}',
    tests: [{ args: ['a"b'], expected: 'a\\"b' }, { args: ['a\nb'], expected: 'a\\nb' }, { args: [''], expected: '' }, { args: ['a\\b'], expected: 'a\\\\b' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s6-shutdown-order',
    title: 'Reverse shutdown order',
    statement: 'Given resource names in acquisition order, return them in shutdown order separated by commas. Shutdown releases the most recently acquired resource first.',
    difficulty: 'Easy',
    functionName: 'shutdownOrder',
    params: [{ name: 'resources', type: 'string[]' }],
    returns: { type: 'string' },
    tags: ['Go', 'Shutdown', 'Composition'],
    examples: [
      { input: 'resources = ["db", "cache", "server"]', output: '"server,cache,db"' },
      { input: 'resources = []', output: '""' }
    ],
    constraints: ['0 <= resources.length <= 10000'],
    hints: ['Walk the slice backwards.', 'Join with commas without a trailing comma.', 'Empty input returns an empty string.'],
    explanation: 'Shutdown is the reverse of acquisition, like deferred calls. Releasing in reverse order preserves dependencies between resources.',
    starter: 'func shutdownOrder(resources []string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func shutdownOrder(resources []string) string {\n    result := ""\n    for i := len(resources) - 1; i >= 0; i-- {\n        if len(result) > 0 {\n            result += ","\n        }\n        result += resources[i]\n    }\n    return result\n}',
    tests: [{ args: [['db', 'cache', 'server']], expected: 'server,cache,db' }, { args: [[]], expected: '' }, { args: [['only']], expected: 'only' }, { args: [['a', 'b']], expected: 'b,a' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s6-token-bucket',
    title: 'Spend from a token bucket',
    statement: 'A bucket starts full with capacity tokens. Each of the costs is spent in order if enough tokens remain; otherwise that cost is skipped. Return the tokens left.',
    difficulty: 'Medium',
    functionName: 'tokenBucket',
    params: [{ name: 'capacity', type: 'integer' }, { name: 'costs', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Rate limiting', 'State'],
    examples: [
      { input: 'capacity = 5, costs = [2, 4, 1]', output: '2' },
      { input: 'capacity = 0, costs = [1]', output: '0' }
    ],
    constraints: ['-1,000,000 <= capacity <= 1,000,000', '0 <= costs.length <= 100000', 'Costs are non-negative.'],
    hints: ['Start with capacity tokens, minimum zero.', 'Spend only when cost <= remaining.', 'Skip costs that do not fit.'],
    explanation: 'A token bucket checks the balance before each spend. Skipping an unaffordable request leaves the balance unchanged, unlike a partial spend.',
    starter: 'func tokenBucket(capacity int, costs []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func tokenBucket(capacity int, costs []int) int {\n    if capacity < 0 {\n        capacity = 0\n    }\n    remaining := capacity\n    for _, cost := range costs {\n        if cost >= 0 && cost <= remaining {\n            remaining -= cost\n        }\n    }\n    return remaining\n}',
    tests: [{ args: [5, [2, 4, 1]], expected: 2 }, { args: [0, [1]], expected: 0 }, { args: [3, [1, 1, 1]], expected: 0 }, { args: [10, []], expected: 10 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s6-field-mask',
    title: 'Mask a secret field',
    statement: 'For a line of the form "key=value", return "key=***" when key is "token", "password", or "secret". Return the line unchanged otherwise.',
    difficulty: 'Easy',
    functionName: 'maskField',
    params: [{ name: 'line', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Go', 'Security', 'Redaction'],
    examples: [
      { input: 'line = "token=abc"', output: '"token=***"' },
      { input: 'line = "user=ada"', output: '"user=ada"' }
    ],
    constraints: ['0 <= line.length <= 10000'],
    hints: ['Find the first equals sign.', 'Compare the key exactly.', 'Replace only the value after the equals sign.'],
    explanation: 'Redaction belongs at the logging boundary. Matching the key, not a substring of the value, avoids masking innocent data.',
    starter: 'func maskField(line string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func maskField(line string) string {\n    index := -1\n    for i := 0; i < len(line); i++ {\n        if line[i] == \'=\' {\n            index = i\n            break\n        }\n    }\n    if index < 0 {\n        return line\n    }\n    key := line[:index]\n    if key == "token" || key == "password" || key == "secret" {\n        return key + "=***"\n    }\n    return line\n}',
    tests: [{ args: ['token=abc'], expected: 'token=***' }, { args: ['user=ada'], expected: 'user=ada' }, { args: ['password='], expected: 'password=***' }, { args: ['secret=1'], expected: 'secret=***' }]
  })
];
