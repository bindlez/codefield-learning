import { defineContentPack } from '../content-sdk.js';
import { tutorials as stage1Lessons } from './ruby-mastery/lessons-01-03.js';
import { tutorials as stage1bLessons } from './ruby-mastery/lessons-04-06.js';
import { tutorials as stage1cLessons } from './ruby-mastery/lessons-07-09.js';
import { tutorials as stage2Lessons } from './ruby-mastery/lessons-10-12.js';
import { tutorials as stage2bLessons } from './ruby-mastery/lessons-13-15.js';
import { tutorials as stage2cLessons } from './ruby-mastery/lessons-16-18.js';
import { tutorials as stage3Lessons } from './ruby-mastery/lessons-19-21.js';
import { tutorials as stage3bLessons } from './ruby-mastery/lessons-22-24.js';
import { tutorials as stage4Lessons } from './ruby-mastery/lessons-25-27.js';
import { tutorials as stage4bLessons } from './ruby-mastery/lessons-28-30.js';
import { problems as stage1Problems } from './ruby-mastery/problems-1.js';
import { problems as stage2Problems } from './ruby-mastery/problems-2.js';
import { problems as stage3Problems } from './ruby-mastery/problems-3.js';
import { problems as stage4Problems } from './ruby-mastery/problems-4.js';
import { labsByLesson } from './ruby-mastery/labs.js';

const tutorials = [
  ...stage1Lessons,
  ...stage1bLessons,
  ...stage1cLessons,
  ...stage2Lessons,
  ...stage2bLessons,
  ...stage2cLessons,
  ...stage3Lessons,
  ...stage3bLessons,
  ...stage4Lessons,
  ...stage4bLessons
];

const problems = [
  ...stage1Problems,
  ...stage2Problems,
  ...stage3Problems,
  ...stage4Problems
];

const tutorialsWithLabs = tutorials.map(tutorial => {
  const lab = labsByLesson[tutorial.id];
  if (!lab) return tutorial;
  const sections = [...tutorial.sections];
  const missionIndex = sections.findIndex(section => section?.type === 'callout' && section.title === '80-minute mission');
  sections.splice(missionIndex >= 0 ? missionIndex : sections.length, 0, { type: 'lab', ...lab });
  return { ...tutorial, sections };
});

export const rubyMasteryPack = defineContentPack({
  id: 'ruby-mastery-path',
  title: 'Ruby Mastery: 40 hours to dangerous',
  description: 'A complete 40-hour Ruby learning path built around the full chapter arc of Learn Enough Ruby to Be Dangerous: 30 focused missions, 30 editable Book Labs, 30 graded problems, retrieval practice, quizzes, checkpoints, sparks, loot, and four boss fights. Original explanations and exercises throughout.',
  problems,
  tutorials: tutorialsWithLabs,
  paths: [{
    id: 'ruby-mastery',
    title: 'Ruby Mastery',
    summary: 'Thirty 80-minute missions from the REPL to a live Sinatra app, with an editable Book Lab, retrieval practice, and a graded problem in every mission.',
    language: 'ruby',
    level: 'beginner',
    stages: [
      {
        title: 'Stage 1 · First contact',
        summary: 'The REPL, files, the web, strings, truth, arrays, and enumeration. Nine missions, 12 hours.',
        tutorials: [
          'rm-01-repl', 'rm-02-files', 'rm-03-first-web',
          'rm-04-strings', 'rm-05-truth', 'rm-06-string-iteration',
          'rm-07-arrays', 'rm-08-array-toolbox', 'rm-09-array-iteration'
        ],
        problems: [
          'rm-introduction', 'rm-command-greeting', 'rm-query-value',
          'rm-shout', 'rm-club-entry', 'rm-palindrome',
          'rm-word-slice', 'rm-leaderboard', 'rm-numbered-list'
        ]
      },
      {
        title: 'Stage 2 · Data and transformation',
        summary: 'Math, time, regexes, hashes, methods, blocks, map, select, and reduce. Nine missions, 12 hours.',
        tutorials: [
          'rm-10-math-time', 'rm-11-regex', 'rm-12-hashes',
          'rm-13-methods', 'rm-14-chaining', 'rm-15-blocks',
          'rm-16-map', 'rm-17-select', 'rm-18-reduce'
        ],
        problems: [
          'rm-duration', 'rm-extract-emails', 'rm-word-index',
          'rm-grade', 'rm-clean-tags', 'rm-batch-items',
          'rm-format-prices', 'rm-valid-events', 'rm-line-total'
        ]
      },
      {
        title: 'Stage 3 · Objects and engineering',
        summary: 'Objects, classes, modules, exceptions, files, gems, tests, and a boss fight. Six missions, 8 hours.',
        tutorials: [
          'rm-19-objects', 'rm-20-classes', 'rm-21-modules-errors',
          'rm-22-files', 'rm-23-gems', 'rm-24-testing'
        ],
        problems: [
          'rm-counter', 'rm-todo-report', 'rm-parse-integer',
          'rm-filter-logs', 'rm-gem-names', 'rm-temperature-average'
        ]
      },
      {
        title: 'Stage 4 · Web and capstone',
        summary: 'Shell tools, URLs, CLI/HTML, Sinatra, a web audit, and the final boss. Six missions, 8 hours.',
        tutorials: [
          'rm-25-shell', 'rm-26-urls', 'rm-27-cli-html',
          'rm-28-sinatra', 'rm-29-web-audit', 'rm-30-final'
        ],
        problems: [
          'rm-line-stats', 'rm-url-origin', 'rm-parse-options',
          'rm-route-response', 'rm-html-links', 'rm-order-summary'
        ]
      }
    ]
  }]
});
