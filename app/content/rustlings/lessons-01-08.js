import { p, rust, broken, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rlm-01-first-contact',
    title: 'Mission 01 · First contact with a strict compiler',
    summary: 'Meet the compiler as a collaborator: bindings, inference, mutability, shadowing, and the difference between a value that cannot change and a name that can point at a new value.',
    level: 'beginner',
    minutes: 45,
    language: 'rust',
    tags: ['Rust', 'Bindings', 'Mutability', 'Shadowing', 'Diagnostics'],
    objectives: [
      'Create, annotate, and initialize a binding, and read the first compiler error when one is missing.',
      'Choose `mut` or shadowing deliberately instead of treating either as a workaround.',
      'Explain why Rust rejects a read before initialization and what that rule prevents.'
    ],
    sections: [
      p('Rustlings begins with small broken programs, and that is a useful place to begin because the compiler is the most patient teacher in the language. A binding is a promise that a name refers to a value of a particular type. `let x = 5;` creates the name, the value, and the inferred type in one line. The compiler checks the promise at every later use, so a mistake becomes a source location and an error code rather than a wrong answer at runtime.'),
      p('Immutability is the default because most values in a correct program are written once and read many times. `let mut total = 0;` opts into mutation for one binding, not for the value’s type. It is a local permission: passing `total` to another function does not grant that function permission to mutate the caller’s binding. Shadowing is different again. A second `let x = ...` creates a new binding and may change its type; the old binding is simply hidden for the rest of the scope.'),
      rust(String.raw`fn main() {
    let count: u32 = 7;
    let mut total = 0;
    total += count;
    let total = total.to_string();
    println!("{total}");
}`, 'The mutable binding accumulates an integer, then a new binding shadows it with an owned String. The second `let` does not mutate the first value; it replaces which name the rest of the scope sees.'),
      p('The compiler rejects reads before initialization because an uninitialized value has no meaningful bit pattern to give you. This is not a restriction invented to be difficult: it eliminates a whole class of bugs that would otherwise depend on stack contents or allocation order. When a program says `let x;` and then uses `x`, the fix is not to silence the warning; it is to show the compiler which value should occupy that place and why.'),
      rust(String.raw`fn main() {
    let label: &str;
    let score = 91;
    if score >= 90 {
        label = "excellent";
    } else {
        label = "keep going";
    }
    println!("{label}");
}`, 'Definite assignment is path-sensitive: both branches assign label, so the println is safe. Assign only one branch and the compiler will point at the missing path.'),
      p('A type annotation is not a decoration. It tells the compiler what set of values the name may contain and gives inference a boundary to work from. `let x = 300` is inferred as an integer, but `let x: u8 = 300` fails because 300 cannot inhabit `u8`; `let x: u8 = 300u16 as u8` compiles because the cast explicitly requests truncation. Prefer the annotation that states the domain, then use an explicit checked conversion when the source may not fit.'),
      broken(String.raw`fn main() {
    let x: i32;
    println!("{x}");
}`, 'E0381: used binding `x` is possibly-uninitialized. An annotation promises a type; it does not supply a value.'),
      note('Under the hood: names are places, not boxes', 'A binding names a place in memory. `let x = 5` initializes that place; `x = 6` writes through a mutable place; `let x = 6` creates a different place. The compiler tracks whether each place is initialized on every path. In optimized code the place may live in a register, disappear entirely, or be shared with another value, but the source-level guarantee remains: you cannot read a place before it has a value.', 'note'),
      drill([
        'Create an immutable binding and try to reassign it; read the E0384 help line, then add `mut` and run it again.',
        'Shadow a `&str` binding with its parsed integer value and print both conceptual stages.',
        'Declare a binding without a value, assign it in an `if`/`else`, and then print it.',
        'Change a `u8` annotation to `u16` and explain which values became legal.'
      ]),
      lab(
        'Lab · Make the binding exist',
        'Add the missing keyword so the program prints `x = 5`. Do not change the print.',
        String.raw`// Add the missing keyword.
x = 5;
println!("x = {x}");`,
        'x = 5',
        ['Rust needs a keyword before a new binding.', 'The keyword is `let`.'],
        String.raw`let x = 5;
println!("x = {x}");`,
        'A binding must be introduced before it can be used; the compiler will not infer a declaration from an assignment.'
      ),
      lab(
        'Lab · Shadow with a different type',
        'Shadow `answer` with its parsed integer value, then print `answer + 1`. The result is 42.',
        String.raw`let answer = "41";
// Shadow answer with an integer here.
println!("{}", answer + 1);`,
        '42',
        ['`str::parse::<i32>()` returns a Result.', 'A new `let answer: i32 = ...` may reuse the same name.'],
        String.raw`let answer = "41";
let answer: i32 = answer.parse().unwrap();
println!("{}", answer + 1);`,
        'Shadowing can change the type of a name without mutating the original value; the old binding remains hidden, not destroyed.'
      ),
      quiz('Which statement creates a new binding rather than changing the existing one?', ['x = 6;', 'let x = 6;', 'x += 1;', 'mut x = 6;'], 1, 'A second `let` introduces a new binding; assignment changes an existing mutable binding.'),
      quiz('What does `let x: u8 = 300;` do?', ['Wraps 300 to 44', 'Compiles because u8 is inferred', 'Fails because 300 cannot inhabit u8', 'Creates an i32'], 2, 'The annotation sets the type and const evaluation rejects a value outside that type’s range.'),
      retrieval('Explain the difference between `mut` and shadowing, and give one case where shadowing is clearer than mutation.', '`mut` permits new values to be written into the same binding and keeps one type; shadowing creates a new binding that may have a different type and leaves the old binding inaccessible for the rest of the scope. Shadowing is clearer when a value is transformed into a different representation, such as parsing a `&str` into an integer: the name should keep its meaning while its type changes.', 'Think about whether you need a new place or merely a new value in the old place.'),
      mission([
        'Minutes 0-10: run the binding and shadowing examples; change one annotation and predict the error before compiling.',
        'Minutes 10-20: reproduce E0381 with an uninitialized binding, then repair it on both branches of an if.',
        'Minutes 20-30: complete both labs without looking at the solutions.',
        'Minutes 30-40: solve `rlb-greet`; decide where trimming belongs and whether the function needs ownership.',
        'Minutes 40-45: answer the retrieval prompt aloud and write one sentence about what the compiler proved.'
      ]),
      bookMap('chapter 3.1', 'Section 3.1 covers variables, mutability, shadowing, and the distinction between constants and bindings.')
    ],
    checkpoint: checkpoint(
      'Make `total` equal 5 and print `total + 6`. The expected output is 11.',
      String.raw`let total = 5;
println!("{}", total + 5);`,
      '11',
      ['The binding already has the right value.', 'Change the expression in the print, not the binding.'],
      String.raw`let total = 5;
println!("{}", total + 6);`
    ),
    problem: 'rlb-greet'
  },
  {
    id: 'rlm-02-functions-flow',
    title: 'Mission 02 · Functions, expressions, and decisions',
    summary: 'Read a signature as a contract, use the final expression as the return value, and build conditional logic that produces a value instead of scattering mutable state.',
    level: 'beginner',
    minutes: 45,
    language: 'rust',
    tags: ['Rust', 'Functions', 'Expressions', 'If', 'Types'],
    objectives: [
      'Write a function whose signature and tail expression agree, and recognize a semicolon that changes the return type.',
      'Use `if` as an expression with branches that have compatible types.',
      'Explain why an early return and a match arm can both satisfy a function contract.'
    ],
    sections: [
      p('A function signature is a small specification. `fn double(value: i32) -> i32` says that every call supplies one `i32` and receives one `i32`; the body must satisfy that promise on every path that returns. Rust is expression-oriented, so the usual way to satisfy it is to leave the final expression without a semicolon. The semicolon is not cosmetic: it turns the expression into a statement whose value is `()`, and a function that promised `i32` cannot return unit.'),
      p('Parameters are patterns, not declarations copied from another language. A parameter can destructure a tuple, ignore a value with `_`, or take a reference. The receiver is not special in a free function; what matters is ownership. A function taking `String` consumes the caller’s value, a function taking `&str` borrows it, and a function returning `String` creates or transfers an owned value. The signature should tell the caller what happens without requiring them to read the body.'),
      rust(String.raw`fn label(score: u32) -> &'static str {
    if score >= 90 {
        "excellent"
    } else if score >= 70 {
        "solid"
    } else {
        "keep going"
    }
}

fn main() {
    for score in [95, 80, 40] {
        println!("{score}: {}", label(score));
    }
}`, 'The if/else chain is the function’s tail expression. Every branch produces a &str with the same lifetime, so the function has one return type and no mutable accumulator.'),
      p('Conditional expressions are useful because they compose. A `let` can bind the result of an `if`, a function can return it, and a `match` can choose among values rather than only among statements. The branches must agree on a type: one branch producing an integer and another producing a string is a type error even if both branches print something. When branches need to do work before producing a value, a block expression can contain statements and end with the value.'),
      rust(String.raw`fn shipping(weight: u32, express: bool) -> u32 {
    let base = if weight <= 1 { 5 } else { 5 + (weight - 1) * 2 };
    if express { base + 10 } else { base }
}

fn main() {
    println!("{}", shipping(1, false));
    println!("{}", shipping(4, true));
}`, 'Each if is an expression used as a value. The second one is the function tail, so no temporary mutable variable is needed.'),
      p('`return` is still useful for leaving early, especially when a guard rejects an invalid input before the main computation. It returns from the function immediately and has the never type `!`, which can coerce to whatever the function promises. The important habit is to keep the happy path visible: guard clauses at the top, then one clear final expression. A function that mixes early returns, a mutable accumulator, and a tail expression is harder to verify than one whose control flow has a single shape.'),
      broken(String.raw`fn double(value: i32) -> i32 {
    value * 2;
}

fn main() {
    println!("{}", double(4));
}`, 'E0308: mismatched types. The function promises i32, but the semicolon makes the body produce (). Remove the semicolon or write `return value * 2;`.'),
      note('From another language: statements versus expressions', 'In Python, `if` is a statement and a conditional expression uses a different syntax. In JavaScript, functions usually return explicitly and a missing return gives `undefined`; in Rust a missing tail expression gives `()`, which is a concrete type and a compile error when another type was promised. This is why Rust code often looks like a chain of expressions: the language is making the data flow visible instead of relying on an implicit return slot.', 'note'),
      drill([
        'Write a function with an explicit `return` and an equivalent version with a tail expression. Compare the signatures.',
        'Remove a semicolon from a function tail, predict the error, then restore it.',
        'Write an if/else that binds to a `let`, then rewrite it as a match.',
        'Add a guard clause that returns early for zero and keep the normal path unindented.'
      ]),
      lab(
        'Lab · Return the tail',
        'Remove the one character that prevents `double(6)` from returning 12.',
        String.raw`fn double(value: i32) -> i32 {
    value * 2;
}
println!("{}", double(6));`,
        '12',
        ['The function promises an i32.', 'A semicolon at the end of the body discards the expression’s value.'],
        String.raw`fn double(value: i32) -> i32 {
    value * 2
}
println!("{}", double(6));`,
        'The tail expression is the return value. A semicolon turns the value into `()` and changes the contract.'
      ),
      lab(
        'Lab · Fix the grade band',
        '`band(85)` should return `B`, but the branch currently returns `C`. Change only the comparison or the branch value.',
        String.raw`fn band(score: i32) -> &'static str {
    if score >= 90 {
        "A"
    } else if score >= 85 {
        "C"
    } else {
        "D"
    }
}
println!("{}", band(85));`,
        'B',
        ['The second branch is the one used at 85.', 'Its value should be `"B"`.'],
        String.raw`fn band(score: i32) -> &'static str {
    if score >= 90 {
        "A"
    } else if score >= 85 {
        "B"
    } else {
        "D"
    }
}
println!("{}", band(85));`,
        'A branch value is data, not a label; changing it changes the function’s output without changing the control flow.'
      ),
      quiz('What is the type of the expression `if ready { 1 } else { 2 }`?', ['()', 'bool', 'i32', 'It depends on `ready`'], 2, 'Both branches produce integers, so the if expression has that integer type.'),
      quiz('What does a semicolon after a block’s final expression do?', ['Returns the expression', 'Makes the block evaluate to unit', 'Clones the value', 'Makes the value public'], 1, 'The expression becomes a statement, so the block’s value is ().'),
      retrieval('A function promises `u32` and ends with `total;`. What is wrong, and what are two repairs?', 'The semicolon makes the tail expression a statement, so the body returns `()`. Remove the semicolon to leave `total` as the tail expression, or write `return total;` to return explicitly. Both make the body’s value match the promised `u32`.', 'Ask what type the last expression has before and after the semicolon.'),
      mission([
        'Minutes 0-10: run both function examples; rewrite each condition without changing its output.',
        'Minutes 10-20: create a function with a guard clause and one with a tail expression; compare their shapes.',
        'Minutes 20-30: complete the two labs and explain why each starter fails or lies.',
        'Minutes 30-40: solve `rlb-clamp`; decide whether to use branches or `max`/`min` and justify the choice.',
        'Minutes 40-45: answer the retrieval prompt and name one place where an early return improves readability.'
      ]),
      bookMap('chapter 3.3 and 3.5', 'Section 3.3 covers functions and expressions; 3.5 covers if expressions and loops.')
    ],
    checkpoint: checkpoint(
      'Make `triple(3)` print 9. The starter currently returns unit.',
      String.raw`fn triple(value: i32) -> i32 {
    value * 3;
}
println!("{}", triple(3));`,
      '9',
      ['The semicolon discards the value.', 'Remove it so the multiplication is the function’s tail expression.'],
      String.raw`fn triple(value: i32) -> i32 {
    value * 3
}
println!("{}", triple(3));`
    ),
    problem: 'rlb-clamp'
  },
  {
    id: 'rlm-03-types-vectors',
    title: 'Mission 03 · Types, tuples, and vectors',
    summary: 'Choose representations from the domain, read tuple and array shapes, and use Vec mutation and iteration without losing track of ownership.',
    level: 'beginner',
    minutes: 50,
    language: 'rust',
    tags: ['Rust', 'Types', 'Tuples', 'Arrays', 'Vectors'],
    objectives: [
      'Choose integer widths and compound types from the values the program must represent.',
      'Index and destructure tuples and arrays, and explain which operations can fail.',
      'Build a vector incrementally and iterate it by value, reference, or mutable reference.'
    ],
    sections: [
      p('A type is a claim about which values are legal and which operations make sense. Rust asks for that claim at boundaries and infers it locally. `i32` is a sensible default for a small score, but a port number belongs in `u16`, an index belongs in `usize`, and a count that must never be negative belongs in an unsigned type. The goal is not to memorize widths; it is to make the domain visible in the signature so the compiler can reject values that do not belong.'),
      p('Tuples group a fixed number of values that may have different types. Arrays group a fixed number of values of one type; the length is part of the type. Both are values, not references, and both can be destructured with a pattern. Tuple fields are reached with `.0`, array elements with `[index]`. Indexing an array panics if the index is out of bounds, while `.get(index)` returns an `Option` and lets the caller decide what absence means.'),
      rust(String.raw`fn main() {
    let point = (3, 4);
    let (x, y) = point;
    let readings = [10, 20, 30];
    let second = readings[1];
    let missing = readings.get(9);
    println!("{x} {y} {second} {missing:?}");
}`, 'The tuple mixes types and is destructured; the array has one element type and a fixed length. `get` makes the out-of-range case explicit instead of panicking.'),
      p('A vector is the growable collection. `Vec::new()` creates an empty one; `vec![1, 2, 3]` creates one with a known length; `with_capacity` reserves space when the final size is known. Pushing may reallocate, which changes where the elements live and invalidates outstanding references. That is why the borrow checker will not let you hold a reference to an element while pushing to the same vector. The rule is not arbitrary bookkeeping: it prevents a dangling pointer.'),
      rust(String.raw`fn main() {
    let mut values = Vec::with_capacity(4);
    values.push(2);
    values.push(3);
    values.push(5);
    let total: i32 = values.iter().sum();
    println!("{total}");
    for value in &mut values {
        *value *= 2;
    }
    println!("{values:?}");
}`, 'Capacity is a performance hint, not a length. `iter()` borrows each element; `&mut values` yields mutable references and `*value` writes through one.'),
      p('Iteration has three common forms. `for value in values` consumes the vector and yields owned elements. `for value in &values` borrows and yields `&T`. `for value in &mut values` borrows mutably and yields `&mut T`. Choose the least powerful form that does the job: if you only read, borrow; if you need to replace every element, borrow mutably; consume only when the collection itself is no longer needed. This one decision explains many borrow-checker errors that look mysterious at first.'),
      broken(String.raw`fn main() {
    let values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{first}");
}`, 'E0502: cannot borrow `values` as mutable because it is also borrowed as immutable. The push may reallocate, so `first` could point at freed memory.'),
      note('Under the hood: three words and a heap buffer', 'A `Vec<T>` is typically a pointer, a length, and a capacity. The elements live in a heap allocation; `len` is how many are initialized and `capacity` is how many fit before reallocation. Growing may allocate a larger buffer, copy or move the elements, and free the old one. A tuple or array is stored inline where it is declared. These facts explain why pushing can invalidate references and why `with_capacity` can reduce allocations without changing semantics.', 'note'),
      drill([
        'Create a tuple with a string and two integers, destructure it, and print each part.',
        'Index an array out of bounds, read the panic, then replace it with `.get()` and handle `None`.',
        'Build a vector with `with_capacity`, push five values, and print `len()` and `capacity()`.',
        'Iterate one vector three ways: by value, by reference, and by mutable reference.'
      ]),
      lab(
        'Lab · Print the whole tuple',
        'Print both fields of `pair` separated by one space. The expected output is `3 4`.',
        String.raw`let pair = (3, 4);
println!("{}", pair.0);`,
        '3 4',
        ['A tuple field is reached with `.0` and `.1`.', 'Use one println with two placeholders.'],
        String.raw`let pair = (3, 4);
println!("{} {}", pair.0, pair.1);`,
        'A tuple’s shape is part of its type; both fields exist independently and can be printed in one expression.'
      ),
      lab(
        'Lab · Sum the vector',
        'Add every value in `values` and print the total. The expected output is 10.',
        String.raw`let values = vec![2, 3, 5];
let total = 0;
println!("{total}");`,
        '10',
        ['The accumulator must change.', '`iter().sum::<i32>()` or a mutable loop both work.'],
        String.raw`let values = vec![2, 3, 5];
let total: i32 = values.iter().sum();
println!("{total}");`,
        'Summing with an iterator states the reduction directly; a mutable loop is equivalent but exposes the accumulator.'
      ),
      quiz('Which type is the best fit for a collection index?', ['i8', 'u16', 'usize', 'f64'], 2, 'usize has the target’s pointer width and is the type used by indexing and lengths.'),
      quiz('What does `Vec::with_capacity(10)` guarantee?', ['The vector has 10 elements', 'The vector can hold at least 10 without reallocating', 'The vector is immutable', 'The vector is sorted'], 1, 'Capacity is allocated space, not initialized length; length starts at zero unless elements are added.'),
      retrieval('Explain why holding `&values[0]` across `values.push(4)` is rejected, and what you can do instead.', 'The push may reallocate the vector’s buffer, move the elements, and free the old allocation, leaving the reference dangling. The borrow checker rejects the mutation while a shared reference is live. Read or copy the value before the push, end the borrow’s last use before mutating, or use an index instead of a long-lived reference.', 'Draw the vector’s pointer, length, and capacity; then draw what reallocation does to the pointer.'),
      mission([
        'Minutes 0-10: run the tuple/array example; change one array length and read the type error.',
        'Minutes 10-20: build a vector with capacity, push values, and observe len versus capacity.',
        'Minutes 20-35: complete both labs; then rewrite the sum using a `for` loop and compare.',
        'Minutes 35-45: solve `rlb-running-total`; reserve capacity and keep one accumulator.',
        'Minutes 45-50: answer the retrieval prompt and explain why indexing can panic while `get` cannot.'
      ]),
      bookMap('chapters 3.2 and 8.1', 'Section 3.2 covers scalar and compound types; 8.1 covers vectors, updating, and iteration.')
    ],
    checkpoint: checkpoint(
      'Print the sum of all three array values. The expected output is 6.',
      String.raw`let values = [1, 2, 3];
println!("{}", values[0] + values[1]);`,
      '6',
      ['Add the third element or use an iterator.', '`values.iter().sum::<i32>()` avoids index arithmetic.'],
      String.raw`let values = [1, 2, 3];
println!("{}", values.iter().sum::<i32>());`
    ),
    problem: 'rlb-running-total'
  },
  {
    id: 'rlm-04-ownership',
    title: 'Mission 04 · Ownership is a resource plan',
    summary: 'Follow a heap allocation from owner to drop, choose borrowing over cloning, and make mutation visible in the type of a reference.',
    level: 'beginner',
    minutes: 55,
    language: 'rust',
    tags: ['Rust', 'Ownership', 'Moves', 'Borrowing', 'Slices'],
    objectives: [
      'Explain what a move copies and what it transfers for a String.',
      'Choose `&T`, `&mut T`, or an owned value in a function signature.',
      'Predict when a borrow ends and why a clone is sometimes the honest cost.'
    ],
    sections: [
      p('Ownership is a resource plan, not a list of prohibitions. A `String` owns a heap buffer; its stack header holds a pointer, a length, and a capacity. Assigning the String to another binding copies that small header and transfers responsibility for the buffer. The source binding becomes invalid, and exactly one owner will eventually free the allocation. A move does not copy the text, and it does not leave two owners. This is how Rust prevents double frees without a garbage collector.'),
      p('Borrowing lets another part of the program use a value without taking responsibility for it. A shared reference `&T` permits many readers; a mutable reference `&mut T` permits exactly one writer and no simultaneous readers. The rule is about aliasing: if a mutable reference is live, the compiler assumes no other reference can observe the value, which lets it optimize and prevents iterator invalidation. A reference’s lifetime is the region in which it may be used, not necessarily the whole block in which it was created.'),
      rust(String.raw`fn width(text: &str) -> usize {
    text.len()
}

fn main() {
    let owned = String::from("rust");
    let size = width(&owned);
    println!("{size} {owned}");
}`, 'The function borrows a &str, so the caller keeps ownership and can still print the String afterward.'),
      p('A function signature is an ownership decision. Taking `String` consumes the caller’s value; taking `&str` borrows text and accepts a String, a literal, or a slice. Taking `&mut String` allows mutation but still leaves ownership with the caller. Returning `String` creates an owned value; returning `&str` requires a lifetime relationship to an input. When an API forces every caller to clone, the signature is often the real bug, not the callers.'),
      rust(String.raw`fn push_word(words: &mut Vec<String>, word: &str) {
    words.push(word.to_string());
}

fn main() {
    let mut words = vec![String::from("rust")];
    push_word(&mut words, "borrow");
    println!("{words:?}");
}`, 'The vector is borrowed mutably while the new word is borrowed immutably. The push clones the word because the vector owns its own strings.'),
      p('A slice is a borrowed view into a sequence. `&str` is a view into UTF-8 text; `&[T]` is a view into an array or vector. Slices carry a pointer and a length, so bounds checks still apply. A returned slice cannot outlive the value it points into: if a function returns a slice of a local String, the String is dropped at the end of the function and the slice would dangle. The compiler rejects this rather than letting the program read freed memory.'),
      broken(String.raw`fn main() {
    let first = String::from("rust");
    let second = first;
    println!("{first}");
}`, 'E0382: borrow of moved value: `first`. The note points at the assignment that moved the String and at the later use that cannot be valid.'),
      note('Under the hood: moves are cheap, clones are not', 'Moving a String copies its header, not its heap buffer; the optimizer can often remove even that copy. Cloning a String allocates a new buffer and copies every byte, so its cost is proportional to the text length. A `Copy` type such as `i32` is duplicated bit-for-bit and both bindings remain usable. `Rc<T>` and `Arc<T>` are deliberate shared-ownership opt-ins with reference counting; they are not the default because the count is runtime work.', 'note'),
      drill([
        'Move a String into a function that returns it, then print the returned value.',
        'Change a function parameter from `&str` to `String`, call it with a String, and explain what the caller loses.',
        'Create a mutable vector, borrow it in a function, mutate through the borrow, and read it afterward.',
        'Clone a String, mutate the clone, and prove the original is unchanged.'
      ]),
      lab(
        'Lab · Print what still owns the text',
        'Fix the program so it prints the length 4 without cloning. The String was moved into `second`.',
        String.raw`let first = String::from("rust");
let second = first;
println!("{}", first.len());`,
        '4',
        ['After the move, `first` is no longer a valid owner.', 'The length is available through `second`.'],
        String.raw`let first = String::from("rust");
let second = first;
println!("{}", second.len());`,
        'A move transfers ownership; the new binding is the one that can use the value.'
      ),
      lab(
        'Lab · Mutate through a borrow',
        'Use a mutable borrow to add 5 to `total`, then print `total`. The expected output is 5.',
        String.raw`let mut total = 0;
let add = &total;
*add += 5;
println!("{total}");`,
        '5',
        ['A mutable borrow is written `&mut total`.', 'The binding being borrowed must be declared `mut`.'],
        String.raw`let mut total = 0;
let add = &mut total;
*add += 5;
println!("{total}");`,
        '`&mut` grants exclusive mutation for the borrow’s lifetime; the owner remains responsible for the value afterward.'
      ),
      quiz('What does assigning a String to another binding do?', ['Copies every byte', 'Moves the heap buffer and invalidates the source', 'Creates a shared reference', 'Clones the pointer and keeps both owners'], 1, 'The header moves and the source binding becomes invalid; there is still exactly one owner.'),
      quiz('Which parameter type accepts both `String` and `&str` without taking ownership?', ['String', '&String', '&str', 'Vec<u8>'], 2, 'A &str coerces from &String and accepts literals and slices, while leaving ownership with the caller.'),
      retrieval('Trace ownership through `let a = String::from("x"); let b = a; let c = b; drop(c);`. What is usable at the end, and when is the buffer freed?', 'The String is allocated for `a`, moved to `b`, then moved to `c`. `drop(c)` moves the String into drop and frees the buffer immediately. At the end, `a` and `b` are invalid because they no longer own a value; no double free is possible because there was never more than one owner.', 'Name the owner after each line rather than every name in scope.'),
      mission([
        'Minutes 0-10: run the move and borrow examples; add the invalid print and read E0382.',
        'Minutes 10-25: write one function that borrows text and one that consumes it; explain what each caller can do afterward.',
        'Minutes 25-40: complete both labs, then deliberately introduce a use-after-move and read the full diagnostic.',
        'Minutes 40-50: solve `rlb-longest-word`; keep the winner as a borrowed slice.',
        'Minutes 50-55: answer the retrieval trace and explain why a clone is a visible cost.'
      ]),
      bookMap('sections 4.1–4.3', 'Section 4.1 covers ownership and moves; 4.2 covers references and borrowing; 4.3 covers slices.')
    ],
    checkpoint: checkpoint(
      'Move the String into `consume` and print only the returned length. The expected output is 4.',
      String.raw`fn consume(text: String) -> usize {
    text.len()
}
let text = String::from("rust");
println!("{}", consume(text));
println!("{text}");`,
      '4',
      ['`consume` takes ownership of `text`.', 'The second print uses a value that has already moved.'],
      String.raw`fn consume(text: String) -> usize {
    text.len()
}
let text = String::from("rust");
let length = consume(text);
println!("{length}");`
    ),
    problem: 'rlb-longest-word'
  },
  {
    id: 'rlm-05-structs',
    title: 'Mission 05 · Structs, methods, and invariants',
    summary: 'Name a data shape, attach behavior with `impl`, choose receivers deliberately, and use derives only when the generated behavior is honest.',
    level: 'beginner',
    minutes: 55,
    language: 'rust',
    tags: ['Rust', 'Structs', 'Methods', 'Derive', 'Invariants'],
    objectives: [
      'Create named-field and tuple structs and choose the form that documents the domain.',
      'Write associated functions and methods with `self`, `&self`, and `&mut self` receivers.',
      'Use `Debug`, `Clone`, and `PartialEq` derives without hiding a broken invariant.'
    ],
    sections: [
      p('A struct is a product type: every value has all of its fields at once. A named-field struct documents each field at the use site; a tuple struct names the concept but not the fields; a unit struct carries only its type. Most domain models need more than a bag of fields. A `Rectangle` with public width and height can be constructed with impossible dimensions, while a constructor can reject them. The type system cannot enforce every business rule, but it can force every construction through the checks you do write.'),
      p('Methods live in an `impl` block. An associated function has no receiver and is called as `Type::new(...)`. A method has a receiver that decides what the call can do: `&self` reads, `&mut self` edits, and `self` consumes. The receiver is an API decision. A conversion that returns a different type usually takes `self`; a getter takes `&self`; a scale operation takes `&mut self`. Making the receiver too weak causes a compile error; making it too strong prevents callers from reusing the value.'),
      rust(String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn new(width: u32, height: u32) -> Self {
        Self { width, height }
    }

    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn scale(&mut self, factor: u32) {
        self.width *= factor;
        self.height *= factor;
    }
}

fn main() {
    let mut rectangle = Rectangle::new(3, 4);
    rectangle.scale(2);
    println!("{}", rectangle.area());
}`, 'The constructor is an associated function, area borrows, and scale borrows mutably. Each receiver states exactly what the caller must provide.'),
      p('Field initialization shorthand is more than convenience: `Self { width, height }` records that the parameter and field have the same meaning. Struct update syntax `..other` fills remaining fields by moving them, which can surprise you when the source is used again. If a struct implements `Drop`, you cannot move a field out of it; the whole value must be dropped together. These rules are all consequences of one owner and one destruction point.'),
      rust(String.raw`#[derive(Debug, Clone, PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let origin = Point { x: 0, y: 0 };
    let copy = origin.clone();
    println!("{origin:?}");
    println!("{}", origin == copy);
}`, 'Derives generate structure-aware implementations. Clone is explicit at the call site; equality compares both fields.'),
      p('Derive only what is semantically true. `Debug` is for programmers and should not be derived for a type whose fields contain a secret; `Display` should be written by hand because only you know the human-facing format. `Copy` is wrong for a type that owns a heap allocation. `PartialEq` and `Hash` should agree: if two values are equal, their hashes must be equal, or a HashMap will behave incoherently. A derive is a promise about behavior, not a free implementation.'),
      broken(String.raw`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let point = Point { x: 2, y: 3 };
    println!("{point:?}");
}`, 'E0277: `Point` doesn’t implement `Debug`. Add `#[derive(Debug)]` above the struct, or print the fields individually.'),
      note('Under the hood: layout is not field order', 'Rust may reorder fields to reduce padding, so the in-memory layout is not guaranteed to match declaration order unless you use `repr(C)`. `size_of::<Rectangle>()` can be larger than the sum of its fields because of alignment. A tuple struct has the same layout rules as a named struct, but its fields are addressed by position. Derives inspect the fields’ implementations, so deriving `Clone` on a struct containing a non-Clone field is itself a compile error.', 'note'),
      drill([
        'Create a named struct and a tuple struct for the same concept; explain which use site is clearer.',
        'Add an associated constructor that enforces a non-zero width and returns `Option`.',
        'Write methods with all three receivers and call them in a sequence that the borrow checker accepts.',
        'Derive Debug and PartialEq, then remove one derive and read the error at the use site.'
      ]),
      lab(
        'Lab · Make area multiply',
        '`area` should return 12 for a 3 by 4 rectangle. It currently adds the dimensions.',
        String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width + self.height
    }
}

