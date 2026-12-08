// Presentation data for the Learning Lab, derived from the generated
// single-course index. The lab page should not own a second copy of lesson
// order, durations, or stage summaries, and it should not download the
// 310 KB full curriculum index just to render ten cards.

import { learningLabIndex } from './content/learning-lab-index.js';

const track = learningLabIndex.track;
const lessonsById = new Map(learningLabIndex.lessons.map(lesson => [lesson.id, lesson]));

const firstSentence = text => {
  const match = String(text).match(/^.*?[.!?](?:\s|$)/);
  return (match ? match[0] : String(text)).trim();
};

export const EXPERIMENT_COUNT = 6;

const stageFor = id => track.stages.find(stage => stage.lessonIds.includes(id));

export const STAGES = track.stages.map((stage, index) => ({
  number: index + 1,
  title: stage.title.replace(/^Stage \d+ · /, ''),
  summary: stage.summary
}));

export const LESSONS = track.lessonIds.map((id, index) => {
  const lesson = lessonsById.get(id);
  const stage = stageFor(id);
  return {
    n: String(index + 1).padStart(2, '0'),
    stage: stage.title.replace(/^Stage \d+ · /, ''),
    title: lesson.title.replace(/^\d+ · /, ''),
    blurb: firstSentence(lesson.summary),
    minutes: lesson.minutes,
    id
  };
});

export const COURSE_HOURS = Math.round(LESSONS.reduce((total, lesson) => total + lesson.minutes, 0) / 60);

export const COURSE_META = [
  `${STAGES.length} stages`,
  `${LESSONS.length} lessons`,
  `${EXPERIMENT_COUNT} experiments`,
  `about ${COURSE_HOURS} hours`
].join(' · ');

export const LAB_FACTS = {
  lessons: LESSONS.length,
  experiments: EXPERIMENT_COUNT,
  hours: `~${COURSE_HOURS} hrs`
};

export function courseMetaLabel(completedCount = 0) {
  return completedCount ? `${COURSE_META} · ${completedCount} of ${LESSONS.length} complete` : COURSE_META;
}

export function courseStart(completed = {}) {
  const doneCount = LESSONS.filter(lesson => completed[lesson.id]).length;
  const firstIncomplete = LESSONS.find(lesson => !completed[lesson.id]);
  return {
    doneCount,
    lessonId: firstIncomplete?.id || LESSONS[LESSONS.length - 1].id,
    label: doneCount === LESSONS.length
      ? 'Review the capstone'
      : firstIncomplete && firstIncomplete !== LESSONS[0]
        ? `Continue lesson ${firstIncomplete.n}`
        : 'Start lesson 01'
  };
}

export const SOURCES = [
  ['Dunlosky et al. (2013), Improving Students’ Learning With Effective Learning Techniques', 'https://journals.sagepub.com/doi/full/10.1177/1529100612453266'],
  ['Carpenter, Pan & Butler (2022), The science of effective learning with spacing and retrieval practice', 'https://www.nature.com/articles/s44159-022-00089-1'],
  ['Pashler et al. (2008), Learning Styles: Concepts and Evidence', 'https://journals.sagepub.com/doi/full/10.1111/j.1539-6053.2009.01038.x'],
  ['Brunmair & Richter (2019), Similarity matters: a meta-analysis of interleaved learning', 'https://psycnet.apa.org/record/2019-57442-001'],
  ['Bisra et al. (2018), Inducing Self-Explanation: a Meta-Analysis', 'https://link.springer.com/article/10.1007/s10648-018-9434-x'],
  ['Sweller, van Merriënboer & Paas (2019), Cognitive Architecture and Instructional Design: 20 Years Later', 'https://link.springer.com/article/10.1007/s10648-019-09465-5'],
  ['Sleep’s contribution to memory formation (2025)', 'https://journals.physiology.org/doi/full/10.1152/physrev.00054.2024'],
  ['Macnamara, Hambrick & Oswald (2014), Deliberate Practice and Performance', 'https://journals.sagepub.com/doi/full/10.1177/0956797614535810'],
  ['Implementation intentions: 642 tests (2024)', 'https://www.tandfonline.com/doi/full/10.1080/10463283.2024.2334563'],
  ['Yang et al. (2023), Mind the Gap Between Comprehension and Metacomprehension', 'https://journals.sagepub.com/doi/10.3102/00346543221094083']
];