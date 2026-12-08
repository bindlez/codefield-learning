import {contentPaths} from './content/path-index.js';

export const roadmaps = {
  'Array':['contains-duplicate','two-sum','maximum-subarray','product-of-array-except-self','3sum','first-missing-positive'],
  'String':['valid-anagram','valid-palindrome','longest-common-prefix','group-anagrams','longest-substring-without-repeating-characters','minimum-window-substring'],
  'Hash Table':['contains-duplicate','valid-anagram','two-sum','group-anagrams','top-k-frequent-elements'],
  'Two Pointers':['move-zeroes','valid-palindrome','two-sum-ii-input-array-is-sorted','3sum','trapping-rain-water'],
  'Sliding Window':['maximum-average-subarray-i','minimum-size-subarray-sum','longest-substring-without-repeating-characters','minimum-window-substring'],
  'Binary Search':['binary-search','search-insert-position','find-first-and-last-position-of-element-in-sorted-array','search-in-rotated-sorted-array'],
  'Stack':['valid-parentheses','min-stack','daily-temperatures','largest-rectangle-in-histogram'],
  'Linked List':['reverse-linked-list','merge-two-sorted-lists','linked-list-cycle','reorder-list','reverse-nodes-in-k-group'],
  'Tree':['maximum-depth-of-binary-tree','invert-binary-tree','binary-tree-level-order-traversal','validate-binary-search-tree','binary-tree-maximum-path-sum'],
  'Graph':['find-if-path-exists-in-graph','number-of-islands','clone-graph','course-schedule','word-ladder'],
  'Dynamic Programming':['climbing-stairs','house-robber','coin-change','longest-increasing-subsequence','edit-distance'],
  'Backtracking':['subsets','permutations','combination-sum','word-search','n-queens']
};

/* Structured paths are the answer to "what do I solve next?". Each step says
   why it is there, so a learner can stop staring at the full 4,000-problem
   catalog and just continue the track. Ordered from easiest transferable idea
   to the next one; every slug exists in the bundled LeetCode catalog. */
