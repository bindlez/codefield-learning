import { p, rust, broken, shell, note, quiz, retrieval, drill, mission, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rsm-01-toolchain',
    title: 'Mission 01 · The toolchain is the classroom',
    summary: 'Install the three programs that matter, learn the fast edit loop, and read your first diagnostic as a designed message rather than a rejection.',
    level: 'beginner',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Toolchain', 'Cargo', 'Diagnostics'],
    objectives: [
      'Create, build, and run a package with cargo.',
      'Choose cargo check, build, run, or test for the question you are asking.',
      'Read a compiler diagnostic from the caret, the message, and the help line.'
    ],
    sections: [
      p("Rust has a reputation for a steep curve, and most of that curve is not syntax. It is the moment the compiler rejects a program that looks reasonable and asks you to explain who owns what. This course treats that moment as the lesson, not the obstacle. Before any of it, you need a toolchain that answers quickly, because the only way to learn a strict compiler is to ask it small questions often."),
      p("Three programs matter. `rustup` installs and selects toolchains. `rustc` compiles one file. `cargo` understands packages: it reads `Cargo.toml`, resolves dependencies, compiles crates in dependency order, runs tests, and keeps incremental work in `target/`. In daily work you will call `cargo` almost exclusively; `rustc` is what cargo invokes for you."),
      shell(`# macOS and Linux: the official installer
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
# Windows: download and run rustup-init.exe from https://rustup.rs

rustup --version
cargo --version
cargo new hello_rust
cd hello_rust
cargo run`, "The official installer is rustup. On Windows, the MSVC toolchain also needs the Visual Studio C++ build tools; the installer links to them. `cargo new` creates a binary package with a working main and initializes a git repository when you are not already inside one. Add `--lib` for a library, or `--vcs none` to skip git."),
      p("A fresh package has a deliberately small shape. `Cargo.toml` is the manifest: package name, version, edition, dependencies, profiles. `src/main.rs` is the binary entry point. `Cargo.lock` records the exact dependency versions that were resolved. `target/` holds build artifacts and can always be deleted. The edition selects a language edition, not a compiler version; `cargo new` chooses a current one for you."),
      rust(String.raw`fn main() {
    let language = "Rust";
    let year = 2015;
    println!("{} shipped 1.0 in {}", language, year);
}`, "The default `main.rs` is already a complete program: one function, one statement, one expression."),
      rust(String.raw`fn main() {
    let name = std::env::args().nth(1).unwrap_or_else(|| String::from("world"));
    println!("Hello, {}!", name);
}`, "A binary is a function of its arguments. `cargo run -- Ada` passes Ada through to this program; with no argument it falls back to world."),
      p("The edit loop is the thing to optimize. `cargo check` type-checks the crate without producing a binary; it is usually much faster than a full build and it is the command worth binding to a key. `cargo build` compiles a debug binary. `cargo run` builds and executes it. `cargo test` builds and runs tests. `cargo clippy` adds a large set of lint opinions, and `cargo fmt` rewrites formatting so style never becomes an argument."),
      shell(`cargo check
cargo build
cargo run -- Ada
cargo test
cargo clippy -- -D warnings
cargo fmt`, "Arguments after `--` go to your program, not to cargo. `-D warnings` turns every clippy warning into a failure, which is useful in CI."),
      p("Diagnostics are structured data rendered for humans. The first line names the error and often a code such as E0308. The caret shows the exact span. The message states what the compiler expected and what it found. The `help` line usually contains the edit that fixes it. Read those three parts in order before you change anything; guessing at the last line of a long error is how an edit loop becomes a random walk."),
      broken(String.raw`fn main() {
    let total = 2 + 3
    println!("{}", total);
}`, "The first diagnostic is `expected `;`, found `println``, pointing at the end of the previous line. The caret is on the point where the grammar could no longer continue, which is often the next line rather than the line you forgot."),
      note('Under the hood', "The debug profile uses optimization level 0, keeps debug assertions and integer overflow checks, and enables incremental compilation. The release profile optimizes aggressively and turns those checks off by default. `cargo check` runs the front end and the borrow checker and emits metadata, but skips LLVM code generation, which is why it can answer a type question in a fraction of a build. `target/` is a cache, not source: deleting it costs time, never correctness.", 'note'),
      note('From another language', "In JavaScript, Python, or Ruby you install a runtime and execute a file. Rust compiles to a native binary for a target triple. Cargo is roughly npm, tsc, jest, and eslint in one tool, except the manifest is declarative and the lockfile is committed for binaries. A compile error is the normal inner loop, not a verdict on your ability. The first build of a dependency tree is the slow one; later builds reuse `target/`.", 'note'),
      quiz('Which command gives the fastest feedback while you are changing types and signatures?', ['cargo run', 'cargo check', 'cargo build --release', 'cargo clean'], 1, '`cargo check` runs type checking and borrow checking without code generation, so it answers correctness questions much faster than a build.'),
      quiz('What is the `target/` directory?', ['Hand-written source', 'Disposable build output and incremental caches', 'The dependency lockfile', 'The test suite'], 1, 'Cargo writes binaries, metadata, and incremental caches into `target/`. It can be deleted and regenerated at any time.'),
      retrieval('Explain the difference between `cargo check`, `cargo build`, and `cargo run`, and say which one you would use after changing a function signature.', '`cargo check` type-checks and borrow-checks without producing a binary. `cargo build` produces a debug executable. `cargo run` builds and then executes it. After changing a signature, use `cargo check`: it finds every call site that no longer matches without paying for code generation.', 'Think about which stage of compilation each command stops at.'),
      drill([
        'Create a package with `cargo new drill_toolchain`, run it once, then run `cargo check` without changing anything.',
        'Remove the semicolon from a `let` statement. Run `cargo check`, copy the first diagnostic into a note, then fix it with the help line only.',
        'Build with `--release`, find both binaries under `target/`, and compare their sizes.'
      ]),
      mission([
        'Minutes 0-10: create a package, run it, change the printed text, and run it again.',
        'Minutes 10-25: run check, build, test, clippy, and fmt. Write one sentence describing what each command did or did not produce.',
        'Minutes 25-40: break the program in three different ways. Record the first line of each diagnostic, then repair it using only the help line.',
        'Minutes 40-60: solve the linked problem. Read the contract and the examples before writing code.',
        'Minutes 60-80: answer the retrieval prompt from memory, then explain out loud why `cargo check` is the right edit-loop command.'
      ]),
      bookMap('chapter 1 and appendix A', 'Appendix A covers installation and toolchain management.')
    ],
    checkpoint: checkpoint(
      'Print the word Rust, then the value of 6 * 7, each on its own line.',
      'println!("Rust");\nprintln!("{}", 6 + 7);',
      'Rust\n42',
      ['Each println! writes one line.', 'The operator for multiplication is *.'],
      'println!("Rust");\nprintln!("{}", 6 * 7);'
    ),
    problem: 'rsm-greet'
  },
  {
    id: 'rsm-02-bindings',
    title: 'Mission 02 · Bindings, mutability, and the type that fits',
    summary: 'Learn why let is immutable by default, when shadowing beats mut, how integer overflow actually behaves, and how to choose a type instead of letting one be chosen for you.',
    level: 'beginner',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Bindings', 'Types', 'Shadowing'],
    objectives: [
      'Choose between mutation, shadowing, constants, and statics.',
      'Predict integer overflow behaviour in debug and release builds.',
      'Use tuples, arrays, and annotations deliberately.'
    ],
    sections: [
      p("`let` is not `var`. A Rust binding is immutable unless you opt into mutation, and that default is not bureaucracy: it tells every future reader that a name cannot change behind their back. When a value genuinely changes, `mut` is a local, visible admission. When a name changes meaning or type, shadowing is often the better tool, because it retires the old binding instead of mutating it."),
      rust(String.raw`fn main() {
    let spaces = "   ";
    let spaces = spaces.len();

    let mut count = 0;
    count += 1;
    count += 1;

    println!("{} spaces, {} count", spaces, count);
}`, "The first `spaces` is a &str; the second is a usize. Shadowing creates a new binding, so even the type can change."),
      p("Shadowing is not assignment. The previous binding still exists until the end of the scope, but the name now refers to the new value. `mut` cannot change a binding's type, so `let mut spaces = \"   \"; spaces = spaces.len();` is a type error. Reach for `mut` when the same conceptual value changes; reach for shadowing when the representation changes. Both are local, and neither allocates by itself."),
      p("Rust's scalar types are explicit about width. Signed integers are `i8`, `i16`, `i32`, `i64`, and `i128`; unsigned are `u8`, `u16`, `u32`, `u64`, and `u128`; `isize` and `usize` match the pointer width of the target. `i32` is the default integer type, but `usize` is the right type for lengths, indices, and capacities. Floats are `f32` and `f64`, with `f64` as the default. A `bool` is one byte. A `char` is a Unicode scalar value and occupies four bytes; it is written with single quotes, while strings use double quotes."),
      p("Integer overflow is not undefined behaviour, but it is profile-dependent. In a debug build, an overflowing arithmetic operation panics with a message naming the operation. In a release build, the same runtime operation wraps around using two's-complement arithmetic unless `overflow-checks` is enabled in the profile. Constants large enough to overflow can be rejected at compile time by the `arithmetic_overflow` lint, so the runtime distinction applies to values the compiler cannot see through."),
      rust(String.raw`fn main() {
    let max = u8::MAX;
    println!("max = {}", max);
    println!("checked = {:?}", max.checked_add(1));
    println!("saturating = {}", max.saturating_add(1));
    println!("wrapping = {}", max.wrapping_add(1));
}`, "When overflow is a real possibility, make the policy explicit instead of depending on the build profile."),
      p("A tuple groups a fixed number of values of different types; an array holds a fixed number of values of one type. Tuple fields are reached with `.0`, `.1`, or a destructuring pattern. Array elements are reached with `values[0]`; indexing is bounds-checked and panics on an invalid index, while `values.get(0)` returns an `Option` you can handle. A `Vec` is the growable counterpart you will meet in Stage 2; an array is the right choice when the length is part of the problem."),
      rust(String.raw`fn main() {
    let pair = (3, 7);
    let (left, right) = pair;
    let values = [10, 20, 30];
    let first = values[0];
    println!("{} {} {} {}", left, right, first, values.len());
}`, "A tuple may mix types; an array may not. Both have a fixed shape known at compile time."),
      p("`const` and `static` are not local variables. A `const` must have an explicit type, is inlined at each use, and can appear in contexts that need a compile-time value, such as an array length. A `static` has one fixed address for the whole program and a `'static` lifetime; a mutable static can only be accessed through `unsafe` because the compiler cannot reason about concurrent access. Prefer `const` for values, and reserve `static` for global state that genuinely needs an address."),
      rust(String.raw`const MAX_RETRIES: u32 = 3;
static GREETING: &str = "hello";

fn main() {
    let buffer = [0u8; MAX_RETRIES as usize];
    println!("{} retries, {} bytes, {}", MAX_RETRIES, buffer.len(), GREETING);
}`, "A const can size an array. A static is a single global item with a fixed address."),
      p("Inference is a convenience, not a guess. The compiler solves for a type from the constraints in scope, and it asks you to annotate when several types would satisfy them. `\"42\".parse().unwrap()` needs an annotation because `parse` is generic over every type that implements `FromStr`; `let guess: u32 = ...` or `\"42\".parse::<u32>()` supplies the missing fact. Underscore patterns also matter: `let _ = value;` drops the value at the end of the statement because nothing is bound, while `let _unused = value;` keeps it alive until the end of the scope."),
      broken(String.raw`fn main() {
    let count = 1;
    count = 2;
    println!("{}", count);
}`, "E0384: cannot assign twice to immutable variable `count`. The help line says `consider making this binding mutable: `mut count``. The compiler is asking which of the two meanings you intended, not forbidding change."),
      note('Under the hood', "Signed integers use two's complement, so the range of `i32` is -2,147,483,648 through 2,147,483,647. `usize` is 64 bits on a 64-bit target and 32 bits on a 32-bit target, which is why it is the type of `len()` and slice indices. Floating-point values follow IEEE 754, so `0.1 + 0.2 != 0.3` and `NaN != NaN`; compare with a tolerance when exact equality would be a lie. Tuple and struct layouts are not guaranteed by default, so do not infer field order from size.", 'note'),
      note('From another language', "JavaScript has one numeric type, a double, and Python and Ruby integers grow without a fixed width. Rust makes width part of the type because the width is part of the machine contract. Go also has explicit widths, but gives every variable a zero value; Rust requires a binding to be initialized before it is read, so there is no undefined value to debug. Shadowing may look like reassignment if you come from Go or JavaScript, but it creates a new binding and can change the type.", 'note'),
      quiz('What can shadowing do that `mut` cannot?', ['Change the binding to a different type', 'Mutate a value in place', 'Avoid a heap allocation', 'Make a constant'], 0, 'A shadowing `let` introduces a new binding with its own inferred type; `mut` only permits mutation of the existing binding and cannot change its type.'),
      quiz('For runtime values in a release build, what does an overflowing `u8` addition do by default?', ['Panics', 'Wraps around modulo 256', 'Saturates at 255', 'Fails to compile'], 1, 'Release builds disable overflow checks by default, so the operation wraps using two\'s-complement arithmetic. Use `checked_add`, `saturating_add`, or `wrapping_add` to state the policy.'),
      retrieval('Explain the difference between `let mut x`, shadowing with a second `let x`, and `const X`, including one situation where each is the right choice.', '`let mut x` creates one binding whose value may change, which fits a running total. A second `let x` creates a new binding that may change type, which fits converting raw text into a parsed value. `const X` is a compile-time constant with an explicit type, which fits a limit or a fixed configuration value used in several places.', 'Ask whether the identity of the value changes, its type changes, or it is fixed for the whole program.'),
      drill([
        'Write a binding, shadow it with a different type, and prove the old value is unreachable by trying to print it (expect an error).',
        'Compute `u8::MAX + 1` using a runtime variable in debug and release; record the difference.',
        'Replace a `let mut total = 0` loop with a tuple that carries two accumulators, then destructure it.'
      ]),
      mission([
        'Minutes 0-10: run the shadowing example, then change the second binding to a different type and predict the output first.',
        'Minutes 10-25: work through the overflow example. Try `checked_add`, `saturating_add`, and `wrapping_add`, and write one sentence on when each is honest.',
        'Minutes 25-40: write a tuple and an array example of your own. Index out of bounds once and read the panic message.',
        'Minutes 40-60: solve the duration-formatting problem. Write the arithmetic on paper before coding it.',
        'Minutes 60-80: answer the retrieval prompt without notes, then explain why `usize` is the type of `len()`.'
      ]),
      bookMap('chapters 3.1–3.2', 'Chapter 3.2 covers scalar and compound types; the overflow discussion is in the same chapter.')
    ],
    checkpoint: checkpoint(
      'Start with x = 5, shadow it with double its value, then print x + 1.',
      'let x = 5;\nlet x = x + 1;\nprintln!("{}", x);',
      '11',
      ['The first x is 5.', 'Double it with `x * 2`, then add one in the print.'],
      'let x = 5;\nlet x = x * 2;\nprintln!("{}", x + 1);'
    ),
    problem: 'rsm-duration-format'
  },
  {
    id: 'rsm-03-functions',
    title: 'Mission 03 · Functions are contracts, blocks are expressions',
    summary: 'Read a signature as a promise, learn why a trailing semicolon changes a return type, and use if, loop, and early return as expressions instead of statements.',
    level: 'beginner',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Functions', 'Expressions', 'Control flow'],
    objectives: [
      'Write and call functions whose parameter and return types form a contract.',
      'Explain the difference between an expression and a statement.',
      'Use early return and diverging expressions without fighting the type checker.'
    ],
    sections: [
      p("A function signature is the part of a program that other code is allowed to depend on. In Rust the parameter types and the return type are mandatory, which makes the contract explicit at every call site. That strictness is a gift when a program grows: changing a signature turns every incompatible caller into a compile error instead of a runtime surprise three layers away."),
      rust(String.raw`fn add(left: i32, right: i32) -> i32 {
    left + right
}

fn main() {
    let total = add(2, 3);
    println!("{}", total);
}`, "Parameter names are local to the function; the types are part of its public shape."),
      p("A Rust function body is a block, and a block is an expression. Its value is the final expression with no trailing semicolon. Adding a semicolon turns that expression into a statement whose value is `()`, the unit type. This one rule explains a large share of beginner type errors: the compiler says it expected `i32` and found `()`, and the fix is to delete a semicolon."),
      p("Control flow is expression-oriented too. `if` produces a value, so both branches must have the same type and an `if` without an `else` produces `()`. `loop` can produce a value through `break value;`. `while` and `for` produce `()`, because their purpose is repetition rather than a result. You can therefore write `let label = if score >= 90 { \"A\" } else { \"B\" };` without a temporary mutable variable."),
      rust(String.raw`fn label(score: i32) -> &'static str {
    if score >= 90 {
        "A"
    } else if score >= 80 {
        "B"
    } else {
        "C"
    }
}

fn main() {
    println!("{}", label(85));
}`, "The if expression is the function's tail expression, so its value becomes the return value."),
      p("Early return is for the exceptional path that should leave before the main computation. A guard clause at the top of a function keeps the happy path unindented and makes the precondition impossible to miss. `return` is an expression of type `!`, the never type, which coerces to any type; that is why a `return None;` arm can sit beside an expression that produces `Some(value)`."),
      rust(String.raw`fn safe_divide(left: i32, right: i32) -> Option<i32> {
    if right == 0 {
        return None;
    }
    Some(left / right)
}

fn main() {
    println!("{:?}", safe_divide(10, 2));
    println!("{:?}", safe_divide(10, 0));
}`, "The guard clause handles the invalid case once; the rest of the body can assume the precondition holds."),
      p("Functions that only perform a side effect return `()`. Printing, writing a file, and mutating through a reference all produce `()`, so `let value = println!(\"hi\");` binds the unit value, not the printed text. Some functions are marked `#[must_use]` because ignoring their result is almost certainly a bug; the compiler will warn rather than silently discard it."),
      p("Items can be declared inside a block. A `fn` declared inside another function is a real function item, not a closure: it can be called by name, it does not capture the surrounding variables, and it is visible for the rest of that block. That is useful for small helpers and for the Book Labs in this course, but most production code keeps functions at module level where they can be tested and reused."),
      rust(String.raw`fn main() {
    let mut n = 0;
    let first_square_over_fifty = loop {
        n += 1;
        let square = n * n;
        if square > 50 {
            break square;
        }
    };
    println!("{}", first_square_over_fifty);
}`, "`loop` is an expression: the value after `break` becomes the value of the loop."),
      broken(String.raw`fn double(n: i32) -> i32 {
    n * 2;
}

fn main() {
    println!("{}", double(4));
}`, "E0308: mismatched types. Expected `i32`, found `()`; the note points at the semicolon, and the help says `consider removing this semicolon`. The function promises an i32 and the block now produces unit."),
      note('Under the hood', "A call allocates a stack frame for its locals and returns a value to its caller. Small functions are often inlined, and `#[inline]` is a hint rather than a command; the optimizer decides. Rust does not guarantee tail-call optimization, so a deeply recursive function can overflow the stack even when the recursion looks tail-shaped. A diverging expression such as `panic!`, `loop {}` without a break, or `std::process::exit` has type `!` and can stand in for any expected type.", 'note'),
      note('From another language', "Ruby returns the last expression implicitly; Python returns None unless you write `return`; Rust requires the return type in the signature but still uses the tail expression as the value. JavaScript hoists function declarations; Rust items are order-independent within a module, so a function can call one declared later. Go returns multiple values; Rust returns one value, usually a tuple or a `Result`. The semicolon rule is the sharpest difference: in JavaScript it ends a statement, while in Rust it can silently discard the value you meant to return.", 'note'),
      quiz('What does a semicolon at the end of a function\'s final expression do?', ['Returns the expression', 'Turns the block value into unit', 'Makes the function public', 'Clones the value'], 1, 'The semicolon makes the expression a statement, so the block evaluates to `()` instead of the expression\'s value.'),
      quiz('Which function has a return type of `!`?', ['`fn f() -> i32 { 0 }`', '`fn f() { }`', '`fn f() -> ! { panic!(\"stop\") }`', '`fn f() -> Option<i32> { None }`'], 2, '`!` is the never type, used by expressions that do not return normally, such as `panic!` or an infinite loop.'),
      retrieval('Explain the difference between an expression and a statement, and use that difference to explain the E0308 error caused by a trailing semicolon.', 'An expression produces a value; a statement performs an action and produces unit. A function body is a block, so its final expression is the return value. Adding a semicolon turns that expression into a statement, the block now produces `()`, and a function that promised an `i32` fails with a mismatched-types error.', 'Trace what value the block has with and without the semicolon.'),
      drill([
        'Write a function with two parameters and one return type, then call it from main and print the result.',
        'Remove the final semicolon from a helper, observe E0308, and restore it. Then move the semicolon to a non-final expression and observe the difference.',
        'Rewrite an if/else that assigns a variable as a single `let label = if ...` expression.'
      ]),
      mission([
        'Minutes 0-10: type the add function and call it twice with different arguments.',
        'Minutes 10-25: write the label function with three branches. Change the score and predict the output before running.',
        'Minutes 25-40: write a guard clause that returns `None` for invalid input. Then make the same function panic on purpose and read the message.',
        'Minutes 40-60: solve the Collatz problem. Separate the step rule from the loop condition before coding.',
        'Minutes 60-80: answer the retrieval prompt from memory, then rewrite one statement-based function as an expression-based one.'
      ]),
      bookMap('chapter 3.3', 'Chapter 3.3 covers functions, statements, and expressions.')
    ],
    checkpoint: checkpoint(
      'Define `fn add_one(n: i32) -> i32` and print the result of add_one(5).',
      'fn add_one(n: i32) -> i32 {\n    n + 2\n}\nprintln!("{}", add_one(5));',
      '6',
      ['The function adds one, not two.', 'No semicolon after the final expression.'],
      'fn add_one(n: i32) -> i32 {\n    n + 1\n}\nprintln!("{}", add_one(5));'
    ),
    problem: 'rsm-collatz'
  },
  {
    id: 'rsm-04-ownership',
    title: 'Mission 04 · Ownership: one owner, one drop',
    summary: 'Follow a String from binding to function call, see exactly what a move copies, and learn why the compiler can promise no double free without a garbage collector.',
    level: 'beginner',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Ownership', 'Moves', 'Clone'],
    objectives: [
      'State the three ownership rules and apply them to a String.',
      'Distinguish a move from a Copy and from an explicit clone.',
      'Predict drop order and explain why a moved-from binding is unusable.'
    ],
    sections: [
      p("Ownership is the rule that makes the rest of Rust possible. It is also the rule most often taught as a prohibition. A better framing is a resource plan: every heap allocation needs exactly one responsible party, and the compiler tracks that responsibility at compile time so no runtime bookkeeping is needed. Once you can see the plan, the borrow checker's questions become predictable."),
      p("The three rules are short. Every value has exactly one owner. There can be only one owner at a time. When the owner goes out of scope, the value is dropped. A `String` makes the plan visible: its stack representation is a pointer, a length, and a capacity; its bytes live on the heap. Moving the `String` copies those three words and transfers responsibility for the heap buffer. It does not copy the bytes, and it does not leave two owners pointing at the same allocation."),
      rust(String.raw`fn main() {
    let first = String::from("Rust");
    let second = first;
    println!("{}", second);
}`, "The assignment moves ownership. `first` is still in scope, but it no longer owns a value and cannot be used."),
      p("Passing a `String` to a function moves it, and returning one moves it back. That makes the signature an ownership decision: a function that takes `String` consumes the caller's value, while a function that takes `&str` only borrows the text and leaves the caller in control. Neither is universally better. Consuming is right when the function needs to own, store, or transform the value; borrowing is right when it only needs to read."),
      rust(String.raw`fn length(text: &str) -> usize {
    text.len()
}

fn main() {
    let text = String::from("ownership");
    let size = length(&text);
    println!("{} has {} bytes", text, size);
}`, "The & borrows the String as a string slice. `text` is still usable after the call."),
      p("Some types are `Copy`, which means assignment copies the bits and leaves both bindings usable. Integers, floats, booleans, characters, shared references, and tuples or arrays made entirely of `Copy` types qualify. `String`, `Vec<T>`, `Box<T>`, and other owning types are not `Copy`, because a bitwise copy would create two owners of one allocation. `Clone` is the explicit alternative: it runs type-specific code, allocates a new buffer for a `String`, and leaves the original untouched. The compiler never inserts a hidden clone for you, which is why clone is a visible cost in a profile."),
      rust(String.raw`fn main() {
    let number = 5;
    let copy = number;
    println!("{} {}", number, copy);

    let original = String::from("hi");
    let cloned = original.clone();
    println!("{} {}", original, cloned);
}`, "Copy is implicit and cheap for small plain data. Clone is explicit and may allocate."),
      p("Drop order is deterministic. Local variables are dropped in reverse declaration order at the end of their scope, and struct fields are dropped in declaration order. `std::mem::drop(value)` moves a value into a function that does nothing, which ends its life early and makes the release point explicit. A `Drop` implementation runs when the owner goes away, including during unwinding after a panic, unless the build is configured to abort. That determinism is how Rust guarantees a file handle or lock is released without a `finally` block."),
      p("The payoff is a category of bugs removed at compile time. A move makes use-after-free impossible because the source binding is invalid. A single owner makes double free impossible because only one drop runs. No garbage collector is needed because the drop point is statically known. The cost is that ownership must be designed, not discovered: when a function needs data after passing it on, either borrow it, return it, or clone it deliberately."),
      broken(String.raw`fn main() {
    let first = String::from("Rust");
    let second = first;
    println!("{}", first);
}`, "E0382: borrow of moved value: `first`. The note says `value moved here` at the assignment and `value borrowed here after move` at the print. The compiler is showing the exact two points in the resource plan that cannot both be true."),
      note('Under the hood', "A move is usually a `memcpy` of the owning type's header: for a `String`, 24 bytes on a 64-bit target. The heap buffer stays at the same address, and the source binding is marked uninitialized. The optimizer is allowed to elide the copy entirely when it can prove the values do not overlap in a way you could observe. A clone of a `String` allocates a new buffer and copies every byte, so it is O(n) in the text length even though the call looks short.", 'note'),
      note('From another language', "JavaScript, Python, Go, and Ruby hide ownership behind a garbage collector or reference counting. That makes aliasing easy and destruction unpredictable. C gives you manual `free` and lets a double free corrupt the heap. Rust makes the accounting explicit at compile time: one owner, one drop, and a move instead of a shared pointer. `Rc` and `Arc`, later in this course, are the deliberate opt-ins when one owner is genuinely not enough.", 'note'),
      quiz('Which type is `Copy`?', ['String', 'Vec<i32>', 'i32', 'Box<i32>'], 2, '`i32` is plain data with no heap allocation, so assignment copies it. `String`, `Vec`, and `Box` own an allocation and are moved instead.'),
      quiz('What does `String::clone` do?', ['Moves the original', 'Allocates a new buffer and copies the bytes', 'Returns a `&str`', 'Frees the original'], 1, '`Clone` for `String` creates a new heap allocation and copies the text, leaving the original valid and independent.'),
      retrieval('Trace `let a = String::from("rust"); let b = a; let size = consume(b);`. Where is the heap buffer allocated, who owns it at each step, and when is it freed?', 'The buffer is allocated by `String::from`. `a` owns it, then the assignment moves ownership to `b` and invalidates `a`. Passing `b` to `consume` moves ownership into the function; if `consume` does not return it, the buffer is freed when the function scope ends. No clone occurs and no double free is possible.', 'Name the owner after each line and the scope that drops it.'),
      drill([
        'Move a String into a function that returns it, then print the returned value. Change the function to take `&str` and compare the call sites.',
        'Clone a String, modify the clone with `push_str`, and prove the original is unchanged.',
        'Predict the drop order of three bindings, then add a `Drop` implementation to a small struct and confirm it.'
      ]),
      mission([
        'Minutes 0-10: run the move example, then uncomment a print of the moved-from binding and read E0382 in full.',
        'Minutes 10-25: write a function that consumes a String and one that borrows a &str. Call both and explain which binding survives.',
        'Minutes 25-40: clone a String, mutate both copies, and write down which allocation each one owns.',
        'Minutes 40-60: solve the unique-words problem. Consume the Vec with `into_iter` and decide where a clone is genuinely needed.',
        'Minutes 60-80: answer the retrieval trace from memory, then explain why Rust needs no garbage collector.'
      ]),
      bookMap('chapter 4.1', 'Chapter 4.1 introduces ownership, moves, and the stack versus the heap.')
    ],
    checkpoint: checkpoint(
      'Create the String "Rust", move it into a second binding, and print the second binding\'s length.',
      'let first = String::from("Rust");\nlet second = first;\nprintln!("{}", first.len());',
      '4',
      ['After the move, `first` no longer owns the String.', 'Print the length of `second` instead.'],
      'let first = String::from("Rust");\nlet second = first;\nprintln!("{}", second.len());'
    ),
    problem: 'rsm-unique-words'
  },
  {
    id: 'rsm-05-borrowing',
    title: 'Mission 05 · Borrowing: share or mutate, never both',
    summary: 'Learn the one aliasing rule behind most borrow-checker errors, watch a borrow end at its last use, and use slices to read data without taking ownership.',
    level: 'beginner',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Borrowing', 'Slices', 'References'],
    objectives: [
      'Use shared and mutable references correctly.',
      'Predict when a borrow ends under non-lexical lifetimes.',
      'Read slice types and explain why a returned reference needs a lifetime.'
    ],
    sections: [
      p("Ownership without borrowing would be exhausting: every function that only wanted to read a string would take it away. Borrowing is the lending layer. A reference lets another part of the program use a value without becoming its owner, and the compiler checks that the loan never outlives the value or conflicts with a mutation. The whole rule fits in one sentence: at any moment, a value has either any number of shared references or exactly one mutable reference, never both."),
      p("A shared reference is written `&T`; a mutable reference is `&mut T`. Reading through a shared reference is always allowed. Writing requires a mutable reference and a mutable binding. The restriction is not about thread safety yet; it is about local reasoning. If a shared reference exists, the value cannot change underneath it. If a mutable reference exists, nobody else can read or write concurrently. That is the same aliasing discipline that prevents iterator invalidation, and it is enforced before the program runs."),
      rust(String.raw`fn word_count(text: &str) -> usize {
    text.split_whitespace().count()
}

fn main() {
    let sentence = String::from("borrow the value");
    let count = word_count(&sentence);
    println!("{} words in {}", count, sentence);
}`, "`&sentence` coerces from `&String` to `&str`. The function reads the text and the caller keeps ownership."),
      p("A slice is a borrowed view into a sequence: `&str` is a view into UTF-8 text, and `&[T]` is a view into an array or vector. Slices carry a pointer and a length, so indexing them is bounds-checked. Prefer slice parameters in read-only functions because they accept more callers: `&str` accepts a `String`, a string literal, or a slice of either, while `&String` accepts only a `String`."),
      rust(String.raw`fn add_one(value: &mut i32) {
    *value += 1;
}

fn main() {
    let mut number = 41;
    add_one(&mut number);
    println!("{}", number);
}`, "The `*` dereferences the mutable reference. The caller's binding must be `mut` because the callee writes through it."),
      p("Non-lexical lifetimes changed the ergonomics of borrowing. A borrow ends at its last use, not necessarily at the end of the enclosing block. That means you can take a shared reference, print it, and then mutate the original, because the shared borrow is dead by the time the mutation begins. The old lexical rule would have rejected this; the modern compiler reasons about liveness. When an error says a borrow is still active, look for a later use of the reference, not just the braces."),
      rust(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    println!("{}", first);
    values.push(4);
    println!("{:?}", values);
}`, "The shared borrow of `values[0]` ends at the print. The push happens after the borrow is dead, so this compiles."),
      p("Reborrowing is how a mutable reference can be lent temporarily. Passing `&mut *reference` creates a new borrow with a shorter lifetime instead of moving the original reference. The compiler inserts many reborrows automatically at call sites, which is why a function taking `&mut T` can be called repeatedly with the same mutable reference. What it will not do is let two live mutable references alias, because then both could write and the optimizer could not reason about either."),
      p("Returning a reference requires a lifetime relationship. `fn first_word(text: &str) -> &str` compiles because lifetime elision assigns the output the same lifetime as the single input reference: the returned word cannot outlive the sentence. With two input references, elision cannot choose, and you must annotate which one the output borrows from. Returning a reference to a local is rejected outright because the local is dropped when the function returns; return an owned `String` when the value must outlive its source."),
      rust(String.raw`fn second(values: &[i32]) -> Option<i32> {
    values.get(1).copied()
}

fn main() {
    let values = [3, 5, 8];
    println!("{:?}", second(&values));
}`, "`get` returns an `Option<&i32>`; `copied` turns that into an `Option<i32>` so the function does not borrow from the caller."),
      p("The borrow checker is also a concurrency design tool. Two threads writing through the same mutable reference would be a data race, and Rust's aliasing rule rules it out at the type level. Later, `Send` and `Sync` extend the same reasoning across threads, and `RefCell` and `Mutex` move the check to runtime when shared mutation is genuinely required. For now, the local rule is enough: share widely, mutate exclusively, and never both at once."),
      broken(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{}", first);
}`, "E0502: cannot borrow `values` as mutable because it is also borrowed as immutable. The push may reallocate the buffer, which would leave `first` pointing at freed memory, so the compiler rejects the sequence."),
      note('Under the hood', "A reference is a non-null, aligned pointer that the compiler knows is valid for its lifetime. A slice is a fat pointer: an address plus a length. Neither carries a runtime reference count in ordinary code, so borrowing is zero-cost at runtime; `RefCell` and `Rc` are the opt-ins that add counters. The borrow checker operates on MIR, the mid-level representation, and uses a liveness analysis rather than a simple lexical scope.", 'note'),
      note('From another language', "JavaScript, Python, and Ruby let any number of names alias the same mutable object, so mutation through one name is visible through all of them. Go has pointers but no compile-time aliasing rule. C++ references are aliases with no exclusivity guarantee. Rust's `&mut` is the unusual part: it is a compile-time promise that no other live reference can observe the value, which is exactly what makes iterator invalidation and data races rejectable.", 'note'),
      quiz('How many mutable references to one value may be live at the same time?', ['Any number', 'Exactly one', 'Two, one per thread', 'One per module'], 1, 'Exclusive mutation is the core aliasing rule. A second live mutable reference would allow two writers and make the optimizer\'s assumptions false.'),
      quiz('Under non-lexical lifetimes, when does a borrow end?', ['At the end of the enclosing block', 'At its last use', 'After the first statement', 'When it is explicitly dropped'], 1, 'The borrow\'s region extends to its last use; the compiler does not keep it alive until the closing brace if nothing later depends on it.'),
      retrieval('State the two borrowing rules and explain why `let first = &values[0]; values.push(4); println!("{}", first);` is rejected while the same code with the print before the push is accepted.', 'A value may have many shared references or one mutable reference, never a shared and a mutable reference at the same time, and every reference must be valid. In the rejected order, `first` is still used after `push`, so the shared borrow is live when the vector is mutated and may be reallocated. Moving the print before the push ends the borrow at its last use, so the mutation is exclusive and safe.', 'Place the uses on a timeline and mark where each borrow starts and ends.'),
      drill([
        'Write a function that takes `&str`, call it with a String and with a literal, and explain why both work.',
        'Take a mutable borrow, mutate through it, let the borrow end, then read the value in a separate statement.',
        'Slice the middle of a vector with `&values[1..3]`, print it, then mutate the vector after the slice\'s last use.'
      ]),
      mission([
        'Minutes 0-10: run the shared-borrow example, then change the parameter to `&String` and observe which call sites stop compiling.',
        'Minutes 10-25: write a function that increments through `&mut i32`. Call it twice with the same binding and explain why that is allowed.',
        'Minutes 25-40: reproduce E0502 deliberately, then fix it two ways: move the read earlier, and clone the value. Compare the costs.',
        'Minutes 40-60: solve the common-prefix problem using slices. Avoid cloning the input words.',
        'Minutes 60-80: answer the retrieval prompt from memory, then explain why a returned `&str` cannot outlive its source.'
      ]),
      bookMap('chapters 4.2–4.3', 'Chapter 4.2 covers references and borrowing; 4.3 covers slices.')
    ],
    checkpoint: checkpoint(
      'Start with total = 0. Add 10 through a mutable borrow inside a scope, then print total.',
      'let mut total = 0;\n{\n    let add = &total;\n    *add += 10;\n}\nprintln!("{}", total);',
      '10',
      ['A mutable borrow needs `&mut total`.', 'Dereference the borrow with `*add += 10`.'],
      'let mut total = 0;\n{\n    let add = &mut total;\n    *add += 10;\n}\nprintln!("{}", total);'
    ),
    problem: 'rsm-common-prefix'
  }
];
