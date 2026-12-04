# Codefield Content SDK

The Content SDK is one small, declarative format for adding learning material without touching the Learn, practice, or judge code.

It supports three things:

| Kind | What it is | Where it appears |
| --- | --- | --- |
| **Problem** | A runnable coding challenge with a function signature and tests | The problem workspace and judge |
| **Tutorial** | Prose, runnable examples, a quiz, and one checkpoint | The Learn path |
| **Path** | An ordered set of tutorials, grouped into stages | A track in Learn, with links into practice |

Everything is validated before it is shown. A bad reference, a missing title, or a quiz with no correct option fails with a clear message instead of a broken lesson.

## A complete tiny pack

```js
import { defineContentPack } from '../app/content-sdk.js';

export const pack = defineContentPack({
  id: 'my-path',
  title: 'My path',
  description: 'One small path, written in a few minutes.',
  problems: [{
    id: 'double-number',
    title: 'Double a number',
    statement: 'Return twice the input.',
    difficulty: 'Easy',
    functionName: 'double',
    params: [{ name: 'number', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Numbers'],
    tests: [
      { args: [2], expected: 4 },
      { args: [-3], expected: -6 }
    ]
  }],
  tutorials: [{
    id: 'my-first-lesson',
    title: 'One idea, one run',
    summary: 'Print a value, then change it.',
    language: 'ruby',
    level: 'beginner',
    minutes: 5,
    objectives: ['Run a Ruby expression.', 'Use puts.'],
    sections: [
      'Ruby reads from top to bottom. Use `puts` to print a value.',
      { type: 'code', code: 'puts 21 * 2', caption: 'The answer is printed.' },
      { type: 'callout', tone: 'tip', title: 'Small steps', text: 'Change one value and run again.' },
      { type: 'quiz', question: 'What does puts 2 + 3 print?', options: ['2 + 3', '5', '23'], answer: 1, explain: 'Ruby evaluates the expression first.' }
    ],
    checkpoint: {
      prompt: 'Print 42.',
      starter: 'puts 0',
      expect: { kind: 'output', value: '42' },
      hints: ['Replace 0 with 42.'],
      solution: 'puts 42'
    },
    problem: 'double-number'
  }],
  paths: [{
    id: 'my-path',
    title: 'My path',
    summary: 'A short path through the idea.',
    language: 'ruby',
    stages: [{
      title: 'Start here',
      tutorials: ['my-first-lesson'],
      problems: ['double-number']
    }]
  }]
});
```

Add the pack in `app/content/index.js`:

```js
import { myPack } from './my-path.js';
import { rustPack } from './rust-path.js';
import { rustMasteryPack } from './rust-mastery-path.js';
import { goPack } from './go-path.js';

export const contentPacks = [rubyPack, railsPack, rustPack, rustMasteryPack, goPack, myPack];
```

The Learn sidebar, tutorial renderer, practice lookup, and content validator pick it up automatically. After adding or renaming a problem, run `node tools/build-content-index.js` so the Practice resolver's lightweight ID index matches the packs; the content test fails when the two drift.

## Problems

Problems use the existing problem validator. The fields are:

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Lowercase slug. Used in the URL and the practice lookup. |
| `title` | yes | Short human title. |
| `statement` | yes | Plain text. The app wraps it in a paragraph. |
| `difficulty` | yes | `Easy`, `Medium`, or `Hard`. |
| `functionName` | yes | The function the judge calls. Use the language's convention, such as snake_case for Ruby and Rust or camelCase for Go. |
| `params` | yes | `[{ name, type }]`. Common types: `integer`, `double`, `string`, `boolean`, `integer[]`, `string[]`. |
| `returns` | yes | `{ type }`. |
| `tags` | yes | At least one tag name. |
| `tests` | yes | `[{ args: [...], expected }]`. One argument per parameter. |
| `examples` | no | `[{ input, output }]` for the problem page. |
| `hints` | no | Short strings. |
| `language` | no | Default implementation language, such as `ruby`, `rust`, or `go`. |
| `starter` / `solution` | no | Backward-compatible single starter and reference solution. |
| `snippets` | no | Language-to-starter map. Practice shows the selected language’s starter. |
| `solutions` | no | Language-to-reference-solution map. Practice shows the selected language’s solution. |

