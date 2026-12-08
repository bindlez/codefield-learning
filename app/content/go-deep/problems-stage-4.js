import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'go',
    id: 'god-worker-chunks',
    title: 'Split work into contiguous chunks',
    statement: 'Split the values into at most workers contiguous chunks of nearly equal size. Earlier chunks may contain one more element. Return an empty slice when workers is not positive or values is empty.',
    difficulty: 'Medium',
    functionName: 'workerChunks',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'workers', type: 'integer' }],
    returns: { type: 'integer[][]' },
    tags: ['Go', 'Goroutines', 'Slices'],
    examples: [
      { input: 'values = [1, 2, 3, 4, 5], workers = 2', output: '[[1, 2, 3], [4, 5]]' },
      { input: 'values = [], workers = 3', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1,000,000 <= workers <= 1,000,000'],
    hints: ['Cap workers at len(values).', 'Compute base size and remainder.', 'Give the first remainder chunks one extra element.'],
    explanation: 'Balanced chunks keep worker runtimes close. The remainder is distributed to the first chunks so the sizes differ by at most one. Each worker returns its chunk with an index so the concurrent results can be reassembled in input order.',
    starter: 'func workerChunks(values []int, workers int) [][]int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func workerChunks(values []int, workers int) [][]int {\n    result := [][]int{}\n    if workers <= 0 || len(values) == 0 {\n        return result\n    }\n    if workers > len(values) {\n        workers = len(values)\n    }\n    base := len(values) / workers\n    extra := len(values) % workers\n    type chunk struct {\n        index  int\n        values []int\n    }\n    done := make(chan chunk, workers)\n    start := 0\n    for i := 0; i < workers; i++ {\n        size := base\n        if i < extra {\n            size++\n        }\n        go func(index, start, end int) {\n            copyOfRange := append([]int(nil), values[start:end]...)\n            done <- chunk{index: index, values: copyOfRange}\n        }(i, start, start+size)\n        start += size\n    }\n    result = make([][]int, workers)\n    for i := 0; i < workers; i++ {\n        part := <-done\n        result[part.index] = part.values\n    }\n    return result\n}',
    tests: [{ args: [[1, 2, 3, 4, 5], 2], expected: [[1, 2, 3], [4, 5]] }, { args: [[], 3], expected: [] }, { args: [[1, 2, 3], 5], expected: [[1], [2], [3]] }, { args: [[1, 2], 0], expected: [] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-channel-sum',
    title: 'Sum a channel of values',
    statement: 'Given the values that would arrive on a channel, return their sum.',
    difficulty: 'Easy',
    functionName: 'channelSum',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Channels', 'Loops'],
    examples: [
      { input: 'values = [1, 2, 3]', output: '6' },
      { input: 'values = []', output: '0' }
    ],
    constraints: ['0 <= values.length <= 100000', 'The sum fits in an integer.'],
    hints: ['Accumulate in one pass.', 'Return 0 for an empty input.', 'Do not sort or allocate a new slice.'],
    explanation: 'The producer owns the send side and closes when the slice is exhausted. The consumer ranges until that close, so termination is part of the channel contract rather than a separate length check.',
    starter: 'func channelSum(values []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func channelSum(values []int) int {\n    valuesCh := make(chan int)\n    go func() {\n        defer close(valuesCh)\n        for _, value := range values {\n            valuesCh <- value\n        }\n    }()\n    total := 0\n    for value := range valuesCh {\n        total += value\n    }\n    return total\n}',
    tests: [{ args: [[1, 2, 3]], expected: 6 }, { args: [[]], expected: 0 }, { args: [[-2, 5]], expected: 3 }, { args: [[7]], expected: 7 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-select-first',
    title: 'First ready value',
    statement: 'Return the first positive value in the slice, or -1 when none is positive. This models a select that takes the first ready case.',
    difficulty: 'Easy',
    functionName: 'selectFirst',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Select', 'Loops'],
    examples: [
      { input: 'values = [0, -2, 5, 7]', output: '5' },
      { input: 'values = [0, -1]', output: '-1' }
    ],
    constraints: ['0 <= values.length <= 100000'],
    hints: ['Scan from the beginning.', 'Return immediately on the first positive value.', 'Return -1 after the loop.'],
    explanation: 'Selecting the first ready case is not a search for the maximum; order matters, and the function returns as soon as the condition holds.',
    starter: 'func selectFirst(values []int) int {\n    // Write your solution here.\n    return -1\n}',
    solution: 'func selectFirst(values []int) int {\n    for _, value := range values {\n        if value > 0 {\n            return value\n        }\n    }\n    return -1\n}',
    tests: [{ args: [[0, -2, 5, 7]], expected: 5 }, { args: [[0, -1]], expected: -1 }, { args: [[]], expected: -1 }, { args: [[3, 4]], expected: 3 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-transfer',
    title: 'Apply transfers with a zero floor',
    statement: 'Start with a balance of zero. Apply each signed transfer in order. The balance may not go below zero; a transfer that would do so is ignored. Return the final balance.',
    difficulty: 'Medium',
    functionName: 'transferBalance',
    params: [{ name: 'transfers', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Sync', 'State machines'],
    examples: [
      { input: 'transfers = [10, -3, -20, 5]', output: '12' },
      { input: 'transfers = [-1, 4]', output: '4' }
    ],
    constraints: ['0 <= transfers.length <= 100000', 'The balance fits in an integer.'],
    hints: ['Keep one balance variable.', 'Check balance + amount >= 0 before applying.', 'Ignored transfers have no effect.'],
    explanation: 'The zero floor is an invariant. A single owner goroutine serializes every guarded transition, and the caller receives the final balance only after the updates channel is closed.',
    starter: 'func transferBalance(transfers []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func transferBalance(transfers []int) int {\n    updates := make(chan int)\n    result := make(chan int)\n    go func() {\n        balance := 0\n        for amount := range updates {\n            if balance+amount >= 0 {\n                balance += amount\n            }\n        }\n        result <- balance\n    }()\n    for _, amount := range transfers {\n        updates <- amount\n    }\n    close(updates)\n    return <-result\n}',
    tests: [{ args: [[10, -3, -20, 5]], expected: 12 }, { args: [[-1, 4]], expected: 4 }, { args: [[]], expected: 0 }, { args: [[5, -5]], expected: 0 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-deadline-class',
    title: 'Classify a deadline',
    statement: 'Return "expired" for a deadline of 0 or less, "soon" for 1 through 100 milliseconds, and "later" for anything above 100.',
    difficulty: 'Easy',
    functionName: 'deadlineClass',
    params: [{ name: 'milliseconds', type: 'integer' }],
    returns: { type: 'string' },
    tags: ['Go', 'Context', 'Timeouts'],
    examples: [
      { input: 'milliseconds = 0', output: '"expired"' },
      { input: 'milliseconds = 50', output: '"soon"' }
    ],
    constraints: ['-1,000,000 <= milliseconds <= 1,000,000'],
    hints: ['Check the expired boundary first.', 'Use 100 as the inclusive upper bound for soon.', 'Everything else is later.'],
    explanation: 'A closed channel is always ready, so it models an already-expired deadline without a timer. The non-blocking select distinguishes the already-done state before examining the remaining ranges.',
    starter: 'func deadlineClass(milliseconds int) string {\n    // Write your solution here.\n    return ""\n}',
    solution: 'func deadlineClass(milliseconds int) string {\n    expired := make(chan struct{})\n    if milliseconds <= 0 {\n        close(expired)\n    }\n    select {\n    case <-expired:\n        return "expired"\n    default:\n    }\n    if milliseconds <= 100 {\n        return "soon"\n    }\n    return "later"\n}',
    tests: [{ args: [0], expected: 'expired' }, { args: [50], expected: 'soon' }, { args: [101], expected: 'later' }, { args: [-5], expected: 'expired' }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-pipeline-sum',
    title: 'Sum of squares through a pipeline',
    statement: 'Return the sum of the squares of the values. This is a pipeline with a square stage followed by a sum stage.',
    difficulty: 'Easy',
    functionName: 'pipelineSum',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Pipelines', 'Loops'],
    examples: [
      { input: 'values = [1, 2, 3]', output: '14' },
      { input: 'values = []', output: '0' }
    ],
    constraints: ['0 <= values.length <= 100000', 'The sum fits in an integer.'],
    hints: ['Square each value as you visit it.', 'Accumulate into total.', 'Do not allocate an intermediate slice.'],
    explanation: 'Each stage owns one channel and closes it when its input ends. The consumer does not need to know how many values were produced, and a zero-length input still terminates because both goroutines close their outputs.',
    starter: 'func pipelineSum(values []int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func pipelineSum(values []int) int {\n    source := make(chan int)\n    squares := make(chan int)\n    go func() {\n        defer close(source)\n        for _, value := range values {\n            source <- value\n        }\n    }()\n    go func() {\n        defer close(squares)\n        for value := range source {\n            squares <- value * value\n        }\n    }()\n    total := 0\n    for square := range squares {\n        total += square\n    }\n    return total\n}',
    tests: [{ args: [[1, 2, 3]], expected: 14 }, { args: [[]], expected: 0 }, { args: [[-2, 2]], expected: 8 }, { args: [[5]], expected: 25 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s4-fan-in',
    title: 'Flatten fan-in results',
    statement: 'Several workers return slices. Flatten them in worker order into one slice.',
    difficulty: 'Easy',
    functionName: 'fanIn',
    params: [{ name: 'groups', type: 'integer[][]' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Fan-in', 'Slices'],
    examples: [
      { input: 'groups = [[1, 2], [3], []]', output: '[1, 2, 3]' },
      { input: 'groups = []', output: '[]' }
    ],
    constraints: ['0 <= groups.length <= 1000', 'Each group has at most 10000 values.'],
    hints: ['Preallocate capacity by summing lengths.', 'Append each group in order.', 'Return a non-nil empty slice.'],
    explanation: 'Fan-in merges independent result streams. Preserving group order makes the merge deterministic even when workers finish at different times.',
    starter: 'func fanIn(groups [][]int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func fanIn(groups [][]int) []int {\n    total := 0\n    for _, group := range groups {\n        total += len(group)\n    }\n    result := make([]int, 0, total)\n    for _, group := range groups {\n        result = append(result, group...)\n    }\n    return result\n}',
    tests: [{ args: [[[1, 2], [3], []]], expected: [1, 2, 3] }, { args: [[]], expected: [] }, { args: [[[], []]], expected: [] }, { args: [[[4], [5, 6]]], expected: [4, 5, 6] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s4-bounded-sum',
    title: 'Sum with a budget',
    statement: 'Return the sum of the first count values, stopping early at the end of the slice. A negative count sums nothing.',
    difficulty: 'Easy',
    functionName: 'boundedSum',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'count', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Bounded work', 'Loops'],
    examples: [
      { input: 'values = [1, 2, 3, 4], count = 2', output: '3' },
      { input: 'values = [1, 2], count = 5', output: '3' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1,000,000 <= count <= 1,000,000'],
    hints: ['Clamp count to len(values).', 'Return 0 for a non-positive count.', 'Sum only the prefix.'],
    explanation: 'A bounded worker processes at most count items, and the slice end is the hard limit. Clamping expresses both bounds.',
    starter: 'func boundedSum(values []int, count int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func boundedSum(values []int, count int) int {\n    if count <= 0 || len(values) == 0 {\n        return 0\n    }\n    if count > len(values) {\n        count = len(values)\n    }\n    total := 0\n    for i := 0; i < count; i++ {\n        total += values[i]\n    }\n    return total\n}',
    tests: [{ args: [[1, 2, 3, 4], 2], expected: 3 }, { args: [[1, 2], 5], expected: 3 }, { args: [[1, 2], -1], expected: 0 }, { args: [[], 3], expected: 0 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s4-round-robin',
    title: 'Round-robin worker loads',
    statement: 'Distribute each value to workers in round-robin order and return the total load for each worker. Return an empty slice when workers is not positive or values is empty.',
    difficulty: 'Medium',
    functionName: 'roundRobin',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'workers', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Worker pools', 'Slices'],
    examples: [
      { input: 'values = [1, 2, 3, 4, 5], workers = 2', output: '[9, 6]' },
      { input: 'values = [], workers = 2', output: '[]' }
    ],
    constraints: ['0 <= values.length <= 100000', '-1,000,000 <= workers <= 1,000,000', 'Loads fit in an integer.'],
    hints: ['Allocate one total per worker.', 'Use index % workers to choose the worker.', 'Guard workers <= 0 before modulo.'],
    explanation: 'Round-robin assigns item i to i modulo workers. The total per worker is the sum of its assigned values.',
    starter: 'func roundRobin(values []int, workers int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func roundRobin(values []int, workers int) []int {\n    if workers <= 0 || len(values) == 0 {\n        return []int{}\n    }\n    loads := make([]int, workers)\n    for i, value := range values {\n        loads[i%workers] += value\n    }\n    return loads\n}',
    tests: [{ args: [[1, 2, 3, 4, 5], 2], expected: [9, 6] }, { args: [[], 2], expected: [] }, { args: [[1, 2, 3], 3], expected: [1, 2, 3] }, { args: [[1, 2], 0], expected: [] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s4-merge-results',
    title: 'Merge sorted worker results',
    statement: 'Each group is sorted ascending. Merge all groups into one sorted slice. Return an empty slice when there are no groups.',
    difficulty: 'Hard',
    functionName: 'mergeResults',
    params: [{ name: 'groups', type: 'integer[][]' }],
    returns: { type: 'integer[]' },
    tags: ['Go', 'Merge', 'Fan-in'],
    examples: [
      { input: 'groups = [[1, 4], [2, 3], [5]]', output: '[1, 2, 3, 4, 5]' },
      { input: 'groups = []', output: '[]' }
    ],
    constraints: ['0 <= groups.length <= 1000', 'Each group is sorted ascending.', 'Total values fit in memory.'],
    hints: ['Use one index per group.', 'Repeatedly choose the smallest current value.', 'Stop when every group is exhausted.'],
    explanation: 'A k-way merge keeps one cursor per sorted group and selects the minimum each round. The total work is O(total values * groups) in this simple version.',
    starter: 'func mergeResults(groups [][]int) []int {\n    // Write your solution here.\n    return nil\n}',
    solution: 'func mergeResults(groups [][]int) []int {\n    total := 0\n    for _, group := range groups {\n        total += len(group)\n    }\n    result := make([]int, 0, total)\n    indexes := make([]int, len(groups))\n    for len(result) < total {\n        bestGroup := -1\n        for i, group := range groups {\n            if indexes[i] >= len(group) {\n                continue\n            }\n            if bestGroup == -1 || group[indexes[i]] < groups[bestGroup][indexes[bestGroup]] {\n                bestGroup = i\n            }\n        }\n        result = append(result, groups[bestGroup][indexes[bestGroup]])\n        indexes[bestGroup]++\n    }\n    return result\n}',
    tests: [{ args: [[[1, 4], [2, 3], [5]]], expected: [1, 2, 3, 4, 5] }, { args: [[]], expected: [] }, { args: [[[], [1]]], expected: [1] }, { args: [[[1, 2], [1, 3]]], expected: [1, 1, 2, 3] }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s4-cancel-count',
    title: 'Count cancellations',
    statement: 'Count the lines that equal "cancel" after trimming leading and trailing ASCII spaces and tabs.',
    difficulty: 'Easy',
    functionName: 'cancelCount',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Cancellation', 'Strings'],
    examples: [
      { input: 'lines = ["cancel", " cancel ", "done"]', output: '2' },
      { input: 'lines = []', output: '0' }
    ],
    constraints: ['0 <= lines.length <= 100000'],
    hints: ['Trim both ends of each line.', 'Compare the result with cancel.', 'Increment once per match.'],
    explanation: 'Trimming normalizes presentation whitespace before the exact comparison. Cancellation is a control signal, not a substring search.',
    starter: 'func cancelCount(lines []string) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func cancelCount(lines []string) int {\n    count := 0\n    for _, line := range lines {\n        start, end := 0, len(line)\n        for start < end && (line[start] == \' \' || line[start] == \'\\t\') { start++ }\n        for end > start && (line[end-1] == \' \' || line[end-1] == \'\\t\') { end-- }\n        if line[start:end] == "cancel" {\n            count++\n        }\n    }\n    return count\n}',
    tests: [{ args: [['cancel', ' cancel ', 'done']], expected: 2 }, { args: [[]], expected: 0 }, { args: [['cancelled']], expected: 0 }, { args: [['	cancel	']], expected: 1 }]
  }),
  authoredProblem({
    language: 'go',
    id: 'god-s4-retry-budget',
    title: 'Retry within a budget',
    statement: 'Each attempt costs cost units. Return the number of complete attempts that fit in budget, capped at maxAttempts. Return 0 when cost is not positive or budget is negative.',
    difficulty: 'Easy',
    functionName: 'retryBudget',
    params: [{ name: 'budget', type: 'integer' }, { name: 'cost', type: 'integer' }, { name: 'maxAttempts', type: 'integer' }],
    returns: { type: 'integer' },
    tags: ['Go', 'Retries', 'Budgets'],
    examples: [
      { input: 'budget = 10, cost = 3, maxAttempts = 5', output: '3' },
      { input: 'budget = 2, cost = 3, maxAttempts = 5', output: '0' }
    ],
    constraints: ['-1,000,000 <= budget, cost, maxAttempts <= 1,000,000'],
    hints: ['Check the invalid cases first.', 'Divide budget by cost for the affordable count.', 'Cap the result at maxAttempts.'],
    explanation: 'A retry budget is a floor division plus a policy cap. The function never returns a negative attempt count.',
    starter: 'func retryBudget(budget int, cost int, maxAttempts int) int {\n    // Write your solution here.\n    return 0\n}',
    solution: 'func retryBudget(budget int, cost int, maxAttempts int) int {\n    if budget < 0 || cost <= 0 || maxAttempts <= 0 {\n        return 0\n    }\n    attempts := budget / cost\n    if attempts > maxAttempts {\n        attempts = maxAttempts\n    }\n    return attempts\n}',
    tests: [{ args: [10, 3, 5], expected: 3 }, { args: [2, 3, 5], expected: 0 }, { args: [100, 10, 4], expected: 4 }, { args: [-1, 3, 5], expected: 0 }, { args: [10, 0, 5], expected: 0 }, { args: [10, -2, 5], expected: 0 }, { args: [0, 3, 5], expected: 0 }, { args: [10, 3, 0], expected: 0 }]
  })
];
