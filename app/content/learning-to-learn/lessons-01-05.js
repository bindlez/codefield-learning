import { p, html, note, quiz, retrieval, drill, mission, sources, table, myth, reflect } from './shared.js';

export const tutorials = [
  {
    id: 'ltl-01-loop',
    title: '01 · The loop that beats rereading',
    summary: 'Learning is not a download. It is a loop of encounter, effortful retrieval, feedback, and return. Start by replacing the study behaviours that feel productive with the ones that actually change what you can do.',
    level: 'beginner',
    minutes: 35,
    language: 'learning',
    tags: ['Learning science', 'Retrieval', 'Spacing', 'Metacognition', 'Foundations'],
    objectives: [
      'Describe learning as a change in retrieval and performance, not as time spent looking at material.',
      'Name the four moves in the learning loop and explain why the effortful one matters most.',
      'Identify two common study habits that create fluency without durable learning.'
    ],
    sections: [
      p('You already know the feeling. You read a chapter twice, highlight a few sentences, watch a video at 1.5×, and close the tab believing the material is “in.” A day later, someone asks you to explain it and the explanation comes out shapeless. The information was recognizable, but it was not retrievable. Recognition and recall are different achievements, and only one of them survives a blank page.'),

      p('The brain is not a hard drive that writes experience to disk. It is a prediction machine that strengthens some connections, prunes others, and reconstructs a memory each time you use it. Learning is the change that lets you retrieve, explain, choose, or perform something later — often in a context you did not rehearse. That definition is useful because it gives you a test: <strong>what can you do now that you could not do before, without looking?</strong>'),

      note('The learning loop', '<ol><li><strong>Encounter</strong> the idea in a concrete example.</li><li><strong>Encode</strong> it by connecting it to what you already know and saying what it is <em>for</em>.</li><li><strong>Retrieve</strong> it with the notes closed, then compare your attempt with a model.</li><li><strong>Return</strong> to it after a delay, ideally while it is slightly hard to recall.</li></ol><p>Most study sessions over-invest in step 1 and skip steps 3 and 4. That is why they feel smooth and leave so little behind.</p>'),

      table(
        ['Stage', 'What it feels like', 'What actually changes'],
        [
          ['Encounter', '“This makes sense while I read it.”', 'You build a first representation, often borrowed from the author.'],
          ['Encode', '“I can connect this to something I know.”', 'The idea gets hooks: examples, causes, contrasts, use cases.'],
          ['Retrieve', '“This is harder than rereading.”', 'You practise the path you will need later, and you expose the gaps.'],
          ['Return', '“I almost forgot this.”', 'Retrieval after a delay strengthens access and makes it more durable.']
        ],
        'The middle two columns are the important distinction. Fluency during study is a poor proxy for learning.'
      ),

      p('The evidence is not subtle about the direction. Dunlosky and colleagues reviewed ten common techniques and rated <strong>practice testing</strong> and <strong>distributed practice</strong> as high utility; rereading and highlighting were rated low utility. A later meta-analysis of classroom studies found average effects in the small-to-medium range for retrieval practice, spacing, and interleaving, with substantial variation by subject, outcome, and how the technique was implemented. The lesson is not “testing is magic.” It is that <em>the conditions that make you retrieve and reconstruct</em> are more valuable than the conditions that merely make the page feel familiar.'),

      p('This is also why “I studied for three hours” is not a learning measure. Three hours of rereading and three hours of closed-book recall, feedback, and spaced return are not the same intervention. Time is an input. Retrieval is the mechanism.'),

      quiz(
        'Which pair of study behaviours has the strongest broad support for durable learning?',
        ['Highlighting and rereading', 'Retrieval practice and spaced review', 'Summarising every paragraph and copying notes', 'Watching videos and listening to lectures'],
        1,
        'Practice testing and distributed practice were the two techniques rated high utility in Dunlosky et al. (2013), and later classroom syntheses continue to find benefits when the retrieval is effortful and followed by useful feedback.'
      ),

      quiz(
        'Why can rereading feel more effective than it is?',
        ['It always produces better test scores', 'It increases familiarity and fluency, which learners mistake for durable retrieval', 'It prevents all forgetting', 'It is the only way to encode meaning'],
        1,
        'Rereading makes the text easier to process on the second pass. That processing fluency is a misleading cue: the text feels known because it is easy to recognise, not because you can reconstruct it from memory.'
      ),

      p('There is a second trap waiting here: the belief that your brain has a preferred “learning style” and that instruction should be matched to it. The matching hypothesis sounds generous, but controlled tests have not found the crossover interaction it requires: visual learners do not reliably learn better from visual instruction, and auditory learners do not reliably learn better from auditory instruction. We will take this apart properly in lesson 04. For now, keep the practical consequence: <strong>use multiple representations because ideas have multiple faces, not because you were labelled one type of learner.</strong>'),

      table(
        ['What the evidence supports', 'What it does not support'],
        [
          ['Retrieving from memory, then checking', 'Rereading as the main engine of study'],
          ['Spacing practice over days', 'One heroic cram session as a long-term strategy'],
          ['Mixing similar problem types once the basics are stable', 'Mixing everything from day one, before any strategy exists'],
          ['Studying worked examples as a novice', 'Struggling from scratch as a point of pride'],
          ['Explaining causes and connections', 'Copying definitions without using them']
        ],
        'These are tendencies, not laws. The useful question is always: what does this task require me to do later, and does my practice resemble that?'
      ),

      retrieval(
        'Set the lesson aside. In two or three sentences, explain why rereading can feel effective while producing weak long-term learning. Then name the two loop stages a rereader usually skips.',
        '<p>Rereading increases <strong>fluency</strong>: the second pass is easier to process, so it feels like understanding. But the learner is recognising familiar text, not practising reconstruction. The two skipped stages are <strong>retrieval</strong> (closed-book recall and self-checking) and <strong>return</strong> (spaced retrieval after a delay). The durable gain comes from the effortful path, not the comfortable one.</p>',
        'Use the words recognition, reconstruction, and fluency. Then connect them to the loop.'
      ),

      drill([
        'Choose one page you have already read this week. Close it and write every idea you can recall for three minutes.',
        'Open the page and mark what you missed. Do not reread the whole page; read only the gaps.',
        'Turn each gap into a question you will answer tomorrow without notes.',
        'Schedule one return session for day 3. Put it on a calendar, not on a wish list.'
      ]),

      note('A caveat worth keeping', '<p>Most studies of retrieval and spacing use fairly short materials and laboratory tasks, and effect sizes shrink or shift in real classrooms. The strategies are robust, not omnipotent. Use them as defaults, then inspect your own results. “The study said so” is the beginning of a test, not the end of one.</p>', 'warn'),

      note('Practice wing', '<p>Want to test the loop rather than only read about it? The <a href="./learning-lab.html">Learning Lab</a> has a myth trap, a forgetting-curve model, a spacing planner, an interleaving sorter, a calibration quiz, and a focus timer. It is local, optional, and takes 10–20 minutes.</p>', 'tip'),

      mission([
        'Minutes 0–8: read the lesson once, without highlighting. Write down the one claim you expect to remember.',
        'Minutes 8–16: answer the retrieval prompt from memory. Then reveal the model answer and mark the gap.',
        'Minutes 16–24: take the two quizzes. For any wrong answer, write the correction in your own words.',
        'Minutes 24–32: build the three-question return set from the practice ladder.',
        'Minutes 32–40: write the checkpoint reflection. Name one behaviour you will stop and one you will start this week.'
      ]),

      sources([
        ['Dunlosky et al. (2013), Improving Students’ Learning With Effective Learning Techniques', 'https://journals.sagepub.com/doi/full/10.1177/1529100612453266', 'the ten-technique review; high utility for practice testing and distributed practice'],
        ['Carpenter, Pan & Butler (2022), The science of effective learning with spacing and retrieval practice', 'https://www.nature.com/articles/s44159-022-00089-1', 'a current review of the two strongest strategies'],
        ['Pashler et al. (2008), Learning Styles: Concepts and Evidence', 'https://journals.sagepub.com/doi/full/10.1111/j.1539-6053.2009.01038.x', 'the evidence standard the matching hypothesis fails'],
        ['Classroom meta-analysis of retrieval, spacing and interleaving (2026)', 'https://link.springer.com/article/10.1007/s10648-026-10225-5', 'average effects and boundary conditions in authentic classrooms']
      ])
    ],
    checkpoint: reflect(
      'Write your learning contract in comments: one study behaviour you will stop, one you will start, and the first day you will return to this lesson. Then run the checkpoint and mark the lesson done.',
      `// STOP: I will stop...
// START: I will start...
// RETURN: I will revisit this on...
// MY TEST: By then, I should be able to...
`,
      [
        'Make the start behaviour small enough to do on a bad day. “Retrieve for five minutes” beats “study properly.”',
        'A return date without a calendar entry is a fiction. Put the date somewhere you will see it.'
      ],
      `// STOP: rereading a whole page and calling it study.
// START: closing the page, writing what I remember, and checking only the gaps.
// RETURN: day 3, then day 7.
// MY TEST: explain the learning loop and give one example of fluency fooling me.
`
    )
  },

  {
    id: 'ltl-02-working-memory',
    title: '02 · Your working memory is a narrow gate',
    summary: 'Working memory holds only a few things at once. Cognitive load theory explains why novices need worked examples, why split attention exhausts you, and why “just struggle” is bad advice before you have a model.',
    level: 'beginner',
    minutes: 40,
    language: 'learning',
    tags: ['Cognitive load', 'Working memory', 'Worked examples', 'Expertise reversal', 'Instruction'],
    objectives: [
      'Explain the difference between working memory and long-term memory in plain language.',
      'Recognise extraneous load in a lesson, editor, or study setup and reduce it.',
      'Use worked examples, then fade them, as your expertise grows.'
    ],
    sections: [
      p('Imagine carrying four grocery bags with no handles. You can do it for a short walk, but you cannot also unlock a door, answer a question, and remember where you parked. Working memory is that walk. It is the small, active workspace where you hold and manipulate what you are thinking about right now. Long-term memory is the warehouse: enormous, pattern-rich, and slow to change, but nearly unlimited in capacity.'),

      p('The exact capacity depends on the task and how the material is chunked. A commonly cited estimate is about four chunks for young adults, not the old “seven plus or minus two” slogan. A chunk is a meaningful unit: a phone number grouped into three parts, a code idiom you recognise as one pattern, a chess position you have seen before. Expertise is partly the ability to bring bigger, better-organised chunks through the gate.'),

      table(
        ['System', 'Job', 'Limit', 'Practical consequence'],
        [
          ['Working memory', 'Hold and manipulate the current problem', 'A few chunks at once', 'New material must be segmented, guided, and practised'],
          ['Long-term memory', 'Store organised knowledge and procedures', 'Effectively vast', 'Retrieval and connection build durable structure'],
          ['Attention', 'Select what enters the workspace', 'One main focus at a time', 'Switching costs are real; protect the gate']
        ],
        'The gate is narrow, but the warehouse is not. Most learning design is about getting the right few things through the gate at the right time.'
      ),

      p('Cognitive load theory divides the demand into three rough categories. <strong>Intrinsic load</strong> is the inherent complexity of the material and the learner’s current knowledge. <strong>Extraneous load</strong> is demand created by poor presentation: a diagram on one page and its legend on another, a code editor that hides the error, a video that races ahead. <strong>Germane load</strong> is the effort that actually builds understanding — comparing cases, explaining a step, connecting an example to a rule. The categories are not perfectly separable, but the design question is: <em>is this difficulty productive, or is it just friction?</em>'),

      note('The split-attention effect', '<p>When related information is separated — a worked example in one pane and the explanation in another, a diagram far from its labels, a command in a video and its output on a different screen — the learner must spend working memory just to connect the pieces. Integrate them: put the explanation beside the step it explains, label the diagram directly, keep the expected output next to the code.</p>', 'tip'),

      p('This is why a good worked example is not cheating. For a novice, an open-ended problem can consume all available capacity on trial and error: try a line, get an error, guess again, lose the thread. A worked example lets the learner study the <em>solution structure</em> instead. The classic finding is that novices often learn more from studying examples than from solving equivalent problems immediately. But the advantage reverses as expertise grows: once you can see the structure, a full example becomes redundant and independent practice is more valuable. That is the <strong>expertise reversal effect</strong>.'),

      table(
        ['If you are…', 'Use…', 'Because…'],
        [
          ['Seeing the idea for the first time', 'A complete worked example with each step labelled', 'It reduces search load and shows the shape of a good solution'],
          ['Able to follow the example but not reproduce it', 'A faded example with one step removed', 'It asks for retrieval without abandoning the structure'],
          ['Reliable on the basics', 'Independent problems with feedback', 'The example is now redundant; practice should carry the load'],
          ['Confusing two similar procedures', 'Contrasting cases, then interleaved practice', 'The hard part is choosing, not executing']
        ],
        'Fading is a ladder, not a binary. Remove the scaffold one rung at a time.'
      ),

      html(`<h3>A worked example, traced slowly</h3><p>Suppose the task is to write a function that returns the largest number in a list. A novice-friendly example does not just show the final code. It names the state, the loop invariant, and the boundary.</p><pre><code>function largest(numbers) {
  let best = numbers[0];          // the best value seen so far
  for (const number of numbers) { // visit each value once
    if (number &gt; best) {         // compare with the current best
      best = number;              // update the state
    }
  }
  return best;                    // the invariant: best is the max of the visited prefix
}</code></pre><p>The useful study move is to cover the code and reconstruct the <em>state story</em>: “Start with the first value. For each value, if it is bigger than the best so far, replace the best. Return the best.” Then test the story on <code>[3, 1, 9, 2]</code> by hand. The code is one rendering of the story, not the thing to memorise.</p>`),

      p('A worked example becomes passive if you only read it. Add a prompt: “Why is <code>best</code> initialised to the first item rather than zero?” “What happens with an empty list?” “Which line would change if the list could contain negative numbers?” Those questions are germane load. They turn a demonstration into a comparison between your model and the example.'),

      quiz(
        'A learner copies a worked example line by line and runs it successfully. What is the most likely missing ingredient?',
        ['More syntax highlighting', 'Retrieval and explanation of why each step works', 'A faster computer', 'A different learning style'],
        1,
        'Copying can produce a running program without producing a usable model. Self-explanation and reconstruction force the learner to process the causal structure, not just the surface text.'
      ),

      quiz(
        'What does the expertise reversal effect predict?',
        ['Worked examples are always best', 'Scaffolds that help novices can become redundant or harmful for experts', 'Experts need more extraneous load', 'Working memory grows without limit with practice'],
        1,
        'As prior knowledge increases, the same instructional support can become unnecessary overhead. The right amount of guidance depends on what the learner can already do.'
      ),

      p('The practical rule is not “make everything easy.” It is “spend the narrow gate on the thing you are trying to learn.” A syntax error caused by a missing bracket is extraneous load when you are learning recursion. A hard boundary case is productive difficulty when you already understand the basic loop. The same task can be noise or signal depending on what you bring to it.'),

      retrieval(
        'A friend says: “I learn best by struggling from a blank page. Tutorials are a crutch.” Give a two-part response: when is the friend right, and when is the advice likely to waste time?',
        '<p>The friend is right once they can already recognise the problem type and need independent practice: struggle then produces retrieval and decision-making. The advice is poor for a genuine novice, who may spend the whole session searching for a structure and never see one. For novices, a worked example plus self-explanation is usually a better use of the same time; fade the example as competence grows. The variable is <strong>prior knowledge</strong>, not toughness.</p>',
        'Mention intrinsic load, extraneous load, and the expertise reversal effect.'
      ),

      drill([
        'Take a worked example you have recently read. Cover it and reconstruct the state story in plain language.',
        'Run the example on a tiny input by hand. Predict the output before executing it.',
        'Remove one line from the example and predict what breaks. Then check.',
        'Write one “what if” boundary question. Answer it before looking anything up.'
      ]),

      mission([
        'Minutes 0–8: read the lesson and write the difference between working memory and long-term memory in one sentence each.',
        'Minutes 8–18: trace the largest-number example by hand on two inputs, including an empty list.',
        'Minutes 18–28: answer the retrieval prompt, then compare with the model.',
        'Minutes 28–38: take a concept you are learning and design a faded example: full example, one step removed, blank problem.',
        'Minutes 38–40: write the checkpoint. Name the extraneous load you will remove first.'
      ]),

      sources([
        ['Sweller, van Merriënboer & Paas (2019), Cognitive Architecture and Instructional Design: 20 Years Later', 'https://link.springer.com/article/10.1007/s10648-019-09465-5', 'the canonical review of cognitive load theory and the worked-example effect'],
        ['NSW CESE, Cognitive load theory: research that teachers really need to understand', 'https://education.nsw.gov.au/about-us/education-data-and-research/cese/publications/literature-reviews/cognitive-load-theory', 'a practical, well-referenced summary'],
        ['Expertise reversal meta-analysis (2025)', 'https://www.sciencedirect.com/science/article/pii/S0959475225000660', 'guidance helps novices; independence helps experts'],
        ['Cognitive Load Theory in Computing Education Research', 'https://dl.acm.org/doi/full/10.1145/3483843', 'why programming novices benefit from worked examples and faded guidance']
      ])
    ],
    checkpoint: reflect(
      'Design a 25-minute study block for a topic you are learning now. In comments, name the full worked example, the faded step, the independent problem, and the extraneous load you will remove. Then run the checkpoint and mark the lesson done.',
      `// TOPIC:
// FULL EXAMPLE:
// FADED STEP:
// INDEPENDENT PROBLEM:
// EXTRANEOUS LOAD I WILL REMOVE:
// HOW I WILL CHECK, NOT JUST FEEL:
`,
      [
        'A faded step is one specific decision removed, not half the example deleted.',
        'Extraneous load is often physical: a second monitor, a cluttered tab bar, a tutorial playing while you code.'
      ],
      `// TOPIC: recursion on a binary tree.
// FULL EXAMPLE: trace a three-node tree, naming the base case and the two calls.
// FADED STEP: cover the return value and predict it before checking.
// INDEPENDENT PROBLEM: write the same traversal from an empty editor.
// EXTRANEOUS LOAD: close the video and the second tutorial tab.
// CHECK: explain the call stack from memory, then run three cases.
`
    )
  },

  {
    id: 'ltl-03-attention',
    title: '03 · Attention is the door',
    summary: 'You cannot learn what you never attend to. Protect the narrow gate with a smaller environment, an if-then plan, and a short sprint that ends before fatigue turns into fake work.',
    level: 'beginner',
    minutes: 35,
    language: 'learning',
    tags: ['Attention', 'Focus', 'Habits', 'Implementation intentions', 'Environment'],
    objectives: [
      'Explain selective attention and the cost of task switching in practical terms.',
      'Design an if-then plan for one recurring distraction.',
      'Run a short focus sprint with a clear intention and a defined stopping point.'
    ],
    sections: [
      p('Attention is the doorman of working memory. Nothing reaches the narrow gate unless it is selected, and selection is not free. Every time you check a message, glance at a badge, or reopen the tab you closed ten minutes ago, you pay a reorientation cost. The cost is small per switch and enormous per session. The result is a familiar paradox: a day of constant activity that produced almost no learning.'),

      p('This is not a moral failing. The brain is built to monitor for change; notifications exploit that. The practical question is not “how do I become a monk?” but “how do I make the desired focus the path of least resistance for the next 25 minutes?”'),

      p('Start with the evidence, including its limits. A meta-analysis of experimental studies found that mobile-phone distraction during learning had a negative medium-to-large effect on immediate recall (Hedges’ <em>g</em> ≈ −0.65). The “mere presence” effect — phone on the desk, not in use — is less consistent: some studies find a working-memory cost, others do not. The robust move is not superstition about a rectangle; it is reducing the <em>opportunity</em> for attention to leave and the <em>effort</em> required to return.'),

      table(
        ['Lever', 'Why it helps', 'Concrete version'],
        [
          ['Distance', 'Reduces the chance of an automatic check', 'Phone in another room or a drawer, not face-down on the desk'],
          ['Single focus', 'Avoids split attention and reorientation', 'One editor, one lesson, one scratchpad; everything else closed'],
          ['Precommitment', 'Moves the decision earlier, when you are calm', '“After I open the lesson, I put the phone in the drawer.”'],
          ['Capture', 'Parks intrusive thoughts without acting on them', 'A notepad for “look this up later” items'],
          ['Timebox', 'Gives attention a finish line', '25 minutes, then a real break'],
          ['Recovery', 'Restores the gate after effort', 'Stand, walk, water, no feed; five minutes']
        ],
        'No single lever is magic. Stack two or three and judge the session by what you produced, not by how virtuous it felt.'
      ),

      p('An if-then plan applies implementation-intention research to a real study session. Instead of “I should focus more,” you name a cue and a response: <strong>“If I sit down to study, then I put my phone in the desk drawer and open only the lesson.”</strong> A meta-analysis of hundreds of tests found that plans in this contingent format tend to help, especially when the person is genuinely motivated and rehearses the plan. The average benefit is modest, and the literature shows signs of publication bias, so treat it as a cheap experiment rather than a guarantee. The cue still does useful cognitive work; you do not have to rely on a fresh act of will every time.'),

      note('Make it embarrassingly specific', '<p>“If I feel the urge to check a message, then I write the urge on the scratchpad and return to the current line.” This is better than “ignore distractions,” because it gives the impulse a place to go. The goal is not to suppress the thought; it is to avoid paying the switching cost.</p>', 'tip'),

      p('A focus sprint is deliberately short because attention is a resource, not a personality trait. Twenty-five minutes is a convention, not a law. The important parts are: one intention at the start, one artefact at the end, and a real break. If you finish the sprint with a clearer next step, it worked. If you finish with a cleaned-up desktop and no artefact, you did admin, not learning.'),

      quiz(
        'Which is the best if-then plan?',
        ['“I will try to focus harder tomorrow.”', '“If I open my laptop after lunch, then I put the phone in the drawer and open the lesson.”', '“I will not check social media.”', '“I will study for four hours.”'],
        1,
        'A useful implementation intention names a concrete cue and a concrete response. “Try harder” has no cue; “do not check” asks for suppression; “four hours” is a duration, not a behaviour.'
      ),

      quiz(
        'What is the most defensible conclusion about phones and learning?',
        ['The mere presence of a phone always destroys learning', 'Phone use during study reliably competes with attention; reducing access is a sensible default', 'Phones have no effect on recall', 'Only social media matters'],
        1,
        'Distraction during learning has good evidence of harm. The mere-presence effect is mixed. You do not need the strongest claim to justify putting the phone out of reach.'
      ),

      p('There is a deeper point hiding here. Attention is not just “time on task.” It is the selection of what gets processed. A hour of divided attention can produce less learning than fifteen minutes of undivided retrieval. This is why a short, protected session often beats a long, leaky one. It is also why “I was up late studying” can be technically true and practically misleading: the last hour may have been mostly re-reading, tab-switching, and fatigue.'),

      note('A five-minute listening sprint', '<p>Pick a five-minute talk or podcast segment on something you are learning. Listen once without a transcript or notes, then pause and write three claims from memory. Replay only the parts you could not reconstruct, and finish by naming one thing the speaker did that helped comprehension and one thing that made it harder. This is not an “auditory learner” exercise; it is retrieval from a spoken source, with the same rule as reading: produce before you review.</p>', 'tip'),

      retrieval(
        'Design an if-then plan for your most reliable distraction. Name the cue, the response, and the environment change that makes the response easier. Then explain why the cue matters.',
        '<p>Example: “If I open the lesson file, then I put my phone in the desk drawer and start a 25-minute timer.” The cue is opening the lesson, not a vague intention to focus. The environment change (phone in drawer) reduces the cost of the response and the opportunity for an automatic check. The cue matters because it attaches the behaviour to a stable moment, so it does not depend on remembering to be disciplined later.</p>',
        'Use the formula: “If [specific cue], then [specific response].” Add one environment change.'
      ),

      drill([
        'Measure one session honestly: set a 25-minute timer and mark every attention departure on paper. Do not judge; count.',
        'Move the phone out of the room for the next sprint. Compare the count.',
        'Write one if-then plan and rehearse it out loud twice before the next session.',
        'At the end of the sprint, write the next concrete step. Stop while you still know what it is.'
      ]),

      mission([
        'Minutes 0–7: read the lesson and write the definition of selective attention in your own words.',
        'Minutes 7–15: list your three most common attention leaks and the cue that precedes each one.',
        'Minutes 15–23: turn one leak into an if-then plan. Make the response physical and specific.',
        'Minutes 23–31: run a 25-minute sprint with one artefact as the goal. Count departures on paper.',
        'Minutes 31–35: write the checkpoint. Name the artefact you produced, not the time you spent.'
      ]),

      sources([
        ['Mobile multitasking and learning: a meta-analysis (2025)', 'https://www.sciencedirect.com/science/article/pii/S0747563224003005', 'phone distraction during learning and immediate recall'],
        ['Does the mere presence of a smartphone impact cognitive performance? A meta-analysis (2023)', 'https://www.tandfonline.com/doi/abs/10.1080/15213269.2023.2286647', 'the “brain drain” evidence is narrower and more mixed than headlines suggest'],
        ['Implementation intentions: 642 tests (2024)', 'https://www.tandfonline.com/doi/full/10.1080/10463283.2024.2334563', 'if-then plans, rehearsal, and the conditions that make them work']
      ])
    ],
    checkpoint: reflect(
      'Write your if-then focus plan in comments: cue, response, environment change, and the artefact you will finish. Then run the checkpoint and mark the lesson done.',
      `// IF (cue):
// THEN (response):
// ENVIRONMENT CHANGE:
// ARTEFACT I WILL FINISH:
// HOW I WILL COUNT ATTENTION LEAKS:
`,
      [
        'A cue should be something that reliably happens, like opening the editor or sitting at the desk.',
        'An artefact is something you can point to: a paragraph, a diagram, a passing test, a list of questions.'
      ],
      `// IF: I open the lesson page after lunch.
// THEN: I put the phone in the drawer and start a 25-minute timer.
// ENVIRONMENT CHANGE: one browser window, no chat apps, scratchpad on the desk.
// ARTEFACT: a five-question recall set written from memory.
// COUNT: one tally for every reach for the phone.
`
    )
  },

  {
    id: 'ltl-04-meaning',
    title: '04 · Meaning is the glue — and learning styles are a myth',
    summary: 'Elaboration and self-explanation build hooks between new ideas and what you already know. The popular “visual / auditory / kinaesthetic” matching model does not survive controlled tests; use multiple representations because they reveal different structure, not because they match a label.',
    level: 'intermediate',
    minutes: 45,
    language: 'learning',
    tags: ['Elaboration', 'Self-explanation', 'Learning styles', 'Neuromyths', 'Dual coding'],
    objectives: [
      'Use elaborative questions and self-explanation to connect new material to prior knowledge.',
      'Explain what would count as evidence for the learning-styles matching hypothesis, and why the evidence is missing.',
      'Replace style-matching with a defensible multimodal study design.'
    ],
    sections: [
      p('If working memory is a narrow gate, meaning is what lets more than four things walk through. A fact tied to a cause, an example, a contrast, and a use is not one isolated item; it is a small network. The network gives retrieval more routes and gives you more ways to notice when an idea does not fit.'),

      p('The technical name for one of the best ways to build that network is <strong>elaborative interrogation</strong>: asking and answering “why is this true?” and “how does this connect to what I know?” A close cousin is <strong>self-explanation</strong>: explaining the steps of a worked example or the logic of a passage to yourself. A meta-analysis of 64 studies found an average effect around <em>g</em> = 0.55 for prompted self-explanation; later reviews find effects across retention and transfer, though the size depends on the quality of the prompt and the learner’s prior knowledge. It is not a magic phrase. It is a demand to generate structure rather than recognise it.'),

      note('The self-explanation ladder', '<ol><li><strong>What is the claim?</strong> Say it without jargon.</li><li><strong>Why is it true?</strong> Give a cause or a mechanism.</li><li><strong>Where does it fail?</strong> Name a boundary or a counterexample.</li><li><strong>How does it connect?</strong> Link it to one thing you already know.</li><li><strong>What would I do with it?</strong> Apply it to a tiny case.</li></ol><p>Most learners stop at step one. Steps two through five are where the learning happens.</p>', 'tip'),

      p('Now the controversy. The idea of “learning styles” usually means that each person has a preferred mode — visual, auditory, kinaesthetic, or reading/writing — and that teaching should match that preference. The matching claim is often called the <strong>meshing hypothesis</strong>. It is intuitively appealing, widely believed, and not supported by the controlled evidence.'),

      p('To test it properly, you need a specific design: classify learners by style, randomly assign each group to matched and mismatched instruction, give everyone the same final test, and find a <strong>crossover interaction</strong>. Visual learners should do better with visual instruction <em>and</em> auditory learners should do better with auditory instruction. Without that crossover, a study has not shown matching; it has shown that one method is better overall. Reviews of the literature have repeatedly found that the necessary studies are scarce and that the ones with adequate designs do not produce the crossover. Pashler and colleagues concluded that there is no adequate evidence base to justify learning-style assessments in general education.'),

      table(
        ['Claim', 'What the evidence actually shows', 'What to do instead'],
        [
          ['“I am a visual learner, so diagrams are my best route.”', 'Preferences are real, but matching instruction to them does not reliably improve outcomes.', 'Use diagrams when the content has spatial or structural information; pair them with words.'],
          ['“Auditory learners should listen instead of read.”', 'Modality preference does not predict a learning advantage from matched instruction.', 'Listen when audio adds something (pronunciation, pacing, discussion), and retrieve in writing.'],
          ['“Kinaesthetic learners need to move to learn.”', 'There is no reliable crossover interaction supporting the matching claim.', 'Use manipulation and movement when the task is physical or spatial; otherwise design active retrieval.'],
          ['“Testing my style will tell me how to study.”', 'Style assessments often have low correspondence with objectively measured abilities.', 'Assess what you can do: blank-page recall, worked problems, teach-back, transfer tasks.']
        ],
        'A preference can shape what you enjoy. It does not license a claim about what will make you learn more.'
      ),

      myth(
        '“People use only 10% of their brain.”',
        'Myth',
        'Modern imaging shows widespread activity across the brain, including during sleep and routine tasks. There is no dormant 90% waiting to be unlocked. The myth is appealing because it promises hidden potential, but improvement comes from better practice, sleep, feedback, and retrieval — not from accessing inactive tissue.'
      ),

      myth(
        '“Some people are left-brained and logical; others are right-brained and creative.”',
        'Myth',
        'The hemispheres do have some specialised functions, but almost every complex task recruits distributed networks across both. A personality type based on hemispheric dominance is not supported. You are not a one-sided brain in a jar; you are a whole nervous system in a context.'
      ),

      p('Multimodal instruction is still valuable. Not because it matches a style, but because different representations expose different structure. A diagram can show relationships that prose hides. A worked example can make a procedure concrete. A verbal explanation can name the rule that the diagram only implies. A retrieval prompt can reveal whether you can reconstruct any of it. The test is <em>does this representation carry information the others do not?</em>, not <em>does it match my label?</em>'),

      p('There is a caution on the other side: adding representations can also add extraneous load. Narrating a diagram while showing the same words on screen, or splitting a worked example across two panes, can create redundancy and split attention. Good multimodal design integrates related pieces and removes decorative noise. More is not automatically better.'),

      quiz(
        'Which result would actually support the learning-styles matching hypothesis?',
        ['Visual learners score higher than auditory learners on a visual test', 'Visual learners do better with visual instruction, and auditory learners do better with auditory instruction, on the same test', 'All learners do better with diagrams', 'Learners say they prefer matched materials'],
        1,
        'The matching hypothesis needs a crossover interaction. A main effect for one method, or a preference rating, does not establish that matching helps.'
      ),

      quiz(
        'What is the best reason to use a diagram and a verbal explanation together?',
        ['It matches two learning styles at once', 'Each representation can carry different structural information, and integration can support understanding', 'It makes the lesson longer', 'Visual information always beats text'],
        1,
        'The rationale is informational, not stylistic. Use multiple representations when they add distinct structure and are integrated well; avoid redundancy and split attention.'
      ),

      p('Here is a concrete self-explanation of a code idiom. Suppose you see <code>items.map(transform)</code> and you want to understand it rather than memorise it. First claim: “map produces a new array by applying a function to each element.” Why: “It preserves order and length; it does not change the original array.” Boundary: “It is not for filtering or accumulating; those have different shapes.” Connection: “It is like a factory line where each station applies the same operation.” Application: “<code>[1, 2, 3].map(n =&gt; n * 2)</code> gives <code>[2, 4, 6]</code>.” That is five steps, and each one creates a different retrieval route.'),

      retrieval(
        'A friend says: “I am a kinaesthetic learner, so I cannot learn from reading. My teacher should let me move around.” Respond with respect and evidence. What is true in the friend’s experience, what is not supported, and what would you suggest instead?',
        '<p>The friend’s <strong>preference</strong> and restlessness are real, and movement breaks can support attention. What is not supported is the inference that matching instruction to a kinaesthetic style improves learning. Controlled tests have not found the required crossover. Suggest keeping movement as an attention strategy, while adding active retrieval: build something, explain it, test it, and get feedback. The goal is to make the content active, not to assign the learner to a modality.</p>',
        'Separate preference, attention, and evidence of learning. Do not dismiss the experience; dispute the inference.'
      ),

      drill([
        'Take one concept from your current lesson. Write the five self-explanation questions and answer them without notes.',
        'Draw a diagram of the concept from memory. Label the relationships, not the decorations.',
        'Explain the diagram out loud in 60 seconds. Notice where you reach for vague words like “thing” or “stuff.”',
        'Find one boundary case where the concept fails, and write it down.'
      ]),

      mission([
        'Minutes 0–8: read the lesson. Write the difference between a preference and a learning outcome.',
        'Minutes 8–18: work through the self-explanation ladder on a concept you already know.',
        'Minutes 18–28: take the quiz and write a one-sentence correction for any wrong answer.',
        'Minutes 28–38: redesign one study material for a friend: add a diagram, a verbal rule, and a retrieval question. Remove one decorative element.',
        'Minutes 38–45: write the checkpoint. Explain one concept to an imaginary beginner without using the word “just.”'
      ]),

      sources([
        ['Bisra et al. (2018), Inducing Self-Explanation: a Meta-Analysis', 'https://link.springer.com/article/10.1007/s10648-018-9434-x', 'prompted self-explanation and its average effect'],
        ['Pashler et al. (2008), Learning Styles: Concepts and Evidence', 'https://journals.sagepub.com/doi/full/10.1111/j.1539-6053.2009.01038.x', 'the crossover-interaction standard and the missing evidence'],
        ['Hattie & O’Leary (2025), Learning Styles, Preferences, or Strategies?', 'https://link.springer.com/article/10.1007/s10648-025-10002-w', 'why the matching hypothesis persists despite the evidence'],
        ['MIT Horizon, Neuromyths', 'https://horizon.mit.edu/insights/neuromyths', 'a short, accurate debunk of the 10% and left/right-brain myths'],
        ['Cognitive load theory and the split-attention effect', 'https://link.springer.com/article/10.1007/s10648-019-09465-5', 'why adding representations can help or hurt']
      ])
    ],
    checkpoint: reflect(
      'Pick one idea you are learning. Write a five-step self-explanation in comments: claim, why, boundary, connection, application. Then run the checkpoint and mark the lesson done.',
      `// CLAIM (plain language):
// WHY (mechanism or cause):
// BOUNDARY (where it fails or stops):
// CONNECTION (what I already know):
// APPLICATION (a tiny case):
// REPRESENTATION I WILL ADD (diagram, table, example):
`,
      [
        'The “why” must be a mechanism, not a restatement. “Because it is better” is not an explanation.',
        'A boundary can be a counterexample, a precondition, or a case where the idea is the wrong tool.'
      ],
      `// CLAIM: map transforms every element and returns a new array.
// WHY: it applies the function in order without mutating the original.
// BOUNDARY: it cannot remove elements or accumulate a single value.
// CONNECTION: like a factory line with the same station at every position.
// APPLICATION: [1, 2, 3].map(n => n * 2) gives [2, 4, 6].
// REPRESENTATION: a three-column table of input, transform, output.
`
    )
  },

  {
    id: 'ltl-05-retrieval',
    title: '05 · Retrieval is the test that teaches',
    summary: 'The act of pulling an idea out of memory changes the memory. Learn how to design retrieval that is effortful, specific, and followed by feedback — and why “I recognise it” is not the same as “I can use it.”',
    level: 'intermediate',
    minutes: 45,
    language: 'learning',
    tags: ['Retrieval practice', 'Testing effect', 'Feedback', 'Flashcards', 'Transfer'],
    objectives: [
      'Explain the testing effect and why retrieval is a learning event, not only an assessment.',
      'Turn a passage or worked example into retrieval questions at several levels of difficulty.',
      'Use feedback to correct errors without turning retrieval back into rereading.'
    ],
    sections: [
      p('In one classic experiment, students read a passage and then either reread it or took a recall test. Immediately afterward, the rereaders felt more confident and performed slightly better. A week later, the testers outperformed them substantially. The pattern has been repeated across materials and ages: the act of retrieving changes the memory, even when the retrieval is imperfect. This is the <strong>testing effect</strong>, and it is one of the most useful findings in learning science.'),

      p('Why does retrieval help? It strengthens the route to the memory, not just the storage. It forces reconstruction, which exposes gaps. It creates a diagnostic moment: you find out what you can actually produce, not what you can recognise. And when feedback follows, it lets you correct the reconstruction before it consolidates. The effort is the point. A retrieval attempt that feels easy is often just a recognition check.'),

      table(
        ['Weak retrieval', 'Strong retrieval'],
        [
          ['Looking at a flashcard and thinking “I know that.”', 'Saying the answer out loud before turning the card.'],
          ['Rereading a highlighted sentence.', 'Closing the page and writing the idea from memory.'],
          ['Choosing a familiar multiple-choice option.', 'Generating an example and explaining why it fits.'],
          ['Copying a worked example.', 'Reconstructing the example from the state story, then checking.'],
          ['Reviewing notes the night before.', 'Retrieving after a delay, when the answer is not immediately available.']
        ],
        'The useful difficulty is the gap between “I can recognise it” and “I can produce it.”'
      ),

      p('Retrieval is not only flashcards. It includes free recall (write everything you remember), pretesting (attempt questions before you study), elaborative questions (“why does this work?”), teach-back (explain it to an imagined beginner), and application (use the idea in a new case). Each one retrieves a different kind of knowledge. If your assessment will ask you to choose a strategy, practise choosing. If it will ask you to write code, practise writing code from a blank editor, not just reading it.'),

      note('The retrieval ladder', '<ol><li><strong>Recognise:</strong> can you pick the correct definition from options?</li><li><strong>Recall:</strong> can you produce the definition without options?</li><li><strong>Explain:</strong> can you say why it is true and where it fails?</li><li><strong>Apply:</strong> can you use it on a new example?</li><li><strong>Transfer:</strong> can you choose it in a mixed set, without being told which idea applies?</li></ol><p>Most study stops at rung one. The exam usually lives at rungs three to five.</p>', 'tip'),

      p('Feedback should be timely enough to prevent a wrong answer from becoming confident, but it does not have to be instantaneous. The key is that it is <em>informative</em>: it tells you what was wrong and why. A bare “incorrect” is weaker than a correction that names the missing distinction. After feedback, try the question again later; the goal is not to feel corrected, but to retrieve correctly on a future attempt.'),

      quiz(
        'Why is a multiple-choice quiz often weaker practice than free recall?',
        ['It is always too difficult', 'The options do the retrieval work; recognising the answer can substitute for producing it', 'It cannot provide feedback', 'It takes too little time'],
        1,
        'Multiple-choice can be useful for recognition and discrimination, but it often lets the learner choose a familiar option instead of reconstructing the answer. Use it deliberately, then add production tasks.'
      ),

      quiz(
        'What should happen immediately after a retrieval attempt?',
        ['Nothing; the attempt is enough', 'Compare with a model or receive explanatory feedback, then correct the gap', 'Reread the entire chapter', 'Switch to a new topic to avoid interference'],
        1,
        'Retrieval opens a gap; feedback closes it. Without feedback, a confident error can persist. The correction should be specific, not a full reread.'
      ),

      p('A practical way to build retrieval is the <strong>five-question page</strong>. Read a section, close it, and write five questions: one definition, one cause, one contrast, one application, one boundary. Answer them from memory. Then check only the answers you could not produce. This converts passive reading into a small, reusable question bank without requiring a flashcard app.'),

      html(`<h3>Worked example: from paragraph to questions</h3><p>Passage: “A stack removes the most recently added item first. A queue removes the earliest added item first.”</p><ol><li><strong>Definition:</strong> What order does a stack use?</li><li><strong>Cause:</strong> Why does the most recent item come out first?</li><li><strong>Contrast:</strong> How does a queue differ in one sentence?</li><li><strong>Application:</strong> Which structure would you use for undo history? Why?</li><li><strong>Boundary:</strong> What happens if you pop an empty stack?</li></ol><p>The questions are deliberately answerable without the exact wording. That is the point: you are retrieving the model, not the paragraph.</p>`),

      p('Pretesting is the strange cousin of retrieval. Trying a question before you know the answer can improve later learning, even when your first attempt is wrong — especially when feedback follows. The mechanism is partly attention: the attempt creates a gap that makes the subsequent explanation relevant. Do not use pretesting as a graded diagnostic; use it as a way to prime the question. The discomfort is not a sign that you are doing it wrong.'),

      retrieval(
        'You have just read a page about a new API. Design five retrieval questions at different rungs of the ladder. Then explain how you would check your answers without simply rereading the page.',
        '<p>Example: (1) Definition — What does the API return? (2) Cause — Why does it behave that way? (3) Contrast — How does it differ from the alternative? (4) Application — Which call would you use for this case? (5) Boundary — What happens on invalid input? Check by answering from memory, then opening only the specific line or documentation needed to correct the gap. Do not reread the whole page; that would replace retrieval with recognition.</p>',
        'Use the five rungs from the lesson: recognise, recall, explain, apply, transfer. Aim for at least three rungs above recognition.'
      ),

      drill([
        'Take a page you have read today. Close it and write five questions using the five-question recipe.',
        'Answer all five from memory. Mark each answer as produced, partial, or missing.',
        'Check only the missing and partial answers. Write a one-line correction for each.',
        'Schedule the same five questions for tomorrow. Retrieval again, not rereading.'
      ]),

      mission([
        'Minutes 0–8: read the lesson and write the difference between recognition and reconstruction.',
        'Minutes 8–18: turn one page of notes into five questions at different rungs.',
        'Minutes 18–28: answer from memory, then check only the gaps.',
        'Minutes 28–38: pretest yourself on a topic you have not studied yet. Write what you expect to learn.',
        'Minutes 38–45: write the checkpoint. Name one place where you will replace rereading with retrieval this week.'
      ]),

      sources([
        ['Roediger & Karpicke (2006), Test-Enhanced Learning', 'https://journals.sagepub.com/doi/10.1111/j.1467-9280.2006.01693.x', 'the classic rereading-versus-retrieval experiment'],
        ['Dunlosky et al. (2013), Improving Students’ Learning With Effective Learning Techniques', 'https://journals.sagepub.com/doi/full/10.1177/1529100612453266', 'practice testing as a high-utility technique'],
        ['Carpenter, Pan & Butler (2022), The science of effective learning with spacing and retrieval practice', 'https://www.nature.com/articles/s44159-022-00089-1', 'mechanisms, moderators, and practical implementation'],
        ['Yang et al. (2023), Mind the Gap Between Comprehension and Metacomprehension', 'https://journals.sagepub.com/doi/10.3102/00346543221094083', 'why retrieval and delayed judgments improve calibration']
      ])
    ],
    checkpoint: reflect(
      'Build a five-question retrieval set for one topic in comments: definition, cause, contrast, application, boundary. Then write when you will answer it again. Run the checkpoint and mark the lesson done.',
      `// TOPIC:
// 1. DEFINITION:
// 2. CAUSE:
// 3. CONTRAST:
// 4. APPLICATION:
// 5. BOUNDARY:
// FIRST RETRIEVAL: (date)
// SECOND RETRIEVAL: (date)
`,
      [
        'A question you can answer by scanning the page is too easy. Close the page first.',
        'Keep the answer key separate from the questions so you cannot glance at it.'
      ],
      `// TOPIC: JavaScript array methods.
// 1. DEFINITION: What does filter return? A new array of elements that pass the predicate.
// 2. CAUSE: Why does it not mutate the original? It builds a new array from selected elements.
// 3. CONTRAST: How is filter different from map? map transforms every element; filter removes some.
// 4. APPLICATION: Keep only even numbers from [1, 2, 3, 4].
// 5. BOUNDARY: What does filter return when nothing passes? An empty array, not null.
// FIRST RETRIEVAL: tomorrow.
// SECOND RETRIEVAL: day 4.
`
    )
  }
];
