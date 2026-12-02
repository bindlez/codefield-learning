import { defineContentPack } from '../content-sdk.js';
import {
  authoredProblem,
  callout,
  checkpoint,
  markup,
  prose,
  quiz,
  snippet
} from './building-blocks.js';

const language = 'go';

const problems = [
  authoredProblem({
    language,
    id: 'go-temperature',
    title: 'Celsius to Fahrenheit',
    statement: 'Return the Fahrenheit temperature for an integer Celsius reading. Use the exact formula C * 9 / 5 + 32.',
    difficulty: 'Easy',
    functionName: 'celsiusToFahrenheit',
    params: [{ name: 'celsius', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Numbers', 'Functions'],
    examples: [
      { input: 'celsius = 0', output: '32' },
      { input: 'celsius = 100', output: '212' }
    ],
    hints: ['Keep the arithmetic in integers; the formula divides after multiplying.'],
    starter: 'func celsiusToFahrenheit(celsius int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func celsiusToFahrenheit(celsius int) int {\n    return celsius*9/5 + 32\n}',
    tests: [
      { args: [0], expected: 32 },
      { args: [100], expected: 212 },
      { args: [-40], expected: -40 },
      { args: [37], expected: 98 }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-safe-divide',
    title: 'Safe divide',
    statement: 'Divide a by b as floats. Return 0 when b is zero instead of producing infinity.',
    difficulty: 'Easy',
    functionName: 'safeDivide',
    params: [{ name: 'a', type: 'double' }, { name: 'b', type: 'double' }],
    returns: { type: 'double' },
    tags: ['Errors', 'Numbers'],
    examples: [
      { input: 'a = 10.0, b = 4.0', output: '2.5' },
      { input: 'a = 9.0, b = 0.0', output: '0' }
    ],
    hints: ['Check b before dividing.', 'A zero float is a valid value, not an error automatically.'],
    starter: 'func safeDivide(a, b float64) float64 {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func safeDivide(a, b float64) float64 {\n    if b == 0 {\n        return 0\n    }\n    return a / b\n}',
    tests: [
      { args: [10.0, 4.0], expected: 2.5 },
      { args: [9.0, 3.0], expected: 3.0 },
      { args: [1.0, 0.0], expected: 0.0 },
      { args: [-7.5, 2.5], expected: -3.0 }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-running-sum',
    title: 'Running sum',
    statement: 'Return a new slice containing the running total after each value. The input is not modified.',
    difficulty: 'Easy',
    functionName: 'runningSum',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Slices', 'Loops'],
    examples: [
      { input: 'values = [1, 2, 3]', output: '[1, 3, 6]' },
      { input: 'values = [4, -2, 1]', output: '[4, 2, 3]' }
    ],
    hints: ['Allocate the result once with make, then append the current total at each index.'],
    starter: 'func runningSum(values []int) []int {\n    result := make([]int, 0, len(values))\n    // Write your solution here.\n    return result\n}',
    solution: 'func runningSum(values []int) []int {\n    result := make([]int, 0, len(values))\n    total := 0\n    for _, value := range values {\n        total += value\n        result = append(result, total)\n    }\n    return result\n}',
    tests: [
      { args: [[1, 2, 3]], expected: [1, 3, 6] },
      { args: [[4, -2, 1]], expected: [4, 2, 3] },
      { args: [[]], expected: [] },
      { args: [[7]], expected: [7] }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-rectangle-area',
    title: 'Rectangle area',
    statement: 'Return the area of a rectangle with the given width and height.',
    difficulty: 'Easy',
    functionName: 'rectangleArea',
    params: [{ name: 'width', type: 'integer' }, { name: 'height', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Structs', 'Methods'],
    examples: [
      { input: 'width = 3, height = 4', output: '12' },
      { input: 'width = 0, height = 9', output: '0' }
    ],
    hints: ['The calculation is small; the lesson is how a method can carry the same behavior.'],
    starter: 'func rectangleArea(width, height int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func rectangleArea(width, height int) int {\n    return width * height\n}',
    tests: [
      { args: [3, 4], expected: 12 },
      { args: [0, 9], expected: 0 },
      { args: [5, 5], expected: 25 }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-label-score',
    title: 'Label a score',
    statement: 'Return "pass" for scores of 70 or more, "borderline" for scores from 50 through 69, and "fail" below 50.',
    difficulty: 'Easy',
    functionName: 'labelScore',
    params: [{ name: 'score', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Interfaces', 'Conditionals'],
    examples: [
      { input: 'score = 82', output: '"pass"' },
      { input: 'score = 50', output: '"borderline"' }
    ],
    hints: ['Order the conditions from highest to lowest, or use a switch with boolean cases.'],
    starter: 'func labelScore(score int) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func labelScore(score int) string {\n    switch {\n    case score >= 70:\n        return "pass"\n    case score >= 50:\n        return "borderline"\n    default:\n        return "fail"\n    }\n}',
    tests: [
      { args: [82], expected: 'pass' },
      { args: [70], expected: 'pass' },
      { args: [50], expected: 'borderline' },
      { args: [49], expected: 'fail' }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-title-case',
    title: 'Title case',
    statement: 'Return a title-cased version of the text: trim repeated whitespace, lowercase the remaining letters, and uppercase the first letter of every word. Treat ASCII letters and spaces only.',
    difficulty: 'Medium',
    functionName: 'titleCase',
    params: [{ name: 'text', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Strings', 'Unicode'],
    examples: [
      { input: 'text = "the RAILS way"', output: '"The Rails Way"' },
      { input: 'text = "  hello   world "', output: '"Hello World"' }
    ],
    hints: ['Track whether you are at the start of a word.', 'Collapse every run of whitespace to one space.'],
    starter: 'func titleCase(text string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func titleCase(text string) string {\n    out := make([]byte, 0, len(text))\n    atStart := true\n    pendingSpace := false\n    for i := 0; i < len(text); i++ {\n        c := text[i]\n        if c == 32 || c == 9 || c == 10 {\n            pendingSpace = true\n            atStart = true\n            continue\n        }\n        if pendingSpace && len(out) > 0 {\n            out = append(out, 32)\n        }\n        pendingSpace = false\n        if c >= 65 && c <= 90 {\n            c += 32\n        }\n        if atStart && c >= 97 && c <= 122 {\n            c -= 32\n        }\n        out = append(out, c)\n        atStart = false\n    }\n    return string(out)\n}',
    tests: [
      { args: ['the RAILS way'], expected: 'The Rails Way' },
      { args: ['  hello   world '], expected: 'Hello World' },
      { args: [''], expected: '' },
      { args: ['go'], expected: 'Go' }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-max-value',
    title: 'Maximum value',
    statement: 'Return the largest value in a non-empty slice of integers.',
    difficulty: 'Easy',
    functionName: 'maxValue',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Generics', 'Slices'],
    examples: [
      { input: 'values = [3, 9, 4]', output: '9' },
      { input: 'values = [-5, -2, -9]', output: '-2' }
    ],
    hints: ['Start with the first value and compare every remaining value.'],
    starter: 'func maxValue(values []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func maxValue(values []int) int {\n    best := values[0]\n    for _, value := range values[1:] {\n        if value > best {\n            best = value\n        }\n    }\n    return best\n}',
    tests: [
      { args: [[3, 9, 4]], expected: 9 },
      { args: [[-5, -2, -9]], expected: -2 },
      { args: [[12]], expected: 12 }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-normalize-handle',
    title: 'Normalize a handle',
    statement: 'Turn text into a lowercase handle. Keep letters and digits, replace every run of other characters with one hyphen, and remove leading or trailing hyphens.',
    difficulty: 'Medium',
    functionName: 'normalizeHandle',
    params: [{ name: 'handle', type: 'string' }],
    returns: { type: 'string' },
    tags: ['Strings', 'Testing'],
    examples: [
      { input: 'handle = "  Ada Lovelace "', output: '"ada-lovelace"' },
      { input: 'handle = "Go_1.24"', output: '"go-1-24"' }
    ],
    hints: ['Delay a hyphen until you know another allowed character follows it.'],
    starter: 'func normalizeHandle(handle string) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func normalizeHandle(handle string) string {\n    out := make([]byte, 0, len(handle))\n    pendingHyphen := false\n    for i := 0; i < len(handle); i++ {\n        c := handle[i]\n        if c >= 65 && c <= 90 {\n            c += 32\n        }\n        if (c >= 97 && c <= 122) || (c >= 48 && c <= 57) {\n            if pendingHyphen && len(out) > 0 {\n                out = append(out, 45)\n            }\n            out = append(out, c)\n            pendingHyphen = false\n        } else {\n            pendingHyphen = true\n        }\n    }\n    return string(out)\n}',
    tests: [
      { args: ['  Ada Lovelace '], expected: 'ada-lovelace' },
      { args: ['Go_1.24'], expected: 'go-1-24' },
      { args: ['---'], expected: '' },
      { args: ['Already-Ready'], expected: 'already-ready' }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-sum-values',
    title: 'Sum values',
    statement: 'Return the sum of all values in the slice. An empty slice has sum zero.',
    difficulty: 'Easy',
    functionName: 'sumValues',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Channels', 'Loops'],
    examples: [
      { input: 'values = [1, 2, 3, 4]', output: '10' },
      { input: 'values = []', output: '0' }
    ],
    hints: ['Reduce the slice into one accumulator.', 'A worker pool should send each partial sum to one collector.'],
    starter: 'func sumValues(values []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func sumValues(values []int) int {\n    total := 0\n    for _, value := range values {\n        total += value\n    }\n    return total\n}',
    tests: [
      { args: [[1, 2, 3, 4]], expected: 10 },
      { args: [[]], expected: 0 },
      { args: [[-2, 5, -1]], expected: 2 }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-count-positive',
    title: 'Count positive values',
    statement: 'Return how many values are greater than zero. The input may contain zero and negative numbers.',
    difficulty: 'Easy',
    functionName: 'countPositive',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Sync', 'Slices'],
    examples: [
      { input: 'values = [3, -1, 0, 8]', output: '2' },
      { input: 'values = []', output: '0' }
    ],
    hints: ['Increment the count only when the comparison is true.', 'This pure helper is safe to share between workers.'],
    starter: 'func countPositive(values []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func countPositive(values []int) int {\n    count := 0\n    for _, value := range values {\n        if value > 0 {\n            count++\n        }\n    }\n    return count\n}',
    tests: [
      { args: [[3, -1, 0, 8]], expected: 2 },
      { args: [[]], expected: 0 },
      { args: [[-4, -2]], expected: 0 },
      { args: [[1, 2, 3]], expected: 3 }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-parse-port',
    title: 'Parse a port',
    statement: 'Parse a decimal port string. Return -1 when the text contains a non-digit, is empty, or is outside the range 1 through 65535.',
    difficulty: 'Medium',
    functionName: 'parsePort',
    params: [{ name: 'value', type: 'string' }],
    returns: { type: 'integer' },
    tags: ['HTTP', 'Validation'],
    examples: [
      { input: 'value = "8080"', output: '8080' },
      { input: 'value = "80x"', output: '-1' }
    ],
    hints: ['Walk one byte at a time and accumulate port = port*10 + digit.', 'Reject values before or after the allowed range.'],
    starter: 'func parsePort(value string) int {\n    // Write your solution here.\n    return -1\n}',
    solution: 'func parsePort(value string) int {\n    if value == "" {\n        return -1\n    }\n    port := 0\n    for i := 0; i < len(value); i++ {\n        c := value[i]\n        if c < 48 || c > 57 {\n            return -1\n        }\n        port = port*10 + int(c-48)\n        if port > 65535 {\n            return -1\n        }\n    }\n    if port < 1 {\n        return -1\n    }\n    return port\n}',
    tests: [
      { args: ['8080'], expected: 8080 },
      { args: ['1'], expected: 1 },
      { args: ['65535'], expected: 65535 },
      { args: ['0'], expected: -1 },
      { args: ['80x'], expected: -1 }
    ]
  }),

  authoredProblem({
    language,
    id: 'go-count-errors',
    title: 'Count error lines',
    statement: 'Return how many log lines start with the exact prefix "ERROR". The prefix must be followed by a space or be the whole line.',
    difficulty: 'Medium',
    functionName: 'countErrors',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['CLI', 'Strings'],
    examples: [
      { input: 'lines = ["INFO ready", "ERROR disk full", "ERROR"]', output: '2' },
      { input: 'lines = ["WARN busy", "ERRORS are not errors"]', output: '0' }
    ],
    hints: ['Check the prefix first, then require the next byte to be absent or a space.'],
    starter: 'func countErrors(lines []string) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func countErrors(lines []string) int {\n    count := 0\n    for _, line := range lines {\n        if len(line) < 5 || line[:5] != "ERROR" {\n            continue\n        }\n        if len(line) == 5 || line[5] == 32 {\n            count++\n        }\n    }\n    return count\n}',
    tests: [
      { args: [['INFO ready', 'ERROR disk full', 'ERROR']], expected: 2 },
      { args: [['WARN busy', 'ERRORS are not errors']], expected: 0 },
      { args: [['ERROR']], expected: 1 },
      { args: [[]], expected: 0 }
    ]
  })
];

const tutorials = [
  {
    id: 'go-values',
    title: 'A program is a package with a purpose',
    summary: 'Read a Go program from package declaration to formatted output, then use variables, constants, and zero values deliberately.',
    language,
    level: 'beginner',
    minutes: 10,
    tags: ['Go', 'Packages', 'Values'],
    objectives: [
      'Explain the roles of package, import, and main.',
      'Choose between var, short declaration, and const.',
      'Predict the zero value of a type.',
      'Print typed values without guessing their formatting.'
    ],
    sections: [
      prose('A Go program starts with a package declaration. Executable programs use `package main` and expose exactly one `func main` as the entry point. Imports name the packages the file uses; code that is written but not used is a compile error, not a warning.'),
      snippet(language, `package main

import "fmt"

func main() {
    const name = "Gopher"
    var year int = 2009
    score := 9.5
    ready := true

    fmt.Println(name, year, score, ready)
}`, 'A complete program. Run it, then change one value and predict the output before running again.'),
      callout('Zero values are real values', 'An uninitialized int is 0, a string is empty, a bool is false, and a nil slice, map, or pointer has no underlying value yet. Zero values are why Go often avoids constructors for simple data.'),
      prose('Use `const` for a value that must not change, `var` when you need an explicit type or package-level declaration, and `:=` inside a function when the compiler can infer the type. `fmt.Println` inserts spaces between operands and a newline at the end.'),
      quiz('What does this program print?\n\nvar count int\nfmt.Println(count)', ['0', 'nil', 'an empty string', 'It does not compile'], 0, 'Numeric variables start at zero. nil applies to pointers, slices, maps, channels, functions, and interfaces.'),
      markup('<p><strong>Primary sources.</strong> This path follows <a href="https://go.dev/tour/">A Tour of Go</a>, <a href="https://go.dev/doc/effective_go">Effective Go</a>, and the <a href="https://pkg.go.dev/">Go package documentation</a>. Examples are original; the official docs are the authority on behaviour.</p>'),
    ],
    checkpoint: checkpoint(language,
      'Print the name and version separated by one space: Gopher 1.24.',
      'package main\n\nimport "fmt"\n\nfunc main() {\n    name := "Gopher"\n    version := 1.24\n    // Print both values.\n    _ = name\n    _ = version\n    fmt.Println("Replace this line.")\n}',
      'Gopher 1.24',
      ['fmt.Println accepts multiple values and adds spaces between them.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    name := "Gopher"\n    version := 1.24\n    fmt.Println(name, version)\n}'),
    problem: 'go-temperature'
  },
  {
    id: 'go-functions-errors',
    title: 'Functions that tell the truth',
    summary: 'Design small functions with multiple return values, return errors explicitly, and use defer to keep cleanup close to acquisition.',
    language,
    level: 'beginner',
    minutes: 12,
    tags: ['Go', 'Functions', 'Errors'],
    objectives: [
      'Write a function with a named return type.',
      'Return a result and an error separately.',
      'Use defer for cleanup without hiding failure.',
      'Recognize when an error should be returned instead of panicked.'
    ],
    sections: [
      prose('A Go function states each argument type and each result type. Multiple results let a function return both the useful value and the reason it could not produce one. Callers are expected to check the error before using the value; ignoring it is a decision, not an accident.'),
      snippet(language, `package main

import (
    "errors"
    "fmt"
)

func divide(a, b float64) (float64, error) {
    if b == 0 {
        return 0, errors.New("cannot divide by zero")
    }
    return a / b, nil
}

func main() {
    value, err := divide(10, 4)
    fmt.Printf("%.2f %v\\n", value, err)
}`, 'The caller can handle the failure without inspecting a magic sentinel value.'),
      callout('defer is a stack', 'Deferred calls run when the surrounding function returns, last in first out. They are ideal for closing files, unlocking mutexes, and cancelling contexts, but they do not swallow an error unless you forget to return it.'),
      prose('Use `errors.Is` when you need to ask whether an error wraps a known sentinel, and `fmt.Errorf` with `%w` when you want to add context while preserving that identity. Do not use `panic` for ordinary user input; reserve it for programmer bugs and impossible states.'),
      quiz('A function returns (int, error). What should a caller do before using the int?', ['Ignore the error if the int looks plausible', 'Check the error first', 'Convert the error to a string and print it', 'Call the function twice'], 1, 'The value is only trustworthy when the error is nil. Check first, then use the result.'),
    ],
    checkpoint: checkpoint(language,
      'Print the result of half(5) and whether the error is nil: 2.5 true.',
      'package main\n\nimport "fmt"\n\nfunc half(value float64) (float64, error) {\n    if value < 0 {\n        return 0, fmt.Errorf("negative value")\n    }\n    return value / 2, nil\n}\n\nfunc main() {\n    // Call half(5) and print the value and err == nil.\n}',
      '2.5 true',
      ['Use two results from half.', 'fmt.Println(value, err == nil).'],
      'package main\n\nimport "fmt"\n\nfunc half(value float64) (float64, error) {\n    if value < 0 {\n        return 0, fmt.Errorf("negative value")\n    }\n    return value / 2, nil\n}\n\nfunc main() {\n    value, err := half(5)\n    fmt.Println(value, err == nil)\n}'),
    problem: 'go-safe-divide'
  },
  {
    id: 'go-slices-maps',
    title: 'Slices, maps, and the shape of data',
    summary: 'Build dynamic sequences with slices, use maps for lookup and counting, and understand when a zero value is safe to use.',
    language,
    level: 'beginner',
    minutes: 13,
    tags: ['Go', 'Slices', 'Maps'],
    objectives: [
      'Append to a slice and explain capacity growth.',
      'Use range correctly for values and indices.',
      'Store and update counts in a map.',
      'Distinguish a nil map from an empty map.'
    ],
    sections: [
      prose('An array has a fixed length that is part of its type. A slice is a small descriptor with a pointer, a length, and a capacity. Passing a slice does not copy its backing array, so two slices can share storage. Append may reuse that storage or allocate a larger array.'),
      snippet(language, `package main

import "fmt"

func main() {
    values := []int{1, 2, 3}
    doubled := make([]int, 0, len(values))
    for _, value := range values {
        doubled = append(doubled, value*2)
    }

    counts := map[string]int{"a": 2}
    counts["b"]++

    fmt.Println(doubled)
    fmt.Println("a=", counts["a"], "b=", counts["b"])
}`, 'Slices hold ordered work; maps hold keyed facts. Run it and change the input slice.'),
      callout('Nil maps are read-only', 'Reading from a nil map returns the value type\'s zero value. Writing to one panics. Use make or a literal before assigning. A nil slice, by contrast, can be appended to and ranges as empty.'),
      prose('The `range` form gives you the index and a copy of each value for a slice. If you need to mutate an element, use the index. For maps, range order is deliberately unspecified; sort the keys when output order matters.'),
      quiz('What is the length of values after append reaches its capacity?', ['It stays at capacity', 'It grows by one; append reallocates or doubles capacity as needed', 'It becomes zero', 'It must be set manually'], 1, 'Length always reflects the number of visible elements. Capacity may grow to make future appends cheaper.'),
    ],
    checkpoint: checkpoint(language,
      'Print [2 4 6] and then a= 2.',
      'package main\n\nimport "fmt"\n\nfunc main() {\n    values := []int{1, 2, 3}\n    doubled := make([]int, 0, len(values))\n    // Append twice each value.\n    _ = doubled\n    counts := map[string]int{"a": 2}\n    // Print the slice and the count for a.\n    _ = counts\n    fmt.Println("Replace this line.")\n}',
      '[2 4 6]\na= 2',
      ['Use value*2 inside the loop.', 'fmt.Println(doubled) and fmt.Println("a=", counts["a"]).'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    values := []int{1, 2, 3}\n    doubled := make([]int, 0, len(values))\n    for _, value := range values {\n        doubled = append(doubled, value*2)\n    }\n    counts := map[string]int{"a": 2}\n    fmt.Println(doubled)\n    fmt.Println("a=", counts["a"])\n}'),
    problem: 'go-running-sum'
  },
  {
    id: 'go-structs-interfaces',
    title: 'Structs, methods, and interfaces',
    summary: 'Model a concept with a struct, attach behavior with methods, and let interfaces describe what a caller actually needs.',
    language,
    level: 'beginner',
    minutes: 13,
    tags: ['Go', 'Structs', 'Interfaces'],
    objectives: [
      'Define a struct with exported and unexported fields.',
      'Choose a value or pointer receiver.',
      'Use a small interface at the consumer boundary.',
      'Explain why Go interfaces are satisfied implicitly.'
    ],
    sections: [
      prose('A struct groups data. Methods attach behavior to a named type. There is no class hierarchy: an interface lists behavior, and any type with those methods satisfies it automatically. Keep interfaces small; one or two methods are often enough.'),
      snippet(language, `package main

import "fmt"

type Rectangle struct {
    Width  int
    Height int
}

func (r Rectangle) Area() int {
    return r.Width * r.Height
}

type Shape interface {
    Area() int
}

func main() {
    var shape Shape = Rectangle{Width: 3, Height: 4}
    fmt.Println(shape.Area())
}`, 'The interface is satisfied by the method set; no implements declaration is needed.'),
      callout('Receiver choice', 'Use a value receiver when the method only reads the value and copies are cheap. Use a pointer receiver when the method mutates the value or when a large struct should not be copied on every call.'),
      prose('Exported identifiers start with an uppercase letter. Start with unexported fields and add an exported accessor only when a caller truly needs it. An interface belongs near the code that consumes it, not next to every concrete implementation.'),
      quiz('Does Rectangle need to declare that it implements Shape?', ['Yes, with an implements clause', 'No; having an Area() int method is enough', 'Only when Rectangle is used as a pointer', 'Only if Shape has more than one method'], 1, 'Go checks method sets structurally. The compiler verifies the assignment, but there is no declaration.'),
    ],
    checkpoint: checkpoint(language,
      'Print the area 12.',
      'package main\n\nimport "fmt"\n\ntype Rectangle struct {\n    Width int\n    Height int\n}\n\n// Add an Area method.\nfunc (r Rectangle) Area() int {\n    return 0\n}\n\nfunc main() {\n    rectangle := Rectangle{Width: 3, Height: 4}\n    fmt.Println(rectangle.Area())\n}',
      '12',
      ['Use a value receiver: func (r Rectangle) Area() int.', 'Return r.Width * r.Height.'],
      'package main\n\nimport "fmt"\n\ntype Rectangle struct {\n    Width int\n    Height int\n}\n\nfunc (r Rectangle) Area() int {\n    return r.Width * r.Height\n}\n\nfunc main() {\n    rectangle := Rectangle{Width: 3, Height: 4}\n    fmt.Println(rectangle.Area())\n}'),
    problem: 'go-rectangle-area'
  },
  {
    id: 'go-pointers',
    title: 'Pointers, interfaces, and type switches',
    summary: 'Understand what a pointer copies, how interfaces store a type and a value, and how a type switch recovers the concrete value safely.',
    language,
    level: 'intermediate',
    minutes: 13,
    tags: ['Go', 'Pointers', 'Interfaces'],
    objectives: [
      'Choose a pointer when mutation or copying matters.',
      'Explain why an interface can hold a nil pointer yet not be nil.',
      'Use a type switch to branch on dynamic type.',
      'Avoid dereferencing a nil pointer.'
    ],
    sections: [
      prose('A pointer stores an address. Passing a pointer to a function lets the function mutate the same value; passing a struct copies it. `&T` creates a pointer, `*p` reads or writes through it, and Go will automatically take the address when calling a pointer-receiver method on an addressable value.'),
      snippet(language, `package main

import "fmt"

type Counter struct {
    Value int
}

func (c *Counter) Add() {
    c.Value++
}

func describe(value any) string {
    switch value.(type) {
    case int:
        return "integer"
    case string:
        return "text"
    default:
        return "other"
    }
}

func main() {
    counter := &Counter{}
    counter.Add()
    fmt.Println(counter.Value, describe(3), describe("go"))
}`, 'A pointer receiver changes the original value. A type switch chooses a branch from the dynamic type.'),
      callout('Typed nil is still an interface value', 'If you assign a nil *T to an interface, the interface has a type and is therefore not equal to nil. Return an untyped nil or document the behavior when a function promises an interface result.'),
      prose('Use `any` when a function genuinely accepts unrelated types. Do not use it to avoid designing a small interface. After a type switch, the variable in the matched case has the concrete type, which removes the need for an unchecked assertion.'),
      quiz('What does a type switch inspect?', ['The static type of the variable', 'The dynamic type stored inside an interface', 'The size of the value', 'Whether the value is exported'], 1, 'An interface value carries a dynamic type and value. A type switch branches on that dynamic type.'),
    ],
    checkpoint: checkpoint(language,
      'Print the labels for 42 and "go": integer, then text.',
      'package main\n\nimport "fmt"\n\nfunc describe(value any) string {\n    // Use a type switch.\n    return "other"\n}\n\nfunc main() {\n    fmt.Println(describe(42))\n    fmt.Println(describe("go"))\n}',
      'integer\ntext',
      ['Switch on value.(type).', 'Return "integer" and "text" for those cases.'],
      'package main\n\nimport "fmt"\n\nfunc describe(value any) string {\n    switch value.(type) {\n    case int:\n        return "integer"\n    case string:\n        return "text"\n    default:\n        return "other"\n    }\n}\n\nfunc main() {\n    fmt.Println(describe(42))\n    fmt.Println(describe("go"))\n}'),
    problem: 'go-label-score'
  },
  {
    id: 'go-strings-runes',
    title: 'Strings, runes, and text that survives',
    summary: 'Work with UTF-8 text without confusing bytes, runes, and characters, and build strings efficiently with strings.Builder.',
    language,
    level: 'intermediate',
    minutes: 12,
    tags: ['Go', 'Strings', 'Unicode'],
    objectives: [
      'Distinguish a byte index from a rune index.',
      'Iterate over runes with range.',
      'Use strings.Builder for repeated concatenation.',
      'Normalize text before comparing or displaying it.'
    ],
    sections: [
      prose('A Go string is an immutable sequence of bytes, conventionally UTF-8. Indexing a string gives you a byte, not a character. Ranging over a string decodes UTF-8 and yields byte offsets plus runes. That distinction matters as soon as text contains an accent, an emoji, or a non-Latin script.'),
      snippet(language, `package main

import (
    "fmt"
    "strings"
    "unicode"
)

func initial(text string) string {
    for _, r := range text {
        if unicode.IsLetter(r) {
            return strings.ToUpper(string(r))
        }
    }
    return "?"
}

func main() {
    fmt.Println(len("é"), len([]rune("é")))
    fmt.Println(initial("émile"), initial("  ada"))
}`, 'The first line prints the UTF-8 byte length and the rune count. The initial helper walks complete runes.'),
      callout('Do not index a rune by byte', 'If you need the third character of a Unicode string, convert to []rune or range with an index counter. Byte slicing is appropriate only for ASCII protocols or when you are deliberately working on the encoded bytes.'),
      prose('Repeated `+=` on a string allocates a new string each time. `strings.Builder` keeps a growable buffer and is the idiomatic choice inside a loop. Normalize case with `strings.ToLower` or `strings.ToUpper` before comparing user-facing identifiers when case should not matter.'),
      quiz('What does ranging over a string yield?', ['Only byte indexes', 'Byte offsets and runes', 'Characters as separate strings', 'A copy of the string for each word'], 1, 'Range decodes UTF-8 and returns the starting byte index plus the rune at that position.'),
    ],
    checkpoint: checkpoint(language,
      'Print the title-cased phrase: Hello, 世界.',
      'package main\n\nimport "fmt"\n\nfunc main() {\n    text := "hello, 世界"\n    runes := []rune(text)\n    fmt.Println(string(runes))\n}',
      'Hello, 世界',
      ['Convert the string to []rune before changing the first letter.', 'Use unicode.ToUpper on the first rune, then string(runes).'],
      'package main\n\nimport (\n    "fmt"\n    "unicode"\n)\n\nfunc main() {\n    text := "hello, 世界"\n    runes := []rune(text)\n    runes[0] = unicode.ToUpper(runes[0])\n    fmt.Println(string(runes))\n}'),
    problem: 'go-title-case'
  },
  {
    id: 'go-generics',
    title: 'Generics without magic',
    summary: 'Write type-parameterized functions with clear constraints, then recognize when a concrete type is the simpler design.',
    language,
    level: 'intermediate',
    minutes: 12,
    tags: ['Go', 'Generics', 'Types'],
    objectives: [
      'Declare a generic function with a type parameter.',
      'Use a union constraint for ordered numeric types.',
      'Explain the difference between ~T and T.',
      'Decide when generics reduce duplication.'
    ],
    sections: [
      prose('Generics let one implementation work over a family of types while the compiler still checks operations. Use them when the algorithm is genuinely independent of the concrete type and you would otherwise copy the same code for several types. A concrete function is easier to read when there is only one caller type.'),
      snippet(language, `package main

import "fmt"

func Max[T ~int | ~float64](values []T) T {
    best := values[0]
    for _, value := range values[1:] {
        if value > best {
            best = value
        }
    }
    return best
}

func main() {
    fmt.Println(Max([]int{3, 9, 4}))
    fmt.Println(Max([]float64{1.5, 2.5}))
}`, 'The constraint lists the operations the function needs. The compiler generates the necessary type-specific code.'),
      callout('~T includes named types', 'A constraint of `~int` admits int and any type whose underlying type is int, such as `type Count int`. A constraint of `int` would exclude Count. Choose the narrowest set that makes sense.'),
      prose('Type inference usually removes explicit type arguments at the call site. Keep generic helper functions small and let concrete domain types carry the names that explain the program. Generic containers are useful, but a plain slice or map is still the right answer most of the time.'),
      quiz('Why use ~int instead of int in a constraint?', ['It makes the function run faster', 'It also accepts named types whose underlying type is int', 'It allows strings', 'It removes the need for a type parameter'], 1, 'The tilde includes named types with the same underlying type.'),
    ],
    checkpoint: checkpoint(language,
      'Print the larger value: 9.',
      'package main\n\nimport "fmt"\n\nfunc Max[T ~int | ~float64](values []T) T {\n    // Return the largest value.\n    return values[0]\n}\n\nfunc main() {\n    fmt.Println(Max([]int{3, 9, 4}))\n}',
      '9',
      ['Start with values[0].', 'Compare each value from values[1:] with best.'],
      'package main\n\nimport "fmt"\n\nfunc Max[T ~int | ~float64](values []T) T {\n    best := values[0]\n    for _, value := range values[1:] {\n        if value > best {\n            best = value\n        }\n    }\n    return best\n}\n\nfunc main() {\n    fmt.Println(Max([]int{3, 9, 4}))\n}'),
    problem: 'go-max-value'
  },
  {
    id: 'go-testing',
    title: 'Tests are examples with consequences',
    summary: 'Turn a table of cases into repeatable tests, use t.Run for readable failures, and keep production code testable through small pure functions.',
    language,
    level: 'intermediate',
    minutes: 13,
    tags: ['Go', 'Testing', 'Quality'],
    objectives: [
      'Write a table-driven test.',
      'Use t.Run to name cases.',
      'Separate a pure rule from I/O and HTTP.',
      'Interpret a failing test without guessing.'
    ],
    sections: [
      prose('A test is executable evidence. In Go, tests live in `_test.go` files in the same package. Table-driven tests keep one behavior and several inputs together, and `t.Run` turns each row into a named subtest so a failure tells you which case broke.'),
      snippet(language, `package main

import "fmt"

func half(value int) int {
    return value / 2
}

func main() {
    cases := []struct {
        name string
        in   int
        want int
    }{
        {"even", 8, 4},
        {"odd", 9, 4},
        {"zero", 0, 0},
    }

    passed := 0
    for _, tc := range cases {
        if got := half(tc.in); got == tc.want {
            passed++
        } else {
            fmt.Println(tc.name, "got", got, "want", tc.want)
        }
    }
    fmt.Printf("%d/%d\\n", passed, len(cases))
}`, 'This is the shape of a table test in a runnable program. The real Go test uses t.Run and t.Fatalf.'),
      snippet(language, `package main

// In a _test.go file, the same table looks like this:
// func TestHalf(t *testing.T) {
//     for _, tc := range cases {
//         t.Run(tc.name, func(t *testing.T) {
//             if got := half(tc.in); got != tc.want {
//                 t.Fatalf("half(%d) = %d, want %d", tc.in, got, tc.want)
//             }
//         })
//     }
// }
//
// Run it with: go test ./...
func main() {}`, 'A real test file needs no main. This editor example keeps the program complete while showing the test body.', { runnable: false, label: 'go test' }),
      callout('Test behavior, not implementation', 'Prefer inputs and outputs that a caller can observe. If a test has to know a private helper was called, it may be coupled to the wrong boundary. Extract pure rules so they can be tested without a server, file system, or clock.'),
      prose('Run `go test ./...` for all packages and `go test -run TestName ./pkg` for one test. Use `t.Helper()` in assertion helpers so failure locations point at the caller. Benchmarks use `testing.B` and are useful only after correctness is established.'),
      quiz('What is the main benefit of t.Run in a table test?', ['It makes tests run in parallel automatically', 'It gives each case a name in failure output', 'It removes the need for assertions', 'It compiles production code faster'], 1, 'Named subtests make failures easier to locate and can be selected individually.'),
    ],
    checkpoint: checkpoint(language,
      'Print the number of passing table cases: 3/3.',
      'package main\n\nimport "fmt"\n\nfunc half(value int) int {\n    return value / 2\n}\n\nfunc main() {\n    cases := []struct {\n        in   int\n        want int\n    }{\n        {8, 4},\n        {9, 4},\n        {0, 0},\n    }\n    passed := 0\n    // Count cases where half(tc.in) == tc.want.\n    _ = cases\n    _ = passed\n    fmt.Println("Replace this line.")\n}',
      '3/3',
      ['Loop over cases.', 'Increment passed for each matching result.'],
      'package main\n\nimport "fmt"\n\nfunc half(value int) int {\n    return value / 2\n}\n\nfunc main() {\n    cases := []struct {\n        in   int\n        want int\n    }{\n        {8, 4},\n        {9, 4},\n        {0, 0},\n    }\n    passed := 0\n    for _, tc := range cases {\n        if half(tc.in) == tc.want {\n            passed++\n        }\n    }\n    fmt.Printf("%d/%d\\n", passed, len(cases))\n}'),
    problem: 'go-normalize-handle'
  },
  {
    id: 'go-goroutines',
    title: 'Goroutines and channels without leaks',
    summary: 'Start concurrent work, collect results through channels, and close or cancel every path so a program can finish cleanly.',
    language,
    level: 'advanced',
    minutes: 15,
    tags: ['Go', 'Concurrency', 'Channels'],
    objectives: [
      'Start a goroutine and wait for it safely.',
      'Use an unbuffered channel for handoff.',
      'Close a channel only from the sender.',
      'Recognize a goroutine that can never exit.'
    ],
    sections: [
      prose('A goroutine is a lightweight function running concurrently with the rest of the program. Channels carry typed values between goroutines and also synchronize them. The hard part is not starting work; it is proving that every goroutine has a path to completion.'),
      snippet(language, `package main

import (
    "fmt"
    "sync"
)

func sum(values []int, result chan<- int, group *sync.WaitGroup) {
    defer group.Done()
    total := 0
    for _, value := range values {
        total += value
    }
    result <- total
}

func main() {
    result := make(chan int)
    var group sync.WaitGroup
    group.Add(2)
    go sum([]int{1, 2}, result, &group)
    go sum([]int{3, 4}, result, &group)
    go func() {
        group.Wait()
        close(result)
    }()

    total := 0
    for value := range result {
        total += value
    }
    fmt.Println(total)
}`, 'Only the goroutine that waits for all senders closes the channel. The receiver ranges until close.'),
      callout('Close is a signal, not cleanup', 'Close a channel to tell receivers that no more values are coming. Only the sender should close it. Never send on a closed channel. A buffer can smooth bursty work, but it does not fix a missing exit path.'),
      prose('`sync.WaitGroup` counts outstanding workers. Call `Add` before starting the goroutine and `Done` exactly once, usually with defer. A common pattern is a worker pool: a jobs channel, several workers, and a results channel drained by one collector.'),
      quiz('Who should close a channel?', ['Any receiver that is finished', 'Only the sender, when no more sends will happen', 'The garbage collector', 'Every goroutine that reads from it'], 1, 'The sender owns the close because it knows when the final value has been sent.'),
    ],
    checkpoint: checkpoint(language,
      'Use two goroutines to sum 1+2 and 3+4, then print the total: 10.',
      'package main\n\nimport "fmt"\n\nfunc main() {\n    values := []int{1, 2, 3, 4}\n    // Split, sum concurrently, and print the total.\n    _ = values\n    fmt.Println("Replace this line.")\n}',
      '10',
      ['Start two goroutines, one for each half.', 'Send each partial sum on a channel and add both results.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    values := []int{1, 2, 3, 4}\n    parts := make(chan int, 2)\n    for _, half := range [][]int{values[:2], values[2:]} {\n        go func(items []int) {\n            total := 0\n            for _, value := range items {\n                total += value\n            }\n            parts <- total\n        }(half)\n    }\n    fmt.Println(<-parts + <-parts)\n}'),
    problem: 'go-sum-values'
  },
  {
    id: 'go-context-sync',
    title: 'Context, cancellation, and shared state',
    summary: 'Give concurrent work a deadline, cancel it explicitly, and protect shared mutable state with a mutex or atomic operation.',
    language,
    level: 'advanced',
    minutes: 15,
    tags: ['Go', 'Context', 'Synchronization'],
    objectives: [
      'Pass context.Context through a blocking operation.',
      'Cancel work and release resources with defer cancel.',
      'Protect a shared counter with sync.Mutex.',
      'Know when atomic operations are appropriate.'
    ],
    sections: [
      prose('A context carries cancellation, a deadline, and request-scoped values. It should be the first parameter of a function that does blocking work. Contexts flow down the call graph; a child cannot cancel its parent, but a parent can cancel every child.'),
      snippet(language, `package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    cancel()
    <-ctx.Done()
    fmt.Println(ctx.Err())
}`, 'Cancellation is cooperative: the receiver must select on ctx.Done or check ctx.Err. This tiny program waits for the signal.'),
      snippet(language, `package main

import (
    "fmt"
    "sync"
)

func main() {
    var mu sync.Mutex
    total := 0
    var group sync.WaitGroup
    for i := 0; i < 10; i++ {
        group.Add(1)
        go func() {
            defer group.Done()
            mu.Lock()
            total++
            mu.Unlock()
        }()
    }
    group.Wait()
    fmt.Println(total)
}`, 'Ten goroutines mutate one counter. The mutex makes the read-modify-write sequence atomic.'),
      callout('Prefer ownership to locking', 'The safest shared state is state owned by one goroutine and reached through channels. When a lock is simpler, keep the critical section tiny and never hold it while doing I/O. Run `go test -race` to find races that a normal run can hide.'),
      prose('Use `context.WithTimeout` for bounded operations and always call the returned cancel function, even when the deadline expires, to release resources. `sync/atomic` is suitable for a single counter or flag, not for coordinating a multi-step invariant.'),
      quiz('What does context cancellation require from the receiving function?', ['Nothing; the runtime stops it automatically', 'Cooperation such as selecting on ctx.Done or checking ctx.Err', 'A mutex around every statement', 'A new goroutine'], 1, 'Cancellation is a signal. Blocking code has to observe it and return promptly.'),
    ],
    checkpoint: checkpoint(language,
      'Use ten goroutines and a mutex to increment total ten times, then print 10.',
      'package main\n\nimport (\n    "fmt"\n    "sync"\n)\n\nfunc main() {\n    var mu sync.Mutex\n    total := 0\n    var group sync.WaitGroup\n    // Start ten workers that increment total safely.\n    _ = mu\n    _ = total\n    _ = group\n    fmt.Println("Replace this line.")\n}',
      '10',
      ['Call group.Add(1) before each goroutine.', 'Lock around total++ and call Done with defer.'],
      'package main\n\nimport (\n    "fmt"\n    "sync"\n)\n\nfunc main() {\n    var mu sync.Mutex\n    total := 0\n    var group sync.WaitGroup\n    for i := 0; i < 10; i++ {\n        group.Add(1)\n        go func() {\n            defer group.Done()\n            mu.Lock()\n            total++\n            mu.Unlock()\n        }()\n    }\n    group.Wait()\n    fmt.Println(total)\n}'),
    problem: 'go-count-positive'
  },
  {
    id: 'go-http-json',
    title: 'HTTP and JSON at the edge',
    summary: 'Encode and decode JSON explicitly, set status codes before writing a body, and keep handler policy separate from domain rules.',
    language,
    level: 'advanced',
    minutes: 14,
    tags: ['Go', 'HTTP', 'JSON'],
    objectives: [
      'Marshal and unmarshal a JSON payload.',
      'Set Content-Type and a status code deliberately.',
      'Return a useful error response without leaking internals.',
      'Test a handler with httptest instead of a live network.'
    ],
    sections: [
      prose('`encoding/json` converts between Go values and JSON. Exported fields are encoded by default; tags and `omitempty` control the wire shape. Always check the error from Marshal or Encode, even when the input looks simple.'),
      snippet(language, `package main

import (
    "encoding/json"
    "fmt"
)

func main() {
    payload := map[string]any{"name": "Ada", "score": 42}
    data, err := json.Marshal(payload)
    if err != nil {
        fmt.Println("encode:", err)
        return
    }
    fmt.Println(string(data))
}`, 'Map keys are sorted by encoding/json, so this example is deterministic: {"name":"Ada","score":42}.'),
      snippet(language, `package main

// A handler is an ordinary function with a request and a response writer.
// func handleUser(w http.ResponseWriter, r *http.Request) {
//     w.Header().Set("Content-Type", "application/json")
//     w.WriteHeader(http.StatusOK)
//     json.NewEncoder(w).Encode(map[string]string{"status": "ok"})
// }
//
// Test it with httptest.NewServer or httptest.NewRecorder.
func main() {}`, 'This server-shaped example is read-only here because the workspace has no listener. Use the same body in a real http.HandleFunc.', { runnable: false, label: 'net/http' }),
      callout('Write the status before the body', 'Headers and the status line are sent when the first body bytes are written. If you call Write before WriteHeader, the implicit status is 200. Encode into a buffer first when a serialization failure must become a 500.'),
      prose('Validate untrusted JSON at the boundary. Decode with a bounded reader, reject unknown required fields when appropriate, and return a stable error shape. The domain function should not know about `http.ResponseWriter`; keep the handler thin and test the rule directly.'),
      quiz('Why encode JSON into a buffer before writing an HTTP response?', ['To make the response larger', 'So an encoding failure can still become a controlled 500 response', 'Because http.ResponseWriter cannot write bytes', 'To avoid setting a status code'], 1, 'Once a partial body is written, the status is committed. Buffering lets you fail cleanly.'),
    ],
    checkpoint: checkpoint(language,
      'Print this JSON payload: {"name":"Ada","score":42}',
      'package main\n\nimport (\n    "encoding/json"\n    "fmt"\n)\n\nfunc main() {\n    payload := map[string]any{"name": "Ada", "score": 42}\n    // Marshal payload and print the string.\n    _ = payload\n    data, _ := json.Marshal(payload)\n    _ = data\n    fmt.Println("Replace this line.")\n}',
      '{"name":"Ada","score":42}',
      ['Call json.Marshal(payload).', 'Print string(data) after checking err.'],
      'package main\n\nimport (\n    "encoding/json"\n    "fmt"\n)\n\nfunc main() {\n    payload := map[string]any{"name": "Ada", "score": 42}\n    data, err := json.Marshal(payload)\n    if err != nil {\n        fmt.Println(err)\n        return\n    }\n    fmt.Println(string(data))\n}'),
    problem: 'go-parse-port'
  },
  {
    id: 'go-cli-capstone',
    title: 'Capstone: a small CLI that earns its keep',
    summary: 'Combine flags, line scanning, error handling, and a testable report into a small command that can grow without becoming a pile of scripts.',
    language,
    level: 'advanced',
    minutes: 18,
    tags: ['Go', 'CLI', 'Project'],
    objectives: [
      'Separate argument parsing from the report calculation.',
      'Read input line by line without loading an unbounded file.',
      'Return a non-zero exit code for a real failure.',
      'Leave the core rule testable without the file system.'
    ],
    sections: [
      prose('A useful command-line tool has a small surface: parse flags, acquire input, run one pure rule, print a result, and return an exit status. Keep the pure rule in a function that accepts data and returns data. That function is where the tests live.'),
      snippet(language, `package main

import "fmt"

func countErrors(lines []string) int {
    count := 0
    for _, line := range lines {
        if len(line) >= 5 && line[:5] == "ERROR" && (len(line) == 5 || line[5] == 32) {
            count++
        }
    }
    return count
}

func main() {
    lines := []string{"INFO ready", "ERROR disk full", "WARN busy"}
    fmt.Println(countErrors(lines), "errors")
}`, 'The core rule is a slice-to-int function, so it needs no file or terminal to test.'),
      snippet(language, `package main

// A production main reads a file and a flag. Sketch only:
//
// path := flag.String("file", "app.log", "log file to scan")
// flag.Parse()
// file, err := os.Open(*path)
// if err != nil { log.Fatal(err) }
// defer file.Close()
// scanner := bufio.NewScanner(file)
// for scanner.Scan() { lines = append(lines, scanner.Text()) }
// if err := scanner.Err(); err != nil { log.Fatal(err) }
// fmt.Println(countErrors(lines), "errors")
func main() {}`, 'File and flag setup is deliberately read-only in this workspace. Keep the scanner loop separate from countErrors.', { runnable: false, label: 'CLI sketch' }),
      callout('Exit codes are part of the interface', 'Print a useful message to stderr. Return exit code 2 for usage errors and 1 for an operational failure. A successful command writes its result to stdout and exits 0. Scripts and CI systems rely on that contract.'),
      prose('Avoid reading a huge file into memory when a scanner will do. Close files with defer, check `scanner.Err()`, and test the report rule with representative lines. A capstone is finished when another person can run it with one command and understand its failure modes.'),
      quiz('Which part should be easiest to unit test?', ['Flag parsing and os.Exit', 'The pure line-to-count rule', 'The terminal font', 'The file permission bits'], 1, 'Keep policy in a pure function; the command wrapper handles I/O and process exit.'),
    ],
    checkpoint: checkpoint(language,
      'Print 2 errors for the three-line example.',
      'package main\n\nimport "fmt"\n\nfunc countErrors(lines []string) int {\n    count := 0\n    // Count lines that start with ERROR followed by a space or end.\n    return count\n}\n\nfunc main() {\n    lines := []string{"INFO ready", "ERROR disk full", "ERROR"}\n    fmt.Println(countErrors(lines), "errors")\n}',
      '2 errors',
      ['Check len(line) >= 5 and line[:5] == "ERROR".', 'A line may be exactly "ERROR" or continue with a space.'],
      'package main\n\nimport "fmt"\n\nfunc countErrors(lines []string) int {\n    count := 0\n    for _, line := range lines {\n        if len(line) >= 5 && line[:5] == "ERROR" && (len(line) == 5 || line[5] == 32) {\n            count++\n        }\n    }\n    return count\n}\n\nfunc main() {\n    lines := []string{"INFO ready", "ERROR disk full", "ERROR"}\n    fmt.Println(countErrors(lines), "errors")\n}'),
    problem: 'go-count-errors'
  }
];

export const goPack = defineContentPack({
  id: 'go-path',
  title: 'Go, from first program to production',
  description: 'A complete Go path: values and packages, functions and errors, slices and maps, structs and interfaces, strings and generics, tests, goroutines, context, HTTP JSON, and a CLI capstone.',
  problems,
  tutorials,
  paths: [{
    id: 'go',
    title: 'The Go path',
    summary: 'Build a reliable Go mental model, then use it for tests, concurrent work, and a small production-shaped command.',
    language,
    level: 'beginner',
    stages: [
      {
        title: 'Foundations',
        summary: 'Packages, values, functions, errors, slices, maps, structs, and interfaces.',
        tutorials: ['go-values', 'go-functions-errors', 'go-slices-maps', 'go-structs-interfaces'],
        problems: ['go-temperature', 'go-safe-divide', 'go-running-sum', 'go-rectangle-area']
      },
      {
        title: 'Idiomatic Go',
        summary: 'Pointers, type switches, text, generics, and tests that describe behavior.',
        tutorials: ['go-pointers', 'go-strings-runes', 'go-generics', 'go-testing'],
        problems: ['go-label-score', 'go-title-case', 'go-max-value', 'go-normalize-handle']
      },
      {
        title: 'Concurrency and delivery',
        summary: 'Goroutines, channels, context, shared state, HTTP JSON, and a CLI capstone.',
        tutorials: ['go-goroutines', 'go-context-sync', 'go-http-json', 'go-cli-capstone'],
        problems: ['go-sum-values', 'go-count-positive', 'go-parse-port', 'go-count-errors']
      }
    ]
  }]
});