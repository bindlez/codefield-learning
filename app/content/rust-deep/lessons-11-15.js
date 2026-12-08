import { p, rust, broken, file, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rsd-11-lifetimes',
    title: 'Seminar 11 · Lifetimes are relationships, not durations',
    summary: 'Read a lifetime as a promise about which input a borrow is tied to, apply elision, store borrows in structs, and know when the honest answer is to own the data.',
    level: 'intermediate',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Lifetimes', 'Borrowing', 'Cow'],
    objectives: [
      'Explain a lifetime as a relationship between references rather than a wall-clock duration.',
      'Apply the three elision rules and identify when an annotation is genuinely required.',
      'Store a borrow in a struct and state the lifetime bound the struct needs.',
      'Choose between returning a borrow, returning an owned value, and using Cow.'
    ],
    sections: [
      p('A lifetime is not a timer. It is a region of code in which the compiler can prove a reference is valid. The annotation `\'a` does not extend a value or make it live longer; it records that two references are related. When a function returns `&\'a str`, it promises that the returned borrow is valid wherever the input borrow it came from is valid. That is a proof obligation, and the body must satisfy it without borrowing anything shorter-lived.'),
      p('The first useful question is not “how long does this live?” but “what is this borrow tied to?” A slice of a `String` is tied to that `String`. A reference returned from a function with one input reference is tied to that input. A struct field holding a reference is tied to whatever owns the referenced data. Once you can name the owner, the annotation usually writes itself.'),
      rust(String.raw`fn first_word<'a>(text: &'a str) -> &'a str {
    text.split_whitespace().next().unwrap_or("")
}

fn main() {
    let sentence = String::from("borrow the value");
    let word = first_word(&sentence);
    println!("{}", word);
}`, 'The output borrow is tied to the input borrow. The annotation adds no runtime work; it only states the relationship the body already has.'),
      p('Most functions need no annotation. Three elision rules do the bookkeeping. Each input reference gets its own lifetime parameter. If there is exactly one input reference, the output reference gets that lifetime. If there is a `&self` or `&mut self` receiver, the output reference gets the lifetime of self. When none of these rules can choose, the compiler asks you to state the relationship explicitly.'),
      rust(String.raw`struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn announce(&self) -> &'a str {
        self.part
    }
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first = novel.split('.').next().unwrap_or("");
    let excerpt = Excerpt { part: first };
    println!("{}", excerpt.announce());
}`, 'The struct cannot outlive the text it borrows. The impl block repeats the parameter because the type itself is parameterized by it.'),
      p('A struct with a reference is a borrowed view, not an owner. That is often exactly what you want: a parser can return an AST full of slices into the source, and a report can borrow names from a configuration map without cloning every one. The restriction is that the borrowed view cannot escape the owner. If the view must outlive the owner, or cross a thread boundary with no shared scope, own the data with `String`, `Vec<T>`, or `Cow`.'),
      note('Under the hood: erasure and covariance', 'Lifetimes are erased before code generation, so annotations do not change the runtime representation of a reference. The borrow checker infers a region for every borrow from its uses; non-lexical lifetimes let that region end at the last use instead of the closing brace. Shared references are covariant in their lifetime: a longer shared borrow can be used where a shorter one is expected. Mutable references are covariant in the borrow but invariant in the pointed-to type, which is why some substitutions that look harmless are rejected. Variance is the formal reason a `&mut &\'long str` cannot be treated as a `&mut &\'short str`.', 'note'),
      p('`\'static` is the most misunderstood lifetime. For a reference, it means the referent is valid for the whole program; string literals qualify because their bytes are in the binary. For a type parameter, `T: \'static` means T contains no borrows shorter than the program. `String`, `Vec<u8>`, and a struct of owned fields all satisfy it even though they are dropped at runtime. This is why `thread::spawn` requires `T: \'static`: the thread may outlive the stack frame that created its closure, so the closure cannot borrow that frame.'),
      quiz('What does `fn longest(a: &str, b: &str) -> &str` need before it can compile?', ['Nothing; elision always handles two inputs', 'A lifetime parameter tying the output to a or b', 'A static lifetime on both inputs', 'A Box around the return value'], 1, 'With two input references and one output reference, elision cannot choose a source, so the signature must state which input the output is tied to.'),
      p('The classic failure is returning a reference to a local. A function cannot lend out data it owns on its stack, because the stack frame dies when the function returns. There are three honest repairs: return an owned value, take a reference from the caller and tie the output to it, or return an owning smart pointer. Reaching for `Box::leak` turns a lifetime question into a memory leak; it compiles, but it is rarely the design you want.'),
      broken(String.raw`fn longest(a: &str, b: &str) -> &str {
    if a.len() > b.len() { a } else { b }
}

fn main() {
    println!("{}", longest("rust", "go"));
}`, 'error[E0106]: missing lifetime specifier. The help line shows the required shape: `<\'a>(a: &\'a str, b: &\'a str) -> &\'a str`.'),
      p('`Cow<\'a, str>` is the bridge between borrowed and owned text. It is an enum with `Borrowed(&\'a str)` and `Owned(String)`, so a function can return the input unchanged without allocating, or allocate only when it must transform the text. This keeps the fast path allocation-free while giving the caller a value that can outlive the input when necessary. The cost is one extra branch when reading and a type that is slightly noisier at the boundary.'),
      rust(String.raw`use std::borrow::Cow;

fn normalize(text: &str) -> Cow<'_, str> {
    if text.contains(' ') {
        Cow::Owned(text.replace(' ', "-"))
    } else {
        Cow::Borrowed(text)
    }
}

fn main() {
    println!("{}", normalize("rust"));
    println!("{}", normalize("deep rust"));
}`, 'The first call borrows the input; the second allocates because it changes the text. The caller does not need to know which branch ran.'),
      note('From another language: proof instead of garbage collection', 'JavaScript, Python, and Ruby keep borrowed data alive through garbage collection, so a returned reference is just another object and no lifetime appears in the type. C and C++ let a pointer outlive its allocation and call the result undefined behaviour. Rust moves the proof into the type system. The annotation is the part of the safety argument the compiler cannot infer from the body alone, not ceremony added for its own sake.', 'note'),
      quiz('What does `T: \'static` mean for a generic type parameter?', ['Values of T are never dropped', 'T contains no borrows shorter than the program', 'T must be a string literal', 'T must be Copy'], 1, 'The bound rules out short-lived borrows inside T. An owned String satisfies it without living forever.'),
      retrieval('State the three elision rules, then explain why `first_word` compiles without an annotation while `longest` does not.', 'Each input reference gets its own lifetime; one input reference gives the output that lifetime; a self receiver gives the output the lifetime of self. `first_word` has one input, so the second rule supplies the output lifetime. `longest` has two inputs and an output reference, so no rule can choose which input the output is tied to and an explicit annotation is required.', 'Count the input references first, then ask which input could safely own the output.'),
      drill([
        'Delete the annotation from `first_word`, run the compiler, and explain why it still compiles.',
        'Write `longest` without annotations, read E0106, then add the smallest annotation that works.',
        'Store a borrowed sentence in a struct, then try to use the struct after the String is dropped and read the error.'
      ]),
      lab(
        'Lifetime Lab · Borrow the first word',
        'Define `fn first_word<\'a>(text: &\'a str) -> &\'a str` and print the first word of "borrow the value". Do not allocate a new String.',
        '// Define first_word, then print its result.\n',
        'borrow',
        ['`split_whitespace().next()` yields an `Option<&str>`.', 'Use `unwrap_or("")` for the empty case.'],
        'fn first_word<\'a>(text: &\'a str) -> &\'a str {\n    text.split_whitespace().next().unwrap_or("")\n}\n\nlet sentence = String::from("borrow the value");\nprintln!("{}", first_word(&sentence));',
        'The lifetime tells the compiler that the returned slice is a view into the input. The function allocates nothing, and the caller keeps ownership of the sentence.'
      ),
      mission([
        'Minutes 0-15: run the first_word example, then remove the annotation and explain why it still compiles.',
        'Minutes 15-35: write `longest`, trigger E0106, and repair it with one shared lifetime. Then write the version that returns String and compare the contracts.',
        'Minutes 35-60: complete the Lifetime Lab and the graded borrowed-split problem. Test a multi-byte string so a byte index cannot silently split a character.',
        'Minutes 60-85: build the Excerpt struct, drop the owner before the excerpt, and read the borrow error. Then rewrite the view with Cow and explain which call allocates.',
        'Minutes 85-110: answer the retrieval prompt from memory, then read the Reference section on lifetime elision and write down one case where an annotation is still required.'
      ]),
      quiz('When a method takes `&self` and returns `&str`, which lifetime does the output receive?', ['A fresh anonymous lifetime', 'The lifetime of self', 'Static', 'The lifetime of the first parameter after self'], 1, 'The third elision rule ties the output to the self borrow, so the returned slice cannot outlive the receiver.'),
      bookMap('chapter 10.3', 'The Reference has the formal rules for elision, variance, and higher-ranked lifetimes.')
    ],
    checkpoint: checkpoint(
        'Write `fn first_word<\'a>(text: &\'a str) -> &\'a str` and print the first word of "borrow the value".',
        '// Define first_word, then print its result.\n',
        'borrow',
        ['`split_whitespace().next()` returns Option<&str>.', 'Use unwrap_or("") for the empty case.'],
        'fn first_word<\'a>(text: &\'a str) -> &\'a str {\n    text.split_whitespace().next().unwrap_or("")\n}\n\nlet sentence = String::from("borrow the value");\nprintln!("{}", first_word(&sentence));'
    ),
    problem: 'rsd-11-borrowed-split'
  },
  {
    id: 'rsd-12-errors',
    title: 'Seminar 12 · Errors are values with a recovery story',
    summary: 'Design failures as data, use ? without losing the cause, choose panic or Result deliberately, and draw error boundaries that keep context intact.',
    level: 'intermediate',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Result', 'Option', 'Error design'],
    objectives: [
      'Choose Option, Result, or panic from the caller recovery story.',
      'Use ? with From conversions and preserve error context at boundaries.',
      'Define a custom error enum and implement Display and Error.',
      'Explain when Box<dyn Error> is the right boundary type and when it is too vague.'
    ],
    sections: [
      p('An error is not an apology printed at the end of a program. It is a value that says what went wrong and what the caller can do about it. Rust makes that value explicit: `Option` for absence, `Result` for an operation that can fail with a reason, and panic for a broken invariant. The first design question is not which type to use, but who can recover. If the caller can retry, choose a different input, or report a useful message, return a value. If continuing would violate an invariant the program depends on, panic.'),
      p('`Option<T>` is the right type when the only interesting fact is presence. Looking up a key that may be absent does not need an error message. `Result<T, E>` is right when the caller needs to know why. Parsing a number can fail because the text is empty, contains a sign in the wrong place, or overflows the target type; those are different recovery stories. A function that returns `Result<T, ()>` has thrown away the story and forced the caller to guess.'),
      rust(String.raw`fn parse_port(text: &str) -> Result<u16, String> {
    let port = text
        .trim()
        .parse::<u16>()
        .map_err(|error| format!("invalid port {text:?}: {error}"))?;
    if port == 0 {
        return Err(String::from("port 0 is reserved"));
    }
    Ok(port)
}

fn main() {
    println!("{:?}", parse_port("8080"));
    println!("{:?}", parse_port("nope"));
}`, 'The ? returns early on a parse error, and map_err adds the input that the low-level parse error does not know about.'),
      p('The `?` operator is a typed early return. In a function returning `Result<T, E>`, `expr?` evaluates expr, returns `Err(error)` after converting the error with `From`, or produces the `Ok` value. That conversion is the seam that lets a function use several lower-level error types without writing a match at every call. It also means the function signature owns the error vocabulary: callers see one error type, not every implementation detail that happened to leak out.'),
      rust(String.raw`use std::num::ParseIntError;

#[derive(Debug)]
enum ConfigError {
    MissingValue(String),
    InvalidNumber { key: String, source: ParseIntError },
}

fn parse_line(line: &str) -> Result<(&str, i64), ConfigError> {
    let (key, value) = line
        .split_once('=')
        .ok_or_else(|| ConfigError::MissingValue(line.to_string()))?;
    let number = value
        .trim()
        .parse::<i64>()
        .map_err(|source| ConfigError::InvalidNumber {
            key: key.to_string(),
            source,
        })?;
    Ok((key.trim(), number))
}

fn main() {
    println!("{:?}", parse_line("workers=4"));
    println!("{:?}", parse_line("workers=four"));
}`, 'The error enum keeps the key and the original ParseIntError. The caller can match the case without parsing a string.'),
      p('A custom error enum is the right shape for a library with a small, stable set of failures. It gives callers exhaustive matching and lets the compiler warn when a new variant is added. Implement `Display` for humans and `std::error::Error` for interoperability. Keep the source error inside the variant when the cause matters; replacing it with a string loses the chain that tools like `source()` are designed to walk.'),
      note('Under the hood: error enums are just enums', 'A `Result<T, E>` is an enum with `Ok(T)` and `Err(E)` variants. `Option<&T>` can use the null pointer bit pattern for `None`, and `Result<&T, ()>` can use it for `Err(())`; a larger error type such as `NonZeroU32` may prevent that reuse. The language does not promise a particular layout. `?` desugars to a match with a `From::from` call on the error path. There is no exception table and no hidden allocation; the error is returned through the normal ABI, and the happy path usually carries no runtime cost beyond the tag.', 'note'),
      p('A boundary is where a low-level error becomes a product-level message. Inside a parser, `ParseIntError` is useful. At the top of a CLI, the user needs the file, line, and field that failed. Map the error at the boundary, not at every layer: lower layers keep precise causes, and the boundary adds the context only it possesses. A library that returns `Box<dyn Error>` from every public function has erased the vocabulary callers need to recover. A binary that returns `Box<dyn Error>` from `main` is often fine, because the only remaining consumer is the operating system and the human reading stderr.'),
      broken(String.raw`fn main() {
    let value: i32 = "42".parse()?;
    println!("{}", value);
}`, 'error[E0277]: the `?` operator can only be used in a function that returns Result or Option. main returns (). Either handle the error with match/unwrap_or, or return Result<(), Box<dyn Error>> from main.'),
      p('`panic!` is for bugs and violated invariants, not for expected input. Indexing past the end of a slice, unwrapping a `None` that the type system could not rule out, and asserting an internal invariant are all panics. They unwind by default, running destructors, or abort immediately if the profile says so. A panic that crosses an FFI boundary is undefined behaviour unless it is caught, and a panic in a library that promised not to panic is a contract violation. Document panic conditions, and prefer `Result` at every boundary a caller can influence.'),
      rust(String.raw`fn average(values: &[i32]) -> Result<f64, String> {
    if values.is_empty() {
        return Err(String::from("average needs at least one value"));
    }
    let total: i32 = values.iter().sum();
    Ok(total as f64 / values.len() as f64)
}

fn main() {
    println!("{:?}", average(&[2, 4, 6]));
    println!("{:?}", average(&[]));
}`, 'The empty slice is normal input, not a bug, so the function returns a recoverable error instead of panicking.'),
      note('From another language: exceptions are not the only model', 'JavaScript, Python, and Ruby use exceptions for both expected and unexpected failures, and an uncaught exception unwinds to the top. Go returns an error value beside every result and relies on the caller to check it. Rust uses Result for recoverable failures, panic for bugs, and ? for concise propagation. The important difference is that a Result is visible in the type, so a caller cannot forget that a function can fail.', 'note'),
      quiz('When is panic the right choice?', ['When a file is missing', 'When user input is malformed', 'When an internal invariant is violated and continuing would be unsound or meaningless', 'Whenever a function returns Option'], 2, 'Panic is for bugs and broken invariants. Expected failures such as missing files or bad input should be Result values the caller can handle.'),
      retrieval('Explain what ? does, including the From conversion, and why a boundary should add context rather than replace the cause.', '? evaluates the expression, returns Err early after converting the error with From, and otherwise yields the Ok value. The From conversion lets a function use several lower-level error types while exposing one error vocabulary. A boundary should wrap the cause with information only it knows, such as the file and field, so callers and tools can still walk the source chain.', 'Trace the happy path and the error path separately, then ask who knows the missing context.'),
      drill([
        'Write a function returning Result<i32, ParseIntError>, call it with ?, then add a map_err that names the input.',
        'Define a two-variant error enum, implement Display, and match it exhaustively at the call site.',
        'Change a panicking unwrap into a Result and make main print the error and exit with a nonzero status.'
      ]),
      lab(
        'Error Lab · Recoverable parse',
        'Parse the text "42" as an i32, use match to print the number on Ok or "invalid" on Err, and print the result.',
        'let text = "42";\n// Match text.parse::<i32>() and print the result.\n',
        '42',
        ['`parse` returns `Result<i32, ParseIntError>`.', 'Use `Ok(value)` and `Err(_)` arms.'],
        'let text = "42";\nmatch text.parse::<i32>() {\n    Ok(value) => println!("{}", value),\n    Err(_) => println!("invalid"),\n}',
        'A Result is an ordinary enum. Matching it is a complete error strategy; every other choice, including unwrap, is a decision about what to do with the failure case.'
      ),
      mission([
        'Minutes 0-15: run the parse_port example, then change the error type to a custom enum and print both variants.',
        'Minutes 15-35: write parse_line and add a source field that keeps the ParseIntError. Implement Display and Error for the enum.',
        'Minutes 35-60: complete the Error Lab and the graded config problem. Decide where the boundary adds the file or key context.',
        'Minutes 60-85: deliberately trigger the ? in main error, then repair it by returning Result<(), Box<dyn Error>> and by matching locally. Compare the two messages.',
        'Minutes 85-110: answer the retrieval prompt, then write a short policy for your own code: which failures are panics, which are Results, and where the boundary lives.'
      ]),
      quiz('What does Box<dyn Error> at a library boundary cost the caller?', ['Nothing; it preserves every concrete error type', 'The caller loses the concrete error vocabulary and must downcast or print it', 'It makes errors Copy', 'It prevents ? from working'], 1, 'The box erases the concrete type. That is convenient at a binary boundary but too vague for a library whose callers need to match and recover.'),
      quiz('Which error type should a library expose when callers need to match specific failures?', ['A formatted String', 'A custom error enum with meaningful variants', 'Box<dyn Error> for every public function', '() so the caller can ignore the cause'], 1, 'A custom enum preserves the concrete cases callers need to match, while still implementing Display and Error for reporting.'),
      bookMap('chapter 9', 'Chapter 9 covers recoverable errors, panic, and propagating with ?. The standard library Error trait is the interoperability contract.')
    ],
    checkpoint: checkpoint(
        'Parse the text "7" into an i32 and print the value, using match to handle the Result.',
        'let text = "7";\n// Match text.parse::<i32>() and print the value.\n',
        '7',
        ['Match Ok(value) and Err(_).', 'Print the value inside the Ok arm.'],
        'let text = "7";\nmatch text.parse::<i32>() {\n    Ok(value) => println!("{}", value),\n    Err(_) => println!("invalid"),\n}'
    ),
    problem: 'rsd-12-config-errors'
  },
  {
    id: 'rsd-13-smart-pointers',
    title: 'Seminar 13 · Ownership has escape hatches, with receipts',
    summary: 'Use Box, Rc, Arc, RefCell, Cell, and Weak deliberately; understand what each one adds, what it costs, and when shared ownership is the wrong design.',
    level: 'intermediate',
    minutes: 115,
    language: 'rust',
    tags: ['Rust', 'Box', 'Rc', 'RefCell', 'Interior mutability'],
    objectives: [
      'Choose the cheapest smart pointer that satisfies an ownership requirement.',
      'Explain Rc versus Arc and when atomic reference counting is necessary.',
      'Use RefCell for checked interior mutability and describe its runtime failure mode.',
      'Break reference cycles with Weak and explain why cycles leak under Rc.'
    ],
    sections: [
      p('Ownership is a default, not a religion. Some data genuinely needs an owner on the heap, several owners, or mutation through a shared handle. Rust gives you opt-in tools for each case, and every tool has a receipt: an allocation, a reference count, a runtime borrow check, or an atomic operation. The skill is to pick the cheapest receipt that tells the truth about your design.'),
      p('`Box<T>` is the simplest escape hatch: one owner, heap allocation, fixed size on the stack. It is how a recursive type gets a known size, how a large value is moved without copying its bytes, and how a trait object is owned. Boxing does not add shared ownership or mutability. If a `Box` is the answer, the ownership story is still exactly one owner, just not on the stack.'),
      rust(String.raw`enum List {
    Cons(i32, Box<List>),
    Nil,
}

fn sum(list: &List) -> i32 {
    match list {
        List::Cons(value, next) => value + sum(next),
        List::Nil => 0,
    }
}

fn main() {
    let list = List::Cons(1, Box::new(List::Cons(2, Box::new(List::Nil))));
    println!("{}", sum(&list));
}`, 'The recursive variant needs indirection: without Box, the compiler would need an infinitely large enum.'),
      p('`Rc<T>` adds shared ownership on one thread. Cloning an Rc increments a non-atomic count; the last clone drops the value. It is cheap but not thread-safe, which is why Rc is not Send. `Arc<T>` is the atomic version: cloning is more expensive, but the handle can cross threads. Use Rc when sharing stays inside one thread; use Arc when it does not. Choosing Arc “to be safe” buys atomic operations you do not need and still does not give you mutable access.'),
      rust(String.raw`use std::rc::Rc;

fn main() {
    let shared = Rc::new(String::from("shared"));
    let first = Rc::clone(&shared);
    let second = Rc::clone(&shared);
    println!("{} {} {}", shared, first, second);
    println!("strong count: {}", Rc::strong_count(&shared));
}`, 'All three handles point at one allocation. The count reaches three, then drops as each handle leaves scope.'),
      p('Rc and Arc give shared read access, not mutation. For mutation through a shared handle you need interior mutability. `Cell<T>` is the cheapest form for Copy values: get, set, replace, with no runtime borrow flag. `RefCell<T>` gives references and enforces the borrowing rules at runtime: any number of `borrow()` calls or one `borrow_mut()`, never both. Violating that rule panics; it does not corrupt memory. That panic is a design signal, not a normal error path.'),
      rust(String.raw`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let value = Rc::new(RefCell::new(0));
    let first = Rc::clone(&value);
    let second = Rc::clone(&value);
    *first.borrow_mut() += 1;
    *second.borrow_mut() += 1;
    println!("{}", value.borrow());
}`, 'Each borrow_mut ends at the semicolon, so the two mutations do not overlap. Holding both guards at once would panic at runtime.'),
      p('A cycle of Rc handles leaks. If A owns an Rc to B and B owns an Rc to A, each strong count stays above zero after the external handles disappear, so neither value is dropped. `Weak<T>` is the non-owning edge: it does not increment the strong count, and upgrading it returns Option<Rc<T>>. Use Weak for parent or observer links, and keep the owning edges acyclic. This is also the shape of a doubly linked list or a tree with parent pointers in safe Rust.'),
      rust(String.raw`use std::rc::{Rc, Weak};
use std::cell::RefCell;

struct Node {
    value: i32,
    parent: RefCell<Weak<Node>>,
}

fn main() {
    let parent = Rc::new(Node { value: 1, parent: RefCell::new(Weak::new()) });
    let child = Rc::new(Node { value: 2, parent: RefCell::new(Rc::downgrade(&parent)) });
    if let Some(up) = child.parent.borrow().upgrade() {
        println!("parent value: {}", up.value);
    }
    println!("parent strong count: {}", Rc::strong_count(&parent));
}`, 'The child points at the parent weakly, so the parent does not stay alive just because the child exists.'),
      note('Under the hood: counts, flags, and atomics', 'Rc and Arc store two counts beside the value: strong and weak. Rc uses plain integers, so it is not thread-safe; Arc uses atomic operations, which cost more on contended cores. RefCell stores a borrow flag and panics when a conflicting borrow is created; Cell does not track borrows because it never hands out references. Weak keeps the allocation alive but not the value, which is why upgrading after the last strong handle fails. A cycle of strong handles is a leak by construction, not a bug in the implementation.', 'note'),
      broken(String.raw`use std::rc::Rc;

fn main() {
    let value = Rc::new(5);
    *value += 1;
    println!("{}", value);
}`, 'error[E0594]: cannot assign to data in an Rc. Rc provides shared access; use RefCell or Cell inside the Rc when mutation is genuinely required.'),
      p('The right question is not “which pointer is fastest?” but “what ownership does this design actually need?” A tree with one parent per node needs Box and references, not Rc. A graph with shared nodes may need Rc plus Weak. A configuration read by many threads needs Arc, and if it is immutable, that is the end of the story. Reach for RefCell only when mutation through a shared handle is a real requirement; otherwise the compile-time borrow checker is cheaper and clearer than a runtime panic.'),
      note('From another language: shared mutable state is the default elsewhere', 'JavaScript, Python, and Ruby objects are reference-counted or garbage-collected and mutable by default, so sharing and mutation need no type-level ceremony. Rust makes shared ownership and interior mutability explicit because they weaken the aliasing guarantees the optimizer and the thread checker rely on. Rc and RefCell are not “the easy version” of ownership; they are a documented trade with a runtime cost and a narrower safety promise.', 'note'),
      quiz('Which combination supports mutation through a shared handle on one thread?', ['Rc<T> alone', 'Arc<T> alone', 'Rc<RefCell<T>>', 'Box<T> alone'], 2, 'Rc provides shared ownership and RefCell provides runtime-checked interior mutability. Rc and Arc alone only give shared read access.'),
      retrieval('Explain the cost and the safety promise of Rc<RefCell<T>>, then say when you would choose Arc<Mutex<T>> instead.', 'Rc adds a non-atomic reference count, and RefCell adds a runtime borrow flag that panics on conflicting borrows. Together they allow shared mutation on one thread at the cost of reference counting and runtime checks. Arc<Mutex<T>> replaces both with atomic counting and a lock so the handle can cross threads; it is necessary when sharing is concurrent, and more expensive because of the atomics and synchronization.', 'Separate the ownership question from the mutation question, then add the thread question.'),
      drill([
        'Build a three-node Rc graph, print the strong count after each clone, then drop one handle and print it again.',
        'Replace an Rc with an Arc and try to send it to a thread; then try the same with Rc and read the Send error.',
        'Create a parent-child pair with a Weak parent link, drop the parent, and observe that upgrade returns None.'
      ]),
      lab(
        'Pointer Lab · Shared counter',
        'Use Rc<RefCell<i32>> to create two handles to one counter. Increment through each handle once, then print the value.',
        'use std::cell::RefCell;\nuse std::rc::Rc;\n\nlet value = Rc::new(RefCell::new(0));\n// Clone the handle, increment through each, then print the value.\n',
        '2',
        ['Clone with `Rc::clone(&value)`.', 'Dereference the RefCell guard with `*handle.borrow_mut() += 1`.'],
        'use std::cell::RefCell;\nuse std::rc::Rc;\n\nlet value = Rc::new(RefCell::new(0));\nlet first = Rc::clone(&value);\nlet second = Rc::clone(&value);\n*first.borrow_mut() += 1;\n*second.borrow_mut() += 1;\nprintln!("{}", value.borrow());',
        'Rc owns the shared allocation; RefCell owns the runtime borrow flag. The increments are sequential, so the borrow guards never overlap.'
      ),
      mission([
        'Minutes 0-15: run the Box list and explain why the recursive variant needs indirection.',
        'Minutes 15-35: build the Rc counter, print the strong count at three points, then try the same code with Arc and a thread.',
        'Minutes 35-60: complete the Pointer Lab and the graded shared-tree problem. Use Rc and RefCell only where the tree genuinely needs shared edges.',
        'Minutes 60-85: build a parent-child cycle with strong links, observe the leak with Rc::strong_count, then break it with Weak.',
        'Minutes 85-115: answer the retrieval prompt, trigger the RefCell double-borrow panic, and write a short decision table for Box, Rc, Arc, Cell, and RefCell.'
      ]),
      quiz('What happens when two live RefCell borrow_mut guards overlap?', ['A compile error', 'The second borrow panics at runtime', 'The value is cloned', 'The first borrow is silently dropped'], 1, 'RefCell enforces the aliasing rule at runtime; a conflicting borrow panics rather than allowing undefined behaviour.'),
      quiz('Which smart pointer can be sent across threads and shared safely?', ['Box<T> alone', 'Rc<T>', 'Arc<T>', 'RefCell<T> alone'], 2, 'Arc uses atomic reference counting and is Send when T is Send + Sync; Rc is explicitly not thread-safe.'),
      bookMap('chapter 15', 'Chapter 15 covers Box, Rc, RefCell, and reference cycles; Arc and Mutex appear with concurrency in chapter 16.')
    ],
    checkpoint: checkpoint(
        'Create an Rc<RefCell<i32>> holding 1, clone the handle, increment through the clone, and print the original handle.',
        'use std::cell::RefCell;\nuse std::rc::Rc;\n\nlet value = Rc::new(RefCell::new(1));\n// Clone the handle, increment through it, then print the original.\n',
        '2',
        ['Use `Rc::clone(&value)`.', 'Increment through `*clone.borrow_mut() += 1`.'],
        'use std::cell::RefCell;\nuse std::rc::Rc;\n\nlet value = Rc::new(RefCell::new(1));\nlet clone = Rc::clone(&value);\n*clone.borrow_mut() += 1;\nprintln!("{}", value.borrow());'
    ),
    problem: 'rsd-13-rc-tree'
  },
  {
    id: 'rsd-14-modules',
    title: 'Seminar 14 · Modules and crates are architecture',
    summary: 'Turn a file tree into a module graph, choose visibility that keeps options open, and use workspaces, features, docs, and semver as design tools.',
    level: 'intermediate',
    minutes: 105,
    language: 'rust',
    tags: ['Rust', 'Modules', 'Crates', 'Workspaces', 'API'],
    objectives: [
      'Build and navigate a module tree with explicit visibility.',
      'Choose between private, pub(crate), and pub for an item.',
      'Split a project into workspace crates and use feature flags without breaking semver.',
      'Write a public API surface and documentation that another crate can depend on.'
    ],
    sections: [
      p('A Rust program is a tree of modules, and that tree is the first architecture diagram. Before traits, before generics, before async, you decide what is public and what is allowed to change. A private item is an implementation detail; a `pub(crate)` item is shared inside the crate but invisible to users; a `pub` item is a contract you will have to version. The compiler enforces the boundary, so the diagram cannot drift away from the code.'),
      p('The crate root is the outermost module. `mod foo;` looks for `foo.rs` or `foo/mod.rs`, and the contents of that file become a child module. Items in a child can see private items of its ancestors, which is why a parent can share a helper with its descendants without exposing it. Siblings cannot see each other’s private items, so the tree is also a privacy boundary between unrelated features.'),
      rust(String.raw`mod text {
    pub fn slug(input: &str) -> String {
        input.trim().to_lowercase().replace(' ', "-")
    }

    fn normalize(input: &str) -> String {
        input.trim().to_string()
    }

    pub fn title(input: &str) -> String {
        normalize(input).to_uppercase()
    }
}

fn main() {
    println!("{}", text::slug("  Deep Rust  "));
    println!("{}", text::title("  deep rust  "));
}`, 'slug and title are public; normalize stays private but is visible to its sibling functions inside text.'),
      note('Under the hood: modules vanish at runtime', 'Modules, paths, `use`, and visibility are compile-time constructs. They do not allocate, dispatch, or appear in the binary. The compiler resolves each path through the module tree and checks that every item on the path is visible from the current module. A `pub use` is an alias in that tree, not a copy of the function. This is why reorganising a private module is free as long as the public paths stay the same.', 'note'),
      p('`use` brings a path into scope; `pub use` also re-exports it. A re-export is a facade: the implementation can live deep in the tree while the public API stays at the root. That is how a crate keeps a tidy surface and still organises internals by concern. The rule of thumb is to export types and functions that form a coherent vocabulary, not every helper that happens to be `pub(crate)`.'),
      file('text', `src/
  main.rs
  config.rs
  report/
    mod.rs
    render.rs
    totals.rs

// main.rs
mod config;
mod report;

fn main() {
    let settings = config::load();
    println!("{}", report::render(&settings));
}`, 'A module can be a file or a directory with mod.rs. The tree in the source mirrors the tree in the program.', 'Project layout'),
      p('A workspace is a Cargo manifest with several member crates. It gives them one lockfile, one target directory, and a shared dependency graph, while keeping separate compilation units and public APIs. Split a workspace when a piece has an independent audience, a different release cadence, or a heavy dependency that most users should not compile. Keep it in one crate when the modules are only an internal organisation and no one needs to depend on them separately.'),
      p('Feature flags are conditional compilation at the dependency level. They let a crate offer optional integrations without forcing every user to pay for them. A feature should be additive and documented: enabling a feature must not remove an API or change existing behaviour in a surprising way. Features are resolved across the whole dependency graph, so two crates enabling the same feature get the union. A feature named `default` is on unless the dependent opts out; keep the default small and make optional integrations explicit.'),
      rust(String.raw`#[cfg(feature = "serde")]
pub fn export_json(value: &str) -> String {
    format!("{{\"value\":\"{}\"}}", value)
}

#[cfg(not(feature = "serde"))]
pub fn export_json(_value: &str) -> String {
    String::from("{}")
}

fn main() {
    println!("{}", export_json("rust"));
}`, 'The function exists with and without the feature, so callers do not have to conditionalise their own code. The feature changes the implementation, not the shape of the API.'),
      broken(String.raw`mod payments {
    fn charge() {}
}

fn main() {
    payments::charge();
}`, 'error[E0603]: function `charge` is private. The repair is a design decision: make it public if it is part of the contract, add a public wrapper, or move the call inside the module.'),
      p('Semver is a promise about compatibility. Adding a public item is usually a minor release; changing a signature, removing an item, or adding a variant to a public enum can be a breaking change. A non-exhaustive enum or struct tells downstream crates not to rely on exhaustive matching or exhaustive literals. A sealed trait prevents downstream implementations while still allowing the trait to appear in bounds. These are not tricks to avoid semver; they are ways to state which kinds of change you reserve.'),
      note('From another language: files are not the architecture', 'JavaScript modules are files with exports; Python packages are directories with `__init__.py`; Ruby modules are mixins and namespaces. Rust makes the tree explicit and lets one file contain a whole subtree or one module live in its own file. Visibility is per item, and the public surface can be re-exported at a different path from the implementation. The compiler checks the architecture instead of relying on convention.', 'note'),
      quiz('What does `pub(crate)` expose?', ['Only the current function', 'The whole crate, but not downstream users', 'Only the parent module', 'Nothing outside the standard library'], 1, 'pub(crate) is visible anywhere in the crate and stays private to external crates.'),
      retrieval('Explain the difference between `use`, `pub use`, and `pub`, and why a re-export is an architectural tool rather than a convenience.', '`use` brings a path into the current scope without changing visibility. `pub` makes an item visible outside its module. `pub use` does both: it re-exports an item at a new public path. That lets a crate keep a small, stable public vocabulary while organising the implementation in deeper private modules, so internals can move without breaking callers.', 'Separate what the current file can name from what another crate can name.'),
      drill([
        'Move a helper into a nested module and make the public function call it through the new path.',
        'Change a private item to pub(crate), then try to use it from a different crate and read the visibility error.',
        'Add a `pub use` facade at the crate root and make an integration test import only that path.'
      ]),
      lab(
        'Module Lab · A public entry point',
        'Define `mod math` with `pub fn add(a: i32, b: i32) -> i32`, call `math::add(3, 4)` from the snippet, and print the result.',
        'mod math {\n    // Add a public add function.\n}\n// Print math::add(3, 4).\n',
        '7',
        ['Only items marked `pub` are visible outside the module.', 'Call the function through the full path.'],
        'mod math {\n    pub fn add(a: i32, b: i32) -> i32 {\n        a + b\n    }\n}\n\nprintln!("{}", math::add(3, 4));',
        'The module is both a namespace and a privacy boundary. `pub` is a deliberate export decision, not a formality; everything else stays free to change.'
      ),
      mission([
        'Minutes 0-15: run the text module, move normalize into a nested module, and repair the visibility.',
        'Minutes 15-35: create a workspace in a scratch directory with a library crate and a binary crate; make the binary depend on the library.',
        'Minutes 35-60: complete the Module Lab and the graded feature-api problem. Write the public signatures before the implementation.',
        'Minutes 60-80: add a feature flag that changes an implementation without changing the signature, then test both configurations.',
        'Minutes 80-105: answer the retrieval prompt, read the Cargo Reference chapters on workspaces and features, and list three semver-breaking changes.'
      ]),
      quiz('Why should a feature be additive?', ['So it always compiles faster', 'Because features are unified across the graph, and removing or changing an API under a feature surprises other dependents', 'Because Cargo forbids defaults', 'Because features are only for tests'], 1, 'Features are unioned across dependents. An additive feature can be enabled by anyone without breaking another user; a subtractive one makes the same dependency graph behave differently depending on who else opted in.'),
      quiz('What is a Cargo workspace?', ['A single crate with many modules', 'Several member crates sharing one lockfile and target directory', 'A feature flag that enables tests', 'A folder that cannot contain binaries'], 1, 'A workspace coordinates several crates in one build while keeping their public APIs and compilation units separate.'),
      bookMap('chapters 7 and 14', 'Chapter 14 covers Cargo, workspaces, publishing, and feature flags.')
    ],
    checkpoint: checkpoint(
        'Define a module `math` with a public `add` function and print math::add(3, 4).',
        'mod math {\n    // Add a public add function.\n}\n// Print math::add(3, 4).\n',
        '7',
        ['The function must be marked `pub`.', 'Call it with the full path `math::add`.'],
        'mod math {\n    pub fn add(a: i32, b: i32) -> i32 {\n        a + b\n    }\n}\n\nprintln!("{}", math::add(3, 4));'
    ),
    problem: 'rsd-14-feature-api'
  },
  {
    id: 'rsd-15-testing',
    title: 'Seminar 15 · Tests are executable specifications',
    summary: 'Write tests that state behaviour, use table and property tests to cover the input space, and keep the suite fast, deterministic, and honest.',
    level: 'intermediate',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Testing', 'Property tests', 'Benchmarks'],
    objectives: [
      'Separate unit, integration, and documentation tests by what they prove.',
      'Use table-driven tests and property invariants to cover more input space.',
      'Design a test double without hiding the real contract.',
      'Recognise a flaky test and keep benchmarks separate from correctness tests.'
    ],
    sections: [
      p('A test is a specification with an executable proof. The proof is not that the code runs; it is that a specific behaviour holds for a specific input. A good test names the behaviour, chooses an input that could plausibly fail, and asserts the smallest observable result. If the assertion would still pass when the implementation is wrong, the test is documentation, not protection.'),
      p('Rust has three useful test locations. Unit tests live beside the code in a `#[cfg(test)] mod tests` block and can reach private items. Integration tests live in `tests/`, link against the public API, and prove that the crate is usable from outside. Documentation tests live in doc comments and compile the examples a reader sees. Each has a different audience: the implementer, the consumer, and the reader.'),
      rust(String.raw`fn parse_port(text: &str) -> Result<u16, String> {
    let port = text.trim().parse::<u16>().map_err(|error| error.to_string())?;
    if port == 0 {
        return Err(String::from("port 0 is reserved"));
    }
    Ok(port)
}

fn main() {
    assert_eq!(parse_port("8080"), Ok(8080));
    assert_eq!(parse_port(" 80 "), Ok(80));
    assert!(parse_port("0").is_err());
    assert!(parse_port("http").is_err());
    println!("all examples passed");
}`, 'A plain assert-based check is runnable in this environment; the same assertions belong in a #[test] function in a real crate.'),
      p('A table test turns a list of cases into one test body. It keeps the examples visible, makes the failure message name the exact row, and avoids copy-pasting the same setup. The table should include the normal case, the boundary, and the case that breaks the most tempting wrong implementation. For a parser, that means empty input, a valid value, a value just outside the range, and a string with surrounding whitespace.'),
      rust(String.raw`fn classify(value: i32) -> &'static str {
    match value {
        0 => "zero",
        n if n < 0 => "negative",
        n if n < 10 => "small",
        _ => "large",
    }
}

fn main() {
    let cases = [
        (0, "zero"),
        (-1, "negative"),
        (9, "small"),
        (10, "large"),
    ];
    for (input, expected) in cases {
        assert_eq!(classify(input), expected, "input {input}");
    }
    println!("{} cases passed", cases.len());
}`, 'The loop names the failing input in the assertion message, which is the whole advantage of a table over four separate tests.'),
      p('Property tests state an invariant that must hold for every input, then generate many inputs to try to break it. A parser and its printer should round-trip: parsing the printed form yields the original value. A sort should preserve length and produce a non-decreasing sequence. A data structure should agree with a simple reference implementation. Property tests are not a replacement for example tests; they explore the space between the examples you thought to write.'),
      note('Under the hood: tests are ordinary functions', 'The built-in test harness compiles the crate with `--test`, discovers functions marked `#[test]`, and runs them in parallel by default. Each test gets its own thread, and a panic in one is caught and reported as a failure. Tests that mutate shared global state, depend on wall-clock time, or bind a fixed port are therefore flaky unless they isolate that state. `cargo test -- --test-threads=1` is a diagnostic tool, not a fix for shared-state tests.', 'note'),
      broken(String.raw`fn add(left: i32, right: i32) -> i32 {
    left + right
}

fn main() {
    assert_eq!(add(2, 3), "5");
}`, 'error[E0308]: mismatched types: expected integer, found &str. The test is wrong, not the function; assertions compare values of the same type.'),
      p('A test double replaces a dependency so the test can control the boundary. In Rust, the cleanest double is usually a trait: define the capability the code needs, implement it for the real service, and implement a fake for tests. A fake that records calls can prove an interaction, but asserting every call makes the test brittle. Prefer asserting the observable outcome unless the interaction itself is the contract. Avoid mocking types you do not own; wrap them behind your own trait so the test depends on your vocabulary.'),
      p('A flaky test is a test whose result depends on something other than the code under test: scheduling, time, randomness, filesystem order, or a shared port. Fix the source of nondeterminism, do not retry the test. Inject a clock, pass a seed, use a temporary directory, bind port zero, or serialise the intentionally shared resource. A retry hides the bug and makes the suite slower. Benchmarks belong in a separate command, with warm-up and repeated measurement; a timing assertion in the correctness suite is a flake generator.'),
      note('From another language: the vocabulary changes, the discipline does not', 'JavaScript has Jest and Vitest, Python has pytest, Ruby has RSpec, and Go has testing. Rust keeps tests in the language and the package manager: `#[test]`, `cargo test`, and doc tests that compile examples. The important difference is that integration tests only see the public API, so they double as a compile-time check that the public surface is usable. That makes the test layout part of the architecture, not an afterthought.', 'note'),
      quiz('Which test location proves that a crate is usable by another crate?', ['A private unit test beside the implementation', 'An integration test in tests/ that links the public API', 'A benchmark', 'A doc comment with no code'], 1, 'Integration tests compile against the crate as an external consumer, so they exercise the public API and its visibility.'),
      retrieval('Explain the difference between an example test, a table test, and a property test, and name one thing each is best at proving.', 'An example test pins one concrete behaviour and documents the expected result. A table test runs many named examples through one body, covering boundaries without copy-paste. A property test generates many inputs and checks an invariant, which is best at finding gaps between the cases a human thought to write. They complement each other: examples teach, tables cover known edges, properties explore the space.', 'Ask what each test would catch that the other two would miss.'),
      drill([
        'Convert three copy-pasted assertions into a table with a failure message that names the input.',
        'Write a round-trip property for a small parser and run it over a handful of generated strings.',
        'Write an integration test that imports only the public API, then make an item private and watch the test fail to compile.'
      ]),
      lab(
        'Testing Lab · Assert the contract',
        'Define `fn add(a: i32, b: i32) -> i32`, assert that add(2, 3) is 5, then print "ok".',
        '// Define add, assert the result, then print ok.\n',
        'ok',
        ['Use `assert_eq!(add(2, 3), 5)`.', 'Print after the assertion.'],
        'fn add(a: i32, b: i32) -> i32 {\n    a + b\n}\n\nassert_eq!(add(2, 3), 5);\nprintln!("ok");',
        'The assertion is the specification. If the function changes and the contract does not, the test should fail before a user does.'
      ),
      mission([
        'Minutes 0-15: run the parse_port assertions, then move them into a table with a named failure message.',
        'Minutes 15-35: write a unit test module for a small function and an integration test that imports the public API.',
        'Minutes 35-60: complete the Testing Lab and the graded test-plan problem. Include empty, boundary, and wrong-type cases.',
        'Minutes 60-85: write a round-trip property for a parser and a fake implementation of a trait boundary; assert the outcome, not every call.',
        'Minutes 85-110: answer the retrieval prompt, then diagnose one intentionally flaky test and remove the source of nondeterminism.'
      ]),
      quiz('What makes a test flaky?', ['It asserts too little', 'Its result depends on scheduling, time, randomness, or shared external state', 'It uses a table', 'It lives in tests/'], 1, 'A flaky test depends on something outside the code under test. Fix the nondeterminism; retries only hide it.'),
      quiz('What is the right response to a flaky test?', ['Retry it until it passes', 'Remove the assertion', 'Find and remove the source of nondeterminism', 'Run it only in release mode'], 2, 'A flaky test depends on scheduling, time, randomness, or shared external state. Retrying hides the bug; isolate or inject the nondeterministic dependency.'),
      bookMap('chapter 11', 'Chapter 11 covers unit tests, integration tests, and doc tests. Property testing and benchmarks use the same harness but add external crates.')
    ],
    checkpoint: checkpoint(
        'Define `fn double(n: i32) -> i32`, assert that double(4) is 8, and print "ok".',
        '// Define double, assert the result, then print ok.\n',
        'ok',
        ['Use `assert_eq!(double(4), 8)`.', 'Print after the assertion.'],
        'fn double(n: i32) -> i32 {\n    n * 2\n}\n\nassert_eq!(double(4), 8);\nprintln!("ok");'
    ),
    problem: 'rsd-15-test-plan'
  }
];
