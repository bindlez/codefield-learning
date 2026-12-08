# Problem Forge SDK

The Problem Forge turns one ordered list of guided problems into three things:

- runnable problems in the same shape as the Practice judge
- a tutorial for every stage, with a worked example, a trace, a quiz, free recall, and a runnable checkpoint
- a Content SDK path that links each stage to its problem

It is the authoring layer extracted from building **The Forge Line**, a five-stage path in `app/content/forge-path.js`.

## The shape

```js
import { defineContentPack } from '../../app/content-sdk.js';
import { defineGuidedTrail, forgeContentPack } from './index.js';

const trail = defineGuidedTrail({
  id: 'my-path',
  title: 'My Path',
  summary: 'One sentence for the path card.',
  description: 'Longer description for the pack.',
  language: 'javascript',
  level: 'intermediate',
  notesFirst: true,   // open the lesson notes before the practice handoff
  catalog: true,      // show the path in the Learning Paths browser
  capstone: 'Write a sixth problem that reuses the stage structure.',
  stages: [{
    id: 'first-stage',
    title: 'Name the stage',
    summary: 'One sentence for the stage card.',
    goal: 'What the learner can do after this stage.',
    problem: {
      // Every field defineProblem already accepts:
      id: 'my-problem', title: 'My Problem', statement: '...',
      difficulty: 'Easy', functionName: 'solve', params: [], returns: {type: 'integer'},
      tags: ['Array'], examples: [/* ... */], constraints: ['...'], hints: ['...'],
      explanation: '...', starter: '...', solution: '...', tests: [/* ... */],

      // Plus the teaching material:
      lesson: {
        title: 'Lesson title',
        minutes: 15,
        objectives: ['...'],
        concept: 'Two or three paragraphs of mental model.',
        worked: 'A complete worked example.',
        trace: 'How to trace the example by hand.',
        quiz: { question: '...', options: ['...', '...'], answer: 1, explain: '...' },
        retrieval: { prompt: '...', answer: '...', hint: '...' },
        checkpoint: {
          prompt: '...', starter: 'function ...', expected: '5',
          hints: ['...'], solution: 'function ...'
        },
        transfer: 'What carries into the next stage.'
      }
    }
  }]
});

export const pack = defineContentPack(forgeContentPack(trail));
```

`defineGuidedProblem` validates one problem and its lesson on its own. `defineGuidedTrail` validates the whole ordered path and rejects duplicate stage or problem ids. `forgeProblemSet` exports only the runnable problems. `forgeOutline` returns counts for a README or a review. `validateGuidedTrail` is the non-throwing form. `forgeTutorialId` is the single place that builds a stage tutorial id.

`notesFirst` defaults to `true` for forged trails, because a guided stage should expose its concept, worked example, trace, quiz, and recall before sending the learner to the full problem. `catalog` defaults to `false`; set it when the path should appear in the Learning Paths browser. Both flags survive `defineContentPack` and the generated curriculum index.

## Rules the validator enforces

- Problem fields are validated by `app/problem-sdk.js`, so a forged problem cannot drift from the Practice judge.
- A guided problem must include a starter, a reference solution, an explanation, at least one hint, one example, and one constraint.
- A lesson must include objectives, concept, worked example, trace, quiz, retrieval prompt, transfer text, and a runnable checkpoint with an expected output.
- Quiz answers must point at an option; duplicate options are rejected.
- Stage ids and problem ids must be unique within a trail.

## Output

`forgeContentPack(trail)` returns a draft:

```js
{
  id, title, description,
  problems: [...],
  tutorials: [...],   // one per stage
  paths: [{
    id, title, summary, language, level, notesFirst, catalog, capstone,
    stages: [{title, summary, goal, tutorials: [id], problems: [id]}]
  }]
}
```

Pass it to `defineContentPack` in Codefield, or serialize it as a learning pack if another tool understands the same shape. The SDK itself has no browser dependencies; it depends on Codefield's `app/problem-sdk.js` validator so forged problems stay judge-compatible.

## Checking a trail

Run the executable contract, not just the schema: every starter should produce different output from `expected`, and every reference solution should match it exactly.

```js
import vm from 'node:vm';
import { forgeTrail } from './my-path.js';

for (const stage of forgeTrail.stages) {
  const { starter, solution, expected } = stage.lesson.checkpoint;
  const run = code => {
    const lines = [];
    vm.runInNewContext(code, { console: { log: (...values) => lines.push(values.join(' ')) } });
    return lines.join('\n').trim();
  };
  if (run(starter) === expected) throw new Error(stage.id + ' starter already passes');
  if (run(solution) !== expected) throw new Error(stage.id + ' solution does not match');
}
```
