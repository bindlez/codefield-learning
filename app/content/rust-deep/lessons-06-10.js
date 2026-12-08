import {
  p, rust, broken, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint
} from './shared.js';

export const tutorials = [
  {
    id: 'rsd-06-collections',
    title: 'Seminar 06 · Collections are a choice about queries',
    summary: 'Choose Vec, String, HashMap, BTreeMap, or VecDeque from the questions you will ask later, then make the answer deterministic and allocation-aware.',
    level: 'intermediate',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Collections', 'Vec', 'String', 'HashMap', 'BTreeMap'],
    objectives: [
      'Choose a collection from its access and ordering guarantees.',
      'Explain Vec growth, String UTF-8 boundaries, and HashMap entry lookup.',
      'Produce deterministic output from unordered data without accidental extra passes.'
    ],
    sections: [
      p('A collection is not a bag of values. It is a promise about the questions you will ask later. A `Vec` promises index-addressed order. A `String` promises valid UTF-8. A `HashMap` promises average constant-time key lookup but no iteration order. A `BTreeMap` promises sorted keys. A `VecDeque` promises cheap work at both ends. Choosing the shape after you know the queries is most of the design work; choosing it by habit is how programs acquire accidental O(n) scans and nondeterministic output.'),
      p('Start with the simplest shape that answers the query. If the query is “what is at position i?”, use a slice or a `Vec`. If it is “what is the value for this key?”, use a map. If it is “what are the keys in order?”, use `BTreeMap`, or sort once at the boundary. Do not store a `HashMap` and then sort it on every read unless the report genuinely needs a fresh order.'),
      rust(String.raw`fn main() {
    let mut values = Vec::with_capacity(2);
    values.push(10);
    values.push(20);
    values.push(30);

    println!("len={} cap={}", values.len(), values.capacity());
    println!("{:?}", values.get(1));
    println!("{:?}", values.get(9));

    for value in &values {
        print!("{value} ");
    }
    println!();
}`, 'Vec owns a contiguous buffer. `get` returns Option<&T>; indexing would panic instead.'),
      p('A `Vec<T>` is three machine words: pointer, length, and capacity. Length is how many values are initialized; capacity is how many could fit before the next reallocation. When a push would exceed capacity, the vector allocates a larger buffer, moves every element, and frees the old one. Growth is usually doubling, so a sequence of pushes costs O(1) amortized even though individual pushes occasionally copy everything. That reallocation is also why the borrow checker refuses to keep a reference into the vector across a push.'),
      p('A `String` is a growable UTF-8 byte buffer, not a `Vec<char>`. `len()` counts bytes; `chars().count()` counts Unicode scalar values. There is no integer indexing because one character can occupy one to four bytes. Slicing with a range is allowed only on character boundaries, and an invalid boundary panics at runtime. Use `chars()` for characters, `bytes()` for bytes, and `get(range)` when a range might be invalid and you want an Option instead of a panic.'),
      rust(String.raw`fn main() {
    let mut text = String::from("Rust");
    text.push_str(" Deep");
    println!("{}", text);
    println!("bytes={} chars={}", text.len(), text.chars().count());

    let first = text.chars().next().unwrap();
    println!("{first}");

    let word = &text[0..4];
    println!("{word}");
}`, 'Byte length and character count agree for ASCII and diverge as soon as a multi-byte character appears.'),
      p('Maps answer key questions. `HashMap<K, V>` has average O(1) lookup and no iteration order. `BTreeMap<K, V>` has O(log n) lookup and sorted iteration. `HashSet<T>` is a map with no values. The `entry` API is the important ergonomic and performance tool: `counts.entry(word).or_insert(0)` performs one lookup and gives a mutable slot whether or not the key existed. The naive `get_mut` plus `insert` branch is two lookups and easy to get wrong.'),
      rust(String.raw`use std::collections::{BTreeMap, HashMap};

fn main() {
    let words = ["rust", "go", "rust", "ruby", "rust"];
    let mut counts = HashMap::new();
    for word in words {
        *counts.entry(word).or_insert(0) += 1;
    }
    println!("rust={}", counts["rust"]);

    let ordered: BTreeMap<&str, i32> = counts
        .iter()
        .map(|(word, count)| (*word, *count))
        .collect();
    for (word, count) in &ordered {
        println!("{word}: {count}");
    }
}`, 'The HashMap answers the count query; the BTreeMap answers the sorted-report query.'),
      note('Under the hood · capacity, hashing, and UTF-8', 'A Vec stores a pointer, length, and capacity. `with_capacity(n)` avoids early reallocations when the final size is known; `shrink_to_fit` can return memory but may copy. A HashMap stores hashes and buckets; a poor `Hash` implementation or a hostile key can make lookup linear, which is why the standard hasher is not cryptographic and why DoS-resistant maps exist. A String is a Vec<u8> with a UTF-8 invariant checked when it is constructed or mutated through safe methods. `str` is the unsized slice type; `&str` is a fat pointer of address and length.', 'note'),
      p('The compiler prevents the most common collection bug: holding a reference while mutating the thing that owns it. The following program looks reasonable until you remember that pushing may reallocate the buffer and leave `first` pointing at freed memory. Rust rejects the sequence before it can happen.'),
      broken(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{}", first);
}`, 'error[E0502]: cannot borrow `values` as mutable because it is also borrowed as immutable. The push can reallocate, so the shared reference cannot remain live.'),
      p('The repair is a design decision, not a mechanical one. If you only need the value, copy it before the push. If you need the reference after the push, move the push before the reference or use an index as a stable handle. If you need stable addresses across growth, a `Vec` is the wrong container; use a structure designed for stable nodes, such as a boxed tree or an arena.'),
      note('Design review · deterministic output', 'Hash maps are deliberately unordered and their iteration order can vary between runs. If a function returns a list derived from a HashMap, sort at the boundary: by key, by count, or by a documented tuple. Sorting inside the core algorithm may be wasted work; sorting once where the result becomes observable is easier to test. For reports, BTreeMap often removes the separate sort entirely.', 'note'),
      quiz('Which collection gives sorted key iteration without a separate sort?', ['Vec', 'HashMap', 'BTreeMap', 'VecDeque'], 2, 'BTreeMap keeps its keys ordered, so iteration is sorted by key.'),
      quiz('What does `counts.entry(word).or_insert(0)` return?', ['A copy of the count', 'A mutable reference to the value slot', 'An Option<String>', 'The map key'], 1, 'The entry API returns an Entry; or_insert returns &mut V for the existing or newly inserted value.'),
      quiz('Why can the same text have different `len()` and `chars().count()`?', ['len counts bytes; chars counts Unicode scalar values', 'len is always wrong', 'chars counts words', 'Strings are stored as UTF-16'], 0, 'String is UTF-8, so a character can use multiple bytes.'),
      retrieval('You need to count words, then print them by descending count with alphabetical tie-breaking. Which collection do you start with, what do you do at the boundary, and why not sort on every insertion?', 'Start with a HashMap keyed by word because counting is a key lookup. At the boundary, collect the entries into a Vec and sort once by count descending, then word ascending. Sorting on every insertion would turn each update into extra work and would still not give a stable report until the final state is known.', 'Separate the counting query from the reporting query.'),
      drill([
        'Change `with_capacity(2)` to `Vec::new()` and print capacity after each push. Explain the jumps you see.',
        'Count the bytes and characters in `héllo`; then try to slice `&text[0..2]` and explain the panic or the result.',
        'Build a HashMap of counts, then produce a BTreeMap report without calling sort.'
      ]),
      lab(
        'Deep Lab · Bytes versus characters',
        'Print the byte length and character count of héllo in the exact form "héllo bytes=6 chars=5".',
        'let text = "héllo";\n// Print the byte length and the character count in the requested format.\n',
        'héllo bytes=6 chars=5',
        ['`text.len()` is the byte length.', '`text.chars().count()` counts Unicode scalar values.'],
        'let text = "héllo";\nprintln!("héllo bytes={} chars={}", text.len(), text.chars().count());',
        'A String is UTF-8 bytes with an invariant. Byte offsets are not character offsets; use chars() when the unit is a character and bytes() when the unit is a byte.'
      ),
      mission([
        'Minutes 0-15: run the Vec example; predict capacity before each push, then verify.',
        'Minutes 15-35: change the String example to a multi-byte word and find one valid and one invalid slice boundary.',
        'Minutes 35-55: build the word-count map, then a deterministic BTreeMap report. Explain where the ordering comes from.',
        'Minutes 55-80: solve the word-index problem. Keep first-occurrence order and use the entry API or a seen set deliberately.',
        'Minutes 80-100: answer the retrieval prompt from memory, then write a one-page decision table for Vec, String, HashMap, BTreeMap, and VecDeque.'
      ]),
      bookMap('chapters 8.1–8.3', 'The Book introduces vectors, strings, and hash maps; this seminar adds capacity, deterministic reporting, and UTF-8 boundary reasoning.')
    ],
    checkpoint: checkpoint(
      'Count the words ["rust", "go", "rust"] in a HashMap and print rust=2.',
      'use std::collections::HashMap;\nlet words = ["rust", "go", "rust"];\n// Count the words and print rust=<count>.',
      'rust=2',
      ['Use `entry(word).or_insert(0)`.', 'Increment through the mutable reference with `*`.'],
      'use std::collections::HashMap;\nlet words = ["rust", "go", "rust"];\nlet mut counts = HashMap::new();\nfor word in words {\n    *counts.entry(word).or_insert(0) += 1;\n}\nprintln!("rust={}", counts["rust"]);'
    ),
    problem: 'rsd-06-word-index'
  },
  {
    id: 'rsd-07-iterators',
    title: 'Seminar 07 · Iterators are a lazy control-flow language',
    summary: 'Read a pipeline as a sequence of transformations and one driving consumer, write a custom Iterator, and use short-circuiting without allocating a vector in the middle.',
    level: 'intermediate',
    minutes: 115,
    language: 'rust',
    tags: ['Rust', 'Iterators', 'Traits', 'Performance', 'Option'],
    objectives: [
      'Distinguish adapters, which are lazy, from consumers, which drive the pipeline.',
      'Implement the Iterator trait for a custom sequence.',
      'Choose between map, filter, fold, try_fold, find, and collect based on the answer you need.'
    ],
    sections: [
      p('An iterator is a value that produces a sequence one item at a time. That sentence hides the important design: adapters such as `map`, `filter`, and `take` build a description of work, while consumers such as `sum`, `collect`, `find`, and `fold` drive that description. The separation is why a chain can be both expressive and efficient: the compiler can fuse the stages into one loop and stop early when the consumer stops asking.'),
      p('`iter()` borrows each element, `iter_mut()` borrows each element mutably, and `into_iter()` consumes the collection and yields owned values. Choose based on what the next stage needs, not on what looks shortest. A pipeline that maps borrowed values and then clones them is often a sign that `into_iter()` should have been used at the start.'),
      rust(String.raw`fn main() {
    let values = vec![1, 2, 3, 4, 5, 6];
    let total: i32 = values
        .iter()
        .filter(|value| **value % 2 == 0)
        .map(|value| value * value)
        .sum();
    println!("{total}");
}`, 'Adapters describe work; sum is the consumer that actually runs the loop.'),
      p('The `Iterator` trait has one required method, `next`, plus dozens of provided methods. Implementing `next` gives you every adapter and consumer for free. A custom iterator is a small state machine: store the state needed to produce the next item, return `Some(item)`, and return `None` exactly once when the sequence is exhausted. Iterators are allowed to be fused after `None`, but callers should not rely on arbitrary behavior after exhaustion unless the iterator implements `FusedIterator`.'),
      rust(String.raw`struct Countdown {
    next: u32,
}

impl Iterator for Countdown {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        if self.next == 0 {
            None
        } else {
            let value = self.next;
            self.next -= 1;
            Some(value)
        }
    }
}

fn main() {
    for value in (Countdown { next: 3 }) {
        println!("{value}");
    }
}`, 'A custom iterator is ordinary data plus a next method. For loops desugar to repeated calls.'),
      p('Consumers change the shape of the answer. `collect` turns a sequence into a collection and often needs a type annotation. `find` returns the first matching item and short-circuits, which is cheaper than filtering and taking the first. `fold` carries an accumulator through every item. `try_fold` carries a `Result` or `Option` accumulator and stops at the first failure, which is the right tool for “parse every item, but abandon on the first error.”'),
      rust(String.raw`fn main() {
    let values = [1, 2, 3, 4, 5];

    let first_even = values.iter().find(|value| **value % 2 == 0);
    println!("{:?}", first_even);

    let total = values.iter().fold(0, |sum, value| sum + value);
    println!("{total}");

    let parsed = ["3", "4", "x", "6"]
        .iter()
        .try_fold(0, |sum, text| text.parse::<i32>().ok().map(|n| sum + n));
    println!("{:?}", parsed);
}`, 'find stops at the first hit; fold visits everything; try_fold stops at the first failed parse.'),
      note('Under the hood · one loop, no intermediate vectors', 'Iterator adapters are small wrapper values: `Map` stores the previous iterator and the closure, while `Filter` also stores a predicate. They are not generally zero-sized, though a closure with no captures is a zero-sized field. The compiler monomorphizes the chain and inlines the calls, so a filter-map-sum pipeline often compiles to the same loop you would write by hand. `collect::<Vec<_>>()` does allocate and grow a vector; that cost is real. `size_hint` lets collect reserve capacity, but it is a hint, not a promise. A chain that calls collect and then iterates again has introduced a materialized intermediate that may be avoidable.', 'note'),
      p('Laziness has a sharp edge: adapters do nothing until a consumer runs. A `map` with a side effect is not executed at the point where it is written. If the result is never consumed, the work never happens. That is a feature for pure transformations and a trap for logging or mutation. Keep side effects in the consumer or in an explicit `for` loop where the execution order is obvious.'),
      p('The borrow checker sees the pipeline as a sequence of borrows. Consuming a vector with `into_iter()` moves it, so using the vector afterward is an error. Borrowing it with `iter()` keeps it alive, but the consumer must finish before you mutate it. The compiler is not being fussy; an iterator may hold a pointer into the collection, and a mutation could invalidate that pointer.'),
      broken(String.raw`fn main() {
    let values = vec![1, 2, 3];
    let iter = values.into_iter();
    println!("{}", values.len());
    for value in iter {
        println!("{value}");
    }
}`, 'error[E0382]: borrow of moved value: `values`. into_iter consumed the vector; the iterator owns its elements now.'),
      p('The repair is to decide who owns the sequence. If the loop needs owned values and the vector is no longer needed, drop the later `len()` call. If the length is still needed, compute it before the move or iterate by reference. A common production pattern is to compute metadata first, then consume the collection in one pass.'),
      note('Design review · short-circuit before you collect', 'Ask what the caller does with the result. If it needs the first match, return `Option` and use `find`. If it needs every match, return a collection. If it needs a count, use `filter().count()` rather than collecting into a Vec just to call len. If it needs a fallible transformation, `try_fold` or `collect::<Result<Vec<_>, _>>()` expresses failure without a manual mutable vector and break.', 'note'),
      quiz('Which operation actually drives an iterator?', ['map', 'filter', 'take', 'sum'], 3, 'sum is a consumer; the others are lazy adapters that only describe work.'),
      quiz('What does `iter()` yield?', ['Owned values', 'Shared references', 'Mutable references', 'Indices only'], 1, 'iter yields &T; iter_mut yields &mut T; into_iter yields T.'),
      quiz('Why does `find` beat `filter(...).collect::<Vec<_>>().first()` for a first match?', ['find allocates a vector', 'find stops after the first match and does not allocate a collection', 'find sorts the values', 'filter cannot be used with find'], 1, 'find short-circuits at the first hit; the collect version materializes every match first.'),
      retrieval('Explain why iterator adapters are lazy and why that matters for both performance and side effects.', 'Adapters return a new iterator that describes work; nothing runs until a consumer calls next repeatedly. That lets the compiler fuse stages into one loop and lets consumers such as find stop early, avoiding intermediate allocations. It also means a side effect inside map does not happen when the map is written, only when the chain is driven, so side effects belong in the consumer or an explicit loop.', 'Separate “describing the sequence” from “asking for an item.”'),
      drill([
        'Rewrite `filter(...).map(...).collect::<Vec<_>>()` as a single `for` loop, then compare readability and allocation.',
        'Implement a `Countdown` that stops at zero; use it with `sum`, `take`, and `collect`.',
        'Replace a `fold` that sums with `sum`, then replace a `find` with a `for` loop and explain which is clearer.'
      ]),
      lab(
        'Deep Lab · Fuse squares',
        'Sum the squares of 1 through 4 with one iterator pipeline and print 30.',
        '// Build a lazy range pipeline and consume it with sum.\n',
        '30',
        ['`(1..=4)` is an inclusive range iterator.', '`map(|n| n * n).sum::<i32>()` is one consumer at the end.'],
        'let total: i32 = (1..=4).map(|n| n * n).sum();\nprintln!("{}", total);',
        'Adapters are lazy and compose. The range, map, and sum form one loop; no intermediate vector exists.'
      ),
      mission([
        'Minutes 0-15: run both iterator examples, then remove the consumer from the first and explain why nothing prints.',
        'Minutes 15-35: implement Countdown and use it three ways: sum, take(2), and collect into a Vec.',
        'Minutes 35-55: write a parser pipeline with try_fold and one with collect::<Result<Vec<_>, _>>(). Compare the failure behavior.',
        'Minutes 55-80: solve run-length encoding with a single pass. Decide whether you need peekable, a state variable, or a fold.',
        'Minutes 80-105: answer the retrieval prompt from memory, then replace one collect-and-iterate chain in your own code with a single consumer.'
      ]),
      bookMap('chapter 13.2–13.3', 'The Book covers closures and iterators together; this seminar isolates the Iterator trait, laziness, and custom state machines.')
    ],
    checkpoint: checkpoint(
      'Use `filter` and `collect` to keep the even values from [1, 2, 3, 4, 5, 6] and print the vector.',
      'let values = vec![1, 2, 3, 4, 5, 6];\n// filter the evens and collect them into a Vec.\n',
      '[2, 4, 6]',
      ['Use `iter()` and a predicate that dereferences the item.', '`collect::<Vec<_>>()` drives the pipeline.'],
      'let values = vec![1, 2, 3, 4, 5, 6];\nlet evens: Vec<i32> = values.iter().copied().filter(|value| value % 2 == 0).collect();\nprintln!("{:?}", evens);'
    ),
    problem: 'rsd-07-run-length'
  },
  {
    id: 'rsd-08-closures',
    title: 'Seminar 08 · Closures are functions with a captured environment',
    summary: 'Understand Fn, FnMut, and FnOnce as capture contracts, return closures without borrowing locals, and design callback APIs that do not fight the borrow checker.',
    level: 'intermediate',
    minutes: 105,
    language: 'rust',
    tags: ['Rust', 'Closures', 'Fn traits', 'Callbacks', 'Borrowing'],
    objectives: [
      'Choose Fn, FnMut, or FnOnce from what the closure does to its captures.',
      'Predict whether a closure borrows, mutably borrows, or moves each captured variable.',
      'Return a closure safely and recognize the borrow conflict that prevents it.'
    ],
    sections: [
      p('A closure is a function plus the variables it captures. The syntax is compact, but the type is doing real work: the compiler infers a unique anonymous struct whose fields are the captures, and it implements one or more of `Fn`, `FnMut`, and `FnOnce` based on how the body uses them. Reading a closure as “a callable struct with a capture list” makes the borrow errors predictable.'),
      p('`Fn` can be called through a shared reference and only reads its captures. `FnMut` can be called through a mutable reference and mutates captures. `FnOnce` consumes at least one capture and can therefore be called only once. Every closure that implements `Fn` also implements `FnMut` and `FnOnce`; every `FnMut` also implements `FnOnce`. The trait is a capability hierarchy: stronger guarantees imply weaker ones.'),
      rust(String.raw`fn main() {
    let factor = 3;
    let scale = |value: i32| value * factor;
    println!("{}", scale(4));

    let mut count = 0;
    let mut bump = || {
        count += 1;
        count
    };
    println!("{}", bump());
    println!("{}", bump());
}`, 'scale reads factor and implements Fn; bump mutates count and implements FnMut.'),
      p('Capture inference chooses the least powerful capture that satisfies the body. If the closure only reads `factor`, it captures `&factor`, not a copy. That is why a later mutation of `factor` can conflict with a live closure. If the closure mutates `count`, it captures `&mut count`; while the closure is live, nobody else may borrow `count`. If it moves a non-Copy value into its body, it captures by value and becomes `FnOnce` unless the body only reads the moved value.'),
      rust(String.raw`fn make_adder(amount: i32) -> impl Fn(i32) -> i32 {
    move |value| value + amount
}

fn apply_twice<F: Fn(i32) -> i32>(value: i32, transform: F) -> i32 {
    transform(transform(value))
}

fn main() {
    let add_four = make_adder(4);
    println!("{}", add_four(3));
    println!("{}", apply_twice(3, |value| value * 2));
}`, 'move transfers amount into the closure, so the returned closure owns everything it needs. apply_twice accepts any Fn because it only calls it.'),
      p('Returning a closure that borrows a local is impossible because the local dies when the function returns. `move` fixes the ownership problem for owned captures, but it also changes the closure from borrowing the original variable to owning a copy or move of it. If you need to share state with the caller after returning, return a handle such as `Rc<RefCell<T>>`, a channel, or a struct with methods, not a closure that pretends to borrow a dead stack frame.'),
      p('Callback APIs should accept the weakest trait that works. A function that calls a closure once can take `FnOnce`; one that calls it repeatedly but does not mutate captures can take `Fn`; one that may call it repeatedly through a mutable state can take `FnMut`. Accepting `Fn` when `FnOnce` would do needlessly rejects closures that consume a captured value. Accepting a concrete closure type is impossible to name, so generic parameters or `impl Trait` are the normal choices.'),
      note('Under the hood · each closure has a unique type', 'A closure expression creates an anonymous type whose fields are its captures. Two closures with identical bodies still have different types, which is why a function cannot return “the closure” by a nameable concrete type and uses `impl Fn` or a boxed trait object instead. `move` does not mean “copy”; it moves each captured value unless the value is Copy. A `move` closure that captures a String owns that String and can be called after the original binding is gone.', 'note'),
      p('Borrow conflicts around closures usually come from three places: the closure is still live when you mutate a captured variable, the closure captures a whole struct when it only needs one field, or the closure is stored in a struct that outlives the borrowed data. The first is fixed by ending the closure’s last use earlier. The second is fixed by capturing a field into a local first. The third is fixed by `move`, an owned handle, or a shorter-lived callback.'),
      broken(String.raw`fn make() -> impl Fn() -> i32 {
    let value = 5;
    || value
}

fn main() {
    let closure = make();
    println!("{}", closure());
}`, 'error[E0373]: closure may outlive the current function, but it borrows `value`, which is owned by the current function. The help suggests `move`, which makes the closure own the value.'),
      p('Adding `move` is correct when the closure should own its captures. It is not a universal fix: if the caller must observe later changes to the original variable, moving it disconnects the closure from those changes. In that case, share the state explicitly with a reference-counted cell or pass the state as a parameter on every call.'),
      note('Design review · callbacks that stay testable', 'A callback parameter is an abstraction boundary. Prefer a narrow function type over a large trait with many methods. Name what the callback is for: `on_item`, `map_error`, `should_retry`. If a callback captures mutable state, document when it runs and whether it can run more than once. A closure that returns a `Result` turns a callback into a fallible pipeline stage; a closure that returns `()` is usually a side effect and belongs at the edge.', 'note'),
      quiz('Which trait does a closure implement if it only reads a captured variable?', ['FnOnce only', 'FnMut only', 'Fn', 'None; closures are not traits'], 2, 'A read-only closure can be called through a shared reference, so it implements Fn.'),
      quiz('What does `move` do to a captured String?', ['Copies the bytes', 'Moves the String into the closure', 'Borrows the String for the closure lifetime', 'Makes the closure FnOnce only'], 1, 'move captures by value; a String is moved, not copied. The closure may still implement Fn if it only reads the owned String.'),
      quiz('Why can a function not return a closure that borrows a local without move?', ['Closures cannot be returned', 'The local is dropped when the function returns, leaving a dangling reference', 'Fn traits forbid borrowing', 'The closure type is too large'], 1, 'The returned closure would outlive the stack frame that owns the borrowed local.'),
      retrieval('Given `let text = String::from("hi"); let show = || println!("{text}");`, what does show capture, which Fn trait does it implement, and what changes with `move`?', 'Without move, show captures `text` by shared reference because it only reads it, and implements Fn. The original text remains owned by the outer binding and cannot be mutated while show is live. With move, show owns text; the outer binding is moved and unusable, but the closure can outlive the scope and still implements Fn because it only reads its owned capture.', 'Separate who owns the capture from how the body uses it.'),
      drill([
        'Write three closures over the same integer: one reads it, one mutates it, one consumes a String. Name the Fn trait each implements.',
        'Return a move closure that adds a captured amount; call it after the original amount goes out of scope.',
        'Reproduce E0373, fix it with move, then explain what the caller can no longer observe.'
      ]),
      lab(
        'Deep Lab · Capture a factor',
        'Capture factor = 3 in a closure, scale [1, 2, 3], and print [3, 6, 9].',
        'let factor = 3;\n// Build a closure that multiplies by factor, then print the scaled values.\n',
        '[3, 6, 9]',
        ['`let scale = |n: i32| n * factor;` borrows factor.', 'Use `{:?}` to print a Vec with brackets.'],
        'let factor = 3;\nlet scale = |n: i32| n * factor;\nlet values: Vec<i32> = vec![1, 2, 3].iter().map(|n| scale(*n)).collect();\nprintln!("{:?}", values);',
        'The closure captures factor by shared reference because it only reads it. The compiler infers the smallest capture that satisfies the body, then checks it against Fn, FnMut, or FnOnce.'
      ),
      mission([
        'Minutes 0-15: run the capture example and print which Fn trait you believe each closure implements; verify by passing each to a helper with a bound.',
        'Minutes 15-35: reproduce E0373, fix it with move, then change the closure to mutate a captured counter and observe FnMut.',
        'Minutes 35-55: write `apply_twice` and a `retry` helper that takes a fallible closure. Decide whether each should accept Fn, FnMut, or FnOnce.',
        'Minutes 55-80: solve the compose-pipeline problem with closures, keeping the pipeline lazy until the final collect.',
        'Minutes 80-100: answer the retrieval prompt from memory, then write down one API where accepting Fn would be too strict.'
      ]),
      bookMap('chapter 13.1', 'The Book introduces closures through the Fn traits; this seminar adds capture inference, returned closures, and API design constraints.')
    ],
    checkpoint: checkpoint(
      'Capture add = 10 in a closure and use it to turn [1, 2, 3] into [11, 12, 13]. Print the vector.',
      'let add = 10;\n// Build the closure, map the values, and print the vector.\n',
      '[11, 12, 13]',
      ['The closure can take an i32 and return i32.', 'Use `map` on the vector and `collect` into a Vec.'],
      'let add = 10;\nlet bump = |value: i32| value + add;\nlet values: Vec<i32> = vec![1, 2, 3].iter().map(|value| bump(*value)).collect();\nprintln!("{:?}", values);'
    ),
    problem: 'rsd-08-compose-pipeline'
  },
  {
    id: 'rsd-09-generics',
    title: 'Seminar 09 · Generics are a contract, not copy-paste',
    summary: 'Write generic functions and types whose bounds are exactly the capabilities the body needs, then reason about monomorphization, const generics, and blanket implementations.',
    level: 'intermediate',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Generics', 'Trait bounds', 'Const generics', 'Monomorphization'],
    objectives: [
      'Write generic functions and structs with the smallest sufficient trait bounds.',
      'Use where clauses, associated bounds, and const generics deliberately.',
      'Explain monomorphization and its code-size and performance trade-offs.'
    ],
    sections: [
      p('Generics are often introduced as “write once, use with many types.” That is true but incomplete. A generic function is a contract: the caller supplies a type, and the body may use only the capabilities promised by the bounds. The compiler checks the body against the contract once, then checks every call site against the same contract. Good generic code is not vague code; it is code with a precise list of requirements.'),
      p('Start with a concrete function, then replace the specific type with a parameter and add bounds only as the compiler demands them. A bound is a promise to the body and a requirement on the caller. `T: PartialOrd` promises comparison; `T: Copy` promises that values can be copied out of a slice; `T: Display` promises formatting. Asking for `T: Clone + Debug + Serialize` when the body only compares values makes the function less reusable for no reason.'),
      rust(String.raw`fn largest<T: PartialOrd + Copy>(values: &[T]) -> Option<T> {
    let mut best = *values.first()?;
    for &value in &values[1..] {
        if value > best {
            best = value;
        }
    }
    Some(best)
}

fn main() {
    println!("{:?}", largest(&[4, 9, 2]));
    println!("{:?}", largest(&['a', 'z', 'm']));
}`, 'The same function works for any type that can be compared and copied. Option handles the empty slice honestly.'),
      p('Generic structs store a type parameter in their fields. An impl block can be generic over the same parameter or introduce its own bounds. The type parameter is part of the type’s identity: `Pair<i32>` and `Pair<String>` are different types, and methods only exist where their impl bounds are satisfied. This is why a method can require `T: Display` even though the struct itself does not.'),
      rust(String.raw`struct Pair<T> {
    left: T,
    right: T,
}

impl<T: std::fmt::Display> Pair<T> {
    fn show(&self) -> String {
        format!("{} and {}", self.left, self.right)
    }
}

fn main() {
    let numbers = Pair { left: 2, right: 3 };
    let words = Pair { left: "rust", right: "deep" };
    println!("{}", numbers.show());
    println!("{}", words.show());
}`, 'The impl block, not the struct, requires Display. Pair can still exist for types that are not displayable.'),
      p('A `where` clause is the same bound list with more room. It is particularly useful when a function has several parameters and the inline signature would become a wall of angle brackets. Bounds can also mention associated types, such as `I: Iterator<Item = u32>`, which says more than `I: Iterator` and lets the body use the item as a u32.'),
      rust(String.raw`fn sum_all<I>(values: I) -> u32
where
    I: IntoIterator<Item = u32>,
{
    values.into_iter().sum()
}

fn first<const N: usize>(values: [i32; N]) -> Option<i32> {
    values.first().copied()
}

fn main() {
    println!("{}", sum_all(vec![1, 2, 3]));
    println!("{:?}", first([7, 8, 9]));
    println!("{:?}", first::<0>([]));
}`, 'IntoIterator accepts vectors, arrays, and many other sequences. The const parameter N keeps the array length in the type.'),
      p('Const generics let the length of an array be a compile-time parameter. `fn first<const N: usize>(values: [i32; N])` accepts arrays of any length while preserving the length in the type. Monomorphization creates a separate version for each N, which is fast but can grow the binary. Use const generics when the length is genuinely part of the type and operations depend on it; do not use them to avoid writing a slice parameter.'),
      note('Under the hood · monomorphization and code size', 'Rust generics are monomorphized: for each concrete set of type parameters, the compiler generates a specialized version of the function. This enables inlining and removes dynamic dispatch, but it can increase compile time and binary size. A generic function called with twenty types may become twenty functions. Trait objects (`dyn Trait`) do the opposite: one function, a vtable lookup at runtime. Neither is universally better; choose based on hot-path performance, code-size pressure, and whether the concrete type must be erased.', 'note'),
      p('Blanket implementations apply a trait to every type that satisfies a bound. They are powerful and dangerous: `impl<T: Display> MyTrait for T` claims every displayable type, including future types in downstream crates, and can prevent a more specific implementation. Coherence rules exist to keep that promise predictable. Prefer a blanket impl when the behavior is truly universal for the bound; prefer a local impl when the behavior is about your type.'),
      p('The most common generic error is not a missing bound but an over-broad one. If the body compares values, ask for `PartialOrd`, not `Ord`; if it copies, ask for `Copy`, not `Clone`; if it only reads, take `&T`, not `T`. A smaller bound admits more callers and communicates more precisely what the function does. The compiler will tell you when you have asked for too little; it will rarely tell you when you have asked for too much.'),
      broken(String.raw`fn largest<T: PartialOrd>(values: &[T]) -> T {
    let mut best = values[0];
    for &value in &values[1..] {
        if value > best {
            best = value;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[4, 9, 2]));
}`, 'error[E0508]: cannot move out of type `[T]`, a non-copy slice. The body wants to copy values out, but the bound only promises comparison.'),
      p('The repair is to add `Copy` or to avoid copying by returning a reference or cloning explicitly. Which is better depends on the contract: a function that returns an owned value should require the type to be copyable or cloneable; a function that only needs to inspect values can return `&T` and require no ownership bound at all. Do not add `Copy` reflexively if a borrow would express the same result.'),
      note('Design review · generic or concrete?', 'Generics are an implementation detail until they appear in a public signature. A public generic function is a promise to support every type that satisfies its bounds, including types you have never seen. If the set of supported types is small and closed, an enum or a trait object may communicate the API more honestly. If the function is a pure algorithm over a capability, generics are the right seam. Document the bounds in terms of behavior, not compiler syntax.', 'note'),
      quiz('Which bound is the smallest for a function that only compares values?', ['T: Ord', 'T: PartialOrd', 'T: Eq', 'T: Copy'], 1, 'Comparison with > needs PartialOrd; Ord is a stronger total-order promise the body may not need.'),
      quiz('What does monomorphization produce?', ['One dynamic dispatch table for every type', 'A specialized copy of the generic code for each concrete type', 'A runtime type check', 'A macro expansion at the call site'], 1, 'The compiler generates concrete versions for each set of type parameters.'),
      quiz('Why is a blanket impl risky?', ['It is slower at runtime', 'It claims every type satisfying the bound, including future downstream types', 'It cannot use generics', 'It disables monomorphization'], 1, 'A blanket impl is a very broad promise and can conflict with more specific implementations.'),
      retrieval('Explain the difference between `T: PartialOrd + Copy`, `T: PartialOrd`, and a slice parameter `&[T]` in terms of what the caller must provide and what the body may do.', '`PartialOrd + Copy` lets the body compare values and copy them out, so the caller must provide a copyable ordered type. `PartialOrd` alone allows comparison but not moving values out of the slice, so the body must borrow. A `&[T]` parameter is about borrowing the sequence, independent of T’s traits; the body can read elements but cannot own them without an additional bound.', 'Separate the ownership of the sequence from the capabilities of the element.'),
      drill([
        'Write `largest` with the smallest bounds you can; add `Copy` only after the compiler proves it is needed.',
        'Turn a concrete `sum_i32` into a generic `sum_all<I: IntoIterator<Item = i32>>`.',
        'Use a const generic to write `first` for arrays of any length, then compare it with a slice version.'
      ]),
      lab(
        'Deep Lab · Largest, generically',
        'Write `fn largest<T: PartialOrd + Copy>(values: &[T]) -> T` and print the largest of [4, 9, 2].',
        '// Define largest, then print largest(&[4, 9, 2]).\n',
        '9',
        ['Start with `values[0]`, then compare each remaining value.', 'The bounds allow `>` and copying values out of the slice.'],
        'fn largest<T: PartialOrd + Copy>(values: &[T]) -> T {\n    let mut best = values[0];\n    for &value in values {\n        if value > best {\n            best = value;\n        }\n    }\n    best\n}\n\nprintln!("{}", largest(&[4, 9, 2]));',
        'Generic bounds describe exactly what the body needs. PartialOrd + Copy is the smallest contract that lets this function compare and return a value.'
      ),
      mission([
        'Minutes 0-15: run the largest example with integers and chars; then remove Copy and read the compiler error.',
        'Minutes 15-35: write Pair and add a method that requires Display only on the impl block.',
        'Minutes 35-55: implement a const-generic first and a slice-based first. Compare call sites and binary behavior.',
        'Minutes 55-80: solve generic-median with a generic helper; keep the public problem signature concrete.',
        'Minutes 80-100: answer the retrieval prompt from memory, then audit one generic function you have written for an unnecessarily strong bound.'
      ]),
      bookMap('chapter 10.1–10.2', 'The Book covers generic data types and traits; this seminar adds const generics, blanket impls, and code-size trade-offs.')
    ],
    checkpoint: checkpoint(
      'Write `fn identity<T>(value: T) -> T` and print the result of identity(7).',
      '// Define identity and print identity(7).\n',
      '7',
      ['The parameter and return type use the same T.', 'Return the value without a semicolon.'],
      'fn identity<T>(value: T) -> T {\n    value\n}\n\nprintln!("{}", identity(7));'
    ),
    problem: 'rsd-09-generic-median'
  },
  {
    id: 'rsd-10-traits',
    title: 'Seminar 10 · Traits are capabilities, not inheritance',
    summary: 'Define behavior contracts, choose associated types or generic parameters, and decide between static dispatch with impl Trait and dynamic dispatch with trait objects.',
    level: 'intermediate',
    minutes: 115,
    language: 'rust',
    tags: ['Rust', 'Traits', 'Dynamic dispatch', 'Object safety', 'Coherence'],
    objectives: [
      'Define and implement traits with required and default methods.',
      'Choose between associated types, generic parameters, and trait objects.',
      'Explain object safety and coherence well enough to diagnose common errors.'
    ],
    sections: [
      p('A trait is a capability: a set of methods a type promises to provide. It is not a base class and it does not create an is-a hierarchy. A `Square` can implement `Area` without inheriting fields or constructors; a function can accept `impl Area` without knowing whether the concrete value is a square, a circle, or a future type. This is composition at the level of behavior, and it is the main reuse mechanism in Rust.'),
      p('A trait declaration lists required methods and may provide default method bodies. An impl supplies the required methods and may override defaults. Defaults are useful when one method can be defined in terms of another, but they are not a place to hide expensive work: a caller reading the trait should be able to predict what a default does.'),
      rust(String.raw`trait Area {
    fn area(&self) -> i32;

    fn describe(&self) -> String {
        format!("area={}", self.area())
    }
}

struct Square {
    side: i32,
}

impl Area for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

fn main() {
    let square = Square { side: 4 };
    println!("{}", square.describe());
}`, 'describe has a default body that calls the required area method. Square only supplies area.'),
      p('An associated type is a type placeholder that belongs to the implementation. `Iterator` uses `type Item`; each iterator chooses its item type once, and the trait’s methods can refer to it. A generic parameter on the trait, such as `trait Converter<T>`, allows one type to implement the trait many times with different parameters. Use an associated type when there is one natural output per implementor; use a generic parameter when multiple implementations with different inputs are meaningful.'),
      rust(String.raw`trait Container {
    type Item;

    fn first(&self) -> Option<&Self::Item>;
}

impl Container for Vec<i32> {
    type Item = i32;

    fn first(&self) -> Option<&Self::Item> {
        self.as_slice().first()
    }
}

fn main() {
    let values = vec![10, 20];
    println!("{:?}", values.first());
}`, 'The associated type says a Vec<i32> container has one item type: i32.'),
      p('There are two ways to accept a trait in a function. `impl Trait` is static dispatch: the compiler monomorphizes a version for each concrete type, which allows inlining and avoids a vtable. `&dyn Trait` or `Box<dyn Trait>` is dynamic dispatch: one function, a vtable lookup per call, and the concrete type erased. Use static dispatch for hot paths and small closed sets; use dynamic dispatch when the set of implementations is open, heterogeneous, or must be stored in one collection.'),
      rust(String.raw`trait Area {
    fn area(&self) -> i32;
}

struct Square {
    side: i32,
}

struct Rect {
    width: i32,
    height: i32,
}

impl Area for Square {
    fn area(&self) -> i32 {
        self.side * self.side
    }
}

impl Area for Rect {
    fn area(&self) -> i32 {
        self.width * self.height
    }
}

fn total_static<T: Area>(items: &[T]) -> i32 {
    items.iter().map(Area::area).sum()
}

fn total_dynamic(items: &[Box<dyn Area>]) -> i32 {
    items.iter().map(|item| item.area()).sum()
}

fn main() {
    let rectangles = [Rect { width: 2, height: 3 }];
    println!("{}", total_static(&rectangles));

    let shapes: Vec<Box<dyn Area>> = vec![
        Box::new(Square { side: 3 }),
        Box::new(Rect { width: 2, height: 4 }),
    ];
    println!("{}", total_dynamic(&shapes));
}`, 'The static version accepts one concrete type per call; the dynamic version stores different concrete types together.'),
      p('Object safety determines whether a trait can be used as `dyn Trait`. Methods that return `Self`, take `self` by value without a `where Self: Sized` escape, or use generic parameters make a trait non-object-safe by default, because the vtable cannot know the concrete return type or instantiate every generic combination. Associated types are allowed when specified in the object type, such as `dyn Iterator<Item = u8>`.'),
      note('Under the hood · vtables and monomorphization', 'A `&dyn Trait` is a fat pointer: a data pointer plus a pointer to a vtable of function pointers and layout information. Each call goes through the vtable, which inhibits some inlining and costs an indirect branch. `impl Trait` parameters are monomorphized like generics, so the call is direct and inlineable but the binary may contain many copies. Neither cost is visible in the source; choose based on whether the type set is known at compile time and whether the call is hot.', 'note'),
      p('Coherence is the rule that prevents two crates from implementing the same trait for the same type in incompatible ways. You may implement a trait for your type, or your trait for a foreign type, but not a foreign trait for a foreign type. This is why you cannot add `Display` to `Vec<T>` in your crate. The orphan rule keeps every implementation globally unique, at the cost of needing a newtype wrapper when you want to extend a foreign type with a foreign trait.'),
      broken(String.raw`trait Cloneable {
    fn duplicate(&self) -> Self;
}

fn main() {
    let items: Vec<Box<dyn Cloneable>> = Vec::new();
    println!("{}", items.len());
}`, 'error[E0038]: the trait `Cloneable` cannot be made into an object because method `duplicate` returns `Self`. The vtable cannot know the concrete return type.'),
      p('The repair is to change the method so it does not mention `Self` in a way the vtable cannot support, or to keep the trait generic and use static dispatch. Returning `Box<dyn Cloneable>` is object-safe if the method is designed that way, but it also allocates. The deeper question is whether cloning through a trait object is the right abstraction; often a separate factory or an enum of concrete types is clearer.'),
      note('Design review · extension traits', 'An extension trait adds methods to a type you do not own, such as `trait StrExt { fn shout(&self) -> String; } impl StrExt for str { ... }`. It keeps the method near your domain and avoids a free function with an awkward name. Keep extension traits small, give them a focused name, and avoid implementing them for every `T` with a blanket impl unless the method is genuinely universal. A newtype is often better when you need to change behavior, not just add a convenience.', 'note'),
      quiz('When should a trait use an associated type rather than a generic parameter?', ['When one implementor has one natural output type', 'When every implementor must use the same type', 'When the trait has no methods', 'When dynamic dispatch is impossible'], 0, 'An associated type fixes one output per implementation; a generic parameter allows multiple implementations with different type arguments.'),
      quiz('Which call is dynamically dispatched?', ['`fn f<T: Area>(value: T)`', '`fn f(value: &dyn Area)`', '`fn f(value: impl Area)`', '`fn f(value: &Square)`'], 1, '&dyn Area goes through a vtable at runtime; the others are static or concrete.'),
      quiz('Why can a trait method returning Self block object safety?', ['Self is always Copy', 'The vtable cannot know the concrete return type', 'Self requires a heap allocation', 'Traits cannot return values'], 1, 'dyn Trait erases the concrete type, so a method that returns Self has no single return type the vtable can promise.'),
      retrieval('Explain the difference between `impl Trait`, a generic parameter, and `dyn Trait` at a call site, and give one reason to choose each.', '`impl Trait` and a generic parameter are both static dispatch: the compiler generates a specialized function for the concrete type, allowing inlining and no vtable. `impl Trait` is convenient in argument and return position; a named generic parameter is useful when the type must be mentioned in bounds or stored. `dyn Trait` erases the concrete type behind a fat pointer and uses a vtable, which allows heterogeneous collections and smaller code at the cost of an indirect call and object-safety restrictions.', 'Ask whether the concrete type is known at the call site and whether the set of types is open.'),
      drill([
        'Add a Triangle variant to the Area example and implement the trait without changing the generic total function.',
        'Convert total_static to total_dynamic and explain what changes at the call site and in the binary.',
        'Write a small extension trait for str that adds a shout method; then explain why a newtype might be better.'
      ]),
      lab(
        'Deep Lab · Share a trait',
        'Define a trait Area with `fn area(&self) -> i32`, implement it for `Square { side: i32 }`, and print the area of side 4.',
        '// Define Area, implement it for Square, then print the area.\n',
        '16',
        ['The method takes `&self`.', '`self.side * self.side` is the area.'],
        'trait Area {\n    fn area(&self) -> i32;\n}\n\nstruct Square {\n    side: i32,\n}\n\nimpl Area for Square {\n    fn area(&self) -> i32 {\n        self.side * self.side\n    }\n}\n\nlet square = Square { side: 4 };\nprintln!("{}", square.area());',
        'A trait names behavior, and an impl supplies it. The caller depends on the capability, not the concrete type, which is the seam that makes code testable and extensible.'
      ),
      mission([
        'Minutes 0-15: run the Area example with a default method; add a second shape and print both descriptions.',
        'Minutes 15-35: convert the static total to a dynamic collection of Box<dyn Area>; explain the trade-off.',
        'Minutes 35-55: reproduce E0038 with a Self-returning method, then redesign the trait to be object-safe.',
        'Minutes 55-80: solve trait-budget with a trait, a parser, and a total. Keep the public function signature concrete.',
        'Minutes 80-105: answer the retrieval prompt from memory, then write a short API review of a trait you have designed.'
      ]),
      bookMap('chapters 10.2–10.3 and 17.2', 'The Book covers traits, trait bounds, and trait objects; this seminar adds associated types, coherence, and object-safety diagnosis.')
    ],
    checkpoint: checkpoint(
      'Define a trait Shout with `fn shout(&self) -> String`, implement it for str, and print "rust".shout().',
      '// Define Shout for str and print "rust".shout().\n',
      'RUST',
      ['The receiver is `&self`.', 'Use `to_uppercase` to build the String.'],
      'trait Shout {\n    fn shout(&self) -> String;\n}\n\nimpl Shout for str {\n    fn shout(&self) -> String {\n        self.to_uppercase()\n    }\n}\n\nprintln!("{}", "rust".shout());'
    ),
    problem: 'rsd-10-trait-budget'
  }
];
