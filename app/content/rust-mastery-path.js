import { defineContentPack } from '../content-sdk.js';
import { tutorials as stage1a } from './rust-mastery/lessons-01-05.js';
import { tutorials as stage1b } from './rust-mastery/lessons-06-10.js';
import { tutorials as stage2a } from './rust-mastery/lessons-11-15.js';
import { tutorials as stage2b } from './rust-mastery/lessons-16-20.js';
import { tutorials as stage3 } from './rust-mastery/lessons-21-25.js';
import { tutorials as stage4 } from './rust-mastery/lessons-26-30.js';
import { problems as problemSet1 } from './rust-mastery/problems-1.js';
import { problems as problemSet2 } from './rust-mastery/problems-2.js';
import { labsByLesson } from './rust-mastery/labs.js';

const tutorials = [...stage1a, ...stage1b, ...stage2a, ...stage2b, ...stage3, ...stage4];
const problems = [...problemSet1, ...problemSet2];

const tutorialIds = new Set(tutorials.map(tutorial => tutorial.id));
const orphanLabs = Object.keys(labsByLesson).filter(id => !tutorialIds.has(id));
if (orphanLabs.length) throw new Error(`Rust Mastery has Book Labs without a tutorial: ${orphanLabs.join(', ')}`);

const tutorialsWithLabs = tutorials.map(tutorial => {
  const lab = labsByLesson[tutorial.id];
  if (!lab) throw new Error(`Rust Mastery tutorial ${tutorial.id} has no Book Lab.`);
  const sections = [...tutorial.sections];
  const missionIndex = sections.findIndex(section => section?.type === 'callout' && section.title === '80-minute mission');
  if (missionIndex < 0) throw new Error(`Rust Mastery tutorial ${tutorial.id} has no "80-minute mission" section to place its lab before.`);
  sections.splice(missionIndex, 0, { type: 'lab', ...lab });
  return { ...tutorial, sections };
});

export const rustMasteryPack = defineContentPack({
  id: 'rust-mastery-path',
  title: 'Rust Mastery: 40 hours to fearless',
  description: 'A complete 40-hour Rust course: 30 eighty-minute missions from the first cargo new to a recursive-descent parser and a production-shaped CLI. Every mission pairs the mental model with the exact compiler error that tests it, an editable Book Lab, free-recall practice, a runnable checkpoint, and a graded problem. Original explanations and exercises throughout.',
  problems,
  tutorials: tutorialsWithLabs,
  paths: [{
    id: 'rust-mastery',
    title: 'Rust Mastery',
    summary: 'Thirty missions that make ownership, lifetimes, traits, concurrency, and unsafe code feel inevitable instead of mysterious. Built around the compiler as a collaborator, with a lab, a retrieval card, and a graded problem in every mission.',
    language: 'rust',
    level: 'beginner',
    stages: [
      {
        title: 'Stage 1 · The compiler as a collaborator',
        summary: 'Toolchain, bindings, functions, ownership, borrowing, structs, enums, patterns, and modules. Nine missions, 12 hours.',
        tutorials: [
          'rsm-01-toolchain', 'rsm-02-bindings', 'rsm-03-functions',
          'rsm-04-ownership', 'rsm-05-borrowing', 'rsm-06-structs',
          'rsm-07-enums', 'rsm-08-patterns', 'rsm-09-modules'
        ],
        problems: [
          'rsm-greet', 'rsm-duration-format', 'rsm-collatz',
          'rsm-unique-words', 'rsm-common-prefix', 'rsm-bank-balance',
          'rsm-rpn', 'rsm-fizzbuzz', 'rsm-slugify'
        ]
      },
      {
        title: 'Stage 2 · Data and abstraction',
        summary: 'Collections, iterators, closures, traits, generics, lifetimes, errors, smart pointers, and tests. Nine missions, 12 hours.',
        tutorials: [
          'rsm-10-collections', 'rsm-11-iterators', 'rsm-12-closures',
          'rsm-13-traits', 'rsm-14-generics', 'rsm-15-lifetimes',
          'rsm-16-errors', 'rsm-17-smart-pointers', 'rsm-18-testing'
        ],
        problems: [
          'rsm-top-k', 'rsm-chunk-sums', 'rsm-discount-total',
          'rsm-shape-areas', 'rsm-min-max', 'rsm-first-word',
          'rsm-parse-total', 'rsm-boxed-sum', 'rsm-median'
        ]
      },
      {
        title: 'Stage 3 · Systems and engineering',
        summary: 'Crates, files and I/O, command-line tools, threads, Send and Sync, and async. Six missions, 8 hours.',
        tutorials: [
          'rsm-19-crates', 'rsm-20-io', 'rsm-21-cli',
          'rsm-22-threads', 'rsm-23-send-sync', 'rsm-24-async'
        ],
        problems: [
          'rsm-version-compare', 'rsm-log-counts', 'rsm-flags',
          'rsm-threaded-total', 'rsm-shared-total', 'rsm-async-sum'
        ]
      },
      {
        title: 'Stage 4 · Mastery and capstone',
        summary: 'Macros, unsafe code and FFI, performance, API design, a parser capstone, and a complete CLI capstone. Six missions, 8 hours.',
        tutorials: [
          'rsm-25-macros', 'rsm-26-unsafe', 'rsm-27-performance',
          'rsm-28-architecture', 'rsm-29-capstone-parser', 'rsm-30-capstone-tool'
        ],
        problems: [
          'rsm-sum-squares', 'rsm-unchecked-read', 'rsm-pair-sum',
          'rsm-order-total', 'rsm-evaluate', 'rsm-top-words'
        ]
      }
    ]
  }]
});
