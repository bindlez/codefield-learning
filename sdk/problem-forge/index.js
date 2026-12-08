/**
 * Codefield Problem Forge SDK
 *
 * A small authoring layer for guided problem paths. One declarative trail
 * produces:
 *   - validated, runnable problems (the same shape the Practice judge uses)
 *   - a tutorial for every stage (student-facing explanation, quiz, retrieval,
 *     and a runnable checkpoint)
 *   - a Content SDK path that links every stage to its problem
 *
 * The SDK has no browser dependencies. It layers on the existing problem
 * validator so a forged problem cannot drift away from the rest of Codefield.
 */

import { defineProblem, defineProblemSet } from '../../app/problem-sdk.js';

export const FORGE_FORMAT = 'codefield-problem-forge';
export const FORGE_VERSION = 1;

const SLUG_PATTERN = /^[a-z][a-z0-9-]*$/;
const LEVELS = new Set(['beginner', 'intermediate', 'advanced']);
const MAX_TEXT = 200000;

function fail(message) {
  throw new TypeError(message);
}

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function record(value, name) {
  if (!isRecord(value)) fail(name + ' must be an object');
  return value;
}

function text(value, name, { required = true, max = MAX_TEXT } = {}) {
  if (value === undefined || value === null || value === '') {
    if (required) fail(name + ' is required');
    return '';
  }
  if (typeof value !== 'string') fail(name + ' must be a string');
  const trimmed = value.trim();
  if (required && !trimmed) fail(name + ' is required');
  if (trimmed.length > max) fail(name + ' must be at most ' + max + ' characters');
  return trimmed;
}

function list(value, name) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) fail(name + ' must be an array');
  return value;
}

function stringList(value, name, { required = false, max = 200 } = {}) {
  const items = list(value, name).map((item, index) => text(item, name + '[' + index + ']', { max }));
  if (required && !items.length) fail(name + ' needs at least one entry');
  return items;
}

function integer(value, name, { min = 1, max = 600, fallback } = {}) {
  if (value === undefined || value === null || value === '') {
    if (fallback !== undefined) return fallback;
    fail(name + ' is required');
  }
  const number = Number(value);
  if (!Number.isInteger(number)) fail(name + ' must be an integer');
  if (number < min || number > max) fail(name + ' must be between ' + min + ' and ' + max);
  return number;
}

function slug(value, name) {
  const normalized = text(value, name, { max: 80 });
  if (!SLUG_PATTERN.test(normalized)) fail(name + ' must be a lowercase slug such as "keeper-lamp"');
  return normalized;
}

function normalizedAnswer(value, options) {
  let answer = value;
  if (typeof answer === 'string' && /^[A-Za-z]$/.test(answer)) {
    answer = answer.toUpperCase().charCodeAt(0) - 65;
  }
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) {
    fail('lesson.quiz.answer must point at one of the quiz options');
  }
  return answer;
}

function normalizeLesson(input, problem) {
  const lesson = record(input, 'lesson');
  const objectives = stringList(lesson.objectives, 'lesson.objectives', { required: true });
  const quiz = record(lesson.quiz, 'lesson.quiz');
  const options = stringList(quiz.options, 'lesson.quiz.options', { required: true });
  if (options.length < 2 || options.length > 6) {
    fail('lesson.quiz.options must contain between 2 and 6 entries');
  }
  if (new Set(options).size !== options.length) {
    fail('lesson.quiz.options must not repeat');
  }
  const retrieval = record(lesson.retrieval, 'lesson.retrieval');
  const checkpoint = record(lesson.checkpoint, 'lesson.checkpoint');
  const checkpointHints = stringList(checkpoint.hints, 'lesson.checkpoint.hints');

  return {
    title: text(lesson.title ?? problem.title, 'lesson.title', { max: 200 }),
    minutes: integer(lesson.minutes, 'lesson.minutes', { min: 5, max: 240, fallback: 15 }),
    objectives,
    concept: text(lesson.concept, 'lesson.concept'),
    worked: text(lesson.worked, 'lesson.worked'),
    trace: text(lesson.trace, 'lesson.trace'),
    quiz: {
      question: text(quiz.question, 'lesson.quiz.question'),
      options,
      answer: normalizedAnswer(quiz.answer, options),
      explain: text(quiz.explain, 'lesson.quiz.explain')
    },
    retrieval: {
      prompt: text(retrieval.prompt, 'lesson.retrieval.prompt'),
      answer: text(retrieval.answer, 'lesson.retrieval.answer'),
      hint: text(retrieval.hint, 'lesson.retrieval.hint', { required: false })
    },
    checkpoint: {
      prompt: text(checkpoint.prompt, 'lesson.checkpoint.prompt'),
      starter: text(checkpoint.starter, 'lesson.checkpoint.starter'),
      expected: text(checkpoint.expected, 'lesson.checkpoint.expected'),
      hints: checkpointHints,
      solution: text(checkpoint.solution, 'lesson.checkpoint.solution')
    },
    transfer: text(lesson.transfer, 'lesson.transfer')
  };
}