let rectangle = Rectangle { width: 3, height: 4 };
println!("{}", rectangle.area());`,
        '12',
        ['Area is a product, not a sum.', 'Change the operator in the method body.'],
        String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }
}

let rectangle = Rectangle { width: 3, height: 4 };
println!("{}", rectangle.area());`,
        'A method body is ordinary code; the receiver only decides what the method may access and whether the caller keeps ownership.'
      ),
      lab(
        'Lab · Derive a printable shape',
        'Add the missing derive so `println!("{point:?}")` prints `Point { x: 2, y: 3 }`.',
        String.raw`struct Point {
    x: i32,
    y: i32,
}

let point = Point { x: 2, y: 3 };
println!("{point:?}");`,
        'Point { x: 2, y: 3 }',
        ['The format specifier `:?` requires Debug.', 'A derive attribute sits directly above the struct.'],
        String.raw`#[derive(Debug)]
struct Point {
    x: i32,
    y: i32,
}

let point = Point { x: 2, y: 3 };
println!("{point:?}");`,
        'A derive is a generated impl. Debug prints field names and values because the compiler knows the structure.'
      ),
      quiz('Which receiver should a method use when it only reads a field?', ['self', '&mut self', '&self', 'mut self'], 2, 'A shared receiver lets the caller keep using the value and cannot mutate it.'),
      quiz('Why is deriving Copy on a struct containing String wrong?', ['Copy is not a trait', 'String owns a heap allocation and cannot be duplicated bitwise safely', 'Derives only work on enums', 'It makes fields private'], 1, 'A bitwise copy would create two owners of one buffer; Copy is only for types whose value can be duplicated trivially.'),
      retrieval('Given a struct with a private field, how do you prevent callers from constructing an invalid value?', 'Make the fields private and provide a constructor that validates the inputs before returning `Self`, or return `Option`/`Result` when validation can fail. Because code outside the module cannot name the private fields, every external construction must go through the checked constructor. Code inside the module can still construct the struct directly, so keep the invariant-preserving operations there.', 'Think about visibility: who is allowed to write the field?'),
      mission([
        'Minutes 0-10: run the Rectangle example and change scale to take `&self`; read the error.',
        'Minutes 10-25: add a constructor that rejects a zero width, returning Option, and exercise both paths.',
        'Minutes 25-40: complete both labs and then derive Clone on Rectangle and clone before scaling.',
        'Minutes 40-50: solve `rlb-shape-area`; parse entries before computing anything.',
        'Minutes 50-55: answer the retrieval prompt and explain why private fields plus a constructor are stronger than comments.'
      ]),
      bookMap('chapters 5.1 and 5.3', 'Section 5.1 covers defining and instantiating structs; 5.3 covers methods and associated functions.')
    ],
    checkpoint: checkpoint(
      'Make `scale(2)` double the rectangle and print the area 48.',
      String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn scale(&self, factor: u32) {
        self.width *= factor;
        self.height *= factor;
    }
}

