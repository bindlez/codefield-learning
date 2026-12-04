// Book Lab definitions for Rust Mastery. Each lab is a snippet that the Learn
// page wraps in fn main, runs through the local toolchain first, and checks
// against an exact expected output. Prose and tasks are original.

const lab = (title, task, starter, expected, hints, solution, loot) => ({
  title,
  task,
  starter,
  expected,
  hints,
  solution,
  loot
});

export const labsByLesson = {
  'rsm-01-toolchain': lab(
    'Book Lab · First cargo run',
    'Print the word cargo, then the value of 7 * 6, each on its own line.',
    '// Two lines: the word, then the product.\n',
    'cargo\n42',
    ['println! writes one line.', 'Expressions inside {} are evaluated before printing.'],
    'println!("cargo");\nprintln!("{}", 7 * 6);',
    '`cargo new` creates a package; `cargo run` builds it and runs the binary. The `target/` directory is disposable build output, which is why it belongs in `.gitignore`.'
  ),
  'rsm-02-bindings': lab(
    'Book Lab · Shadow, do not mutate',
    'Start with width = 4. Shadow it with double its value, then print width * 5. The answer is 40.',
    'let width = 4;\n// Shadow width with double its value, then print width * 5.\n',
    '40',
    ['A second `let width` is a new binding that hides the first.', 'The old binding is still 4; the new one is 8.'],
    'let width = 4;\nlet width = width * 2;\nprintln!("{}", width * 5);',
    'Shadowing is not mutation: it creates a new binding and may even change the type. `let spaces = "   "; let spaces = spaces.len();` is legal and often clearer than a second name.'
  ),
  'rsm-03-functions': lab(
    'Book Lab · A function returns an expression',
    'Define `fn triple(n: i32) -> i32` and print triple(7). The last expression is the return value.',
    '// Define triple, then print triple(7).\n',
    '21',
    ['No semicolon after `n * 3`.', 'A function item can be declared inside main for this lab.'],
    'fn triple(n: i32) -> i32 {\n    n * 3\n}\nprintln!("{}", triple(7));',
    'A block evaluates to its final expression when that expression has no trailing semicolon. Adding one turns the value into `()` and produces a type error.'
  ),
  'rsm-04-ownership': lab(
    'Book Lab · Move a String',
    'Create the String "Rust", move it into a second binding, and print the second binding. Do not clone.',
    'let first = String::from("Rust");\n// Move first into second, then print second.\n',
    'Rust',
    ['Assignment of a String moves ownership.', 'After the move, the first binding is no longer usable.'],
    'let first = String::from("Rust");\nlet second = first;\nprintln!("{}", second);',
    'A move transfers the heap buffer and invalidates the source binding. The compiler rejects later use of `first`, which is how Rust prevents a double free without a garbage collector.'
  ),
  'rsm-05-borrowing': lab(
    'Book Lab · Mutate through a borrow',
    'Start with total = 0. Use a mutable borrow to add 5, end the borrow, then print total. The answer is 5.',
    'let mut total = 0;\n// Borrow total mutably, add 5, then print it.\n',
    '5',
    ['`&mut total` borrows the binding, so the binding must be mutable.', 'Dereference the borrow with `*add += 5`.'],
    'let mut total = 0;\n{\n    let add = &mut total;\n    *add += 5;\n}\nprintln!("{}", total);',
    'A mutable borrow is exclusive while it is live. Here the borrow ends after its last use (`*add += 5`), before `println!`; the braces merely make that scope explicit. The shared borrow inside printing is allowed because the mutable borrow is no longer live.'
  ),
  'rsm-06-structs': lab(
    'Book Lab · A Point with a method',
    'Define `Point { x: i32, y: i32 }` with a `sum(&self) -> i32` method. Print the sum of (2, 3).',
    '// Define Point and its sum method, then print the sum of (2, 3).\n',
    '5',
    ['`&self` borrows the point; the caller keeps ownership.', 'Inside the method, read self.x and self.y.'],
    'struct Point {\n    x: i32,\n    y: i32,\n}\n\nimpl Point {\n    fn sum(&self) -> i32 {\n        self.x + self.y\n    }\n}\n\nlet point = Point { x: 2, y: 3 };\nprintln!("{}", point.sum());',
    'Methods are ordinary functions whose first parameter is some form of `self`. `&self` reads, `&mut self` edits, and `self` consumes the value.'
  ),
  'rsm-07-enums': lab(
    'Book Lab · Match an enum',
    'Define `enum Light { Red, Green }`. Match a Green value to print go and Red to print stop. Print the Green result.',
    '// Define Light, then match Light::Green.\n',
    'go',
    ['A match must cover every variant.', 'Use `Light::Red => ...` and `Light::Green => ...`.'],
    'enum Light {\n    Red,\n    Green,\n}\n\nlet light = Light::Green;\nmatch light {\n    Light::Red => println!("stop"),\n    Light::Green => println!("go"),\n}',
    'An enum value is exactly one variant. Matching forces you to handle each case, so adding a variant later turns every incomplete match into a compile error instead of a runtime surprise.'
  ),
  'rsm-08-patterns': lab(
    'Book Lab · Destructure a tuple',
    'Match the point (0, 5). Print "origin" for (0, 0), "on the axis" when either coordinate is 0, and "elsewhere" otherwise.',
    'let point = (0, 5);\n// Match point and print the right label.\n',
    'on the axis',
    ['Use `(0, 0)`, `(0, _)`, `(_, 0)`, and `_` arms.', 'The first matching arm wins.'],
    'let point = (0, 5);\nmatch point {\n    (0, 0) => println!("origin"),\n    (0, _) => println!("on the axis"),\n    (_, 0) => println!("on the axis"),\n    _ => println!("elsewhere"),\n}',
    'Tuple patterns bind or ignore each position. `_` means "any value, do not bind it", while a name binds the value for use in the arm.'
  ),
  'rsm-09-modules': lab(
    'Book Lab · A public module function',
    'Define `mod text` with `pub fn shout(value: &str) -> String` that uppercases its input. Print text::shout("rust").',
    '// Define the module and print the shouted word.\n',
    'RUST',
    ['Only items marked `pub` are visible outside the module.', '`to_uppercase` returns a new String.'],
    'mod text {\n    pub fn shout(value: &str) -> String {\n        value.to_uppercase()\n    }\n}\n\nprintln!("{}", text::shout("rust"));',
    'A module is both a namespace and a privacy boundary. `pub` is a deliberate export decision, not a formality: everything else stays free to change.'
  ),
  'rsm-10-collections': lab(
    'Book Lab · Count with a HashMap',
    'Count the words ["go", "stop", "go"] in a HashMap and print go=2.',
    'use std::collections::HashMap;\nlet words = ["go", "stop", "go"];\n// Count the words, then print go=<count>.\n',
    'go=2',
    ['`entry(word).or_insert(0)` returns a mutable slot.', 'Increment through the mutable reference with `*`.'],
    'use std::collections::HashMap;\nlet words = ["go", "stop", "go"];\nlet mut counts = HashMap::new();\nfor word in words {\n    *counts.entry(word).or_insert(0) += 1;\n}\nprintln!("go={}", counts["go"]);',
    'The entry API answers "give me the value for this key, inserting a default if it is absent" in one lookup. It is the idiomatic counting loop in Rust.'
  ),
  'rsm-11-iterators': lab(
    'Book Lab · Fuse a pipeline',
    'Sum the squares of 1 through 4 using map and sum. Print 30.',
    '// Build the pipeline and print the total.\n',
    '30',
    ['`(1..=4)` is an inclusive range iterator.', '`map(|n| n * n).sum::<i32>()` consumes the pipeline.'],
    'let total: i32 = (1..=4).map(|n| n * n).sum();\nprintln!("{}", total);',
    'Adapters such as `map` are lazy. Nothing runs until a consumer such as `sum` asks for values, which lets the compiler fuse the whole pipeline into one loop.'
  ),
  'rsm-12-closures': lab(
    'Book Lab · Capture a factor',
    'Capture factor = 3 in a closure, scale each value in [1, 2, 3], and print the vector [3, 6, 9].',
    'let factor = 3;\n// Build a closure that multiplies by factor, then print the scaled values.\n',
    '[3, 6, 9]',
    ['`let scale = |n: i32| n * factor;` borrows factor.', 'Use `{:?}` to print a Vec with brackets.'],
    'let factor = 3;\nlet scale = |n: i32| n * factor;\nlet values: Vec<i32> = vec![1, 2, 3].iter().map(|n| scale(*n)).collect();\nprintln!("{:?}", values);',
    'The closure captures `factor` by shared reference because it only reads it. The compiler infers the smallest capture that satisfies the body, then checks it against `Fn`, `FnMut`, or `FnOnce`.'
  ),
  'rsm-13-traits': lab(
    'Book Lab · Share a trait',
    'Define a trait Area with `fn area(&self) -> i32`, implement it for `Square { side: i32 }`, and print the area of side 4.',
    '// Define Area, implement it for Square, then print the area.\n',
    '16',
    ['The method takes `&self`.', '`self.side * self.side` is the area.'],
    'trait Area {\n    fn area(&self) -> i32;\n}\n\nstruct Square {\n    side: i32,\n}\n\nimpl Area for Square {\n    fn area(&self) -> i32 {\n        self.side * self.side\n    }\n}\n\nlet square = Square { side: 4 };\nprintln!("{}", square.area());',
    'A trait names behaviour, and an impl supplies it. The caller depends on the capability (`Area`), not on the concrete type, which is the seam that makes code testable and extensible.'
  ),
  'rsm-14-generics': lab(
    'Book Lab · Write a generic largest',
    'Write `fn largest<T: PartialOrd + Copy>(values: &[T]) -> T` and print the largest of [4, 9, 2].',
    '// Define largest, then print largest(&[4, 9, 2]).\n',
    '9',
    ['Start with `values[0]`, then compare each remaining value.', 'The bounds allow `>` and copying values out of the slice.'],
    'fn largest<T: PartialOrd + Copy>(values: &[T]) -> T {\n    let mut best = values[0];\n    for &value in values {\n        if value > best {\n            best = value;\n        }\n    }\n    best\n}\n\nprintln!("{}", largest(&[4, 9, 2]));',
    'Generic bounds describe exactly what the body needs. `PartialOrd + Copy` is the smallest contract that lets this function compare and return a value; asking for more would make it less reusable.'
  ),
  'rsm-15-lifetimes': lab(
    'Book Lab · Return a borrow',
    'Write `fn first_word<\'a>(text: &\'a str) -> &\'a str` and print the first word of "borrow the value".',
    '// Define first_word, then print its result.\n',
    'borrow',
    ['`split_whitespace().next()` returns an Option<&str>.', 'Use `unwrap_or("")` for the empty case.'],
    'fn first_word<\'a>(text: &\'a str) -> &\'a str {\n    text.split_whitespace().next().unwrap_or("")\n}\n\nlet sentence = "borrow the value";\nprintln!("{}", first_word(sentence));',
    'The lifetime parameter does not lengthen anything. It records that the returned reference is tied to the input, so the compiler can reject a caller that keeps the word longer than the sentence.'
  ),
  'rsm-16-errors': lab(
    'Book Lab · Match a Result',
    'Parse the text "42" as an i32 and match the Result: print the number on Ok, or "invalid" on Err.',
    'let text = "42";\n// Match text.parse::<i32>() and print the result.\n',
    '42',
    ['`parse` returns `Result<i32, ParseIntError>`.', 'Use `Ok(value)` and `Err(_)` arms.'],
    'let text = "42";\nmatch text.parse::<i32>() {\n    Ok(value) => println!("{}", value),\n    Err(_) => println!("invalid"),\n}',
    'A `Result` is an ordinary enum, so `match` is a complete error strategy. `unwrap` is a decision to panic; `match`, `?`, and `unwrap_or` are the other three decisions you should make deliberately.'
  ),
  'rsm-17-smart-pointers': lab(
    'Book Lab · Share with Rc',
    'Wrap "shared" in an Rc, clone the Rc, then print Rc::strong_count. The answer is 2.',
    'use std::rc::Rc;\n// Create an Rc, clone it, then print the strong count.\n',
    '2',
    ['`Rc::clone(&label)` increments the count.', '`Rc::strong_count(&label)` reads it.'],
    'use std::rc::Rc;\nlet label = Rc::new("shared");\nlet another = Rc::clone(&label);\nprintln!("{}", Rc::strong_count(&label));\nlet _ = another;',
    '`Rc` shares immutable ownership on one thread and drops the value when the last handle goes away. It is not atomic, so it cannot cross a thread boundary; that job belongs to `Arc`.'
  ),
  'rsm-18-testing': lab(
    'Book Lab · Make an assertion',
    'Write `fn add(a: i32, b: i32) -> i32`, assert that add(2, 2) is 4, then print "1 test passed".',
    '// Define add, assert one case, then print the result line.\n',
    '1 test passed',
    ['`assert_eq!(expected, actual)` panics on a mismatch.', 'A passing assertion prints nothing.'],
    'fn add(a: i32, b: i32) -> i32 {\n    a + b\n}\n\nassert_eq!(4, add(2, 2));\nprintln!("1 test passed");',
    'A test is a claim that can fail. If an assertion cannot fail, it is decoration; if it fails for the right reason, it is a specification you can refactor against.'
  ),
  'rsm-19-crates': lab(
    'Book Lab · Read a version',
    'Split "1.4.2" on dots and print major.minor as 1.4.',
    'let version = "1.4.2";\n// Split the version and print the first two parts joined by a dot.\n',
    '1.4',
    ['`split(\'.\')` yields string slices.', 'Collect them or use `next()` twice.'],
    'let version = "1.4.2";\nlet parts: Vec<&str> = version.split(\'.\').collect();\nprintln!("{}.{}", parts[0], parts[1]);',
    'A crate version is semver: major, minor, patch. Cargo uses the same three numbers to decide which dependency versions are compatible with your manifest.'
  ),
  'rsm-20-io': lab(
    'Book Lab · Count real lines',
    'Treat the text as file contents. Count the non-empty lines and print lines=2.',
    'let text = "one two\\n\\nthree\\n";\n// Count non-empty lines and print lines=<count>.\n',
    'lines=2',
    ['`lines()` splits on newlines.', 'Reject lines that are empty after `trim()`.'],
    'let text = "one two\\n\\nthree\\n";\nlet count = text.lines().filter(|line| !line.trim().is_empty()).count();\nprintln!("lines={}", count);',
    'File processing is line processing at scale. Strip, reject blanks, then shape the data; the source of the lines should not leak into the rules that interpret them.'
  ),
  'rsm-21-cli': lab(
    'Book Lab · Read a flag',
    'Given args = ["--name", "Ada", "--verbose"], read the value after --name and print name=Ada verbose=true.',
    'let args = ["--name", "Ada", "--verbose"];\n// Read the flag and its value, then print the summary.\n',
    'name=Ada verbose=true',
    ['Walk the arguments with an index.', 'The value after --name is args[i + 1].'],
    'let args = ["--name", "Ada", "--verbose"];\nlet mut name = "world";\nlet mut verbose = false;\nlet mut index = 0;\nwhile index < args.len() {\n    match args[index] {\n        "--name" => {\n            if let Some(value) = args.get(index + 1) {\n                name = value;\n                index += 1;\n            }\n        }\n        "--verbose" => verbose = true,\n        _ => {}\n    }\n    index += 1;\n}\nprintln!("name={} verbose={}", name, verbose);',
    'Parse the command line once at the edge and pass ordinary typed values inward. The core of the program should not know that `ARGV` exists.'
  ),
  'rsm-22-threads': lab(
    'Book Lab · Scoped threads',
    'Use scoped threads to sum the two halves of [1, 2, 3, 4], then print the total 10.',
    'let values = vec![1, 2, 3, 4];\n// Split the slice, sum each half in a thread, then print the total.\n',
    '10',
    ['`values.split_at(values.len() / 2)` gives two slices.', '`std::thread::scope` lets threads borrow the slices.'],
    'let values = vec![1, 2, 3, 4];\nlet mid = values.len() / 2;\nlet (left, right) = values.split_at(mid);\nlet total = std::thread::scope(|scope| {\n    let a = scope.spawn(|| left.iter().sum::<i32>());\n    let b = scope.spawn(|| right.iter().sum::<i32>());\n    a.join().unwrap() + b.join().unwrap()\n});\nprintln!("{}", total);',
    'Scoped threads may borrow data because the scope guarantees every thread is joined before it returns. That removes the `Arc` boilerplate for fork-join work without weakening the safety guarantee.'
  ),
  'rsm-23-send-sync': lab(
    'Book Lab · Share a counter',
    'Share a Mutex<i32> behind an Arc, increment it in two scoped threads, and print 2.',
    'use std::sync::{Arc, Mutex};\n// Share the counter, increment it twice, then print it.\n',
    '2',
    ['`Arc::clone(&counter)` is the handle each thread owns.', 'Lock, then increment through the guard.'],
    'use std::sync::{Arc, Mutex};\nlet counter = Arc::new(Mutex::new(0));\nstd::thread::scope(|scope| {\n    for _ in 0..2 {\n        let counter = Arc::clone(&counter);\n        scope.spawn(move || {\n            *counter.lock().unwrap() += 1;\n        });\n    }\n});\nprintln!("{}", *counter.lock().unwrap());',
    '`Arc` supplies shared ownership across threads; `Mutex` supplies exclusive access to the value. Together they turn a data race into a lock, and the type system makes the pairing mandatory.'
  ),
  'rsm-24-async': lab(
    'Book Lab · Model a retry policy',
    'A retry starts at 100 ms and doubles. Sum the first three delays and print 700. This is the policy an async retry loop would await.',
    '// Compute 100 + 200 + 400 without sleep.\n',
    '700',
    ['Keep a delay and a total.', 'Double the delay after each step.'],
    'let mut delay = 100;\nlet mut total = 0;\nfor _ in 0..3 {\n    total += delay;\n    delay *= 2;\n}\nprintln!("{}", total);',
    'Async changes how you wait, not what the policy is. Keeping the backoff calculation pure makes it testable without a runtime, a timer, or a network.'
  ),
  'rsm-25-macros': lab(
    'Book Lab · Write a macro',
    'Define `macro_rules! square` so `square!(7)` expands to 7 * 7, then print the result.',
    '// Define square!, then print square!(7).\n',
    '49',
    ['A macro arm is `($value:expr) => { ... };`.', 'Wrap the expansion in braces so it behaves as one expression.'],
    'macro_rules! square {\n    ($value:expr) => {\n        $value * $value\n    };\n}\nprintln!("{}", square!(7));',
    'A declarative macro matches tokens and expands to code before type checking. `expr` fragments arrive as a single syntax tree, which prevents `square!(1 + 2)` from splitting at the plus.'
  ),
  'rsm-26-unsafe': lab(
    'Book Lab · One justified unsafe block',
    'Create the value 5, take a raw pointer to it, and read through the pointer inside one unsafe block. Print 5.',
    'let value = 5;\n// Take a raw pointer, then read it inside unsafe.\n',
    '5',
    ['`&value as *const i32` creates the pointer.', 'Dereferencing a raw pointer requires `unsafe`.'],
    'let value = 5;\nlet pointer = &value as *const i32;\nunsafe {\n    println!("{}", *pointer);\n}',
    '`unsafe` does not turn off the borrow checker; it grants five specific powers, including dereferencing raw pointers. The safety argument is yours to write down: here the pointer points at a live local.'
  ),
  'rsm-27-performance': lab(
    'Book Lab · Two pointers',
    'In the sorted list [2, 7, 11, 15], find two positions that sum to 9. Print "0 1".',
    'let numbers = [2, 7, 11, 15];\nlet target = 9;\n// Walk from both ends and print the two indices.\n',
    '0 1',
    ['Start left at 0 and right at len - 1.', 'If the sum is too small, move left; if too large, move right.'],
    'let numbers = [2, 7, 11, 15];\nlet target = 9;\nlet (mut left, mut right) = (0, numbers.len() - 1);\nwhile left < right {\n    let sum = numbers[left] + numbers[right];\n    if sum == target {\n        println!("{} {}", left, right);\n        break;\n    }\n    if sum < target {\n        left += 1;\n    } else {\n        right -= 1;\n    }\n}',
    'The two-pointer scan is O(n) because each step removes one candidate permanently. The sorted order is the invariant that makes the removal safe.'
  ),
  'rsm-28-architecture': lab(
    'Book Lab · A newtype',
    'Define `struct Meters(i32)` with `fn to_feet(&self) -> i32` returning metres * 3. Print the feet for 2 metres. The answer is 6.',
    '// Define Meters with to_feet, then print the result for 2.\n',
    '6',
    ['A tuple struct is constructed as `Meters(2)`.', 'Read the field with `self.0`.'],
    'struct Meters(i32);\n\nimpl Meters {\n    fn to_feet(&self) -> i32 {\n        self.0 * 3\n    }\n}\n\nlet distance = Meters(2);\nprintln!("{}", distance.to_feet());',
    'A newtype costs nothing at runtime and prevents unit mix-ups at compile time. `Meters(2)` and `Feet(6)` are different types even though both wrap an i32.'
  ),
  'rsm-29-capstone-parser': lab(
    'Book Lab · Sum the tokens',
    'Split "12 + 30" into tokens, keep the integers, and sum them. Print 42.',
    'let expression = "12 + 30";\n// Split, parse the numbers, and print the sum.\n',
    '42',
    ['`filter_map` keeps only successful parses.', '`sum::<i32>()` consumes the iterator.'],
    'let expression = "12 + 30";\nlet total: i32 = expression\n    .split_whitespace()\n    .filter_map(|token| token.parse::<i32>().ok())\n    .sum();\nprintln!("{}", total);',
    'A tokenizer turns text into a stream of meaningful pieces. Once the pieces are typed, the evaluator no longer has to think about whitespace or characters.'
  ),
  'rsm-30-capstone-tool': lab(
    'Book Lab · Top word',
    'Count the words in "the cat the dog the" and print the most frequent word as the:3.',
    'use std::collections::HashMap;\nlet text = "the cat the dog the";\n// Count the words and print the most frequent one as word:count.\n',
    'the:3',
    ['Count with the entry API.', 'Iterate the map to find the largest count.'],
    'use std::collections::HashMap;\nlet text = "the cat the dog the";\nlet mut counts = HashMap::new();\nfor word in text.split_whitespace() {\n    *counts.entry(word).or_insert(0) += 1;\n}\nlet mut best = ("", 0);\nfor (word, count) in counts {\n    if count > best.1 {\n        best = (word, count);\n    }\n}\nprintln!("{}:{}", best.0, best.1);',
    'A useful CLI is a pipeline: input, normalize, aggregate, order, print. Every stage is a pure function you can test without a terminal, which is exactly how the capstone is structured.'
  )
};
