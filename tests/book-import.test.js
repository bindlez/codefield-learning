import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBookDraft,
  buildDocumentFromEpubSections,
  buildDocumentFromPdfPages,
  inferBookLanguage,
  inferCodeLanguage,
  isRunnableCode,
  pdfItemsToLines,
  splitTranscript
} from '../app/book-document.js';
import { normalizeBookPack, validateBookPack } from '../sdk/book-pack/index.js';
import { CODE_LANGUAGES, CODE_LANGUAGE_OPTIONS } from '../app/code-languages.js';
import { languages } from '../app/languages.js';

function pdfLine(text, fontName, fontSize, y, x = 50) {
  return { text, fontName, fontSize, x, y, page: 1 };
}

function samplePages() {
  return [{
    number: 1,
    width: 612,
    height: 792,
    lines: [
      pdfLine('Chapter 1', 'Heading', 30, 700),
      pdfLine('Hello, World!', 'Heading', 30, 660),
      pdfLine('1.1 Ruby in a REPL', 'Heading', 15, 600),
      pdfLine('Ruby reads and evaluates a line of code, then prints the result.', 'Body', 15, 570),
      pdfLine('This is still ordinary prose in the chapter.', 'Body', 15, 550),
      pdfLine('Listing 1.1: A greeting in Ruby.', 'Caption', 15, 510),
      pdfLine('puts "hello, world!"', 'Code', 11.5, 480),
      pdfLine('1.2.1 Exercises', 'Heading', 15, 430),
      pdfLine('1. What does puts return after printing?', 'Body', 15, 405),
      pdfLine('Hint: It returns nil, not the string.', 'Body', 15, 385),
      pdfLine('$ ruby hello.rb', 'Code', 11.5, 350),
      pdfLine('2. Change the greeting and run it again.', 'Body', 15, 310)
    ]
  }];
}

test('PDF items become visual lines with word spacing', () => {
  const items = [
    { str: 'Hello', fontName: 'Body', height: 12, width: 30, transform: [1, 0, 0, 1, 50, 700] },
    { str: 'world', fontName: 'Body', height: 12, width: 30, transform: [1, 0, 0, 1, 92, 700] },
    { str: 'again', fontName: 'Body', height: 12, width: 30, transform: [1, 0, 0, 1, 50, 680] }
  ];
  const lines = pdfItemsToLines(items, { page: 3, view: [0, 0, 612, 792] });
  assert.equal(lines.length, 2);
  assert.equal(lines[0].text, 'Hello world');
  assert.equal(lines[0].page, 3);
  assert.equal(lines[0].fontName, 'Body');
  assert.equal(lines[0].fontSize, 12);
});

test('PDF extraction finds chapters, prose, code captions and explicit exercises', () => {
  const document = buildDocumentFromPdfPages(samplePages(), {
    format: 'pdf',
    title: 'A Small Ruby Book',
    author: 'A. Writer',
    fileName: 'small.pdf'
  });
  assert.equal(document.blocks.some(block => block.type === 'code'), true);
  assert.equal(document.blocks.some(block => block.type === 'code' && block.caption), true);
  const pack = normalizeBookPack(buildBookDraft(document, { language: 'ruby' }));
  assert.equal(validateBookPack(pack).ok, true);
  assert.equal(pack.chapters.length, 1);
  assert.equal(pack.chapters[0].title, 'Hello, World!');
  const sections = pack.chapters[0].sections;
  assert.ok(sections.some(section => section.type === 'prose' && /evaluates a line/.test(section.text)));
  assert.equal(sections.filter(section => section.type === 'prose').map(section => section.text).join(' ').match(/ordinary prose/g)?.length, 1);
  const code = sections.find(section => section.type === 'code');
  assert.ok(code);
  assert.equal(code.caption, 'Listing 1.1: A greeting in Ruby.');
  assert.equal(code.language, 'ruby');
  assert.equal(code.runnable, true);
  assert.equal(code.code, 'puts "hello, world!"');
  const checkpoints = sections.filter(section => section.type === 'checkpoint');
  assert.equal(checkpoints.length, 2);
  assert.match(checkpoints[0].prompt, /What does puts return/);
  assert.deepEqual(checkpoints[0].hints, ['It returns nil, not the string.']);
  assert.equal(checkpoints[0].verification, 'manual');
  assert.match(checkpoints[1].prompt, /Change the greeting/);
});

test('transcript output stays out of code snippets', () => {
  const document = buildDocumentFromPdfPages([{
    number: 1,
    width: 612,
    height: 792,
    lines: [
      pdfLine('Chapter 1', 'Heading', 30, 700),
      pdfLine('Hello, World!', 'Heading', 30, 660),
      pdfLine('Listing 1.3: A greeting in irb.', 'Caption', 15, 620),
      pdfLine('>> puts "hello, world!"', 'Code', 11.5, 590),
      pdfLine('hello, world!', 'Code', 11.5, 570),
      pdfLine('=> nil', 'Code', 11.5, 550)
    ]
  }], { format: 'pdf', title: 'Transcript Book', author: 'Writer', fileName: 'transcript.pdf' });

  const codeBlocks = document.blocks.filter(block => block.type === 'code');
  assert.equal(codeBlocks.length, 1);
  assert.equal(codeBlocks[0].text, 'puts "hello, world!"');
  const output = document.blocks.find(block => block.type === 'text' && block.output);
  assert.equal(output.text, '=> nil');
  assert.equal(document.blocks.some(block => block.type === 'code' && /^(?:hello, world!|=> nil)$/m.test(block.text)), false);

  const pack = normalizeBookPack(buildBookDraft(document, { language: 'ruby' }));
  const code = pack.chapters[0].sections.find(section => section.type === 'code');
  assert.equal(code.code, 'puts "hello, world!"');
  assert.equal(code.runnable, true);
  const prose = pack.chapters[0].sections.filter(section => section.type === 'prose').map(section => section.text).join('\n');
  assert.match(prose, /hello, world!/);
  assert.match(prose, /=> nil/);
});