/**
 * Validate one problem plus the teaching material that turns it into a stage
 * of a guided path. The returned problem is plain data, ready for the judge.
 */
export function defineGuidedProblem(input) {
  const draft = record(input, 'guided problem');
  const { lesson: rawLesson, ...problemDraft } = draft;
  const problem = defineProblem(problemDraft);
  if (!problem.solution) fail('guided problem ' + problem.id + ' needs a reference solution');
  if (!problem.starter) fail('guided problem ' + problem.id + ' needs a starter');
  if (!problem.explanation) fail('guided problem ' + problem.id + ' needs an explanation');
  if (!problem.hints?.length) fail('guided problem ' + problem.id + ' needs at least one hint');
  if (!problem.examples?.length) fail('guided problem ' + problem.id + ' needs at least one example');
  if (!problem.constraints?.length) fail('guided problem ' + problem.id + ' needs at least one constraint');
  return { problem, lesson: normalizeLesson(rawLesson, problem) };
}

/** Validate a complete, ordered guided trail. */
export function defineGuidedTrail(input) {
  const draft = record(input, 'trail');
  const id = slug(draft.id, 'trail.id');
  const title = text(draft.title, 'trail.title', { max: 200 });
  const summary = text(draft.summary, 'trail.summary');
  const description = text(draft.description, 'trail.description');
  const language = slug(draft.language ?? 'javascript', 'trail.language');
  const level = text(draft.level ?? 'intermediate', 'trail.level', { max: 20 });
  if (!LEVELS.has(level)) fail('trail.level must be beginner, intermediate, or advanced');
  // Forged paths are reading-first by default: the concept, worked example,
  // trace, quiz, and recall should be visible before the practice handoff.
  const notesFirst = draft.notesFirst !== false;
  const catalog = draft.catalog === true;
  const capstone = text(draft.capstone, 'trail.capstone', { required: false });

  const rawStages = list(draft.stages, 'trail.stages');
  if (!rawStages.length) fail('trail ' + id + ' needs at least one stage');

  const stageIds = new Set();
  const problemIds = new Set();
  const stages = rawStages.map((rawStage, index) => {
    const stage = record(rawStage, 'trail.stages[' + index + ']');
    const stageId = slug(stage.id, 'trail.stages[' + index + '].id');
    if (stageIds.has(stageId)) fail('duplicate stage id "' + stageId + '"');
    stageIds.add(stageId);

    const stageTitle = text(stage.title, 'trail.stages[' + index + '].title', { max: 200 });
    const stageSummary = text(stage.summary, 'trail.stages[' + index + '].summary');
    const goal = text(stage.goal, 'trail.stages[' + index + '].goal');
    const problemDraft = record(stage.problem, 'trail.stages[' + index + '].problem');
    const lesson = stage.lesson ?? problemDraft.lesson;
    if (!lesson) fail('trail stage ' + stageId + ' needs a lesson');
    const guided = defineGuidedProblem({ ...problemDraft, lesson });
    if (problemIds.has(guided.problem.id)) {
      fail('duplicate problem id "' + guided.problem.id + '" in trail');
    }
    problemIds.add(guided.problem.id);
    return { id: stageId, title: stageTitle, summary: stageSummary, goal, lesson: guided.lesson, problem: guided.problem };
  });

  return {
    format: FORGE_FORMAT,
    version: FORGE_VERSION,
    id,
    title,
    summary,
    description,
    language,
    level,
    notesFirst,
    catalog,
    capstone,
    minutes: stages.reduce((total, stage) => total + stage.lesson.minutes, 0),
    stages,
    problems: stages.map(stage => stage.problem)
  };
}