let mut rectangle = Rectangle { width: 3, height: 4 };
rectangle.scale(2);
println!("{}", rectangle.area());`,
      '48',
      ['A method that mutates fields needs a mutable receiver.', 'Change `&self` to `&mut self`.'],
      String.raw`struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn area(&self) -> u32 {
        self.width * self.height
    }

    fn scale(&mut self, factor: u32) {
        self.width *= factor;
        self.height *= factor;
    }
}

let mut rectangle = Rectangle { width: 3, height: 4 };
rectangle.scale(2);
println!("{}", rectangle.area());`
    ),
    problem: 'rlb-shape-area'
  },
  {
    id: 'rlm-06-enums-options',
    title: 'Mission 06 · Enums, match, and absence',
    summary: 'Model alternatives as data, make matches exhaustive, and use Option to force the missing case into the open instead of hiding it behind a sentinel.',
    level: 'beginner',
    minutes: 55,
    language: 'rust',
    tags: ['Rust', 'Enums', 'Match', 'Option', 'Exhaustiveness'],
    objectives: [
      'Define an enum whose variants carry different data and match every variant.',
      'Use `Option<T>` with match, if let, and combinators without unwrapping blindly.',
      'Explain why an enum is a better model than a stringly-typed status field.'
    ],
    sections: [
      p('An enum is a sum type: a value is exactly one variant, and each variant may carry different data. This is the right tool when a value has a small set of meaningful shapes. A `Shape` is a circle, a rectangle, or a square, not a string plus optional dimensions. Once the alternatives are in the type, the compiler can check that every match handles them, and adding a new variant becomes a list of compile errors rather than a runtime surprise.'),
      p('A match is exhaustive because the compiler knows the variants. Patterns can bind payloads, ignore them with `_`, add guards, or combine alternatives with `|`. A match arm is an expression, so the whole match can produce a value. The compiler will reject an arm with a different type from the others, which is a feature: it forces every alternative to answer the same question. `if let` and `while let` are the concise forms when only one variant is interesting and the rest can be ignored.'),
      rust(String.raw`enum Shape {
    Circle(u32),
    Rect(u32, u32),
    Square(u32),
}

