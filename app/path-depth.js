// The path overview gets its depth from three things the problem list alone
// cannot show: what each stage makes you able to do, what to check before
// moving on, and the small artifact that proves the path transferred.
export const pathDepth = {
  foundations: {
    capstone: 'Write a small input validator that reads a value, rejects a bad shape, and reports the cost of its own scan.',
    outcomes: [
      'Turn a plain-language task into typed inputs, a required output, and one hand-traced example.',
      'Choose a loop or branch from the state that must survive each iteration, not from the shape of the code.',
      'Explain the runtime and extra memory of a short program, including one case where the simple answer is not enough.'
    ]
  },
  arrays: {
    capstone: 'Implement a one-pass array scan and prove that every index is visited once, including duplicates and an empty input.',
    outcomes: [
      'Translate between a position, its value, and the prefix already processed.',
      'Replace a repeated range scan with a prefix or suffix summary and state what the summary means.',
      'Defend an in-place boundary algorithm when values repeat or fall outside the useful index range.'
    ]
  },
  strings: {
    capstone: 'Build a text normalizer plus a substring checker, and explain whether each operation works on bytes, code units, or characters.',
    outcomes: [
      'Choose the unit of comparison before normalizing case, spaces, or punctuation.',
      'Represent a word by a signature that groups equivalent strings without accidental collisions.',
      'Maintain a contiguous substring window and update its character counts in both directions.'
    ]
  },
  hashing: {
    capstone: 'Replace one nested search with a map or set, then defend the key, the stored value, and the missing-key behavior.',
    outcomes: [
      'Decide whether a set, a frequency map, or a map of positions is the right memory.',
      'Design a key that captures the relationship the problem actually asks about.',
      'Turn a prefix condition into a lookup for an earlier prefix state and count repeated states.'
    ]
  },
  pointers: {
    capstone: 'Write a two-pointer scan with an explicit duplicate policy and explain why no candidate pair is skipped.',
    outcomes: [
      'Move a boundary only when the ordering proves the discarded side cannot hold a better answer.',
      'Separate the read position from the write position and describe the processed prefix.',
      'Sort, scan inward, and skip duplicate answers without losing a distinct valid one.'
    ]
  },
  window: {
    capstone: 'Implement a variable-size window whose invariant survives duplicates, then argue that each boundary moves at most n times.',
    outcomes: [
      'Add the entering value and remove the leaving value so a fixed window stays exact.',
      'Restore a window invariant by shrinking from the left before recording an answer.',
      'Track required counts, not just distinct values, and handle a window with surplus characters.'
    ]
  },
  search: {
    capstone: 'Implement lower-bound and an answer-space search with explicit interval conventions, then test the empty and all-false cases.',
    outcomes: [
      'Keep one interval convention and show that every miss strictly shrinks the candidate range.',
      'Find the first or last position satisfying a monotonic predicate, including the boundary outside the array.',
      'Turn an optimization question into a feasibility test and search the smallest or largest feasible answer.'
    ]
  },
  stack: {
    capstone: 'Use a stack to resolve unresolved work in one pass, then account for the amortized cost of every push and pop.',
    outcomes: [
      'Match nested or closing events to the most recent unresolved item, with an explicit empty-stack policy.',
      'Maintain a monotonic stack and explain which earlier candidates a new value permanently resolves.',
      'Derive the nearest smaller boundary for every position and convert it into an area or range answer.'
    ]
  },
  lists: {
    capstone: 'Reverse and merge a linked list without losing the tail, then draw every link before and after the mutation.',
    outcomes: [
      'Save the next reference before changing a link so the remainder never becomes unreachable.',
      'Use a dummy head, fast and slow references, or a gap to simplify head and tail edge cases.',
      'Rewire several nodes at once and prove that no node is orphaned or visited twice.'
    ]
  },
  trees: {
    capstone: 'Write a traversal that returns one value to its parent while maintaining a separate best answer for the whole tree.',
    outcomes: [
      'Define the base case and exactly what a recursive call returns to its parent.',
      'Choose breadth-first levels or ordered bounds based on the question the tree must answer.',
      'Separate the value passed upward from the global answer updated inside the recursion.'
    ]
  },
  graphs: {
    capstone: 'Model a grid or dependency graph, choose DFS or BFS, and justify the visited state and the moment it is marked.',
    outcomes: [
      'Represent positions as vertices, legal moves as edges, and mark visits at one consistent time.',
      'Resolve prerequisites with a topological order and distinguish a blocked node from a cycle.',
      'Pick BFS or a weighted search from the edge costs and prove why the first arrival is optimal.'
    ]
  },
  dp: {
    capstone: 'Derive a recurrence from a written state definition, fill a small table, and reduce its memory without changing the result.',
    outcomes: [
      'Name a state in one sentence, anchor the base cases, and derive each transition from smaller states.',
      'Enumerate choices at a state and represent impossible outcomes explicitly.',
      'Label both indices of a two-dimensional state and check the first row and column by hand.'
    ]
  },
  backtracking: {
    capstone: 'Enumerate all valid configurations with a choose/undo cycle and prune one branch that cannot possibly succeed.',
    outcomes: [
      'Draw the decision tree and record a result only at the correct base case.',
      'Prune with a necessary condition and skip duplicate branches without skipping distinct solutions.',
      'Track occupied or used state explicitly and restore every change on the return path.'
    ]
  },
  sorting: {
    capstone: 'Choose a comparison key, define the tie policy, and quantify what sorting buys before writing the scan that follows.',
    outcomes: [
      'State the ordering, test equal keys and negative values, and account for the sort cost.',
      'Use sorted order to keep a current group or interval instead of comparing every earlier item.',
      'Handle custom ties and explain when selection or counting beats a full comparison sort.'
    ]
  },
  intervals: {
    capstone: 'Sort and sweep a set of intervals with an explicit endpoint policy, then handle touching, nested, and empty ranges.',
    outcomes: [
      'Decide whether endpoints are inclusive before testing overlap, then compare neighboring ranges.',
      'Choose the interval that leaves the most room for the future and justify the choice.',
      'Process shared coordinates in a deliberate order so touching intervals have the required meaning.'
    ]
  },
  heap: {
    capstone: 'Maintain a bounded heap and show why every discarded candidate is provably worse than the retained set.',
    outcomes: [
      'Keep only the k best candidates and put the least useful retained candidate at the top.',
      'Merge sources or schedule tasks by always taking the next item under one ordering key.',
      'Update a streaming structure after each input and keep the two sides of a median balanced.'
    ]
  },
  greedy: {
    capstone: 'State a greedy choice and defend it with an exchange argument that turns any optimum into one containing that choice.',
    outcomes: [
      'Track only the state needed to make the next local decision and name what can be forgotten.',
      'Order candidates so the next choice preserves the most room for a valid continuation.',
      'Compare the greedy answer with an optimal one and show where the exchange fails, if it does.'
    ]
  },
  bitwise: {
    capstone: 'Encode a set of decisions as bits, separate signed from unsigned assumptions, and bound the resulting state space.',
    outcomes: [
      'Read masks and shifts as operations on individual bit positions, including zero and signed values.',
      'Combine values with AND, OR, and XOR only after naming which bits carry the information.',
      'Represent a subset as a bitmask and estimate when the exponential mask space is still practical.'
    ]
  },
  matrix: {
    capstone: 'Traverse or transform a matrix in place with boundaries that never revisit a cell, including a non-square grid.',
    outcomes: [
      'Keep row and column bounds separate and trace the four corners before writing the loop.',
      'Maintain direction and consumed edges so a spiral or rotation neither repeats nor skips a cell.',
      'Treat a cell plus its extra state as a graph node, checking bounds and visits before every move.'
    ]
  },
  trie: {
    capstone: 'Build a trie and combine prefix pruning with a search, including the end-of-word marker and a wildcard path.',
    outcomes: [
      'Walk one character per edge and distinguish a complete word from a shared prefix.',
      'Branch only where the search permits it, and check the end marker before reporting a match.',
      'Stop a deeper search as soon as the current prefix has no continuation, restoring state on return.'
    ]
  },
  design: {
    capstone: 'Design a data structure from its operation contract and preserve one stated invariant through every update and removal.',
    outcomes: [
      'List every required operation, its promised cost, and its behavior on an empty structure.',
      'Combine indexes so lookups and updates describe the same items after every mutation.',
      'Test repeated updates, capacity limits, and removal of an absent or least-recent item.'
    ]
  }
};
