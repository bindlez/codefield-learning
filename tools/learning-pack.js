#!/usr/bin/env node
/**
 * Open Learning Pack CLI
 *
 *   node tools/learning-pack.js validate <file>
 *   node tools/learning-pack.js stats <file>
 *   node tools/learning-pack.js outline <file>
 *   node tools/learning-pack.js convert <file> --to universal|content|problem [--out file]
 *   node tools/learning-pack.js merge <files...> [--id id] [--title title] [--out file]
 *   node tools/learning-pack.js scaffold --id id --title title [--language ruby] [--level beginner] [--out file]
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  LearningPackError,
  createLearningPackDraft,
  exportLearningPack,
  learningPackOutline,
  learningPackStats,
  mergeLearningPacks
} from '../sdk/learning-pack/index.js';
import { createCodefieldAdapter } from '../sdk/learning-pack/codefield.js';
import { defineContentPack, readContentPack } from '../app/content-sdk.js';
import { makeProblemPack, readProblemPack } from '../app/problem-sdk.js';

const adapter = createCodefieldAdapter({
  defineContentPack,
  readContentPack,
  makeProblemPack,
  readProblemPack
});

function usage() {
  console.log(`Open Learning Pack CLI

Usage:
  node tools/learning-pack.js validate <file>
  node tools/learning-pack.js stats <file>
  node tools/learning-pack.js outline <file>
  node tools/learning-pack.js convert <file> --to universal|content|problem [--out file]
  node tools/learning-pack.js merge <files...> [--id id] [--title title] [--out file]
  node tools/learning-pack.js scaffold --id id --title title [--language ruby] [--level beginner] [--out file]

A JSON file may be a standard .learning-pack.json (format
"open-learning-pack", version 1), a legacy codefield-content-pack, or a
legacy codefield-problem-pack. For authored JavaScript modules, use
'node tools/validate-content.js' first. Output defaults to stdout.`);
}

function parseArguments(argv) {
  const args = [...argv];
  const command = args[0] === '--help' || args[0] === '-h'
    ? 'help'
    : args.shift() || 'help';
  const positional = [];
  const flags = {};
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (!argument.startsWith('--')) {
      positional.push(argument);
      continue;
    }
    const key = argument.slice(2);
    if (key === 'help') {
      flags.help = true;
      continue;
    }
    const value = args[index + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`--${key} needs a value`);
    }
    flags[key] = value;
    index += 1;
  }
  return { command, positional, flags };
}

function readSource(file) {
  if (!file) throw new Error('A pack file is required');
  const absolute = path.resolve(file);
  if (!fs.existsSync(absolute)) throw new Error('No such file: ' + file);
  return fs.readFileSync(absolute, 'utf8');
}

function writeOutput(value, file) {
  if (!file) {
    process.stdout.write(value.endsWith('\n') ? value : value + '\n');
    return;
  }
  const absolute = path.resolve(file);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, value.endsWith('\n') ? value : value + '\n');
  console.log('Wrote ' + path.relative(process.cwd(), absolute));
}

function printIssues(error) {
  if (error instanceof LearningPackError) {
    for (const issue of error.issues) {
      console.error('✗ ' + (issue.path ? issue.path + ': ' : '') + issue.message);
    }
    return;
  }
  console.error('✗ ' + (error instanceof Error ? error.message : String(error)));
}

function statsLine(stats) {
  return `${stats.tutorials} tutorial${stats.tutorials === 1 ? '' : 's'} · ` +
    `${stats.problems} problem${stats.problems === 1 ? '' : 's'} · ` +
    `${stats.problemSets} set${stats.problemSets === 1 ? '' : 's'} · ` +
    `${stats.paths} path${stats.paths === 1 ? '' : 's'} · ` +
    `${stats.minutes} tutorial min · ${stats.tests} test${stats.tests === 1 ? '' : 's'}`;
}

function printOutline(pack) {
  const outline = learningPackOutline(pack);
  console.log(`${outline.title} (${outline.id})`);
  if (!outline.paths.length) console.log('  No paths (standalone tutorials and practice).');
  for (const pathItem of outline.paths) {
    console.log(`\nPath: ${pathItem.title} (${pathItem.id})`);
    for (const stage of pathItem.stages) {
      console.log(`  ${stage.title}`);
      for (const tutorial of stage.tutorials) {
        console.log(`    · ${tutorial.id} — ${tutorial.title} (${tutorial.minutes} min)`);
      }
      for (const problem of stage.problems) {
        console.log(`    ✎ ${problem.id} — ${problem.title} [${problem.difficulty}]`);
      }
      for (const set of stage.problemSets) {
        console.log(`    ▣ ${set.id} — ${set.title} (${set.problems} problems)`);
      }
    }
  }
  if (outline.problemSets.length) {
    const referenced = new Set(outline.paths.flatMap(path =>
      path.stages.flatMap(stage => stage.problemSets.map(set => set.id))
    ));
    const reusable = outline.problemSets.filter(set => !referenced.has(set.id));
    if (reusable.length) {
      console.log('\nReusable problem sets:');
      for (const set of reusable) console.log(`  ${set.id} — ${set.title} (${set.problems} problems)`);
    }
  }
  if (outline.unassignedTutorials.length) {
    console.log(outline.paths.length ? '\nTutorials outside every path:' : '\nStandalone tutorials:');
    for (const tutorial of outline.unassignedTutorials) console.log(`  ${tutorial.id} — ${tutorial.title}`);
  }
  if (outline.glossary.length) console.log('\nGlossary: ' + outline.glossary.join(', '));
}

function main() {
  const { command, positional, flags } = parseArguments(process.argv.slice(2));
  if (command === 'help' || flags.help) {
    usage();
    return;
  }

  if (command === 'validate') {
    const pack = adapter.readAnyLearningPack(readSource(positional[0]));
    const stats = learningPackStats(pack);
    console.log(`✓ ${pack.title} (${pack.id})`);
    console.log('  ' + statsLine(stats));
    if (stats.languages.length) console.log('  languages: ' + stats.languages.join(', '));
    return;
  }

  if (command === 'stats') {
    const pack = adapter.readAnyLearningPack(readSource(positional[0]));
    console.log(JSON.stringify(learningPackStats(pack), null, 2));
    return;
  }

  if (command === 'outline') {
    printOutline(adapter.readAnyLearningPack(readSource(positional[0])));
    return;
  }

  if (command === 'convert') {
    const pack = adapter.readAnyLearningPack(readSource(positional[0]));
    const target = flags.to || 'universal';
    if (target === 'universal') {
      writeOutput(exportLearningPack(pack), flags.out);
      return;
    }
    if (target === 'content') {
      writeOutput(JSON.stringify(adapter.toContentPack(pack), null, 2), flags.out);
      return;
    }
    if (target === 'problem') {
      writeOutput(JSON.stringify(adapter.toProblemPack(pack), null, 2), flags.out);
      return;
    }
    throw new Error('--to must be universal, content, or problem');
  }

  if (command === 'merge') {
    if (positional.length < 1) throw new Error('merge needs at least one file');
    const packs = positional.map(file => adapter.readAnyLearningPack(readSource(file)));
    const merged = mergeLearningPacks(packs, {
      ...(flags.id ? { id: flags.id } : {}),
      ...(flags.title ? { title: flags.title } : {})
    });
    writeOutput(exportLearningPack(merged), flags.out);
    return;
  }

  if (command === 'scaffold') {
    if (!flags.title) throw new Error('scaffold needs --title');
    const draft = createLearningPackDraft({
      id: flags.id,
      title: flags.title,
      language: flags.language || 'ruby',
      level: flags.level || 'beginner'
    });
    writeOutput(JSON.stringify(draft, null, 2), flags.out);
    return;
  }

  throw new Error('Unknown command "' + command + '". Run with --help.');
}

try {
  main();
} catch (error) {
  printIssues(error);
  process.exitCode = 1;
}
