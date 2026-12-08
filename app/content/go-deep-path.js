import { defineContentPack } from '../content-sdk.js';
import { tutorials as stage1Tutorials } from './go-deep/lessons-01-06.js';
import { tutorials as stage2Tutorials } from './go-deep/lessons-07-12.js';
import { tutorials as stage3Tutorials } from './go-deep/lessons-13-18.js';
import { tutorials as stage4Tutorials } from './go-deep/lessons-19-24.js';
import { tutorials as stage5Tutorials } from './go-deep/lessons-25-30.js';
import { tutorials as stage6Tutorials } from './go-deep/lessons-31-36.js';
import { problems as stage1Problems } from './go-deep/problems-stage-1.js';
import { problems as stage2Problems } from './go-deep/problems-stage-2.js';
import { problems as stage3Problems } from './go-deep/problems-stage-3.js';
import { problems as stage4Problems } from './go-deep/problems-stage-4.js';
import { problems as stage5Problems } from './go-deep/problems-stage-5.js';
import { problems as stage6Problems } from './go-deep/problems-stage-6.js';

const tutorials = [
  ...stage1Tutorials,
  ...stage2Tutorials,
  ...stage3Tutorials,
  ...stage4Tutorials,
  ...stage5Tutorials,
  ...stage6Tutorials
];

const problems = [
  ...stage1Problems,
  ...stage2Problems,
  ...stage3Problems,
  ...stage4Problems,
  ...stage5Problems,
  ...stage6Problems
];

const tutorialIds = new Set(tutorials.map(tutorial => tutorial.id));
const problemIds = new Set(problems.map(problem => problem.id));
const tutorialById = new Map(tutorials.map(tutorial => [tutorial.id, tutorial]));

if (tutorialIds.size !== tutorials.length) throw new Error('Go: The Deep Path has duplicate tutorial ids.');
if (problemIds.size !== problems.length) throw new Error('Go: The Deep Path has duplicate problem ids.');
if (tutorials.length !== 36) throw new Error('Go: The Deep Path needs exactly 36 seminars.');
if (problems.length !== 72) throw new Error('Go: The Deep Path needs exactly 72 problems.');
if (tutorials.reduce((total, tutorial) => total + tutorial.minutes, 0) !== 4320) {
  throw new Error('Go: The Deep Path must contain 4,320 seminar minutes.');
}

for (const tutorial of tutorials) {
  if (!problemIds.has(tutorial.problem)) {
    throw new Error(`Go: The Deep Path tutorial ${tutorial.id} links missing problem ${tutorial.problem}.`);
  }
}

const stages = [
  {
    title: 'Stage 1 · The machine and the model',
    summary: 'Toolchain, values, functions, control flow, errors, and packages. Six seminars that make the compiler and the runtime predictable before the data structures arrive.',
    tutorials: ['god-01-toolchain', 'god-02-values', 'god-03-functions', 'god-04-control', 'god-05-errors', 'god-06-packages'],
    problems: [
      'god-module-path', 'god-clamp-byte', 'god-repeat-text', 'god-fizz-count', 'god-safe-index', 'god-qualified-symbol',
      'god-s1-rotate-left', 'god-s1-token-budget', 'god-s1-gcd', 'god-s1-isbn', 'god-s1-score-bucket', 'god-s1-binary-gap'
    ]
  },
  {
    title: 'Stage 2 · Data and abstraction',
    summary: 'Arrays and slices, maps, strings, structs, interfaces, and generics. Learn to shape data first, then choose the abstraction that makes the shape obvious.',
    tutorials: ['god-07-arrays-slices', 'god-08-maps', 'god-09-strings', 'god-10-structs', 'god-11-interfaces', 'god-12-generics'],
    problems: [
      'god-compact-zeros', 'god-first-unique', 'god-rune-length', 'god-rect-area', 'god-shape-area', 'god-max-of',
      'god-s2-pair-sum', 'god-s2-matrix-diagonal', 'god-s2-caesar', 'god-s2-mode', 'god-s2-chunk', 'god-s2-compress'
    ]
  },
  {
    title: 'Stage 3 · Architecture and evidence',
    summary: 'Pointers, composition, error architecture, testing, modules, and encoding. The stage where a program becomes a system with boundaries you can defend.',
    tutorials: ['god-13-pointers', 'god-14-composition', 'god-15-error-architecture', 'god-16-testing', 'god-17-modules', 'god-18-encoding'],
    problems: [
      'god-swap-ends', 'god-describe-embedded', 'god-classify-error', 'god-pass-rate', 'god-canonical-import', 'god-json-kind',
      'god-s3-dedupe', 'god-s3-quote', 'god-s3-semver-compare', 'god-s3-error-code', 'god-s3-validate-field', 'god-s3-merge-intervals'
    ]
  },
  {
    title: 'Stage 4 · Concurrency and ownership',
    summary: 'Goroutines, channels, select, synchronization, context, and pipelines. Every goroutine gets an owner, every channel gets a closer, and every wait gets an exit.',
    tutorials: ['god-19-goroutines', 'god-20-channels', 'god-21-select', 'god-22-sync', 'god-23-context', 'god-24-concurrency-patterns'],
    problems: [
      'god-worker-chunks', 'god-channel-sum', 'god-select-first', 'god-transfer', 'god-deadline-class', 'god-pipeline-sum',
      'god-s4-fan-in', 'god-s4-bounded-sum', 'god-s4-round-robin', 'god-s4-merge-results', 'god-s4-cancel-count', 'god-s4-retry-budget'
    ]
  },
  {
    title: 'Stage 5 · Services and operations',
    summary: 'I/O, HTTP, SQL, CLI tools, observability, and builds. The boundary work that turns a correct program into something a team can run and diagnose.',
    tutorials: ['god-25-io', 'god-26-http', 'god-27-sql', 'god-28-cli', 'god-29-observability', 'god-30-build'],
    problems: [
      'god-line-count', 'god-status-class', 'god-sql-placeholders', 'god-flag-value', 'god-log-level', 'god-platform-tag',
      'god-s5-csv-fields', 'god-s5-parse-duration', 'god-s5-header', 'god-s5-env-lookup', 'god-s5-bytes-human', 'god-s5-retry-after'
    ]
  },
  {
    title: 'Stage 6 · Expert Go and capstone',
    summary: 'Reflection, unsafe, advanced generics, measured performance, security, and a capstone service. The final stage is about judgment: when to use the sharp tool, and how to prove it was worth it.',
    tutorials: ['god-31-reflection', 'god-32-unsafe', 'god-33-advanced-generics', 'god-34-performance', 'god-35-security', 'god-36-capstone'],
    problems: [
      'god-tag-name', 'god-byte-sum', 'god-iterator-sum', 'god-dedupe-sorted', 'god-constant-equal', 'god-route-status',
      'god-s6-safe-path', 'god-s6-retry-plan', 'god-s6-json-escape', 'god-s6-shutdown-order', 'god-s6-token-bucket', 'god-s6-field-mask'
    ]
  }
];

