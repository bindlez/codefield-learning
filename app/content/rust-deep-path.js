import { defineContentPack } from '../content-sdk.js';
import { tutorials as stage1Tutorials } from './rust-deep/lessons-01-05.js';
import { tutorials as stage2Tutorials } from './rust-deep/lessons-06-10.js';
import { tutorials as stage3Tutorials } from './rust-deep/lessons-11-15.js';
import { tutorials as stage4Tutorials } from './rust-deep/lessons-16-20.js';
import { tutorials as stage5Tutorials } from './rust-deep/lessons-21-25.js';
import { tutorials as stage6Tutorials } from './rust-deep/lessons-26-30.js';
import { problems as stage1Problems } from './rust-deep/problems-stage-1.js';
import { problems as stage2Problems } from './rust-deep/problems-stage-2.js';
import { problems as stage3Problems } from './rust-deep/problems-stage-3.js';
import { problems as stage4Problems } from './rust-deep/problems-stage-4.js';
import { problems as stage5Problems } from './rust-deep/problems-stage-5.js';
import { problems as stage6Problems } from './rust-deep/problems-stage-6.js';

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

if (tutorialIds.size !== tutorials.length) throw new Error('Rust: The Deep Path has duplicate tutorial ids.');
if (problemIds.size !== problems.length) throw new Error('Rust: The Deep Path has duplicate problem ids.');
if (tutorials.length !== 30) throw new Error('Rust: The Deep Path needs exactly 30 seminars.');
if (problems.length !== 48) throw new Error('Rust: The Deep Path needs exactly 48 problems.');

for (const tutorial of tutorials) {
  if (!problemIds.has(tutorial.problem)) {
    throw new Error(`Rust: The Deep Path tutorial ${tutorial.id} links missing problem ${tutorial.problem}.`);
  }
}

const stages = [
  {
    title: 'Stage 1 · The machine and the model',
    summary: 'Cargo, values, functions, control flow, ownership, borrowing, structs, enums, and patterns. Five deep seminars that make the compiler’s questions predictable.',
    tutorials: ['rsd-01-cargo', 'rsd-02-values', 'rsd-03-ownership', 'rsd-04-borrowing', 'rsd-05-shapes'],
    problems: [
      'rsd-01-cargo-pipeline', 'rsd-02-integer-bounds', 'rsd-03-move-ledger',
      'rsd-04-borrow-window', 'rsd-05-shape-registry',
      'rsd-s1-token-budget', 'rsd-s1-slice-rotate', 'rsd-s1-enum-command'
    ]
  },
  {
    title: 'Stage 2 · Data and abstraction',
    summary: 'Collections, iterators, closures, generics, and traits. Learn to shape data first, then choose the abstraction that makes the shape obvious.',
    tutorials: ['rsd-06-collections', 'rsd-07-iterators', 'rsd-08-closures', 'rsd-09-generics', 'rsd-10-traits'],
    problems: [
      'rsd-06-word-index', 'rsd-07-run-length', 'rsd-08-compose-pipeline',
      'rsd-09-generic-median', 'rsd-10-trait-budget',
      'rsd-s2-matrix-sums', 'rsd-s2-closure-cache', 'rsd-s2-dyn-registry'
    ]
  },
  {
    title: 'Stage 3 · Errors, ownership, architecture',
    summary: 'Lifetimes, error design, smart pointers, modules, workspaces, and testing. The seminar where a program becomes a maintainable system.',
    tutorials: ['rsd-11-lifetimes', 'rsd-12-errors', 'rsd-13-smart-pointers', 'rsd-14-modules', 'rsd-15-testing'],
    problems: [
      'rsd-11-borrowed-split', 'rsd-12-config-errors', 'rsd-13-rc-tree',
      'rsd-14-feature-api', 'rsd-15-test-plan',
      'rsd-s3-error-chain', 'rsd-s3-shared-cache', 'rsd-s3-doc-example'
    ]
  },
  {
    title: 'Stage 4 · Systems and concurrency',
    summary: 'I/O boundaries, threads, shared state, async, unsafe, FFI, and performance. Learn what the machine is doing under the safe abstraction.',
    tutorials: ['rsd-16-io', 'rsd-17-threads', 'rsd-18-sync', 'rsd-19-async', 'rsd-20-unsafe'],
    problems: [
      'rsd-16-path-report', 'rsd-17-thread-chunks', 'rsd-18-atomic-meter',
      'rsd-19-async-retry', 'rsd-20-unsafe-slice',
      'rsd-s4-channel-pipeline', 'rsd-s4-ffi-layout', 'rsd-s4-perf-dedup'
    ]
  },
  {
    title: 'Stage 5 · Expert Rust',
    summary: 'Macros, advanced traits, typestate APIs, measured performance, and a lexer. The tools that separate code that compiles from code that lasts.',
    tutorials: ['rsd-21-macros', 'rsd-22-advanced-traits', 'rsd-23-api-design', 'rsd-24-performance', 'rsd-25-lexer'],
    problems: [
      'rsd-21-macro-assert', 'rsd-22-matrix-ops', 'rsd-23-typestate-builder',
      'rsd-24-cache-friendly', 'rsd-25-tokenize',
      'rsd-s5-gat-lending', 'rsd-s5-small-vec', 'rsd-s5-parser-preview'
    ]
  },
  {
    title: 'Stage 6 · Capstones',
    summary: 'One connected expression-service capstone, built across five seminars: an interpreter, a diagnostics renderer, a transport-free service with an async transport sketch, a resilience policy, and a production CLI. The shared crate at examples/rust-deep-capstone carries the runnable version, and the integrated service problem composes the evaluator, diagnostics, and request limit end to end.',
    tutorials: ['rsd-26-interpreter', 'rsd-27-diagnostics', 'rsd-28-async-service', 'rsd-29-resilience', 'rsd-30-production'],
    problems: [
      'rsd-26-parser-expr', 'rsd-27-diagnostic-span', 'rsd-28-router',
      'rsd-29-rate-limit', 'rsd-30-cli-flags',
      'rsd-s6-interpreter', 'rsd-s6-service-state', 'rsd-s6-pipeline'
    ]
  }
];