fn area(shape: &Shape) -> u32 {
    match shape {
        Shape::Circle(radius) => 3 * radius * radius,
        Shape::Rect(width, height) => width * height,
        Shape::Square(side) => side * side,
    }
}

fn main() {
    for shape in [Shape::Circle(2), Shape::Rect(3, 4), Shape::Square(5)] {
        println!("{}", area(&shape));
    }
}`, 'Each variant carries exactly the data its case needs. Matching by reference avoids moving the shapes out of the array.'),
      p('`Option<T>` is the standard enum for a value that may be absent. `Some(value)` means present; `None` means absent. It is not a null pointer and it is not an error: absence is a normal outcome, and the type requires the caller to decide what to do. `match` is the explicit form; `if let` handles the present case; `unwrap_or`, `map`, and `and_then` compose without panicking. `unwrap` is a claim that absence is impossible; when that claim is wrong, the program panics.'),
      rust(String.raw`fn first_even(values: &[i32]) -> Option<i32> {
    values.iter().copied().find(|value| value % 2 == 0)
}

fn main() {
    let found = first_even(&[3, 5, 8, 10]);
    match found {
        Some(value) => println!("found {value}"),
        None => println!("none"),
    }
    println!("{}", found.unwrap_or(-1));
}`, 'The function returns Option because an empty or odd-only slice has no answer. The caller chooses between explicit matching and a fallback.'),
      p('A common beginner pattern is a sentinel value: `-1` means not found, an empty string means missing, or a status field holds one of several strings. Sentinels push the missing case into every caller’s head and are easy to forget. `Option<T>` and enums move that knowledge into the type. The cost is a little more syntax at the boundary; the benefit is that the compiler will not let you forget the case where the value is absent.'),
      broken(String.raw`enum Light {
    Red,
    Green,
}