const assignedTutorials = new Set();
const assignedProblems = new Set();
for (const [index, stage] of stages.entries()) {
  if (stage.tutorials.length !== 6) throw new Error(`Go: The Deep Path stage ${index + 1} needs six seminars.`);
  if (stage.problems.length !== 12) throw new Error(`Go: The Deep Path stage ${index + 1} needs twelve problems.`);
  if (new Set(stage.tutorials).size !== stage.tutorials.length) throw new Error(`Go: The Deep Path stage ${index + 1} repeats a seminar.`);
  if (new Set(stage.problems).size !== stage.problems.length) throw new Error(`Go: The Deep Path stage ${index + 1} repeats a problem.`);
  for (const id of stage.tutorials) {
    if (!tutorialIds.has(id)) throw new Error(`Go: The Deep Path stage ${index + 1} references missing tutorial ${id}.`);
    if (assignedTutorials.has(id)) throw new Error(`Go: The Deep Path assigns tutorial ${id} to more than one stage.`);
    assignedTutorials.add(id);
  }
  for (const id of stage.problems) {
    if (!problemIds.has(id)) throw new Error(`Go: The Deep Path stage ${index + 1} references missing problem ${id}.`);
    if (assignedProblems.has(id)) throw new Error(`Go: The Deep Path assigns problem ${id} to more than one stage.`);
    assignedProblems.add(id);
  }
  const primaryProblems = stage.tutorials.map(id => tutorialById.get(id).problem);
  if (new Set(primaryProblems).size !== 6) {
    throw new Error(`Go: The Deep Path stage ${index + 1} must have one distinct primary problem per seminar.`);
  }
  for (const id of primaryProblems) {
    if (!stage.problems.includes(id)) {
      throw new Error(`Go: The Deep Path stage ${index + 1} omits primary problem ${id}.`);
    }
  }
  const challenges = stage.problems.filter(id => !primaryProblems.includes(id));
  if (challenges.length !== 6) {
    throw new Error(`Go: The Deep Path stage ${index + 1} needs exactly six challenge problems.`);
  }
}
if (assignedTutorials.size !== tutorials.length) throw new Error('Go: The Deep Path must assign every seminar to a stage.');
if (assignedProblems.size !== problems.length) throw new Error('Go: The Deep Path must assign every problem to a stage.');

export const goDeepPack = defineContentPack({
  id: 'go-deep-path',
  title: 'Go: The Deep Path',
  description: 'A 36-seminar Go course for people who want the language, not a tour: 72 hours of toolchain, values, functions, data structures, errors, testing, modules, concurrency, I/O, HTTP, SQL, observability, builds, reflection, unsafe code, performance, security, and a capstone service. Every seminar carries multiple runnable programs, a deliberate compile error, quizzes, an editable lab, free-recall practice, a 120-minute plan, and a graded problem; every stage adds six challenge problems.',
  problems,
  tutorials,
  paths: [{
    id: 'go-deep',
    title: 'Go: The Deep Path',
    summary: 'Thirty-six deep seminars from the first go command to a tested, observable service. Every seminar pairs a precise mental model with runnable programs, a compile error to read, free-recall practice, a Book map, and a graded problem; every stage adds six challenge problems.',
    language: 'go',
    level: 'beginner',
    stages
  }]
});