/** Non-throwing validation for editor previews and authoring tools. */
export function validateGuidedTrail(input) {
  try {
    return { ok: true, trail: defineGuidedTrail(input), issues: [] };
  } catch (error) {
    return { ok: false, trail: null, issues: [error instanceof Error ? error.message : String(error)] };
  }
}

/** A runnable problem set for the existing Practice importer. */
export function forgeProblemSet(input) {
  return defineProblemSet(defineGuidedTrail(input).problems);
}

/**
 * Build a draft Codefield Content Pack. Pass the result to defineContentPack
 * (or readContentPack after exporting JSON) to validate the final pack.
 */
export function forgeContentPack(input) {
  const trail = defineGuidedTrail(input);
  const tutorials = trail.stages.map((stage) => {
    const lesson = stage.lesson;
    return {
      id: forgeTutorialId(trail.id, stage.id),
      title: lesson.title,
      summary: stage.summary,
      language: trail.language,
      level: trail.level,
      minutes: lesson.minutes,
      tags: [...new Set([...(stage.problem.tags || []), 'Guided problem'])],
      // The stage goal is authored separately from the lesson objectives, so
      // surface it as the first, learner-visible objective instead of dropping it.
      objectives: [...new Set([stage.goal, ...lesson.objectives])],
      sections: [
        { type: 'prose', text: lesson.concept },
        { type: 'callout', tone: 'note', title: 'Worked example', text: lesson.worked },
        { type: 'callout', tone: 'note', title: 'Trace it by hand', text: lesson.trace },
        { type: 'quiz', ...lesson.quiz },
        { type: 'retrieval', ...lesson.retrieval },
        { type: 'callout', tone: 'tip', title: 'Your turn', text: lesson.checkpoint.prompt },
        { type: 'callout', tone: 'note', title: 'Carry it forward', text: lesson.transfer }
      ],
      checkpoint: {
        prompt: lesson.checkpoint.prompt,
        starter: lesson.checkpoint.starter,
        expect: { kind: 'output', value: lesson.checkpoint.expected },
        hints: [...lesson.checkpoint.hints],
        solution: lesson.checkpoint.solution,
        language: trail.language
      },
      problem: stage.problem.id
    };
  });

  return {
    id: trail.id,
    title: trail.title,
    description: trail.description,
    problems: trail.problems.map(problem => ({ ...problem, language: problem.language || trail.language })),
    tutorials,
    paths: [{
      id: trail.id,
      title: trail.title,
      summary: trail.summary,
      language: trail.language,
      level: trail.level,
      notesFirst: trail.notesFirst,
      catalog: trail.catalog,
      capstone: trail.capstone,
      stages: trail.stages.map((stage, index) => ({
        title: 'Stage ' + (index + 1) + ' · ' + stage.title,
        summary: stage.summary,
        goal: stage.goal,
        tutorials: [forgeTutorialId(trail.id, stage.id)],
        problems: [stage.problem.id]
      }))
    }]
  };
}

/** Counts for a README, a CLI, or a content review. */
export function forgeOutline(input) {
  const trail = defineGuidedTrail(input);
  return {
    id: trail.id,
    title: trail.title,
    stages: trail.stages.length,
    problems: trail.problems.length,
    tutorials: trail.stages.length,
    minutes: trail.minutes,
    tests: trail.problems.reduce((total, problem) => total + problem.tests.length, 0),
    difficulties: trail.problems.reduce((counts, problem) => {
      counts[problem.difficulty] = (counts[problem.difficulty] || 0) + 1;
      return counts;
    }, {})
  };
}

export function forgeTutorialId(trailId, stageId) {
  return slug(trailId, 'trail id') + '-' + slug(stageId, 'stage id');
}
