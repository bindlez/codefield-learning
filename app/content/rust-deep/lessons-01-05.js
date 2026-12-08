import { p, rust, broken, shell, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rsd-01-cargo',
    title: 'Seminar 01 · Cargo is a laboratory, not a checkbox',
    summary: 'Turn the toolchain into an instrument: understand every directory cargo creates, every profile it selects, and every command that can answer a question faster.',
    level: 'beginner',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Cargo', 'Toolchain', 'Diagnostics', 'Profiles'],
    objectives: [
      'Explain what cargo new, check, build, run, test, tree, clippy, and fmt each produce.',
      'Read Cargo.toml as a set of targets, dependencies, features, and profiles rather than boilerplate.',
      'Choose debug or release behaviour deliberately and explain what target/ and Cargo.lock are for.'
    ],
    sections: [
      p('Cargo is often introduced as the thing that runs your program, which is like introducing a laboratory as the thing that has a door. Cargo is a build planner, dependency resolver, test runner, linter driver, documentation builder, and packaging tool. Each command answers a different question, and the first productivity win in Rust is knowing which question you are asking. `cargo check` asks whether the code type-checks and satisfies the borrow checker. `cargo build` asks for an executable. `cargo run` asks for an executable and then executes it. `cargo test` asks for a test harness and runs it. Learning the distinction turns a slow, anxious edit loop into a sequence of small, cheap experiments.'),
      p('The toolchain has three layers. `rustup` installs and selects toolchains such as stable, beta, and nightly. `rustc` compiles one crate and knows nothing about package dependency graphs. `cargo` reads the manifest, resolves the graph, invokes rustc in the right order, and caches the result. You will almost always call cargo, but the error messages you read still come from rustc. `cargo --version`, `rustc --version`, and `rustup show` answer three different questions; keep them distinct when something behaves unexpectedly.'),
      shell(`rustup show\ncargo --version\ncargo new --bin deep_lab\ncd deep_lab\ncargo run\ncargo check\ncargo test\ncargo clippy --all-targets -- -D warnings\ncargo fmt --check`, '`cargo new` creates a binary package by default; `--lib` creates a library. Arguments after `--` go to your program or to the tool being driven, not to cargo. `--all-targets` makes clippy inspect tests and examples too.'),
      p('A new package has four things worth naming. `Cargo.toml` is the manifest: package metadata, dependencies, build targets, features, and profile overrides. `src/main.rs` is the default binary target; `src/lib.rs` is the default library target. `Cargo.lock` records the exact resolved versions and checksums of every dependency, including transitive ones. `target/` is disposable build output and incremental cache. Commit the manifest and, for binaries, the lockfile; ignore `target/`. A library generally does not commit its lockfile because downstream applications resolve their own graph.'),
      p('The manifest is declarative, but it is not magic. A target is a compilation unit with a source path and a kind: binary, library, example, test, or benchmark. The package name produces a crate name with hyphens replaced by underscores in code. The edition selects a language edition such as 2021 or 2024, not a compiler version. Dependencies can be optional and can enable features, which means the same crate can compile different code for different consumers. Profiles override optimization, debug information, panic strategy, and overflow checks without changing source code.'),
      rust(String.raw`fn main() {
    let package = "deep_lab";
    let edition = 2024;
    println!("{package} compiles under edition {edition}");
}`, 'A binary target starts at a main function. The package name and edition are manifest facts, not values the compiler guesses.'),
      rust(String.raw`fn main() {
    let arguments: Vec<String> = std::env::args().skip(1).collect();
    println!("{} argument(s)", arguments.len());
    for argument in arguments {
        println!("- {argument}");
    }
}`, 'Arguments after `cargo run --` arrive in std::env::args. The program owns its command-line contract; cargo only forwards the values.'),
      p('The fastest question is usually `cargo check`. It runs the front end, name resolution, type checking, and the borrow checker, then emits metadata without LLVM code generation. `cargo build` adds code generation and linking. `cargo run` builds a debug binary and executes it. `cargo test` builds a separate test harness and runs every test target. `cargo tree` answers which versions of a dependency were selected and why. `cargo metadata` emits the resolved graph as JSON for tooling. `cargo doc --open` builds documentation from doc comments and opens it. `cargo clean` deletes `target/`; it is a cache reset, never a source operation.'),
      shell(`cargo tree -e features\ncargo tree -i serde\ncargo metadata --no-deps --format-version 1\ncargo doc --open\ncargo clean`, '`cargo tree -i` inverts the graph: it shows who depends on a crate. `cargo metadata` is the machine-readable view used by editors and build tools.'),
      note('Under the hood: profiles and the build cache', 'The dev profile uses opt-level 0, debug assertions, overflow checks, and incremental compilation. The release profile uses opt-level 3, disables debug assertions and overflow checks by default, and turns off incremental compilation. Cargo keys cached artifacts by the compiler version, target triple, profile, features, and source fingerprints. Changing a feature or profile can therefore rebuild dependencies you thought were already built. `target/` can grow to gigabytes because it stores every profile and target; deleting it costs time, not correctness. The lockfile is a resolution record, not a build cache.', 'note'),
      note('From another language: what cargo replaces', 'In JavaScript, npm installs packages and a separate bundler or runtime runs the code; in Python, pip installs and the interpreter runs; in Go, the go command already combines modules, build, test, and formatting. Cargo is closest to Go’s toolchain plus a declarative manifest and a lockfile, with rustc as the compiler underneath. The important difference is that Cargo does not hide the compiler: diagnostics, profiles, and target selection are first-class parts of the workflow. A Rust build error is data from a tool you are allowed to learn, not a failure of the package manager.', 'note'),
      broken(String.raw`fn double(value: i32) -> i32 {
    value * 2;
}

fn main() {
    println!("{}", double(4));
}`, 'E0308: mismatched types. The function promises i32, but the trailing semicolon makes the block produce (). The help line points at the semicolon, which is the actual bug.'),
      p('Read diagnostics in layers. The first line gives the error class and, when available, a stable code such as E0308. The source span shows the smallest region the compiler can blame. The message states expected and found. The notes explain the chain of reasoning, and the help suggests a repair. Do not start at the bottom of a long diagnostic; start with the first error and the first span. Later errors are often consequences of the first unresolved type. `cargo check --message-format short` is useful when you want a compact list; the full render is better while learning.'),
      p('A workspace is a Cargo.toml whose members are other packages. It gives one lockfile, one target directory, and one dependency resolution across related crates. `[workspace] members = ["core", "cli", "server"]` is enough to start. Shared dependencies and profile settings can live at the workspace root with `workspace = true` in member manifests. Workspaces matter because they make the boundary between crates explicit: a library can be tested independently, a binary can depend on it, and integration tests can live at the edge.'),
      quiz('Which command checks types and borrows without producing an executable?', ['cargo run', 'cargo check', 'cargo build --release', 'cargo clean'], 1, 'cargo check stops before LLVM code generation, so it answers correctness questions much faster.'),
      quiz('What is Cargo.lock for?', ['Storing compiler flags', 'Recording exact resolved dependency versions', 'Caching test output', 'Listing source files'], 1, 'The lockfile pins the resolved graph so a binary build is reproducible across machines.'),
      quiz('What does a profile override change?', ['The package name', 'Compiler optimization and runtime checks', 'The crate’s public API', 'The edition syntax'], 1, 'Profiles select optimization, debug info, panic strategy, and overflow checks without editing source.'),
      retrieval('You changed a function signature and want to find every broken caller in under a second. Which command do you run, what does it skip, and why is that safe?', 'Run `cargo check`. It type-checks and borrow-checks the whole graph but skips LLVM code generation and linking, so it finds signature mismatches without paying for a binary. It is safe because a type error is independent of machine code; if check passes, the same source can proceed to build.', 'Think about which stage of compilation produces a type error versus a binary.'),
      drill([
        'Create a package, run it, then run check without changing anything. Compare the output and the files under target/.',
        'Add a second binary at src/bin/tool.rs and run it with cargo run --bin tool.',
        'Break a return type on purpose, run cargo check, and identify the first span, the expected type, and the help line before fixing it.',
        'Run cargo tree and find one transitive dependency; then invert the tree for that dependency.'
      ]),
      lab(
        'Book Lab · First cargo run',
        'Print the word cargo, then the value of 7 * 6, each on its own line.',
        '// Two lines: the word, then the product.\n',
        'cargo\n42',
        ['println! writes one line at a time.', 'Expressions inside braces are evaluated before printing.'],
        'println!("cargo");\nprintln!("{}", 7 * 6);',
        'A package is a manifest plus one or more targets. The binary target is the one with a main function; cargo builds it and target/ holds the disposable result.'
      ),
      mission([
        'Minutes 0-15: create the package, run it, and inspect Cargo.toml, Cargo.lock, src/main.rs, and target/.',
        'Minutes 15-35: run check, build, test, clippy, and fmt. Write one sentence for what each command did or did not produce.',
        'Minutes 35-55: add a second binary target and a small library module; call the module from the binary.',
        'Minutes 55-80: solve the build-summary problem. Decide how to count errors and warnings before writing the loop.',
        'Minutes 80-100: answer the retrieval prompt from memory and explain why check is the edit-loop command.'
      ]),
      bookMap('chapter 1 and appendix A', 'Appendix A covers installation, rustup, and the cargo workflow.')
    ],
    checkpoint: checkpoint(
        'Print the word Rust, then the value of 6 * 7, each on its own line.',
        'println!("Rust");\nprintln!("{}", 6 + 7);',
        'Rust\n42',
        ['Each println! writes one line.', 'Multiplication uses * and binds tighter than addition.'],
        'println!("Rust");\nprintln!("{}", 6 * 7);'
      ),
    problem: 'rsd-01-cargo-pipeline'
  },
  {
    id: 'rsd-02-values',
    title: 'Seminar 02 · Values, functions, and the shape of memory',
    summary: 'Choose widths and representations deliberately, write functions and control flow as expressions, and understand overflow, casts, constants, and layout instead of memorizing a type table.',
    level: 'beginner',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Types', 'Integers', 'Expressions', 'Memory'],
    objectives: [
      'Choose integer, float, char, tuple, and array types from the domain rather than from default habit.',
      'Write functions with explicit parameters and returns, and use for, while, loop, break, and continue deliberately.',
      'Predict expression values, match guards, semicolon effects, casts, and each integer-overflow policy.',
      'Explain const versus static and why struct layout is not field-order by default.'
    ],
    sections: [
      p('A type is a claim about the set of values a program may contain and the operations that make sense on them. Rust makes the claim explicit at boundaries and infers it locally. That is why `let x = 5` is comfortable while `let x: u8 = 300` is a compile error: inference is allowed to fill in a type, but it is not allowed to silently discard a value that does not fit. The practical skill is not memorizing widths; it is asking what values are legal, how much range the domain needs, and where a conversion could fail.'),
      p('Scalars are integers, floats, booleans, and characters. Signed integers are `i8`, `i16`, `i32`, `i64`, and `i128`; unsigned integers use `u`. `isize` and `usize` have the target pointer width and are the natural types for indices, lengths, and capacities. `i32` is the default integer, `f64` the default float. A `char` is a Unicode scalar value, written with single quotes, and occupies four bytes. A string literal is a `&str`, a borrowed view of UTF-8 bytes, written with double quotes. The distinction between `char` and `&str` is the difference between one scalar value and a sequence of bytes that may encode many characters.'),
      rust(String.raw`fn main() {
    let count: u32 = 7;
    let temperature: f64 = 21.5;
    let ready = true;
    let letter = 'R';
    let name: &str = "Rust";

    println!("{count} {temperature} {ready} {letter} {name}");
    println!("char bytes: {}", std::mem::size_of::<char>());
    println!("string bytes: {}", name.len());
}`, 'A char is one Unicode scalar value; a &str is UTF-8 text and len() counts bytes, not characters.'),
      p('Compound values group other values. A tuple has a fixed length and may mix types; an array has a fixed length and one element type. Tuple fields are reached with `.0` or destructuring. Arrays are indexed with `values[i]`, which is bounds-checked, or `values.get(i)`, which returns an `Option`. The length of an array is part of its type, so `[i32; 3]` and `[i32; 4]` are different types. A `Vec<T>` is the growable alternative and owns a heap allocation.'),
      rust(String.raw`fn main() {
    let pair = (3, 7);
    let (left, right) = pair;
    let values = [10, 20, 30];
    let first = values[0];
    let missing = values.get(9);

    println!("{left} {right} {first}");
    println!("missing: {missing:?}");
}`, 'A tuple mixes types; an array repeats one type. Indexing panics on a bad position, while get returns None.'),
      p('Rust is expression-oriented. A block is an expression whose value is its final expression without a semicolon. `if`, `match`, and `loop` can produce values. A semicolon turns an expression into a statement whose value is `()`. This one rule explains a large class of type errors: a function that promises `i32` but ends with `value * 2;` is promising a value and producing unit. `return` is an expression of type `!`, the never type, which can coerce to any expected type.'),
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
    let label = label(85);
    let doubled = {
        let value = 21;
        value * 2
    };
    println!("{label} {doubled}");
}`, 'The if expression is the function’s tail expression; the block is an expression too.'),
      p('A function is a typed contract: parameters name the inputs, the return type names the output, and the body has to produce that output on every path that returns. A function with no return arrow returns `()`. An early `return` exits immediately; a tail expression without a semicolon supplies the final value. The never type `!` describes an expression that does not return at all, such as `panic!` or an infinite loop, which is why it can be used where any type is expected. Keep functions small enough that the contract and the body can be checked against each other in one screen.'),
      rust(String.raw`fn sum_even(values: &[i32]) -> i32 {
    let mut total = 0;
    for &value in values {
        if value % 2 != 0 {
            continue;
        }
        total += value;
    }
    total
}

fn first_negative(values: &[i32]) -> Option<i32> {
    for &value in values {
        if value < 0 {
            return Some(value);
        }
    }
    None
}

fn main() {
    let values = [3, -4, 8, -1];
    println!("{} {:?}", sum_even(&values), first_negative(&values));
}`, 'The loop body updates a mutable local; the early return leaves the function the moment it finds a negative. A slice parameter borrows the caller’s array instead of taking ownership.'),
      p('`for` is the default loop when you are visiting a sequence, because it obtains the iterator and stops at the end without an index to get wrong. `while` repeats while a condition is true, and `loop` repeats until an explicit `break`; a `break` can carry a value out of a `loop`, which makes it useful for “search until found.” `continue` skips to the next iteration. Labels such as `\'outer:` let an inner loop break the outer one, and they are clearer than a boolean flag. Prefer the loop that states the stopping condition most directly.'),
      rust(String.raw`fn main() {
    let mut countdown = 3;
    while countdown > 0 {
        println!("tick {countdown}");
        countdown -= 1;
    }

    let mut items = [10, 20, 30].into_iter();
    let found = loop {
        match items.next() {
            Some(value) if value >= 20 => break value,
            Some(_) => continue,
            None => break -1,
        }
    };
    println!("found {found}");

    let name = Some("rust");
    if let Some(name) = name {
        println!("if let {name}");
    }

    let Some(valid) = name.filter(|text| !text.is_empty()) else {
        println!("empty");
        return;
    };
    println!("let-else {valid}");
}`, 'while checks a condition; loop breaks with a value; if let handles one case; let-else exits when the pattern does not match.'),
      p('`match` is exhaustive: every possible shape of the scrutinee must be handled, and the compiler rejects a missing case rather than letting it become a runtime surprise. Patterns can destructure tuples, arrays, structs, and enums; guards add a condition with `if`; ranges and alternatives reduce repetition. A binding inside a pattern moves or borrows according to the value, so pattern syntax and ownership are the same subject. `if let` and `while let` are match expressions for the one-case-is-interesting situation, and `let-else` makes the unhappy path exit early instead of nesting the happy path.'),
      rust(String.raw`fn describe(value: Option<i32>) -> String {
    match value {
        Some(n) if n < 0 => format!("negative {n}"),
        Some(0) => String::from("zero"),
        Some(n) => format!("positive {n}"),
        None => String::from("missing"),
    }
}

fn main() {
    for value in [Some(-2), Some(0), Some(7), None] {
        println!("{}", describe(value));
    }
}`, 'The guard narrows the first arm; the remaining arms cover every value Option can hold. The compiler checks that nothing was forgotten.'),
      p('Numeric casts use `as` and are deliberately explicit. An integer-to-integer cast truncates the high bits, so `300u16 as u8` is 44. A float-to-integer cast truncates toward zero and saturates at the integer bounds in modern Rust; it does not panic. An integer-to-float cast can lose precision for large values. `as` is a low-level tool, not a validation function. When values come from outside the program, use `TryFrom` or an explicit range check before casting.'),
      p('Overflow is a policy, not a single behaviour. In debug builds, runtime overflow panics. In release builds, it wraps by default. Const evaluation rejects an overflow it can see. The standard library offers `checked_add` (returns `Option`), `saturating_add` (clamps), `wrapping_add` (wraps), and `overflowing_add` (returns the value and a bool). Choosing one is a design decision: a counter may saturate, a hash may wrap, and untrusted input should usually be checked. Never rely on the profile to express your intent.'),
      rust(String.raw`fn main() {
    let max = u8::MAX;
    println!("{}", max.checked_add(1).unwrap_or(0));
    println!("{}", max.saturating_add(1));
    println!("{}", max.wrapping_add(1));
    println!("{:?}", 300u16 as u8);
}`, 'The same overflow has four reasonable outcomes. Make the policy visible in the method name.'),
      note('Under the hood: padding, niches, and size', 'A struct’s default layout may reorder fields to reduce padding. `size_of::<T>()` includes that padding and can be larger than the sum of the fields. A `u8` followed by a `u64` needs alignment padding so the `u64` starts at an eight-byte boundary. `Option<&T>` can use the null pointer bit pattern as `None`, so it is pointer-sized; that unused pattern is called a niche. `repr(C)` fixes field order for FFI, but it can make the type larger. Do not infer layout from declaration order unless you asked for that guarantee.', 'note'),
      note('From another language: types as contracts', 'JavaScript has one number type, a double, and Python and Ruby integers grow without a machine width. Go has explicit widths and zero values; Rust also requires initialization before use. C lets you cast freely and leaves overflow undefined for signed integers; Rust defines the profile-dependent behaviour and gives you explicit checked operations. The friction of choosing a width is the point: it forces you to say what the domain can contain before the program runs.', 'note'),
      broken(String.raw`fn main() {
    let count: i32 = "three";
    println!("{}", count);
}`, 'E0308: mismatched types. Expected i32, found &str. Rust will not parse a string into an integer implicitly; use parse with an explicit target type.'),
      quiz('What does a semicolon at the end of a block’s final expression do?', ['Returns the expression', 'Turns the block value into unit', 'Clones the value', 'Makes the expression public'], 1, 'The semicolon converts the expression to a statement, so the block evaluates to ().'),
      quiz('Which op is the right choice when an untrusted value must never overflow?', ['wrapping_add', 'saturating_add', 'checked_add', 'Ordinary + in release'], 2, 'checked_add returns Option and forces the caller to handle the out-of-range case.'),
      quiz('Why can Option<&T> be the same size as &T?', ['Option stores a length', 'A null pointer is an unused reference pattern', 'References are always boxed', 'Option is a compiler keyword'], 1, 'The optimizer uses the invalid null pointer bit pattern as the None variant, a niche optimization.'),
      quiz('What does a loop with a value-carrying break expression produce?', ['Unit, always', 'The value supplied to break', 'The number of iterations', 'A panic'], 1, 'A loop is an expression; break value leaves the loop and becomes its result, so the loop can initialize a binding.'),
      retrieval('Explain why `let x: u8 = 300` fails while `300u16 as u8` compiles, and what value the cast produces.', 'The literal 300 is outside u8’s range, and const evaluation rejects a value that cannot inhabit the type. The cast explicitly asks for truncation: 300 is 0b1_0010_1100, and keeping the low eight bits gives 0b0010_1100, or 44. A cast is a bit-level request, not a range check.', 'Write 300 in binary and keep the low eight bits.'),
      drill([
        'Declare one value of each scalar kind and print its size with size_of.',
        'Create a tuple with mixed types and destructure it in a let binding; then index an array out of bounds and read the panic.',
        'Compute u8::MAX + 1 with checked_add, saturating_add, wrapping_add, and overflowing_add.',
        'Shadow a &str binding with its character count and explain why the type may change.'
      ]),
      lab(
        'Book Lab · Shadow, do not mutate',
        'Start with width = 4. Shadow it with double its value, then print width * 5. The answer is 40.',
        'let width = 4;\n// Shadow width with double its value, then print width * 5.\n',
        '40',
        ['A second `let width` is a new binding that hides the first.', 'The new binding is 8, so the print is 8 * 5.'],
        'let width = 4;\nlet width = width * 2;\nprintln!("{}", width * 5);',
        'Shadowing creates a new binding and may change its type. `mut` changes the value of one binding; shadowing changes which binding a name refers to.'
      ),
      mission([
        'Minutes 0-15: run the scalar and compound examples; change one width and predict the output first.',
        'Minutes 15-35: write a small program that computes a total in u8, then make the overflow explicit with three policies.',
        'Minutes 35-55: create a tuple and an array, index both, and read what happens when an index is invalid.',
        'Minutes 55-80: solve the integer-bounds problem. Decide whether the result should clamp, check, or wrap before coding.',
        'Minutes 80-100: answer the retrieval prompt from memory and explain why a cast is not validation.'
      ]),
      bookMap('chapters 3.1–3.5', 'Chapter 3.2 covers scalar and compound types; 3.3 covers functions, 3.5 covers control flow, and overflow is described alongside the integer types.')
    ],
    checkpoint: checkpoint(
        'Start with x = 5, shadow it with double its value, then print x + 1.',
        'let x = 5;\nlet x = x + 1;\nprintln!("{}", x);',
        '11',
        ['The second binding should be x * 2.', 'Add one only in the print.'],
        'let x = 5;\nlet x = x * 2;\nprintln!("{}", x + 1);'
      ),
    problem: 'rsd-02-integer-bounds'
  },
  {
    id: 'rsd-03-ownership',
    title: 'Seminar 03 · Ownership is a resource plan',
    summary: 'Follow every allocation from owner to drop, distinguish moves from copies and clones, and design function signatures that say who is responsible for a value.',
    level: 'beginner',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Ownership', 'Moves', 'Drop', 'Clone'],
    objectives: [
      'State and apply the three ownership rules to strings, vectors, and user types.',
      'Distinguish a move from a Copy, a clone, and a partial move.',
      'Use drop order, mem::take, and mem::replace to express resource transitions.'
    ],
    sections: [
      p('Ownership is usually taught as a list of prohibitions. A more useful model is a resource plan: every value that owns something outside the stack needs exactly one responsible party, and the compiler tracks that responsibility statically. For a `String`, the stack part is a pointer, length, and capacity; the bytes live on the heap. A move copies the three-word header and transfers responsibility for the bytes. It does not copy the bytes, and it does not leave two owners. When the new owner goes out of scope, exactly one drop frees the buffer.'),
      p('The three rules are short. Every value has exactly one owner. There can be only one owner at a time. When the owner goes out of scope, the value is dropped. The rules are checked at compile time, so there is no runtime reference count and no garbage collector. The price is that ownership must be visible in function signatures: a function that takes `String` consumes the caller’s value, while a function that takes `&str` only borrows it.'),
      rust(String.raw`fn main() {
    let first = String::from("Rust");
    let second = first;
    println!("{}", second);
    // println!("{}", first); // E0382: first was moved
}`, 'The assignment moves the String header. The heap buffer stays at the same address; the source binding becomes invalid.'),
      p('Some types are `Copy`: integers, floats, booleans, characters, shared references, and tuples or arrays made entirely of Copy types. Assignment copies the bits and both bindings remain usable. Owning types such as `String`, `Vec<T>`, and `Box<T>` are not Copy because a bitwise duplicate would create two owners of one allocation. `Clone` is the explicit alternative. For a String it allocates a new buffer and copies every byte; for a Vec it clones every element. The compiler never inserts a hidden clone, which is why clone is a visible cost.'),
      rust(String.raw`fn main() {
    let number = 5;
    let copy = number;
    println!("{} {}", number, copy);

    let original = String::from("hi");
    let cloned = original.clone();
    println!("{} {}", original, cloned);
}`, 'Copy is implicit and cheap for plain data. Clone is explicit and may allocate.'),
      p('Passing a value into a function moves it; returning it moves it back. That makes every signature an ownership decision. A function that consumes a String can store it, transform it, or return it. A function that borrows a String leaves the caller in control. A function that returns a reference needs a lifetime relationship to its input; a function that returns an owned value creates or transfers ownership. When an API forces callers to clone, the signature is often wrong, not the callers.'),
      rust(String.raw`fn shout(text: &str) -> String {
    text.to_uppercase()
}

fn keep(text: String) -> String {
    text
}

fn main() {
    let original = String::from("rust");
    let loud = shout(&original);
    let returned = keep(original);
    println!("{loud} {returned}");
}`, 'Borrow when the function only reads; consume when it needs to own or return the value.'),
      p('Drop order is deterministic. Local variables drop in reverse declaration order at the end of their scope. Struct fields drop in declaration order. `std::mem::drop(value)` moves a value into a function that does nothing, ending its life early. A custom `Drop` implementation runs when the owner goes away, including during unwinding after a panic unless the build aborts. This is how a file handle, lock guard, or temporary directory gets cleaned up without a `finally` block.'),
      p('A partial move happens when a field is moved out of a struct. The remaining fields are still usable individually, but the whole struct is no longer usable because it is incomplete. `mem::take(&mut value)` replaces a value with its default and returns the old one; `mem::replace(&mut value, new)` swaps in a new value and returns the old one. These are the tools for state transitions without cloning: take the buffer out, pass it on, put a fresh one back.'),
      rust(String.raw`use std::mem;

fn main() {
    let mut buffer = String::from("draft");
    let taken = mem::take(&mut buffer);
    println!("taken={taken} buffer={buffer}");

    let old = mem::replace(&mut buffer, String::from("next"));
    println!("old={old} buffer={buffer}");
}`, 'take uses Default to leave an empty value; replace supplies the replacement explicitly.'),
      note('Under the hood: moves are memcpy plus a liveness fact', 'A move of a String copies its 24-byte header on a 64-bit target; the heap pointer does not change. The compiler marks the source place uninitialized and rejects any later read. The optimizer can often eliminate the copy entirely. A clone of a String allocates a new buffer and copies every byte, so its cost is O(n) in the text. `Box<T>` moves the pointer, not the T. `Rc<T>` is an explicit shared-ownership opt-in with a reference count; it is not the default because the count is runtime work.', 'note'),
      note('From another language: aliases and destruction', 'JavaScript, Python, and Ruby let many names point at one mutable object and rely on a garbage collector to decide when it dies. C gives you manual free and lets a double free corrupt the heap. Go has a garbage collector and no ownership annotations. Rust makes the resource plan part of the type system: a move makes the old name invalid, and one owner means one drop. When one owner is genuinely insufficient, Rc, Arc, and RefCell are deliberate escape hatches with visible costs.', 'note'),
      broken(String.raw`fn main() {
    let first = String::from("Rust");
    let second = first;
    println!("{}", first);
}`, 'E0382: borrow of moved value: `first`. The note points at the move and at the later borrow. The compiler is showing the two points in the resource plan that cannot both be true.'),
      quiz('Which type is Copy?', ['String', 'Vec<i32>', 'i32', 'Box<i32>'], 2, 'i32 is plain data with no allocation, so assignment copies it. The other types own a resource.'),
      quiz('What does String::clone do?', ['Moves the original', 'Allocates a new buffer and copies the bytes', 'Returns a &str', 'Frees the original'], 1, 'Clone for String creates an independent heap allocation, leaving the original valid.'),
      quiz('What is a partial move?', ['Moving half of a String', 'Moving one field out of a struct', 'Cloning a field', 'Dropping a value early'], 1, 'After a field is moved, the remaining fields are usable individually but the whole struct is not.'),
      retrieval('Trace `let a = String::from("rust"); let b = a; let c = b; drop(c);`. Who owns the buffer at each step, what is usable at the end, and when is the heap freed?', 'String::from allocates and a owns it. Assigning b moves ownership to b and invalidates a. Assigning c moves ownership to c and invalidates b. drop(c) moves c into drop and frees the buffer immediately. At the end a and b are invalid; no double free is possible because only one owner ever existed.', 'Name the owner after each line, not every name in scope.'),
      drill([
        'Move a String into a function that returns it, then print the returned value.',
        'Clone a String, mutate the clone, and prove the original is unchanged.',
        'Create a struct with two String fields, move one field out, and observe which uses still compile.',
        'Use mem::take to empty a String in a loop while keeping its allocation for reuse.'
      ]),
      lab(
        'Book Lab · Move a String',
        'Create the String "Rust", move it into a second binding, and print the second binding. Do not clone.',
        'let first = String::from("Rust");\n// Move first into second, then print second.\n',
        'Rust',
        ['Assignment of a String moves ownership.', 'After the move, the first binding cannot be used.'],
        'let first = String::from("Rust");\nlet second = first;\nprintln!("{}", second);',
        'A move transfers the heap buffer and invalidates the source binding. One owner means one drop, which is how Rust prevents double free without a garbage collector.'
      ),
      mission([
        'Minutes 0-15: run the move and clone examples; add a print of the moved-from binding and read E0382 in full.',
        'Minutes 15-35: write one function that consumes a String and one that borrows a &str; explain which caller survives.',
        'Minutes 35-55: add a Drop implementation to a small struct and record the drop order of three bindings.',
        'Minutes 55-80: solve the move-ledger problem without cloning any token.',
        'Minutes 80-100: answer the retrieval trace from memory and explain why the compiler never inserts a hidden clone.'
      ]),
      bookMap('chapter 4.1', 'Chapter 4.1 introduces ownership, moves, and the stack versus the heap.')
    ],
    checkpoint: checkpoint(
        'Create the String "Rust", move it into a second binding, and print the second binding’s length.',
        'let first = String::from("Rust");\nlet second = first;\nprintln!("{}", first.len());',
        '4',
        ['After the move, first no longer owns the String.', 'Print second.len() instead.'],
        'let first = String::from("Rust");\nlet second = first;\nprintln!("{}", second.len());'
      ),
    problem: 'rsd-03-move-ledger'
  },
  {
    id: 'rsd-04-borrowing',
    title: 'Seminar 04 · Borrowing is a proof about aliasing',
    summary: 'Learn the one aliasing rule behind the borrow checker, use slices and reborrows fluently, and predict exactly when a borrow ends under non-lexical lifetimes.',
    level: 'beginner',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Borrowing', 'Slices', 'References', 'NLL'],
    objectives: [
      'Use shared and mutable references correctly and explain the exclusivity rule.',
      'Predict borrow lifetimes with non-lexical lifetimes and reborrowing.',
      'Choose &str, &String, &[T], and split_at deliberately in function signatures.'
    ],
    sections: [
      p('Ownership without borrowing would make every read-only function take the value away. Borrowing is the lending layer. A reference lets another part of the program use a value without becoming its owner, and the compiler proves that the loan never outlives the value or conflicts with a mutation. The whole rule fits in one sentence: at any moment, a value has either any number of shared references or exactly one mutable reference, never both.'),
      p('A shared reference is `&T`; a mutable reference is `&mut T`. Reading through a shared reference is always allowed. Writing requires a mutable reference and a mutable binding. The restriction is not only about threads; it is about local reasoning. If a shared reference is live, the value cannot change underneath it. If a mutable reference is live, nobody else can read or write concurrently. That is the same discipline that prevents iterator invalidation, enforced before the program runs.'),
      rust(String.raw`fn word_count(text: &str) -> usize {
    text.split_whitespace().count()
}

fn main() {
    let sentence = String::from("borrow the value");
    let count = word_count(&sentence);
    println!("{count} words in {sentence}");
}`, '&sentence coerces from &String to &str. The function reads and the caller keeps ownership.'),
      p('A slice is a borrowed view into a sequence. `&str` is a view into UTF-8 text; `&[T]` is a view into an array or vector. A slice carries a pointer and a length, so indexing is bounds-checked. Prefer slice parameters in read-only functions: `&str` accepts a String, a literal, or a slice, while `&String` accepts only a String. `&[T]` accepts an array, a Vec, or a subslice without forcing the caller to pass ownership.'),
      rust(String.raw`fn total(values: &[i32]) -> i32 {
    values.iter().sum()
}

fn main() {
    let array = [1, 2, 3];
    let vector = vec![4, 5, 6];
    println!("{}", total(&array));
    println!("{}", total(&vector));
}`, 'A slice parameter accepts both arrays and vectors; the function never needs to own either.'),
      p('Non-lexical lifetimes changed the ergonomics of borrowing. A borrow ends at its last use, not necessarily at the closing brace. You can take a shared reference, print it, and then mutate the original because the borrow is dead by the time the mutation begins. When an error says a borrow is still active, look for a later use of the reference, not just the braces. The borrow checker is doing a liveness analysis, not matching indentation.'),
      rust(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    println!("{}", first);
    values.push(4);
    println!("{:?}", values);
}`, 'The shared borrow ends at the print, so the later push is an exclusive mutation with no live reader.'),
      p('Reborrowing lets a mutable reference be lent temporarily. Passing `&mut *reference` creates a new borrow with a shorter lifetime instead of moving the original reference. The compiler inserts many reborrows automatically at call sites, which is why a function taking `&mut T` can be called repeatedly with the same mutable reference. What it will not do is let two live mutable references alias, because both could write and the optimizer could not reason about either.'),
      p('Returning a reference requires a lifetime relationship. `fn first_word(text: &str) -> &str` compiles because lifetime elision assigns the output the lifetime of the single input reference. With two input references, elision cannot choose, and you must annotate which one the output borrows from. Returning a reference to a local is rejected because the local is dropped at the end of the function; return an owned String when the value must outlive its source. `split_at` is a useful example: it returns two slices borrowed from the same input, so both remain tied to the original.'),
      rust(String.raw`fn split_once(text: &str, at: usize) -> (&str, &str) {
    text.split_at(at)
}

fn main() {
    let text = "ownership";
    let (left, right) = split_once(text, 4);
    println!("{left}|{right}");
}`, 'Both returned slices borrow from text; the caller must keep text alive while either slice is used.'),
      note('Under the hood: references are pointers with a proof', 'A reference is a non-null, aligned pointer that the compiler knows is valid for its lifetime. A slice is a fat pointer: an address plus a length. Ordinary references carry no runtime reference count, so borrowing is zero-cost at runtime. `RefCell` and `Rc` are the opt-ins that add counters or runtime checks. The borrow checker operates on MIR, the mid-level IR, and uses a liveness analysis rather than a lexical scope. Optimization can then assume that `&mut T` is unique, which is a powerful aliasing fact.', 'note'),
      note('From another language: aliasing is the hidden variable', 'JavaScript, Python, and Ruby let any number of names alias one mutable object, so mutation through one name is visible through all. Go has pointers but no compile-time aliasing rule. C++ references are aliases with no exclusivity guarantee. Rust’s `&mut` is unusual: it is a compile-time promise that no other live reference can observe the value. That promise is why iterator invalidation and data races can be rejected before runtime, and why the compiler can optimize through a mutable reference.', 'note'),
      broken(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{}", first);
}`, 'E0502: cannot borrow `values` as mutable because it is also borrowed as immutable. The push may reallocate the buffer and leave first dangling.'),
      quiz('How many mutable references to one value may be live at once?', ['Any number', 'Exactly one', 'Two, one per thread', 'One per module'], 1, 'Exclusive mutation is the core aliasing rule; a second live mutable reference would allow two writers.'),
      quiz('When does a borrow end under non-lexical lifetimes?', ['At the end of the block', 'At its last use', 'After the first statement', 'Only when dropped'], 1, 'The borrow region extends to its last use, not to the closing brace.'),
      quiz('Why is &str usually a better parameter than &String?', ['It is faster at runtime', 'It accepts more callers without taking ownership', 'It can be mutated', 'It avoids UTF-8 validation'], 1, '&str accepts String, literals, and slices; &String unnecessarily narrows the contract.'),
      retrieval('State the borrowing rules and explain why moving the print before the push makes the vector example compile.', 'A value may have many shared references or exactly one mutable reference, never both at once, and every reference must be valid. In the rejected order, first is still used after push, so the shared borrow is live while the vector may reallocate. Moving the print before the push ends the borrow at its last use, leaving the mutation exclusive and safe.', 'Put the uses on a timeline and mark where each borrow starts and ends.'),
      drill([
        'Write a function that takes &str, call it with a String and a literal, and explain why both work.',
        'Take a mutable borrow, mutate through it, end the borrow, then read the value in a separate statement.',
        'Slice the middle of a vector with &values[1..3], print it, then mutate after the slice’s last use.',
        'Call split_at on a string at several boundaries and explain why an invalid UTF-8 boundary would panic.'
      ]),
      lab(
        'Book Lab · Mutate through a borrow',
        'Start with total = 0. Use a mutable borrow to add 5, end the borrow, then print total. The answer is 5.',
        'let mut total = 0;\n// Borrow total mutably, add 5, then print it.\n',
        '5',
        ['Use `&mut total`; the binding must be mutable.', 'Dereference the borrow with `*add += 5`.'],
        'let mut total = 0;\n{\n    let add = &mut total;\n    *add += 5;\n}\nprintln!("{}", total);',
        'A mutable borrow is exclusive while it is live. Here it ends after its last use, before the print; the braces merely make the scope explicit.'
      ),
      mission([
        'Minutes 0-15: run the shared-borrow example; change the parameter to &String and note which call sites stop compiling.',
        'Minutes 15-35: write a function that increments through &mut i32. Call it twice with the same binding.',
        'Minutes 35-55: reproduce E0502, then fix it two ways: move the read earlier and clone the value. Compare costs.',
        'Minutes 55-80: solve the borrow-window problem with a moving window and no unnecessary allocation.',
        'Minutes 80-100: answer the retrieval prompt from memory and explain why a returned &str cannot outlive its source.'
      ]),
      bookMap('chapters 4.2–4.3', 'Chapter 4.2 covers references and borrowing; 4.3 covers slices.')
    ],
    checkpoint: checkpoint(
        'Start with total = 0. Add 10 through a mutable borrow inside a scope, then print total.',
        'let mut total = 0;\n{\n    let add = &total;\n    *add += 10;\n}\nprintln!("{}", total);',
        '10',
        ['A mutable borrow needs &mut total.', 'Dereference with *add += 10.'],
        'let mut total = 0;\n{\n    let add = &mut total;\n    *add += 10;\n}\nprintln!("{}", total);'
      ),
    problem: 'rsd-04-borrow-window'
  },
  {
    id: 'rsd-05-shapes',
    title: 'Seminar 05 · Structs, enums, and invariants you cannot forget',
    summary: 'Model data with named fields and payload variants, attach behaviour through receivers, and use the type system to make invalid combinations hard to construct.',
    level: 'beginner',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Structs', 'Enums', 'Methods', 'Option'],
    objectives: [
      'Choose named-field, tuple, and unit structs from the shape of the domain.',
      'Use self, &self, and &mut self deliberately and derive only the traits that are honest.',
      'Represent alternatives with enums, handle Option exhaustively, and encode invariants in constructors.'
    ],
    sections: [
      p('A struct is a product type: a value has every field at once. An enum is a sum type: a value is exactly one variant, and a variant may carry its own data. Most domain models are combinations of the two. A `Rectangle` is a product of width and height; a `Shape` is a sum of circle, rectangle, and point variants. Once you see data as products and sums, the compiler becomes a collaborator in keeping invalid combinations out.'),
      p('A named-field struct documents each field at the use site. A tuple struct names the whole value but not its fields, which is useful for newtypes such as `Meters(u32)`. A unit struct carries no data and is useful as a marker or a stateless parser. Field order is not a public guarantee unless you use `repr(C)`; the default layout may reorder fields to reduce padding.'),
      rust(String.raw`struct Meters(u32);
struct Rectangle {
    width: u32,
    height: u32,
}
struct Marker;

fn main() {
    let distance = Meters(42);
    let rectangle = Rectangle { width: 4, height: 5 };
    let _marker = Marker;
    println!("{} {} {}", distance.0, rectangle.width, rectangle.height);
}`, 'The tuple struct names the concept; the named struct names the fields; the unit struct carries only its type.'),
      p('Methods live in an `impl` block. An associated function has no receiver and is called as `Rectangle::new(...)`. A method has a receiver: `&self` reads, `&mut self` edits, and `self` consumes. The receiver is an ownership decision, not a style choice. `&self` lets the caller use the value again; `self` says the operation ends the value’s useful life, such as converting it into another type.'),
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

    fn into_square(self) -> Rectangle {
        Rectangle { width: self.width, height: self.width }
    }
}

fn main() {
    let mut rectangle = Rectangle::new(4, 5);
    println!("{}", rectangle.area());
    rectangle.scale(2);
    let square = rectangle.into_square();
    println!("{}", square.area());
}`, 'The same data supports reading, editing, and consuming. Each receiver tells the caller what survives the call.'),
      p('Derive asks the compiler to generate a trait implementation from the structure of the type. `Debug` gives the programmer-facing `{:?}` form; `Display` must be written by hand because only you know what a human should see. `Clone`, `Copy`, `PartialEq`, `Eq`, `Hash`, and `Default` are the common derives. Derive only what is semantically true: a type with a heap allocation should not be `Copy`, and a type with a secret should not derive `Debug` without thinking about what it prints.'),
      p('Enums carry the data that only makes sense for a variant. `Shape::Circle(f64)` has a radius; `Shape::Rectangle { width, height }` has dimensions; `Shape::Point` has none. Matching destructures the variant and proves the other cases are handled. Adding a variant later turns every incomplete match into a compile error, which is the point: the compiler finds every decision that needs revisiting.'),
      rust(String.raw`enum Shape {
    Circle(f64),
    Rectangle { width: f64, height: f64 },
    Point,
}

fn area(shape: &Shape) -> f64 {
    match shape {
        Shape::Circle(radius) => 3.14159 * radius * radius,
        Shape::Rectangle { width, height } => width * height,
        Shape::Point => 0.0,
    }
}

fn main() {
    let shapes = [Shape::Circle(2.0), Shape::Rectangle { width: 3.0, height: 4.0 }, Shape::Point];
    for shape in &shapes {
        println!("{:.2}", area(shape));
    }
}`, 'Each variant is a constructor with its own payload shape. Matching is how the payload becomes usable.'),
      p('`Option<T>` is an enum with `Some(value)` and `None`. It replaces null with a case the compiler makes you handle. Use `match` when both cases matter, `if let` for one case, `while let` for a loop that ends when the value disappears, `let ... else` for an early exit, and `?` to propagate absence to a caller that returns Option. `unwrap` is a decision to panic; `expect` adds the reason. Neither is wrong everywhere, but both should be deliberate.'),
      p('A constructor is the right place to enforce an invariant. If a `Range` must have `start <= end`, make the fields private and expose `Range::new(start, end) -> Option<Range>` or `Result`. If every `Email` must contain one `@`, parse in `Email::parse` and return a `Result`. The type system cannot prove arbitrary business rules, but it can ensure that the only ways to create a value go through the check. This is the practical version of “make illegal states unrepresentable”.'),
      note('Under the hood: tags, niches, and layout', 'An enum is usually a tag plus enough space for the largest variant. `Option<&T>` can use the null pointer bit pattern as None, so it is pointer-sized; that unused pattern is a niche. `Option<u32>` normally needs a separate tag because every u32 bit pattern is valid. Struct field order may be reordered for alignment; use size_of and align_of to measure rather than guessing. `#[repr(C)]` fixes layout for FFI, not for everyday domain modeling.', 'note'),
      note('Design review: a struct with six booleans', 'Six independent booleans encode 64 combinations, but your domain probably allows three. A better model is an enum whose variants carry exactly the data each state needs. If the states share data, put the shared data in a struct and the state in an enum field. If two fields must change together, make them one type with a constructor that validates the relationship. The compiler can then reject impossible combinations before a test ever runs.', 'note'),
      broken(String.raw`enum Light {
    Red,
    Green,
    Blue,
}

fn action(light: Light) -> &'static str {
    match light {
        Light::Red => "stop",
        Light::Green => "go",
    }
}

fn main() {
    println!("{}", action(Light::Red));
}`, 'E0004: non-exhaustive patterns: `Light::Blue` not covered. Adding a variant turned an incomplete decision into a compile error at the exact place that needs a new arm.'),
      quiz('Which receiver consumes the value?', ['&self', '&mut self', 'self', 'Box<Self>'], 2, 'self takes ownership, so the caller cannot use the value afterward unless it is Copy.'),
      quiz('What does derive(Debug) provide?', ['A user-facing Display form', 'A programmer-facing {:?} representation', 'A default constructor', 'Automatic equality'], 1, 'Debug is the developer representation; Display is a separate, hand-written trait.'),
      quiz('Why is Option<T> safer than a sentinel like -1?', ['It is faster', 'The compiler forces the absence case to be handled', 'It uses less memory always', 'It converts to null automatically'], 1, 'Absence is a separate variant, so the payload cannot be used without handling None.'),
      retrieval('Why should a constructor validate an invariant, and what changes at the call site when it does?', 'The constructor is the only place that can guarantee every instance is valid. If fields are private and construction returns Option or Result, callers must handle the failure before they can obtain the value. That moves the check to the boundary and lets the rest of the program assume the invariant instead of rechecking it everywhere.', 'Think about who is allowed to create the value and what they must prove first.'),
      drill([
        'Add a Triangle variant to Shape and let the compiler list every match that must change.',
        'Rewrite an Option match as if let, then as let-else inside a function returning Option.',
        'Make a Range struct with private fields and a constructor that rejects start > end.',
        'Remove a derive and repair the call sites one trait at a time.'
      ]),
      lab(
        'Book Lab · A Point with a method',
        'Define Point { x: i32, y: i32 } with a sum(&self) -> i32 method. Print the sum of (2, 3).',
        '// Define Point and its sum method, then print the sum of (2, 3).\n',
        '5',
        ['Use `&self` so the point is borrowed, not consumed.', 'Read self.x and self.y inside the method.'],
        'struct Point {\n    x: i32,\n    y: i32,\n}\n\nimpl Point {\n    fn sum(&self) -> i32 {\n        self.x + self.y\n    }\n}\n\nlet point = Point { x: 2, y: 3 };\nprintln!("{}", point.sum());',
        'Methods are ordinary functions with a receiver. &self reads, &mut self edits, and self consumes.'
      ),
      mission([
        'Minutes 0-15: run the struct and enum examples; change one receiver and predict what the caller can do afterward.',
        'Minutes 15-35: model a traffic light with data-carrying variants and match every state.',
        'Minutes 35-55: write a constructor that rejects an invalid range and call it with both valid and invalid input.',
        'Minutes 55-80: solve the shape-registry problem with an enum and a method, not a chain of string comparisons.',
        'Minutes 80-100: answer the retrieval prompt and write one invariant your current project should encode in a type.'
      ]),
      bookMap('chapters 5.1–5.3 and 6.1–6.2', 'Structs and methods are in chapter 5; enums and Option are in chapter 6.')
    ],
    checkpoint: checkpoint(
        'Define a Rectangle with width and height, add an area method, and print the area for width 4 and height 5.',
        'struct Rectangle {\n    width: u32,\n    height: u32,\n}\n// Add an area method and print the area for 4 by 5.',
        '20',
        ['The method should take &self.', 'Construct Rectangle { width: 4, height: 5 }.'],
        'struct Rectangle {\n    width: u32,\n    height: u32,\n}\n\nimpl Rectangle {\n    fn area(&self) -> u32 {\n        self.width * self.height\n    }\n}\n\nlet rectangle = Rectangle { width: 4, height: 5 };\nprintln!("{}", rectangle.area());'
      ),
    problem: 'rsd-05-shape-registry'
  }
];
