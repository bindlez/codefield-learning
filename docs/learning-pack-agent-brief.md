# Open Learning Pack: authoring brief for a content agent

Give this brief to the agent that is writing lessons and LeetCode-style problems. The rules and examples below are self-contained; the agent does not need the Codefield app to produce a valid file. The validation command is a convenience when this repository is available. If it is not, validate against the linked schema or use the manual checklist at the end.

The agent's job is to return **one or more complete `.learning-pack.json` files**, not a pile of Markdown notes, database rows, or partial snippets.

## Deliverable

- One pack per course or coherent module.
- File name: `<pack-id>.learning-pack.json`.
- UTF-8 JSON, 2-space indentation, no comments, no trailing commas.
- `format` is `"open-learning-pack"` and `version` is `1`.
- If this repository is available, the file validates with:

```bash
node tools/learning-pack.js validate <pack-id>.learning-pack.json
```

  If it is not available, use the manual checklist at the end. The schema in `sdk/learning-pack/learning-pack.schema.json` validates the normalized export shape, not raw authoring shorthand; do not use it as the only authoring validator unless you normalize the file first.

- Return the file path, the validator's summary line, and a short list of what is inside. Do not return the whole JSON in chat when a file is available.

## Required shape

```json
{
  "format": "open-learning-pack",
  "version": 1,
  "id": "course-slug",
  "title": "Course title",
  "description": "What this pack teaches and who it is for.",
  "language": "python",
  "level": "beginner",
  "tags": ["Python", "Arrays"],
  "authors": [{ "name": "Author or team" }],
  "license": "CC-BY-4.0",
  "locale": "en",
  "revision": 1,
  "createdAt": "2026-12-05",
  "updatedAt": "2026-12-05",
  "glossary": [],
  "tutorials": [],
  "problems": [],
  "problemSets": [],
  "paths": []
}
```

A pack needs at least one tutorial, problem, or problem set. A practice-only pack may have `tutorials: []` and `paths: []`; a course pack normally has all four arrays populated.

## Non-negotiables

1. **Ids are stable and globally unique.** One namespace across tutorials, problems, problem sets, and paths. Prefix by course: `py-array-basics`, `py-index-of`, `py-array-warmup`.
2. **Every reference resolves inside the pack.** No "we will add this later" ids.
3. **No copied prose.** Write original explanations. Cite official documentation in `references` when an idea comes from a source.
4. **No raw HTML unless the teaching needs it.** Default to `text`; use backticks for code. If you must use `html`, keep it simple and semantic.
5. **Code must match the declared language.** Mark shell, framework, file-system, network, or database examples `runnable: false`.
6. **Every problem must be runnable by a function judge.** `functionName`, `params`, `returns`, and `tests` must agree. No stdin/stdout-only problems in v1.
7. **Expected values are plain JSON.** No `undefined`, functions, dates, `NaN`, or cyclic objects.
8. **Dates are real `YYYY-MM-DD` values.** Use the current date for `createdAt` and `updatedAt`.

## Course blueprint

A complete course pack should look like this:

| Part | Target |
| --- | --- |
| Paths | 1 path for a single course |
| Stages | 3–6 stages, each with a clear outcome |
| Tutorials | 8–20 for a course; 3–8 for a module |
| Tutorial length | 20–60 minutes of focused work |
| Problems | 1–2 per tutorial, plus 1 stage checkpoint set |
| Problem sets | One 5–15 problem set per stage, 45–90 minutes |
| Glossary | 10–30 terms a learner must be able to define |

A tutorial belongs to **exactly one** path. Problems and problem sets may be reused across paths.

## Tutorial blueprint

Each tutorial needs:

- `id`, `title`, `summary`, `language`, `level`, `minutes`, `tags`, at least 2 `objectives`;
- 6–12 `sections` in a deliberate order;
- one `retrieval` card;
- at least 2 `quiz` sections;
- one `lab` **and** one runnable `checkpoint` (if time is tight, at least one of them);
- 1–2 linked `problems`;
- at least one `references` entry when the material follows an external source.

A reliable section rhythm:

1. **Prose:** the problem this idea solves.
2. **Code:** the smallest runnable example.
3. **Prose:** what changed in the machine state.
4. **Quiz:** predict the next value.
5. **Retrieval:** explain the rule without looking.
6. **Code:** a boundary or failure case.
7. **Quiz:** choose the correct boundary behavior.
8. **Callout:** the common mistake.
9. **Lab:** edit one value and prove the idea.
10. **Prose:** connect to the next tutorial.
11. **Checkpoint:** one independent exercise.

