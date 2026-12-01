export const fieldGuides = {
 values:{group:'1 · Values and state', objective:'Explain a value’s type, follow assignments, and inspect a program using output.', sections:[
 ['A value is data','A program manipulates values. Numbers represent quantities, strings represent text, and booleans represent true or false. Quotation marks tell the language that characters are text. Compare 3 + 2 with "3" + "2" in your chosen language. Predict first, then run both.'],
 ['Names point to current values','A variable lets you refer to a value later. When an assignment runs, the right side is evaluated before the name is updated. Trace score = 2 followed by score = score + 3 on paper. The second assignment reads the old 2 and stores 5.'],
 ['Observe without guessing','Printing lets you inspect an intermediate result. Add output immediately before and after a change. Label the outputs where your language permits it so you can tell which observation came first. Keep observations small enough to interpret.'],
 ['Try and reflect','Create a temperature variable, print it, increase it by 5, and print again. Repeat with zero and a negative starting value. Explain what each output represents. Then deliberately use a quoted number and observe how your language responds.']
 ]},
 variables:{group:'1 · Values and state',objective:'Trace how state changes and distinguish a comparison from an assignment.',sections:[
 ['Follow time, not just text','A variable can hold different values at different moments. For count = 2; count = count + 1, make two rows: before the update count is 2; after it count is 3. The right-hand expression uses the old value.'],
 ['Order changes results','Start with x = 2 and y = x. Then change x to 5. For these numeric values, y still holds 2. Predict both outputs before running it. Next try copying a list and modifying it. The result may differ because collections can be shared.'],
 ['Test the boundary','Try starting at 0, −1, and a large value. Identify which assumptions your calculation makes about input. A useful trace records the input, each update, and the final answer.'],
 ['Practice independently','Track a bank balance through a deposit and a withdrawal. Print after each operation. Rewrite the program to take the same operations in the opposite order and explain why the intermediate balances change.']
 ]},
 list:{group:'2 · Collections and iteration',objective:'Read positions safely, recognize boundaries, and reason about ordered data.',sections:[
 ['Positions are not values','For [4, 7, 4], the value 4 occurs at positions 0 and 2. A position identifies where an item is stored. The length is 3, while the last valid index is 2.'],
 ['Walk an example','Draw five boxes and write indexes below them. Choose the first, middle, and last items. What index follows the last box? Try it and read the response in your language. Do not assume all languages handle invalid positions alike.'],
 ['Repetition and order','Two identical values can occupy different positions. Compare [4, 7, 4] with [4, 4, 7]. Their counts match, but the order differs. This distinction matters whenever a problem asks for indexes.'],
 ['Practice independently','Create a list of three temperatures. Print the first and last entries, then switch their order. Try a list with one item. Write down what needs to change to handle an empty list safely.']
 ]},
 loop:{group:'2 · Collections and iteration',objective:'Use a loop and accumulator while maintaining a clear invariant.',sections:[
 ['One iteration at a time','A loop repeats a body for successive items. With [2, 3], the body runs twice. An accumulator is a variable whose value persists across iterations. Initialize it before the loop.'],
 ['Trace the invariant','For a running sum, the invariant is that total equals the sum of items already visited. Before the first iteration that sum is zero. After visiting 2 it is 2, and after visiting 3 it is 5.'],
 ['Find common mistakes','Initializing total inside the loop erases earlier work. Updating it after the loop omits items. Returning inside the loop may stop after the first item. Use an input with at least two different values to expose these mistakes.'],
 ['Practice independently','Sum [3, −1, 4], then find its largest value. For the maximum, decide how to initialize it when all values are negative. Trace the empty-input case separately and decide what your function should return.']
 ]},
 functions:{group:'3 · Functions and problem solving',objective:'Separate inputs, computation, output, and returned results.',sections:[
 ['A reusable contract','A function can accept arguments and produce a result. Its contract says what inputs it expects and what it returns. For double(n), test 0, a positive value and a negative value.'],
 ['Return travels to the caller','Printing sends a representation to the output. Returning gives the caller a value it can store, compare, or pass to another function. Some languages allow implicit returns; make sure you understand which expression becomes the result.'],
 ['Design a test','For each case write an input and expected output before running. Include a typical case, a boundary, and a case likely to expose a mistake. A single output can pass accidentally, so change the input and run again.'],
 ['Practice independently','Write a function that takes two prices and returns their total. Use its result in another calculation. Explain what happens when you replace return with a print statement.']
 ]},
 duplicate:{group:'3 · Functions and problem solving',objective:'Translate a problem statement into a correct solution and justify its behavior.',sections:[
 ['Understand the contract','The input is a sequence and the result is a boolean. A repeated value anywhere is sufficient. The repeated values do not need to be adjacent. Check the problem constraints before choosing edge cases.'],
 ['Build a simple solution','Compare each item with each later item. If a pair matches, return true. After all pairs have been checked, return false. For n items the number of comparisons can grow roughly with n², while extra working space can stay constant.'],
 ['Improve with memory','Walk once while maintaining a set of values already seen. Check the current value before inserting it. If it is present, return true. Otherwise add it and continue. Average lookup cost is typically constant for a hash set, at the cost of extra memory.'],
 ['Test and explain','Trace [4, 7, 4], [4, 7], and repeated adjacent values. Explain why returning false belongs after the entire scan. Try both solutions and compare their tradeoffs.']
 ]},
 sets:{group:'3 · Functions and problem solving',objective:'Choose between membership, counts, and positions when recording information.',sections:[
 ['Choose what to remember','A set answers whether a value is present. A frequency map answers how many times it occurs. A map from value to index answers where an earlier value occurred. Choose the smallest structure that answers your question.'],
 ['Duplicates as a trace','For [4, 7, 4], the set changes from empty to {4}, then {4, 7}. The last 4 is already present, so the answer is true. Checking after insertion would incorrectly mark the first value as repeated.'],
 ['Practice independently','Count occurrences in [2, 2, 3, 2]. Then store the first position of each value. What information does each representation preserve? What does it discard?'],
 ['Consider a tradeoff','A set uses extra memory. Sorting can place equal values next to one another but changes ordering unless you sort a copy. Compare the work and space used by each method.']
 ]},
 maps:{group:'3 · Functions and problem solving',objective:'Use keys and values to store useful evidence about earlier input.',sections:[
 ['A key is not its value','In a map containing 7 → 1, 7 is the key and 1 is the associated value. For an array of numbers, the value can represent an index, frequency, or something else entirely. Define what your map stores before coding.'],
 ['Missing keys matter','A lookup may have no entry. Check the language’s way to test membership instead of assuming a missing value behaves like zero. Index 0 is a valid answer and must not be mistaken for absence.'],
 ['Work through an example','For [2, 7] and target 9, first store 2 → 0. At 7, the complement is 2 and its stored index is 0. Return the two positions. Check before inserting the current value so it cannot match itself.'],
 ['Practice independently','Trace [3, 3] with target 6. Then try [1, 4, 6] with target 10. Record the map after each step and compare it with the pairwise approach.']
 ]},
 'two-sum':{group:'3 · Functions and problem solving',objective:'Derive a lookup solution, validate it, and describe its complexity.',sections:[
 ['Reframe the question','For a current number x and target t, the needed earlier value is t − x. The search for a pair becomes a lookup for a complement.'],
 ['Maintain the invariant','Before processing each item, the map contains values and positions from earlier items. Search for the complement, return the pair if found, otherwise store the current item. This ordering prevents reusing one position.'],
 ['Reason about cost','A nested comparison can require roughly n² checks. A hash map usually makes a pass roughly linear on average, with up to n stored entries. State these as complexity estimates, and check the language’s collection behavior for details.'],
 ['Test deliberately','Trace [3, 3] with target 6, a pair at the end, and a case containing a zero index. Check the problem statement’s guarantees before deciding how to handle a missing answer. Explain how your tests expose using the same index twice.']
 ]}
};