fn main() {
    let light = Light::Green;
    match light {
        Light::Red => println!("stop"),
    }
}`, 'E0004: non-exhaustive patterns: `Light::Green` not covered. Add the missing arm; the compiler is listing a case the program has not decided about.'),
      note('From another language: null, exceptions, and sum types', 'JavaScript and Python use `null`/`None` for absence and exceptions for failure, both of which can travel silently until the moment they are observed. Rust separates the two: `Option<T>` models absence, `Result<T, E>` models failure, and both are enums the caller must handle. Java’s `Optional` is similar in spirit but is a library type with its own conventions. The advantage of a sum type is that the missing case is part of the function’s return type, not a convention documented somewhere else.', 'note'),
      drill([
        'Add a new variant to Shape and let the compiler list every match that needs updating.',
        'Write a function returning Option and call it with empty, missing, and present inputs.',
        'Replace an `unwrap` with `unwrap_or` and then with an explicit match; compare the failure behavior.',
        'Model a traffic light with three variants and print a different action for each.'
      ]),
      lab(
        'Lab · Cover the green light',
        'Make the match exhaustive so a green light prints `go`. The expected output is `go`.',
        String.raw`enum Light {
    Red,
    Green,
}

let light = Light::Green;
match light {
    Light::Red => println!("stop"),
}`,
        'go',
        ['The compiler requires every variant to be handled.', 'Add an arm for `Light::Green`.'],
        String.raw`enum Light {
    Red,
    Green,
}

