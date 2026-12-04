import { p, rust, broken, shell, note, quiz, retrieval, drill, mission, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rsm-21-cli',
    title: 'Mission 21 · Command-line tools that behave',
    summary: 'Turn a Rust function into a real command-line program: arguments, streams, exit codes, a stable interface, and a core you can test without a terminal.',
    level: 'intermediate', minutes: 80, language: 'rust', tags: ['Rust', 'CLI', 'Exit codes', 'Structure'],
    objectives: [
      'Read arguments with env::args and validate them once at the edge.',
      'Send normal output to stdout, diagnostics to stderr, and a meaningful exit code to the shell.',
      'Separate parsing, running, and reporting so the core is testable without a process.',
      'Recognise when a parser such as clap earns its dependency.'
    ],
    sections: [
      p('A command-line tool is a contract with three parties: the person typing, the shell that starts the process, and whatever reads the output. Most beginner tools satisfy only the first. They print a friendly line, then exit 0 even after a failure, so a script that chains them together cannot tell success from disaster. The shape to aim for is always the same: **parse** raw strings into typed values at the edge, **run** a pure core that knows nothing about `ARGV`, then **report** through the right stream with the right exit code.\n\nEvery argument arrives as a string, even when it looks like a number. `env::args()` yields `String` and panics if an argument is not valid Unicode; `env::args_os()` yields `OsString` and lets you reject bad bytes with a message instead of a crash.'),
      shell(String.raw`cargo new wordcount
cd wordcount
cargo run -- --help
cargo run -- README.md
cargo run -- --missing.txt; echo "exit: $?"`, '`--` separates Cargo\'s own flags from the arguments your program receives. The final echo proves the shell can see the exit status.'),
      rust(String.raw`use std::env;

fn main() {
    let args: Vec<String> = env::args().skip(1).collect();
    println!("program: {}", env::args().next().unwrap_or_default());
    println!("arguments: {:?}", args);
    println!("count: {}", args.len());
}`, '`skip(1)` drops the executable path. Every remaining argument is a String, even when it looks like a number.'),
      broken(String.raw`use std::env;

fn main() {
    let first = env::args().nth(1).unwrap();
    let number: i32 = first.parse().unwrap();
    println!("{}", number + 1);
}`, 'Both unwraps are promises you cannot keep. A missing argument panics with "called Option::unwrap() on a None value"; a non-numeric one panics with a ParseIntError. The shell sees exit code 101 and a backtrace instead of a diagnosis.'),
      p('Design the interface before the implementation. A good small tool answers four questions in its own help text: what does it do, what arguments does it take, what does it print, and what does it return on failure? `--help` prints usage to stdout and exits 0, so `tool --help | less` and shell completion work. `--version` prints the package version (Cargo exposes it as `env!("CARGO_PKG_VERSION")`) to stdout and also exits 0. Reserve stderr and a non-zero status for a genuinely malformed invocation.\n\nExit codes are part of the API. Pick a small, documented set: 0 success, 1 a runtime failure such as a missing file, 2 a usage error such as an unknown flag. Scripts branch on these numbers. A tool that returns 0 after failing is worse than one that crashes loudly, because automation will believe it.'),
      rust(String.raw`use std::process;

#[derive(Debug)]
struct Options {
    path: String,
    upper: bool,
}

fn parse(args: &[String]) -> Result<Options, String> {
    let mut path = None;
    let mut upper = false;
    let mut index = 0;
    while index < args.len() {
        match args[index].as_str() {
            "--upper" => upper = true,
            flag if flag.starts_with("--") => {
                return Err(format!("unknown flag: {}", flag));
            }
            value => {
                if path.is_some() {
                    return Err(String::from("only one path is accepted"));
                }
                path = Some(value.to_string());
            }
        }
        index += 1;
    }
    match path {
        Some(path) => Ok(Options { path, upper }),
        None => Err(String::from("missing path")),
    }
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.iter().any(|argument| argument == "--help") {
        println!("usage: shout [--upper] <path>");
        return;
    }
    let options = match parse(&args) {
        Ok(options) => options,
        Err(message) => {
            eprintln!("error: {}", message);
            process::exit(2);
        }
    };
    println!("path={} upper={}", options.path, options.upper);
}`, 'Parsing returns a typed Options value or an explanation. Nothing below this point has to inspect a raw string again.', { runnable: false, label: 'CLI' }),
      note('Under the hood', 'A process begins with three open streams: stdin (0), stdout (1), and stderr (2). `println!` writes to stdout, `eprintln!` writes to stderr. The shell reads the numeric exit status; by convention 0 means success and any non-zero value means failure. `std::process::exit(code)` ends the process immediately, so buffered stdout may not flush. Prefer returning a `Result` from `main` or printing before exiting.', 'note'),
      p('For anything larger than a toy, use the ecosystem rather than growing your own parser. `clap` derives an interface from a struct and provides `--help`, `--version`, value validation, and completions. That is a real dependency with real compile time, so the decision is a trade: hand-rolled parsing for a few positional arguments, clap once you have subcommands or more than a handful of flags. The shell removes quotes before your program starts, so `"two words"` arrives as one argument while `two words` arrives as two. Treat arguments as opaque strings from the operating system and never rebuild a command line by joining with spaces.'),
      rust(String.raw`use std::fs;

fn count_words(text: &str) -> usize {
    text.split_whitespace().count()
}

fn main() {
    let path = match std::env::args().nth(1) {
        Some(path) => path,
        None => {
            eprintln!("usage: wordcount <path>");
            std::process::exit(2);
        }
    };
    match fs::read_to_string(&path) {
        Ok(text) => println!("{}", count_words(&text)),
        Err(error) => {
            eprintln!("could not read {}: {}", path, error);
            std::process::exit(1);
        }
    }
}`, 'The pure core is `count_words`; the outer layer owns files, messages, and exit codes. That split is why the logic is easy to test.', { runnable: false, label: 'CLI' }),
      note('From another language', 'In JavaScript, `process.argv` includes the interpreter path and an unhandled rejection exits non-zero but often with a stack trace. In Python, `sys.argv[0]` is the script name and `argparse` handles the contract for you. In Go, `os.Args[0]` is the binary and flags live in `flag`. Rust gives you the raw vector and no framework in the standard library, which is deliberate: the language stays small, and the ecosystem supplies parsers.', 'note'),
      quiz('Why is printing an error with println! and then exiting 0 a bug?', ['The message is too long', 'The shell and any script will treat the command as successful', 'stdout cannot hold error text', 'Rust forbids printing before exit'], 1, 'Exit status is the machine-readable result. A non-zero code is how the caller learns that the command failed.'),
      quiz('What does env::args() do with an argument that is not valid Unicode?', ['Replaces invalid bytes with question marks', 'Skips it silently', 'Panics, because the iterator yields String', 'Returns an empty String'], 2, 'args() must produce String values. Use args_os() when arbitrary bytes must be handled without a panic.'),
      retrieval('You are writing a small tool that reads a file and prints a count. Describe the parse, run, and report layers, including which stream each message belongs on and which exit codes you would choose.', 'Parse turns `env::args` into a typed options value and reports usage errors on stderr with exit code 2. Run is a pure function that takes the path or the loaded text and returns a Result with the count. Report prints the count to stdout on success and a human diagnosis to stderr with exit code 1 on a runtime failure, so scripts can branch on 0 versus non-zero.', 'Start at the edge: who converts strings, who does the work, who decides the exit status?'),
      drill([
        'Run the word counter with no argument, a missing file, and a real file; record the exit code each time with `echo $?`.',
        'Add a `--upper` flag that uppercases the output, and make the parser reject `--upper` twice with a usage error.',
        'Move the counting logic into a function that accepts `&str` and prove it with three assertions, without starting a process.'
      ]),
      mission([
        'Minutes 0–10: build and run a program that prints its arguments and the executable path.',
        'Minutes 10–30: break the unwrap version with a missing and a non-numeric argument, then rewrite parsing to return Result and print usage on stderr.',
        'Minutes 30–45: complete the Book Lab, then make the parser reject one malformed case it currently accepts.',
        'Minutes 45–65: solve the flags problem without looking at the hints; test the empty vector and a missing value after the flag.',
        'Minutes 65–80: answer the retrieval prompt from memory, then write the tool\'s interface in four lines: purpose, arguments, stdout, exit codes.'
      ]),
      bookMap('chapters 12.1 and 12.3, the command-line and refactoring chapters')
    ],
    checkpoint: checkpoint(
      'Given args = ["--name", "Ada"], read the value after --name and print name=Ada.',
      'let args = ["--name", "Ada"];\n// Read the value after --name and print name=<value>.\n',
      'name=Ada',
      ['The flag is args[0]; its value is args[1].', 'Use `args.get(1)` to avoid indexing past the end.'],
      String.raw`let args = ["--name", "Ada"];
let name = args.get(1).copied().unwrap_or("world");
println!("name={}", name);`
    ),
    problem: 'rsm-flags'
  },
  {
    id: 'rsm-22-threads',
    title: 'Mission 22 · Threads: ownership across a boundary',
    summary: 'Spawn real operating-system threads, move values into them, receive results through joins and channels, and share state only when the ownership rules force you to.',
    level: 'intermediate', minutes: 80, language: 'rust', tags: ['Rust', 'Threads', 'Channels', 'Mutex'],
    objectives: [
      'Spawn a thread and collect its result with join.',
      'Explain why a spawned closure needs move or a scope.',
      'Transfer values with an mpsc channel instead of sharing them.',
      'Choose between scoped threads, channels, and Arc<Mutex<T>> for a given shape of work.'
    ],
    sections: [
      p('A thread is a second stream of execution inside one process. It has its own stack and shares the heap with every other thread. That sharing is the source of both the power and the danger: two threads can touch the same memory at the same time, and if either writes while the other reads, the result is a data race. Rust does not pretend threads are safe. It makes unsafe sharing impossible to express without a wrapper the compiler can check.\n\nStart with the simplest boundary: a thread that owns its work and returns one value. `thread::spawn` takes a closure, runs it on a new thread, and returns a `JoinHandle`. Calling `join` waits for that thread and returns a `Result` containing its value, or an error if the thread panicked.'),
      rust(String.raw`use std::thread;

fn main() {
    let worker = thread::spawn(|| {
        let mut total = 0;
        for number in 1..=5 {
            total += number;
        }
        total
    });

    let result = worker.join().expect("worker panicked");
    println!("sum: {}", result);
}`, 'The closure owns its local total. join waits and hands the value back across the thread boundary.'),
      broken(String.raw`use std::thread;

fn main() {
    let numbers = vec![1, 2, 3, 4];
    let worker = thread::spawn(|| numbers.iter().sum::<i32>());
    println!("sum: {}", worker.join().unwrap());
}`, 'error[E0373]: closure may outlive the current function, but it borrows `numbers`, which is owned by the current function. A spawned thread has an independent lifetime, so the compiler suggests `move`.'),
      p('A channel is the other honest way to cross a boundary: instead of sharing the value, send it. `mpsc` means multi-producer, single-consumer. The sender can be cloned and moved into several threads; the receiver stays with one owner. Sending transfers ownership, so the compiler prevents the sender from using a value after handing it off. Dropping every sender is what ends a receiver loop cleanly.'),
      rust(String.raw`use std::sync::mpsc;
use std::thread;

fn main() {
    let (sender, receiver) = mpsc::channel();

    for worker in 0..3 {
        let sender = sender.clone();
        thread::spawn(move || {
            sender.send(worker * 10).unwrap();
        });
    }
    drop(sender);

    let mut values: Vec<i32> = receiver.iter().collect();
    values.sort();
    println!("{:?}", values);
}`, 'Each thread owns a clone of the sender. Dropping the original lets the receiver finish once every clone is gone.'),
      note('Under the hood', '`thread::spawn` creates an OS thread, not a green task; each has a stack and is scheduled by the kernel. `join` blocks the calling thread and returns `Result<T, Box<dyn Any + Send>>` because a panicking thread reports its payload instead of its value. A channel is a queue: `recv` blocks until a message arrives or every sender is dropped. The default `channel()` is unbounded, so `send` only fails when the receiver is gone; `sync_channel(n)` bounds the queue and makes `send` block when it is full.', 'note'),
      p('Sharing mutable state is the last resort, not the first. When several threads genuinely need to update one value, wrap it in `Mutex` for exclusive access and `Arc` for shared ownership. `Arc` is an atomically reference-counted pointer: cloning it gives another owner, and the value lives until the last owner is gone. `Mutex::lock` returns a guard; the lock is released when the guard is dropped, even if the thread panics.\n\nA scoped thread is often cleaner for fork-join work. `thread::scope` guarantees every thread inside is joined before the scope returns, so the threads may borrow local data without `move`, `Arc`, or `\'static`. Use it when the work is bounded by a function and the results are needed before that function returns.'),
      note('From another language', 'JavaScript has one thread and an event loop; Python has threads but a global interpreter lock for bytecode, so CPU-bound work usually needs processes. Go encourages channels with the slogan "share memory by communicating". Rust supports the same idea but makes the cost explicit: channels move ownership, while `Arc<Mutex<T>>` shares it. There is no runtime to hide which one you chose.', 'note'),
      p('Deadlock is a runtime failure the type system does not prevent. It happens when threads wait on locks in a cycle: thread A holds the first lock and wants the second, thread B holds the second and wants the first. The durable fix is a global lock order, documented and followed everywhere. The other common mistake is holding a guard across a long operation or a channel send, which serialises work you meant to run in parallel.'),
      quiz('Why does a spawned closure usually need move?', ['Threads cannot read memory', 'The thread may outlive the function whose locals it would borrow', 'move makes the closure faster', 'Rust forbids borrowing in closures'], 1, 'A spawned thread has an independent lifetime, so borrowed locals would not be guaranteed to live long enough.'),
      quiz('What ends a loop over receiver.iter()?', ['Calling recv once', 'Dropping every sender', 'Joining the threads', 'Calling close on the receiver'], 1, 'The iterator ends when the channel is disconnected, which happens once all senders are dropped.'),
      retrieval('Explain the difference between a channel and Arc<Mutex<T>> in terms of ownership, and give one workload where each is the better fit.', 'A channel transfers ownership of each message to one receiver, so it fits pipelines and fan-in where work moves in one direction. Arc<Mutex<T>> shares ownership of one value and serialises access, so it fits a counter or cache that many workers must update. Channels avoid shared mutable state entirely; the mutex is the tool when the shared state is the point.', 'Ask who owns the data after the handoff, and whether several threads need to read the same value.'),
      drill([
        'Spawn four threads that each return their index squared, join them, and print the sorted results.',
        'Build a channel fan-in where three producers send one message each and the main thread sums them.',
        'Make two threads lock two mutexes in opposite orders and observe the deadlock with a timeout; then fix it with a documented lock order.'
      ]),
      note('When not to reach for threads', 'Threads pay off for CPU-bound work that can be split into independent chunks. For I/O-bound waiting, async usually scales with fewer OS threads. For a few milliseconds of work, the spawn and join cost can exceed the work itself. Measure before adding concurrency, and keep the single-threaded version as the reference implementation.', 'warn'),
      mission([
        'Minutes 0–10: run the spawn example and change the range; predict the value before running it.',
        'Minutes 10–25: cause the E0373 borrow error on purpose, read the full note, then fix it with move.',
        'Minutes 25–40: build the channel fan-in and prove that dropping every sender ends the receiver loop.',
        'Minutes 40–60: complete the Book Lab, then solve the threaded total problem and test the empty slice.',
        'Minutes 60–80: answer the retrieval prompt from memory and write one sentence on when you would choose async instead.'
      ]),
      bookMap('chapters 16.1 and 16.2, the threads and message-passing sections')
    ],
    checkpoint: checkpoint(
      'Use scoped threads to sum the two halves of [1, 2, 3, 4], then print the total.',
      'let values = vec![1, 2, 3, 4];\n// Split the slice, sum each half in a scoped thread, then print the total.\n',
      '10',
      ['Use `values.split_at(values.len() / 2)`.', '`thread::scope` lets the threads borrow the two slices.'],
      String.raw`let values = vec![1, 2, 3, 4];
let middle = values.len() / 2;
let (left, right) = values.split_at(middle);
let total = std::thread::scope(|scope| {
    let first = scope.spawn(|| left.iter().sum::<i32>());
    let second = scope.spawn(|| right.iter().sum::<i32>());
    first.join().unwrap() + second.join().unwrap()
});
println!("{}", total);`
    ),
    problem: 'rsm-threaded-total'
  },
  {
    id: 'rsm-23-send-sync',
    title: 'Mission 23 · Send, Sync, and shared state without races',
    summary: 'Read the two marker traits that decide what may cross a thread boundary, then use Arc, Mutex, atomics, and channels with a clear reason for each.',
    level: 'advanced', minutes: 80, language: 'rust', tags: ['Rust', 'Send', 'Sync', 'Atomics'],
    objectives: [
      'Explain Send and Sync as auto traits and predict which types implement them.',
      'Diagnose the Rc versus Arc error and choose the right pointer for a thread boundary.',
      'Use Mutex poisoning and atomic orderings deliberately rather than by habit.',
      'Decide between messages, shared immutable data, and shared mutable state.'
    ],
    sections: [
      p('Two marker traits carry most of Rust\'s thread-safety story. A type is `Send` when ownership of a value may be transferred to another thread. A type is `Sync` when a shared reference to it may be used from several threads at once. Neither trait has methods; they are promises about behaviour, and the compiler uses them to reject code that would otherwise be a data race.\n\nMost types are both. The exceptions are the interesting ones. `Rc<T>` is neither, because its reference count is a plain integer that two threads could update simultaneously. `RefCell<T>` is `Send` when `T: Send`, but it is never `Sync`, because its runtime borrow flag is not atomic. Each restriction names the exact mechanism that would break under concurrent access.'),
      broken(String.raw`use std::rc::Rc;
use std::thread;

fn main() {
    let label = Rc::new(String::from("shared"));
    let copy = Rc::clone(&label);

    thread::spawn(move || {
        println!("{}", copy);
    });
}`, 'error[E0277]: `Rc<String>` cannot be sent between threads safely. The note says the trait `Send` is not implemented for `Rc<String>`, and suggests Arc as the thread-safe alternative.'),
      p('`Arc<T>` replaces the plain counter with an atomic one, so cloning and dropping are safe from several threads. But `Arc` only gives shared ownership, not shared mutation. `Arc<T>` hands out `&T`, and you cannot mutate through a shared reference unless the inner type allows it. That is why shared mutable state is written `Arc<Mutex<T>>`: the Arc makes the value reachable, and the Mutex makes each mutation exclusive.\n\nA mutex lock returns a `Result` because a thread may panic while holding the lock. The mutex is then **poisoned**: the protected value may be half-updated, so Rust refuses to hand it out silently. You can recover with `into_inner`, ignore the poison with `unwrap_or_else(|error| error.into_inner())`, or treat the panic as fatal. The important part is that the choice is explicit.'),
      rust(String.raw`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for _ in 0..4 {
        let counter = Arc::clone(&counter);
        handles.push(thread::spawn(move || {
            let mut value = counter.lock().expect("lock poisoned");
            *value += 1;
        }));
    }

    for handle in handles {
        handle.join().unwrap();
    }
    println!("count: {}", *counter.lock().unwrap());
}`, 'Four threads each take the lock, increment, and release it when the guard leaves scope. The total is always four.'),
      note('Under the hood', '`Send` and `Sync` are auto traits: the compiler implements them structurally unless a field opts out. `Arc<T>` is `Send` only when `T: Send + Sync`, because sharing the pointer across threads effectively shares `&T`. `Mutex<T>` is `Sync` when `T: Send`, because access is serialised. `AtomicUsize` is both. `Rc` and `RefCell` opt out through negative impls in the standard library, which is why the error messages are so specific.', 'note'),
      p('An atomic is a value with operations that cannot be interrupted by another thread. Use one when the shared state is a single integer or flag and a mutex would be disproportionate. The ordering argument is the subtle part: `Relaxed` gives atomicity but no synchronisation, `Acquire` and `Release` pair to publish data written before a store, and `SeqCst` gives one global order. A counter usually needs only `Relaxed`; a flag that guards initialisation usually needs `Acquire`/`Release`.'),
      rust(String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::thread;

fn main() {
    let hits = Arc::new(AtomicUsize::new(0));
    let mut handles = Vec::new();

    for _ in 0..8 {
        let hits = Arc::clone(&hits);
        handles.push(thread::spawn(move || {
            hits.fetch_add(1, Ordering::Relaxed);
        }));
    }

    for handle in handles {
        handle.join().unwrap();
    }
    println!("hits: {}", hits.load(Ordering::Relaxed));
}`, 'Relaxed is enough for a pure counter: the only guarantee needed is that no increment is lost.'),
      note('From another language', 'Java has `volatile` and `synchronized`; C++ has `std::atomic` with the same ordering vocabulary. Rust\'s difference is that the safe subset cannot express a data race at all: you must choose `Mutex`, an atomic, or a channel, and each has a type-level consequence. If you come from Go, `sync.Mutex` is the direct analogue, but Rust will not let you forget to unlock, because the guard unlocks on drop.', 'note'),
      p('Choose the weakest tool that expresses the sharing. If threads only read, share an `Arc<T>` and hand out `&T`. If they hand work to one another, use a channel and avoid the shared state entirely. If they must update one value, use `Arc<Mutex<T>>`. Reach for atomics when the state is genuinely a single number and you can explain the ordering. Use `RwLock` when reads vastly outnumber writes and the read critical section is long enough to matter; it allows many readers or one writer, but not both, and can starve writers on some platforms.\n\nHold a lock for the smallest region that needs consistency. Do not hold a guard across a channel send, a file write, or a call that might block: you will serialise threads that had no reason to wait. If you need to return data from the critical section, clone it or move it out, then drop the guard before doing slow work.'),
      quiz('Which statement about Send and Sync is correct?', ['They are methods every type must implement', 'They are auto traits the compiler implements structurally', 'They can be enabled at runtime', 'Only Arc implements them'], 1, 'The compiler derives them from the fields of a type, and the standard library opts out where a mechanism is not thread-safe.'),
      quiz('Why is Arc<RefCell<T>> rejected for sharing across threads?', ['RefCell is slower than Mutex', 'RefCell borrows are tracked with a non-atomic flag, so it is not Sync', 'Arc cannot hold a RefCell', 'RefCell requires a lifetime'], 1, 'The runtime borrow flag would race. Mutex or RwLock provide the synchronisation that RefCell lacks.'),
      retrieval('Explain why Rc is rejected at a thread boundary while Arc is accepted, and why Arc alone is still not enough for mutation.', 'Rc keeps a non-atomic reference count, so two threads cloning or dropping it could lose an update and free the value twice; Arc uses atomic operations, which makes the count safe. Arc only provides shared ownership of an immutable reference, so mutation still needs interior mutability that is safe across threads, such as a Mutex or an atomic, which is why the idiom is Arc<Mutex<T>>.', 'Separate the ownership count from the value inside it.'),
      drill([
        'Change the Rc example to Arc and confirm it compiles; then try to mutate through Arc<String> and read the error.',
        'Wrap the same String in Arc<Mutex<String>>, append from two threads, and print the result.',
        'Replace the mutex counter with AtomicUsize, measure the difference in a loop, and explain which ordering you chose.'
      ]),
      mission([
        'Minutes 0–10: read the Rc error in full and name the exact trait that is missing.',
        'Minutes 10–25: convert the example to Arc, then add a Mutex and mutate from four threads.',
        'Minutes 25–40: trigger a poisoned mutex with a panicking thread and recover the value explicitly.',
        'Minutes 40–60: complete the Book Lab, then solve the shared total problem and test the empty slice.',
        'Minutes 60–80: answer the retrieval prompt, then write a one-paragraph rule for choosing between a channel, a mutex, and an atomic.'
      ]),
      bookMap('chapters 16.3 and 16.4, shared-state concurrency and extensible concurrency')
    ],
    checkpoint: checkpoint(
      'Share a Mutex<i32> behind an Arc, increment it from two scoped threads, and print the final value.',
      'use std::sync::{Arc, Mutex};\n// Share the counter, increment it twice, then print it.\n',
      '2',
      ['Clone the Arc for each thread.', 'Lock the mutex and increment through the guard.'],
      String.raw`use std::sync::{Arc, Mutex};
let counter = Arc::new(Mutex::new(0));
std::thread::scope(|scope| {
    for _ in 0..2 {
        let counter = Arc::clone(&counter);
        scope.spawn(move || {
            *counter.lock().unwrap() += 1;
        });
    }
});
println!("{}", *counter.lock().unwrap());`
    ),
    problem: 'rsm-shared-total'
  },
  {
    id: 'rsm-24-async',
    title: 'Mission 24 · Async: waiting without blocking a thread',
    summary: 'Understand futures as lazy state machines, see what a runtime actually does, and use async only where its trade-offs beat threads.',
    level: 'advanced', minutes: 80, language: 'rust', tags: ['Rust', 'Async', 'Futures', 'Tokio'],
    objectives: [
      'Explain why an async function returns a future and why that future does nothing until polled.',
      'Write async functions, await them, and read join! or select! well enough to run them in a Cargo project.',
      'Recognise blocking work inside an async task and move it to a blocking thread.',
      'Decide between async, threads, and a plain sequential program.'
    ],
    sections: [
      p('Async is a way to wait for many things without dedicating one operating-system thread to each wait. A network read spends almost all of its time idle. Async turns that idle time into an opportunity: one thread can drive thousands of pending operations, waking each one only when its data is ready. The cost is a programming model that splits functions at every await point.\n\nThe first surprise is that calling an async function runs nothing. It builds a future: a value that describes work and can be polled. The runtime polls it, and when it returns `Pending`, the runtime parks it and does something else. When the awaited resource is ready, the runtime polls again. This is why an unused future produces no output and why forgetting `.await` is a logic bug rather than a compile error.'),
      rust(String.raw`async fn fetch_label() -> String {
    String::from("ready")
}

fn main() {
    let future = fetch_label();
    println!("future built, but nothing ran");
    drop(future);
}`, 'The async function is never awaited, so its body never executes. Building a future is cheap and effect-free.', { runnable: false, label: 'Async' }),
      rust(String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Ready(i32);

impl Future for Ready {
    type Output = i32;

    fn poll(self: Pin<&mut Self>, _context: &mut Context<'_>) -> Poll<i32> {
        Poll::Ready(self.0)
    }
}

fn main() {
    let mut future = Ready(42);
    let waker = Waker::noop();
    let mut context = Context::from_waker(waker);
    match Pin::new(&mut future).poll(&mut context) {
        Poll::Ready(value) => println!("{value}"),
        Poll::Pending => println!("pending"),
    }
}`, 'A future is an ordinary trait with one required method. This hand-written future is immediately Ready, so polling it needs no runtime; real I/O futures return Pending and rely on a Waker.'),
      broken(String.raw`async fn fetch_label() -> String {
    String::from("ready")
}

fn main() {
    let label = fetch_label().await;
    println!("{}", label);
}`, 'On the 2015 edition used by this runner, error[E0670]: `async fn` is not permitted in Rust 2015. In a 2021-or-later Cargo project the same line compiles the function, and the `.await` in non-async main then reports error[E0728]: `await` is only allowed inside `async` functions and blocks.'),
      p('`async fn` desugars to a function returning `impl Future<Output = T>`. The compiler transforms the body into a state machine with one state per await point, storing locals that must survive across awaits. That is why futures can be large, why they are moved into the runtime, and why holding a non-`Send` value across an await can make the whole future non-`Send`.\n\nRust ships the `Future` trait and the `async`/`await` syntax, but not a runtime. A runtime supplies an executor, a reactor for I/O, and timers. Tokio is the most common choice; async-std and smol are alternatives. This separation is deliberate: embedded systems can use a tiny executor, and a program that does not need async pays nothing for it.'),
      shell(String.raw`cargo new async-demo
cd async-demo
cargo add tokio --features full`, 'The browser runner has no async runtime, so the Tokio examples below are read-only here. Create this project locally to run them; cargo add writes the dependency and feature flags into Cargo.toml.'),
      rust(String.raw`use tokio::time::{sleep, Duration};

async fn work(id: u32) -> u32 {
    sleep(Duration::from_millis(100)).await;
    id * 10
}

#[tokio::main]
async fn main() {
    let first = work(1);
    let second = work(2);
    let (a, b) = tokio::join!(first, second);
    println!("{} {}", a, b);
}`, 'join! polls both futures on one task, so the two sleeps overlap instead of running one after the other. Run this inside the async-demo project from the shell block above.', { runnable: false, label: 'Async' }),
      note('Under the hood', 'A future is a trait with one required method, `poll`, which takes a `Pin<&mut Self>` and a `Context`. `Pin` guarantees that a self-referential future will not move after it has been polled, because its states may hold pointers into itself. `Waker` is how a resource tells the executor that progress is possible. `await` is a loop that polls a future and yields to the executor on `Pending`. None of this requires a thread per future.', 'note'),
      p('`tokio::spawn` puts a future on the runtime as an independent task. The future must be `Send + \'static`, because it may be moved to another worker thread and may outlive the current function. That is the async analogue of `thread::spawn`\'s `move` requirement. `join!` waits for a fixed set of futures in the same task; `select!` polls several branches and cancels the losers, which is how timeouts and first-response races are built.\n\nCancellation is cooperative and drop-based. Dropping a future stops it at its current await point; partially completed work is abandoned. That is usually right for a timed-out request, but a future must not leave shared state half-updated across an await. The cardinal sin is blocking inside async: `std::thread::sleep`, a synchronous file read, or a CPU-heavy loop occupies the executor thread and prevents every other task on it from progressing. Use the async version when one exists, or `spawn_blocking` for unavoidable blocking work.'),
      rust(String.raw`use tokio::time::{sleep, Duration};

async fn fetch(id: u32) -> u32 {
    sleep(Duration::from_millis(80)).await;
    id * 10
}

#[tokio::main]
async fn main() {
    let task = tokio::spawn(fetch(1));
    tokio::select! {
        result = task => println!("spawned: {:?}", result),
        _ = sleep(Duration::from_millis(100)) => println!("another branch won"),
    }
}`, 'spawn returns a JoinHandle; select! polls several branches and cancels the losers. The spawned task keeps running if select! chooses another branch.', { runnable: false, label: 'Async' }),
      note('From another language', 'JavaScript\'s async functions are driven by the event loop and always start executing immediately until the first await. Rust futures do nothing until polled, and the runtime is a library you choose. Python\'s asyncio is closer to Rust in shape but ships a single event loop with the standard library. Go hides the scheduler behind goroutines and has no async syntax; Rust makes the state machine and the runtime visible, which is more ceremony and more control.', 'note'),
      p('Async is not faster than threads in general. It is more scalable when the workload is dominated by waiting and the number of concurrent operations is large. For a handful of CPU-bound tasks, threads are simpler and often faster. For a single sequential job, plain blocking code is clearer than either.\n\nAsync functions in traits were stabilised in Rust 1.75. They work for many designs, but a trait using `async fn` is not dyn-compatible without extra machinery, because each implementation returns a different future type. When you need `dyn Trait` with async methods, the ecosystem answer is usually an async-trait crate or a boxed future return type.'),
      quiz('What happens when you call an async function without awaiting it?', ['It runs on a background thread', 'It returns a future and the body does not execute', 'It panics', 'It runs until the first await'], 1, 'An async function is a future constructor. The body advances only when the future is polled.'),
      quiz('Why is std::thread::sleep dangerous inside an async task?', ['It uses too much memory', 'It blocks the executor thread, preventing other tasks from progressing', 'It cannot be cancelled', 'It requires a Mutex'], 1, 'The executor thread is shared by many tasks. A blocking sleep stalls all of them; use the runtime\'s async sleep instead.'),
      retrieval('Explain what a runtime adds to async Rust, and why the standard library does not include one.', 'The standard library defines the Future trait and async syntax but no executor, reactor, or timer, so a future is inert until something polls it. A runtime supplies the event loop, wakes tasks through Wakers, drives I/O and timers, and decides how work maps onto threads. Keeping it out of std lets embedded and specialised environments choose a minimal executor and lets programs that do not need async avoid the cost entirely.', 'Think about who calls poll, and who turns a readiness event into a wake.'),
      drill([
        'Write two async functions that each sleep and print, run them with join!, then run them sequentially and compare the elapsed time.',
        'Replace a join! with select! and explain which branch wins and what happens to the loser.',
        'Take a CPU-heavy synchronous function, call it inside an async task, observe the stall, then move it to spawn_blocking.'
      ]),
      note('Project exercise: race and time out two tasks', 'In the async-demo project, write two async functions that sleep for 120 ms and 40 ms and return a label. Await both with tokio::join! and print the labels. Then wrap the slower future in tokio::time::timeout with a 60 ms limit and print "timed out" when it expires. Acceptance: both labels print in the first run; the timeout branch prints "timed out" in the second; the program exits 0 either way. Keep the delay policy in a plain function so cargo test can check it without sleeping.', 'note'),
      note('A practical default', 'If your program makes a few dozen requests and then does real work, threads or even sequential blocking code are easier to reason about. If it holds thousands of connections that are mostly idle, async is the right shape. The deciding question is not "is this modern?" but "how many things am I waiting on at once, and what should the waiting cost?"', 'warn'),
      mission([
        'Minutes 0–10: build a future without awaiting it and prove that nothing runs.',
        'Minutes 10–25: run two async functions with join! and then sequentially; write down the difference.',
        'Minutes 25–40: add a timeout, observe cancellation, and explain what happens to the dropped future.',
        'Minutes 40–60: complete the Book Lab, solve the async-sum problem, then test the retry checkpoint at attempt zero and the cap.',
        'Minutes 60–80: answer the retrieval prompt, then write three sentences on when you would choose threads instead.'
      ]),
      bookMap('chapter 17, Async and Await, and the Async Rust book\'s chapters on futures and runtimes')
    ],
    checkpoint: checkpoint(
      'Sum the first three retry delays 100, 200, 400 and print 700.',
      '// Compute 100 + 200 + 400 without sleeping.\n',
      '700',
      ['Keep a delay and a total.', 'Double the delay after each step.'],
      String.raw`let mut delay = 100;
let mut total = 0;
for _ in 0..3 {
    total += delay;
    delay *= 2;
}
println!("{}", total);`
    ),
    problem: 'rsm-async-sum'
  },
  {
    id: 'rsm-25-macros',
    title: 'Mission 25 · Macros: code that writes code, carefully',
    summary: 'Write declarative macros that match tokens and repeat patterns, understand hygiene, and know when a function or generic is the better answer.',
    level: 'advanced', minutes: 80, language: 'rust', tags: ['Rust', 'Macros', 'macro_rules', 'derive'],
    objectives: [
      'Write a macro_rules! macro with expression fragments and repetition.',
      'Explain macro hygiene and why it prevents accidental name capture.',
      'Distinguish declarative, derive, attribute, and function-like procedural macros.',
      'Choose a function, a generic, or a macro based on what the call site needs.'
    ],
    sections: [
      p('A macro is a compile-time transformation from tokens to tokens. It runs before type checking and before the borrow checker, which makes it powerful and a little dangerous: the errors a user sees are often reported in expanded code they never wrote. Most Rust programmers use macros far more than they define them, and that is the correct ratio.\n\n`macro_rules!` defines a declarative macro. It is a set of rules; each rule has a pattern on the left and an expansion on the right. The pattern matches syntax, not values, so `$value:expr` captures one expression as a syntax tree, and `$($item:expr),*` captures a comma-separated repetition.'),
      rust(String.raw`macro_rules! square {
    ($value:expr) => {
        $value * $value
    };
}

fn main() {
    println!("{}", square!(7));
    println!("{}", square!(2 + 3));
    println!("{}", square!(1.5));
}`, 'The expr fragment keeps `2 + 3` together, so the expansion is `(2 + 3) * (2 + 3)` rather than `2 + 3 * 2 + 3`.'),
      p('Repetition is where macros start to earn their keep. The pattern `$($value:expr),*` means zero or more expressions separated by commas. The expansion mirrors the repetition, and each `$value` inside it expands once per match. A trailing comma variant is conventional, because it lets callers format long invocations naturally. The double braces in the expansion make it a block that evaluates to its final expression.'),
      rust(String.raw`macro_rules! total {
    ($($value:expr),* $(,)?) => {{
        let mut sum = 0;
        $(sum += $value;)*
        sum
    }};
}

fn main() {
    println!("{}", total!(1, 2, 3));
    println!("{}", total!(10, 20,));
    println!("{}", total!());
}`, 'The optional trailing comma is matched by `$(,)?`. The macro-local sum cannot collide with a caller variable of the same name.'),
      note('Under the hood', 'Macro expansion happens during parsing, before name resolution and type checking. `macro_rules!` expands recursively and has a recursion limit to stop runaway expansion. Hygiene gives identifiers created inside the macro a different syntax context from identifiers at the call site, so a local named `sum` in the caller cannot collide with the macro\'s `sum`. Items and some kinds of identifiers are less hygienic than local variables, which is why macros sometimes accept an identifier from the caller.', 'note'),
      broken(String.raw`macro_rules! double {
    ($value:expr) => {
        $value + $value
    };
}

fn main() {
    println!("{}", double!(2, 3));
}`, 'error: no rules expected the token `,`. The single-pattern macro accepts one expression, and the call supplies two. Macro errors point at the invocation, not at a type, because the failure is syntactic.'),
      p('Hygiene is the property that makes macros composable. Identifiers introduced by the macro are distinct from identifiers at the call site, even when they have the same spelling. That is why `total!` can use a local `sum` without stealing a caller\'s variable. It is not absolute: identifiers supplied as arguments deliberately come from the caller, and item names can still collide, so macros that define types or functions must choose names carefully.\n\nMost everyday macros are library-provided. `println!`, `format!`, `vec!`, `assert_eq!`, `write!`, and `matches!` cover most formatting and assertion needs. Derive macros such as `#[derive(Debug, Clone, PartialEq)]` generate impls from a type definition. Attribute macros transform the item they annotate, and function-like procedural macros are invoked with a `!`. Procedural macros require a separate crate with `proc-macro = true`.'),
      note('From another language', 'Ruby and JavaScript have runtime metaprogramming: define_method, proxies, decorators that wrap a function at runtime. Rust macros run at compile time and produce syntax, not a dynamic object graph. C\'s preprocessor is textual and unhygienic; Rust\'s declarative macros match token trees and preserve hygiene. C++ templates are closer in spirit to Rust generics than to macros, though constexpr and reflection blur the line.', 'note'),
      p('Prefer a function when the operation can be a function. Prefer a generic when the operation works for many types through a trait. Reach for a macro only when the call site needs syntax a function cannot express: a variable number of arguments of different types, a new control-flow form, a compile-time assertion, or generated impls. A macro is harder to read, harder to debug, and harder to tool; the bar should be high.\n\nWhen debugging a macro, expand one rule at a time, keep the expansion minimal, and write the code you expect it to produce so you can compare. `cargo expand` prints the post-expansion source, which turns a mysterious type error into an ordinary one (install it once with `cargo install cargo-expand`). A macro is an API: changing a pattern can break callers in ways semver cannot see, so document the accepted forms with examples and keep the pattern narrow.'),
      quiz('What does the expr fragment do for a macro argument?', ['Evaluates it at compile time', 'Captures one expression as a syntax tree', 'Converts it to a string', 'Requires it to be a literal'], 1, 'The fragment parses one expression and keeps its structure, which is what makes precedence safe.'),
      quiz('When is a function a better choice than a macro?', ['When the call needs a variable number of differently typed arguments', 'When the operation can be expressed as an ordinary function call', 'When the code must run before type checking', 'When you need to generate an impl'], 1, 'Functions are easier to read, document, and debug. Macros are for syntax that functions cannot express.'),
      retrieval('Explain macro hygiene and give one bug it prevents, then name one situation where hygiene does not fully protect the caller.', 'Hygiene gives identifiers introduced inside the macro a distinct syntax context, so a macro-local variable cannot accidentally capture or shadow a variable at the call site with the same spelling. It prevents a macro like total! from overwriting the caller\'s sum. It does not protect identifiers passed in as arguments, and item names can still collide, so macros that define types or functions must choose names deliberately.', 'Think about which names are written by the macro author and which are supplied by the caller.'),
      drill([
        'Add a `min!` variant to the total macro that accepts one or more expressions and returns the smallest.',
        'Break the square macro by passing two expressions, read the "no rules expected" error, then add a second rule that accepts two.',
        'Write the expansion of total!(1, 2, 3) by hand, then compare it with the output of cargo expand.'
      ]),
      note('A macro is an API', 'Every macro you publish is a syntax contract. Changing a pattern can break callers in ways that semver cannot see, because macro expansion is not type-checked at the definition site. Keep the pattern narrow, prefer a function or generic when the syntax is not the point, and test the expansion directly.', 'warn'),
      mission([
        'Minutes 0–10: write square! and confirm that square!(2 + 3) is 25, not 11.',
        'Minutes 10–25: build total! with repetition and the optional trailing comma; test zero, one, and many arguments.',
        'Minutes 25–40: demonstrate hygiene by renaming a caller variable to sum and proving the macro still works.',
        'Minutes 40–60: complete the Book Lab, then solve the sum squares problem and test an empty vector.',
        'Minutes 60–80: answer the retrieval prompt, then write a short rule for when you will and will not define a macro.'
      ]),
      bookMap('the Advanced Features chapter, section on macros')
    ],
    checkpoint: checkpoint(
      'Define macro_rules! double so double!(7) expands to 7 + 7, then print the result.',
      '// Define double!, then print double!(7).\n',
      '14',
      ['A macro arm is `($value:expr) => { ... };`.', 'Wrap the expansion in braces so it acts as one expression.'],
      String.raw`macro_rules! double {
    ($value:expr) => {
        $value + $value
    };
}
println!("{}", double!(7));`
    ),
    problem: 'rsm-sum-squares'
  }
];