Expected values should be JSON-serializable. Arrays compare element by element. Objects are not deep-compared, so return a scalar or an array when you can.

## Tutorials

A tutorial is deliberately one screen of reading and one small thing to make work.

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Lowercase slug, unique in the pack. |
| `title` | yes | |
| `summary` | yes | One sentence. |
| `language` | no | Defaults to `ruby`. |
| `level` | no | `beginner`, `intermediate`, or `advanced`. |
| `minutes` | no | Positive integer, default 8. |
| `objectives` | yes | At least one concrete outcome. |
| `sections` | yes | Strings or section objects. |
| `checkpoint` | no | One runnable exercise checked by output. |
| `problem` | no | A problem id from the same pack. Learn shows an “Apply it” link. |

### Sections

A plain string is a prose paragraph:

```js
'Use `puts` to print a value.'
```

Backtick code becomes `<code>`, and blank lines become paragraphs. If you need more HTML, use `{ type: 'prose', html: '...' }`. The app sanitizes it before display.

```js
{ type: 'code', code: 'puts 2 + 3', caption: 'Prints 5.', language: 'ruby', runnable: true }
{ type: 'callout', tone: 'tip', title: 'Try it', text: 'Change one value.' }
{ type: 'quiz', question: 'What prints?', options: ['2', '5'], answer: 1, explain: 'Ruby adds first.' }
{ type: 'retrieval', prompt: 'Why does 7 / 2 return 3?', answer: 'Both operands are integers.', hint: 'Think about the receiver.' }
{ type: 'lab', title: 'Book Lab · Print 5', task: 'Print `5`.', starter: 'puts 0', expected: '5', hints: ['Use 5.'], solution: 'puts 5', loot: '`puts` adds a newline.' }
```

- `code` is runnable by default. Set `runnable: false` for shell, ERB, or anything the browser cannot execute.
- `label` can name a read-only snippet (`{ label: 'ERB' }`) when `language` is a runnable label used only for syntax colouring.
- `callout` tones are `tip`, `warn`, and `note`.
- `quiz.answer` is the zero-based index of the correct option. A letter such as `'B'` is also accepted.
- `retrieval` is a free-recall card: the learner writes an answer, reveals a model answer, and self-rates. The answer is rendered as prose; the draft is saved locally by lesson id and section index.
- `lab` is an editable mini-editor with a Run and Check button. `expected` is compared with trimmed stdout. A pass saves the draft, awards sparks, and reveals `loot`; the reference `solution` stays hidden in the data so it can be used by validation tools.

### Checkpoint

A checkpoint runs the learner's code and compares its output.

```js
checkpoint: {
  prompt: 'Print 42.',
  starter: 'puts 0',
  expect: { kind: 'output', value: '42' },
  hints: ['Replace 0 with 42.'],
  solution: 'puts 42'
}
```

`expect.kind` can be:

- `output` — exact match after trimming.
- `contains` — every value in `expect.values` must appear.
- `regex` — output must match `pattern` and optional `flags`.
- `self` — the learner marks the lesson complete after running.

Set `checkpoint.language` when the checkpoint language is not the tutorial language. For a Rails path, keep the `language` as Ruby and make the checkpoint a small Ruby exercise.

## Paths and packs

A path is an ordered list of stages. Each stage can name tutorials and extra problems.

```js
paths: [{
  id: 'ruby',
  title: 'The Ruby path',
  summary: 'From the first puts to a small program.',
  language: 'ruby',
  stages: [
    { title: 'First values', tutorials: ['hello', 'strings'], problems: ['greet'] },
    { title: 'Objects', tutorials: ['classes'] }
  ]
}]
```

Rules that keep the UI simple:

- Every tutorial belongs to exactly one path in a pack.
- Every path reference must exist in the same pack.
- Every id in the pack is unique across problems, tutorials, and paths.
- A path stage is a reading order, not a second curriculum. Keep it to a handful of stages.

The pack itself is:

```js
{
  format: 'codefield-content-pack',
  version: 1,
  id: 'my-path',
  title: 'My path',
  problems: [],
  tutorials: [],
  paths: []
}
```

Use `readContentPack(value)` for JSON or untrusted input. It accepts an object or a JSON string and throws one readable error.

A problems-only pack is still just a problem pack. Use `makeProblemPack` and `readProblemPack` from `app/problem-sdk.js`; the problem schema is the same, but it skips the path requirement.