const assignedTutorials = new Set();
const assignedProblems = new Set();
for (const [index, stage] of stages.entries()) {
  if (stage.tutorials.length !== 5) throw new Error(`Rust: The Deep Path stage ${index + 1} needs five seminars.`);
  if (stage.problems.length !== 8) throw new Error(`Rust: The Deep Path stage ${index + 1} needs eight problems.`);
  if (new Set(stage.tutorials).size !== stage.tutorials.length) throw new Error(`Rust: The Deep Path stage ${index + 1} repeats a seminar.`);
  if (new Set(stage.problems).size !== stage.problems.length) throw new Error(`Rust: The Deep Path stage ${index + 1} repeats a problem.`);
  for (const id of stage.tutorials) {
    if (!tutorialIds.has(id)) throw new Error(`Rust: The Deep Path stage ${index + 1} references missing tutorial ${id}.`);
    if (assignedTutorials.has(id)) throw new Error(`Rust: The Deep Path assigns tutorial ${id} to more than one stage.`);
    assignedTutorials.add(id);
  }
  for (const id of stage.problems) {
    if (!problemIds.has(id)) throw new Error(`Rust: The Deep Path stage ${index + 1} references missing problem ${id}.`);
    if (assignedProblems.has(id)) throw new Error(`Rust: The Deep Path assigns problem ${id} to more than one stage.`);
    assignedProblems.add(id);
  }
  const primaryProblems = stage.tutorials.map(id => tutorialById.get(id).problem);
  if (new Set(primaryProblems).size !== 5) {
    throw new Error(`Rust: The Deep Path stage ${index + 1} must have one distinct primary problem per seminar.`);
  }
  for (const id of primaryProblems) {
    if (!stage.problems.includes(id)) {
      throw new Error(`Rust: The Deep Path stage ${index + 1} omits primary problem ${id}.`);
    }
  }
  const challenges = stage.problems.filter(id => !primaryProblems.includes(id));
  if (challenges.length !== 3) {
    throw new Error(`Rust: The Deep Path stage ${index + 1} needs exactly three challenge problems.`);
  }
}
if (assignedTutorials.size !== tutorials.length) throw new Error('Rust: The Deep Path must assign every seminar to a stage.');
if (assignedProblems.size !== problems.length) throw new Error('Rust: The Deep Path must assign every problem to a stage.');

export const rustDeepPack = defineContentPack({
  id: 'rust-deep-path',
  title: 'Rust: The Deep Path',
  description: 'A 30-seminar Rust course for people who want the language, not a tour: 57 hours of ownership, borrowing, abstraction, errors, concurrency, unsafe code, macros, parsers, services, and production engineering, with 48 graded problems, a Book Lab and compiler-error study in every seminar, and six capstone stages.',
  problems,
  tutorials,
  paths: [{
    id: 'rust-deep',
    title: 'Rust: The Deep Path',
    summary: 'Thirty deep seminars from the first cargo command to a production-shaped interpreter and async service. Every seminar pairs a precise mental model with a runnable lab, a compiler error to read, free-recall practice, and a graded problem; every stage adds three challenge problems.',
    language: 'rust',
    level: 'beginner',
    catalog: true,
    stages
  }]
});
