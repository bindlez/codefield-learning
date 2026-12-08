/**
 * App entry point for the Open Learning Pack SDK.
 *
 * The universal implementation lives in sdk/learning-pack so it can be used
 * without the app. This module wires the Codefield content and problem
 * validators into the adapter and re-exports the standard API.
 */
import { createCodefieldAdapter } from '../sdk/learning-pack/codefield.js';
import { defineContentPack, readContentPack } from './content-sdk.js';
import { makeProblemPack, readProblemPack } from './problem-sdk.js';

export * from '../sdk/learning-pack/index.js';

const adapter = createCodefieldAdapter({
  defineContentPack,
  readContentPack,
  makeProblemPack,
  readProblemPack
});

export const {
  contentPackFormat,
  problemPackFormat,
  fromContentPack,
  toContentPack,
  fromProblemPack,
  toProblemPack,
  readAnyLearningPack,
  importAnyLearningPack
} = adapter;