## Authoring with an AI

Give the model the schema above and this assignment:

> Add a Codefield content pack. Return only `defineContentPack({...})` with: one path, 3–6 tutorials, and one problem attached to each tutorial. Each tutorial needs 3–5 sections, exactly one quiz with a zero-based answer, and one output checkpoint. Use original prose. Set `runnable: false` on any example that needs a server, a database, or a file system. Keep each tutorial to one idea and one small exercise.

Then run:

```bash
npm run validate:content
```

For a new pack file:

```bash
node tools/validate-content.js app/content/my-path.js
```

The validator checks references, duplicate ids, quiz answers, checkpoint shapes, and the path order. If it passes, add the pack to `app/content/index.js` and open Learn. If it fails, fix the message before changing anything else.

## The Rails rule

Rails code cannot execute in the browser worker. Keep Rails snippets `runnable: false`, and make Rails checkpoints small plain-Ruby exercises that teach the same idea: params, slugs, validation, pagination, status codes. Label the honest examples (`ERB`, `Shell`) and let the prose carry the framework explanation.

## Language-aware paths

The shipped paths are deliberately more than a list of syntax examples:

- **Ruby** (`app/content/ruby-path.js`) moves from values and blocks through objects, tests, files, closures, lazy enumerables, error boundaries, JSON, metaprogramming, and queues.
- **Ruby Mastery** (`app/content/ruby-mastery-path.js`) is a 30-mission, 40-hour course with a Book Lab, retrieval card, quizzes, checkpoint, and graded problem in every mission.
- **Rails** (`app/content/rails-path.js`) follows one request through MVC, routing, ActiveRecord, forms, validations, associations, authentication, tests, jobs, storage, and deployment.
- **Rust** (`app/content/rust-path.js`) starts with the compiler and ownership, then covers structs, enums, matching, collections, iterators, `Result`, traits, generics, lifetimes, modules, tests, concurrency, and a capstone.
- **Rust Mastery** (`app/content/rust-mastery-path.js`) is a 30-mission, 40-hour course: toolchain, ownership, borrowing, data modeling, iterators, closures, traits, generics, lifetimes, errors, smart pointers, tests, crates, I/O, CLI tools, threads, `Send`/`Sync`, async, macros, unsafe code, performance, architecture, and two capstones.
- **Go** (`app/content/go-path.js`) starts with packages and errors, then covers slices, maps, structs, interfaces, pointers, strings, generics, testing, goroutines, context, HTTP JSON, and a CLI capstone.

Each path has three or four stages, one matching problem per tutorial, and language-specific starters and reference solutions. Rust and Go examples that require a real project, a file, the network, or a framework are marked `runnable: false`; the prose and checkpoint still teach the idea with code that can run here.

The language-path checks compile and execute the Rust and Go checkpoints and problem solutions when `rustc` and `go` are installed:

```bash
node --test tests/content-language-paths.test.js
node --test tests/rust-mastery.test.js
```

The Rust Mastery check compiles every runnable example, checkpoint, and Book Lab, then runs every graded problem through the same harness the practice page uses. It takes about half a minute on a warm machine.

## Files

- `app/content-sdk.js` — validation, normalization, pack reading, Learn mapping.
- `app/content/ruby-path.js` — the Ruby path.
- `app/content/rails-path.js` — the Rails path.
- `app/content/rust-path.js` — the short Rust path.
- `app/content/rust-mastery-path.js` — the 30-mission Rust Mastery course and its path.
- `app/content/rust-mastery/` — mission lessons, Book Labs, and graded problems for Rust Mastery.
- `app/content/go-path.js` — the Go path.
- `app/content/building-blocks.js` — small authoring helpers shared by the language paths.
- `app/content/index.js` — the list of shipped packs.
- `app/content/problem-index.js` — generated IDs used by the Practice resolver without loading the curriculum.
- `tools/build-content-index.js` — regenerates that index.
- `tools/validate-content.js` — command-line validation.
- `tests/content-sdk.test.js` — schema and reference tests.
- `tests/content-language-paths.test.js` — optional Rust/Go compiler checks.
- `tests/rust-mastery.test.js` — structure, compiler, checkpoint, lab, and problem checks for Rust Mastery.
- `tests/practice-resolver.test.js` — bundled, catalog, and locally authored problem resolution.
