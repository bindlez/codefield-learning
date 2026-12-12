// Living delivery board data.
//
// Keep this file in sync with docs/codefield-1.0-delivery-spec.md. The spec is
// the written contract; this file is the data the public board renders. A card
// is done only when the proof named in the spec has run on the current tree.
//
// Weights are relative impact, not effort:
//   5 = release-critical or a core learning loop
//   4 = a major surface or proof
//   3 = a meaningful improvement
//   2 = polish or supporting evidence
//   1 = small cleanup or publication task

export const updated = '11 December 2026';

export const categories = [
  {
    id: 'layout',
    label: 'Layout and UI',
    short: 'Layout',
    weight: 16,
    color: '#8ef0c3',
    description: 'Every surface is reachable, readable, and stable at every width.'
  },
  {
    id: 'fun',
    label: 'Fun',
    short: 'Fun',
    weight: 10,
    color: '#ffd58b',
    description: 'Product play, release notes, and shareable moments. Publication work is not counted here.'
  },
  {
    id: 'dopamine',
    label: 'Dopamine / addicting',
    short: 'Dopamine',
    weight: 10,
    color: '#ff9ecb',
    description: 'Small wins, visible progress, and a reason to do one more step.'
  },
  {
    id: 'visualization',
    label: 'Code Visualization',
    short: 'Visual',
    weight: 14,
    color: '#c9b2ff',
    description: 'Values, transforms, and execution paths stay visible beside the code.'
  },
  {
    id: 'tutoring',
    label: 'Code Tutoring',
    short: 'Tutoring',
    weight: 16,
    color: '#8fd7ff',
    description: 'The editor explains the method, the result, and the next useful move.'
  },
  {
    id: 'optimizations',
    label: 'Optimizations',
    short: 'Optimize',
    weight: 10,
    color: '#b8f5dc',
    description: 'The delivery system, publication path, and proof loop remove waste and stay cheap to repeat.'
  },
  {
    id: 'speed',
    label: 'Speed',
    short: 'Speed',
    weight: 8,
    color: '#ffb86b',
    description: 'First paint, method hover, and run feedback stay fast.'
  },
  {
    id: 'stability',
    label: 'Stability',
    short: 'Stability',
    weight: 10,
    color: '#9fe9d1',
    description: 'The same action gives the same result after reload, resize, or failure.'
  },
  {
    id: 'security',
    label: 'Security',
    short: 'Security',
    weight: 6,
    color: '#ff8f9e',
    description: 'Local data, install surfaces, and release artifacts stay trustworthy.'
  }
];