Section rules:

- `text` supports blank-line paragraphs and backtick inline code. It is not a full Markdown engine.
- `code` is runnable unless `runnable: false`. Use a short `caption` that names the value to watch.
- `quiz.answer` is a zero-based index or a letter. Use exactly one correct option. Distractors must be plausible, not jokes.
- `retrieval.answer` is a model answer, not a hint. It should be 2–5 sentences and explain the *why*.
- `lab.expected` is compared with trimmed stdout. `lab.solution` must produce exactly that output. `lab.loot` is the one durable idea.
- A checkpoint should be solvable in 2–5 minutes and check the tutorial's objective, not a new topic.

### Copyable tutorial object

This is a complete valid tutorial. It is deliberately short; a real lesson expands the prose but keeps the same shapes. `problems` is the authoritative list; `problem` is kept as the first linked problem for older hosts.

```json
{
  "id": "py-array-basics",
  "title": "Read one array value",
  "summary": "Use a non-negative index and prove the bounds before reading.",
  "language": "python",
  "level": "beginner",
  "minutes": 25,
  "tags": ["Python", "Arrays"],
  "objectives": [
    "Read an element by its non-negative index.",
    "Explain why an out-of-range index fails."
  ],
  "prerequisites": [],
  "sections": [
    {
      "type": "prose",
      "text": "A list stores values in positions. The first position is 0, not 1."
    },
    {
      "type": "code",
      "language": "python",
      "label": "Python",
      "caption": "Prints 3.",
      "runnable": true,
      "code": "values = [3, 1, 4]\nprint(values[0])"
    },
    {
      "type": "callout",
      "tone": "warn",
      "title": "Check the bounds first",
      "text": "For a list of length n, the valid non-negative indexes are 0 through n - 1."
    },
    {
      "type": "quiz",
      "question": "What does values[1] read?",
      "options": ["3", "1", "4"],
      "answer": 1,
      "explain": "Index 1 is the second element, which is 1."
    },
    {
      "type": "retrieval",
      "prompt": "Why is the last valid index len(values) - 1?",
      "hint": "Count the positions starting at zero.",
      "answer": "A list of length n has n positions numbered 0 through n - 1. Counting from zero uses one position for index 0, so the final position is n - 1. Reading index n would be one past the end."
    },
    {
      "type": "quiz",
      "question": "Which expression reads the last value?",
      "options": ["values[0]", "values[len(values)]", "values[len(values) - 1]"],
      "answer": 2,
      "explain": "The length is one past the last index, so subtract one."
    },
    {
      "type": "lab",
      "title": "Read the last value",
      "task": "Print the last value in the list without changing the list.",
      "language": "python",
      "starter": "values = [3, 1, 4]\n# print the last value\n",
      "expected": "4",
      "hints": ["The last index is len(values) - 1."],
      "solution": "values = [3, 1, 4]\nprint(values[len(values) - 1])",
      "loot": "The last valid index is always one less than the length."
    }
  ],
  "checkpoint": {
    "prompt": "Print the first value in the list.",
    "starter": "values = [3, 1, 4]\n# print the first value\n",
    "expect": { "kind": "output", "value": "3" },
    "hints": ["The first index is 0."],
    "solution": "values = [3, 1, 4]\nprint(values[0])",
    "language": "python"
  },
  "problem": "py-index-of",
  "problems": ["py-index-of"],
  "references": [
    {
      "title": "Python lists",
      "url": "https://docs.python.org/3/tutorial/introduction.html#lists"
    }
  ],
  "metadata": {}
}
```

## Problem blueprint

Every LeetCode-style problem needs:

