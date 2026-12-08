import { defineContentPack } from '../content-sdk.js';
import { tutorials as foundationTutorials } from './learning-to-learn/lessons-01-05.js';
import { tutorials as applicationTutorials } from './learning-to-learn/lessons-06-10.js';

const tutorials = [...foundationTutorials, ...applicationTutorials];

const tutorialIds = new Set(tutorials.map(tutorial => tutorial.id));
if (tutorialIds.size !== tutorials.length) throw new Error('Learning to Learn has duplicate tutorial ids.');
if (tutorials.length !== 10) throw new Error('Learning to Learn needs exactly ten lessons.');

const stages = [
  {
    title: 'Stage 1 · See the machine',
    summary: 'Build a working model of attention, working memory, and the learning loop. Replace the habits that create fluency with the ones that create retrieval.',
    tutorials: ['ltl-01-loop', 'ltl-02-working-memory', 'ltl-03-attention']
  },
  {
    title: 'Stage 2 · Make it stick',
    summary: 'Encode with meaning, retrieve from memory, and return after a delay. The strongest evidence in learning science lives in this stage.',
    tutorials: ['ltl-04-meaning', 'ltl-05-retrieval', 'ltl-06-spacing']
  },
  {
    title: 'Stage 3 · Make it transfer',
    summary: 'Mix similar problems so you practise choosing, then build a feedback loop that turns errors into the next target.',
    tutorials: ['ltl-07-interleaving', 'ltl-08-feedback']
  },
  {
    title: 'Stage 4 · Make it yours',
    summary: 'Calibrate your confidence and design a weekly system that survives a bad day. This is where the course becomes a practice.',
    tutorials: ['ltl-09-metacognition', 'ltl-10-system']
  }
];

export const learningToLearnPack = defineContentPack({
  id: 'learning-to-learn',
  title: 'Learning to Learn',
  description: 'A ten-part, evidence-grounded course in attention, memory, retrieval, spacing, interleaving, feedback, metacognition, and sustainable practice. Built around the Codefield Study Board and the Learning Lab.',
  problems: [],
  tutorials,
  paths: [
    {
      id: 'learning-to-learn',
      title: 'Learning to Learn',
      summary: 'Ten lessons on how learning actually works, with retrieval prompts, worked examples, myth checks, and a reflective checkpoint in every lesson.',
      language: 'learning',
      level: 'beginner',
      stages
    }
  ]
});