export const cards = [
  {
    id: 'SPEC-01',
    title: 'Phone contract correction',
    category: 'layout',
    weight: 3,
    status: 'done',
    evidence: 'One normative phone rule table, one P0 order, and one proof per ticket.',
    next: '—'
  },
  {
    id: 'BASE-01',
    title: 'Baseline freeze and integration branch',
    category: 'stability',
    weight: 2,
    status: 'queued',
    evidence: 'The dirty-tree baseline is recorded; no integration branch exists yet.',
    next: 'Record the baseline set and create the integration branch with user approval.'
  },
  {
    id: 'MEAS-01',
    title: 'Phone audit foundation',
    category: 'layout',
    weight: 2,
    status: 'queued',
    evidence: 'The layout audit exists; phone profiles and fixtures do not.',
    next: 'Add phone profiles, rule IDs, and the baseline report.'
  },
  {
    id: 'MEAS-02',
    title: 'Reusable quality system',
    category: 'optimizations',
    weight: 2,
    status: 'done',
    evidence: 'tools/quality/ provides four weighted dimensions, a layout adapter, JSON/Markdown CLI output, deduped history, and watch mode; tests/quality-system.test.js passes 11/11.',
    next: '—'
  },
  {
    id: 'PHONE-01',
    title: 'Honest tabs and compact collapsibles',
    category: 'layout',
    weight: 4,
    status: 'queued',
    evidence: 'Collapsible tabs exist; the phone tab contract is not proven.',
    next: 'Make every tab reachable and keep the collapsed handle attached.'
  },
  {
    id: 'PHONE-02',
    title: 'Ground-up 320/360 layout',
    category: 'layout',
    weight: 4,
    status: 'done',
    evidence: '29/29 focused browser checks at 320, 360, and 844×390: editor floors, sticky Run, one-row context, and insights order.',
    next: '—'
  },
  {
    id: 'PHONE-02C',
    title: 'Phone method split',
    category: 'layout',
    weight: 4,
    status: 'done',
    depends: ['PHONE-02'],
    evidence: '28/28 focused browser checks at 320, 360, 390, and 430: list visible, preview 96–140 px, own scroller, no page overflow.',
    next: '—'
  },
  {
    id: 'PHONE-03',
    title: 'Safe areas and soft keyboard',
    category: 'layout',
    weight: 3,
    status: 'queued',
    evidence: 'Safe-area and visual-viewport proof is missing.',
    next: 'Add safe-area tokens and keep the caret and Run visible with the keyboard open.'
  },
  {
    id: 'PHONE-04',
    title: 'Touch-target final sweep',
    category: 'layout',
    weight: 3,
    status: 'queued',
    evidence: 'The 44 px target sweep has not run.',
    next: 'Apply the target rules to every control, row, handle, and sheet close.'
  },
  {
    id: 'PHONE-05',
    title: 'Phone navigation, sheets, and Run bar',
    category: 'layout',
    weight: 3,
    status: 'queued',
    evidence: 'The phone navigation and sheet system is not built.',
    next: 'Add the one-row header, More sheet, bottom tabs, and sticky Run bar.'
  },
  {
    id: 'RESULTS-01',
    title: 'Equal six-way Practice result tabs',
    category: 'dopamine',
    weight: 2,
    status: 'done',
    evidence: 'Six equal 1fr tracks at 320, 390, 780, 1024, and 1440 px; no page overflow and all six labels stay visible.',
    next: '—'
  },
  {
    id: 'PHONE-06',
    title: 'Phone surface polish',
    category: 'tutoring',
    weight: 3,
    status: 'queued',
    evidence: 'Practice, Learn, Books, and Reference phone contracts are not proven.',
    next: 'Pass the surface contracts at 320, 390, 430, and 844×390.'
  },
  {
    id: 'PHONE-07',
    title: 'Native PWA shell',
    category: 'security',
    weight: 2,
    status: 'verify',
    evidence: 'Manifest language/dir, maskable 512 icon, service worker v3, offline shell, and update prompt pass tests/pwa-shell.test.js; real-device install and update proof is still missing.',
    next: 'Install and update on one real phone.'
  },
  {
    id: 'PHONE-08',
    title: 'Phone evidence and performance',
    category: 'speed',
    weight: 2,
    status: 'queued',
    evidence: 'The real-device matrix and phone budgets are not recorded.',
    next: 'Record device evidence and the 20-minute memory loop.'
  },
  {
    id: 'EDITOR-01',
    title: 'One method-preview owner',
    category: 'visualization',
    weight: 4,
    status: 'queued',
    evidence: 'Completion, hover, accepted, and pinned previews still share flags.',
    next: 'Extract one preview reducer and remove the DOM ownership guard.'
  },
  {
    id: 'EDITOR-02',
    title: '780 px Method explorer and release evidence',
    category: 'layout',
    weight: 4,
    status: 'done',
    depends: ['PHONE-02C'],
    evidence: '41/41 browser checks at 760, 780, 899, 900, and 1440. The release matrix has 780×800 and the zero-point layout:method780 gate.',
    next: '—'
  },
  {
    id: 'CLS-01',
    title: 'Stable Playground and Learn first paint',
    category: 'speed',
    weight: 4,
    status: 'verify',
    release: true,
    depends: ['EDITOR-02'],
    evidence: 'CLS improved from 1.761 to 0.981 Playground, 0.654 Learn, and 1.405 Practice; the 0.1 target is not reached.',
    next: 'Pre-build the editor-area geometry before first paint and keep every route under 0.1.'
  },
  {
    id: 'PERF-01',
    title: '3× speed and 2.5× less memory',
    category: 'speed',
    weight: 4,
    status: 'queued',
    evidence: 'The fixed workload and budget comparison are not built.',
    next: 'Measure boot, method, edit-run, and memory on one fingerprint.'
  },
  {
    id: 'MOTION-01',
    title: 'Simpler Motion mode',
    category: 'fun',
    weight: 3,
    status: 'done',
    evidence: 'One current step, one primary action, and an “I’m stuck” escape; tools/motion-mode-check.mjs passes at 1440 and 390 px.',
    next: '—'
  },
  {
    id: 'QUALITY-01',
    title: 'Drive layout quality to 90',
    category: 'optimizations',
    weight: 3,
    status: 'queued',
    evidence: 'The weighted layout quality loop has not run.',
    next: 'Fix the highest weighted deficit until three runs reach 90.'
  },
  {
    id: 'INTEGRATION-01',
    title: 'Final integration freeze',
    category: 'stability',
    weight: 2,
    status: 'queued',
    depends: ['GATE-01'],
    evidence: 'No final fingerprint freeze exists.',
    next: 'Freeze the UI and rerun every proof on that exact fingerprint.'
  },
  {
    id: 'GATE-01',
    title: 'Full release gate 100',
    category: 'stability',
    weight: 2,
    status: 'queued',
    depends: ['CLS-01'],
    evidence: 'The full gate is 98/100; CLS is the only gap.',
    next: 'Reach 100 with no skipped phase and no remaining gap.'
  },
  {
    id: 'USABLE-01',
    title: '100% testable build',
    category: 'tutoring',
    weight: 3,
    status: 'queued',
    evidence: 'The twelve testable journeys have not run.',
    next: 'Write and pass 12/12 journeys with route and viewport evidence.'
  },
  {
    id: 'PUBLISH-01',
    title: 'Docs, site, GitHub, and project map',
    category: 'security',
    weight: 1,
    status: 'queued',
    evidence: 'The public release copy and links are not updated.',
    next: 'Publish the tested build with no secrets and no claim beyond evidence.'
  },
  {
    id: 'METHOD-01',
    title: 'Method explorer stays open; only search collapses',
    category: 'tutoring',
    weight: 4,
    status: 'verify',
    evidence: 'No collapse tab or Close control; the reader stays open; five widths pass.',
    next: 'Prove keyboard-only selection from the page, not a programmatic focus.'
  },
  {
    id: 'METHOD-02',
    title: 'Transform is always visible',
    category: 'visualization',
    weight: 4,
    status: 'verify',
    evidence: 'Transform is before the signature; reader and modal stay sticky after scroll.',
    next: 'Prove the keyboard-only transform path.'
  },
  {
    id: 'METHOD-03',
    title: 'Six-row shortlist',
    category: 'visualization',
    weight: 3,
    status: 'done',
    evidence: 'Six rows, no list scrollbar, active row retained; search finds methods outside the six.',
    next: '—'
  },
  {
    id: 'METHOD-04',
    title: 'Full method modal with full descriptions',
    category: 'tutoring',
    weight: 4,
    status: 'verify',
    evidence: 'Full available list, no clamp or ellipsis, five widths, scrollable detail.',
    next: 'Audit 20 long descriptions across languages.'
  },
  {
    id: 'METHOD-05',
    title: 'Method modal behavior and focus',
    category: 'stability',
    weight: 2,
    status: 'done',
    evidence: 'Escape and close return focus; page locks; selected method survives reopen.',
    next: '—'
  },
  {
    id: 'SEARCH-01',
    title: 'Search-only collapse regression',
    category: 'layout',
    weight: 2,
    status: 'done',
    evidence: 'Only search collapses; the rail check exits 0 with focus return.',
    next: '—'
  },
  {
    id: 'CONTENT-01',
    title: 'Complete method descriptions, no generic fallback',
    category: 'tutoring',
    weight: 3,
    status: 'done',
    evidence: '68 Python fallback descriptions replaced; 1,305 catalogue members checked; tests/method-content.test.js passes.',
    next: '—'
  },
  {
    id: 'STATE-01',
    title: 'Remove stale method-collapse state',
    category: 'stability',
    weight: 2,
    status: 'done',
    evidence: 'Seed/reload removes the old storage key at all five widths; no app source writes it; tests/method-state.test.js passes.',
    next: '—'
  },
  {
    id: 'DOCS-01',
    title: 'Update method and collapse documentation',
    category: 'tutoring',
    weight: 1,
    status: 'done',
    evidence: 'Docs describe no method collapse, six rows, sticky transform, and full modal text.',
    next: '—'
  },
  {
    id: 'TEST-01',
    title: 'Browser contract for the method explorer',
    category: 'stability',
    weight: 3,
    status: 'done',
    evidence: 'The five-width browser check passes with 0 failures and a fixed 30-method fixture; tests/method-state.test.js guards it.',
    next: '—'
  },
  {
    id: 'VISUAL-01',
    title: 'Method explorer visual matrix',
    category: 'fun',
    weight: 2,
    status: 'verify',
    evidence: 'docs/method-visual-matrix.md links five captures: cockpit, six-row shortlist, method detail, browse-all modal, and 390 px phone sheet.',
    next: 'Add 900 and 780 frames, a long-description state, the build hash, and reviewer sign-off.'
  },
  {
    id: 'PHONE-09',
    title: 'Method explorer on phone',
    category: 'layout',
    weight: 3,
    status: 'verify',
    evidence: '320×568 and 390×844 sheets fit, lock the page, and have no page overflow.',
    next: 'Add touch proof on a real device.'
  },
  {
    id: 'PERF-02',
    title: 'Method list render budget',
    category: 'speed',
    weight: 2,
    status: 'done',
    evidence: 'tools/method-render-budget.mjs renders 100 rows at p50 15.9 ms and p95 16.8 ms, inside the p95 < 50 ms and max < 80 ms budget.',
    next: '—'
  },
  {
    id: 'ERROR-01',
    title: 'Method empty, error, and offline states',
    category: 'stability',
    weight: 2,
    status: 'verify',
    evidence: 'Empty, offline, and error notices exist in app/method-dock.js; tests/method-states.test.js passes 5/5. The real loader does not dispatch the error event yet.',
    next: 'Dispatch the error state from the real loader and add a browser check.'
  },
  {
    id: 'CLEANUP-01',
    title: 'Remove dead method-collapse code',
    category: 'optimizations',
    weight: 1,
    status: 'done',
    evidence: 'No dead collapse code; the suite and release probe pass.',
    next: '—'
  },
  {
    id: 'RELEASE-02',
    title: 'Next release notes and method screenshots',
    category: 'fun',
    weight: 1,
    status: 'verify',
    evidence: 'docs/release-0.6.2-alpha.md links docs/method-visual-matrix.md and five captures. README and blog still describe the 9 December state.',
    next: 'Update README and blog for the six-row list, transform, and modal; link the reviewed matrix.'
  },
  {
    id: 'SKILL-01',
    title: 'Publish the parallel-delivery repository',
    category: 'optimizations',
    weight: 1,
    status: 'done',
    evidence: 'The repository is published.',
    next: '—'
  },
  {
    id: 'SKILL-02',
    title: 'Add the skill page to the portfolio',
    category: 'optimizations',
    weight: 1,
    status: 'done',
    evidence: 'The portfolio page is published.',
    next: '—'
  },
  {
    id: 'SKILL-03',
    title: 'Add the skill to the Bindles map',
    category: 'optimizations',
    weight: 1,
    status: 'done',
    evidence: 'The map entry is published.',
    next: '—'
  },
  {
    id: 'A11Y-01',
    title: 'Method modal accessibility',
    category: 'tutoring',
    weight: 3,
    status: 'verify',
    evidence: 'Named dialog, focus trap, Escape and close return focus; Arrow/Home/End move between methods. VoiceOver/TalkBack smoke tests are still missing.',
    next: 'Run one screen-reader smoke test on a real device.'
  }
];
