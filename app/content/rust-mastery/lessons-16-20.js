import { p, rust, broken, shell, note, quiz, retrieval, drill, mission, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rsm-16-errors',
    title: 'Mission 16 · Errors are values, panics are decisions',
    summary: 'Make failure part of the type, propagate it with ?, and keep panics for the bugs no caller can recover from.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Result', 'Error handling', '?'],
    objectives: [
      'Choose between Result and panic with a rule you can defend.',
      'Use ? and From conversions to propagate errors without losing their cause.',
      'Design a small custom error type and decide what belongs in its source chain.'
    ],
    sections: [
      p('A function signature is a promise. `fn parse_port(text: &str) -> u16` promises a port for every possible input, and that promise is false: the text may not be a number, and the number may not fit in sixteen bits. Most languages let the lie stand and throw something past the caller. Rust refuses. The return type becomes `Result<u16, ParseIntError>`, and every caller must either handle the failure or forward it with a visible decision. Errors stop being weather that happens to you and become data you own.'),
      p('`Result<T, E>` is an ordinary enum with two variants: `Ok(T)` and `Err(E)`. That is the whole mechanism. `?` is not an exception system bolted on top; it is a match that returns early. On `Err(error)`, it evaluates `return Err(From::from(error))`. On `Ok(value)`, it continues with the value. Because `From` is involved, a function can accept several error types as long as one conversion exists into its own error type.'),
      rust(String.raw`fn parse_port(text: &str) -> Result<u16, std::num::ParseIntError> {
    let port: u16 = text.trim().parse()?;
    Ok(port)
}

fn main() {
    for input in ["443", " 8080 ", "70000", "nope"] {
        match parse_port(input) {
            Ok(port) => println!("{:?} -> {}", input, port),
            Err(error) => println!("{:?} -> {}", input, error),
        }
    }
}`, 'The signature admits failure before the body is written. The `?` forwards the parse error unchanged, and `main` decides how to report it.'),
      p('Notice what the caller did not have to do: guess whether the function can fail, inspect a sentinel value, or read documentation. The possibility is in the type. This is also why returning `Result<u16, String>` from a library is a smell: a string erases the cause, makes callers match on prose, and cannot be inspected by `Error::source`. Strings are acceptable at a binary edge where the only consumer is a human; typed errors belong in code that other code calls.'),
      p('A custom error type earns its keep when callers need to distinguish causes. Implement `Display` for the human message and `std::error::Error` for the chain. Implement `From` for each source error so `?` converts automatically instead of forcing a `map_err` at every call site.'),
      rust(String.raw`#[derive(Debug)]
enum PortError {
    NotANumber(std::num::ParseIntError),
    OutOfRange(u32),
}

impl std::fmt::Display for PortError {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            PortError::NotANumber(error) => write!(formatter, "not a number: {}", error),
            PortError::OutOfRange(value) => write!(formatter, "port {} is out of range", value),
        }
    }
}

impl std::error::Error for PortError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            PortError::NotANumber(error) => Some(error as &(dyn std::error::Error + 'static)),
            PortError::OutOfRange(_) => None,
        }
    }
}

impl From<std::num::ParseIntError> for PortError {
    fn from(error: std::num::ParseIntError) -> Self {
        PortError::NotANumber(error)
    }
}

fn parse_port(text: &str) -> Result<u16, PortError> {
    let value: u32 = text.trim().parse()?;
    if value == 0 || value > 65535 {
        return Err(PortError::OutOfRange(value));
    }
    Ok(value as u16)
}

fn main() {
    for input in ["443", "0", "70000", "x"] {
        println!("{:?} -> {:?}", input, parse_port(input));
    }
}`, 'The `?` on parse works because `From<ParseIntError>` exists. The source method preserves the underlying cause for error reporters.'),
      note('Under the hood', '`?` is defined in terms of the `Try` trait: it matches the residual (the `Err` or `None` case), converts it with `From`, and returns early. There is no unwinding and no hidden allocation. `Box<dyn Error>` works with `?` because the standard library provides blanket conversions: any `E: Error + \'static` can become `Box<dyn Error>`, and any `E: Error + Send + Sync + \'static` can become `Box<dyn Error + Send + Sync>`; the box is the only allocation. A panic is a different mechanism: it unwinds the stack, runs destructors, and either aborts the process or is caught at a `catch_unwind` boundary. Panics are not part of a function type, which is exactly why they must not be used for expected failure.'),
      quiz('What does the ? operator do when it receives an Err value?', [
        'It panics with the error message',
        'It converts the error with From and returns it to the caller',
        'It logs the error and retries the expression',
        'It turns the error into None'
      ], 1, 'On Err, `?` evaluates `return Err(From::from(error))`. The enclosing function must be able to represent that error.'),
      p('Panics are for violated invariants: an index that should have been checked, a match arm that should be unreachable, a configuration that makes continuing meaningless. They are a statement that the program has a bug, not that the input was unlucky. `unwrap` is a panic with no explanation; `expect` is a panic with a reason. Both are claims. A claim in a prototype is fine; a claim in a library is a contract you have not validated. `unwrap_or`, `unwrap_or_else`, `ok_or`, and `ok_or_else` are the non-panicking ways to leave the Result world when a fallback is genuinely acceptable.'),
      broken(String.raw`fn double(text: &str) -> i32 {
    let value: i32 = text.parse()?;
    value * 2
}

fn main() {
    println!("{}", double("21"));
}`, 'rustc reports E0277: the `?` operator can only be used in a function that returns Result or Option. The return type, not the parse, is the problem.'),
      p('The fix is not to wrap the expression in `unwrap`. It is to decide who owns the failure. Either `double` returns `Result<i32, ParseIntError>` and its caller decides, or the conversion belongs at the edge and `double` accepts an already-parsed integer. Pushing the decision upward keeps the failure visible; pulling the conversion downward keeps the core total. Both are honest; `unwrap` in the middle is usually neither.'),
      rust(String.raw`fn main() -> Result<(), Box<dyn std::error::Error>> {
    let value: i32 = "42".parse()?;
    println!("{}", value);
    Ok(())
}`, 'A main that returns Result prints the Debug form of an error and exits with a non-zero status. The happy path stays linear.'),
      p('`Box<dyn Error>` is the pragmatic choice for application glue: it accepts any error, keeps the chain, and costs one allocation. It is a poor choice for a library API because it erases the variants a caller might want to match. A useful rule: libraries expose a concrete error enum; applications compose with `Box<dyn Error>` or an ecosystem error crate.'),
      quiz('When is a panic the right choice?', [
        'When a file is missing',
        'When user input fails to parse',
        'When an internal invariant is broken and no caller can recover',
        'When a network request times out'
      ], 2, 'Recoverable, expected failures belong in Result. A panic signals a bug or an unrecoverable invariant violation.'),
      note('From another language', 'JavaScript and Python throw exceptions that can pass through any number of frames without appearing in a signature. Go returns `(value, error)` pairs, but nothing forces the caller to check the error. Rust makes the error part of the return type and marks Result as `#[must_use]`, so ignoring it is a warning at minimum. The mental shift is not "Rust has exceptions too"; it is "failure is a value, and `?` is the shortest honest way to pass it along."'),
      retrieval('Why does `?` require a From conversion, and what does that requirement buy the author of a library?', 'Because `?` must turn the callee error into the caller error type, it requires `From<SourceError> for CallerError`. That gives the library author a single, explicit place to define how causes map into the public error enum. Callers get a typed error they can match, while the internal source error stays available through the Error source chain instead of being flattened into a string.', 'Think about two functions with different error types, and who decides how one becomes the other.'),
      drill([
        'Change the first example so `parse_port` returns a custom error with a distinct OutOfRange variant, and print the Debug form for each input.',
        'Write a function that parses two integers and returns their sum as a Result with a String error; use `?` twice and a single `map_err` at each parse.',
        'Replace one `unwrap` in your own code with `expect` plus a sentence that states the invariant, then decide whether the invariant is actually guaranteed.'
      ]),
      mission([
        'Spend 10 minutes running every example and predicting each output before you run it.',
        'Write the retrieval answer from memory, then compare it with the model answer and note the missing word.',
        'Build the custom PortError version yourself without copying, including the Display and source impls.',
        'Solve the linked problem with no hints. Test the empty and malformed inputs before you submit.',
        'Finish with a three-sentence summary: what Result represents, what ? does, and when you would panic instead.'
      ]),
      bookMap('chapter 9', 'The standard library documentation for std::error::Error is the reference for source chains and trait objects.'),
    ],
    checkpoint: checkpoint(
      'Make `parse_number` return `Result<i32, String>` and use `?` after converting the parse error. Print the Ok value for the text 5.',
      'fn parse_number(text: &str) -> Result<i32, String> {\n    let value: i32 = text.parse()?;\n    Ok(value)\n}',
      '5',
      ['The parse error is ParseIntError, not String, so `?` needs a conversion.', 'Use map_err to turn the parse error into a String before the ?.'],
      'fn parse_number(text: &str) -> Result<i32, String> {\n    let value: i32 = text.parse().map_err(|_| String::from("not a number"))?;\n    Ok(value)\n}\n\nmatch parse_number("5") {\n    Ok(value) => println!("{}", value),\n    Err(error) => println!("{}", error),\n}'
    ),
    problem: 'rsm-parse-total'
  },
  {
    id: 'rsm-17-smart-pointers',
    title: 'Mission 17 · Smart pointers: buy exactly the power you need',
    summary: 'Use Box for indirection, Rc for shared ownership, RefCell for checked mutation, and Weak to break cycles without guessing.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Box', 'Rc', 'RefCell', 'Interior mutability'],
    objectives: [
      'Choose Box, Rc, RefCell, or Weak from the ownership problem rather than from habit.',
      'Explain what each smart pointer adds and what it costs.',
      'Recognise a reference cycle and break it with Weak.'
    ],
    sections: [
      p('Ownership answers one question: who is responsible for freeing this value? Smart pointers answer four harder ones. Where does the value live when its size is not known at compile time, or when it refers to itself? Who shares it when one owner is not enough? Who may mutate it when sharing normally forbids mutation? And who points back without keeping the value alive? Rust has a separate tool for each question, and the craft is buying only the power the problem actually needs.'),
      p('The ladder is worth memorising because every step upward costs clarity. Start with a plain owner, then a borrow, then `Box`, then `Rc`, then `Rc<RefCell<T>>`; use `Arc<Mutex<T>>` only when threads are genuinely involved. If a design needs the top of the ladder everywhere, the data model is usually fighting the problem rather than describing it.'),
      rust(String.raw`#[derive(Debug)]
enum Expr {
    Number(i32),
    Add(Box<Expr>, Box<Expr>),
}

fn evaluate(expr: &Expr) -> i32 {
    match expr {
        Expr::Number(value) => *value,
        Expr::Add(left, right) => evaluate(left) + evaluate(right),
    }
}

fn main() {
    let expr = Expr::Add(
        Box::new(Expr::Number(2)),
        Box::new(Expr::Add(
            Box::new(Expr::Number(3)),
            Box::new(Expr::Number(4)),
        )),
    );
    println!("{}", evaluate(&expr));
}`, 'Without Box, Expr would contain itself and have infinite size. Box fixes the size at one pointer and owns the heap allocation.'),
      p('`Box<T>` is the simplest smart pointer: a unique owner of a heap allocation. It is not a shared reference and it is not a garbage-collected handle. Moving a Box moves the pointer, not the value; dropping it frees the value. It implements `Deref<Target = T>`, so method calls and field access pass through, and `Drop` for the inner value runs exactly once. `Box<dyn Trait>` is the standard way to erase a concrete type while keeping ownership, which is why trait objects and recursive types both reach for it.'),
      broken(String.raw`enum List {
    Cons(i32, List),
    Nil,
}

fn main() {
    let list = List::Cons(1, List::Nil);
}`, 'rustc reports E0072: recursive type List has infinite size, and suggests inserting indirection such as Box, Rc, or a reference.'),
      p('The compiler is not being pedantic. A `List` value would need to contain a `List`, which would need to contain another, with no base case for the layout. A pointer breaks the recursion because its size is known. The same error appears in tree nodes, expression ASTs, and any enum whose variant contains the enum itself.'),
      rust(String.raw`use std::rc::Rc;

fn main() {
    let shared = Rc::new(String::from("config"));
    let first = Rc::clone(&shared);
    let second = Rc::clone(&shared);
    println!("{} {} {}", shared, first, second);
    println!("strong={}", Rc::strong_count(&shared));
}`, 'Rc::clone increments a count; it does not copy the String. The last handle drops the value.'),
      p('`Rc<T>` provides shared ownership on a single thread. Cloning is cheap and gives another immutable handle; the value lives until the last handle disappears. It does not let you mutate through the shared handle, because that would create aliased mutation, the exact thing the borrow checker exists to prevent. `Rc` is also not atomic: its counter is a plain integer, so sharing it across threads is a data race, and the compiler rejects it because `Rc<T>` is not `Send`.'),
      p('When sharing and mutation are both genuinely required, `RefCell<T>` moves the borrow check from compile time to runtime. It hands out `Ref` and `RefMut` guards and keeps a borrow flag. The rules are the same: any number of shared borrows, or exactly one mutable borrow, never both. The difference is that a violation panics at the point of the second borrow instead of failing the build. That is a deliberate trade: more flexibility inside a single-threaded graph, less proof ahead of time.'),
      rust(String.raw`use std::cell::RefCell;

fn main() {
    let log = RefCell::new(Vec::new());
    log.borrow_mut().push("start");
    log.borrow_mut().push("stop");
    println!("{:?}", log.borrow());
}`, 'Each borrow_mut guard is temporary. The flag returns to zero at the end of the statement, which is why the next borrow succeeds.'),
      rust(String.raw`use std::cell::RefCell;

fn main() {
    let value = RefCell::new(1);
    let first = value.borrow();
    let second = value.borrow_mut();
    println!("{} {}", first, second);
}`, 'This compiles and then panics with BorrowMutError: the shared guard is still alive when the mutable borrow is requested.', { runnable: false, label: 'Panics at runtime' }),
      note('Under the hood', '`RefCell` stores a borrow flag next to the value. `borrow` increments it, `borrow_mut` requires it to be zero, and each guard decrements it in Drop. The check is a small runtime cost, not an allocation, and the borrow flag is reset deterministically when the guard is dropped. `Cell<T>` is the lighter sibling for `Copy` values: it replaces the value and returns a copy, so there is no guard and no borrow error. Neither type is thread-safe; `Rc<RefCell<T>>` is a single-threaded construction, and moving it to another thread fails to compile because `Rc` is not Send.'),
      p('`Rc<RefCell<T>>` is the combination people reach for when they want a mutable graph. It works, and it hides two hazards. First, a reentrant borrow can panic in the middle of an operation, leaving partial state; the borrow flag is not a transaction. Second, strong references can form cycles: a parent owns a child, the child owns the parent, and neither count ever reaches zero, so the memory leaks even though Rust has no garbage collector. The fix is to make one direction weak.'),
      rust(String.raw`use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Node {
    name: &'static str,
    parent: RefCell<Weak<Node>>,
    children: RefCell<Vec<Rc<Node>>>,
}

fn main() {
    let parent = Rc::new(Node {
        name: "root",
        parent: RefCell::new(Weak::new()),
        children: RefCell::new(Vec::new()),
    });
    let child = Rc::new(Node {
        name: "leaf",
        parent: RefCell::new(Rc::downgrade(&parent)),
        children: RefCell::new(Vec::new()),
    });
    parent.children.borrow_mut().push(Rc::clone(&child));
    println!("{} -> {}", child.name, child.parent.borrow().upgrade().unwrap().name);
    println!("children={}", parent.children.borrow().len());
}`, 'The parent owns the child strongly; the child points back weakly. upgrade returns None once the parent is gone, instead of keeping it alive.'),
      p('`Weak<T>` is a non-owning handle. It does not contribute to the strong count, and `upgrade` returns `Option<Rc<T>>`: Some while the value lives, None after it has been dropped. Use it for back-edges, caches that may be cleared, and observer lists where the observer should not extend the subject lifetime. A `Weak` that keeps returning None is a design signal: the owner is gone, and the back-edge should not pretend otherwise.'),
      quiz('Which pair matches the job to the tool?', [
        'Box shares ownership across threads; Rc frees automatically',
        'Box provides unique heap ownership; Rc provides shared single-thread ownership',
        'RefCell provides thread safety; Rc provides mutation',
        'Weak keeps a value alive; Box breaks cycles'
      ], 1, 'Box is one owner with indirection. Rc is shared ownership on one thread. Weak is non-owning, and RefCell is runtime-checked mutation.'),
      quiz('What happens when a RefCell borrow is still alive and you request a mutable borrow?', [
        'The compiler rejects the program',
        'The mutable borrow waits until the shared borrow ends',
        'The program panics with BorrowMutError',
        'The value is cloned automatically'
      ], 2, 'RefCell enforces the aliasing rule at runtime: a conflicting borrow panics immediately. The compiler cannot see the conflict because the borrows are dynamic.'),
      note('From another language', 'JavaScript objects are shared mutable references managed by a garbage collector; there is no separate notion of who owns the object. Rust splits the two axes: `Rc` answers who shares it, `RefCell` answers who may mutate it. If you come from C++, Box is close to `std::unique_ptr`, Rc to `std::shared_ptr`, and Weak to `std::weak_ptr`; RefCell has no direct equivalent because C++ trusts you not to alias mutably. If you come from Go or Java, remember that Rc is not a tracing collector: cycles leak unless you break them.'),
      retrieval('You need two owners of one immutable configuration on a single thread, plus one place that appends to a shared log. Which smart pointers do you choose, and why not Arc<Mutex>?', 'Use `Rc<Config>` for the immutable configuration, because sharing read-only data only needs reference counting. Use `Rc<RefCell<Vec<String>>>` for the log if the appenders are in the same thread and need interior mutability. Arc and Mutex are for cross-thread sharing; paying atomic counting and locking on one thread adds cost and contention without adding a guarantee. If the log is only appended from one place, a plain owner with `&mut` is simpler still.', 'Separate the two axes: how many owners, and does anything mutate? Then ask whether threads are involved at all.'),
      drill([
        'Replace one Box in the expression tree with two Rc handles and observe what stops compiling; explain why the enum no longer has a unique owner.',
        'Write a RefCell example that holds two shared borrows at once, then one that panics on a mutable borrow. Predict the panic message before running it.',
        'Sketch a parent-child graph on paper, mark the strong and weak edges, and trace the counts when the parent is dropped.'
      ]),
      mission([
        'Run the expression-tree example and add a Multiplication variant with two boxed children.',
        'Explain the Rc count out loud after each clone, before printing strong_count.',
        'Reproduce the BorrowMutError deliberately, read the message, and then fix it by shortening the first borrow.',
        'Solve the linked problem; build the list by prepending in reverse and trace the boxes on paper.',
        'Write one sentence for each pointer type that states the problem it solves and the price it charges.'
      ]),
      bookMap('chapter 15', 'The standard library docs for Rc, RefCell, and Weak describe the exact runtime checks and counts.'),
    ],
    checkpoint: checkpoint(
      'Create an Rc holding the text shared, clone it once, and print Rc::strong_count for the original. The answer is 2.',
      'use std::rc::Rc;\n\nlet label = Rc::new("shared");\n// Clone the Rc, then print the strong count.',
      '2',
      ['Rc::clone takes a reference to the handle.', 'Rc::strong_count reads the number of strong handles.'],
      'use std::rc::Rc;\n\nlet label = Rc::new("shared");\nlet another = Rc::clone(&label);\nprintln!("{}", Rc::strong_count(&label));\nlet _ = another;'
    ),
    problem: 'rsm-boxed-sum'
  },
  {
    id: 'rsm-18-testing',
    title: 'Mission 18 · Tests as executable specifications',
    summary: 'Write tests whose failures diagnose themselves, organise unit and integration tests, and treat a red test as a precise question.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Testing', 'Cargo', 'Assertions'],
    objectives: [
      'Write focused unit tests and explain what each one claims.',
      'Choose between assert, assert_eq, should_panic, and a Result-returning test.',
      'Organise unit, integration, and documentation tests so each tests the right boundary.'
    ],
    sections: [
      p('A test is not proof. It is a claim that can fail, written in the same language and compiled by the same toolchain as the code it describes. That modesty is the point: a good test turns a vague belief about behaviour into a specific example the machine will re-check after every change. The failure message is the product. A test that fails without telling you which input broke, what you expected, and what you got has wasted the run.'),
      rust(String.raw`fn median(mut values: Vec<i32>) -> i32 {
    values.sort();
    values[values.len() / 2]
}

fn main() {
    assert_eq!(median(vec![3, 1, 2]), 2);
    assert_eq!(median(vec![4, 1, 3, 2]), 3);
    println!("ok");
}`, 'A plain main can host assertions, which is enough to see the mechanism before Cargo is involved.'),
      p('In a Cargo project, `#[test]` marks a function that the test harness runs. A test passes when it returns normally and fails when it panics. Assertions are the usual way to panic, but `panic!` and `unwrap` on an unexpected Err work too. Unit tests normally live in a `#[cfg(test)] mod tests` beside the code, so they can reach private helpers; that is the right boundary for testing an algorithm rather than a public contract.'),
      rust(String.raw`fn median(mut values: Vec<i32>) -> i32 {
    values.sort();
    values[values.len() / 2]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_upper_median() {
        assert_eq!(median(vec![4, 1, 3, 2]), 3);
    }

    #[test]
    #[should_panic(expected = "index out of bounds")]
    fn rejects_an_empty_input() {
        median(Vec::new());
    }
}`, 'The tests module is compiled only for tests. `use super::*` imports the parent module, including private items.', { runnable: false, label: 'Test module' }),
      shell(String.raw`$ cargo test
running 2 tests
test tests::keeps_the_upper_median ... ok
test tests::rejects_an_empty_input ... ok

test result: ok. 2 passed; 0 failed; 0 ignored`, 'Cargo compiles a separate test binary, runs each test, and reports the names that failed.'),
      p('`assert_eq!` is usually better than `assert!` because it prints both sides and a diff. Add a message when the input is not obvious: `assert_eq!(actual, expected, "case {input:?}")`. `assert_ne!` is the same tool for difference. `#[should_panic]` specifies that a function must fail, but by itself it accepts any panic; `#[should_panic(expected = "...")]` narrows it to a message. That message is still coupled to wording, so use it for an invariant you genuinely want to pin, not for every failure path.'),
      p('A test can also return `Result<(), E>` and use `?`. That is convenient when setup is fallible, but the failure usually prints only the error, not the expected and actual values. Prefer explicit assertions for the interesting comparison and reserve Result-returning tests for plumbing that cannot be expressed without early returns.'),
      broken(String.raw`fn main() {
    let actual: i32 = 4;
    let expected: &str = "4";
    assert_eq!(actual, expected);
}`, 'rustc reports E0308: expected &str, found i32. An assertion compares values, not their display forms, so 4 and "4" are different types.'),
      p('The error is useful because it points at the comparison, not at the formatting. If the value under test is a number, keep the expectation a number. If the public behaviour really is text, convert deliberately with `to_string` and assert on strings, accepting that the test now covers formatting as well as arithmetic.'),
      rust(String.raw`fn grade(score: i32) -> &'static str {
    match score {
        90..=100 => "A",
        80..=89 => "B",
        70..=79 => "C",
        _ => "F",
    }
}

fn main() {
    let cases = [(95, "A"), (85, "B"), (72, "C"), (50, "F")];
    for (score, expected) in cases {
        assert_eq!(grade(score), expected, "score {}", score);
    }
    println!("{} cases pass", cases.len());
}`, 'A table of cases keeps the shape of the test visible and makes the failing input part of the message.'),
      note('Under the hood', 'The built-in harness runs each test in its own thread by default, which is fast but means tests that share a file, an environment variable, or a global can race. `cargo test -- --test-threads=1` serialises them. `--nocapture` shows stdout from passing tests. Tests compile with `cfg(test)` enabled, so test-only imports and helpers do not bloat the release binary. Doc tests are extracted from documentation comments and compiled as separate crates that link against your library, which is why they catch examples that no longer type-check.'),
      quiz('A test passes. What have you actually learned?', [
        'The code is correct for every possible input',
        'The specific checked example holds under the current build',
        'The program has no bugs left',
        'The compiler proved the function total'
      ], 1, 'A passing test is evidence for one example, not a proof for all inputs. The value comes from choosing examples that represent the contract.'),
      quiz('Where does an integration test normally live, and what can it call?', [
        'In src/ next to the code; it can call private helpers',
        'In tests/; it sees the crate as an external user and can call only the public API',
        'In benches/; it runs only in release mode',
        'In examples/; it is compiled as documentation'
      ], 1, 'Each file in tests/ is a separate crate that links against your library, so it tests the public surface rather than internals.'),
      note('From another language', 'RSpec, Jest, and Mocha bring their own runners, matchers, and file conventions. Rust ships a harness with the compiler, so a test dependency is optional rather than assumed. Python pytest fixtures have no direct equivalent; Rust tests are plain functions, and shared setup is usually a helper function that returns a value. Go table tests map almost one-to-one onto a slice of tuples and a loop. The biggest adjustment is that assertions are macros with type checking, so a mismatched expectation fails to compile before it fails at runtime.'),
      retrieval('Why is `assert_eq!(actual, expected)` more useful than `assert!(actual == expected)` when a test fails?', '`assert_eq!` prints both values and a diff, so the failure states what was expected, what was produced, and often where they diverge. `assert!` prints only that the condition was false, which forces you to add a message or rerun with extra printing. The comparison macro also requires Debug, which keeps test values inspectable by construction.', 'Think about what you need to see at 2 a.m. when the test is red.'),
      drill([
        'Add a failing case to the grade table and read the exact assertion output before fixing it.',
        'Write a should_panic test for a function that divides by zero, then narrow it with expected.',
        'Move one assertion from main into a #[test] in a Cargo project and run cargo test with a name filter.'
      ]),
      mission([
        'Run the assertion and table examples, predicting the output first.',
        'Write the retrieval answer, then list the three pieces of information a good failure message contains.',
        'Create a small Cargo project with one unit test and one integration test; make each fail once on purpose.',
        'Solve the linked problem and add an empty-input case before trusting the median function.',
        'Summarise the difference between testing a private helper and testing a public contract in two sentences.'
      ]),
      bookMap('chapter 11', 'The Cargo Book chapters on cargo test and the test harness cover filters, ignored tests, and doc tests.'),
    ],
    checkpoint: checkpoint(
      'Assert that 2 + 2 is 4, then print tests pass.',
      '// One assertion, then the success line.\n',
      'tests pass',
      ['assert_eq! takes the expected value first and the actual value second.', 'The success line is a plain println!.'],
      'assert_eq!(4, 2 + 2);\nprintln!("tests pass");'
    ),
    problem: 'rsm-median'
  },
  {
    id: 'rsm-19-crates',
    title: 'Mission 19 · Crates, features, and the dependency you did not write',
    summary: 'Read a manifest as a contract, a lockfile as evidence, and a feature flag as a promise about compatibility.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Cargo', 'Crates', 'Semver'],
    objectives: [
      'Explain what a Cargo version requirement allows and what the lockfile fixes.',
      'Reason about additive features, optional dependencies, and feature unification.',
      'Review a dependency for compatibility, surface area, and supply-chain risk.'
    ],
    sections: [
      p('Every dependency is code you ship but did not write. Cargo makes adding one a single line in a manifest, which is convenient and a little dangerous: the line is a compatibility promise, a build-time contract, and a supply-chain decision at once. Reading it carefully is cheaper than debugging a resolution surprise later.'),
      p('A `Cargo.toml` has a small vocabulary. `[package]` names the crate, its version, its edition, and optionally its minimum supported Rust version. `[dependencies]` lists what the crate needs at runtime. `[dev-dependencies]` are for tests, examples, and benchmarks. `[build-dependencies]` are for a build script. A dependency can be a path, a git revision, or a registry version, and it can enable features or opt out of defaults.'),
      shell(String.raw`cargo new inventory
cargo add serde --features derive
cargo tree
cargo tree -d
cargo update
cargo install cargo-audit
cargo audit`, 'cargo add edits the manifest; cargo tree shows the resolved graph; cargo tree -d finds duplicate versions; cargo-audit is a separate binary, so install it once before checking the lockfile against the RustSec database.'),
      rust(String.raw`fn parse_version(text: &str) -> (u32, u32, u32) {
    let mut parts = text.split('.').map(|part| part.parse().unwrap_or(0));
    (
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
    )
}

fn main() {
    for version in ["1.4.2", "2.0", "1"] {
        let (major, minor, patch) = parse_version(version);
        println!("{} -> {}.{}.{}", version, major, minor, patch);
    }
}`, 'A version is three numbers with a compatibility story attached. Parsing it is easy; deciding what compatibility means is the interesting part.'),
      p('For a 1.x crate, semver says patch releases fix bugs, minor releases add compatible features, and a major release may break. For 0.x, the minor position is the compatibility boundary: 0.4 to 0.5 may break. Cargo reads a requirement such as `version = "1.2"` as a caret requirement: at least 1.2.0 and below 2.0.0. `=1.2.3` pins exactly, `~1.2` allows patch changes, and `*` opts out of compatibility checking entirely. The lockfile records the exact versions and checksums that were resolved. Commit it for applications so builds and CI agree; for libraries it does not constrain downstream users, but it still makes your own CI reproducible.'),
      rust(String.raw`use std::cmp::Ordering;

fn compare(left: &str, right: &str) -> Ordering {
    fn parse(text: &str) -> (u32, u32, u32) {
        let mut parts = text.split('.').map(|part| part.parse().unwrap_or(0));
        (
            parts.next().unwrap_or(0),
            parts.next().unwrap_or(0),
            parts.next().unwrap_or(0),
        )
    }
    parse(left).cmp(&parse(right))
}

fn main() {
    println!("{:?}", compare("1.2.3", "1.2.4"));
    assert_eq!(compare("2.0.0", "1.9.9"), Ordering::Greater);
}`, 'Tuple comparison compares fields left to right, which is exactly semver precedence for three numeric parts.'),
      broken(String.raw`use serde::Serialize;

fn main() {}`, 'rustc reports E0432: unresolved import serde, with a help that the crate may be missing. A use path cannot fix a dependency that is not in the manifest.'),
      p('The error is a build-graph error, not a syntax error. In a Cargo project the fix is a dependency entry, not a different module path. If the crate is present but the item is behind a feature, the error often changes to "no Serialize in the root" or mentions that the item is cfg-gated; then the fix is to enable the feature, not to add the crate twice. This is why the manifest and the source have to be read together.'),
      p('Features are additive sets of cfg flags. Enabling a feature must not remove API or change behaviour in a way that breaks another crate in the same build, because Cargo unifies features across the graph: if two dependencies ask for different subsets, the build gets the union. Optional dependencies create implicit features with the same name unless you use `dep:` syntax. `default-features = false` is useful for smaller builds or no_std support, but another crate in the graph may turn the defaults back on; feature unification is per build, not per dependent.'),
      p('A workspace shares one lockfile and one target directory across member crates. That keeps versions aligned and builds incremental across packages, but it also means a dependency added by one member is resolved for everyone. Build scripts are compiled and run on the host before your crate is built; they can emit cfg flags, link native libraries, or generate code. They are powerful and they execute arbitrary code, so keep them small, deterministic, and reviewed like any other dependency.'),
      note('Under the hood', 'Cargo resolves a version graph, unifies features, and writes fingerprints into target/ so unchanged units are not rebuilt. The registry cache lives under ~/.cargo; the lockfile is the record of the exact graph. Incremental compilation trades disk and some reproducibility for faster rebuilds. A build script is a separate crate compiled for the host, which is why cross-compilation sometimes fails there before it fails in your code. Proc macros are also host-compiled, so a macro crate must build for the machine doing the compiling, not the target.'),
      p('Before adding a dependency, ask four questions. Does it solve a problem larger than the code you would write? Is its licence compatible with your distribution? Does its MSRV fit yours, and does it support the targets you ship? And is the maintained surface small enough to audit? `cargo tree` shows the transitive graph, `cargo tree -e features` shows why a feature is on, and `cargo audit` checks known advisories. Fewer features and fewer transitive crates are not purity; they are a smaller contract.'),
      quiz('What does the requirement version = "1.2" allow Cargo to select?', [
        'Exactly 1.2.0',
        'Any version from 1.2.0 up to, but not including, 2.0.0',
        'Any 1.x version, including 1.0.0',
        'Only patch releases after 1.2'
      ], 1, 'A bare requirement is a caret requirement: compatible updates from 1.2.0 up to, but not including, 2.0.0. That includes 1.9 and 1.10.'),
      quiz('What is the lockfile for?', [
        'It lists the features you intend to use',
        'It records the exact resolved versions and checksums for reproducible builds',
        'It replaces Cargo.toml for applications',
        'It stores compiled artifacts for publishing'
      ], 1, 'The manifest states intent and ranges; the lockfile records the exact graph that was resolved so another machine can reproduce it.'),
      note('From another language', 'npm installs into a per-project node_modules and resolves semver ranges with its own algorithm; Cargo uses one shared registry cache and a single resolved graph per workspace. package-lock.json and Cargo.lock serve the same reproducibility role, but Cargo.lock is also used by `cargo install` and by binaries. Go modules use minimal version selection, which picks the lowest version that satisfies every requirement rather than the highest compatible one. Ruby Bundler is closer to Cargo: a Gemfile states ranges and Gemfile.lock records the resolution.'),
      retrieval('Why can enabling a feature on one dependency change the build of another dependency, even when no version changed?', 'Cargo unifies features across the whole dependency graph for a single build. If two crates depend on the same package, the build gets the union of the requested features, so a feature enabled by one path can activate code or dependencies for the other. Well-designed features are additive and composable for exactly this reason; mutually exclusive features or features that change public behaviour are a compatibility hazard.', 'Think about one package appearing twice in the graph with different feature sets, and what the compiler can build.'),
      drill([
        'Run cargo tree on a project with two dependencies and find one transitive crate you did not choose.',
        'Change a requirement from 1.2 to =1.2.0, run cargo update, and observe what the lockfile does.',
        'Add an optional dependency behind a feature, then build once with the feature and once without.'
      ]),
      mission([
        'Read a real Cargo.toml line by line and say what each section controls.',
        'Explain the difference between the manifest and the lockfile without looking at notes.',
        'Break a build by removing a dependency while keeping the use statement, then fix it in the manifest.',
        'Solve the linked problem, then compare its version parsing with Cargo caret semantics.',
        'Write a short dependency review checklist you would actually use before adding a crate.'
      ]),
      bookMap('chapter 14', 'The Cargo Book covers features, workspaces, build scripts, and publishing in more depth than the Book.'),
    ],
    checkpoint: checkpoint(
      'Split the version 1.4.2 on dots and print major.minor as 1.4.',
      'let version = "1.4.2";\n// Split the version and print the first two parts joined by a dot.',
      '1.4',
      ['split returns an iterator of string slices.', 'Collect the parts and index the first two.'],
      'let version = "1.4.2";\nlet parts: Vec<&str> = version.split(\'.\').collect();\nprintln!("{}.{}", parts[0], parts[1]);'
    ),
    problem: 'rsm-version-compare'
  },
  {
    id: 'rsm-20-io',
    title: 'Mission 20 · Files, bytes, and the edge of the program',
    summary: 'Put I/O at the edge, keep parsing pure, and make the UTF-8 and error decisions explicit instead of accidental.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'I/O', 'Files', 'Paths'],
    objectives: [
      'Choose between read_to_string, read, and buffered line reading.',
      'Use Path and PathBuf without assuming a separator or valid UTF-8.',
      'Separate fallible I/O from the pure transformation that deserves the tests.'
    ],
    sections: [
      p('Every program that touches the outside world has an edge. On one side are values with types the compiler can check; on the other are bytes, paths, permissions, and failures that no type can promise. Rust makes the edge visible with `io::Result`, `PathBuf`, and `BufRead`. The design skill is to keep that edge thin: read and write in one place, convert to ordinary data immediately, and test the transformation without a filesystem.'),
      p('`fs::read_to_string` is the shortest path from a file to a `String`. It opens the file, reads all bytes, validates UTF-8, and returns `io::Result<String>`. That validation is a feature: invalid UTF-8 becomes `ErrorKind::InvalidData` instead of a String with replacement characters. If the data is not text, use `fs::read`, which returns `Vec<u8>` and makes no encoding claim. If the file is large or streamed, `File::open` plus `BufReader` avoids holding everything in memory.'),
      rust(String.raw`fn count_errors(text: &str) -> usize {
    text.lines()
        .filter(|line| line.starts_with("ERROR"))
        .count()
}

fn main() {
    let log = "INFO boot\nERROR disk\nWARN low\nERROR auth\n";
    println!("{}", count_errors(log));
}`, 'The core is a pure function over &str. A test can pass a literal; main can pass a file without changing the rule.'),
      p('That split is the whole architecture of a healthy command-line tool. `count_errors` knows nothing about files, permissions, or encodings, so its tests are fast and deterministic. The edge function decides how to open the file, how to report an error, and whether to exit. When the pure core is total, the number of interesting I/O failure paths shrinks to the handful at the edge.'),
      p('Paths are not strings. `Path` is a borrowed, unsized view of an operating-system path, like `str` for text; `PathBuf` owns one, like `String`. `join` inserts the platform separator and handles absolute components correctly. Do not build paths with `format!("{}/{}", directory, name)`: the forward slash is a Unix assumption, and it breaks on Windows and in some archive formats. Use `file_name`, `extension`, `parent`, and `with_extension` for the components you actually mean.'),
      rust(String.raw`use std::path::PathBuf;

fn main() {
    let mut path = PathBuf::from("logs");
    path.push("app.log");
    println!("{}", path.display());
    println!("{:?}", path.extension());
    println!("{:?}", path.file_stem());
}`, 'display is for humans and is lossy; join and push are how paths are built. The separator follows the platform.'),
      p('For line-oriented input, `BufRead::lines` is the idiomatic interface. It strips the trailing newline and an optional carriage return, and it yields `io::Result<String>` because reading can fail partway through. `BufReader` batches reads into an internal buffer, so you are not making one syscall per line. The same pattern works for a file, standard input, or an in-memory `Cursor`, which is what makes it testable without touching the disk.'),
      rust(String.raw`use std::io::{self, BufRead};

fn main() {
    let input = "alpha\nbeta\n";
    let reader = io::Cursor::new(input.as_bytes());
    for line in reader.lines() {
        match line {
            Ok(text) => println!("{}", text),
            Err(error) => eprintln!("{}", error),
        }
    }
}`, 'Cursor implements BufRead over a byte slice, so the production loop and the test loop are the same code.'),
      p('Standard input is a locked handle: `io::stdin().lock()` gives you a `BufRead` you can call `lines()` on. `read_line` keeps the newline, so trim it deliberately when the newline is not part of the value. For binary protocols, use `read_exact` into a buffer and parse fields explicitly; line reading is only appropriate when the format is line-delimited text.'),
      broken(String.raw`use std::fs;

fn main() -> Result<(), std::num::ParseIntError> {
    let text = fs::read_to_string("count.txt")?;
    let count: i32 = text.trim().parse()?;
    println!("{}", count);
    Ok(())
}`, 'rustc reports E0277: ? could not convert io::Error to ParseIntError, because From<io::Error> is not implemented for ParseIntError.'),
      p('One return type cannot represent both failures unless it can absorb both. The smallest honest fix is a custom enum with a variant for each source, plus `From` impls. For an application edge, `Box<dyn std::error::Error>` is often enough and keeps the source chain. Wrapping both in a String would compile with `map_err`, but it throws away the distinction between a missing file and a malformed number, which is exactly the distinction a caller needs.'),
      p('`io::Error` carries an `ErrorKind`: `NotFound`, `PermissionDenied`, `AlreadyExists`, `InvalidData`, and so on. Match on the kind for recoverable policy, such as creating a default file when one is missing. Do not match on the formatted message; it is not stable across platforms or Rust versions. A missing file on Linux and a missing file on Windows share a kind but not always the same text.'),
      note('Under the hood', '`read_to_string` reads bytes and then validates UTF-8; invalid sequences produce `InvalidData` rather than a lossy conversion. `lines()` allocates a String per line and strips `\\n` and an optional `\\r`. `BufReader` uses an 8 KiB buffer by default and can be tuned. Paths are `OsStr`, not guaranteed UTF-8: on Unix they are arbitrary bytes, and on Windows they use a platform-specific encoding. `display()` is explicitly lossy, which is fine for messages and wrong for round-tripping a path. Standard output is line-buffered, so a loop of small writes pays a flush per line; a `BufWriter` batches them, and flushing at the end is part of the contract.'),
      quiz('Which function should you use for a file whose encoding is unknown or binary?', [
        'fs::read_to_string, because String is easier to handle',
        'fs::read, because it returns bytes without a UTF-8 claim',
        'File::open alone, because opening validates the encoding',
        'std::io::stdin, because it handles binary automatically'
      ], 1, 'fs::read returns Vec<u8> and makes no text assumption. read_to_string fails on invalid UTF-8, which is correct for text and wrong for binary.'),
      quiz('Why wrap a File in a BufReader before reading lines?', [
        'It decrypts the file',
        'It reduces the number of syscalls by batching reads',
        'It validates UTF-8 before every line',
        'It makes the file seekable'
      ], 1, 'BufReader reads a block at a time into memory and serves lines from that buffer, which is much cheaper than one syscall per line.'),
      note('From another language', 'Node returns a Buffer or a string from fs.readFile and throws on failure; the encoding decision is an argument. Python distinguishes text and binary modes and raises UnicodeDecodeError for bad text; Rust makes the same distinction through `read_to_string` versus `read`. Ruby readlines returns an array and hides the file handle; Rust streams lines lazily. Go returns `(bytes, error)` and often wraps the file in a scanner whose Err must be checked after the loop. Rust keeps the error in every line Result, which is verbose but impossible to forget silently.'),
      retrieval('Why is read_to_string the wrong choice for a file of unknown encoding, and what should replace it?', 'read_to_string validates the entire file as UTF-8 and returns InvalidData if any byte sequence is not valid UTF-8. For unknown or binary data, use fs::read to get Vec<u8> and parse the bytes explicitly, or stream through a BufReader and handle chunks. Choosing the text API is a claim about the data; make the claim only when the format actually guarantees it.', 'Ask what the function promises about the bytes before it returns a String.'),
      drill([
        'Change count_errors to count WARN as well, and keep the function pure so it can still take a literal.',
        'Build a PathBuf with a file stem and extension, then print parent, file_name, and extension for a nested path.',
        'Read the same three lines from a Cursor and from standard input, and explain which code changed.'
      ]),
      mission([
        'Run the pure counting example and add a case for an empty log.',
        'Explain the difference between read_to_string and read without looking at the lesson.',
        'Build the PathBuf example and observe the separator on your platform; then replace push with a format! string and explain why it is worse.',
        'Solve the linked problem, then add a line that begins with ERROR but has leading spaces and decide whether it should count.',
        'Write down the boundary of your next program: which functions touch the outside world, and which are pure.'
      ]),
      bookMap('chapter 12.3', 'The std::io and std::fs documentation is the reference for ErrorKind, BufRead, and Path semantics.'),
    ],
    checkpoint: checkpoint(
      'Count the non-empty lines in the text and print lines=2.',
      'let text = "one two\\n\\nthree\\n";\n// Count non-empty lines and print lines=<count>.',
      'lines=2',
      ['lines() splits on newlines, including a trailing one.', 'Reject lines whose trimmed form is empty.'],
      'let text = "one two\\n\\nthree\\n";\nlet count = text.lines().filter(|line| !line.trim().is_empty()).count();\nprintln!("lines={}", count);'
    ),
    problem: 'rsm-log-counts'
  }
];