const structuredPathsBase = [
  {
    id:'foundations',
    title:'Start here: coding foundations',
    level:'Beginner',
    estimate:'6–8 hours',
    summary:'The smallest set of patterns that unlocks the rest: hash lookup, a stack, two pointers, a binary tree, and one dynamic-programming recurrence.',
    tags:['Array','Hash Table','Stack','Binary Tree','Dynamic Programming'],
    steps:[
      {slug:'two-sum',why:'Learn the one-pass hash-map trade: remember what you have seen, then look for its complement.'},
      {slug:'valid-parentheses',why:'Your first stack. Push openers, match closers, and decide what an empty stack means.'},
      {slug:'merge-two-sorted-lists',why:'Practice pointer walking and a dummy head before touching harder linked-list surgery.'},
      {slug:'best-time-to-buy-and-sell-stock',why:'Track one running minimum. This is the simplest “state so far” scan.'},
      {slug:'valid-palindrome',why:'Two pointers moving inward, plus skipping characters that do not count.'},
      {slug:'invert-binary-tree',why:'A tiny recursion: swap children, then trust the same call on both subtrees.'},
      {slug:'valid-anagram',why:'Compare frequency maps and learn why sorting is not the only answer.'},
      {slug:'binary-search',why:'Write the invariant once: the answer is always inside the remaining half.'},
      {slug:'linked-list-cycle',why:'Fast and slow pointers reveal a cycle without extra memory.'},
      {slug:'maximum-subarray',why:'Decide at every index whether to extend the run or start over.'},
      {slug:'climbing-stairs',why:'Meet the recurrence you will reuse for harder dynamic programming.'},
      {slug:'reverse-linked-list',why:'Three pointers, one pass. A rite of passage for linked-list comfort.'}
    ]
  },
  {
    id:'arrays-hashing',
    title:'Arrays & hashing',
    level:'Beginner → Medium',
    estimate:'5–7 hours',
    summary:'Turn nested loops into lookups. Then push the same idea into grouping, prefix products, and pair sums.',
    tags:['Array','Hash Table','Sorting','Prefix Sum'],
    steps:[
      {slug:'contains-duplicate',why:'A set answers “have I seen this?” in one pass.'},
      {slug:'two-sum',why:'Store value → index so the complement lookup is O(1).'},
      {slug:'valid-anagram',why:'Count letters instead of comparing every pair of characters.'},
      {slug:'group-anagrams',why:'Choose a canonical key (sorted word or count signature) for each group.'},
      {slug:'top-k-frequent-elements',why:'Count first, then select the k largest counts without sorting everything.'},
      {slug:'product-of-array-except-self',why:'Prefix and suffix passes replace division and handle zeroes cleanly.'},
      {slug:'longest-consecutive-sequence',why:'Only start counting at the beginning of a run; this makes the set scan linear.'},
      {slug:'3sum',why:'Sort, fix one value, then use two pointers while skipping duplicates.'},
      {slug:'container-with-most-water',why:'Prove why moving the shorter wall is the only safe pointer move.'},
      {slug:'trapping-rain-water',why:'Combine prefix maxima or two pointers to account for every trapped unit.'}
    ]
  },
  {
    id:'two-pointers-window',
    title:'Two pointers & sliding window',
    level:'Medium',
    estimate:'6–8 hours',
    summary:'A small family of scans where both indices only move forward. Master the window invariant and many string/array problems collapse.',
    tags:['Two Pointers','Sliding Window','String','Array'],
    steps:[
      {slug:'move-zeroes',why:'Keep a write pointer for the next non-zero and preserve relative order.'},
      {slug:'valid-palindrome',why:'Warm up inward-moving pointers while ignoring punctuation.'},
      {slug:'two-sum-ii-input-array-is-sorted',why:'On sorted input, the sum tells you exactly which pointer to move.'},
      {slug:'3sum',why:'Fix one number, then solve a two-pointer pair problem with duplicate skipping.'},
      {slug:'container-with-most-water',why:'The area is limited by the shorter wall; move that one and argue why it is safe.'},
      {slug:'longest-substring-without-repeating-characters',why:'Grow the window, then shrink from the left until the duplicate is gone.'},
      {slug:'find-all-anagrams-in-a-string',why:'A fixed-size window with frequency counts; update counts when the window slides.'},
      {slug:'permutation-in-string',why:'Same fixed window, but compare the whole signature instead of one character.'},
      {slug:'minimum-window-substring',why:'Grow until valid, shrink while valid, and record the best length.'},
      {slug:'trapping-rain-water',why:'Revisit the two-pointer proof now that the pattern is familiar.'}
    ]
  },
  {
    id:'stack-binary-search',
    title:'Stacks & binary search',
    level:'Medium',
    estimate:'6–8 hours',
    summary:'Monotonic stacks and search-space halving: two patterns that look unrelated but both reward a precise invariant.',
    tags:['Stack','Binary Search','Monotonic Stack','Array'],
    steps:[
      {slug:'valid-parentheses',why:'The canonical stack: last opened must be first closed.'},
      {slug:'min-stack',why:'Store the minimum so far beside each value so push/pop stay O(1).'},
      {slug:'evaluate-reverse-polish-notation',why:'Use the stack as the expression’s working memory.'},
      {slug:'daily-temperatures',why:'A monotonic stack of unresolved indices answers “next warmer day” in one pass.'},
      {slug:'binary-search',why:'Nail the inclusive/exclusive bounds before adding rotation or answers.'},
      {slug:'search-insert-position',why:'The loop can end without finding the value; return the insertion point.'},
      {slug:'search-in-rotated-sorted-array',why:'Decide which half is sorted, then check whether the target belongs there.'},
      {slug:'find-minimum-in-rotated-sorted-array',why:'Compare the middle with the right edge to choose the unsorted half.'},
      {slug:'koko-eating-bananas',why:'Binary-search the answer, not an array index. Learn the feasibility check.'},
      {slug:'median-of-two-sorted-arrays',why:'Partition two arrays so the left half holds exactly the smaller half.'}
    ]
  },
  {
    id:'trees-graphs',
    title:'Trees & graphs',
    level:'Medium',
    estimate:'7–9 hours',
    summary:'Recursion on trees, then the same traversal instincts on grids and adjacency lists.',
    tags:['Binary Tree','Depth-First Search','Breadth-First Search','Graph'],
    steps:[
      {slug:'maximum-depth-of-binary-tree',why:'A post-order return: height is one plus the taller child.'},
      {slug:'invert-binary-tree',why:'Swap, recurse left, recurse right. Keep the base case obvious.'},
      {slug:'same-tree',why:'Compare structure and values together; a null mismatch is a real answer.'},
      {slug:'symmetric-tree',why:'Mirror recursion needs two nodes at once, not one.'},
      {slug:'binary-tree-level-order-traversal',why:'Breadth-first search with a queue and a snapshot of each level size.'},
      {slug:'validate-binary-search-tree',why:'Pass down allowed bounds, not just a parent comparison.'},
      {slug:'kth-smallest-element-in-a-bst',why:'An in-order traversal of a BST is sorted; stop at k.'},
      {slug:'number-of-islands',why:'Flood fill a grid and mark visited cells so each island is counted once.'},
      {slug:'clone-graph',why:'Map old nodes to new nodes before recursing, or cycles will loop forever.'},
      {slug:'course-schedule',why:'Detect a cycle with DFS colors or Kahn’s topological sort.'}
    ]
  },
  {
    id:'dynamic-programming',
    title:'Dynamic programming',
    level:'Medium → Hard',
    estimate:'8–10 hours',
    summary:'Start with one-dimensional decisions, then add a second dimension when the state genuinely needs it.',
    tags:['Dynamic Programming','Memoization','Array','String'],
    steps:[
      {slug:'climbing-stairs',why:'The Fibonacci recurrence in disguise. Write the base cases first.'},
      {slug:'house-robber',why:'At each house choose rob or skip; carry the best of the previous two states.'},
      {slug:'house-robber-ii',why:'A circular constraint becomes two linear subproblems.'},
      {slug:'coin-change',why:'Unbounded choices plus a minimum: iterate amounts and relax every coin.'},
      {slug:'longest-increasing-subsequence',why:'Compare the O(n²) state with the patience-sorting O(n log n) upgrade.'},
      {slug:'word-break',why:'A boolean DP over prefixes; every split is a smaller version of the same question.'},
      {slug:'unique-paths',why:'A grid state is the sum of the paths into it from above and left.'},
      {slug:'edit-distance',why:'Insert, delete, replace: three transitions in a two-dimensional table.'},
      {slug:'longest-common-subsequence',why:'Match characters or drop one side; the table makes the choice explicit.'}
    ]
  },
  {
    id:'backtracking-graphs',
    title:'Backtracking & graph search',
    level:'Medium → Hard',
    estimate:'7–9 hours',
    summary:'Choose, explore, un-choose. Then use the same search discipline on implicit graphs.',
    tags:['Backtracking','Depth-First Search','Breadth-First Search','Graph'],
    steps:[
      {slug:'subsets',why:'Every index has two choices: include it or skip it.'},
      {slug:'combination-sum',why:'Reuse allowed? Recurse at the same index; avoid duplicates by ordering candidates.'},
      {slug:'permutations',why:'Track used values so each position chooses from what remains.'},
      {slug:'word-search',why:'DFS on a grid with a visited mark that must be undone on the way out.'},
      {slug:'palindrome-partitioning',why:'Only recurse on prefixes that are palindromes; build the cut list.'},
      {slug:'number-of-islands',why:'A graph can be implicit. Flood fill is DFS without an adjacency list.'},
      {slug:'clone-graph',why:'Graph copies need a visited/created map before exploring neighbors.'},
      {slug:'course-schedule',why:'A prerequisite graph is valid only when it has no directed cycle.'},
      {slug:'rotting-oranges',why:'Multi-source BFS: start from every rotten orange at minute zero.'},
      {slug:'word-ladder',why:'BFS over a word graph finds the shortest transformation sequence.'}
    ]
  }
];