test('transcript splitting keeps prompts out of code and leaves pure code alone', () => {
  assert.deepEqual(splitTranscript('$ ruby -v\nruby 3.1.1p18 [x86_64-linux]'), {
    code: 'ruby -v',
    output: 'ruby 3.1.1p18 [x86_64-linux]'
  });
  assert.deepEqual(splitTranscript('=> nil'), { code: '', output: '=> nil' });
  assert.deepEqual(splitTranscript('x = 1 #=> 1'), { code: 'x = 1 #=> 1', output: '' });
  assert.deepEqual(splitTranscript('puts "hello"'), { code: 'puts "hello"', output: '' });
});

test('PDF chapter titles wrap across display lines without becoming chapters', () => {
  const document = buildDocumentFromPdfPages([{
    number: 1,
    width: 612,
    height: 792,
    lines: [
      pdfLine('Chapter 8', 'Heading', 30, 700),
      pdfLine('Testing and Test-Driven', 'Heading', 30, 660),
      pdfLine('Development', 'Heading', 30, 620),
      pdfLine('8.1 Setup', 'Heading', 21, 560),
      pdfLine('Chapter 2.) is a cross-reference, not a chapter heading.', 'Body', 15, 530),
      pdfLine('The setup is deterministic and local.', 'Body', 15, 510)
    ]
  }], { format: 'pdf', title: 'Wrapped Chapter Book', author: 'Writer', fileName: 'wrapped.pdf' });
  const pack = normalizeBookPack(buildBookDraft(document, { language: 'ruby' }));
  assert.equal(pack.chapters.length, 1);
  assert.equal(pack.chapters[0].title, 'Testing and Test-Driven Development');
  assert.equal(pack.chapters[0].number, 8);
  const prose = pack.chapters[0].sections.filter(section => section.type === 'prose').map(section => section.text).join(' ');
  assert.match(prose, /Chapter 2\.\) is a cross-reference/);
  assert.equal(prose.match(/setup is deterministic/g)?.length, 1);
});

test('EPUB sections preserve heading, prose, and code blocks', () => {
  const document = buildDocumentFromEpubSections([{
    title: 'A First Chapter',
    blocks: [
      { type: 'heading', text: 'A First Chapter', level: 1 },
      { type: 'text', text: 'EPUB prose stays prose.' },
      { type: 'code', text: 'def greet\n  puts "hello"\nend' }
    ]
  }], { format: 'epub', title: 'EPUB Book', author: 'Writer', language: 'ruby', fileName: 'book.epub' });
  const pack = normalizeBookPack(buildBookDraft(document, { language: 'ruby' }));
  assert.equal(pack.chapters.length, 1);
  assert.equal(pack.chapters[0].title, 'A First Chapter');
  assert.equal(pack.chapters[0].sections.some(section => section.type === 'code'), true);
  assert.equal(pack.source.format, 'epub');
});

test('Book Studio language options stay aligned with the runner', () => {
  assert.deepEqual(Object.keys(CODE_LANGUAGES).sort(), Object.keys(languages).sort());
  assert.deepEqual(
    CODE_LANGUAGE_OPTIONS.map(([id, label]) => [id, label]).sort(),
    Object.entries(languages).sort()
  );
  assert.deepEqual(CODE_LANGUAGE_OPTIONS.map(([id]) => id).sort(), Object.keys(CODE_LANGUAGES).sort());
});

test('language and runnable inference are deterministic and conservative', () => {
  assert.equal(inferBookLanguage({ title: 'Learn Enough Ruby to Be Dangerous' }), 'ruby');
  assert.equal(inferBookLanguage({ title: 'Python from the Ground Up' }), 'python');
  assert.equal(inferCodeLanguage('puts "hi"', 'ruby'), 'ruby');
  assert.equal(inferCodeLanguage('$ bundle install', 'ruby'), 'shell');
  assert.equal(inferCodeLanguage('cd app\nbundle install', 'ruby'), 'shell');
  assert.equal(inferCodeLanguage('console.log("hi")', 'javascript'), 'javascript');
  assert.equal(inferCodeLanguage('fn main() { println!("hi"); }', 'rust'), 'rust');
  assert.equal(isRunnableCode('puts "hello"', 'ruby'), true);
  assert.equal(isRunnableCode('$ ruby hello.rb', 'ruby'), false);
  assert.equal(isRunnableCode('echo hello', 'shell'), false);
  assert.equal(isRunnableCode('touch hello.rb', 'ruby'), false);
  assert.equal(isRunnableCode('', 'ruby'), false);
});
