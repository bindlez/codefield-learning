import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {RUST_ATLAS, RUST_ATLAS_STOP_COUNT} from '../app/rust-atlas.js';
import {referenceFor} from '../app/reference-docs.js';
import {RUST_ATLAS_COURSE_HREF, RUST_ATLAS_DOC, RUST_ATLAS_HREF, applyRustAtlasVisibility, showRustAtlasFor} from '../app/rust-atlas-link.js';
import {curriculumIndex} from '../app/content/curriculum-index.js';
import {isAllowedDocsUrl} from '../server/docs.js';

const rust = referenceFor('rust');
const trustedHosts = new Set([
  'doc.rust-lang.org',
  'rust-lang.github.io',
  'docs.rust-embedded.org',
  'rustwasm.github.io',
  'nnethercote.github.io',
  'marabos.nl',
  'rust-unofficial.github.io',
  'google.github.io',
  'rust-exercises.com',
  'github.com',
  'tokio.rs',
  'docs.rs',
  'this-week-in-rust.org',
  'users.rust-lang.org',
  'www.lurklurk.org',
  'play.rust-lang.org'
]);
const hasRust = spawnSync('rustc', ['--version'], { encoding: 'utf8', windowsHide: true }).status === 0;
const executable = process.platform === 'win32' ? 'program.exe' : 'program';

