# Codefield ProblemSet SDK

The ProblemSet SDK is the small, portable format behind authored problems, Content SDK packs, the Problem Maker, and the local pack API. It validates eagerly and returns plain JSON data, so the same problem can be shown in Learn, opened in Practice, exported to another installation, or checked by a command-line script.

```js
import {
  defineProblem,
  defineProblemSet,
  makeProblemPack,
  readProblemPack
} from '../app/problem-sdk.js';
```

## One problem

```js
const problem = defineProblem({
  id: 'running-sum',
  title: 'Running sum',
  statement: 'Return the running total after each value.',
  difficulty: 'Easy',
  functionName: 'running_sum',
  params: [{ name: 'values', type: 'integer[]' }],
  returns: { type: 'integer[]' },
  tags: ['Arrays', 'Loops'],
  examples: [{ input: 'values = [1, 2, 3]', output: '[1, 3, 6]' }],
  hints: ['Keep a total outside the loop.'],
  language: 'ruby',
  snippets: {
    ruby: 'def running_sum(values)\n  # TODO\nend'
  },
  solutions: {
    ruby: 'def running_sum(values)\n  total = 0\n  values.map { |value| total += value }\nend'
  },
  tests: [
    { args: [[1, 2, 3]], expected: [1, 3, 6] },
    { args: [[]], expected: [] }
  ]
});
```

### Required fields

| Field | Notes |
| --- | --- |
| `id` | Lowercase slug, unique in the set. |
| `title` | Short human title. |
| `statement` | Plain text. Practice escapes it before display. |
| `difficulty` | `Easy`, `Medium`, or `Hard`. |
| `functionName` | Identifier the judge calls. Use the language's convention, such as `snake_case` for Ruby and Rust. |
| `params` | Array of `{ name, type }`. Names must be unique identifiers. |
| `returns` | `{ type }`. |
| `tags` | Array of non-empty tag names. |
| `tests` | Array of `{ args, expected }`, with one argument per parameter and an explicit expected value (falsy values such as `0` and `false` are valid). |

Types use a small, portable grammar: `integer`, `double`, `string`, `boolean`, `character`, `ListNode`, `TreeNode`, and array forms such as `integer[]` or `string[][]`. A pack may contain any additional fields it needs; known optional fields are normalized and unknown ones are preserved.

### Optional fields

| Field | Purpose |
| --- | --- |
| `language` | Default implementation language for the problem. |
| `examples` | Display examples as `{ input, output }` pairs. |
| `hints` | Ordered strings shown by the hint button. |
| `starter` / `solution` | Backward-compatible single starter and reference solution. |
| `snippets` | Language-to-starter map, e.g. `{ ruby, rust, go }`. |
| `solutions` | Language-to-reference-solution map. Practice chooses the entry matching the selected language. |

`starter` and `solution` remain supported so older authored packs and the Problem Maker keep working. New multi-language content should provide `snippets` and `solutions`; the single fields can still be used as a fallback.

## Problem packs

```js
const pack = makeProblemPack([problem], {
  title: 'Warm-ups',
  description: 'Small problems for a first session.'
});

const parsed = readProblemPack(JSON.stringify(pack));
```

`makeProblemPack` adds the format/version and checks duplicate ids. `readProblemPack` accepts an object or JSON string, validates the format/version, and returns normalized problems while preserving optional pack metadata. `mergeProblemPacks([a, b])` combines packs and rejects duplicate ids across the merged set.

The on-disk shape is:

```json
{
  "format": "codefield-problem-pack",
  "version": 1,
  "title": "Warm-ups",
  "problems": []
}
```

## Language-aware learning paths

The shipped Content SDK paths use language-specific problem maps:

- `app/content/ruby-path.js` — Ruby foundations through closures, lazy pipelines, error boundaries, JSON, metaprogramming, and queues.
- `app/content/rails-path.js` — Rails request shape and framework fundamentals.
- `app/content/rust-path.js` — ownership, data modeling, iterators, `Result`, traits, lifetimes, tests, and concurrency.
- `app/content/rust-mastery-path.js` — 30 missions from the toolchain to unsafe code, performance, architecture, a parser, and a CLI capstone, each with a graded problem.
- `app/content/go-path.js` — packages, errors, slices, interfaces, generics, testing, concurrency, HTTP JSON, and a CLI capstone.
- `app/content/go-deep-path.js` — the 36-seminar, 72-problem Go: The Deep Path course, with six primary and six challenge problems per stage.

Each problem declares its `language`, ships a starter in `snippets`, and ships a reference solution in `solutions`. Practice uses the selected language to choose both. The browser-friendly Rust and Go harnesses use the same problem contract.

## Validation

Run the focused SDK tests:

```bash
node --test tests/problem-sdk.test.js
```

Validate a Content SDK pack, including every problem:

```bash
node tools/validate-content.js app/content/rust-path.js
npm run validate:content
```

The language-path test compiles and runs Rust and Go examples and problem solutions when `rustc` and `go` are available:

```bash
node --test tests/content-language-paths.test.js
node --test tests/rust-mastery.test.js
node --test tests/rust-deep.test.js
node --test tests/go-deep.test.js
```

Tests skip the compiler checks when the toolchain is unavailable; structural validation still runs everywhere.