| Field | What to write |
| --- | --- |
| `id` | Course-prefixed slug, unique. |
| `title` | Short noun phrase. |
| `statement` | Input, output, and one concrete example in prose. State whether the input can be empty. |
| `difficulty` | `Easy`, `Medium`, or `Hard`. |
| `functionName` | Exactly what the judge calls, in the language's convention. |
| `params` | One entry per argument, with a portable type (`integer`, `string`, `integer[]`, `string[][]`, ...). |
| `returns` | The return type. |
| `tags` | 2–5 topics. |
| `examples` | At least one `{ input, output, explanation }`; 2–3 is better. |
| `constraints` | Numeric bounds and length limits. |
| `hints` | 2–4 hints that escalate; the first should not name the algorithm. |
| `followUps` | One or two extensions for Medium/Hard. |
| `explanation` | The invariant or complexity argument, 2–5 sentences. |
| `starter` or `snippets` | A starter that compiles/parses and contains a TODO, not the answer. |
| `solution` or `solutions` | A correct reference solution in every advertised language. |
| `tests` | At least 6: 3–4 visible, 2+ `hidden`, including the boundary cases. |

Test coverage checklist:

- empty input where the type allows it;
- one element;
- duplicates or ties;
- negative values or zero;
- the largest allowed value or length;
- a case that breaks the most tempting wrong approach.

Do not hide the only useful test. Visible tests teach; hidden tests grade.

### Copyable problem object

A complete valid LeetCode-style problem. Six tests cover the normal path, a boundary, a duplicate, a negative value, an empty input, and a case that defeats a tempting wrong solution.

```json
{
  "id": "py-index-of",
  "title": "Find the first index",
  "statement": "Return the index of the first occurrence of target in values, or -1 if target is absent. values may be empty. If target appears more than once, return the smallest index.",
  "difficulty": "Easy",
  "functionName": "index_of",
  "params": [
    { "name": "values", "type": "integer[]" },
    { "name": "target", "type": "integer" }
  ],
  "returns": { "type": "integer" },
  "tags": ["Arrays", "Searching"],
  "language": "python",
  "examples": [
    {
      "input": "values = [4, 7, 7], target = 7",
      "output": "1",
      "explanation": "The first 7 is at index 1."
    }
  ],
  "constraints": [
    "0 <= len(values) <= 10000",
    "-1000000000 <= values[i], target <= 1000000000"
  ],
  "hints": [
    "Scan from the beginning and stop at the first match.",
    "Return -1 only after the whole list has been checked."
  ],
  "followUps": [
    "What changes if values is sorted?"
  ],
  "explanation": "A left-to-right scan returns the first match, so the result is the smallest matching index. The scan visits each element once, giving O(n) time and O(1) extra space.",
  "starter": "def index_of(values, target):\n    # TODO: return the first index of target, or -1\n    pass\n",
  "solutions": {
    "python": "def index_of(values, target):\n    for index, value in enumerate(values):\n        if value == target:\n            return index\n    return -1\n"
  },
  "tests": [
    { "args": [[4, 7, 7], 7], "expected": 1 },
    { "args": [[1], 1], "expected": 0 },
    { "args": [[5, 5], 5], "expected": 0, "hidden": true },
    { "args": [[-3, -3], -3], "expected": 0, "hidden": true },
    { "args": [[], 2], "expected": -1 },
    { "args": [[-1, 0, 1], 1], "expected": 2 }
  ],
  "references": [],
  "metadata": {}
}
```

## Problem set blueprint

```json
{
  "id": "py-array-warmup",
  "title": "Array warm-up",
  "description": "Indexes, bounds, and the first prefix sum.",
  "level": "beginner",
  "tags": ["Python", "Arrays"],
  "problemIds": ["py-index-of", "py-running-sum"],
  "order": "fixed",
  "timeLimitMinutes": 30,
  "passingScore": 70
}
```

- 5–15 problems for a weekly set; 3–6 for a single lesson checkpoint.
- `order: "random"` only when the problems are independent.
- `timeLimitMinutes` should be realistic: roughly 8–15 minutes per problem, with harder problems weighted more.
- `passingScore` is a percentage from 0 to 100. Use 70 for formative sets, 80–90 for graded checkpoints.

## Path blueprint

```json
{
  "id": "py-arrays",
  "title": "Python arrays, end to end",
  "summary": "Read a value, guard an index, then write loops with invariants.",
  "language": "python",
  "level": "beginner",
  "tags": ["Python", "Arrays"],
  "stages": [
    {
      "id": "stage-1",
      "title": "Indexes and bounds",
      "summary": "Make one list access predictable.",
      "tutorials": ["py-array-basics"],
      "problems": [],
      "problemSets": ["py-array-warmup"]
    }
  ]
}
```

