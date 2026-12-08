import { p, rust, broken, file, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rsd-16-io',
    title: 'Seminar 16 · I/O is a boundary you must design',
    summary: 'Keep files, paths, encodings, and failures at a thin edge, and make the pure transformation the part you can test without a disk.',
    level: 'advanced',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'I/O', 'Files', 'Paths', 'Errors'],
    objectives: [
      'Separate a pure transformation from the fallible I/O that feeds it.',
      'Choose between read_to_string, read, and buffered line reading.',
      'Handle paths and UTF-8 without platform assumptions.'
    ],
    sections: [
      p('A program that touches the outside world has an edge. On one side are values the compiler can check; on the other are bytes, paths, permissions, clocks, and failures no type can promise in advance. Rust makes that edge unusually visible: `io::Result`, `PathBuf`, `BufRead`, and `ErrorKind` are all part of the design vocabulary. The skill is not memorising every API. It is keeping the boundary thin enough that the interesting logic stays ordinary Rust.'),

      p('The first move is to separate the pure core from the edge. Parsing a log line and counting an ERROR is a function over `&str`; deciding whether a file exists is not. If the edge reads bytes and converts them into a value, the core can be tested with literals, fuzzed without a filesystem, and reused over standard input, a network buffer, or an in-memory `Cursor`.'),

      rust(String.raw`fn count_errors(text: &str) -> usize {
    text.lines()
        .filter(|line| line.split_whitespace().next() == Some("ERROR"))
        .count()
}

fn main() {
    let log = "INFO boot\nERROR disk\nWARN low\nERROR auth\n";
    println!("{}", count_errors(log));
}`, 'The core has no file handle and no Result. It answers one question about text, so its tests need only text.'),

      p('`fs::read_to_string` is the shortest path from a file to a `String`. It opens the file, reads every byte, and validates UTF-8. That last step is a feature: invalid text becomes `ErrorKind::InvalidData` rather than a string full of replacement characters that silently corrupts downstream logic. If the bytes are not text, use `fs::read` and keep a `Vec<u8>`; if the file is large or streamed, use `File::open` plus `BufReader` and never hold the whole thing at once.'),

      p('Paths are not strings. `Path` is a borrowed, unsized view of an operating-system path, the way `str` is a view of text; `PathBuf` owns a path, the way `String` owns text. `join` and `push` understand absolute components and the platform separator. Do not build paths with `format!("{}/{}", directory, name)`: the slash is a Unix assumption, and it is wrong on Windows and inside some archive formats. Ask for the component you mean: `file_name`, `file_stem`, `extension`, `parent`, `with_extension`.'),

      rust(String.raw`use std::path::PathBuf;

fn main() {
    let mut path = PathBuf::from("logs");
    path.push("app.log");
    println!("{}", path.display());
    println!("{:?}", path.extension());
    println!("{:?}", path.file_stem());
}`, 'display is for humans and is lossy; push and join are how a real path is assembled.'),

      p('`display()` is a convenience, not a round-trip. On Unix a path is arbitrary bytes, and on Windows it uses the platform encoding; neither is guaranteed to be valid UTF-8. Converting a path to a string for a message is fine. Converting it to a string so you can pass it back to the filesystem is a bug waiting for a filename the user did not choose.'),

      p('Line-oriented input has its own idiom: `BufRead::lines` yields `io::Result<String>`, strips the newline and an optional carriage return, and reads through a buffer rather than making one syscall per line. `BufReader` is not an optimisation you add after profiling; it is the difference between a pleasant stream and a pathological one. `io::Cursor` implements the same traits over a byte slice, which lets tests exercise the exact production loop without touching the disk.'),

      rust(String.raw`use std::io::{self, BufRead};

fn main() {
    let input = "alpha\nbeta\n";
    let reader = io::Cursor::new(input.as_bytes());

    for line in reader.lines() {
        match line {
            Ok(text) => println!("{}", text),
            Err(error) => eprintln!("read failed: {}", error),
        }
    }
}`, 'The loop is identical for a file, standard input, or a cursor. Only the constructor changes.'),

      p('Reading can fail in the middle of a stream, so every line is a Result. `read_line` appends to a buffer and keeps the newline; trim it deliberately, not by habit. For binary protocols, use `read_exact` into a fixed buffer and parse fields explicitly. The format decides the reader: lines for line-delimited text, exact bytes for headers and frames.'),

      p('What should a function return when it both reads a file and parses a number? Two different errors are now possible. A return type can absorb both only if it can represent both. The smallest honest design is a custom enum with one variant per source, plus `From` implementations so `?` converts each cause without a `map_err` at every call site.'),

      broken(String.raw`use std::fs;

fn main() -> Result<(), std::num::ParseIntError> {
    let text = fs::read_to_string("count.txt")?;
    let count: i32 = text.trim().parse()?;
    println!("{}", count);
    Ok(())
}`, 'error[E0277]: the `?` operator cannot convert `std::io::Error` to `std::num::ParseIntError`. The return type cannot represent the missing-file case.'),

      p('The compiler is asking a design question, not demanding a syntax trick. Either the function returns a type that can hold both errors, or the I/O is moved to a caller that can decide what a missing file means. At an application edge, `Box<dyn std::error::Error>` is often enough and preserves the source chain. In a library, a concrete enum lets callers distinguish `NotFound` from `InvalidData` without matching on prose.'),

      p('`io::Error` carries an `ErrorKind`: `NotFound`, `PermissionDenied`, `AlreadyExists`, `InvalidData`, and others. Match the kind for recoverable policy, such as creating a default file only when the file is absent. Never match the formatted message; it is not stable across platforms or compiler versions. That distinction between kind and message is the difference between a program that behaves and a program that happens to pass on your laptop.'),

      p('Writing has the same shape as reading, with one extra decision: when is the data actually on disk? `File::create` truncates; `OpenOptions` gives append and create-new semantics. A `BufWriter` batches writes, and its `flush` is part of the contract, not an optional cleanup. If the process exits before the buffer is flushed, the bytes may never reach the file. `write_all` is the loop you want, because a single `write` may accept fewer bytes than you supplied. At the edge, the order is: open with explicit options, write through a buffer, flush, then handle the error. The pure core should hand the edge a complete value, not a stream of half-formatted fragments. Tests can use a `Vec<u8>` as a writer and assert the exact bytes; the filesystem only needs one smoke test.'),

      note('Under the hood', 'read_to_string reads bytes and then validates UTF-8; invalid sequences produce InvalidData instead of a lossy conversion. lines allocates one String per line and strips both newline forms. BufReader uses an 8 KiB buffer by default, which is why line reading does not issue a syscall per line. Paths are OsStr, not guaranteed UTF-8: Unix paths are bytes, Windows paths use UTF-16 internally. Standard output is line-buffered, so many small writes pay a flush each time; a BufWriter batches them, and forgetting to flush at the end is a real correctness bug.'),

      quiz('Which reader is the right default for a large text file processed one line at a time?', ['fs::read_to_string', 'File::open plus BufReader', 'fs::read into one Vec<u8>', 'std::io::stdin'], 1, 'BufReader plus lines streams the file and batches reads; read_to_string holds the entire file and duplicates it as a String.'),

      quiz('Why is `format!("{}/{}", dir, name)` the wrong way to build a path?', ['It allocates too much', 'It assumes a separator and can break on Windows or unusual names', 'It cannot handle absolute paths', 'It always produces invalid UTF-8'], 1, 'The separator is platform-specific, and a path component is not necessarily text. PathBuf::push and join understand the platform rules.'),

      quiz('What does `ErrorKind::NotFound` let you do that the error message does not?', ['Recover without allocating', 'Branch on a stable category across platforms', 'Turn the error into a panic', 'Read the file anyway'], 1, 'ErrorKind is part of the API and is stable; the Display text is for humans and may change.'),

      note('From another language', 'Node returns a Buffer or a string and throws on failure, with the encoding chosen by an argument. Python distinguishes text and binary modes and raises UnicodeDecodeError for bad text. Ruby readlines returns an array and hides the handle. Go returns (bytes, error) and a scanner whose Err must be checked after the loop. Rust keeps the failure in every line Result and the encoding in the type, which is more verbose at the edge and much harder to forget in the middle.'),

      retrieval('Why should the pure transformation in a file-processing program be a separate function from the code that opens the file?', 'The pure function can be tested with literals, reused over stdin, a file, or a network buffer, and reasoned about without permissions or timing. The edge function is small and contains the policy decisions: which file, which encoding, what to do when it is missing, and what exit status to return. Separating them reduces the number of interesting failure paths and makes the core total over its input.', 'Ask which part of the program would still make sense if the input came from a String instead of a disk.'),

      drill([
        'Replace `read_to_string` with `File::open` plus `BufReader` in a small program and compare which errors are now possible.',
        'Write a function that returns the extension of a path as an `Option<&str>`, with no allocation.',
        'Build a custom error enum with `Io` and `Parse` variants, implement Display, and use `?` for both sources.'
      ]),

      lab(
        'Boundary Lab · Count error lines',
        'Count the lines whose first word is ERROR. Print the count.',
        'let log = "INFO boot\\nERROR disk\\nERROR auth\\nWARN low\\n";\\n// Count lines whose first word is ERROR, then print the count.\\n',
        '2',
        ['split_whitespace gives the first word.', 'lines() separates the input without keeping the newline.'],
        'let log = "INFO boot\\nERROR disk\\nERROR auth\\nWARN low\\n";\\nlet count = log.lines().filter(|line| line.split_whitespace().next() == Some("ERROR")).count();\\nprintln!("{}", count);',
        'The boundary is where bytes become meaning. Once the log is a &str, counting is a pure question; the file handle never needs to appear in the test.'
      ),

      mission([
        'Run the pure core and the Cursor example; change one line of input and predict the output before running.',
        'Write a version that reads from a file, then move the counting back into a pure function and compare the tests you can write.',
        'Reproduce the E0277 error by adding `?` to the file read, then fix it with a custom error enum.',
        'Solve the path-report problem with a BTreeSet so the file count is deterministic.',
        'Write three sentences: what belongs at the edge, what belongs in the core, and which error type you would expose.'
      ]),

      bookMap('chapter 12 and chapter 9', 'The standard library docs for std::fs, std::io::BufRead, and std::path are the reference for platform behaviour.')
    ],
    checkpoint: checkpoint(
        'Count the ERROR lines in a log containing INFO boot, ERROR disk, and ERROR auth, then print the count.',
        'let log = "INFO boot\\nERROR disk\\nERROR auth";\\n// Print the number of lines whose first word is ERROR.\\n',
        '2',
        ['Use lines() and split_whitespace().', 'Compare the first token with Some("ERROR").'],
        'let log = "INFO boot\\nERROR disk\\nERROR auth";\\nlet count = log.lines().filter(|line| line.split_whitespace().next() == Some("ERROR")).count();\\nprintln!("{}", count);'
    ),
    problem: 'rsd-16-path-report'
  },

  {
    id: 'rsd-17-threads',
    title: 'Seminar 17 · Threads make ownership visible',
    summary: 'Use spawn, scope, move closures, and channels to turn a sequential design into a parallel one without hiding who owns what.',
    level: 'advanced',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Threads', 'Channels', 'Concurrency'],
    objectives: [
      'Choose between scoped threads and static threads from the lifetime of the data.',
      'Move owned state into a thread and receive results through a channel.',
      'Recognise when parallelism pays and when it only adds contention.'
    ],
    sections: [
      p('A thread is a function running somewhere else. Rust does not make that sentence vague: `thread::spawn` requires a closure that is `Send` and `\'static`, because the new thread may outlive the stack frame that created it. That requirement is not ceremony. It is the compiler asking who owns every value the thread touches and whether that value can safely cross a thread boundary.'),

      p('`thread::spawn` returns a `JoinHandle<T>`. Calling `join` waits for the thread and returns `Result<T, Box<dyn Any + Send>>`; the Err case carries a panic payload from the child. Dropping a handle detaches the thread rather than cancelling it, so a program can exit while a detached thread is still running. If the result matters, join it; if the work is genuinely fire-and-forget, make that decision explicit in a comment and a test that observes the effect.'),

      rust(String.raw`use std::thread;

fn main() {
    let values = vec![1, 2, 3, 4];
    let handle = thread::spawn(move || {
        values.iter().sum::<i32>()
    });

    let total = handle.join().unwrap();
    println!("{}", total);
}`, 'The move closure takes ownership of values, so the thread has everything it needs and the compiler can prove there is no dangling borrow.'),

      p('Moving a large value into a thread is a move of its header, not a deep copy. A `Vec` moves its pointer, length, and capacity; the allocation stays put. That is why `move` is often cheap, and why a cloned `Arc` is a better fit when several threads need the same data. The cost is in the synchronization, not in the spelling of the keyword.'),

      p('Scoped threads solve the lifetime problem that spawn cannot. `thread::scope` creates a scope that waits for every thread inside it, which lets those threads borrow from the enclosing stack. The borrow checker accepts it because the scope proves the borrows end before the data does. Use scoped threads for a parallel loop over local slices; use spawn when the work is genuinely independent and may outlive the current function.'),

      rust(String.raw`use std::thread;

fn main() {
    let values = vec![1, 2, 3, 4];

    let total = thread::scope(|scope| {
        let left = scope.spawn(|| values[0] + values[1]);
        let right = scope.spawn(|| values[2] + values[3]);
        left.join().unwrap() + right.join().unwrap()
    });

    println!("{}", total);
}`, 'The closures borrow values, and scope guarantees they finish before the vector is dropped. No Arc is needed for this shape.'),

      p('Channels are the ownership-safe way to send results between threads. `mpsc::channel` is multi-producer, single-consumer: any number of senders can clone the transmitter, and the receiver is one handle. Sending moves the value into the channel; after the last sender drops, the receiver iterator ends. That last-sender rule is how a consumer knows the work is complete without a separate shutdown flag.'),

      rust(String.raw`use std::sync::mpsc;
use std::thread;

fn main() {
    let (sender, receiver) = mpsc::channel();

    let producer = thread::spawn(move || {
        for value in 1..=3 {
            sender.send(value).unwrap();
        }
    });

    let mut total = 0;
    for value in receiver {
        total += value;
    }
    producer.join().unwrap();
    println!("{}", total);
}`, 'The receiver owns the loop until every sender is gone. The producer cannot send after it returns, so the channel closes deterministically.'),

      p('A worker pool is a channel plus a fixed number of consumers. The producer sends jobs, each worker takes one, and a separate result channel carries answers back. The pattern limits concurrency to the number of workers, keeps CPU-bound work from spawning a thread per item, and makes shutdown a matter of dropping the job sender. It is not a scheduler: if one job blocks for a long time, one worker is unavailable, and the queue is the only backpressure.'),

      p('Panics do not cross a thread boundary as exceptions. A panic in a child unwinds that child, runs its destructors, and is captured by the JoinHandle as an Err payload. The parent can choose to propagate it, convert it into a domain error, or continue. A panic in the main thread still terminates the process after unwinding. Because there is no shared exception object, a poisoned Mutex is the other visible trace of a panic that happened while a lock was held.'),

      broken(String.raw`use std::thread;

fn main() {
    let data = vec![1, 2, 3];
    let handle = thread::spawn(|| data.len());
    println!("{}", handle.join().unwrap());
}`, 'error[E0373]: closure may outlive the current function, but it borrows `data`, which is owned by the current function. The help suggests moving the data or using a scoped thread.'),

      p('The two repairs are different designs. `move || data.len()` transfers ownership and is correct when the thread should keep the data. `thread::scope` keeps the borrow and is correct when the data should stay on the parent stack. Reaching for `Arc` in either case adds reference counting without changing the lifetime answer, which is why it is the wrong first move.'),

      p('Parallelism pays when the work is large enough to dominate the cost of spawning and joining, and when the work is independent enough that contention is low. A four-element sum is slower in two threads; a million-element transform is not. Measure with a release build, because debug builds make thread overhead and bounds checks look much worse than they are. The question is never whether threads are fast in the abstract, but whether this workload has enough independent work to amortise the coordination.'),

      p('A worker pool is a small scheduler, and its design questions are the same as any scheduler. How many workers? One per CPU is a common default for CPU-bound work; I/O-bound work may want more, but only if the runtime can actually overlap. What happens when the queue is full? An unbounded queue hides overload; a bounded queue makes the producer block, drop work, or return an error. How does shutdown work? Dropping the sender ends the job stream, but workers may still be running; join them before the process exits. A `JoinHandle` is not a cancellation token. If one job panics, the worker thread dies and the pool silently loses capacity unless the pool catches the panic or replaces the worker. These are product decisions, not library details.'),

      p('The channel perimeter is the part of the design that survives a refactor. If a worker owns a job, it should receive the whole job, not a shared reference to a queue that another thread might mutate. If it returns a result, the result should be a value that is safe to move. The type system checks that the message is `Send`; it does not check that the protocol is complete. Write down the message types, the shutdown condition, and the error path. A channel with three unrelated message shapes and no shutdown variant will eventually grow a fourth shape and a mysterious hang.'),

      note('Under the hood', 'A spawned thread gets its own stack, typically 2 MiB on mainstream platforms, and the OS schedules it. Thread creation is cheap compared with a process but not free. A JoinHandle holds the thread ID and a packet for the return value; joining blocks on that packet. mpsc uses a linked queue with atomic operations and can block the receiver when the queue is empty. Scoped threads are built on the same primitives with a lifetime guarantee enforced by the borrow checker. Sending a value across a channel requires T: Send; sharing a reference across threads requires T: Sync.'),

      quiz('Why does `thread::spawn` require a `\'static` closure?', ['Threads cannot borrow anything', 'The thread may outlive the stack frame that created it', 'The closure must be copied to the heap', 'The OS requires a static address'], 1, 'Spawn has no scope that waits for the thread, so any borrow could outlive its owner. Scoped threads exist to provide that guarantee.'),

      quiz('What happens when the last sender of an mpsc channel is dropped?', ['The receiver panics', 'The receiver iterator ends', 'The channel reopens on the next send', 'All queued values are discarded'], 1, 'Closing the last sender closes the channel; the receiver drains queued values and then ends.'),

      quiz('When is a scoped thread the better default over spawn plus Arc?', ['When the work is I/O-bound', 'When the thread only needs to borrow local data until the scope ends', 'When the result is not needed', 'When the thread must outlive main'], 1, 'Scope gives a compile-time guarantee that the borrow ends before the data, avoiding reference counting for a temporary parallel loop.'),

      note('From another language', 'JavaScript runs one thread with an event loop; worker threads communicate by messages. Python has threads but the GIL makes CPU-bound parallelism unreliable; multiprocessing is the usual escape. Go starts goroutines cheaply and communicates over channels; Rust threads are OS threads by default, and the compiler checks Send and Sync. Java threads share mutable objects freely and rely on locks and the memory model. Rust makes the sharing rule part of the type, so a data race is a compile error rather than a runtime possibility.'),

      retrieval('Explain why a closure passed to `thread::spawn` usually needs `move`, and when a scoped thread lets you omit it without creating a dangling reference.', 'Spawn has no scope tying the child lifetime to the parent, so a borrowed local could outlive its stack frame; move transfers ownership and satisfies the required static lifetime. A scoped thread is guaranteed by thread::scope to finish before the scope exits, so borrowing a local is safe and the compiler can prove it. The choice is about lifetime, not about whether the closure happens to look nicer with move.', 'Ask who guarantees that the thread finishes before the borrowed value is dropped.'),

      drill([
        'Spawn a thread that returns a String, join it, and print the value. Then drop the handle without joining and explain what the program does.',
        'Convert the scoped sum into a function that takes a slice and returns the sum, so the borrow relationships are visible in the signature.',
        'Build a two-worker channel pipeline that squares numbers and sends the results to a collector; measure whether it beats the sequential version on ten million items.'
      ]),

      lab(
        'Thread Lab · Sum two halves',
        'Use two scoped threads to sum [1, 2] and [3, 4], join both, and print the total.',
        'use std::thread;\\nlet values = [1, 2, 3, 4];\\n// Spawn two scoped threads and print their combined total.\\n',
        '10',
        ['`thread::scope` lets the closures borrow values.', 'Join each handle before adding the results.'],
        'use std::thread;\\nlet values = [1, 2, 3, 4];\\nlet total = thread::scope(|scope| {\\n    let left = scope.spawn(|| values[0] + values[1]);\\n    let right = scope.spawn(|| values[2] + values[3]);\\n    left.join().unwrap() + right.join().unwrap()\\n});\\nprintln!("{}", total);',
        'A scoped thread is a borrow with a deadline. The scope is the proof that the deadline is respected, which is why no Arc is needed for a parallel loop over local data.'
      ),

      mission([
        'Run the spawn, scope, and channel examples; for each, write down who owns the data at the moment the thread starts.',
        'Break the spawn example by removing move, read E0373, and repair it once with move and once with scope.',
        'Answer the retrieval prompt from memory, then explain the difference between join and detach out loud.',
        'Solve the chunk-maxima problem. Do the chunking sequentially first, then describe how you would distribute it.',
        'Write a short rule for when you will reach for threads, and one workload where you will deliberately stay sequential.'
      ]),

      bookMap('chapter 16', 'The standard library docs for std::thread, std::sync::mpsc, and scoped threads are the reference for the exact guarantees.')
    ],
    checkpoint: checkpoint(
        'Spawn a thread that prints 42, join it, and print done.',
        'use std::thread;\\n// Spawn a thread that prints 42, join it, then print done.\\n',
        '42\\ndone',
        ['The closure can be a simple println!.', 'Call join on the handle before printing done.'],
        'use std::thread;\\nlet handle = thread::spawn(|| println!("42"));\\nhandle.join().unwrap();\\nprintln!("done");'
    ),
    problem: 'rsd-17-thread-chunks'
  },

  {
    id: 'rsd-18-sync',
    title: 'Seminar 18 · Shared state is a lock design problem',
    summary: 'Use Send, Sync, Arc, Mutex, RwLock, and atomics deliberately, and treat lock scope, ordering, and poisoning as part of the data model.',
    level: 'advanced',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Concurrency', 'Mutex', 'Atomics', 'Send', 'Sync'],
    objectives: [
      'Explain Send and Sync and why Rc is rejected at a thread boundary.',
      'Choose between Mutex, RwLock, and atomics from the access pattern.',
      'Recognise deadlock, contention, and poisoning as design failures rather than random events.'
    ],
    sections: [
      p('Shared state is where concurrency stops being a scheduling detail and becomes a data-model question. Rust gives you three broad tools: atomics for small values with a defined memory ordering, locks for compound state that must be updated together, and message passing when ownership can move instead of being shared. The compiler enforces the first rule that makes all three safe: a value may be shared across threads only when its type is `Sync`, and moved across threads only when it is `Send`.'),

      p('`Send` means a value can be transferred to another thread. `Sync` means a shared reference to the value can be used from another thread, which is equivalent to `&T: Send`. Most owned types are both. `Rc<T>` is neither, because its count is not atomic. `RefCell<T>` is `Send` if `T` is Send but not `Sync`, because its borrow flag is not atomic. `Arc<T>` is `Send` and `Sync` when `T` is Send and Sync; `Mutex<T>` is Sync when T is Send, because the lock serialises access.'),

      rust(String.raw`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();

    for _ in 0..4 {
        let shared = Arc::clone(&counter);
        handles.push(thread::spawn(move || {
            let mut guard = shared.lock().unwrap();
            *guard += 1;
        }));
    }

    for handle in handles {
        handle.join().unwrap();
    }
    println!("{}", *counter.lock().unwrap());
}`, 'Arc makes the Mutex shareable; Mutex makes the inner value mutable through a shared reference. The guard is the exclusive borrow, enforced at runtime.'),

      p('`Arc<Mutex<T>>` is the standard shared-mutable cell, but it is not a magic thread-safe object. The lock protects only while the guard is alive. If you clone the inner value out of the guard and mutate the clone, you have not mutated the shared state. If you hold the guard across a long computation or an I/O call, you have serialised every other thread for that entire duration. The right lock scope is as small as the invariant requires and as large as consistency requires; there is no universal size.'),

      p('Deadlock is a cycle of waits. Two threads each hold one lock and ask for the other; neither can make progress. Rust cannot prevent it because the locks are values and the acquisition order is a runtime property. The practical defenses are a global lock order, one lock instead of two, or a message-passing design that removes the shared lock entirely. A timeout-aware lock API can turn a hang into a diagnosable error, but it does not fix the cycle.'),

      p('A Mutex becomes poisoned when a thread panics while holding the guard. Subsequent `lock()` calls return `Err(PoisonError)` rather than pretending the protected invariant is intact. You can recover the guard with `into_inner()` if the data is still valid, but that is a claim you must justify. In many services, poisoning is a signal to fail the request and log the panic, not to silently continue with half-updated state.'),

      rust(String.raw`use std::sync::{Arc, RwLock};
use std::thread;

fn main() {
    let config = Arc::new(RwLock::new(String::from("v1")));

    let readers: Vec<_> = (0..3).map(|_| {
        let shared = Arc::clone(&config);
        thread::spawn(move || shared.read().unwrap().clone())
    }).collect();

    let writer = {
        let shared = Arc::clone(&config);
        thread::spawn(move || {
            *shared.write().unwrap() = String::from("v2");
        })
    };

    writer.join().unwrap();
    for reader in readers {
        println!("{}", reader.join().unwrap());
    }
}`, 'RwLock allows concurrent readers or one writer. It is a good fit only when reads dominate and the read critical section is long enough to matter.'),

      p('`RwLock` is not automatically faster than `Mutex`. Its bookkeeping is more complex, and on some platforms it can starve writers or readers under heavy contention. Use it when the workload is genuinely read-heavy and the protected section is large enough to amortise the extra cost. For a single integer, a lock of either kind is usually the wrong tool.'),

      rust(String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::thread;

fn main() {
    let count = Arc::new(AtomicUsize::new(0));
    let mut handles = Vec::new();

    for _ in 0..4 {
        let shared = Arc::clone(&count);
        handles.push(thread::spawn(move || {
            shared.fetch_add(1, Ordering::SeqCst);
        }));
    }

    for handle in handles {
        handle.join().unwrap();
    }
    println!("{}", count.load(Ordering::SeqCst));
}`, 'An atomic is a single value with indivisible operations. It avoids a lock, but it cannot protect a multi-field invariant.'),

      p('Atomics are for single values, not compound state. `fetch_add` is indivisible, but two separate atomic updates are not a transaction. Memory ordering controls which other memory operations may be observed around the atomic operation. `SeqCst` is the easiest to reason about and the strongest; `Relaxed` is useful for counters where only the final value matters; `Acquire` and `Release` form the usual publish/subscribe pair. If you cannot explain why a weaker ordering is sufficient, use SeqCst and measure later.'),

      p('Lock granularity is the design lever. One global lock is easy to reason about and terrible under contention. One lock per shard is faster and harder to keep consistent. A lock-free structure may be faster for a narrow workload and far harder to prove correct. The right answer depends on the invariant, not on a slogan about lock-free code. Start with the simplest correct lock, measure, and split only when the contention is real.'),

      broken(String.raw`use std::rc::Rc;
use std::thread;

fn main() {
    let value = Rc::new(5);
    let shared = Rc::clone(&value);
    thread::spawn(move || println!("{}", shared));
}`, 'error[E0277]: `Rc<i32>` cannot be sent between threads safely. The compiler notes that `Rc<i32>` is not `Send` because its reference count is non-atomic.'),

      p('The repair is not to force the compiler. Use `Arc` when the value must be shared across threads, and use `Rc` when it must not. If the shared state also needs mutation, add a lock or an atomic. The error is a design review in one line: the type told you that its ownership model is local to one thread.'),

      p('The best lock is often no lock. If a value is only written during startup and read afterward, freeze it into an `Arc<[T]>` or a plain `Arc<T>` and remove the lock entirely. If each thread can own a shard, partition the data and sum the shards at the end; that is usually faster and easier to test than a fine-grained mutex. If a message can move ownership, a channel may replace shared state. Reach for `Arc<Mutex<_>>` when the invariant genuinely spans threads and cannot be partitioned. Then write the invariant down: what fields change together, which lock protects them, and in what order locks may be acquired. A lock without a documented invariant is a future deadlock or a future data corruption. Write the invariant before the lock, not after the bug.'),

      note('Under the hood', 'A Mutex is a small lock word plus the protected value; uncontended acquisition is usually a compare-and-swap, and contention parks the thread. A guard is an RAII handle whose Drop unlocks. RwLock tracks readers and a writer with more state and can be slower for short sections. Atomics compile to machine instructions with ordering constraints that restrict compiler and CPU reordering. Arc uses two atomic counters, one strong and one weak; Rc uses plain integers, which is why it is faster and not Send. Poisoning is a flag set during unwinding when a guard is dropped after a panic.'),

      quiz('Which type is Send but not Sync?', ['Rc<i32>', 'RefCell<i32>', 'Mutex<i32>', 'Arc<i32>'], 1, 'RefCell can move to another thread if its contents can, but a shared reference to it is not safe because the borrow flag is not atomic.'),

      quiz('When should you prefer a Mutex over an atomic?', ['When the protected state is one integer', 'When several fields must change together as one invariant', 'When there are no threads', 'When you need a read-mostly configuration'], 1, 'Atomics protect one value at a time; a compound invariant needs a lock or a different design.'),

      quiz('What does a poisoned Mutex mean?', ['The lock is permanently locked', 'A thread panicked while holding the guard', 'The value was moved out', 'The lock is contended'], 1, 'Poisoning records that a panic occurred while the invariant may have been violated. Recovery is a deliberate claim that the data is still usable.'),

      note('From another language', 'Java synchronized blocks and Go mutexes protect shared memory, but neither type system prevents sharing a non-thread-safe object. C++ has std::mutex and std::atomic with a memory model close to Rust, but the compiler does not stop you from sending a raw reference to another thread. Rust makes Send and Sync auto traits, so the rejection happens at the boundary. The cost is more type-level design; the benefit is that a data race is not a class of bug you can accidentally ship.'),

      retrieval('Why is `Arc<Mutex<T>>` not automatically a good design, and what two questions should you ask before choosing it?', 'It adds atomic reference counting and runtime locking to every access, and it centralises contention on one lock. The two questions are: does more than one thread genuinely need to own or mutate this value, and can the state be message-passed or split so the lock is unnecessary? If the answer is yes to sharing and no to a simpler ownership model, then Arc and Mutex are the honest cost. If not, they are complexity without a guarantee.', 'Separate ownership from mutation, then ask whether the contention is real.'),

      drill([
        'Remove the Arc from the counter example and explain the compiler error; then replace Arc with Rc and explain the different error.',
        'Write a two-lock program that deadlocks, then fix it by imposing a global lock order.',
        'Replace the Mutex counter with an AtomicUsize and explain which invariant is now impossible to protect.'
      ]),

      lab(
        'Lock Lab · Add ten from two threads',
        'Share a Mutex-protected total across two threads. Each thread adds 10. Join both and print the total.',
        'use std::sync::{Arc, Mutex};\\nuse std::thread;\\nlet total = Arc::new(Mutex::new(0));\\n// Spawn two threads that each add 10 through the lock.\\n',
        '20',
        ['Clone the Arc before moving it into each thread.', 'Lock, add through the guard, then let the guard drop.'],
        'use std::sync::{Arc, Mutex};\\nuse std::thread;\\nlet total = Arc::new(Mutex::new(0));\\nlet mut handles = Vec::new();\\nfor _ in 0..2 {\\n    let shared = Arc::clone(&total);\\n    handles.push(thread::spawn(move || {\\n        *shared.lock().unwrap() += 10;\\n    }));\\n}\\nfor handle in handles {\\n    handle.join().unwrap();\\n}\\nprintln!("{}", *total.lock().unwrap());',
        'The lock buys correctness for the read-modify-write, not speed. Two threads adding ten is a correctness exercise; a benchmark would show the sequential version winning.'
      ),

      mission([
        'Run the Mutex, RwLock, and atomic examples; for each, write down exactly what the synchronization protects.',
        'Reproduce the Rc error, then fix it with Arc and explain why Arc alone is not enough for mutation.',
        'Build a deliberate deadlock with two locks, observe it with a timeout, and fix the order.',
        'Answer the retrieval prompt from memory, then solve the meter problem with a single mutable value.',
        'Write a rule for choosing Mutex, RwLock, or atomic based on the invariant rather than the type name.'
      ]),

      bookMap('chapter 16', 'The standard library docs for std::sync, std::sync::atomic, and the Nomicon chapter on Send and Sync go deeper into ordering.')
    ],
    checkpoint: checkpoint(
        'Create an AtomicUsize, add one with SeqCst, and print the value.',
        'use std::sync::atomic::{AtomicUsize, Ordering};\\nlet count = AtomicUsize::new(0);\\n// Add one and print the value.\\n',
        '1',
        ['fetch_add returns the previous value.', 'load reads the current value with an ordering.'],
        'use std::sync::atomic::{AtomicUsize, Ordering};\\nlet count = AtomicUsize::new(0);\\ncount.fetch_add(1, Ordering::SeqCst);\\nprintln!("{}", count.load(Ordering::SeqCst));'
    ),
    problem: 'rsd-18-atomic-meter'
  },

  {
    id: 'rsd-19-async',
    title: 'Seminar 19 · Async is a state machine you can reason about',
    summary: 'See a Future as a suspendable state machine, separate the runtime from the syntax, and design cancellation and backpressure at the edges.',
    level: 'advanced',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Async', 'Futures', 'Tokio', 'Concurrency'],
    objectives: [
      'Explain what an async function returns and who polls it.',
      'Use await, select, and cancellation with an explicit ownership story.',
      'Recognise blocking work, unbounded queues, and missing backpressure as design bugs.'
    ],
    sections: [
      p('An async function does not run when you call it. It returns a value that implements `Future`, and nothing happens until an executor polls that future. Each poll advances the state machine until it either produces a value or registers that it is waiting. That is the entire model. The syntax is convenient, but the semantics are a state machine plus a waker, and most async bugs come from forgetting who owns the machine and who is allowed to drive it.'),

      p('A `Future` has one method: `poll(self: Pin<&mut Self>, context: &mut Context) -> Poll<Self::Output>`. `Poll::Ready(value)` finishes; `Poll::Pending` means the future cannot make progress now and has arranged for the waker in the context to be notified when it can. The executor is a loop that polls ready tasks, parks when none are ready, and wakes when a waker fires. The runtime is not part of the language; Tokio, async-std, and a hand-written executor all provide that loop.'),

      rust(String.raw`#[derive(Debug, PartialEq)]
enum Fetch {
    Start,
    Waiting(u32),
    Done(u32),
}

impl Fetch {
    fn step(self) -> Self {
        match self {
            Fetch::Start => Fetch::Waiting(1),
            Fetch::Waiting(attempt) if attempt < 3 => Fetch::Waiting(attempt + 1),
            Fetch::Waiting(attempt) => Fetch::Done(attempt),
            Fetch::Done(value) => Fetch::Done(value),
        }
    }
}

fn main() {
    let mut state = Fetch::Start;
    for _ in 0..4 {
        state = state.step();
    }
    println!("{:?}", state);
}`, 'This is the shape an async function compiles into: a state enum, a step function, and a driver that keeps polling until Done.'),

      p('`async fn` is sugar for a function returning `impl Future<Output = T>`. Each `.await` is a suspension point where the compiler stores the local state in the future. The future is lazy: creating it does no work. That is why an async function called without being awaited or spawned produces a warning in many runtimes and no side effect. The value is a recipe, not a running task.'),

      p('Pinning is the other half of the model. A future can contain references to its own locals, so moving it after it has been polled could invalidate those references. `Pin<&mut F>` is the type-level promise that the future will not move again. Most application code never names Pin because `async` and `.await` hide it, but the constraint explains why a future is not always a plain value you can put in a Vec and reorder freely.'),

      rust(String.raw`fn retry_delay(attempt: u32) -> u64 {
    let exponent = attempt.min(6);
    (1u64 << exponent) * 100
}

fn main() {
    for attempt in 0..5 {
        println!("attempt {} waits {} ms", attempt, retry_delay(attempt));
    }
}`, 'Retry policy is ordinary logic. Keeping the delay calculation synchronous and pure makes it testable without a runtime or a clock.'),

      file('rust', String.raw`use tokio::time::{sleep, Duration};

async fn fetch_with_retry(url: &str, attempts: u32) -> Result<String, reqwest::Error> {
    let mut last_error = None;
    for attempt in 0..attempts {
        match reqwest::get(url).await {
            Ok(response) => return response.text().await,
            Err(error) => {
                last_error = Some(error);
                sleep(Duration::from_millis(100 * (1 << attempt))).await;
            }
        }
    }
    Err(last_error.expect("at least one attempt"))
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    println!("{}", fetch_with_retry("https://example.com", 3).await?);
    Ok(())
}`, 'A production async sketch: the runtime drives the future, the retry loop owns the backoff, and each await is a cancellation point.', 'Async sketch'),

      p('Cancellation is cooperative. Dropping a future stops polling it, but the future does not get a special exception or a chance to finish its cleanup unless its Drop implementation does something. A `select!` that takes the first of two branches drops the other future; if that future was halfway through a file write, the write may be incomplete. Design operations so that being dropped at any await is safe, or move the critical section into a spawned task that owns its completion.'),

      p('Blocking inside async is a common performance bug. A synchronous file read, a CPU-heavy loop, or a `std::thread::sleep` blocks the executor thread, which may be responsible for many other tasks. Use the runtime blocking pool or a dedicated thread for CPU work, and never hold a lock across an await unless the lock is designed for it. An async Mutex exists for the cases where the guard must survive a suspension; a std Mutex guard is not Send and cannot be held across await in a spawned task.'),

      broken(String.raw`fn main() {
    let value = std::future::ready(1);
    println!("{}", value);
}`, 'error[E0277]: `Ready<i32>` does not implement `Display`. A future is a recipe, not the result. Formatting it cannot run it.'),

      p('The fix is not to format the future, or to add `.await` in a non-async function and hope. Someone must drive the future. In an application that is a runtime attribute such as `#[tokio::main]`; in a test it is a runtime-specific block_on; in a library it is the caller. If you are writing a library, return futures and let the application choose the executor. If you are writing the application, choose one runtime and keep the boundary explicit.'),

      p('Backpressure is the difference between a service that degrades and a service that dies. An unbounded channel accepts work faster than it can be processed, grows until memory is exhausted, and hides the overload until the failure is catastrophic. A bounded channel makes the producer wait or fail fast, which is a policy decision you can observe. The same choice appears in connection pools, request queues, and buffered streams. Capacity is an API surface, not an implementation detail.'),

      p('Structured concurrency is the discipline that keeps async systems debuggable. A task should have an owner, a cancellation path, and a place where its failure is observed. Spawning a task and discarding the handle is the async equivalent of detaching a thread: it can outlive the request that created it and report nowhere. `select!` is useful precisely because it makes the ownership of the losing branch explicit; the loser is dropped, so its cleanup must be drop-safe. Timeouts are a policy layered on top of cancellation, not a property of the future. And every queue should have a bound, because an unbounded queue turns overload into a memory leak with a delay.'),

      p('A runtime is not an abstraction you can swap after the fact. Tokio, async-std, and a hand-written executor differ in scheduling, I/O readiness, timers, and the traits a future must satisfy. A library that returns a plain `Future` keeps the choice open; an application that spawns tasks and uses a runtime-specific timer has already chosen. Make that choice in one place, keep the runtime out of the pure logic, and test the state machine without the runtime. When the runtime is wrong for the workload, the symptom is usually latency or memory growth, not a type error, so measure before assuming async is faster.'),

      note('Under the hood', 'An async fn is compiled into an enum whose variants represent suspension points; locals that live across await are stored in the future. The executor owns a run queue and a waker registry. Tokio uses a work-stealing scheduler for tasks and a separate blocking pool for synchronous work. Polling is cooperative: a future that never returns Pending starves everything else on that worker. Pin exists because self-references would otherwise be invalidated by a move; most futures are !Unpin, and Box::pin is the escape hatch when you need a stable address.'),

      quiz('What does calling an async function without awaiting or spawning it do?', ['Runs it on the current thread', 'Returns a future and performs no work yet', 'Starts a background task', 'Blocks until completion'], 1, 'The future is lazy. An executor must poll it before any of the body runs.'),

      quiz('Why can blocking a runtime worker be worse than blocking a dedicated thread?', ['It uses more memory', 'It prevents other tasks scheduled on that worker from making progress', 'It disables the waker', 'It makes the future unpinned'], 1, 'Executors multiplex many tasks onto a small number of workers; a blocking call stalls all tasks assigned to that worker.'),

      quiz('What does dropping a future do?', ['Runs its cleanup to completion', 'Stops polling it and drops its stored state', 'Sends a cancellation exception', 'Waits for the next poll'], 1, 'Cancellation is cooperative and drop-based. Any cleanup must happen in Drop or in a separately owned task.'),

      note('From another language', 'JavaScript async functions run on a single-threaded event loop and return Promises; Rust futures are lazy and need an executor. Python asyncio has a similar event loop and task model, but the GIL is still present for CPU work. Go hides the scheduler behind goroutines and channels; Rust exposes the runtime choice and makes blocking a visible risk. Kotlin coroutines are closer to Rust in the suspend/resume model, but cancellation is structured into scopes. The common mistake is treating async as “threads but cheaper”; it is a different execution model with cooperative scheduling.'),

      retrieval('Explain why an async function returns a future instead of running immediately, and what an executor contributes that the function itself does not.', 'The async function compiles into a state machine that can suspend at await points; calling it only constructs that machine. The executor owns the loop that polls the machine, parks when there is no work, and wakes it when an external event fires. The function describes the computation, while the executor supplies time, scheduling, and the waker plumbing. Without an executor, nothing drives the future and no side effect occurs.', 'Separate the recipe from the cook who keeps checking the oven.'),

      drill([
        'Write a three-state enum that models a request lifecycle and step it until completion; then mark where an await would suspend.',
        'Write a synchronous retry policy with exponential backoff and test it at attempts 0, 3, and 10.',
        'Take an async sketch and list every await point where dropping the future could lose an in-progress operation.'
      ]),

      lab(
        'Async Lab · Await a value',
        'Define `async fn double(value: i32) -> i32`, await `double(21)` inside an async block, and print the result with a small `block_on`. Print 42.',
        String.raw`// Define async fn double, then block_on an async block that awaits it.`,
        '42',
        ['An async function returns a Future; calling it does not run the body.', 'A ready future needs no waker notification, but `Box::pin` gives the executor a stable address.'],
        String.raw`use std::future::Future;
use std::pin::Pin;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};

struct Noop;

impl Wake for Noop {
    fn wake(self: Arc<Self>) {}
}

fn block_on<F: Future>(future: F) -> F::Output {
    let waker = Waker::from(Arc::new(Noop));
    let mut context = Context::from_waker(&waker);
    let mut future = Box::pin(future);
    match future.as_mut().poll(&mut context) {
        Poll::Ready(value) => value,
        Poll::Pending => panic!("this lab future must be ready on the first poll"),
    }
}

async fn double(value: i32) -> i32 {
    value * 2
}

let value = block_on(async { double(21).await });
println!("{}", value);`,
        'An async fn is a state machine; `.await` yields at suspension points. A runtime is just a loop that polls ready futures, parks when none are ready, and wakes on events. This lab uses an immediately-ready future, so a no-op waker is sufficient; the retry problem adds a real park-and-wake executor.'
      ),

      mission([
        'Run the state machine and retry examples; for each, mark the exact point where an async version would yield.',
        'Write the retrieval answer, then explain the difference between a future and a task in your own words.',
        'Read the Tokio sketch and list every cancellation point; identify which operation would need a Drop guard.',
        'Solve the retry-count problem, including the empty and all-failure cases.',
        'Write a short design note: one place you would use async, one place you would use threads, and why.'
      ]),

      bookMap('chapter 17 and chapter 20', 'The Async Book and the Tokio tutorial are the practical references for executors, pinning, and cancellation.')
    ],
    checkpoint: checkpoint(
        'Model a job as an enum Queued, Running, Done. Step Running once and print the next state.',
        '#[derive(Debug)]\\nenum Job { Queued, Running, Done }\\nlet job = Job::Running;\\n// Compute the next state and print it.\\n',
        'Done',
        ['Match on the current job.', 'Queued goes to Running; Running goes to Done; Done stays Done.'],
        '#[derive(Debug)]\\nenum Job { Queued, Running, Done }\\nlet job = Job::Running;\\nlet next = match job {\\n    Job::Queued => Job::Running,\\n    Job::Running => Job::Done,\\n    Job::Done => Job::Done,\\n};\\nprintln!("{:?}", next);'
    ),
    problem: 'rsd-19-async-retry'
  },

  {
    id: 'rsd-20-unsafe',
    title: 'Seminar 20 · Unsafe is a proof obligation',
    summary: 'Use raw pointers, MaybeUninit, transmute, and FFI only with a stated invariant, a safe wrapper, and a test or tool that checks the claim.',
    level: 'advanced',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Unsafe', 'FFI', 'Miri', 'Soundness'],
    objectives: [
      'State the exact invariant that makes an unsafe block sound.',
      'Wrap unsafe operations behind a safe API that cannot be misused.',
      'Use Miri and targeted tests to challenge aliasing and initialization claims.'
    ],
    sections: [
      p('`unsafe` does not turn off the borrow checker, the type checker, or the optimizer. It unlocks five capabilities: dereferencing a raw pointer, calling an unsafe function, accessing a mutable static, implementing an unsafe trait, and accessing a union field. Everything else is still checked. The keyword is a promise that you have verified a condition the compiler cannot express, and the compiler trusts that promise when it optimizes. A wrong promise is undefined behaviour, not a friendly runtime error.'),

      p('The core skill is writing the invariant as a sentence before writing the block. For a raw pointer read: the pointer is non-null, aligned, points to an initialized value of the right type, and the value is alive for the duration of the read, with no conflicting mutation. If you cannot state all of that, the unsafe block is not ready. The sentence is also the beginning of the safety comment that every unsafe block should carry.'),

      rust(String.raw`fn main() {
    let values = [10, 20, 30];
    let pointer = values.as_ptr();

    // SAFETY: pointer came from values, index 1 is in bounds, and values
    // is not mutated while the reference is alive.
    let second = unsafe { *pointer.add(1) };
    println!("{}", second);
}`, 'The pointer arithmetic is unsafe; the proof is local and small. The safe slice API would be better here, which is the point of the exercise.'),

      p('Raw pointers are not references. They may be null, dangling, unaligned, or aliased, and the compiler does not track their lifetimes. Creating one is safe; dereferencing it is not. Pointer arithmetic is in units of the pointee type and must stay within the allocation (one past the end is allowed for comparison, not for a read). Provenance matters: a pointer derived from one allocation cannot be used to access another, even if the addresses happen to match.'),

      p('`MaybeUninit<T>` represents a value that may not be initialized. It is the correct tool for building a buffer incrementally, because creating a `T` before it is valid would already be undefined behaviour for types with invariants. You write into the slot, then call `assume_init` only when every byte is valid. Dropping a MaybeUninit does not drop the inner value; if you initialized it, you must drop it yourself or transfer ownership out.'),

      rust(String.raw`use std::mem::MaybeUninit;

fn main() {
    let mut slot = MaybeUninit::<u32>::uninit();
    slot.write(7);

    // SAFETY: write initialized the value exactly once, and it has not
    // been moved or dropped since.
    let value = unsafe { slot.assume_init() };
    println!("{}", value);
}`, 'MaybeUninit is how you say “not yet a T” without lying. The unsafe step is the proof that initialization has happened.'),

      p('`transmute` is the most dangerous tool in the list because it asks the compiler to reinterpret bits with almost no checks. It can change a value into a different type of the same size, but size equality is not validity: a `u32` with an invalid bit pattern is not a valid `char`, and a `Vec` is not a `String` just because the layouts happen to match. Prefer `from_ne_bytes`, `to_ne_bytes`, `as` casts with explicit range checks, or a safe conversion trait. If transmute is genuinely necessary, write the layout and validity proof next to it.'),

      file('rust', String.raw`use std::os::raw::c_int;

extern "C" {
    fn abs(input: c_int) -> c_int;
}

fn main() {
    // SAFETY: abs is a pure C function with the declared signature; the
    // argument is an i32 and the return value is used immediately.
    let value = unsafe { abs(-7) };
    println!("{}", value);
}`, 'FFI is an unsafe boundary by definition: the Rust compiler cannot verify the C signature, the ABI, or the library version. Wrap it once, document the contract, and keep the unsafe block small.', 'FFI'),

      p('A build script can compile C code, emit linker flags, and generate Rust source. It runs on the host before your crate is built, which is why cross-compilation often fails there first. Keep build scripts deterministic and minimal; a build script that downloads arbitrary code at build time is a supply-chain risk, not a convenience. `bindgen` can generate FFI declarations, but the generated signatures still need review, especially around ownership and nullability.'),

      broken(String.raw`fn main() {
    let text: String = unsafe { std::mem::transmute(7u32) };
    println!("{}", text);
}`, 'error[E0512]: cannot transmute between types of different sizes, or dependently-sized types. A u32 and a String do not have the same layout, so even forcing the sizes would not make this valid.'),

      p('The compiler caught the size mismatch, but it cannot catch every invalid transmute. A `u32` to `char` of the same size can compile and still be undefined behaviour for a surrogate or out-of-range value. That is the difference between a type error and a soundness error: the first is caught before the program runs, the second is a promise you made and the optimizer will rely on.'),

      p('Miri is the practical feedback loop for unsafe code. It interprets Rust at the MIR level and detects out-of-bounds access, use-after-free, invalid aliasing, uninitialized reads, and many invalid transmutes. It is not a proof and it is slower than native execution, but it catches the mistakes that ordinary tests miss. Run the unsafe module under Miri in CI, keep the unsafe surface small, and add tests for every invariant the safe wrapper promises.'),

      p('The product of unsafe code is not the unsafe block; it is the safe abstraction around it. A good wrapper has a precondition it can state, a postcondition it can test, and an API that makes misuse impossible or at least explicit. `split_at_mut` is the canonical example: the raw pointer arithmetic is unsafe, but the slice API proves the two halves do not overlap and returns ordinary mutable slices. If your wrapper takes a raw pointer and a length, document who owns the allocation, how long it lives, and whether the caller may mutate through another alias. Then run Miri on the tests and add a test for every boundary the proof depends on. A sound unsafe block with no test is still a claim; a safe wrapper with a test is evidence.'),

      p('One more test belongs in every unsafe module: a test that exercises the boundary the proof depends on. For a slice wrapper, test the empty slice, the one-element slice, and the split at every position. For an FFI wrapper, test null where the contract rejects it and a valid call where it accepts it. For a MaybeUninit buffer, test that a partial initialization is not read and that a full initialization is. These tests do not prove soundness, but they make the invariant executable. Pair them with Miri in CI and with a comment that names the exact validity condition, not a vague promise that the code is careful.'),

      note('Under the hood', 'The aliasing model is Stacked Borrows or Tree Borrows, depending on the Miri flags; both track which pointer is allowed to access an allocation and when a mutation invalidates another pointer. A shared reference promises no mutation for its lifetime, and a mutable reference promises exclusivity. Violating either is undefined behaviour even if the resulting machine code appears to work. MaybeUninit avoids creating invalid values; assume_init is the assertion that the bytes now satisfy the type invariant. FFI calls follow the platform ABI, and the Rust compiler assumes the extern signature is accurate.'),

      quiz('What does unsafe actually disable?', ['The borrow checker and type checker entirely', 'Only the specific checks around the operation inside the block', 'All runtime bounds checks', 'The optimizer'], 1, 'Unsafe unlocks specific operations; the rest of the language and the surrounding checks still apply.'),

      quiz('When is `assume_init` valid?', ['Whenever the MaybeUninit was allocated', 'When every byte of the value has been initialized and the type invariant holds', 'Only for Copy types', 'After a transmute'], 1, 'assume_init is an assertion of full initialization and validity. Getting it wrong is undefined behaviour.'),

      quiz('What is Miri best at catching?', ['Logic errors in safe code', 'Undefined behaviour in unsafe code such as aliasing and uninitialized reads', 'Slow algorithms', 'Missing documentation'], 1, 'Miri interprets the MIR with an aliasing model and detects many UB patterns that native tests cannot see.'),

      note('From another language', 'C and C++ trust the programmer with pointers and undefined behaviour everywhere; Rust confines the trust to explicit unsafe blocks and makes the safe surface auditable. Go has unsafe.Pointer but no borrow checker; Java has no pointer arithmetic but does have nulls and data races. The Rust difference is not that unsafe disappears; it is that the unsafe surface can be small, named, documented, and tested independently of the rest of the program.'),

      retrieval('Why is a safe wrapper around an unsafe operation more valuable than a large unsafe function, even when both are correct?', 'A safe wrapper defines the invariant once and exposes an API that cannot violate it; callers do not need to repeat the proof. A large unsafe function spreads the proof across unrelated logic, making review and testing harder. The wrapper also gives Miri and unit tests a narrow target: if the wrapper is sound, safe callers cannot trigger the underlying undefined behaviour through its API.', 'Think about how many places would need to be audited if the unsafe block were copied instead of wrapped.'),

      drill([
        'Rewrite the raw-pointer read with `get(1)` and compare the safety comments; explain what the safe version makes impossible.',
        'Write a `MaybeUninit` array, initialize every element in a loop, then read it back only after the loop; run it under Miri if available.',
        'Create a tiny C function, call it through FFI, and write a safe wrapper that documents the null and range preconditions.'
      ]),

      lab(
        'Unsafe Lab · Sum through a raw pointer',
        'Sum the values [1, 2, 3, 4] using one raw pointer and pointer.add. Print the total.',
        'let values = [1, 2, 3, 4];\\n// Sum the values through a raw pointer and print the total.\\n',
        '10',
        ['Start from values.as_ptr().', 'Use unsafe { *pointer.add(index) } inside the loop.'],
        'let values = [1, 2, 3, 4];\\nlet pointer = values.as_ptr();\\nlet mut total = 0;\\nfor index in 0..values.len() {\\n    total += unsafe { *pointer.add(index) };\\n}\\nprintln!("{}", total);',
        'The safe slice would be shorter. The lab is not a recommendation; it is a small enough unsafe surface to state the proof and see how easily a bounds mistake would become undefined behaviour.'
      ),

      mission([
        'Run the raw-pointer and MaybeUninit examples; write the safety invariant for each in one sentence before reading the comment.',
        'Reproduce the transmute error, then explain why a same-size transmute can still be unsound.',
        'Read the FFI sketch and list every assumption the Rust compiler cannot check.',
        'Solve the guarded-window problem with a safe API; add a test for a start past the end and a negative length.',
        'Summarise when you will allow unsafe in your own code and what evidence you will require before merging it.'
      ]),

      bookMap('chapter 19 and chapter 20', 'The Nomicon and the Miri documentation are the authority on aliasing, validity, and undefined behaviour.')
    ],
    checkpoint: checkpoint(
        'Use MaybeUninit to initialize a u32 with 5, then print it with assume_init.',
        'use std::mem::MaybeUninit;\\nlet mut slot = MaybeUninit::<u32>::uninit();\\n// Write 5, assume it is initialized, and print the value.\\n',
        '5',
        ['Call slot.write(5) before assume_init.', 'assume_init is unsafe because the compiler cannot know the slot was written.'],
        'use std::mem::MaybeUninit;\\nlet mut slot = MaybeUninit::<u32>::uninit();\\nslot.write(5);\\nprintln!("{}", unsafe { slot.assume_init() });'
    ),
    problem: 'rsd-20-unsafe-slice'
  }
];
