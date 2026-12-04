import { p, rust, broken, note, quiz, retrieval, drill, mission, bookMap, checkpoint, file, shell } from './shared.js';

export const tutorials = [
  {
    id: 'rsm-26-unsafe',
    title: 'Mission 26 · Unsafe code and the safety argument',
    summary: 'Use the five unsafe powers deliberately, write the invariant down, and keep every unsafe block small enough for one person to audit.',
    level: 'advanced',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Unsafe', 'FFI', 'Soundness'],
    objectives: [
      'Name the five powers that unsafe unlocks, and name what it does not change.',
      'Explain undefined behavior and write a safety comment that justifies one block.',
      'Decide when a safe abstraction is worth building and when unsafe is the wrong tool.'
    ],
    sections: [
      p('Safe Rust is not a language with the sharp edges filed off. It is a language where every sharp edge has a proof attached. `unsafe` is how you write the proof yourself: it says "the compiler cannot check this, so I checked it, and here is the argument." The keyword is a promise, not a permission slip, and the compiler will hold you to the consequences without checking the reasoning.'),
      rust(String.raw`fn main() {
    let value = 5;
    let pointer = &value as *const i32;
    // SAFETY: pointer comes from a live local, is aligned, and is in bounds.
    let read = unsafe { *pointer };
    println!("{read}");
}`, 'A raw pointer carries no lifetime or aliasing guarantee. Reading through it is one of the operations that requires an unsafe block.'),
      p('Unsafe unlocks exactly five powers. You can dereference a raw pointer. You can call an unsafe function or method. You can read or write a mutable static. You can implement an unsafe trait. You can access the fields of a union. Everything else stays checked: ownership, borrows, moves, and type safety still apply inside the block. That is why a small unsafe block inside a large safe function is meaningful; the block is a seam, not a second language.'),
      note('Under the hood', 'A raw pointer is just an address. It can be null, dangling, misaligned, or aliased with a mutable reference, and the compiler will not warn you. `&T` and `&mut T` carry extra guarantees, which is why turning a reference into a pointer with `as` is safe but turning a pointer back into a reference is not. Creating the reference is where the invariant is checked, and that check is yours.', 'note'),
      broken(String.raw`fn main() {
    let value = 5;
    let pointer = &value as *const i32;
    println!("{}", *pointer);
}`, 'error[E0133]: dereference of raw pointer is unsafe and requires unsafe function or block. The compiler is not being pedantic: it has no way to know the address is still valid.'),
      p('A safety comment is not decoration. It states the invariant, the evidence, and the scope. For a dereference: "the pointer was produced from this live local, the local is not moved for the rest of the block, and the pointer is aligned." If you cannot write that sentence without hedging, the unsafe block is not ready.'),
      rust(String.raw`fn get_or_zero(values: &[i32], index: usize) -> i32 {
    if index < values.len() {
        // SAFETY: index is in bounds, so the unchecked read is valid.
        unsafe { *values.get_unchecked(index) }
    } else {
        0
    }
}

fn main() {
    let values = [10, 20, 30];
    println!("{} {}", get_or_zero(&values, 1), get_or_zero(&values, 9));
}`, 'The unsafe block is two tokens wide. The bounds check carries the proof; the unchecked read is an optimization hidden behind a safe signature.'),
      p('The dangerous operations are the ones that produce undefined behavior rather than a wrong answer: reading uninitialized memory, creating two mutable references to the same value, using a pointer after its allocation is freed, reading a `bool` that is not 0 or 1, or calling `transmute` between types with different validity rules. `MaybeUninit<T>` exists so you can hold uninitialized storage safely and call `assume_init` only once the value is fully initialized. Padding bytes may stay uninitialized; every byte that belongs to the value may not. `transmute` checks sizes, not validity, which is exactly the trap.\n\nFor C interop, `extern "C"` describes the calling convention and `#[repr(C)]` fixes a struct layout. The attribute spelling for exported symbols changed in the 2024 edition, so prefer the form your compiler suggests and keep the boundary in one module. Run Miri and sanitizers on unsafe-heavy code. Miri is a nightly component, so install it once with `rustup +nightly component add miri` and run `cargo +nightly miri test`; it catches aliasing and uninitialized reads that ordinary tests miss.'),
      rust(String.raw`unsafe extern "C" {
    fn abs(input: i32) -> i32;
}

fn main() {
    let value = -7;
    // SAFETY: -7 is not i32::MIN, so the C abs result is representable in an i32.
    let magnitude = unsafe { abs(value) };
    println!("{magnitude}");
}`, 'An extern block declares a function implemented outside Rust. Writing the declaration is safe; calling it is unsafe because the compiler cannot check the foreign contract. On a normal desktop toolchain this prints 7. The safety comment must exclude `i32::MIN`, where C `abs` cannot represent the result; a production wrapper uses `checked_abs` or rejects that input.', { label: 'FFI' }),
      note('From another language', 'If you come from C or C++, unsafe Rust will feel familiar but stricter: the optimizer assumes the same aliasing rules as safe Rust, so a violation is undefined behavior even when the machine happens to do what you wanted. If you come from JavaScript, Python, or Ruby, the useful translation is that unsafe is not "turn off the runtime checks"; it is a manual proof obligation in a language that otherwise has none.', 'note'),
      quiz('Which operation requires an unsafe block?', ['Calling a function that takes &mut T', 'Dereferencing a raw pointer', 'Cloning a String', 'Indexing a slice in bounds'], 1, 'Raw pointer dereference is one of the five unsafe powers. Ordinary borrows, clones, and checked indexing stay safe.'),
      quiz('A safe function wraps an unsafe block. When is the wrapper sound?', ['When the block compiles', 'When every safe call upholds the block\'s invariants', 'When the function is marked pub', 'When tests pass on one platform'], 1, 'Soundness is a claim about all safe callers, not about the calls you happened to test.'),
      retrieval('Explain the difference between `unsafe` and undefined behavior, and describe what a safety comment must contain.', '`unsafe` is a compile-time permission to perform one of five operations the compiler cannot verify. Undefined behavior is a runtime property of a program whose invariants were violated; it can appear to work and still be wrong. A safety comment states the invariant, the evidence that it holds, and the scope in which it holds.', 'Separate the permission from the property. One is syntax; the other is a claim about every execution.'),
      drill([
        'Write a safety comment for the raw-pointer read, then delete one clause and explain which invariant is now unproven.',
        'Wrap a checked slice access around `get_unchecked` and prove the wrapper is sound for every `usize`.',
        'Install Miri with `rustup +nightly component add miri`, then run `cargo +nightly miri test` on a tiny program with one unsafe block and read the first diagnostic.'
      ]),
      mission([
        'Minutes 0–10: run the raw-pointer example and the safe wrapper, then change the index to force the safe branch.',
        'Minutes 10–25: write the five unsafe powers from memory, then check them against the lesson and the Reference.',
        'Minutes 25–40: take the broken dereference, add the smallest possible unsafe block, and write the safety comment before compiling.',
        'Minutes 40–65: solve `rsm-unchecked-read`, then rewrite it with checked indexing and compare the two signatures.',
        'Minutes 65–80: write a three-sentence rule for when you will allow unsafe in your own code, and one case where you will refuse.'
      ]),
      bookMap('the Advanced Features chapter, section "Unsafe Rust", and the Rustonomicon')
    ],
    checkpoint: checkpoint(
      'Create the value 5, take a raw pointer to it, read through the pointer inside one unsafe block, and print the value.',
      'let value = 5;\n// Take a raw pointer, then read it inside unsafe.\n',
      '5',
      ['`&value as *const i32` creates a raw pointer.', 'Dereferencing it requires an unsafe block.'],
      'let value = 5;\nlet pointer = &value as *const i32;\n// SAFETY: the pointer comes from a live local and stays in bounds.\nlet read = unsafe { *pointer };\nprintln!("{}", read);'
    ),
    problem: 'rsm-unchecked-read'
  },
  {
    id: 'rsm-27-performance',
    title: 'Mission 27 · Performance you can measure',
    summary: 'Replace guesses with measurements, then remove allocations and cache misses in the order that actually matters.',
    level: 'advanced',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Performance', 'Profiling', 'Allocations'],
    objectives: [
      'Choose the right measurement before changing code.',
      'Find the allocations and ownership transfers in a hot path.',
      'Explain why an algorithmic improvement beats a micro-optimization.'
    ],
    sections: [
      p('Performance work has one rule that survives every language: measure before you change anything. The second rule is that the biggest wins are usually boring. A quadratic scan replaced by a hash map, a `clone()` removed from a loop, or a `Vec` given a capacity will beat a hand-unrolled arithmetic trick every time, and you will be able to prove it with a number instead of a feeling.'),
      rust(String.raw`fn main() {
    let mut squares = Vec::with_capacity(5);
    for number in 1..=5 {
        squares.push(number * number);
    }
    println!("{:?}", squares);
}`, '`with_capacity` reserves at least the storage the loop will need, so the vector never reallocates while growing.'),
      p('Debug and release are different compilers for practical purposes. Debug builds keep overflow checks and skip most optimization, so a benchmark run with `cargo run` measures the debugging experience, not your program. Build with `cargo run --release` and keep `debug_assert!` for the checks you want in development. If a release build is slower than expected, check for accidental `clone()` calls, per-iteration allocation, and dynamic dispatch in the inner loop before reaching for compiler flags.'),
      note('Under the hood', 'A `String` is a pointer, a length, and a capacity on the stack, pointing at bytes on the heap. A `&str` is just a pointer and a length. `Vec<T>` grows by reallocating and copying, usually doubling, which is why reserving capacity turns an amortized cost into no cost. Bounds checks are often eliminated when the optimizer can prove the index is in range, but not always; `get_unchecked` removes the check only when you can prove the same thing yourself.', 'note'),
      rust(String.raw`fn main() {
    let values = vec![1, 2, 3, 4, 5];
    let mut total = 0;
    for value in &values {
        total += value;
    }
    let fused: i32 = values.iter().sum();
    println!("{} {}", total, fused);
}`, 'The iterator version is not slower by construction. Adapters compile down to the same loop, and the `sum` consumer lets the optimizer see the whole traversal.'),
      broken(String.raw`fn first_word(text: &str) -> String {
    text.split_whitespace().next().unwrap_or("")
}

fn main() {
    println!("{}", first_word("borrow the value"));
}`, 'error[E0308]: mismatched types: expected String, found &str. The suggested `.to_string()` fixes the compile error and adds an allocation; returning `&str` avoids it entirely.'),
      p('That error is a performance decision disguised as a type error. A function that returns `&str` borrows from its input and allocates nothing. A function that returns `String` owns new memory and must copy. Choose by asking who needs to outlive whom, not by reaching for `.to_string()` because the compiler suggested it. The same question applies to `&[T]` versus `Vec<T>` parameters: accept the borrow unless you need to store or return the collection.\n\nData layout is the next lever. A `Vec<Point>` stores each point contiguously, which is excellent when you process points one at a time. Parallel arrays, or a struct of arrays, can be faster when a loop touches only one field across thousands of items, because it reads fewer cache lines. Measure both on your real data; the answer depends on the access pattern, not on a slogan.\n\nFor serious measurement, use a benchmark harness such as Criterion, run in release mode, and wrap inputs in `std::hint::black_box` so the optimizer cannot delete the work. On Linux, `perf` shows where cycles go; on macOS, Instruments does the same job. A profile tells you which function to fix. A micro-benchmark tells you whether the fix worked. Neither replaces an algorithmic argument.'),
      note('From another language', 'JavaScript and Ruby hide allocation behind a garbage collector, so a hot loop that builds a new array every iteration is easy to miss. Go makes escape analysis visible in compiler output. Rust makes ownership visible in the source, which is an advantage: when you see `clone()`, `to_string()`, or `collect()`, you are looking at a decision with a cost.', 'note'),
      quiz('Which command gives a meaningful performance measurement?', ['cargo run', 'cargo test', 'cargo run --release', 'cargo check'], 2, 'Debug builds skip optimization and keep extra checks. Release builds are the only useful baseline for speed.'),
      quiz('A function only reads a string and returns a slice of it. What is the best signature?', ['fn first(text: String) -> String', 'fn first(text: &str) -> &str', 'fn first(text: &String) -> String', 'fn first(text: Vec<u8>) -> Vec<u8>'], 1, 'Borrow the input and return a borrow tied to it. No allocation and no ownership transfer.'),
      retrieval('A loop calls `clone()` on a large String once per iteration. Explain why that can dominate the runtime, and name two ways to remove the cost.', 'Each clone allocates a new buffer and copies every byte, so the loop becomes quadratic in the size of the string times the number of iterations. Borrow the string as `&str` when the callee only reads it, or move the value once and reuse a single output buffer with `clear` and `push_str` instead of allocating fresh strings.', 'Count the allocations per iteration, then ask who really needs to own the bytes.'),
      drill([
        'Run the capacity example with and without `with_capacity`, and print `capacity()` after each push to see the growth pattern.',
        'Change `first_word` to return `&str`, then call it from a scope that outlives the sentence and read the lifetime error.',
        'Write a Criterion benchmark for a function that sums a million integers, and confirm the optimizer did not remove the work.'
      ]),
      mission([
        'Minutes 0–10: run the capacity and iterator examples, then rebuild them with `--release`.',
        'Minutes 10–25: explain the difference between `String`, `&str`, `Vec<T>`, and `&[T]` in terms of who owns the buffer.',
        'Minutes 25–40: repair the `first_word` error twice, once with `.to_string()` and once with a borrowed return type, and compare the tradeoff.',
        'Minutes 40–65: solve `rsm-pair-sum` and argue why the two-pointer scan is O(n) rather than O(n²).',
        'Minutes 65–80: write down one measurement you would take before optimizing your own project, including the command and the metric.'
      ]),
      bookMap('the Advanced Features chapter and the std docs')
    ],
    checkpoint: checkpoint(
      'In the sorted list [2, 7, 11, 15], find two indices that sum to 9 and print "0 1".',
      'let numbers = [2, 7, 11, 15];\nlet target = 9;\n// Walk from both ends and print the two indices.\n',
      '0 1',
      ['Start left at 0 and right at len - 1.', 'If the sum is too small, move left; if too large, move right.'],
      'let numbers = [2, 7, 11, 15];\nlet target = 9;\nlet (mut left, mut right) = (0, numbers.len() - 1);\nwhile left < right {\n    let sum = numbers[left] + numbers[right];\n    if sum == target {\n        println!("{} {}", left, right);\n        break;\n    }\n    if sum < target {\n        left += 1;\n    } else {\n        right -= 1;\n    }\n}'
    ),
    problem: 'rsm-pair-sum'
  },
  {
    id: 'rsm-28-architecture',
    title: 'Mission 28 · Architecture: make illegal states unrepresentable',
    summary: 'Use newtypes, constructors, and type-state to move correctness out of comments and into the compiler.',
    level: 'advanced',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Architecture', 'Newtypes', 'API design'],
    objectives: [
      'Replace a primitive with a newtype that documents its unit and invariants.',
      'Parse untrusted input once at the boundary and pass only valid domain values inward.',
      'Choose between an enum and a trait object for a closed or open set of cases.'
    ],
    sections: [
      p('Every large program contains a second, informal type system in its comments: "this integer is metres", "this string is already validated", "this user is authenticated". The architecture mission is about deleting that second system. Rust lets you express those facts as types, and a fact expressed as a type cannot be forgotten at the call site.'),
      rust(String.raw`struct Meters(i32);

impl Meters {
    fn to_feet(&self) -> i32 {
        // Deliberately simplified for the exercise: 1 metre = 3 feet.
        self.0 * 3
    }
}

fn main() {
    let distance = Meters(2);
    println!("{}", distance.to_feet());
}`, 'The tuple field is private outside this module. A caller can construct `Meters` only through the API you expose, so an invariant can be enforced at construction.'),
      p('A newtype is the smallest architectural tool: one field, no runtime cost, a distinct type. It prevents the classic bug where metres and feet are both `i32` and a function receives the wrong one. It also gives you a place to hang a constructor, a parser, and a method, which is where validation belongs. When the invariant is real, keep the field private and expose `fn new(value: i32) -> Result<Self, Error>` or a narrower constructor. When it is not real, a bare integer is honest.\n\nParse, do not validate. A function that takes a raw string and checks it on every use spreads the same rule across the codebase. A function that takes a `Port` or an `Email` has one place where the rule lives. The boundary reads bytes, parses them into domain types, and reports a useful error. Everything inside the boundary can assume the invariant holds, which is what makes the rest of the code simple rather than suspicious.'),
      broken(String.raw`struct Meters(i32);
struct Feet(i32);

fn main() {
    let distance = Meters(2);
    let height: Feet = distance;
    println!("{}", height.0);
}`, 'error[E0308]: mismatched types: expected `Feet`, found `Meters`. With bare integers this program would compile and quietly mix units.'),
      rust(String.raw`use std::marker::PhantomData;

struct Closed;
struct Open;

struct Door<State> {
    state: PhantomData<State>,
}

impl Door<Closed> {
    fn new() -> Self {
        Door { state: PhantomData }
    }

    fn open(self) -> Door<Open> {
        Door { state: PhantomData }
    }
}

impl Door<Open> {
    fn close(self) -> Door<Closed> {
        Door { state: PhantomData }
    }
}

fn main() {
    let door = Door::new();
    let door = door.open();
    let door = door.close();
    let _ = door;
    println!("door cycled");
}`, 'The type-state pattern encodes a state machine in the type parameter. Calling `close` on a closed door is a compile error, not a runtime check.'),
      p('The type-state pattern is the same idea applied to behaviour: `Door<Closed>` has an `open` method, `Door<Open>` has a `close` method, and the value changes type as it moves. It costs nothing at runtime and makes an invalid sequence unrepresentable. Use it for protocols, builders, and connection lifecycles where the order matters. Do not use it for a state that arrives from the network at runtime; that state must be a value you can match on, because the type is fixed at compile time.'),
      note('Under the hood', 'A newtype adds no heap allocation and, with `#[repr(transparent)]`, is guaranteed the same layout as its field. A `PhantomData` field occupies zero bytes. The compiler erases both before code generation. The type-state parameter exists only in the type checker, so the runtime representation of `Door<Open>` and `Door<Closed>` is identical. That is why the pattern is free and why it cannot make a runtime decision for you.', 'note'),
      p('For a closed set of cases, prefer an enum: the compiler checks that every match is exhaustive, and adding a variant points you at every place that must change. For an open set that downstream crates may extend, prefer a trait object. Enums are usually faster and easier to debug; trait objects are usually more extensible. The question is who owns the list of cases, not which syntax looks more advanced.\n\nErrors deserve the same treatment. Define a domain error at the boundary, convert infrastructure errors into it with `From`, and render a user-facing message at the edge. Do not let a database error type leak into your business rules, and do not return `String` from every function just because it is easy. An error type is part of the API contract, exactly like a parameter type.'),
      note('From another language', 'TypeScript developers will recognise branded types and discriminated unions. Python and Ruby developers have type hints and runtime checks, but the checks live at the edges rather than in the compiler. Go has named types with a similar newtype effect. Rust\'s advantage is that the invariant survives refactoring: if a function signature says `Meters`, no amount of renaming turns it into feet.', 'note'),
      quiz('What does a newtype buy you over a bare i32?', ['Less memory', 'A distinct type that cannot be mixed with other integers accidentally', 'Automatic serialization', 'Faster arithmetic'], 1, 'The layout is the same; the benefit is type-level separation and a place to enforce invariants.'),
      quiz('When is a trait object usually the better choice than an enum?', ['When the set of cases is closed and known', 'When downstream code must add new implementations', 'When you need exhaustive matching', 'When the type must be Copy'], 1, 'Trait objects support open extension. Enums support closed, exhaustively checked sets.'),
      retrieval('Explain "parse, don\'t validate" with a concrete boundary and a concrete domain type.', 'At the boundary, read the raw representation once, check every rule, and construct a domain type whose private fields guarantee the rule. Inside the program, functions accept that type and never re-check the raw form. For example, parse a string into a `Port` only when it is 1 through 65535; every later function takes `Port` and cannot receive 70000.', 'Name the raw input, the checked constructor, and the type that carries the proof.'),
      drill([
        'Add a private field and a fallible constructor to `Meters`, then try to construct an invalid value from another module.',
        'Extend the type-state example with a `Locked` state and predict which method call stops compiling.',
        'Rewrite a function that takes `(String, String)` as `(Email, DisplayName)` and list the errors the compiler now catches.'
      ]),
      mission([
        'Minutes 0–10: run the newtype and type-state examples and change one type parameter by hand.',
        'Minutes 10–25: write the invariants for a value in your own project as comments, then turn two of them into types.',
        'Minutes 25–40: reproduce the `Meters`/`Feet` error and explain why bare integers would have hidden it.',
        'Minutes 40–65: solve `rsm-order-total` by parsing each line into an `Order` before computing anything.',
        'Minutes 65–80: sketch the module boundary for a small feature: public constructor, private fields, domain error, and one dependency direction.'
      ]),
      bookMap('the Advanced Features chapter and the API guidelines')
    ],
    checkpoint: checkpoint(
      'Define `struct Meters(i32)` with `fn to_feet(&self) -> i32` returning metres * 3. Print the feet for 2 metres.',
      '// Define Meters with to_feet, then print the result for 2.\n',
      '6',
      ['A tuple struct is constructed as `Meters(2)`.', 'Read the field with `self.0`.'],
      'struct Meters(i32);\n\nimpl Meters {\n    fn to_feet(&self) -> i32 {\n        self.0 * 3\n    }\n}\n\nlet distance = Meters(2);\nprintln!("{}", distance.to_feet());'
    ),
    problem: 'rsm-order-total'
  },
  {
    id: 'rsm-29-capstone-parser',
    title: 'Mission 29 · Capstone I: a recursive-descent expression parser',
    summary: 'Turn text into a typed syntax tree one precedence level at a time, then prove the parser with cases that would break a regex.',
    level: 'advanced',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Capstone', 'Parser', 'Recursion'],
    objectives: [
      'Separate tokenizing from parsing and explain why the split helps.',
      'Write one function per precedence level and trace the recursive call stack.',
      'Return a useful parse error instead of panicking on malformed input.'
    ],
    sections: [
      p('A parser is the smallest program that turns text into meaning. It is also the best capstone for this course, because it needs almost every idea you have practiced: enums for tokens, recursion for nesting, `Result` for failure, slices for input, and tests for confidence. By the end of the mission you will have a program that evaluates `(3 + 4) * 2` correctly and rejects `(3 + 4` with a message instead of a crash.\n\nThe grammar has three levels. An expression is a sequence of terms joined by `+` or `-`. A term is a sequence of factors joined by `*` or `/`. A factor is either a number or a parenthesized expression. Writing the grammar as levels is not red tape: each level is a function, and the shape of the calls encodes precedence. Multiplication binds tighter because `term` calls `factor` before `expression` ever sees the result.'),
      rust(String.raw`#[derive(Debug)]
enum Token {
    Number(i32),
    Plus,
    Minus,
    Star,
    Slash,
    Open,
    Close,
}

fn tokenize(input: &str) -> Vec<Token> {
    let mut tokens = Vec::new();
    let mut digits = String::new();
    for character in input.chars() {
        if character.is_ascii_digit() {
            digits.push(character);
            continue;
        }
        if !digits.is_empty() {
            tokens.push(Token::Number(digits.parse().unwrap()));
            digits.clear();
        }
        match character {
            '+' => tokens.push(Token::Plus),
            '-' => tokens.push(Token::Minus),
            '*' => tokens.push(Token::Star),
            '/' => tokens.push(Token::Slash),
            '(' => tokens.push(Token::Open),
            ')' => tokens.push(Token::Close),
            ' ' => {}
            _ => {}
        }
    }
    if !digits.is_empty() {
        tokens.push(Token::Number(digits.parse().unwrap()));
    }
    tokens
}

fn main() {
    println!("{:?}", tokenize("(3 + 4) * 2"));
}`, 'A tokenizer groups characters into meaningful units. It knows nothing about precedence, which is what keeps it small.'),
      p('The parser below works directly on characters instead of tokens, which keeps the capstone compact. The important structure is the same: `position` is the cursor, `peek` looks without consuming, `expression` and `term` loop over their operators, and `factor` handles the recursive case. Every function returns `Result<i32, String>` so a malformed expression travels back to the caller instead of panicking.'),
      rust(String.raw`struct Parser {
    tokens: Vec<char>,
    position: usize,
}

impl Parser {
    fn new(input: &str) -> Self {
        Parser { tokens: input.chars().collect(), position: 0 }
    }

    fn peek(&self) -> Option<char> {
        self.tokens.get(self.position).copied()
    }

    fn skip_spaces(&mut self) {
        while self.peek() == Some(' ') {
            self.position += 1;
        }
    }

    fn expression(&mut self) -> Result<i32, String> {
        let mut value = self.term()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('+') => {
                    self.position += 1;
                    value += self.term()?;
                }
                Some('-') => {
                    self.position += 1;
                    value -= self.term()?;
                }
                _ => return Ok(value),
            }
        }
    }

    fn term(&mut self) -> Result<i32, String> {
        let mut value = self.factor()?;
        loop {
            self.skip_spaces();
            match self.peek() {
                Some('*') => {
                    self.position += 1;
                    value *= self.factor()?;
                }
                Some('/') => {
                    self.position += 1;
                    let divisor = self.factor()?;
                    if divisor == 0 {
                        return Err(String::from("division by zero"));
                    }
                    value /= divisor;
                }
                _ => return Ok(value),
            }
        }
    }

    fn factor(&mut self) -> Result<i32, String> {
        self.skip_spaces();
        if self.peek() == Some('(') {
            self.position += 1;
            let value = self.expression()?;
            self.skip_spaces();
            if self.peek() != Some(')') {
                return Err(String::from("expected a closing parenthesis"));
            }
            self.position += 1;
            return Ok(value);
        }
        let start = self.position;
        let mut number = 0;
        let mut found = false;
        while let Some(character) = self.peek() {
            if let Some(digit) = character.to_digit(10) {
                number = number * 10 + digit as i32;
                self.position += 1;
                found = true;
            } else {
                break;
            }
        }
        if found {
            Ok(number)
        } else {
            Err(format!("expected a number at position {}", start))
        }
    }
}

fn evaluate(input: &str) -> Result<i32, String> {
    let mut parser = Parser::new(input);
    let value = parser.expression()?;
    parser.skip_spaces();
    if parser.position != parser.tokens.len() {
        return Err(format!("unexpected input at position {}", parser.position));
    }
    Ok(value)
}

fn main() {
    for expression in ["3 + 4 * 2", "(3 + 4) * 2", "10 / 2 - 3", "2 * (3 + (4 - 1))"] {
        match evaluate(expression) {
            Ok(value) => println!("{} = {}", expression, value),
            Err(error) => println!("{}: {}", expression, error),
        }
    }
}`, 'The whole parser is four functions and a cursor. `expression` handles the loosest operators, `term` the tighter ones, and `factor` the atoms and parentheses.'),
      p('Trace `(3 + 4) * 2` by hand. `expression` calls `term`; `term` calls `factor`; `factor` sees `(`, consumes it, and calls `expression` again. That inner `expression` parses `3 + 4`, returns 7, and the outer `factor` consumes the `)`. Control returns to the outer `term`, which sees `*`, consumes it, and calls `factor` for 2. The result is 14. The call stack is a picture of the grammar: each recursive descent into parentheses creates a new expression on top of the old one.'),
      broken(String.raw`struct Parser {
    position: usize,
}

impl Parser {
    fn advance(&self) {
        self.position += 1;
    }
}

fn main() {
    let mut parser = Parser { position: 0 };
    parser.advance();
}`, 'error[E0594]: cannot assign to `self.position`, which is behind a `&` reference. A cursor method must take `&mut self`; the parser is a state machine, not a value you read.'),
      note('Under the hood', 'Recursive descent uses the call stack as its nesting memory. A deeply nested expression can overflow the stack, which is why production parsers often impose a nesting limit or use an explicit stack. Left-associative operators are handled by looping inside one precedence level, not by recursing on the left, which keeps `1 - 2 - 3` equal to `-4` rather than attempting a left-recursive grammar that would never terminate.', 'note'),
      note('From another language', 'JavaScript developers may reach for `eval`, and Python developers for `ast.literal_eval`; both are the wrong tool for a language you are defining. Ruby\'s parser combinators and Go\'s hand-written parsers both follow the same precedence-level structure. If you have used a regular expression to validate arithmetic, you have already met the reason a grammar exists.', 'note'),
      p('Extend the parser in this order: unary minus, then variables resolved from a `HashMap`, then a `Token` enum for better errors, then a small AST so you can evaluate the same parse twice. Do not add features before the current tests pass. A parser is the kind of program where a passing test for `2 * (3 + (4 - 1))` is worth more than a page of design prose.'),
      quiz('Why does each precedence level get its own function?', ['It makes the file longer', 'The call order encodes which operators bind tighter', 'Rust requires one function per operator', 'It avoids using Result'], 1, '`expression` calls `term`, which calls `factor`; the nesting of calls is the precedence.'),
      quiz('What should `factor` do when it sees `(`?', ['Skip it and continue', 'Call expression, then require a closing parenthesis', 'Return an error immediately', 'Multiply the next number by zero'], 1, 'Parentheses recurse into the loosest level and then consume the closing token.'),
      retrieval('Explain recursive descent and trace the call stack for `(3 + 4) * 2`.', 'Recursive descent writes one function per grammar rule. `expression` calls `term`, which calls `factor`. A parenthesized factor calls `expression` again, so the inner `3 + 4` is evaluated on a deeper stack frame and returns 7. The outer `term` then applies `* 2` and returns 14.', 'Follow the cursor, not the characters. Name each function as it is entered.'),
      drill([
        'Add unary minus to `factor` and write one test that distinguishes `-3 + 4` from `-(3 + 4)`.',
        'Replace the `String` error with an enum carrying a position, then print a caret under the offending character.',
        'Add a `tests` module with cases for empty input, a missing parenthesis, division by zero, and nested parentheses.'
      ]),
      mission([
        'Minutes 0–10: run the tokenizer and read the token sequence for `(3 + 4) * 2`.',
        'Minutes 10–25: write the grammar for expression, term, and factor from memory, then compare it with the code.',
        'Minutes 25–45: trace the full parser on paper for `2 * (3 + (4 - 1))`, naming every function call.',
        'Minutes 45–70: solve `rsm-evaluate`, then add one test the judge does not include: a malformed expression.',
        'Minutes 70–80: extend the parser with unary minus or a variable lookup, and write down which function changed.'
      ]),
      bookMap('the chapters on enums, pattern matching, and error handling')
    ],
    checkpoint: checkpoint(
      'Split the expression "12 + 30" into tokens, keep the integers, and print their sum.',
      'let expression = "12 + 30";\n// Split, parse the numbers, and print the sum.\n',
      '42',
      ['`filter_map` keeps only successful parses.', '`sum::<i32>()` consumes the iterator.'],
      'let expression = "12 + 30";\nlet total: i32 = expression\n    .split_whitespace()\n    .filter_map(|token| token.parse::<i32>().ok())\n    .sum();\nprintln!("{}", total);'
    ),
    problem: 'rsm-evaluate'
  },
  {
    id: 'rsm-30-capstone-tool',
    title: 'Mission 30 · Capstone II: ship a real command-line tool',
    summary: 'Build a word-frequency tool from argument parsing to exit codes, then leave the course with a program you can run on your own files.',
    level: 'advanced',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Capstone', 'CLI', 'Project'],
    objectives: [
      'Structure a CLI as parse, read, normalize, aggregate, order, format, and exit.',
      'Keep every stage testable without a terminal, a file, or a network.',
      'Build a release binary and explain the exit codes it returns.'
    ],
    sections: [
      p('The last mission is a program you can actually use. It reads text from a file or standard input, counts words, and prints the most frequent ones. The point is not the word count; it is the shape. A small CLI is the cleanest place to practice the whole arc of Rust: owned versus borrowed data, `Result` at the boundary, collections, sorting, modules, tests, and a release build you can hand to someone else.'),
      rust(String.raw`use std::collections::HashMap;

fn top_words(text: &str) -> Vec<(String, i32)> {
    let mut counts: HashMap<String, i32> = HashMap::new();
    for word in text.split_whitespace() {
        let clean = word
            .trim_matches(|character: char| !character.is_alphanumeric())
            .to_lowercase();
        if !clean.is_empty() {
            *counts.entry(clean).or_insert(0) += 1;
        }
    }
    let mut rows: Vec<(String, i32)> = counts.into_iter().collect();
    rows.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));
    rows
}

fn main() {
    let text = "the cat and the dog";
    for (word, count) in top_words(text) {
        println!("{}:{}", word, count);
    }
}`, 'The aggregation stage is a pure function from text to ranked pairs. It can be tested with a string literal, with no file and no terminal.'),
      p('The pipeline has seven stages. Parse the arguments into a small options struct. Read the input from a path or stdin. Normalize each word. Aggregate with a `HashMap`. Order the entries. Format the report. Return an exit code. Each stage has one job, and only the first two touch the outside world. That separation is the whole architecture; it is not a framework.'),
      rust(String.raw`struct Options {
    path: Option<String>,
    top: usize,
    help: bool,
}

fn parse_args(args: &[String]) -> Result<Options, String> {
    let mut options = Options { path: None, top: 3, help: false };
    let mut index = 0;
    while index < args.len() {
        match args[index].as_str() {
            "--top" => {
                let value = args.get(index + 1).ok_or("--top needs a number")?;
                options.top = value.parse().map_err(|_| "--top needs a number")?;
                index += 1;
            }
            "--help" => options.help = true,
            other if other.starts_with("--") => {
                return Err(format!("unknown option: {}", other));
            }
            other => options.path = Some(other.to_string()),
        }
        index += 1;
    }
    Ok(options)
}

fn main() {
    let args = vec![String::from("--top"), String::from("2"), String::from("book.txt")];
    match parse_args(&args) {
        Ok(options) if options.help => println!("usage: wordcount [--top N] [FILE]"),
        Ok(options) => println!("top={} path={}", options.top, options.path.unwrap_or_default()),
        Err(error) => println!("{}", error),
    }
}`, 'Argument parsing is a pure function from `&[String]` to `Result<Options, String>`. The `main` function only decides what to print and which exit code to use.'),
      p('Here is the complete program. `read_input` owns the only I/O, `top_words` stays pure, and `main` is a thin shell that maps failures to exit codes. A missing file exits 1; a usage error exits 2; `--help` prints usage to stdout and exits 0; success exits 0. Those numbers let a shell script or CI job react without parsing English.'),
      rust(String.raw`use std::collections::HashMap;
use std::env;
use std::fs;
use std::io::{self, Read};
use std::process;

struct Options {
    path: Option<String>,
    top: usize,
    help: bool,
}

fn top_words(text: &str) -> Vec<(String, i32)> {
    let mut counts: HashMap<String, i32> = HashMap::new();
    for word in text.split_whitespace() {
        let clean = word
            .trim_matches(|character: char| !character.is_alphanumeric())
            .to_lowercase();
        if !clean.is_empty() {
            *counts.entry(clean).or_insert(0) += 1;
        }
    }
    let mut rows: Vec<(String, i32)> = counts.into_iter().collect();
    rows.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));
    rows
}

fn read_input(path: Option<&str>) -> Result<String, String> {
    match path {
        Some(path) => fs::read_to_string(path)
            .map_err(|error| format!("cannot read {}: {}", path, error)),
        None => {
            let mut buffer = String::new();
            io::stdin()
                .read_to_string(&mut buffer)
                .map_err(|error| format!("cannot read stdin: {}", error))?;
            Ok(buffer)
        }
    }
}

fn parse_args(args: &[String]) -> Result<Options, String> {
    let mut options = Options { path: None, top: 3, help: false };
    let mut index = 0;
    while index < args.len() {
        match args[index].as_str() {
            "--top" => {
                let value = args.get(index + 1).ok_or("--top needs a number")?;
                options.top = value.parse().map_err(|_| "--top needs a number")?;
                index += 1;
            }
            "--help" => options.help = true,
            other if other.starts_with("--") => {
                return Err(format!("unknown option: {}", other));
            }
            other => options.path = Some(other.to_string()),
        }
        index += 1;
    }
    Ok(options)
}

fn main() {
    let args: Vec<String> = env::args().skip(1).collect();
    let options = match parse_args(&args) {
        Ok(options) => options,
        Err(message) => {
            eprintln!("{}", message);
            process::exit(2);
        }
    };
    if options.help {
        println!("usage: wordcount [--top N] [FILE]");
        return;
    }
    let text = match read_input(options.path.as_deref()) {
        Ok(text) => text,
        Err(message) => {
            eprintln!("{}", message);
            process::exit(1);
        }
    };
    for (word, count) in top_words(&text).into_iter().take(options.top) {
        println!("{}:{}", word, count);
    }
}`, 'A complete tool in about eighty lines. Everything that can fail returns a message; everything that can be tested is a pure function.', { runnable: false, label: 'Complete program' }),
      broken(String.raw`use std::fs;

fn main() -> Result<(), String> {
    let text = fs::read_to_string("input.txt")?;
    println!("{}", text);
    Ok(())
}`, 'error[E0277]: `?` cannot convert the error to `String`; the trait `From<std::io::Error>` is not implemented for `String`. Return `Box<dyn Error>`, or map the I/O error to your own message explicitly.'),
      note('Under the hood', 'Every `println!` locks standard output, writes, and releases the lock. That is fine for a short report and wasteful for a million lines; wrap stdout in a `BufWriter` when the volume grows. Standard input is a byte stream, not text, so `read_to_string` can fail on invalid UTF-8. Exit codes are a contract with the shell: 0 means success, nonzero means failure, and the specific nonzero value is yours to define and document.', 'note'),
      note('From another language', 'Ruby and JavaScript make a five-line CLI feel free, because the runtime does the argument parsing and the file reading for you. Go\'s `flag` package is the closest structural analogue to the `parse_args` function here. Rust asks you to make the error paths explicit, which is more code up front and far less guesswork when the tool is used in a pipeline at 3 a.m.', 'note'),
      p('Test the stages, not the terminal. A test for `top_words` passes a literal string and checks the ranked pairs. A test for `parse_args` passes a vector of strings and checks the options or the error. A single integration test runs the binary with `--help` and asserts exit code 0. You do not need to simulate a keyboard to trust the program.'),
      quiz('Which exit code should a usage error return in this tool?', ['0', '1', '2', '255'], 2, 'The program reserves 2 for invalid arguments and 1 for runtime failures such as an unreadable file.'),
      quiz('Why should diagnostics go to standard error instead of standard output?', ['It is faster', 'So a pipeline can consume the report without the error text mixed in', 'Rust requires it', 'Standard output cannot print errors'], 1, 'Separating the data stream from the diagnostic stream makes the tool composable.'),
      retrieval('Describe the seven stages of the CLI and explain which ones need to be pure for the tool to be easy to test.', 'Parse arguments, read input, normalize words, aggregate counts, order results, format the report, and choose an exit code. Parsing, normalization, aggregation, ordering, and formatting can all be pure functions of their inputs. Only reading and the final process exit touch the outside world, so tests can cover the logic without a terminal or a file.', 'Put the I/O at the edges and the decisions in the middle.'),
      drill([
        'Add `--min-length N` to the argument parser and filter words before counting.',
        'Replace the `String` errors with a small `Error` enum and map each variant to a distinct exit code.',
        'Build with `cargo build --release`, run the binary on a real text file, and compare its output with `wc -w`.'
      ]),
      note('Project milestone: split the crate', 'A single main.rs is a program. A library, a binary, and an integration test make a package you can maintain. Build this shape once by hand; it is the layout of most Rust tools you will read.', 'note'),
      file('toml', `[package]\nname = "wordcount"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]`, 'The manifest names the package, its edition, and its dependencies. There are none yet.', 'Cargo.toml'),
      file('rust', `use std::collections::HashMap;\n\npub fn top_words(text: &str, limit: usize) -> Vec<(String, i32)> {\n    let mut counts: HashMap<String, i32> = HashMap::new();\n    for word in text.split_whitespace() {\n        let clean = word\n            .trim_matches(|character: char| !character.is_alphanumeric())\n            .to_lowercase();\n        if !clean.is_empty() {\n            *counts.entry(clean).or_insert(0) += 1;\n        }\n    }\n    let mut rows: Vec<(String, i32)> = counts.into_iter().collect();\n    rows.sort_by(|left, right| right.1.cmp(&left.1).then(left.0.cmp(&right.0)));\n    rows.into_iter().take(limit).collect()\n}`, 'The library owns the pure logic and exposes only pub items. It has no main.', 'src/lib.rs'),
      file('rust', `use std::env;\nuse std::fs;\nuse std::process;\nuse wordcount::top_words;\n\nfn main() {\n    let path = match env::args().nth(1) {\n        Some(path) => path,\n        None => {\n            eprintln!("usage: wordcount FILE");\n            process::exit(2);\n        }\n    };\n    let text = match fs::read_to_string(&path) {\n        Ok(text) => text,\n        Err(error) => {\n            eprintln!("cannot read {}: {}", path, error);\n            process::exit(1);\n        }\n    };\n    for (word, count) in top_words(&text, 3) {\n        println!("{}:{}", word, count);\n    }\n}`, 'The binary parses one argument, reads the file, and maps failures to exit codes. It imports the library by crate name.', 'src/main.rs'),
      file('rust', `use std::process::Command;\n\n#[test]\nfn reports_the_top_words() {\n    let path = std::env::temp_dir().join("wordcount-fixture.txt");\n    std::fs::write(&path, "the cat the dog the").unwrap();\n    let output = Command::new(env!("CARGO_BIN_EXE_wordcount"))\n        .arg(&path)\n        .output()\n        .expect("run wordcount");\n    assert!(output.status.success());\n    assert_eq!(String::from_utf8_lossy(&output.stdout).lines().next(), Some("the:3"));\n}`, 'An integration test builds the binary and runs it as a user would. cargo sets CARGO_BIN_EXE_<name> for the test.', 'tests/cli.rs'),
      shell(`cargo new wordcount\ncd wordcount\n# add src/lib.rs and tests/cli.rs, then:\ncargo test\ncargo run -- notes.txt\ncargo build --release`, 'cargo test runs unit tests and the integration test; the release binary lands in target/release.'),
      p('The split is not ceremony. The library can be tested without a process, the binary can be replaced without touching the logic, and the integration test exercises the boundary a user actually sees. When the tool grows, `src/lib.rs` becomes a module tree with `mod report;` and `mod parse;`, while `main.rs` stays thin.'),
      mission([
        'Minutes 0–10: run the pure `top_words` example and the argument parser, then change the default top count.',
        'Minutes 10–25: write the seven stages on paper and mark which ones are pure.',
        'Minutes 25–45: reproduce the `?` conversion error and fix it twice, once with `Box<dyn Error>` and once with an explicit `map_err`.',
        'Minutes 45–65: solve `rsm-top-words`, then run your solution against a paragraph from your own notes.',
        'Minutes 65–80: build the release binary, write a three-line README with usage and exit codes, and choose the next Rust project you will start.'
      ]),
      p('If you step back, the course has a shape. Stage 1 taught you to read the compiler and respect ownership. Stage 2 taught you to describe data and behaviour with types. Stage 3 connected your programs to files, arguments, threads, and runtimes. Stage 4 showed you the seams where Rust asks for a proof: unsafe, performance, architecture, and a parser. The through-line is that every feature exists to make a class of bug impossible or visible.'),
      note('After the course', 'Do not start another beginner tutorial. Rebuild the word-frequency tool from an empty `cargo new`, then build one program with a hard part you have not done before: a CSV summarizer with a custom error type, a tiny key-value store, an AST-based calculator, or a CLI that calls an HTTP API. For the first week, reread only the chapters your compiler errors point to. For the next three weeks, ship one small program per week and write down the error you fixed most often. That log is a better curriculum than any playlist.', 'tip'),
      bookMap('the chapters on collections and error handling, plus the std docs for env, fs, and io')
    ],
    checkpoint: checkpoint(
      'Count the words in "the cat the dog the" and print the most frequent word as the:3.',
      'use std::collections::HashMap;\nlet text = "the cat the dog the";\n// Count the words and print the most frequent one as word:count.\n',
      'the:3',
      ['Count with the entry API.', 'Iterate the map to find the largest count.'],
      'use std::collections::HashMap;\nlet text = "the cat the dog the";\nlet mut counts = HashMap::new();\nfor word in text.split_whitespace() {\n    *counts.entry(word).or_insert(0) += 1;\n}\nlet mut best = ("", 0);\nfor (word, count) in counts {\n    if count > best.1 {\n        best = (word, count);\n    }\n}\nprintln!("{}:{}", best.0, best.1);'
    ),
    problem: 'rsm-top-words'
  },
];