let light = Light::Green;
match light {
    Light::Red => println!("stop"),
    Light::Green => println!("go"),
}`,
        'Exhaustiveness is checked at compile time; adding a variant turns every incomplete match into a precise list of missing cases.'
      ),
      lab(
        'Lab · Handle absence',
        'Replace the panicking unwrap with a fallback so the program prints 0.',
        String.raw`let value: Option<i32> = None;
println!("{}", value.unwrap());`,
        '0',
        ['`None` has no value to unwrap.', '`unwrap_or(0)` supplies a default.'],
        String.raw`let value: Option<i32> = None;
println!("{}", value.unwrap_or(0));`,
        'Option makes absence a normal branch. A fallback is a decision, while unwrap is a claim that can panic.'
      ),
      quiz('What does an enum variant with a payload represent?', ['A global constant', 'One alternative carrying that data', 'A struct with every field at once', 'A trait object'], 1, 'An enum value is one variant; a payload belongs only to that alternative.'),
      quiz('Which operation turns `None` into a panic?', ['unwrap_or', 'map', 'unwrap', 'and_then'], 2, 'unwrap asserts that the value is Some; on None it panics.'),
      retrieval('Why is `Option<T>` better than using -1 to mean “not found” for a function returning an integer?', 'A sentinel overloads the integer domain: every caller must remember that -1 is special and must check for it, and a legitimate -1 result becomes ambiguous. `Option<i32>` makes absence a separate variant, so the type distinguishes a real -1 from no value and the compiler forces the caller to handle both cases.', 'Ask what happens when the valid domain already contains the sentinel.'),
      mission([
        'Minutes 0-10: run the Shape example and add a Triangle variant; follow the compiler’s missing-arm errors.',
        'Minutes 10-25: write an Option-returning lookup and exercise Some and None with both match and if let.',
        'Minutes 25-40: complete both labs; then replace one unwrap in your own code with a match.',
        'Minutes 40-50: solve `rlb-parse-port`; separate parsing failure from range failure.',
        'Minutes 50-55: answer the retrieval prompt and name a sentinel you have seen in another language.'
      ]),
      bookMap('chapters 6 and 10.1', 'Chapter 6 covers enums and pattern matching; 10.1 covers Option and its combinators.')
    ],
    checkpoint: checkpoint(
      'Make `area(Shape::Circle(2))` return 12. The starter returns the radius instead of the area.',
      String.raw`enum Shape {
    Circle(i32),
}

fn area(shape: Shape) -> i32 {
    match shape {
        Shape::Circle(radius) => radius,
    }
}

println!("{}", area(Shape::Circle(2)));`,
      '12',
      ['The circle area formula is `3 * radius * radius`.', 'Keep the match arm and change its expression.'],
      String.raw`enum Shape {
    Circle(i32),
}

fn area(shape: Shape) -> i32 {
    match shape {
        Shape::Circle(radius) => 3 * radius * radius,
    }
}

println!("{}", area(Shape::Circle(2)));`
    ),
    problem: 'rlb-parse-port'
  },
  {
    id: 'rlm-07-strings-modules',
    title: 'Mission 07 · Strings, modules, and API boundaries',
    summary: 'Tell owned text from borrowed views, design functions that accept both, and use modules to expose a small public API instead of every internal helper.',
    level: 'beginner',
    minutes: 55,
    language: 'rust',
    tags: ['Rust', 'Strings', 'Modules', 'Visibility', 'APIs'],
    objectives: [
      'Choose `String`, `&str`, or `&mut String` from the ownership needs of a function.',
      'Explain UTF-8 byte length versus character count and why slicing can panic.',
      'Organize code into modules and expose only the items callers need.'
    ],
    sections: [
      p('Rust has one string type for owned text and one for borrowed text. `String` owns a growable UTF-8 buffer; `&str` is a borrowed view into UTF-8 bytes, whether those bytes live in a String, a literal, or a slice. A string literal has type `&str` and a static lifetime. Passing `&String` where `&str` is expected works through deref coercion, but the reverse is not true: a `&str` does not know whether it owns its bytes, so it cannot be turned into a String without allocating.'),
      p('The choice in a signature should follow the ownership need. If the function only reads text, take `&str`; it accepts the most callers and allocates nothing. If it must store the text beyond the call, take ownership or return a String. If it appends to an existing buffer, take `&mut String`. Cloning inside a helper is sometimes correct, but the signature should make the cost visible: a caller who sees `&str -> String` knows an allocation may occur, while a signature taking `String` tells them they must give up their value.'),
      rust(String.raw`fn shout(text: &str) -> String {
    text.to_uppercase()
}

