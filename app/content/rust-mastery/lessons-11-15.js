import { p, rust, broken, note, quiz, retrieval, drill, mission, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rsm-11-iterators',
    title: 'Mission 11 · Iterators: a plan, not a loop',
    summary: 'Stop writing index arithmetic. Describe the transformation you want, let the compiler fuse it into one traversal, and learn exactly when the work happens.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Iterators', 'Laziness', 'Adapters'],
    objectives: [
      'Read an iterator chain as a pipeline of adapters ending in one consumer.',
      'Choose iter, iter_mut, or into_iter from the ownership you need.',
      'Write a custom Iterator and return impl Iterator from a function.',
      'Explain why a fused iterator chain is usually as fast as a hand-written loop.'
    ],
    sections: [
      p('A `for` loop tells the machine how to walk a collection. An iterator tells the reader what transformation happens to each item. That shift is not cosmetic: it removes the index variable, the off-by-one boundary, and the temporary vector between stages. The compiler sees the whole chain at once and can fuse it into a single loop with no allocation at all.'),
      rust(String.raw`fn main() {
    let numbers = vec![1, 2, 3, 4, 5, 6];
    let total: i32 = numbers
        .iter()
        .filter(|number| {
            println!("checking {}", number);
            **number % 2 == 0
        })
        .map(|number| number * number)
        .sum();
    println!("total {}", total);
}`, 'The print statements appear only when sum asks for values, and each even number is visited exactly once.'),
      p('`Iterator` has one required method: `next`, which returns `Some(item)` until the sequence ends and then `None`. Everything else, including `map`, `filter`, `take`, and `sum`, is a provided method built on top of `next`. An adapter such as `map` returns a new iterator value; it does not run your closure. A consumer such as `sum`, `collect`, `count`, `fold`, `find`, or `any` drives `next` until it has an answer. That separation is why the chain is lazy: nothing happens until a consumer asks.'),
      note('Under the hood', 'Each adapter is a small generic struct holding the previous iterator and your closure, so a chain is a nested value, not a list of allocations. The compiler monomorphizes the whole chain for the concrete types involved and typically inlines every `next` call, producing the same machine code you would get from a hand-written loop. `collect` also consults `size_hint` to reserve the right capacity up front.', 'note'),
      quiz('When does the closure passed to map actually run?', ['As soon as map is called', 'When the iterator is created', 'When a consumer such as sum or collect requests values', 'Only in release builds'], 2, 'Adapters build a plan. The consumer drives next, and only then does map apply its closure to each item.'),
      p('Ownership decides what each item is. `iter()` borrows the collection and yields `&T`, `iter_mut()` borrows it mutably and yields `&mut T`, and `into_iter()` consumes the collection and yields `T`. That is why a `filter` closure over `iter()` receives `&&T`: the item is already a reference, and filter passes a reference to the item so it can inspect it without consuming it. Matching the method to the ownership you need removes most iterator type errors before they start.'),
      rust(String.raw`fn main() {
    let words = vec![String::from("rust"), String::from("go")];
    let lengths: Vec<usize> = words.iter().map(|word| word.len()).collect();
    println!("{:?}", lengths);

    let joined = words.into_iter().collect::<Vec<String>>().join("+");
    println!("{}", joined);
}`, 'iter borrows for the first pass; into_iter consumes the vector for the second. Collecting to Vec is redundant here, but it shows that collect can rebuild any shape.'),
      p('The adapter vocabulary is worth memorizing as verbs. `filter_map` keeps only the `Some` results of a fallible transformation. `flat_map` turns each item into an iterator and concatenates the results. `fold` carries an accumulator explicitly. `scan` is a stateful map that can stop early. `take_while` and `skip_while` cut on a predicate, `zip` pairs two iterators, `enumerate` adds indices, and `rev` reverses a double-ended iterator. For slices, `chunks` and `windows` give you fixed-size views without index arithmetic.'),
      rust(String.raw`fn main() {
    let text = "1,2,x,4";
    let total: i32 = text
        .split(',')
        .filter_map(|part| part.parse::<i32>().ok())
        .sum();
    println!("{}", total);

    let indexed: Vec<(usize, char)> = "rust".chars().enumerate().collect();
    println!("{:?}", indexed);
}`, 'filter_map is the honest tool when a parse may fail and the failures should disappear rather than panic.'),
      broken(String.raw`fn main() {
    let squares = (1..=4).map(|number| number * number).collect();
    println!("{:?}", squares);
}`, 'error[E0283]: type annotations needed: cannot infer the collection type for collect. Fix it with let squares: Vec<i32> or .collect::<Vec<_>>().'),
      p('A custom iterator is just a type with a cursor and a `next` implementation. This is the moment iterators stop feeling like library magic: the standard adapters are the same pattern you can write yourself. Returning `impl Iterator<Item = T>` from a function hides the concrete adapter type while preserving static dispatch, which is the usual choice for a library API. If the returned iterator borrows from an argument, add a lifetime bound tied to that input.'),
      rust(String.raw`struct Countdown {
    next: u32,
}

impl Countdown {
    fn new(start: u32) -> Self {
        Countdown { next: start }
    }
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
    let values: Vec<u32> = Countdown::new(3).collect();
    println!("{:?}", values);
}`, 'The cursor lives in the struct, so the iterator has no hidden global state and can be paused between calls.'),
      note('From another language', 'JavaScript array methods such as map and filter run immediately and allocate a new array at every step. Python generators are lazy, but each stage is a dynamic object and type errors surface at runtime. Rust adapters are both lazy and statically typed, so the chain compiles to one traversal and a wrong closure type is a compile error, not a surprise in production.', 'note'),
      retrieval('Explain why an iterator chain performs no work until a consumer runs, and what determines whether each item is T, &T, or &mut T.', 'Adapters only wrap the previous iterator in a new value; the consumer drives next, so no closure runs before then. The item type comes from the constructor: into_iter yields owned T, iter yields &T, and iter_mut yields &mut T. filter then passes a reference to that item, which is why an iter chain sees &&T inside its predicate.', 'Start with who calls next. Then name the three constructors and what each one borrows or moves.'),
      drill([
        'Rewrite a loop that sums the squares of the even values from 1 through 10 as one iterator chain, then remove every intermediate `collect`.',
        'Write a function that returns `impl Iterator<Item = &str>` over the words of a borrowed sentence, and add the lifetime the compiler asks for.',
        'Implement an iterator that yields every other value of a slice, then compare its assembly-free speed with the equivalent index loop.'
      ]),
      mission([
        '0–10 min: run the lazy example, add a print to map, and predict the output order before running it again.',
        '10–25 min: rewrite the same transformation with a for loop, then with iterators; keep both and compare clarity and line count.',
        '25–45 min: complete the Book Lab on chunk sums, then the graded problem without looking at hints.',
        '45–60 min: write the custom Countdown iterator from memory and make it work with take and rev.',
        '60–75 min: answer the retrieval prompt aloud, then read the standard library page for Iterator::fold and Iterator::scan.',
        '75–80 min: write three sentences on when a chain is clearer than a loop, and when it is not.'
      ]),
      quiz('For a Vec<String>, what does words.iter() yield on each step?', ['String', '&String', '&mut String', 'Option<String>'], 1, 'iter borrows the vector, so each item is a shared reference to the element. into_iter would yield owned String values.'),
      bookMap('chapters 13.1–13.4', 'The custom iterator and the zero-cost claim are covered in 13.2–13.4.')
    ],
    checkpoint: checkpoint(
      'Use map and sum to total the squares of 1 through 4, then print the total.',
      '// Build the chain and print the total.\n',
      '30',
      ['`(1..=4)` is an inclusive range.', '`map(|n| n * n).sum::<i32>()` consumes the chain.'],
      'let total: i32 = (1..=4).map(|n| n * n).sum();\nprintln!("{}", total);'
    ),
    problem: 'rsm-chunk-sums'
  },
  {
    id: 'rsm-12-closures',
    title: 'Mission 12 · Closures: capture is a borrow decision',
    summary: 'A closure is a function plus the environment it captured. Learn how Rust chooses that capture, why Fn, FnMut, and FnOnce are a ladder, and how to return a closure without lying about ownership.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Closures', 'Fn traits', 'Move'],
    objectives: [
      'Predict whether a closure captures by shared borrow, mutable borrow, or move.',
      'Choose Fn, FnMut, or FnOnce from what the closure does to its captures.',
      'Return a closure with impl Fn and explain why move is usually required.',
      'Use a move closure to send work to another thread safely.'
    ],
    sections: [
      p('A closure looks like a function with a hole in it: the hole is filled by whatever local variables it mentions. That is the whole idea, and most of the confusion comes from one question the compiler must answer before it can type-check the body: does this closure need to read the environment, change it, or take it away? Rust answers by choosing the smallest capture that works, then records the answer in one of three traits.'),
      rust(String.raw`fn main() {
    let label = String::from("score");
    let mut total = 0;
    let mut add = |value: i32| {
        total += value;
        println!("{}: {}", label, total);
    };
    add(3);
    add(4);
    println!("final {}", total);
}`, 'label is captured by shared reference and total by mutable reference. The closure is callable repeatedly, so it implements FnMut.'),
      p('Capture is inferred from use, not from syntax. If the body only reads a variable, the closure borrows it immutably. If the body assigns to it or calls a mutating method, the closure borrows it mutably, which means the closure binding itself must be `mut`. If the body moves a value out, the closure takes ownership. Writing `move` forces ownership capture for every variable the body uses, even ones it only reads. That is not a performance hint; it changes what the closure is allowed to outlive.'),
      quiz('A closure consumes a captured String by returning it. Which trait must it implement?', ['Fn', 'FnMut', 'FnOnce', 'Copy'], 2, 'Calling the closure moves the captured value out, so the closure can be called at most once, which is exactly FnOnce.'),
      p('The three traits form a ladder. Every closure implements `FnOnce`, because every closure can be called at least once. A closure whose body does not consume a captured value also implements `FnMut`, and one that does not mutate its captures as well implements `Fn`. Generic code should ask for the weakest bound that its body needs: `FnOnce` for a callback called once, `FnMut` for a callback called repeatedly and allowed to mutate state, `Fn` when the callback may be called concurrently or through a shared reference. Asking for `Fn` when `FnMut` would do rejects useful closures for no reason.'),
      rust(String.raw`fn apply_twice<F: FnMut(i32) -> i32>(mut operation: F, value: i32) -> i32 {
    let once = operation(value);
    operation(once)
}

fn main() {
    let mut calls = 0;
    let result = apply_twice(
        |value| {
            calls += 1;
            value + 10
        },
        1,
    );
    println!("{} {}", result, calls);
}`, 'The closure mutates its captured counter, so the parameter needs FnMut and the local binding needs mut.'),
      p('Returning a closure is where ownership becomes visible. A closure that borrows a local cannot escape the function that owns that local, so the returned closure usually captures with `move`. The return type is `impl Fn(...) -> ...`, an opaque type that promises the capability without naming the anonymous closure type. If the closure borrows something that outlives the call, the return type needs an explicit lifetime bound tied to that borrow.'),
      rust(String.raw`fn adder(amount: i32) -> impl Fn(i32) -> i32 {
    move |value| value + amount
}

fn main() {
    let add_five = adder(5);
    println!("{}", add_five(7));
    println!("{}", add_five(-2));
}`, 'The move keyword puts amount inside the closure, so the returned value owns everything it needs.'),
      p('A closure that captures nothing can coerce to a plain function pointer, `fn(i32) -> i32`. Function pointers are useful for FFI and for tables of behaviour, but they cannot carry state. When you need state and a uniform type, box the closure as `Box<dyn Fn(i32) -> i32>`. That is also the escape hatch for storing different closures in one collection. For `thread::spawn`, `move` is mandatory: the spawned thread may outlive the stack frame that created the closure, and the compiler will not let it borrow that frame. `thread::scope` is the exception you will meet later: the scope guarantees every thread is joined before it ends, so a scoped closure may borrow.'),
      broken(String.raw`use std::thread;

fn main() {
    let greeting = String::from("hello");
    thread::spawn(|| {
        println!("{}", greeting);
    }).join().unwrap();
}`, 'error[E0373]: closure may outlive the current function, but it borrows greeting, which is owned by the current function. The help line suggests the move keyword.'),
      note('Under the hood', 'Every closure expression creates a unique anonymous struct whose fields are the captured variables, in the capture mode the compiler chose. The Fn traits are implemented for that struct, and a call desugars to a method on it. A non-capturing closure is a zero-sized type, and a capturing closure is as large as its captures. None of this allocates unless you explicitly box the closure or store it behind a trait object.', 'note'),
      note('From another language', 'JavaScript and Python closures capture variables by reference and keep them alive through garbage collection, so escaping the defining function is invisible. Rust closures have no hidden GC root: the closure owns or borrows exactly what it names, and the borrow checker rejects an escape that would dangle. Coming from Go, the difference is similar, except Rust also distinguishes mutation and one-shot consumption in the type system.', 'note'),
      retrieval('A closure increments a local counter. Explain which capture mode it uses, which Fn trait it implements, and what changes if you add move.', 'It captures the counter by mutable reference, so the closure implements FnMut and its binding must be mut. Adding move makes the closure own the counter instead; it can still mutate its own field, but the original local is no longer usable and the closure can now outlive the frame.', 'Ask what the body does to the variable, then ask who owns it after the closure is created.'),
      quiz('What does the move keyword change about a closure?', ['It makes the closure run on another thread', 'It forces captured variables to be taken by value instead of borrowed', 'It makes the closure implement Copy', 'It changes the closure return type to ()'], 1, 'move changes the capture mode; it does not spawn anything or change the call signature.'),
      drill([
        'Write one closure that reads a local, one that mutates a local, and one that consumes a local; predict the Fn trait of each before compiling.',
        'Return a closure that adds a captured base value, then call it from main and explain why move is required.',
        'Pass a closure to a function bounded by FnMut, then change the bound to Fn and read the compiler error carefully.'
      ]),
      mission([
        '0–10 min: run the capture example, then remove mut from the closure binding and read the exact error.',
        '10–25 min: write the three closures from the drill and check your Fn-trait predictions with a generic helper.',
        '25–45 min: complete the Book Lab on capturing a factor, then the graded discount problem.',
        '45–60 min: return an adder closure from a function, then store two different closures in a Vec<Box<dyn Fn(i32) -> i32>>.',
        '60–75 min: answer the retrieval prompt, then explain the E0373 error in your own words.',
        '75–80 min: write one sentence on why move is about ownership rather than threads.'
      ]),
      bookMap('chapter 13.1', 'The Fn trait hierarchy is also documented under std::ops::Fn.')
    ],
    checkpoint: checkpoint(
      'Create a mutable counter, define a closure that increments it and returns the new value, call the closure once, and print the result.',
      'let mut count = 0;\n// Define the closure, call it once, and print the result.\n',
      '1',
      ['The closure must be bound with `let mut`.', 'The last expression of the closure is the new count.'],
      'let mut count = 0;\nlet mut increment = || {\n    count += 1;\n    count\n};\nprintln!("{}", increment());'
    ),
    problem: 'rsm-discount-total'
  },
  {
    id: 'rsm-13-traits',
    title: 'Mission 13 · Traits: capability as a contract',
    summary: 'Model what a type can do, choose static or dynamic dispatch deliberately, and learn why trait objects are fat pointers with a vtable.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Traits', 'Dispatch', 'Object safety'],
    objectives: [
      'Define a trait, provide a default method, and implement it for a local type.',
      'Explain the difference between generic static dispatch and dyn dynamic dispatch.',
      'Recognise the object-safety rules that make a trait usable as dyn Trait.',
      'Apply the orphan rule and a blanket implementation without fighting coherence.'
    ],
    sections: [
      p('A trait is a vocabulary shared by types. It says what callers may ask for, not how a particular type answers. That separation is the reason a function can accept "anything that can compute an area" instead of accepting three concrete structs. Rust then offers two ways to use that vocabulary: compile a specialized copy for each concrete type, or carry a pointer to a vtable at runtime. Both are useful, and choosing between them is a design decision rather than a syntax detail.'),
      rust(String.raw`trait Summary {
    fn title(&self) -> String;

    fn summary(&self) -> String {
        format!("{} (read more)", self.title())
    }
}

struct Article {
    title: String,
}

impl Summary for Article {
    fn title(&self) -> String {
        self.title.clone()
    }
}

fn main() {
    let article = Article {
        title: String::from("Rust"),
    };
    println!("{}", article.summary());
}`, 'summary is a default method: it is written once in the trait and uses the required title method supplied by each implementor.'),
      p('A trait may have required methods, provided methods, associated constants, and associated types. A default method can call required methods, which is how a small required surface supports a large convenience API. Implementing a trait for a type is a promise: the method signatures must match, and the behaviour must respect the trait documentation. Rust cannot check semantic promises, so the documentation is part of the contract.'),
      p('Coherence keeps trait implementations unambiguous. The simplest permitted cases are your trait for a foreign type, or a foreign trait for your type. The orphan rule is a little broader: a foreign trait may also be implemented for a foreign type when a local type appears in the impl in a position the rule permits. `impl From<LocalError> for String` is allowed because `LocalError` is yours, even though `From` and `String` are both foreign. What is forbidden is an impl with no local type at all, such as `impl From<String> for Vec<u8>`: another crate could write the same impl and the two would conflict. A blanket implementation such as `impl<T: Display> Printable for T` is allowed for a local trait, but it occupies the whole space it covers, so a later specific impl for the same trait would overlap and be rejected.'),
      quiz('When may you implement a foreign trait for a foreign type?', ['Always, if the method signatures match', 'When a local type appears in the impl in a position the orphan rule permits', 'Only in a binary crate', 'Only when the type is generic'], 1, 'Coherence permits the impl only when a local type, such as LocalError, appears in it, so another crate cannot write the same impl.'),
      p('Generic bounds use static dispatch. Each call site is monomorphized for the concrete type, so the compiler knows exactly which method runs and can inline it. A trait object uses dynamic dispatch: `&dyn Trait` or `Box<dyn Trait>` stores a data pointer and a vtable pointer, and the method is looked up at runtime. Static dispatch is faster per call and enables inlining; dynamic dispatch gives one compiled function that can accept many concrete types and allows a heterogeneous collection. Neither is universally better.'),
      rust(String.raw`trait Shape {
    fn area(&self) -> f64;
}

struct Rect {
    width: f64,
    height: f64,
}

struct Circle {
    radius: f64,
}

impl Shape for Rect {
    fn area(&self) -> f64 {
        self.width * self.height
    }
}

impl Shape for Circle {
    fn area(&self) -> f64 {
        3.0 * self.radius * self.radius
    }
}

fn main() {
    let shapes: Vec<Box<dyn Shape>> = vec![
        Box::new(Rect { width: 2.0, height: 3.0 }),
        Box::new(Circle { radius: 1.0 }),
    ];
    let total: f64 = shapes.iter().map(|shape| shape.area()).sum();
    println!("{}", total);
}`, 'The vector holds different concrete types behind one trait object type. The vtable supplies the right area method for each element.'),
      p('Not every trait can become a trait object. The rules exist because a vtable needs a fixed set of entries and a known size. A method that returns `Self` by value, a generic method, or an associated constant makes the trait not object-safe. You can keep such methods on the trait by adding `where Self: Sized`, which removes them from the vtable while leaving them callable on concrete types. If the compiler says a trait is not dyn-compatible, the usual fix is to split the object-safe part into its own trait or to make the offending method generic-free.'),
      broken(String.raw`trait Shape {
    fn area(&self) -> f64;
}

fn print_area(shape: dyn Shape) {
    println!("{}", shape.area());
}

fn main() {}`, 'error[E0277]: the size for values of type dyn Shape cannot be known at compilation time. Use &dyn Shape to borrow a trait object, or Box<dyn Shape> to own one.'),
      p('Associated types and generic parameters solve different problems. `Iterator` has one associated `Item`, because a type has exactly one item type and callers should not have to name it at every use. A generic parameter allows multiple implementations for different type arguments, as in `From<T>`. If a trait could reasonably be implemented for several type parameters at once, use a generic parameter; if there is one natural choice per implementor, use an associated type. Supertraits such as `trait Reader: Close` state that every implementor must also provide the supertrait capability, which lets default methods call both sets of methods.'),
      note('Under the hood', 'A shared reference to a trait object is a fat pointer: one word for the data address and one for a static vtable. The vtable holds the size, alignment, drop glue, and one function pointer per object-safe method. `Box<dyn Trait>` is a fat pointer that also owns the allocation. A dynamic call cannot be inlined without devirtualization, which is why a hot loop over trait objects can be slower than the generic version even when the method bodies are trivial.', 'note'),
      note('From another language', 'Ruby and Python resolve method calls dynamically and duck-type at runtime; a missing method is a runtime error. Go interfaces are also dynamic, with an implicit implementation rule. Rust inverts the default: generic bounds give you static dispatch and compile-time checking, and dyn is an explicit opt-in when you need heterogeneity or a smaller binary.', 'note'),
      retrieval('Explain the tradeoff between a generic T: Shape parameter and a &dyn Shape parameter, including what the compiler can and cannot do in each case.', 'A generic parameter is monomorphized per concrete type, so calls are direct, inlinable, and checked at compile time, but each type adds code. A dyn reference uses one function and a runtime vtable lookup, so it accepts a heterogeneous collection and reduces code size, at the cost of indirection and lost inlining.', 'Name what happens at the call site in each version, then name the collection each one can hold.'),
      quiz('Which method prevents a trait from being used as dyn Trait?', ['A method taking &self', 'A method returning Self by value', 'A method with a default body', 'A method taking an i32'], 1, 'Returning Self by value requires a statically known size, so the method cannot have a fixed vtable entry.'),
      drill([
        'Add a default `describe` method to a trait and override it for one implementor only; call both versions.',
        'Put three different types in one `Vec<Box<dyn Trait>>` and call the same method on each.',
        'Make a trait non-object-safe on purpose with a generic method, then fix it with `where Self: Sized` and explain what changed.'
      ]),
      mission([
        '0–10 min: run the Summary example, then add a second implementor and a default method that uses both required methods.',
        '10–25 min: convert a function from a generic bound to a dyn reference and back; write down what each version can accept.',
        '25–45 min: complete the Book Lab on the Area trait, then the graded shape-area problem.',
        '45–60 min: build the Box<dyn Shape> vector from memory and add a third shape.',
        '60–75 min: answer the retrieval prompt, then trigger the object-safety error and repair it.',
        '75–80 min: write one sentence about when you would accept the cost of dynamic dispatch.'
      ]),
      quiz('What does a &dyn Trait value physically contain?', ['Only a data pointer', 'A data pointer and a vtable pointer', 'A copy of the concrete value', 'A closure and a length'], 1, 'A trait object reference is a fat pointer: data plus a static vtable describing the concrete type.'),
      bookMap('chapters 10.1–10.2 and the trait-object section of chapter 18', 'Object safety and the orphan rule are covered there; the vtable details are in the reference.')
    ],
    checkpoint: checkpoint(
      'Define a trait Greet with `fn greet(&self) -> String`, implement it for a Name struct holding "Ada", and print the greeting.',
      '// Define Greet and Name, implement the trait, then print name.greet().\n',
      'Hello, Ada',
      ['`greet` takes `&self` and returns a String.', 'Use format! to build the sentence.'],
      'trait Greet {\n    fn greet(&self) -> String;\n}\n\nstruct Name {\n    value: String,\n}\n\nimpl Greet for Name {\n    fn greet(&self) -> String {\n        format!("Hello, {}", self.value)\n    }\n}\n\nlet name = Name { value: String::from("Ada") };\nprintln!("{}", name.greet());'
    ),
    problem: 'rsm-shape-areas'
  },
  {
    id: 'rsm-14-generics',
    title: 'Mission 14 · Generics: one algorithm, many types',
    summary: 'Write the algorithm once, state the exact capabilities it needs, and understand what monomorphization buys and what it costs.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Generics', 'Bounds', 'Monomorphization'],
    objectives: [
      'Write generic functions, structs, and impl blocks with the smallest useful bounds.',
      'Use where clauses, impl Trait, and const generics appropriately.',
      'Explain monomorphization and its effect on runtime speed and binary size.',
      'Choose generics or dyn based on code size, heterogeneity, and inlining needs.'
    ],
    sections: [
      p('Without generics, the same algorithm is copied for every type it supports, and the copies drift. With generics, you write the algorithm once and state the capabilities it relies on. The compiler checks the body against those capabilities once, then generates a specialized version for each concrete type it sees. The first part is abstraction; the second part is why generic Rust has no runtime penalty by default.'),
      rust(String.raw`fn largest<T: PartialOrd + Copy>(values: &[T]) -> T {
    let mut best = values[0];
    for &value in values {
        if value > best {
            best = value;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[4, 9, 2]));
    println!("{}", largest(&["a", "z", "m"]));
}`, 'The same function works for integers and string slices because both satisfy the two bounds the body needs.'),
      p('A bound is a promise from the caller and a permission for the body. Inside a generic function, the compiler knows only what the bounds guarantee. It does not know that `T` is numeric, printable, or comparable unless you say so. That strictness is a feature: if the body compiles for an abstract `T`, it compiles for every type that satisfies the bounds, and a caller cannot hand you a type that breaks an assumption the body made. When the compiler rejects an operation on `T`, the fix is almost always to add the smallest trait that provides that operation, not to abandon generics.'),
      quiz('What does monomorphization produce for a generic function?', ['One version that boxes every value', 'A specialized copy for each concrete type used', 'A runtime lookup table for every method', 'A dynamically typed function'], 1, 'The compiler generates a concrete instantiation per type argument, which is why generic calls are direct and inlinable.'),
      p('Long bound lists become unreadable in the signature. A `where` clause moves them below the parameter list and gives each one room to breathe. Multiple bounds use `+`, and a bound may itself mention a lifetime. `impl Trait` in argument position is shorthand for an anonymous generic parameter; in return position it is an opaque type that promises the capability while hiding the concrete type. Both are useful, but they are not interchangeable with `dyn Trait`: `impl Trait` still uses static dispatch.'),
      rust(String.raw`struct Pair<T> {
    left: T,
    right: T,
}

impl<T: std::fmt::Display> Pair<T> {
    fn show(&self) {
        println!("{} and {}", self.left, self.right);
    }
}

fn first<const N: usize>(values: [i32; N]) -> i32 {
    values[0]
}

fn main() {
    let pair = Pair {
        left: "rust",
        right: "go",
    };
    pair.show();
    println!("{}", first([7, 8, 9]));
}`, 'The impl block only exists for Pair<T> when T is Display, and the const generic function accepts arrays of any length.'),
      broken(String.raw`fn largest<T>(values: &[T]) -> T {
    let mut best = values[0];
    for &value in values {
        if value > best {
            best = value;
        }
    }
    best
}

fn main() {
    println!("{}", largest(&[1, 2, 3]));
}`, 'error[E0369]: binary operation > cannot be applied to type T. The note suggests restricting T with PartialOrd; the body also copies values out of the slice, so it needs Copy as well.'),
      p('Generics and trait objects are two answers to the same question. Generics duplicate code per concrete type, allow inlining, and keep the call site fully typed. `dyn Trait` compiles one implementation, accepts different types in the same collection, and pays for a vtable lookup. A useful rule: start generic, because it is the simpler and faster default; switch to dyn when the code-size cost, compile time, or heterogeneity becomes the real constraint. Measuring is better than guessing, and `cargo bloat` shows where the bytes went.'),
      p('Const generics extend the same idea to values. `fn first<const N: usize>(values: [i32; N]) -> i32` is generic over the array length, which lets the compiler check that the array is non-empty only if you encode that in the type. Const generics are most useful for fixed-size buffers, matrix dimensions, and APIs that must preserve length in the type. They are not a replacement for runtime validation when the length is genuinely dynamic.'),
      note('Under the hood', 'Monomorphization happens after type checking and before code generation. Each instantiation gets its own symbol, which is why generic code can inline across the boundary and why a heavily generic crate can produce a large binary and slow builds. LLVM can merge identical instantiations in some cases, but it is not something to rely on. The standard library uses the same mechanism for Vec, Option, and Iterator adapters.', 'note'),
      note('From another language', 'Java generics are erased: the same bytecode runs for every type argument, and primitive types need boxing. C++ templates are closer to Rust, but unconstrained templates are checked only when instantiated, which produces famously long errors. Go generics use runtime dictionaries and an interface-based implementation. Rust checks the generic body once against explicit bounds and then specializes, which is why the errors are earlier and the runtime is direct.', 'note'),
      retrieval('Why can a generic function call a method only when a bound promises it, and what are the two costs of monomorphization?', 'Inside a generic body the compiler knows only the declared bounds, so every operation must be justified by one of them; that is what makes the function valid for all satisfying types. Monomorphization duplicates code per concrete type, increasing binary size and compile time, in exchange for direct calls and inlining.', 'Separate what the compiler knows at definition time from what it generates at use time.'),
      quiz('When is dyn Trait a better choice than a generic parameter?', ['When every call must be inlined', 'When one collection must hold several concrete types', 'When the type is numeric', 'When the function has no bounds'], 1, 'A trait object erases the concrete type, which is exactly what a heterogeneous collection needs; the cost is a vtable lookup.'),
      drill([
        'Write a generic `largest` with the smallest bounds, then try calling it with a type that has no ordering and read the error.',
        'Move a long bound list into a where clause and confirm the function still compiles.',
        'Write a const-generic function that sums an array of any length, then call it with two different lengths.'
      ]),
      mission([
        '0–10 min: run the generic largest example, then add a f64 slice and explain why it still works.',
        '10–25 min: remove PartialOrd, read E0369, and restore the smallest fix.',
        '25–45 min: complete the Book Lab on generic largest, then the graded min-max problem.',
        '45–60 min: write a generic Pair struct with a bounded impl block and a method that only exists for printable types.',
        '60–75 min: answer the retrieval prompt, then compare a generic and a dyn version of the same function.',
        '75–80 min: write one sentence on what monomorphization costs your project.'
      ]),
      bookMap('chapters 10.1–10.3', 'Const generics are documented in the reference under generic parameters.')
    ],
    checkpoint: checkpoint(
      'Write a generic `fn first<T: Copy>(values: &[T]) -> T` and print the first value of [3, 4, 5].',
      '// Define first, then print first(&[3, 4, 5]).\n',
      '3',
      ['Index the slice at zero.', 'The Copy bound lets the value be returned by value.'],
      'fn first<T: Copy>(values: &[T]) -> T {\n    values[0]\n}\n\nprintln!("{}", first(&[3, 4, 5]));'
    ),
    problem: 'rsm-min-max'
  },
  {
    id: 'rsm-15-lifetimes',
    title: 'Mission 15 · Lifetimes: relationships, not stopwatches',
    summary: 'A lifetime annotation records which input a borrow is tied to. Learn the elision rules, read the errors, and stop adding annotations you do not need.',
    level: 'intermediate',
    minutes: 80,
    language: 'rust',
    tags: ['Rust', 'Lifetimes', 'Borrowing', 'static'],
    objectives: [
      'Explain a lifetime as a relationship between references, not a duration.',
      'Apply the three elision rules and know when an annotation is required.',
      'Store a reference in a struct and state the lifetime bound it needs.',
      'Distinguish a reference with a static lifetime from a type that owns its data.'
    ],
    sections: [
      p('A lifetime is the region of code in which a reference is guaranteed to be valid. You never write a number of seconds or a scope name; the compiler infers the region from how the value is used. An annotation such as `\'a` does not extend anything. It records a relationship: this output borrow is valid wherever this input borrow is valid. Once you read lifetimes as "tied to", rather than "lives for", most of the syntax stops being mysterious.'),
      rust(String.raw`fn first_word<'a>(text: &'a str) -> &'a str {
    text.split_whitespace().next().unwrap_or("")
}

fn main() {
    let sentence = String::from("borrow the value");
    let word = first_word(&sentence);
    println!("{}", word);
}`, 'The annotation says the returned slice may be used for as long as the input borrow is valid. It does not copy the string or extend its life.'),
      p('Most functions need no annotation because of three elision rules. First, each input reference gets its own lifetime parameter. Second, if there is exactly one input reference, the output reference gets that same lifetime. Third, if the function has a `&self` or `&mut self` parameter, the output reference gets the lifetime of self. When a function has several input references and returns a reference, none of the rules can choose, so the compiler asks you to state the relationship. That is the entire reason the annotation exists in ordinary application code.'),
      quiz('Why does `fn longest(a: &str, b: &str) -> &str` require an explicit lifetime?', ['Because strings always need one', 'Because the output could borrow from either input, so elision cannot choose', 'Because the function has two parameters', 'Because it returns a slice instead of a String'], 1, 'With two input references and an output reference, the elision rules have no unambiguous source, so you must say which input the output is tied to.'),
      p('A struct that holds a reference needs a lifetime parameter too. The parameter is a bound on the struct: an `Excerpt<\'a>` cannot outlive the data its `part` field borrows. That is not a restriction invented by the compiler; it is the condition under which reading the field is safe. Methods on such a struct usually use the same parameter, and elision often lets the method signature stay short because `&self` supplies the output lifetime.'),
      rust(String.raw`struct Excerpt<'a> {
    part: &'a str,
}

fn main() {
    let novel = String::from("Call me Ishmael. Some years ago...");
    let first_sentence = novel.split('.').next().unwrap_or("");
    let excerpt = Excerpt {
        part: first_sentence,
    };
    println!("{}", excerpt.part);
}`, 'The excerpt borrows from novel. The compiler rejects any use of excerpt after novel would be dropped.'),
      p('`\'static` means the reference is valid for the whole program. String literals have it because they are stored in the binary. A type parameter bound such as `T: \'static` means something slightly different: T contains no borrows shorter than the program, so an owned type such as `String` or `Vec<u8>` satisfies it even though it is dropped at runtime. That is why thread spawn requires `T: \'static` for owned data: the thread must not borrow a stack frame that could disappear first. Do not read `\'static` as "this value lives forever"; read it as "this value does not borrow anything shorter-lived".'),
      broken(String.raw`fn longest(a: &str, b: &str) -> &str {
    if a.len() > b.len() {
        a
    } else {
        b
    }
}`, 'error[E0106]: missing lifetime specifier. The signature returns a borrowed value but does not say whether it is borrowed from a or b. Fix it with <\'a>(a: &\'a str, b: &\'a str) -> &\'a str.'),
      p('The other classic error is returning a reference to a local. A function cannot lend out data it owns on its stack, because that data dies when the function returns. The fix is to return an owned value, take an input reference and return a borrow tied to it, or return a smart pointer that owns the allocation. The compiler error names the local and tells you exactly which of these contracts the signature promised.'),
      broken(String.raw`fn make_greeting<'a>() -> &'a str {
    let greeting = String::from("hello");
    &greeting
}

fn main() {
    println!("{}", make_greeting());
}`, 'error[E0515]: cannot return reference to local variable greeting. Return String instead, or accept a borrow from the caller and tie the output to it.'),
      note('Under the hood', 'Lifetimes exist only in the type checker. They are erased before code generation, so an annotated function has exactly the same runtime cost as an unannotated one. The borrow checker works on the mid-level intermediate representation, where each borrow has a region inferred from its uses; non-lexical lifetimes let a borrow end at its last use rather than at the closing brace. Shared references are covariant in their lifetime; a mutable reference is covariant in the lifetime of the borrow but invariant in the pointed-to type, which is why some substitutions that look harmless are rejected.', 'note'),
      note('From another language', 'Garbage-collected languages do not expose lifetimes because the runtime keeps objects alive on demand; the cost is tracing and unpredictable pauses. C and C++ allow a pointer to outlive its allocation and call the result undefined behaviour. Rust moves that proof into the type system, so the annotation is not ceremony: it is the part of the safety argument that the compiler cannot infer from the body alone.', 'note'),
      retrieval('State the three lifetime elision rules and explain what a lifetime annotation actually promises.', 'Each input reference gets its own lifetime; one input reference gives the output that lifetime; a self reference gives the output the lifetime of self. An annotation promises that the output borrow is valid only within the region of the input it is tied to; it never lengthens the underlying value.', 'Count the input references first, then ask which one the output could safely come from.'),
      quiz('What does `T: \'static` require of a type parameter?', ['That values of T are never dropped', 'That T contains no borrows shorter than the program', 'That T is a string literal', 'That T is Copy'], 1, 'The bound rules out short-lived borrows inside T. Owned types such as String satisfy it without living forever.'),
      drill([
        'Write `longest` without annotations, read E0106, then add the smallest annotation that compiles.',
        'Store a borrowed sentence in a struct and try to use it after the String is dropped; read the borrow error.',
        'Change a function from returning `&str` to returning `String` and explain which contract became simpler and which allocation appeared.'
      ]),
      mission([
        '0–10 min: run the first_word example, then remove the annotation and see whether it still compiles; explain why.',
        '10–25 min: write `longest` from scratch, trigger E0106, and fix it with one shared lifetime.',
        '25–45 min: complete the Book Lab on returning a borrow, then the graded first-word problem.',
        '45–60 min: build the Excerpt struct and make the compiler reject a use after the owner is dropped.',
        '60–75 min: answer the retrieval prompt, then read the Reference section on lifetime elision at doc.rust-lang.org/reference/lifetime-elision.html.',
        '75–80 min: write one sentence distinguishing a static string reference from `String`.'
      ]),
      quiz('When a method takes &self and returns &str, which lifetime does the output get?', ['A new anonymous lifetime', 'The lifetime of self', 'Static', 'The lifetime of the first argument after self'], 1, 'The third elision rule ties the output to the self borrow, so the returned slice cannot outlive the receiver.'),
      bookMap('chapter 10.3', 'The reference has the formal rules for elision and variance.')
    ],
    checkpoint: checkpoint(
      'Write `fn first_word<\'a>(text: &\'a str) -> &\'a str` and print the first word of "borrow the value".',
      '// Define first_word, then print its result.\n',
      'borrow',
      ['`split_whitespace().next()` returns Option<&str>.', 'Use unwrap_or("") for the empty case.'],
      "fn first_word<'a>(text: &'a str) -> &'a str {\n    text.split_whitespace().next().unwrap_or(\"\")\n}\n\nlet sentence = String::from(\"borrow the value\");\nprintln!(\"{}\", first_word(&sentence));"
    ),
    problem: 'rsm-first-word'
  }
];
