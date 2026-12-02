import { contentCurriculum, mergeContentPacks } from '../content-sdk.js';
import { rubyPack } from './ruby-path.js';
import { railsPack } from './rails-path.js';
import { rustPack } from './rust-path.js';
import { goPack } from './go-path.js';

/** Every shipped pack. Add a new pack here and it appears in Learn and practice. */
export const contentPacks = [rubyPack, railsPack, rustPack, goPack];

/** One validated pack for the app to consume. */
export const bundledContent = mergeContentPacks(contentPacks);

/** Learn tracks and lessons, in path order. */
export const bundledCurriculum = contentCurriculum(bundledContent);

/** Runnable problems authored with the SDK. */
export const bundledProblems = bundledContent.problems;
