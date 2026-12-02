// Small, executable plans for the Algorithm Studio.
//
// Every plan stays inside the deterministic integer-array grammar. The examples
// are intentionally different in shape: a filter, a lookup, a counter and an
// if/else accumulator.

export const twoSumPlan = `FUNCTION two_sum(nums, target)
  CREATE empty map called seen
  FOR EACH number AND index IN nums
    SET complement = target - number
    IF seen contains complement
      RETURN matching index, current index
    END IF
    STORE number and index IN seen
  END FOR
  RETURN empty result
END FUNCTION`;

export const sumPositivePlan = `FUNCTION total(nums)
  SET sum = 0
  FOR EACH number IN nums
    IF number > 0
      SET sum = sum + number
    END IF
  END FOR
  RETURN sum
END FUNCTION`;

export const countEvenPlan = `FUNCTION count_even(nums)
  SET count = 0
  FOR EACH number IN nums
    IF number % 2 == 0
      SET count = count + 1
    END IF
  END FOR
  RETURN count
END FUNCTION`;

export const countAbovePlan = `FUNCTION count_above(nums, threshold)
  SET count = 0
  FOR EACH number IN nums
    IF number > threshold
      SET count = count + 1
    END IF
  END FOR
  RETURN count
END FUNCTION`;

export const balancePlan = `FUNCTION balance(nums)
  SET total = 0
  FOR EACH number IN nums
    IF number > 0
      SET total = total + number
    ELSE
      SET total = total - number
    END IF
  END FOR
  RETURN total
END FUNCTION`;

export const algorithmExamples = [
  {
    id: 'sum-positive',
    name: 'Sum the positives',
    description: 'One accumulator, one condition, a useful boundary case.',
    shape: 'filter · accumulator',
    plan: sumPositivePlan,
    args: [[-3, 4, 2]],
    expected: 6,
    keywords: ['sum', 'positive', 'add', 'total', 'filter']
  },
  {
    id: 'two-sum',
    name: 'Two-sum lookup',
    description: 'An indexed loop, a map, and a return that pairs two observations.',
    shape: 'indexed · map lookup',
    plan: twoSumPlan,
    args: [[2, 7, 11, 15], 9],
    expected: [0, 1],
    keywords: ['two sum', 'pair', 'target', 'map', 'lookup', 'indices']
  },
  {
    id: 'count-even',
    name: 'Count the evens',
    description: 'Keep a count instead of a sum. The modulo boundary matters.',
    shape: 'filter · counter',
    plan: countEvenPlan,
    args: [[1, 2, 4, 5]],
    expected: 2,
    keywords: ['count', 'even', 'modulo', 'filter']
  },
  {
    id: 'count-above',
    name: 'Count above a threshold',
    description: 'Introduce a second parameter and compare each value with it.',
    shape: 'parameter · threshold',
    plan: countAbovePlan,
    args: [[1, 5, 2, 8], 3],
    expected: 2,
    keywords: ['count', 'threshold', 'above', 'greater', 'parameter']
  },
  {
    id: 'balance',
    name: 'Balance the signs',
    description: 'An if/else branch changes the accumulator instead of filtering.',
    shape: 'branch · accumulator',
    plan: balancePlan,
    args: [[1, -2, 3]],
    expected: 6,
    keywords: ['balance', 'sign', 'positive', 'negative', 'else', 'branch']
  }
];

export function exampleById(id) {
  return algorithmExamples.find(example => example.id === id) || null;
}

export function matchExample(text) {
  const value = String(text ?? '').toLowerCase().trim();
  if (!value) return null;
  let best = null;
  let bestScore = 0;
  for (const example of algorithmExamples) {
    const score = example.keywords.reduce((total, keyword) => total + (value.includes(keyword) ? keyword.length : 0), 0);
    if (score > bestScore) {
      best = example;
      bestScore = score;
    }
  }
  return best;
}
