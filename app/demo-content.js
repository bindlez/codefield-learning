// Phase One demo content.
//
// This file is intentionally data-only. The demo page owns the interaction;
// this file owns the words, timings, and the program the demo runs.

export const DEMO = {
  version: 'phase-one',
  title: 'See your code think.',
  subtitle: 'A live coding surface for the first fifteen minutes.',
  filename: 'peak-scan.js',
  language: 'javascript',
  code: `const signal = [2, 6, 3, 9, 4, 8, 1];
const peaks = [];

for (let i = 1; i < signal.length - 1; i += 1) {
  const left = signal[i - 1];
  const center = signal[i];
  const right = signal[i + 1];

  if (center > left && center > right) {
    peaks.push(center);
  }
}

console.log(peaks);`,
  expectedOutput: '[6, 9, 8]',
  expectedPeaks: 3,
  expectedFrames: 39,

  // 10 + 22 + 32 + 25 + 16 = 105 seconds.
  scenes: [
    {
      id: 'open',
      number: '01',
      label: 'Open',
      duration: 10,
      cue: 'Hold on the title. Let the signal chart finish drawing before you move.',
      narration: 'Most editors show you code. Codefield shows you what the code is doing.'
    },
    {
      id: 'write',
      number: '02',
      label: 'Write',
      duration: 22,
      cue: 'Let the code sit for one beat, then run it. The output should list 6, 9, and 8.',
      narration: 'Here is a small program: scan seven readings for local peaks. One loop, three readings at a time. It is the kind of loop you write in your first week, and the kind where one comparison decides whether the answer is right.'
    },
    {
      id: 'see',
      number: '03',
      label: 'See',
      duration: 32,
      cue: 'The trace plays itself. Point at the changing window and the growing peaks list; do not narrate every frame.',
      narration: 'Run it, and the values do not disappear into a console. The execution scene replays the run: the signal, the current window, the condition, the growing result. You can play it, pause it, or scrub to any frame. This is the first phase: make the invisible visible.'
    },
    {
      id: 'learn',
      number: '04',
      label: 'Learn',
      duration: 25,
      cue: 'Land on the plateau question. The answer is []; strict comparisons reject equal neighbours.',
      narration: 'Then the lesson meets you at the edge. The ends cannot be peaks. A plateau is not a peak. The contract is not a footnote; it is the test.'
    },
    {
      id: 'close',
      number: '05',
      label: 'Close',
      duration: 16,
      cue: 'Slow down. Let the final frame breathe for two seconds before you stop recording.',
      narration: 'One editor. Code, values, trace, lesson. The first fifteen minutes of learning to program, with the lights on. Codefield. See your code think.'
    }
  ],

  lesson: {
    eyebrow: 'THE CONTRACT',
    title: 'The edge is part of the problem.',
    lede: 'A peak is not a big number. It is a value that is bigger than both of its neighbours.',
    contract: [
      { term: 'Input', detail: 'A list of numbers, read left to right.' },
      { term: 'Output', detail: 'Every value that is a strict local maximum.' },
      { term: 'Rule', detail: 'center > left && center > right' },
      { term: 'Edges', detail: 'The ends cannot qualify. A plateau is not a peak.' }
    ],
    prompt: 'What should the scan return for this input?',
    sample: '[2, 6, 6, 2]',
    options: [
      { label: '[6]', correct: false, note: 'That is a plateau, not a strict peak.' },
      { label: '[6, 6]', correct: false, note: 'Equality is not greater than. Both comparisons fail.' },
      { label: '[]', correct: true, note: 'Correct. Strict comparisons reject equal neighbours.' }
    ],
    source: {
      label: 'Reference',
      text: 'MDN — Comparison operators',
      href: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Comparison_Operators'
    }
  },

  closing: {
    eyebrow: 'PHASE ONE',
    title: 'Write. Run. See.',
    body: 'The editor is not a text box with a Run button. It is the place where the program explains itself.',
    points: [
      { number: '01', label: 'Write', detail: 'A focused editor with syntax, completion, and a real runtime.' },
      { number: '02', label: 'Run', detail: 'JavaScript, Ruby, and Python execute in the browser.' },
      { number: '03', label: 'See', detail: 'Values become frames you can play, pause, and inspect.' }
    ]
  }
};
