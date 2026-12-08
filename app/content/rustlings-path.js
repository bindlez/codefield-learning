import { defineContentPack } from '../content-sdk.js';
import { tutorials as modernTutorials } from './rustlings/lessons-01-08.js';
import { tutorials as modernTutorialsContinued } from './rustlings/lessons-09-16.js';
import { tutorials as originalTutorials } from './rustlings/original-lessons.js';
import { problems } from './rustlings/modern-problems.js';
import { RUSTLINGS_TOPICS } from './rustlings/original-data.js';

const rebuilt = [...modernTutorials, ...modernTutorialsContinued];
const tutorials = [...rebuilt, ...originalTutorials];

if (rebuilt.length !== 16) throw new Error(`Rustlings Rebuilt needs 16 missions, found ${rebuilt.length}.`);
if (originalTutorials.length !== 25) throw new Error(`The Rustlings port needs 25 topics, found ${originalTutorials.length}.`);
if (RUSTLINGS_TOPICS.reduce((total, topic) => total + topic.exercises.length, 0) !== 94) {
  throw new Error('The Rustlings port must account for all 94 upstream exercises.');
}

export const rustlingsPack = defineContentPack({
  id: 'rustlings-paths',
  title: 'Rustlings, rebuilt and preserved',
  description: 'Two ways to learn Rust from the same exercise tradition: Rustlings Rebuilt, a 16-mission modern course with 32 concept labs, compiler-error studies, retrieval practice, checkpoints and graded problems; and the complete official Rustlings 6.5.0 port, with all 94 exercises represented in Learn, 91 runnable editor labs and 3 Clippy files shown as source. A dedicated comparison marks what the modern path adds.',
  problems,
  tutorials,
  paths: [
    {
      id: 'rustlings-rebuilt',
      title: 'Rustlings Rebuilt',
      summary: 'The modern take: 16 missions, 32 runnable labs, a compiler-error study and retrieval card in every mission, and a graded problem that applies the mission’s mechanics on a fresh surface (the judge checks observable behavior). It covers variables through threads, macros, smart pointers, and a capstone without treating any topic as a one-line exercise.',
      language: 'rust',
      level: 'beginner',
      catalog: true,
      capstone: 'Finish with a compiler-guided report tool: parse lines, reject malformed input, aggregate with maps, order the output, and prove the behavior with tests. The capstone is a composition of the whole path, not a new syntax lesson.',
      stages: [
        {
          title: 'Stage 1 · Fluency with the compiler',
          summary: 'Bindings, functions, control flow, types, vectors, ownership, and borrowing. Four missions that turn diagnostics into a feedback loop.',
          goal: 'Read a first diagnostic, make a small repair, and explain the type or ownership rule behind it.',
          tutorials: ['rlm-01-first-contact', 'rlm-02-functions-flow', 'rlm-03-types-vectors', 'rlm-04-ownership'],
          problems: ['rlb-greet', 'rlb-clamp', 'rlb-running-total', 'rlb-longest-word']
        },
        {
          title: 'Stage 2 · Shape the data',
          summary: 'Structs, enums, Option, strings, modules, and hash maps. Learn to model a domain before choosing the algorithm.',
          goal: 'Represent alternatives and absence explicitly, keep APIs small, and choose the collection that fits the question.',
          tutorials: ['rlm-05-structs', 'rlm-06-enums-options', 'rlm-07-strings-modules', 'rlm-08-hashmaps'],
          problems: ['rlb-shape-area', 'rlb-parse-port', 'rlb-normalize', 'rlb-word-count']
        },
        {
          title: 'Stage 3 · Failure and abstraction',
          summary: 'Results, conversions, generics, traits, and lifetimes. Make failure part of the contract and abstraction part of the design.',
          goal: 'Propagate a typed error, write one implementation for a family of types, and explain a borrowed return value.',
          tutorials: ['rlm-09-errors-conversions', 'rlm-10-generics-traits', 'rlm-11-lifetimes'],
          problems: ['rlb-safe-divide', 'rlb-top-k', 'rlb-first-word']
        },
        {
          title: 'Stage 4 · Proof, systems, and shipping',
          summary: 'Tests, Clippy habits, iterators, smart pointers, threads, macros, and the capstone. Move from code that compiles to code that can be trusted.',
          goal: 'Prove behavior with tests, use a pipeline instead of manual state, and compose the whole path into a small tool.',
          tutorials: ['rlm-12-tests-clippy', 'rlm-13-iterators', 'rlm-14-smart-pointers', 'rlm-15-threads-macros', 'rlm-16-capstone'],
          problems: ['rlb-test-median', 'rlb-even-squares', 'rlb-shared-total', 'rlb-parallel-sum', 'rlb-capstone-report']
        }
      ]
    },
    {
      id: 'rustlings-original',
      title: 'Rustlings 6.5.0 · the official port',
      summary: 'The official Rustlings course, preserved: 25 topics, 94 upstream exercises, original hints, and a runnable editor lab for every test-based or program-based exercise. Three Clippy files are shown as source because this reader does not invoke Clippy.',
      language: 'rust',
      level: 'beginner',
      catalog: false,
      capstone: 'The three upstream quizzes are the original capstone. Re-solve them after the modern path and compare how much of the code you can now explain before changing it.',
      stages: [
        {
          title: 'Stage 1 · Foundations',
          summary: 'Intro, variables, functions, if, primitive types, and vectors. The original 24 exercises that establish the loop.',
          tutorials: ['rlo-00-intro', 'rlo-01-variables', 'rlo-02-functions', 'rlo-03-if', 'rlo-04-primitive-types', 'rlo-05-vecs'],
          problems: ['rlb-greet', 'rlb-clamp', 'rlb-running-total']
        },
        {
          title: 'Stage 2 · Ownership and data',
          summary: 'Move semantics, structs, enums, strings, and modules. Eighteen exercises about who owns what and how a value is shaped.',
          tutorials: ['rlo-06-move-semantics', 'rlo-07-structs', 'rlo-08-enums', 'rlo-09-strings', 'rlo-10-modules'],
          problems: ['rlb-longest-word', 'rlb-shape-area', 'rlb-parse-port']
        },
        {
          title: 'Stage 3 · Collections and failure',
          summary: 'Hash maps, Option, and error handling. Twelve exercises that make presence, absence, and failure explicit.',
          tutorials: ['rlo-11-hashmaps', 'rlo-12-options', 'rlo-13-error-handling'],
          problems: ['rlb-normalize', 'rlb-word-count', 'rlb-safe-divide']
        },
        {
          title: 'Stage 4 · Abstraction and evidence',
          summary: 'Generics, traits, lifetimes, tests, and iterators. Eighteen exercises on reusable contracts and executable evidence.',
          tutorials: ['rlo-14-generics', 'rlo-15-traits', 'rlo-16-lifetimes', 'rlo-17-tests', 'rlo-18-iterators'],
          problems: ['rlb-top-k', 'rlb-parallel-sum', 'rlb-capstone-report']
        },
        {
          title: 'Stage 5 · Systems and synthesis',
          summary: 'Smart pointers, threads, macros, Clippy, conversions, and the quizzes. The final 22 exercises connect the machinery to the rest of the language.',
          tutorials: ['rlo-19-smart-pointers', 'rlo-20-threads', 'rlo-21-macros', 'rlo-22-clippy', 'rlo-23-conversions', 'rlo-24-quizzes'],
          problems: ['rlb-greet', 'rlb-clamp', 'rlb-running-total', 'rlb-top-k', 'rlb-capstone-report']
        }
      ]
    }
  ]
});
