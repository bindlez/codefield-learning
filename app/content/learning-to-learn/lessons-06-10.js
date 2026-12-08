import { p, html, note, quiz, retrieval, drill, mission, sources, table, myth, reflect } from './shared.js';

const javascriptLab = html(`<h3>A mixed practice set, with the labels removed</h3><p>Blocked practice tells you which method to use: “Here are five <code>map</code> problems.” Interleaved practice makes you choose: “Here are five array problems; decide whether each needs <code>map</code>, <code>filter</code>, or <code>reduce</code>.” The second is harder, and that is the point. The skill you need on a real problem is not just executing a method; it is recognising which method the problem calls for.</p><pre><code>// Blocked: the method is in the heading.
map: double every number
map: turn names into initials
map: format prices

// Interleaved: the method is your decision.
[1, 2, 3, 4] → keep the odd numbers
[1, 2, 3, 4] → add all the numbers
[1, 2, 3, 4] → square every number
[1, 2, 3, 4] → find the largest number</code></pre><p>A useful sequence is: study one worked example of each method, practise each method in a short block until the syntax is stable, then mix them. Interleaving before the basics exist is not desirable difficulty; it is noise.</p>`);

export const tutorials = [
  {
    id: 'ltl-06-spacing',
    title: '06 · Spacing and sleep: let forgetting do work',
    summary: 'A little forgetting is not a failure; it is the condition that makes retrieval effortful. Space your returns, protect sleep, and stop treating the all-nighter as a learning strategy.',
    level: 'intermediate',
    minutes: 40,
    language: 'learning',
    tags: ['Spacing', 'Sleep', 'Consolidation', 'Forgetting', 'Retention'],
    objectives: [
      'Explain the spacing effect and choose a practical review interval.',
      'Build a three-session review plan for a real deadline.',
      'Describe how sleep supports consolidation and what to do when sleep is poor.'
    ],
    sections: [
      p('Forgetting is not the enemy of learning. It is part of the mechanism. If you review something immediately and repeatedly, it stays available for the moment but does not build much resistance to decay. If you let it become slightly hard to retrieve, then retrieve it successfully, the memory becomes more accessible later. That is the <strong>spacing effect</strong>, and it is one of the most reliable findings in the field.'),

      p('The classic synthesis by Cepeda and colleagues pooled 839 assessments across 317 experiments. The key practical pattern: the best gap between study episodes depends on how long you need to remember the material. When the final test is soon, shorter gaps work; when it is months away, longer gaps work better. A rough rule of thumb from that work is that the optimal gap is around 10–20% of the retention interval. For an exam in 30 days, that suggests gaps of roughly 3–6 days between sessions, not a single massed review.'),

      table(
        ['If you need it in…', 'A practical first review', 'Then'],
        [
          ['1 week', '1 day', 'Review again around day 3 and day 6'],
          ['1 month', '3–5 days', 'Review around day 10 and day 20'],
          ['3 months', '1–2 weeks', 'Review around day 30, 60, and 85'],
          ['A year', '3–5 weeks', 'Review monthly or at natural project milestones']
        ],
        'These are starting points, not prescriptions. Adjust for difficulty, prior knowledge, and the cost of forgetting.'
      ),

      p('Expanding schedules (short gap first, then longer) and uniform schedules (equal gaps) both beat massing. The evidence does not show a large, reliable advantage for one over the other in every case. The more important decision is to have more than one session. A simple, robust plan is three returns: soon, middle, and near the deadline. If the material is new and fragile, make the first return short and supportive; later returns can be more demanding.'),

      note('A three-return template', '<ol><li><strong>Return 1 (day 1–2):</strong> closed-book recall, then check only the gaps.</li><li><strong>Return 2 (day 5–10):</strong> mixed questions and one application problem.</li><li><strong>Return 3 (day 20–30):</strong> a timed, mixed set with no labels; review errors afterward.</li></ol><p>Each return should begin with retrieval, not rereading. The reread can come after the attempt, and only for the parts that failed.</p>', 'tip'),

      p('Sleep is not a luxury that competes with study. It is part of the consolidation process. During sleep, the brain replays and reorganises recently encoded material, especially during non-REM sleep, and stabilises it across networks. The details are still debated, and sleep is not a magic upload service, but the practical direction is consistent: sleep loss degrades attention, encoding, and mood, and pulling an all-nighter to study usually trades a small short-term gain for a larger next-day cost.'),

      p('Naps can help, but the evidence is dose-dependent and individual. A short early-afternoon nap can improve alertness and may support memory; a 30-minute nap is a common practical compromise. Longer naps can produce sleep inertia and disrupt nighttime sleep for some people. If you nap, keep it short, keep it early, and judge by your own next-hour performance rather than by a biohack headline.'),

      myth(
        '“Staying up all night before the exam is worth it because I can cram more in.”',
        'Myth',
        'You may add exposure, but you also reduce attention, encoding, and consolidation at the exact time you need them. A sleepy brain is worse at retrieving and at discriminating between similar ideas. If you must choose between a late cram and sleep, protect sleep and do a short retrieval pass earlier in the day.'
      ),

      quiz(
        'You have an exam in 30 days. Which plan best reflects the spacing evidence?',
        ['One long review the night before', 'Three returns spread across the month, with retrieval at each return', 'Reread the notes every day for 30 days', 'Study only on the first and last day'],
        1,
        'Several spaced returns outperform a single massed session for long-term retention. The exact gaps matter less than having multiple, effortful returns with feedback.'
      ),

      quiz(
        'What is the best description of sleep’s role in learning?',
        ['Sleep is passive downtime with no effect on memory', 'Sleep supports consolidation and next-day attention; the details are still being studied', 'Sleep can replace practice entirely', 'Only REM sleep matters, and only for facts'],
        1,
        'Sleep contributes to consolidation and is essential for attention and mood. It is not a substitute for retrieval practice, and the science is more nuanced than “sleep learns for you.”'
      ),

      p('A useful way to design spacing is to work backward from the deadline. If the exam is on the 30th, pick the 3rd, 12th, and 24th as returns. Put them on a calendar with the specific retrieval task, not just “study.” A calendar entry that says “review” invites rereading; one that says “answer the five questions from memory, then check” invites retrieval.'),

      retrieval(
        'Build a three-return plan for something you need to remember in 21 days. Give the dates, the retrieval task for each return, and the reason the gaps are not equal.',
        '<p>Example: exam on day 21. Return 1 on day 2: closed-book recall of the core definitions. Return 2 on day 8: mixed application questions, no labels. Return 3 on day 18: timed mixed set plus error review. The gaps are unequal because the first return needs to catch early forgetting while the material is fragile; later returns can be longer because the memory has been strengthened. The exact dates matter less than spacing them and making each one retrieve.</p>',
        'Work backward from the deadline. Make each task a verb: recall, explain, solve, compare.'
      ),

      drill([
        'Choose a topic with a real deadline. Write the date in your calendar.',
        'Place three returns: early, middle, late. Each one gets a specific retrieval task.',
        'Keep the first return short; do not let it become a reread.',
        'After each return, write one sentence: what was easier than expected, and what still needs work?'
      ]),

      mission([
        'Minutes 0–8: read the lesson and write the spacing rule in your own words.',
        'Minutes 8–18: build a three-return plan for a real deadline; put the dates in a calendar.',
        'Minutes 18–26: design the retrieval task for each return, not just the topic.',
        'Minutes 26–34: take the quiz and correct any wrong answer.',
        'Minutes 34–40: write the checkpoint. Name one way you will protect sleep this week.'
      ]),

      sources([
        ['Cepeda et al. (2006), Distributed Practice in Verbal Recall Tasks', 'https://pubmed.ncbi.nlm.nih.gov/16719566/', 'the large synthesis behind the spacing effect'],
        ['Carpenter, Pan & Butler (2022), The science of effective learning with spacing and retrieval practice', 'https://www.nature.com/articles/s44159-022-00089-1', 'a current review of spacing and retrieval'],
        ['Cepeda et al. (2008), Spacing effects in learning: a temporal ridgeline of optimal retention', 'https://pubmed.ncbi.nlm.nih.gov/19086722/', 'the 10–20% retention-interval heuristic'],
        ['Sleep’s contribution to memory formation (2025)', 'https://journals.physiology.org/doi/full/10.1152/physrev.00054.2024', 'a recent review of consolidation during sleep'],
        ['Daytime nap versus cramming (2019)', 'https://academic.oup.com/sleep/article-abstract/42/1/zsy207/5146032', 'a nap can outperform an equivalent hour of cramming for long-term retention']
      ])
    ],
    checkpoint: reflect(
      'Write a three-return review plan in comments: deadline, return dates, retrieval tasks, and one sleep protection. Then run the checkpoint and mark the lesson done.',
      `// DEADLINE:
// RETURN 1 (date + retrieval task):
// RETURN 2 (date + retrieval task):
// RETURN 3 (date + retrieval task):
// WHY THE GAPS ARE SPACED:
// SLEEP PROTECTION:
`,
      [
        'Do not write “review” as the task. Write the exact retrieval you will do.',
        'A return that takes 10 focused minutes is better than a 60-minute session you keep postponing.'
      ],
      `// DEADLINE: 21 days from today.
// RETURN 1: day 2 — closed-book definitions, then check gaps.
// RETURN 2: day 8 — five mixed application questions, no labels.
// RETURN 3: day 18 — timed mixed set, then error review.
// WHY: early return catches fragile forgetting; later gaps strengthen durable access.
// SLEEP: phone out of the bedroom; lights out by 23:00 on study nights.
`
    )
  },

  {
    id: 'ltl-07-interleaving',
    title: '07 · Interleaving: mix the problem, not just the minutes',
    summary: 'Interleaving is not random multitasking. It is deliberate mixing of similar problem types so you practise choosing a strategy, not just executing one. Learn when to block, when to mix, and how to build a mixed set that teaches discrimination.',
    level: 'intermediate',
    minutes: 40,
    language: 'learning',
    tags: ['Interleaving', 'Discrimination', 'Transfer', 'Practice design', 'Mathematics'],
    objectives: [
      'Explain the difference between blocked and interleaved practice.',
      'Decide when a learner should block and when they should interleave.',
      'Build a mixed practice set for a topic with similar-looking cases.'
    ],
    sections: [
      p('Blocked practice is the default of most textbooks: ten problems of type A, then ten of type B, then ten of type C. It feels efficient because you stay in one mental gear. But real problems do not arrive with labels. The hard part is often deciding which method applies. Interleaving puts that decision back into practice.'),

      p('In an interleaved set, problems of different types are mixed. The learner must inspect the problem, discriminate between cues, choose a strategy, and execute it. The immediate performance can feel worse than blocked practice because switching is effortful and errors are more visible. On delayed tests, interleaving often wins, especially when the categories are similar enough to be confused.'),

      p('The evidence is real but conditional. A meta-analysis by Brunmair and Richter found an overall moderate effect (<em>g</em> ≈ 0.42), with stronger effects for similar visual materials and a smaller effect for mathematics (<em>g</em> ≈ 0.34). For word lists, blocking was sometimes better. A later review of concept-learning studies found benefits for both memory and transfer, but the authors emphasized that the contrast between examples must be meaningful. Simply shuffling unrelated items is not interleaving; it is noise.'),

      table(
        ['Situation', 'Better default', 'Why'],
        [
          ['First exposure to a new procedure', 'Block a few examples', 'You need a stable model before you can choose between models'],
          ['Syntax still fragile', 'Short blocked drill', 'Execution should not compete with discrimination yet'],
          ['Can execute but confuse similar cases', 'Interleave', 'The bottleneck is strategy selection'],
          ['Studying for a mixed exam', 'Interleave with feedback', 'The test format should resemble the practice format'],
          ['Learning unrelated vocabulary', 'Space, but do not force interleaving', 'The evidence for interleaving word lists is weak or reversed'],
          ['Preparing for a project with unknown requirements', 'Mix and vary contexts', 'Transfer requires choosing under uncertainty']
        ],
        'Block to build; interleave to choose. The transition is a design decision, not a purity test.'
      ),

      javascriptLab,

      p('A good mixed set has three properties. First, the cases are <strong>similar enough to confuse</strong>: map versus filter versus reduce, not map versus sorting a database. Second, the learner must <strong>make the choice</strong>, without a heading that gives it away. Third, feedback explains the <strong>cue</strong> that distinguishes the cases, not just whether the answer was right. “Wrong, it was filter” is weak feedback; “You chose map, but the problem asks you to remove elements, so filter is the match” teaches discrimination.'),

      note('Variation is not the same as interleaving', '<p>Interleaving changes the order of problem types. Variation changes the surface features of a problem: different inputs, contexts, names, and constraints. Both can support transfer, but they do different jobs. A learner who can solve <code>double([1,2,3])</code> may fail on <code>doubleScores(records)</code> if the surface changed and the underlying pattern was never abstracted. Mix the types, and vary the surfaces.</p>', 'tip'),

      quiz(
        'When is blocked practice the better choice?',
        ['When the learner already knows all the methods', 'When the learner is first building a stable procedure and needs repetition', 'When the exam is mixed', 'When the learner is bored'],
        1,
        'Blocking reduces decision load while a procedure is fragile. Once the procedure is stable, interleaving can target the choice between procedures.'
      ),

      quiz(
        'What makes interleaving effective rather than merely random?',
        ['The items are unrelated', 'The learner must discriminate between similar cases and choose a strategy', 'The session is longer', 'The problems are all the same type'],
        1,
        'Interleaving works when the mix creates a meaningful contrast and requires discrimination. Shuffling unrelated topics does not automatically produce that benefit.'
      ),

      p('Interleaving also applies to reading and concepts, not only problem sets. If you are learning three theories of motivation, do not read all of theory A, then all of B, then all of C. Read a compact introduction to each, then compare them on the same case: “How would each theory explain why this student disengages?” The comparison is the interleaved practice. It forces you to use the distinctions, not just recognise the labels.'),

      retrieval(
        'Design a mixed practice set for a topic you are learning. Name three similar problem types, one cue that distinguishes each, and how you will stop the set from becoming random noise.',
        '<p>Example: three array methods — map, filter, reduce. Cues: map preserves length and transforms every element; filter changes length by keeping a subset; reduce collapses to one value. The set mixes problems without labels, and each feedback line names the cue. It is not random because every item is chosen to contrast with at least one other item, and the learner must justify the choice before executing.</p>',
        'Use “similar enough to confuse” as your test. If the types are obviously different, interleaving may add switching cost without discrimination practice.'
      ),

      drill([
        'Choose three problem types you can already execute separately.',
        'Write one cue for each type: what in the problem tells you to use it?',
        'Build a six-item mixed set with no labels. Solve it, and write the choice before the solution.',
        'For each error, name the cue you missed. That is the real lesson.'
      ]),

      mission([
        'Minutes 0–8: read the lesson and write the difference between blocking and interleaving.',
        'Minutes 8–18: choose a topic and identify three confusable types. Write their cues.',
        'Minutes 18–30: build a six-item mixed set. Remove any heading that gives the method away.',
        'Minutes 30–36: solve it, writing the choice first, then the execution.',
        'Minutes 36–40: write the checkpoint. Name the cue you are most likely to miss.'
      ]),

      sources([
        ['Brunmair & Richter (2019), Similarity matters: a meta-analysis of interleaved learning', 'https://psycnet.apa.org/record/2019-57442-001', 'overall effect and the importance of similarity'],
        ['Firth et al. (2021), A systematic review of interleaving as a concept learning strategy', 'https://bera-journals.onlinelibrary.wiley.com/doi/full/10.1002/rev3.3266', 'memory and transfer benefits, with conditions'],
        ['Rohrer & Taylor (2007), The shuffling of mathematics problems improves learning', 'https://link.springer.com/article/10.1007/s11251-007-9015-8', 'the classroom mathematics demonstration'],
        ['Classroom meta-analysis of retrieval, spacing and interleaving (2026)', 'https://link.springer.com/article/10.1007/s10648-026-10225-5', 'average effects and feedback moderators']
      ])
    ],
    checkpoint: reflect(
      'Write a mixed-practice design in comments: three confusable types, one cue for each, and the rule that keeps the set meaningful. Then run the checkpoint and mark the lesson done.',
      `// TOPIC:
// TYPE A / CUE:
// TYPE B / CUE:
// TYPE C / CUE:
// HOW I WILL MIX (no labels):
// HOW FEEDBACK WILL NAME THE CUE:
`,
      [
        'A cue is something in the problem, not in your memory of the chapter.',
        'If you can solve the set by pattern-matching the first word, it is not interleaved practice.'
      ],
      `// TOPIC: array methods.
// TYPE A: map — transform every element, same length.
// TYPE B: filter — keep a subset, length can change.
// TYPE C: reduce — collapse to one value.
// MIX: six problems, no method headings; write the choice before the code.
// FEEDBACK: name the cue (“remove elements” → filter), not just the answer.
`
    )
  },

  {
    id: 'ltl-08-feedback',
    title: '08 · Feedback, errors, and deliberate practice',
    summary: 'Errors are data, not verdicts. Learn to run a feedback loop, keep an error log, and design deliberate practice that targets a specific weakness instead of accumulating hours.',
    level: 'intermediate',
    minutes: 40,
    language: 'learning',
    tags: ['Feedback', 'Errors', 'Deliberate practice', 'Error logs', 'Improvement'],
    objectives: [
      'Distinguish useful feedback from feedback that only labels performance.',
      'Keep an error log that turns mistakes into the next practice target.',
      'Design a deliberate-practice cycle with a specific goal, feedback, and repetition.'
    ],
    sections: [
      p('Most practice is not deliberate. It is repetition of what you can already do, with vague feedback and no clear target. Deliberate practice is different: you isolate a specific weakness, choose an activity that targets it, get feedback, adjust, and repeat. The term is often inflated into a promise of expertise, but the core loop is modest and useful.'),

      p('The evidence on deliberate practice is more nuanced than the “10,000 hours” slogan. A meta-analysis by Macnamara and colleagues found that structured practice explained a meaningful but limited share of performance variance — around 26% for games, 21% for music, 18% for sports, and much less for education and professions. Later critiques argue that the meta-analysis included activities that were not truly individualised deliberate practice, and that high-quality, individualised practice predicts more. Both sides agree on the practical point: <strong>hours alone are a poor target; design and feedback matter.</strong>'),

      table(
        ['Feedback type', 'What it gives you', 'What to do with it'],
        [
          ['“Wrong.”', 'A verdict, not a direction', 'Ask for the missing distinction or compare with a model'],
          ['“Wrong because filter removes elements, not transforms them.”', 'A cue and a correction', 'Restate the distinction, then try a new case'],
          ['“Your loop works on small inputs but fails on an empty list.”', 'A boundary diagnosis', 'Add the boundary case to your error log and retest'],
          ['“This is good.”', 'Confidence, but no target', 'Ask what would make it better or what the next constraint is'],
          ['A model answer plus a rubric', 'A standard to compare against', 'Self-score against the rubric, then revise']
        ],
        'Useful feedback answers three questions: what happened, why, and what to try next.'
      ),

      p('An error log is a small feedback machine. Each entry has four fields: the situation, the error, the cause, and the next test. The cause should be a mechanism, not a self-insult. “I rushed” is not a cause; “I assumed the list was non-empty” is. The next test should be a specific case you will try tomorrow, not “be more careful.”'),

      html(`<h3>A worked error-log entry</h3><table><thead><tr><th>Field</th><th>Entry</th></tr></thead><tbody><tr><td>Situation</td><td>Writing a function that returns the average of a list.</td></tr><tr><td>Error</td><td>Divided by the length before checking for an empty list.</td></tr><tr><td>Cause</td><td>Assumed at least one element; did not test the empty boundary.</td></tr><tr><td>Next test</td><td>Run the function on <code>[]</code> and decide the contract: return 0, null, or throw.</td></tr><tr><td>Generalisation</td><td>For every aggregate, ask what the empty case means before coding.</td></tr></tbody></table><p>The last row is what makes the log useful beyond one bug. It turns a local fix into a reusable question.</p>`),

      p('Deliberate practice is not the same as “practice more.” It has a target, a feedback source, and a loop short enough to adjust. If you are learning to write cleaner functions, do not just write more functions. Isolate one weakness — say, functions with too many responsibilities — and practise extracting one responsibility at a time, with a reviewer or a checklist. If you are learning a language, do not just consume more input; isolate a structure you avoid, produce it in new sentences, and get correction.'),

      note('The deliberate-practice loop', '<ol><li><strong>Target:</strong> one specific weakness, stated as a behaviour.</li><li><strong>Task:</strong> an activity that requires that behaviour, at a manageable difficulty.</li><li><strong>Feedback:</strong> a model, a rubric, a test, or a coach that names the gap.</li><li><strong>Adjustment:</strong> one change, then another repetition.</li><li><strong>Log:</strong> what changed, and what the next target is.</li></ol><p>If you cannot name the target, you are not doing deliberate practice yet; you are doing exposure.</p>', 'tip'),

      quiz(
        'Which is the most useful feedback?',
        ['“Not quite.”', '“Your answer is wrong because you confused correlation with causation.”', '“Try harder next time.”', '“You are a natural.”'],
        1,
        'Useful feedback names the error and the distinction that would fix it. A verdict or a compliment does not give the learner a next move.'
      ),

      quiz(
        'What does the evidence on deliberate practice support?',
        ['Hours of practice fully determine expertise', 'Structured, individualised practice with feedback matters, but explains only part of performance', 'Talent does not matter at all', 'Feedback is unnecessary if you practise enough'],
        1,
        'Practice is important, but the “10,000 hours determines everything” story overstates it. Design, feedback, prior knowledge, and many other factors matter.'
      ),

      p('There is a motivational trap in error-focused practice: if every session is a tour of your deficiencies, you will avoid it. Pair the error log with a <strong>win log</strong> — one thing that improved, however small. The point is not to inflate yourself; it is to keep the feedback loop sustainable. A learner who can see progress is more likely to return for the next hard repetition.'),

      retrieval(
        'Turn a recent mistake into a four-field error-log entry: situation, error, cause, next test. Then add one generalisation that would apply beyond this specific case.',
        '<p>Example: situation — writing a loop that sums a list; error — initialised the total inside the loop; cause — confused the accumulator’s lifetime with the loop variable’s lifetime; next test — trace a two-item list and mark every assignment; generalisation — for any accumulator, decide its initial value and lifetime before writing the loop body. The generalisation is the reusable part.</p>',
        'The cause must be a mechanism. “Careless” is not a cause; “assumed the list was non-empty” is.'
      ),

      drill([
        'Pick one recent error. Write the four fields and one generalisation.',
        'Choose a target behaviour for tomorrow: one sentence, observable, small.',
        'Find a feedback source: a test, a rubric, a peer, or a model answer.',
        'Run one short loop: attempt, feedback, one change, repeat. Log the change.'
      ]),

      mission([
        'Minutes 0–8: read the lesson and write the difference between exposure and deliberate practice.',
        'Minutes 8–18: turn a recent error into a full error-log entry with a generalisation.',
        'Minutes 18–28: design a 20-minute deliberate-practice loop for one target behaviour.',
        'Minutes 28–36: take the quiz and correct any wrong answer.',
        'Minutes 36–40: write the checkpoint. Name the feedback source you will use this week.'
      ]),

      sources([
        ['Macnamara, Hambrick & Oswald (2014), Deliberate Practice and Performance', 'https://journals.sagepub.com/doi/full/10.1177/0956797614535810', 'the meta-analysis and its domain-by-domain limits'],
        ['Ericsson & Harwell (2019), Deliberate Practice and Proposed Limits', 'https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2019.02396/full', 'the response from the deliberate-practice tradition'],
        ['Feedback timing meta-analysis (2026)', 'https://link.springer.com/article/10.1007/s10648-026-10117-8', 'timing matters less than informative content and use'],
        ['Hattie & Timperley (2007), The Power of Feedback', 'https://journals.sagepub.com/doi/10.3102/003465430298487', 'a classic framework for feed-up, feed-back, and feed-forward']
      ])
    ],
    checkpoint: reflect(
      'Write one error-log entry in comments: situation, error, cause, next test, generalisation. Then name the feedback source you will use. Run the checkpoint and mark the lesson done.',
      `// SITUATION:
// ERROR:
// CAUSE (mechanism, not insult):
// NEXT TEST:
// GENERALISATION:
// FEEDBACK SOURCE:
`,
      [
        'A cause you can act on is better than a cause that just describes your character.',
        'The next test should be runnable or observable within a day, not a vague intention.'
      ],
      `// SITUATION: writing a function that averages a list.
// ERROR: divided by length before checking for an empty list.
// CAUSE: assumed at least one element; no boundary test.
// NEXT TEST: run on [] and decide the contract: 0, null, or throw.
// GENERALISATION: for any aggregate, define the empty case before coding.
// FEEDBACK SOURCE: unit tests plus a peer read of the contract.
`
    )
  },

  {
    id: 'ltl-09-metacognition',
    title: '09 · Metacognition: calibrate the compass',
    summary: 'Your feeling of knowing is a useful signal, but it is not a measurement. Learn to predict, test, compare, and adjust — so your study decisions are based on evidence rather than fluency.',
    level: 'advanced',
    minutes: 40,
    language: 'learning',
    tags: ['Metacognition', 'Calibration', 'Judgments of learning', 'Self-regulation', 'Exams'],
    objectives: [
      'Explain the fluency illusion and why judgments of learning are often inaccurate.',
      'Use prediction, retrieval, and feedback to improve calibration.',
      'Write a calibration rule for the next study cycle.'
    ],
    sections: [
      p('Metacognition is thinking about your thinking: monitoring what you know, judging how well you know it, and regulating what you do next. It is the difference between “I read it” and “I can use it.” The problem is that the feeling of knowing is constructed from cues that are often misleading. Fluency — how easy something is to process — is the loudest cue, and it is not the same as retrievability.'),

      p('This is the <strong>fluency illusion</strong>. A highlighted page, a familiar example, or a well-organised lecture feels clear because the material is easy to follow in the moment. When you later try to produce it, the feeling evaporates. Judgments of learning made immediately after study are often overconfident; delaying the judgment, or basing it on an actual retrieval attempt, improves accuracy. In one classic result, immediate judgments correlated only weakly with later performance, while delayed judgments correlated much more strongly.'),

      table(
        ['Feels like learning', 'Evidence of learning'],
        [
          ['The page is easy to reread', 'You can reconstruct the argument from a blank page'],
          ['The worked example makes sense', 'You can solve a new example without the steps'],
          ['The terms look familiar', 'You can define them and use them in a sentence'],
          ['You followed the lecture', 'You can answer a question that mixes this topic with an earlier one'],
          ['You feel confident', 'Your confidence predicted your score accurately']
        ],
        'The right-hand column is not a feeling. It is a performance you can inspect.'
      ),

      p('Calibration is the match between your confidence and your performance. Overconfidence is the most common pattern, especially for beginners: the least skilled are often the most confident, because they lack the knowledge to recognise what they are missing. The “unskilled and unaware” effect is real, but it is not destiny. Calibration improves when learners make predictions, test them, receive feedback, and compare predicted with actual scores.'),

      p('A simple calibration loop works for almost any topic. Before a practice set, predict your score and the topics you will miss. Take the set without notes. Score it. Compare the prediction with the result. Then write one sentence: “I was overconfident about X because I only recognised it; next time I will retrieve it before judging.” The sentence is the regulation step. Without it, the prediction is just a ritual.'),

      html(`<h3>A worked calibration example</h3><table><thead><tr><th>Topic</th><th>Predicted</th><th>Actual</th><th>Gap</th><th>Next action</th></tr></thead><tbody><tr><td>Array methods</td><td>90%</td><td>85%</td><td>+5</td><td>Keep one mixed retrieval set</td></tr><tr><td>Closures</td><td>80%</td><td>45%</td><td>+35</td><td>Re-explain the scope chain; solve two new cases</td></tr><tr><td>Async order</td><td>60%</td><td>70%</td><td>−10</td><td>Underconfident; add a harder transfer case</td></tr></tbody></table><p>The useful output is not the score. It is the allocation decision: closures get the next session, not the topic that already feels good.</p>`),

      myth(
        '“If I understand it while reading, I will remember it.”',
        'Myth',
        'Understanding in the moment is necessary but not sufficient. Memory depends on retrieval and spacing, and comprehension can be shallow. Test understanding by reconstructing, applying, and explaining without the text. If you cannot, the feeling was fluency, not durable knowledge.'
      ),

      quiz(
        'Why are immediate judgments of learning often overconfident?',
        ['Because learners are dishonest', 'Because fluency and familiarity are misleading cues for later retrieval', 'Because tests are unfair', 'Because memory does not decay'],
        1,
        'Immediate judgments are strongly influenced by how easy the material feels right now. A delay and an actual retrieval attempt give a more diagnostic signal.'
      ),

      quiz(
        'What is the best use of a predicted score?',
        ['To prove you are smart', 'To compare with actual performance and decide where to study next', 'To replace studying', 'To set a grade'],
        1,
        'The prediction is a calibration probe. Its value comes from the comparison and the adjustment, not from the number itself.'
      ),

      p('Metacognition also includes knowing when to stop. A learner who keeps rereading a topic that is already solid is not being thorough; they are avoiding the harder, more uncertain topic. The calibration table makes that avoidance visible. It gives you permission to move on, and a reason to return.'),

      retrieval(
        'You predict 85% on a practice test and score 60%. Name two possible causes of the gap, and describe the next study action for each. Then explain why “study more” is not a sufficient answer.',
        '<p>Possible causes: (1) fluency — you recognised the material but could not produce it; next action is closed-book retrieval and a delayed retest. (2) A specific conceptual gap — one topic accounted for most misses; next action is a worked example plus two new applications. “Study more” is insufficient because it does not identify the mechanism or the target. Calibration should change <em>what</em> you study, not just how long.</p>',
        'Separate a general confidence error from a specific knowledge gap. Each needs a different next action.'
      ),

      drill([
        'Before your next practice set, write a predicted score and two topics you expect to miss.',
        'Take the set without notes. Score it honestly.',
        'Compare predicted and actual. Mark the biggest gap.',
        'Write one regulation sentence and one next action. Put the action in your calendar.'
      ]),

      mission([
        'Minutes 0–8: read the lesson and write the difference between fluency and retrieval.',
        'Minutes 8–18: build a three-topic calibration table with predictions.',
        'Minutes 18–28: take a short practice set and fill in the actual scores.',
        'Minutes 28–36: write one regulation sentence for the biggest gap.',
        'Minutes 36–40: write the checkpoint. Name the topic you will stop over-studying.'
      ]),

      sources([
        ['Nelson & Dunlosky (1991), delayed judgments of learning', 'https://link.springer.com/article/10.3758/BF03197150', 'the classic delayed-JOL finding'],
        ['Yang et al. (2023), Mind the Gap Between Comprehension and Metacomprehension', 'https://journals.sagepub.com/doi/10.3102/00346543221094083', 'a large meta-analysis of metacomprehension and interventions'],
        ['Calibration and self-regulated learning (2019)', 'https://www.cambridge.org/core/books/cambridge-handbook-of-cognition-and-education/calibration-and-selfregulated-learning/C538EB0FD066D4911C4CC376C2D4A6C2', 'how monitoring, regulation, and performance connect'],
        ['Practice tests and calibration in a biology course (2021)', 'https://journals.asm.org/doi/10.1128/jmbe.00139-21', 'why the lowest performers may need more than feedback alone']
      ])
    ],
    checkpoint: reflect(
      'Write a calibration rule in comments: what you will predict, how you will test it, how you will compare, and what you will change. Then run the checkpoint and mark the lesson done.',
      `// PREDICT:
// TEST (no notes):
// COMPARE (predicted vs actual):
// CHANGE (one allocation decision):
// TOPIC I WILL STOP OVER-STUDYING:
`,
      [
        'A prediction with no comparison is entertainment, not calibration.',
        'The change should move time toward the weakest topic, not just add more time overall.'
      ],
      `// PREDICT: score and two likely misses before each practice set.
// TEST: timed, closed-book, mixed questions.
// COMPARE: predicted vs actual, per topic.
// CHANGE: give the biggest gap the next session; reduce time on the solid topic.
// STOP OVER-STUDYING: array syntax; I can already retrieve it.
`
    )
  },

  {
    id: 'ltl-10-system',
    title: '10 · Build a humane learning system',
    summary: 'Durable learning is a design problem, not a willpower contest. Build a weekly system around sleep, attention, retrieval, feedback, and people — one that survives a bad day and does not require you to become someone else.',
    level: 'advanced',
    minutes: 45,
    language: 'learning',
    tags: ['Habits', 'Motivation', 'Sleep', 'Exercise', 'Weekly review', 'Sustainability'],
    objectives: [
      'Design a weekly learning system that includes retrieval, spacing, feedback, and recovery.',
      'Use implementation intentions and a minimum viable session to protect consistency.',
      'Explain how motivation, sleep, exercise, and social context affect learning without turning them into moral verdicts.'
    ],
    sections: [
      p('By now you have a toolbox: retrieval, spacing, interleaving, worked examples, self-explanation, feedback, and calibration. The final problem is integration. A toolbox does not study for you. You need a weekly system that tells you what to do on an ordinary Tuesday, when you are tired, distracted, and not especially inspired.'),

      p('Start with the smallest unit that counts as a real session. Not the ideal four-hour deep work block; the <strong>minimum viable session</strong>. Twenty minutes: five minutes of retrieval on yesterday’s idea, ten minutes of deliberate practice on one target, five minutes of calibration and planning. On a good day, repeat the cycle. On a bad day, do one cycle and stop. Consistency is not a personality trait; it is a design that survives variance.'),

      table(
        ['Day', 'Main move', 'Time', 'What “done” means'],
        [
          ['Monday', 'New material + worked example', '45–60 min', 'You can explain the example and reconstruct its steps'],
          ['Tuesday', 'Retrieval + faded practice', '25–40 min', 'You answer yesterday’s questions without notes'],
          ['Wednesday', 'Deliberate practice on one weakness', '30–45 min', 'You logged a specific error and retested it'],
          ['Thursday', 'Mixed practice / interleaving', '30–45 min', 'You chose the method before executing'],
          ['Friday', 'Teach-back + weekly calibration', '25–35 min', 'You explained one idea and predicted your gaps'],
          ['Weekend', 'Rest, sleep, light review', '0–20 min', 'You protected recovery and one spaced return']
        ],
        'A template, not a cage. The point is to distribute the moves across the week instead of cramming them into one heroic session.'
      ),

      p('Motivation is not a single fuel gauge. Self-determination theory distinguishes autonomy (I have a reason and some choice), competence (I can see progress), and relatedness (this matters to people I care about or belong with). You do not need to feel motivated before you start; you need a reason that is yours, a task at the right difficulty, and a way to see that you are moving. A study system that relies on shame will eventually fail, because shame makes avoidance more likely.'),

      note('The four-question weekly review', '<ol><li><strong>What did I retrieve?</strong> Name the ideas you produced without notes.</li><li><strong>What changed?</strong> Name one behaviour, score, or explanation that improved.</li><li><strong>What is still fragile?</strong> Name the biggest gap, not the whole topic.</li><li><strong>What is next?</strong> Put one specific session on the calendar.</li></ol><p>Ten minutes. If you cannot answer question two, you did activity, not necessarily learning.</p>', 'tip'),

      p('Sleep and exercise are part of the system, not rewards for finishing it. Sleep loss degrades attention, encoding, and mood; exercise has small but real benefits for cognition and mood, with the strongest evidence for general health and the least justification for magic claims. The practical version is unglamorous: a consistent sleep window, daylight and movement most days, and a screen-free wind-down. You are not optimising a machine; you are keeping a person capable of focused effort.'),

      p('Social context matters too. Explaining to a peer is retrieval plus feedback. A study group can provide accountability, but only if it does not become a performance of busyness. The best group session has a question, a timed retrieval round, and a short teaching segment. The worst is four people rereading silently in the same room.'),

      html(`<h3>A four-week build</h3><table><thead><tr><th>Week</th><th>Focus</th><th>Weekly experiment</th></tr></thead><tbody><tr><td>1</td><td>Replace rereading with retrieval</td><td>One five-question page per study day; no highlights</td></tr><tr><td>2</td><td>Add spacing</td><td>Three-return calendar; first return within two days</td></tr><tr><td>3</td><td>Add interleaving</td><td>Two mixed sets with no method labels</td></tr><tr><td>4</td><td>Add calibration and review</td><td>Predict, test, compare, and write one allocation decision</td></tr></tbody></table><p>Do not add all four at once. A system you can maintain on a bad week beats a perfect system you abandon in five days.</p>`),

      quiz(
        'What is the best role for a minimum viable session?',
        ['A replacement for all longer study', 'A floor that keeps the system alive on difficult days', 'A way to avoid feedback', 'A measure of moral worth'],
        1,
        'The minimum session protects consistency when energy is low. It is a floor, not a ceiling; on good days you can do more.'
      ),

      quiz(
        'Which weekly review question best distinguishes activity from learning?',
        ['What did I retrieve?', 'What changed?', 'How long did I sit?', 'How many tabs did I open?'],
        1,
        '“What changed?” asks for evidence: a better explanation, a passing test, a corrected error. Time and activity are inputs, not outcomes.'
      ),

      p('Finally, make room for not knowing. A good learning system expects confusion, errors, and plateaus. It does not interpret them as evidence that you are not “the kind of person” who can learn the thing. The evidence on growth mindset interventions is mixed and generally modest; believing you can improve is not a substitute for effective practice. But the reverse is also true: a fixed story about your ability can stop you from trying the practice that would help. Keep the belief provisional and the behaviour specific.'),

      html(`<h3>Capstone studio: diagnose the plan that looks disciplined</h3><p>Maya has a practical exam in 12 days. She has read every chapter once and made a colour-coded summary. Her plan is packed, but it is not a learning system.</p>`),

      table(
        ['Days', 'Maya’s plan', 'What is missing'],
        [
          ['1–4', 'Reread chapters 1–4 and highlight the definitions', 'No retrieval, no spacing, and fluency is doing the judging'],
          ['5', 'Watch a 90-minute video at 1.5× and copy the examples', 'Recognition passes for understanding; no correction'],
          ['6', 'Take one practice test, score 60%, reread the answers', 'A useful signal arrives, but the feedback is a reread, not a repair'],
          ['7–10', 'Repeat the same practice test until the score feels familiar', 'The same questions inflate the score without testing transfer'],
          ['11', 'Stay up late reviewing every chapter', 'Sleep loss trades tomorrow’s attention for tonight’s familiarity'],
          ['12', 'Exam', 'The first mixed, timed, closed-book performance is the real one']
        ],
        'A plan can be full and still under-practise the two things that matter: producing an answer and choosing a method under uncertainty.'
      ),

      retrieval(
        'Repair Maya’s plan. Name three changes that would give her a better chance in 12 days, and explain the mechanism behind each one. Then design the first 30-minute session she should do tonight.',
        '<p>A stronger version: (1) Replace days 1–4 of rereading with a short closed-book retrieval page each day, then check only the gaps. This practises reconstruction instead of recognition. (2) Put three spaced mixed sets on days 2, 6, and 10, with new or varied questions and a short error log after each. This tests transfer and makes the feedback specific. (3) Protect sleep on day 11 and do a brief retrieval pass earlier that day. A tired brain encodes and retrieves worse. Her first session tonight: five minutes writing what she remembers from chapter 1, ten minutes on two mixed problems without labels, five minutes correcting one error by explaining the cue, five minutes writing tomorrow’s five questions, five minutes scheduling the next return. The plan is smaller, but every move asks her to produce something.</p>',
        'Diagnose the plan by the evidence, not by how busy it looks. Then make the repair concrete enough to put on a calendar.'
      ),

      note('Teach it back in 90 seconds', '<p>Pause here and explain this sentence to an imaginary beginner: <em>“A learning system is a set of returns that survive a bad day.”</em> Use plain language, one mechanism, one example, and one boundary. The <a href="./learning-lab.html#focus-lab">Learning Lab teach-back timer</a> gives you two minutes. If the explanation turns into a list of techniques, you are describing the toolbox, not the system.</p>', 'tip'),

      drill([
        'Write your minimum viable session in one sentence. Make it 20 minutes or less.',
        'Put three learning moves on next week’s calendar. Give each a specific start time and artefact.',
        'Choose one recovery protection and one social feedback source.',
        'Do a ten-minute weekly review now. Answer the four questions honestly.'
      ]),

      mission([
        'Minutes 0–8: read the lesson and write your minimum viable session.',
        'Minutes 8–18: draft a weekly template with three main moves and one recovery protection.',
        'Minutes 18–28: diagnose Maya’s plan and write the repair, then teach the system back for 90 seconds.',
        'Minutes 28–36: choose one experiment for next week and answer the weekly review questions.',
        'Minutes 36–45: write the capstone checkpoint. One page, one system, one next session.'
      ]),

      sources([
        ['Self-determination theory and motivation', 'https://selfdeterminationtheory.org/SDT/documents/2000_RyanDeci_SDT.pdf', 'autonomy, competence, and relatedness as supports for motivation'],
        ['Implementation intentions: 642 tests (2024)', 'https://www.tandfonline.com/doi/full/10.1080/10463283.2024.2334563', 'if-then plans and rehearsal'],
        ['Sleep’s contribution to memory formation (2025)', 'https://journals.physiology.org/doi/full/10.1152/physrev.00054.2024', 'consolidation and the cost of sleep loss'],
        ['Exercise and memory: umbrella review (2025)', 'https://bjsm.bmj.com/content/59/12/866.full', 'small but real cognitive benefits; not a substitute for practice'],
        ['Growth mindset interventions: a structured review (2025)', 'https://bera-journals.onlinelibrary.wiley.com/doi/full/10.1002/rev3.70066', 'average effects are small; do not build a system on belief alone']
      ]),

      note('The next rep', '<p>When you finish the checkpoint, the course ends; the loop does not. Pick one real thing you are learning, put three returns on the calendar, and run one 20-minute session before you start another course. The <a href="./learning-lab.html#planner-lab">spacing planner</a> and <a href="./learning-lab.html#focus-lab">focus timer</a> are there when you need a practice wing, not another dashboard.</p>', 'tip')
    ],
    checkpoint: reflect(
      'Write your one-page learning system in comments: minimum session, three weekly moves, recovery protection, feedback source, and the next session. Then run the checkpoint and mark the path done.',
      `// MINIMUM SESSION (20 min or less):
// MONDAY:
// WEDNESDAY:
// FRIDAY:
// RECOVERY PROTECTION:
// FEEDBACK SOURCE:
// NEXT SESSION (date + artefact):
// WEEKLY REVIEW QUESTION:
`,
      [
        'A system you would recommend to a tired friend is a better system than one that only works on a perfect day.',
        'Schedule the next session before you close this lesson. A plan without a date is a hope.'
      ],
      `// MINIMUM: 20 minutes — 5 retrieval, 10 practice, 5 plan.
// MONDAY: new example + reconstruct it from memory.
// WEDNESDAY: mixed practice on one weakness.
// FRIDAY: teach-back + calibration table.
// RECOVERY: phone out of bedroom; walk after lunch.
// FEEDBACK: peer review of one solution per week.
// NEXT SESSION: tomorrow 19:00, five retrieval questions.
// REVIEW: What changed?
`
    )
  }
];