// Paths authored as content packs appear in Practice without a second hand-
// maintained step list. Titles, difficulty, and the stage rationale all come
// from the same generated path index used by Learning Paths.
const guidedPaths = contentPaths.map(path => ({
  id: path.id,
  title: path.title,
  level: 'Intermediate',
  estimate: '1.5–2 hours',
  minimumSteps: path.stages.length,
  summary: path.intro,
  tags: ['Guided path', 'JavaScript'],
  steps: path.stages.map(([title, summary, slug]) => {
    const problem = path.problems.find(item => item.slug === slug);
    return {slug, title: problem?.title || title, difficulty: problem?.difficulty || '', why: summary};
  })
}));

export const structuredPaths = [...structuredPathsBase, ...guidedPaths];

export function structuredPath(id) {
  return structuredPaths.find(path => path.id === id) || null;
}

export function nextPathStep(id, attempted = {}) {
  const path = structuredPath(id);
  if (!path) return null;
  return path.steps.find(step => !attempted[step.slug]?.passed) || path.steps[0] || null;
}

export function orderedPath(topic,catalog) {
  const track=structuredPath(topic);
  if (track) {
    const bySlug=new Map(catalog.map(problem=>[problem.slug,problem]));
    return track.steps.map(step=>bySlug.get(step.slug)).filter(Boolean);
  }
  const rank=new Map((roadmaps[topic]||[]).map((slug,i)=>[slug,i]));
  const difficulty={Easy:0,Medium:1,Hard:2};
  return catalog.filter(p=>!p.paidOnly && (rank.has(p.slug)||p.tags.some(t=>t.name===topic))).sort((a,b)=>
    (rank.get(a.slug)??Infinity)-(rank.get(b.slug)??Infinity) || difficulty[a.difficulty]-difficulty[b.difficulty] || a.number-b.number);
}