fn main() {
    let owned = String::from("rust");
    let literal = "borrow";
    println!("{}", shout(&owned));
    println!("{}", shout(literal));
    println!("{}", owned);
}`, 'The function borrows a view and returns owned text. The caller keeps the original String and can pass a literal without converting it first.'),
      p('UTF-8 makes string indexing subtler than array indexing. `text.len()` counts bytes, while `text.chars().count()` counts Unicode scalar values. A byte index that falls inside a multi-byte character cannot be used to slice a `&str`; doing so panics. Prefer character-aware iteration, `split_whitespace`, or byte-boundary-aware APIs when working with user text. If a domain needs exact byte offsets, say so in the function’s contract rather than assuming one byte equals one character.'),
      rust(String.raw`fn main() {
    let text = "café";
    println!("bytes: {}", text.len());
    println!("chars: {}", text.chars().count());
    for word in "one two three".split_whitespace() {
        println!("{word}");
    }
}`, 'The accented character is multiple UTF-8 bytes but one scalar value. Splitting by whitespace borrows slices of the original text.'),
      p('Modules are the file-system-shaped part of Rust’s privacy system. `mod greeting { ... }` creates a namespace; items are private to the module by default. A parent can see a child module, but it cannot call the child’s private functions. `pub` exposes an item to the parent and, with `pub(crate)`, to the rest of the crate without making it part of the public API. The module boundary is where you decide what callers may rely on, and a small public surface is easier to keep stable.'),
      broken(String.raw`mod greeting {
    fn hello() -> &'static str {
        "hello"
    }
}

fn main() {
    println!("{}", greeting::hello());
}`, 'E0603: function `hello` is private. Add `pub` to the function or move the call inside the module.'),
      note('Under the hood: UTF-8 is a byte encoding', 'A `String` is a `Vec<u8>` with an invariant: its bytes are valid UTF-8. `&str` is a slice of those bytes plus the UTF-8 guarantee. This is why `len()` is constant time and counts bytes, while `chars()` must decode the bytes and is linear. Slicing checks that both endpoints are character boundaries; an invalid boundary is a panic because the result would not be valid UTF-8. Unicode grapheme clusters, such as an emoji with a skin-tone modifier, can span multiple scalar values, so even `chars()` is not a user-perceived character count.', 'note'),
      drill([
        'Write a function taking `&str`; call it with a String, a literal, and a slice.',
        'Print the byte length and character count of a string containing an accent or emoji.',
        'Create a module with one public function and one private helper; try calling the helper from outside.',
        'Change a function from `&str` to `String` and list every call site that now must clone or move.'
      ]),
      lab(
        'Lab · Borrow the owned text',
        '`count` expects a `&str`, but the call passes the String by value. Fix the call without changing the function. The expected output is 4.',
        String.raw`fn count(text: &str) -> usize {
    text.len()
}

let owned = String::from("rust");
println!("{}", count(owned));`,
        '4',
        ['A String can coerce to a &str when borrowed.', 'Pass `&owned` instead of `owned`.'],
        String.raw`fn count(text: &str) -> usize {
    text.len()
}

let owned = String::from("rust");
println!("{}", count(&owned));`,
        'Borrowing a String as &str leaves ownership with the caller while satisfying a read-only contract.'
      ),
      lab(
        'Lab · Make the helper public',
        'The parent module cannot call `greeting::hello`. Add the smallest visibility change and print `hello`.',
        String.raw`mod greeting {
    fn hello() -> &'static str {
        "hello"
    }
}

println!("{}", greeting::hello());`,
        'hello',
        ['Items are private to their module by default.', 'The function needs `pub` visibility for its parent to call it.'],
        String.raw`mod greeting {
    pub fn hello() -> &'static str {
        "hello"
    }
}

println!("{}", greeting::hello());`,
        'A module boundary is an API boundary; `pub` is a deliberate decision about what callers may depend on.'
      ),
      quiz('Which parameter type accepts both a String and a string literal without taking ownership?', ['String', '&String', '&str', 'Vec<u8>'], 2, '&str accepts a borrowed String and a literal, and does not require ownership.'),
      quiz('What does `"café".len()` return?', ['4', '5', 'The number of grapheme clusters', 'A compile error'], 1, 'The é is two UTF-8 bytes, so the byte length is 5 while the character count is 4.'),
      retrieval('Why can slicing a String at an arbitrary byte index panic, and what should you use instead?', 'A `&str` must contain valid UTF-8, and many characters occupy more than one byte. Slicing at a byte index inside a character would produce invalid UTF-8, so the standard library checks the boundaries and panics. Iterate with `chars()`, split on delimiters, or use APIs that expose byte boundaries; if byte offsets are required, validate them before slicing.', 'Think about what a byte index means when one character is several bytes.'),
      mission([
        'Minutes 0-10: run both string examples and change one accent to an emoji; compare len and chars().',
        'Minutes 10-25: write a function taking &str and call it from three different string sources.',
        'Minutes 25-40: complete both labs; add a private helper to the module and confirm the access error.',
        'Minutes 40-50: solve `rlb-normalize`; decide where lowercasing and filtering belong.',
        'Minutes 50-55: answer the retrieval prompt and state one API reason to prefer &str.'
      ]),
      bookMap('chapters 7 and 8.2', 'Chapter 7 covers modules and visibility; 8.2 covers String, &str, UTF-8, and string slicing.')
    ],
    checkpoint: checkpoint(
      'Make the function borrow the text and return its first word. The expected output is `rust`.',
      String.raw`fn first_word(text: String) -> &str {
    text.split_whitespace().next().unwrap_or("")
}

let text = String::from("rust is fast");
println!("{}", first_word(text));`,
      'rust',
      ['The return value borrows from the input.', 'Take `&str` and pass `&text` at the call site.'],
      String.raw`fn first_word(text: &str) -> &str {
    text.split_whitespace().next().unwrap_or("")
}

let text = String::from("rust is fast");
println!("{}", first_word(&text));`
    ),
    problem: 'rlb-normalize'
  },
  {
    id: 'rlm-08-hashmaps',
    title: 'Mission 08 · Hash maps and the entry API',
    summary: 'Use keyed collections to count and update, choose HashMap or BTreeMap from the ordering requirement, and make presence plus mutation one deliberate step.',
    level: 'beginner',
    minutes: 60,
    language: 'rust',
    tags: ['Rust', 'HashMap', 'BTreeMap', 'Entry API', 'Counting'],
    objectives: [
      'Insert, update, and look up values in a HashMap.',
      'Use the entry API to avoid a separate contains_key lookup and insertion.',
      'Choose BTreeMap when deterministic key order is part of the output contract.'
    ],
    sections: [
      p('A HashMap stores key-value pairs and uses a hash function to find a bucket. Lookup, insertion, and removal are average-case constant time, but the order of iteration is not specified and can change between runs. A BTreeMap stores keys in sorted order and gives logarithmic lookup with deterministic iteration. The choice is a contract decision: if the output is a report sorted by name, BTreeMap removes a separate sort; if the program only needs fast membership, HashMap is the natural default.'),
      p('Keys must implement `Eq` and `Hash`. For a struct key, derive both, and make sure they agree: equal values must hash equally. A mutable key is a trap because changing a field after insertion changes its hash and makes the entry unreachable. Store keys that are stable for the map’s lifetime, or use the key to look up a value that you mutate instead. The map owns its keys and values unless you store references, in which case the lifetimes must outlive the map.'),
      rust(String.raw`use std::collections::HashMap;

