// The Rust Atlas.
//
// A curated route through Rust's official books, standard-library pages,
// community courses, and build drills. This is deliberately not a link dump:
// every stop says what to read, what to type, and how to know the step worked.
// The Language Reference renders it as an original Codefield field guide.

export const RUST_ATLAS = {
  kicker: 'CODEFIELD FIELD GUIDE · RUST',
  title: 'The Rust Atlas',
  lede: 'The Book is the spine, not the whole body. This atlas maps the rest: the books that explain the machine, the pages that answer exact questions, the courses that force recall, and the builds that turn “I watched a talk” into “I can ship this.” Pick a route by the thing you want to build, not by the number of links you can collect.',
  routes: [
    {
      id: 'foundations',
      number: '01',
      title: 'Foundations that stick',
      level: 'Start here',
      summary: 'Read less, type more. The first pass is about making the compiler’s questions predictable, not about finishing a bibliography.',
      outcome: 'You can write a small, tested command-line program without copying a tutorial.',
      example: 'Ownership ledger',
      steps: [
        {
          kind: 'Book',
          title: 'The Rust Programming Language',
          url: 'https://doc.rust-lang.org/book/',
          note: 'The canonical book. Read chapters 1–9 in order, but keep a scratch crate open beside it.',
          exercise: 'Type every listing instead of copying it. Break one line per chapter and read the compiler error before fixing it.'
        },
        {
          kind: 'Examples',
          title: 'Rust by Example',
          url: 'https://doc.rust-lang.org/rust-by-example/',
          note: 'Runnable counterparts to the syntax you have met but not yet written. It is an answer key, not a second textbook.',
          exercise: 'After each Book chapter, find the matching example and change one type or bound. Predict the error first.'
        },
        {
          kind: 'Practice',
          title: 'Rustlings',
          url: 'https://github.com/rust-lang/rustlings',
          note: 'Small exercises built around compiler feedback. Install it with cargo install rustlings, run rustlings init inside a new exercises directory, then start rustlings.',
          exercise: 'Complete the full exercise set. Keep a list of the error codes you meet; revisit the two that surprised you most.'
        },
        {
          kind: 'Practice',
          title: '100 Exercises to Learn Rust',
          url: 'https://rust-exercises.com/',
          note: 'A test-driven second pass. The exercises ask you to write code before the explanation arrives.',
          exercise: 'Do the first half without opening the solutions. Redo every failure after a day away from it.'
        }
      ]
    },
    {
      id: 'ownership',
      number: '02',
      title: 'Ownership, without the mystique',
      level: 'Core model',
      summary: 'Ownership is not a rule to memorise. It is a way to describe who may read, who may mutate, and who must clean up.',
      outcome: 'You can draw the stack and heap for a value, explain every borrow, and choose between owning, borrowing, and sharing on purpose.',
      example: 'Shared mutation with Rc<RefCell>',
      steps: [
        {
          kind: 'Book',
          title: 'Understanding Ownership',
          url: 'https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html',
          note: 'Re-read chapter 4 after you have written some Rust. It lands differently once the borrow checker has already rejected you.',
          exercise: 'For three of your own functions, write the lifetime of every argument in plain English before looking at the signatures.'
        },
        {
          kind: 'Deep dive',
          title: 'Learn Rust With Entirely Too Many Linked Lists',
          url: 'https://rust-unofficial.github.io/too-many-lists/',
          note: 'Six linked-list implementations, from safe and simple to unsafe and intrusive. The best cure for “just clone it.”',
          exercise: 'Build the first three lists. At each point where safe Rust fights you, write down what invariant the compiler is protecting.'
        },
        {
          kind: 'Standard library',
          title: 'std::rc::Rc',
          url: 'https://doc.rust-lang.org/std/rc/struct.Rc.html',
          note: 'Shared ownership on one thread. The count is per allocation, not per reference path.',
          exercise: 'Build a small tree with shared child nodes and log Rc::strong_count at each step. Predict the count before running it.'
        },
        {
          kind: 'Standard library',
          title: 'std::cell::RefCell',
          url: 'https://doc.rust-lang.org/std/cell/struct.RefCell.html',
          note: 'Interior mutability with runtime borrow checks. It buys flexibility by moving one compile-time check to run time.',
          exercise: 'Trigger a BorrowMutError deliberately, then restructure the code so the mutable borrow ends before the next read.'
        }
      ]
    },
    {
      id: 'abstraction',
      number: '03',
      title: 'Traits, generics, and API taste',
      level: 'Intermediate',
      summary: 'Rust’s abstraction tools are powerful because they are explicit. Learn to choose the smallest one that makes the data’s shape obvious.',
      outcome: 'You can design a small public API with generics, trait objects, and error types that another person can use without reading the implementation.',
      example: 'Trait objects and dispatch',
      steps: [
        {
          kind: 'Book',
          title: 'Generic Types, Traits, and Lifetimes',
          url: 'https://doc.rust-lang.org/book/ch10-00-generics.html',
          note: 'Read generics and traits together. Lifetimes are the third part of the same design conversation, not an advanced appendix.',
          exercise: 'Write one function with two generic bounds and one function that returns a trait object. Explain when each choice is right.'
        },
        {
          kind: 'Guidelines',
          title: 'Rust API Guidelines',
          url: 'https://rust-lang.github.io/api-guidelines/',
          note: 'A checklist for public crates: naming, conversions, error types, documentation, and future compatibility.',
          exercise: 'Audit a crate you use against five checklist items. Find one place where the public API hides an important failure.'
        },
        {
          kind: 'Deep dive',
          title: 'Effective Rust',
          url: 'https://www.lurklurk.org/effective-rust/',
          note: 'Short, specific items about ownership, traits, errors, and API design. Read the items that match the code you are writing this week.',
          exercise: 'Pick three items and refactor a real function to follow them. Keep the before/after diff and explain the tradeoff.'
        },
        {
          kind: 'Patterns',
          title: 'Rust Design Patterns',
          url: 'https://rust-unofficial.github.io/patterns/',
          note: 'A catalogue of idioms and their limits. Patterns are useful after the problem is clear, not before.',
          exercise: 'Implement the newtype and typestate patterns once. Write down what each one makes impossible rather than what it adds.'
        }
      ]
    },
    {
      id: 'async',
      number: '04',
      title: 'Async and the network',
      level: 'Advanced',
      summary: 'Async Rust is a state machine plus an executor plus a runtime. Learn the layers in that order and the magic turns into plumbing.',
      outcome: 'You can explain what a Future is, build a trivial executor, and ship a typed HTTP endpoint with explicit backpressure and timeouts.',
      example: 'Async from first principles',
      steps: [
        {
          kind: 'Book',
          title: 'The Async Book',
          url: 'https://rust-lang.github.io/async-book/',
          note: 'Start with the first four chapters and build the executor examples. Do not jump to a framework before you can explain Poll.',
          exercise: 'Implement a Future that returns Pending once, then Ready. Drive it with a hand-written block_on.'
        },
        {
          kind: 'Standard library',
          title: 'std::future::Future',
          url: 'https://doc.rust-lang.org/std/future/trait.Future.html',
          note: 'The exact contract: poll, Context, Waker, and why a future must be pinned before it can be polled again.',
          exercise: 'Trace one async fn after desugaring. Name the state at every await point and what wakes the task.'
        },
        {
          kind: 'Tutorial',
          title: 'Tokio tutorial',
          url: 'https://tokio.rs/tokio/tutorial',
          note: 'A practical runtime tour: spawning, channels, shared state, select, and graceful shutdown.',
          exercise: 'Build the tutorial’s mini server, then add a request timeout and a bounded channel. Observe what happens when the channel fills.'
        },
        {
          kind: 'Framework',
          title: 'Axum documentation',
          url: 'https://docs.rs/axum/latest/axum/',
          note: 'A small, typed HTTP framework built on Tokio and Tower. Its extractors are a good lesson in type-driven request handling.',
          exercise: 'Add one JSON route with a typed request and response. Return a useful 400 for a malformed body instead of a panic.'
        }
      ]
    },
    {
      id: 'systems',
      number: '05',
      title: 'Unsafe, FFI, and measured speed',
      level: 'Advanced',
      summary: 'Unsafe Rust is a contract, not a permission slip. Learn the invariants first, then measure before you rewrite anything.',
      outcome: 'You can write a small unsafe abstraction with a documented safety contract, call across an FFI boundary, and justify a performance change with a benchmark.',
      example: 'Iterator state machine',
      steps: [
        {
          kind: 'Book',
          title: 'The Rustonomicon',
          url: 'https://doc.rust-lang.org/nomicon/',
          note: 'The dark-arts book: aliasing, uninitialised memory, pinning, FFI, and concurrency. Read it after the Book, not instead of it.',
          exercise: 'Read the chapters on aliasing and FFI. For one unsafe block in a crate you use, write the safety contract it relies on.'
        },
        {
          kind: 'Standard library',
          title: 'std::ffi',
          url: 'https://doc.rust-lang.org/std/ffi/',
          note: 'CStr, CString, OsStr, and OsString. The types that keep “a string” from quietly becoming “a pointer.”',
          exercise: 'Wrap a C function that takes a NUL-terminated string. Handle the null case and document who owns the buffer.'
        },
        {
          kind: 'Performance',
          title: 'The Rust Performance Book',
          url: 'https://nnethercote.github.io/perf-book/',
          note: 'Profiling, allocation, bounds checks, inlining, and build configuration. Measure first; most “obvious” optimisations are wrong.',
          exercise: 'Benchmark one hot loop before and after a change. Keep the benchmark and the reason, not just the faster number.'
        },
        {
          kind: 'Concurrency',
          title: 'Rust Atomics and Locks',
          url: 'https://marabos.nl/atomics/',
          note: 'Mara Bos’s free book on atomics, memory ordering, locks, and concurrent data structures. Read it before writing lock-free code.',
          exercise: 'Implement a spin lock, then replace it with std::sync::Mutex. Explain which guarantees the standard library adds.'
        },
        {
          kind: 'Tool',
          title: 'Miri',
          url: 'https://github.com/rust-lang/miri',
          note: 'An interpreter that detects many kinds of undefined behaviour in unsafe code. It needs a nightly toolchain: install the component with rustup +nightly component add miri. It is a powerful detector, not a proof of correctness.',
          exercise: 'Run cargo +nightly miri test on your unsafe tests. Fix every diagnostic before adding another unsafe block.'
        }
      ]
    },
    {
      id: 'ship',
      number: '06',
      title: 'Ship it and keep it shippable',
      level: 'Production',
      summary: 'The last 10% is the part other people feel: builds, lints, docs, errors, and a release process that does not depend on memory.',
      outcome: 'You can package a crate with examples, docs, lints, and a reproducible build, and explain its failure modes to a new user.',
      example: 'Errors that compose',
      steps: [
        {
          kind: 'Book',
          title: 'The Cargo Book',
          url: 'https://doc.rust-lang.org/cargo/',
          note: 'Workspaces, features, profiles, build scripts, and publishing. Cargo is part of the language’s design, not an afterthought.',
          exercise: 'Turn a single crate into a workspace with a library and a binary. Add one feature flag and test both configurations.'
        },
        {
          kind: 'Tool',
          title: 'Clippy lint list',
          url: 'https://rust-lang.github.io/rust-clippy/master/',
          note: 'A searchable catalogue of lints and their rationales. Read the lint before you allow it.',
          exercise: 'Run Clippy with -D warnings. Fix the findings in one module, then write down which lint taught you something new.'
        },
        {
          kind: 'Book',
          title: 'The rustc Book',
          url: 'https://doc.rust-lang.org/rustc/',
          note: 'Codegen flags, targets, lint levels, and diagnostics. The place to look when a build behaves differently from your editor.',
          exercise: 'Build for one non-host target or with a release profile change. Record the exact command and why it was needed.'
        },
        {
          kind: 'Tool',
          title: 'docs.rs',
          url: 'https://docs.rs/',
          note: 'Documentation for published crates, built with the same feature flags users will see.',
          exercise: 'Find a crate you use and read its feature flags and examples. Write a five-line example that would have helped you sooner.'
        },
        {
          kind: 'Community',
          title: 'This Week in Rust',
          url: 'https://this-week-in-rust.org/',
          note: 'A weekly digest of releases, talks, and projects. A low-noise way to keep up without living in a feed.',
          exercise: 'Pick one linked project each week. Read its README and one source file; note one design choice you would steal.'
        },
        {
          kind: 'Community',
          title: 'Rust users forum',
          url: 'https://users.rust-lang.org/',
          note: 'The long-form help forum. Search first; a minimal reproducer is usually the answer.',
          exercise: 'Answer one question you can solve, or ask one with a complete reproducer. Link the playground, not a screenshot.'
        }
      ]
    },
    {
      id: 'beyond',
      number: '07',
      title: 'Beyond the desktop',
      level: 'Explore',
      summary: 'Rust is also a language for kernels, microcontrollers, browser modules, and shared libraries. Each target changes what “normal” means.',
      outcome: 'You can build a no_std or WebAssembly artifact, explain its constraints, and know which standard-library assumptions no longer hold.',
      steps: [
        {
          kind: 'Book',
          title: 'The Embedded Rust Book',
          url: 'https://docs.rust-embedded.org/book/',
          note: 'no_std, memory-mapped I/O, interrupts, and the HAL ecosystem. Start with QEMU or a supported board.',
          exercise: 'Build the smallest no_std binary for a target you can run. Blink an LED or toggle a pin, then explain the panic handler.'
        },
        {
          kind: 'Book',
          title: 'Rust and WebAssembly',
          url: 'https://rustwasm.github.io/docs/book/',
          note: 'wasm-bindgen, JavaScript interop, and binary size. The browser is a target with its own ABI and its own limits.',
          exercise: 'Export one function to JavaScript and call it from a page. Measure the .wasm size before and after one optimization.'
        },
        {
          kind: 'Standard library',
          title: 'std::alloc',
          url: 'https://doc.rust-lang.org/std/alloc/',
          note: 'GlobalAlloc, Layout, and the allocator contract. Read it before writing a custom allocator, not after.',
          exercise: 'Implement a counting GlobalAlloc that delegates to System. Assert that allocations and deallocations balance in a test.'
        },
        {
          kind: 'Course',
          title: 'Comprehensive Rust',
          url: 'https://google.github.io/comprehensive-rust/',
          note: 'A multi-day course covering the language, Android, bare metal, and concurrency. A strong structured review after the Book.',
          exercise: 'Take the exercises for one day without reading the solutions. Compare your error messages with the course’s examples.'
        },
        {
          kind: 'Playground',
          title: 'Rust Playground',
          url: 'https://play.rust-lang.org/',
          note: 'A reproducible scratchpad with multiple toolchains and tools. Useful for sharing a failing case, not for production builds.',
          exercise: 'Turn your last compiler question into a playground link with a minimal example. Make it runnable before sharing it.'
        }
      ]
    }
  ],
  plan: [
    {
      week: 'Week 1',
      focus: 'Fluency',
      read: 'Book 1–9, Rust by Example, Rustlings',
      build: 'A command-line habit tracker with file input, a few flags, and useful errors.',
      proof: 'Explain move, borrow, and clone using one value from your program.'
    },
    {
      week: 'Week 2',
      focus: 'Shape data',
      read: 'Book 10–13, Effective Rust, std collections',
      build: 'A small library with an iterator pipeline, a custom error type, and tests.',
      proof: 'A reviewer can use the public API from the README without reading the source.'
    },
    {
      week: 'Week 3',
      focus: 'Pick a spine',
      read: 'Async Book + Tokio, or Nomicon + Performance Book',
      build: 'A typed HTTP endpoint with timeouts, or an unsafe ring buffer with Miri-clean tests.',
      proof: 'You can name the invariant, the failure mode, and the measurement behind your design.'
    },
    {
      week: 'Week 4',
      focus: 'Make it real',
      read: 'Cargo Book, Clippy, rustc Book, docs.rs',
      build: 'Package your project with examples, docs, lints, and a release checklist.',
      proof: 'cargo doc, cargo test, cargo clippy -D warnings, and cargo package all pass.'
    }
  ],
  drills: [
    {
      title: 'Grow a MiniVec',
      tier: 'Ownership · unsafe',
      brief: 'Write a growable vector from raw parts so ownership stops being abstract.',
      rules: [
        'Store a NonNull<T>, a length, and a capacity; do not wrap std::vec::Vec internally.',
        'Implement push, pop, Deref<Target = [T]>, and Drop, including zero-sized types.',
        'Run the test suite under Miri and document every unsafe block’s safety contract.'
      ],
      proof: 'A drop-counter test proves every element is dropped exactly once.'
    },
    {
      title: 'Build a block_on',
      tier: 'Async · runtimes',
      brief: 'Drive a Future to completion with a hand-written waker and no async runtime crate.',
      rules: [
        'Support a future that returns Pending once before Ready.',
        'Use RawWaker or std::task::Wake; do not busy-loop without yielding to the OS.',
        'Add a test that proves the waker is called and the future is polled again.'
      ],
      proof: 'You can explain why Pin is required before the second poll.'
    },
    {
      title: 'Derive a Describe macro',
      tier: 'Macros · tooling',
      brief: 'Write a proc-macro crate that derives a Describe trait for named structs.',
      rules: [
        'Handle named fields, generics, and a useful compile error for unsupported shapes.',
        'Use syn and quote; keep the generated code readable with cargo expand.',
        'Add a trybuild test for the failure case, not only the happy path.'
      ],
      proof: 'A downstream test crate can derive Describe without importing your internals.'
    },
    {
      title: 'Build a bounded channel',
      tier: 'Concurrency · invariants',
      brief: 'Implement a multi-producer, multi-consumer channel with a capacity limit and close semantics.',
      rules: [
        'Use Mutex and Condvar; do not reach for an existing channel crate.',
        'Define what send and recv return after close, and test both empty and full states.',
        'Stress it with four producers and four consumers, then check the totals.'
      ],
      proof: 'No message is lost or duplicated, and no thread hangs after close.'
    },
    {
      title: 'Cross a C boundary',
      tier: 'FFI · systems',
      brief: 'Expose a small Rust library to C without leaking memory or panicking across the boundary.',
      rules: [
        'Provide create, use, and free functions with a documented ownership rule.',
        'Catch panics at the boundary and return an error code instead of unwinding into C.',
        'Build and run a C harness; optionally generate the header with cbindgen.'
      ],
      proof: 'The C harness runs cleanly under an address or leak checker.'
    },
    {
      title: 'Ship a crate',
      tier: 'Production · docs',
      brief: 'Take one project from “works on my machine” to a package another person can adopt.',
      rules: [
        'Write a README with one runnable example and a clear failure-mode section.',
        'Add crate-level docs, examples/, CI, an MSRV, and cargo clippy -D warnings.',
        'Run cargo package and cargo publish --dry-run; do not publish as part of the drill.'
      ],
      proof: 'A fresh `cargo new` project can depend on the packaged crate and run its example.'
    }
  ]
};

export const RUST_ATLAS_STOP_COUNT = RUST_ATLAS.routes.reduce((total, route) => total + route.steps.length, 0);