function runRust(source) {
  const directory = mkdtempSync(join(tmpdir(), 'cf-rust-atlas-'));
  try {
    writeFileSync(join(directory, 'main.rs'), source);
    const build = spawnSync('rustc', ['--edition=2021', 'main.rs', '-o', executable], {
      cwd: directory, encoding: 'utf8', timeout: 90000, windowsHide: true
    });
    if (build.status !== 0) return { ok: false, output: build.stdout || '', error: build.stderr || 'rustc failed' };
    const result = spawnSync(join(directory, executable), [], {
      cwd: directory, encoding: 'utf8', timeout: 90000, windowsHide: true
    });
    return { ok: result.status === 0, output: result.stdout || '', error: result.stderr || '' };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

test('the Rust Atlas has complete, ordered routes and a plan', () => {
  assert.equal(RUST_ATLAS.routes.length, 7);
  assert.ok(RUST_ATLAS.lede.length > 180);
  assert.equal(RUST_ATLAS_STOP_COUNT, RUST_ATLAS.routes.reduce((total, route) => total + route.steps.length, 0));
  assert.equal(RUST_ATLAS_STOP_COUNT, 32, `atlas has ${RUST_ATLAS_STOP_COUNT} stops`);

  const ids = new Set();
  const urls = new Set();
  for (const [index, route] of RUST_ATLAS.routes.entries()) {
    assert.equal(route.number, String(index + 1).padStart(2, '0'), route.id);
    assert.equal(ids.has(route.id), false, `duplicate route ${route.id}`);
    ids.add(route.id);
    assert.ok(route.title.length > 5, route.id);
    assert.ok(route.summary.length > 60, `${route.id} summary`);
    assert.ok(route.outcome.length > 50, `${route.id} outcome`);
    assert.ok(route.steps.length >= 4, `${route.id} has enough stops`);
    for (const step of route.steps) {
      assert.ok(step.kind.length > 2, `${route.id} step kind`);
      assert.ok(step.title.length > 3, `${route.id} step title`);
      assert.ok(step.note.length > 60, `${route.id} ${step.title} note`);
      assert.ok(step.exercise.length > 50, `${route.id} ${step.title} exercise`);
      assert.equal(urls.has(step.url), false, `duplicate atlas URL ${step.url}`);
      urls.add(step.url);
      const url = new URL(step.url);
      assert.equal(url.protocol, 'https:', step.url);
      assert.equal(trustedHosts.has(url.hostname), true, `${step.url} is a trusted source`);
    }
    if (route.example) {
      assert.ok(rust.examples.some(example => example.title === route.example), `${route.id} example resolves`);
    }
  }

  assert.equal(RUST_ATLAS.plan.length, 4);
  for (const week of RUST_ATLAS.plan) {
    assert.match(week.week, /^Week [1-4]$/);
    assert.ok(week.focus.length > 4, `${week.week} focus`);
    for (const field of ['read', 'build', 'proof']) assert.ok(week[field].length > 10, `${week.week} ${field}`);
  }

  assert.equal(RUST_ATLAS.routes.filter(route => route.example).length, 6);
  assert.equal(RUST_ATLAS.drills.length, 6);
  for (const drill of RUST_ATLAS.drills) {
    assert.ok(drill.title.length > 5, drill.title);
    assert.ok(drill.brief.length > 50, drill.title);
    assert.ok(drill.rules.length >= 3, drill.title);
    assert.ok(drill.proof.length > 30, drill.title);
  }
});

test('the Rust shelf is deep enough to support the atlas', () => {
  const pages = rust.groups.flatMap(group => group.pages);
  assert.equal(pages.length, 48, `Rust shelf has ${pages.length} pages`);
  assert.equal(rust.examples.length, 9, `Rust shelf has ${rust.examples.length} examples`);
  for (const page of pages) assert.equal(isAllowedDocsUrl(page.url), true, page.url);
  for (const example of rust.examples) {
    assert.ok(example.title, 'example title');
    assert.ok(example.caption.length > 20, `${example.title} caption`);
    assert.ok(example.code.trim().length > 20, `${example.title} code`);
  }
  assert.equal(pages.some(page => page.url === 'https://doc.rust-lang.org/nomicon/'), true);
  assert.equal(rust.examples.some(example => example.title === 'Async from first principles'), true);
});

test('the atlas and course links stay centralized and avoid dead path parameters', () => {
  assert.equal(RUST_ATLAS_DOC, 'codefield://atlas');
  const page = new URL(RUST_ATLAS_HREF, 'http://localhost/app/learn.html');
  assert.equal(page.pathname, '/app/language-reference.html');
  assert.equal(page.searchParams.get('language'), 'rust');
  assert.equal(page.searchParams.get('doc'), RUST_ATLAS_DOC);
  assert.equal(page.searchParams.has('path'), false);
  const course = new URL(RUST_ATLAS_COURSE_HREF, 'http://localhost/app/language-reference.html');
  assert.equal(course.pathname, '/app/learn.html');
  assert.equal(course.searchParams.get('lesson'), 'rsd-01-cargo');
  assert.equal(course.searchParams.get('language'), 'rust');
  assert.equal(course.searchParams.has('path'), false);
  assert.equal(showRustAtlasFor({language: 'rust'}), true);
  assert.equal(showRustAtlasFor({language: 'go'}), false);
  assert.equal(showRustAtlasFor(null), false);
  const link = {hidden: true, style: {display: 'none'}};
  assert.equal(applyRustAtlasVisibility(link, {language: 'rust'}), true);
  assert.equal(link.hidden, false);
  assert.equal(link.style.display, 'inline-flex');
  assert.equal(applyRustAtlasVisibility(link, {language: 'go'}), false);
  assert.equal(link.hidden, true);
  assert.equal(link.style.display, 'none');
  const deepPath = curriculumIndex.tracks.find(track => track.id === 'rust-deep');
  assert.ok(deepPath, 'Rust Deep Path track exists');
  assert.ok(deepPath.lessonIds.includes('rsd-01-cargo'), 'CTA lesson exists in the track');
  assert.ok(curriculumIndex.lessons.some(lesson => lesson.id === 'rsd-01-cargo'), 'CTA lesson exists in the curriculum');
});

test('every Rust Atlas example compiles and runs', { skip: !hasRust }, () => {
  for (const example of rust.examples) {
    const result = runRust(example.code);
    assert.ok(result.ok, `${example.title}\n${result.error}`);
    assert.ok(result.output.trim().length > 0, `${example.title} produced output`);
  }
});