fn main() {
    let mut ages = HashMap::new();
    ages.insert("Ada", 36);
    ages.insert("Grace", 85);
    match ages.get("Ada") {
        Some(age) => println!("Ada is {age}"),
        None => println!("missing"),
    }
    for (name, age) in &ages {
        println!("{name}: {age}");
    }
}`, 'get borrows the key and returns Option<&V>; iteration order is unspecified, so do not build output that depends on it.'),
      p('The entry API expresses “look up this key, then either insert a default or update the existing value” as one operation. `map.entry(key).or_insert(0)` returns a mutable reference to the value, inserting zero if the key was absent. This avoids the classic double lookup of `contains_key` followed by `get_mut` or `insert`, and it avoids a race in concurrent settings because the entry operation is atomic with respect to the map. Counting is the canonical example: `*counts.entry(word).or_insert(0) += 1`.'),
      rust(String.raw`use std::collections::BTreeMap;

fn main() {
    let mut counts = BTreeMap::new();
    for word in "rust rust borrow".split_whitespace() {
        *counts.entry(word).or_insert(0) += 1;
    }
    for (word, count) in counts {
        println!("{word}: {count}");
    }
}`, 'BTreeMap iterates in sorted key order. The entry reference is mutable, so incrementing it updates the stored count in place.'),
      p('A map is not a database and not a set. If you only need membership, use a HashSet; if you need values in insertion order, a Vec of pairs or an index map may be clearer than a HashMap plus a separate order vector. If you need deterministic serialization, sort before writing or use a BTreeMap. The data structure should make the important operation obvious: counting, ranking, grouping, or membership. Choosing a HashMap only because it is the default can hide an ordering requirement until a test becomes flaky.'),
      broken(String.raw`use std::collections::HashMap;

fn main() {
    let mut counts = HashMap::new();
    counts.insert("a", 1);
    counts.insert("a", 2);
    println!("{}", counts.get("a").unwrap() + 1);
}`, 'This compiles, but it is a logic bug: insert replaces the old value instead of accumulating it. The output is 3, not 2. Use `entry(...).or_insert(0)` when the operation is an update.'),
      note('From another language: dictionaries and order', 'Python’s dict preserves insertion order as part of the language, JavaScript objects have their own ordering rules, and Ruby hashes preserve insertion order. Rust’s HashMap deliberately does not promise order, which is why iteration is fast and why output must be sorted explicitly when order matters. BTreeMap is the sorted alternative. This is a useful example of a performance decision showing up in the API: the type tells you whether order is guaranteed.', 'note'),
      drill([
        'Build a HashMap of names to scores, update one score, and look up a missing key with get.',
        'Count words with entry().or_insert(0), then do it with contains_key and compare the number of lookups.',
        'Change the map to BTreeMap and observe how iteration order changes.',
        'Try to use a struct as a key without deriving Hash and read the trait-bound error.'
      ]),
      lab(
        'Lab · Accumulate, do not replace',
        'The second insertion for `a` should add one to the existing count, not replace it. Print the final count, expected `2`.',
        String.raw`use std::collections::HashMap;

let mut counts = HashMap::new();
counts.insert("a", 1);
counts.insert("a", 1);
println!("{}", counts["a"]);`,
        '2',
        ['`insert` replaces the previous value.', 'Use `entry("a").or_insert(0)` and increment the reference.'],
        String.raw`use std::collections::HashMap;

let mut counts = HashMap::new();
counts.insert("a", 1);
*counts.entry("a").or_insert(0) += 1;
println!("{}", counts["a"]);`,
        'The entry API makes presence and update one operation; insert alone is a replacement, not an accumulation.'
      ),
      lab(
        'Lab · Make the report deterministic',
        'The report is sorted backwards. Make it deterministic ascending (`a=1 b=2 `) by choosing the map whose iteration order is already sorted, and remove the reverse sort.',
        String.raw`use std::collections::HashMap;

let mut totals = HashMap::new();
totals.insert("b", 2);
totals.insert("a", 1);
let mut entries: Vec<_> = totals.into_iter().collect();
entries.sort_by(|left, right| right.0.cmp(left.0));
for (key, value) in entries {
    print!("{key}={value} ");
}`,
        'a=1 b=2 ',
        ['HashMap iteration order is unspecified, and the Vec is explicitly reversed.', 'BTreeMap keeps keys sorted; iterate it directly instead of sorting.'],
        String.raw`use std::collections::BTreeMap;

let mut totals = BTreeMap::new();
totals.insert("b", 2);
totals.insert("a", 1);
for (key, value) in totals {
    print!("{key}={value} ");
}`,
        'Choosing a map type is choosing an ordering guarantee; BTreeMap makes the report deterministic without a separate sort.'
      ),
      quiz('Which map should you choose when deterministic key order is part of the output?', ['HashMap', 'BTreeMap', 'HashSet', 'VecDeque'], 1, 'BTreeMap iterates in sorted key order, so the output contract is guaranteed.'),
      quiz('What does `entry(key).or_insert(0)` return?', ['An owned value', 'A mutable reference to the stored value', 'A boolean', 'A new map'], 1, 'It inserts the default if needed and returns `&mut V` to the entry’s value.'),
      retrieval('Why is `map.insert(key, map.get(key).unwrap_or(0) + 1)` worse than `*map.entry(key).or_insert(0) += 1`?', 'The first version performs a lookup to read, then a second insertion to write, and the two operations are not one atomic entry decision. The entry version looks up once, inserts a default if the key is absent, and returns a mutable reference that is incremented in place. It is shorter, avoids redundant hashing, and expresses the intent directly.', 'Count how many times each version hashes the key.'),
      mission([
        'Minutes 0-10: build a HashMap, update a value, and read a missing key with get.',
        'Minutes 10-25: count words with the entry API, then rewrite with contains_key and compare the structure.',
        'Minutes 25-40: complete both labs; switch the first one to BTreeMap and observe the output order.',
        'Minutes 40-55: solve `rlb-word-count`; lowercase keys and decide whether to use BTreeMap or sort.',
        'Minutes 55-60: answer the retrieval prompt and name one output that must never depend on HashMap order.'
      ]),
      bookMap('chapter 8.3', 'Section 8.3 covers HashMap, ownership of keys and values, updating, and the entry API.')
    ],
    checkpoint: checkpoint(
      'Count the words in `"a a b"` and print `a 2 b 1`. The starter prints the wrong counts.',
      String.raw`use std::collections::BTreeMap;

let mut counts = BTreeMap::new();
counts.insert("a", 1);
counts.insert("b", 1);
println!("a 1 b 1");`,
      'a 2 b 1',
      ['Build the map from the words instead of hard-coding counts.', 'Iterate over `"a a b".split_whitespace()` and use entry.'],
      String.raw`use std::collections::BTreeMap;

let mut counts = BTreeMap::new();
for word in "a a b".split_whitespace() {
    *counts.entry(word).or_insert(0) += 1;
}
for (word, count) in counts {
    print!("{word} {count} ");
}`
    ),
    problem: 'rlb-word-count'
  }
];