- Stage titles should be outcomes, not chapter numbers: "Indexes and bounds", not "Chapter 1".
- Each stage should have 2–5 tutorials and one problem set. A single-tutorial stage is fine when the idea is large.
- Put `problems` directly on a stage only when the problem is not already in a set. A tutorial-linked problem is not automatically stage practice; if it should appear there, also list it on the stage or in a set.
- `path.summary` is required by the Codefield adapter; write it even though the universal schema allows it to be empty.
- Do not write computed fields such as `tutorialIds`, `problemIds`, or `problemSetIds`. The SDK derives them.

## Glossary blueprint

```json
{
  "term": "invariant",
  "definition": "A statement that is true before and after every iteration of a loop.",
  "aliases": [],
  "seeAlso": ["index"]
}
```

Add only terms the learner must be able to define. `seeAlso` must resolve to another term in the same glossary. Codefield does not render the glossary yet, but the universal file keeps it for other hosts.

## Quality bar

- **Original:** no copied paragraphs, no paraphrased article with the same sentence order.
- **Concrete:** every abstract rule is followed by a value the learner can see.
- **Falsifiable:** each quiz has one defensible answer and a real explanation.
- **Bounded:** each tutorial teaches one idea and one small exercise.
- **Honest:** mark content that cannot run in the browser as `runnable: false`; do not pretend a framework example executes.
- **Accessible:** avoid colour-only meanings and unexplained abbreviations.
- **Reviewed:** read the lesson as a learner would. If a sentence only makes sense after reading the code, move it after the code.

## Copy-paste prompt for the agent

```text
You are producing an Open Learning Pack (format "open-learning-pack", version 1) for [COURSE / MODULE].

Deliver one file named <pack-id>.learning-pack.json. It must be valid JSON with 2-space indentation, no comments, and no trailing commas. Use the exact field names from the format. Do not return a partial draft.

The pack must contain:
- one path with 3-6 stages, written in learning order;
- 8-20 tutorials (or 3-8 for a single module), each 20-60 minutes;
- 1-2 runnable LeetCode-style problems per tutorial, each with at least 6 tests (3-4 visible, 2+ hidden);
- one timed problem set per stage, with 5-15 problems, a realistic time limit, and a passing score;
- a glossary of 10-30 terms;
- https references for any external source you follow.

Each tutorial must have: id, title, summary, language, level, minutes, tags, at least 2 concrete objectives, 6-12 sections, at least one retrieval card, at least 2 quizzes, one lab and one runnable checkpoint (at least one for a short lesson), and linked problems. Sections use only: prose, code, callout, quiz, retrieval, lab. Use `text` with backticks for prose; use `html` only when necessary. Mark shell, framework, network, file-system, or database examples `runnable: false`.

Each problem must have: id, title, statement, difficulty, functionName, params, returns, tags, at least one example, constraints, 2-4 escalating hints, a reference solution, an explanation of the invariant or complexity, and tests. Tests are { "args": [...], "expected": ... } with exactly one argument per parameter. Every expected value must be plain JSON. Use hidden: true for grading-only tests. Include empty, single-element, duplicate, negative, and maximum-size cases where they fit.

Rules:
- Ids are lowercase slugs, globally unique across tutorials, problems, problem sets, and paths. Prefix them with the course slug.
- Every reference must resolve inside the pack. A tutorial belongs to exactly one path.
- Write original prose. Cite sources in references; do not copy them.
- Do not invent a language feature, API, or complexity claim. Verify examples by running them when a runtime is available.
- Keep each tutorial to one idea and one small exercise.

Before returning, run:
node tools/learning-pack.js validate <pack-id>.learning-pack.json

Fix every issue it prints. Return the file path, the validator summary, and a short contents list. If the validator is unavailable, manually check every id reference, test argument count, quiz answer index, and expected value.
```

## Definition of done

- [ ] The pack validates with zero issues.
- [ ] Every tutorial id is in exactly one path.
- [ ] Every problem id is in at least one tutorial, stage, or problem set.
- [ ] Every test has the right number of arguments.
- [ ] Every quiz answer points at the correct option.
- [ ] Every lab and checkpoint solution produces its expected output.
- [ ] Every code example compiles/parses in its declared language, or is marked `runnable: false` with a note in the caption.
- [ ] Prose is original and sources are cited.
- [ ] The file has no comments, trailing commas, or `undefined` values.
- [ ] The validator summary is included in the handoff.
