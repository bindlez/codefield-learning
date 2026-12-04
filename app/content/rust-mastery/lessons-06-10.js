import { p, rust, broken, note, quiz, retrieval, drill, mission, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rsm-06-structs',
    title: 'Mission 06 · Structs, methods, and honest data',
    summary: 'Group values that belong together, attach behaviour without inheritance, and let the compiler keep every field honest.',
    level: 'beginner', minutes: 80, language: 'rust', tags: ['Rust', 'Structs', 'Methods', 'Derive'],
    objectives: [
      'Model a record with a named-field, tuple, or unit struct.',
      'Choose between self, &self, and &mut self at the receiver.',
      'Use derive to get Debug, Clone, and equality without hand-written code.'
    ],
    sections: [
      p('A function with five parameters is a promise nobody can keep. The caller has to remember the order, the types are easy to mix up, and every new field changes every call site. A struct turns that loose collection into one named value. It is not a class and it does not inherit anything; it is a product type: a value that has every one of its fields at once.'),
      p('Start with the data. Rust makes fields private to their module by default, so a struct declared and used in the same module is readable from `main`. That default is the beginning of encapsulation, not a limitation.'),
      rust(String.raw`struct Account {
    owner: String,
    balance: i32,
}

fn main() {
    let account = Account {
        owner: String::from("Ada"),
        balance: 120,
    };
    println!("{} has {} credits", account.owner, account.balance);
}`, 'A named-field struct is a record: every field is present, and the type is the contract.'),
      p('Field init shorthand lets `owner` stand for `owner: owner` when a local of the same name exists. Struct update syntax, `Account { balance: 0, ..account }`, fills the remaining fields from another value. Be careful: the update moves any non-Copy fields it takes, so the source may be partially moved afterwards.'),
      rust(String.raw`struct Meters(u32);
struct Marker;

fn main() {
    let distance = Meters(42);
    println!("{} metres", distance.0);

    let _flag = Marker;
}`, 'A tuple struct names the whole value but not its fields; a unit struct carries no data at all.'),
      note('Under the hood: layout is a promise only when you ask for one', 'By default Rust may reorder a struct’s fields to reduce padding. `size_of::<T>()` is usually larger than the sum of the field sizes because of alignment. A `u8` followed by a `u64` needs padding so the `u64` starts on an 8-byte boundary. Use `#[repr(C)]` only when a C ABI or a file format demands the C layout; the default layout is free to change between compiler versions.', 'note'),
      p('Behaviour lives in an `impl` block. An associated function has no receiver and is called as `Rectangle::new(...)`; a method has a receiver and is called as `rectangle.area()`. The receiver is a deliberate ownership decision: `&self` reads, `&mut self` edits, and `self` consumes.'),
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
        Rectangle {
            width: self.width,
            height: self.width,
        }
    }
}

fn main() {
    let mut rectangle = Rectangle::new(4, 5);
    println!("{}", rectangle.area());
    rectangle.scale(2);
    println!("{}", rectangle.area());
    let square = rectangle.into_square();
    println!("{}", square.area());
}`, 'The same data supports three receiver shapes: read, edit, and consume.'),
      p('`derive` is not magic and it is not inheritance. It asks the compiler to generate a trait implementation from the structure of the type. `Debug` gives you the programmer-facing `{:?}` form; `Display` must be written by hand because only you know what a human should see. `Clone`, `Copy`, `PartialEq`, `Eq`, `Hash`, and `Default` are the other common derives.'),
      rust(String.raw`#[derive(Debug, Clone, PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let point = Point { x: 1, y: 2 };
    let copy = point.clone();
    println!("{:?}", copy);
    println!("equal: {}", point == copy);
    println!("sum: {}", point.x + point.y);
}`, 'Derived Debug prints the type name and field names; derived equality compares every field.'),
      quiz('Which receiver lets a method read a field without taking ownership?', ['self', '&self', '&mut self', 'Box<Self>'], 1, '&self borrows the value, so the caller keeps ownership after the call.'),
      retrieval('Why does a method that only reads fields take &self, and what changes at the call site when it takes self instead?', 'A `&self` method borrows the value, so the caller keeps ownership and can use the value again. A `self` method consumes the value; the caller cannot use it afterwards unless the type is `Copy`. Choosing `self` is a statement that the operation ends the value’s useful life, such as converting it into another type.', 'Think about what the caller is allowed to do after the call, not what the method body does.'),
      broken(String.raw`struct Account {
    owner: String,
    balance: i32,
}

fn close(account: &Account) -> String {
    account.owner
}

fn main() {
    let account = Account { owner: String::from("Ada"), balance: 10 };
    println!("{}", close(&account));
}`, 'rustc: error[E0507]: cannot move out of `account.owner` which is behind a shared reference.'),
      p('The compiler offers `.clone()` here, and sometimes that is the right answer. The better first question is whether the function needs an owned `String` at all. Returning `&str` borrows the name and avoids an allocation: `fn owner_name(account: &Account) -> &str { &account.owner }`. Clone last, borrow first.'),
      note('From another language: classes hide different things', 'In JavaScript, Python, and Ruby, an object usually bundles data with methods and often exposes mutable attributes. A Rust struct is passive data; methods are ordinary functions with a receiver; privacy is enforced per module, not per object; and there is no inheritance. Reuse comes from traits and composition. Coming from Go, the nearest analogue is a struct plus methods, but Rust’s methods live in a separate `impl` block and the receiver is explicit about ownership.', 'note'),
      drill([
        'Add a `label(&self) -> String` method to `Account` that returns `owner: balance`.',
        'Change `scale` to take `&self` and return a new `Rectangle`; note what the caller must do differently.',
        'Remove `#[derive(Clone)]` from `Point` and repair the call with an explicit copy of the two fields.'
      ]),
      mission([
        '10 minutes: run every example and change one field or receiver in each.',
        '15 minutes: write a struct for a real thing you own, with one constructor and two methods; make one method consume the value.',
        '15 minutes: answer the retrieval prompt from memory, then do the drill without looking at the examples.',
        '25 minutes: solve the bank-balance problem. Model the account with methods instead of a loose integer.',
        '15 minutes: write down the difference between `self`, `&self`, and `&mut self`, and one case where consuming `self` is the honest choice.'
      ]),
      quiz('What does #[derive(Debug)] give a struct?', ['A Display implementation for users', 'A programmer-facing {:?} representation', 'A default constructor', 'Automatic equality'], 1, 'Debug prints the structure for developers; Display is a separate, hand-written trait.'),
      bookMap('chapters 5.1–5.3')
    ],
    checkpoint: checkpoint(
      'Define a Rectangle with width and height, add an area method, and print the area for width 4 and height 5.',
      'struct Rectangle {\n    width: u32,\n    height: u32,\n}\n// Add an area method and print the area for 4 by 5.',
      '20',
      ['The method should take `&self`.', 'Construct the rectangle with `Rectangle { width: 4, height: 5 }`.'],
      'struct Rectangle {\n    width: u32,\n    height: u32,\n}\n\nimpl Rectangle {\n    fn area(&self) -> u32 {\n        self.width * self.height\n    }\n}\n\nlet rectangle = Rectangle { width: 4, height: 5 };\nprintln!("{}", rectangle.area());'
    ),
    problem: 'rsm-bank-balance'
  },
  {
    id: 'rsm-07-enums',
    title: 'Mission 07 · Enums and Option: make absence explicit',
    summary: 'Represent alternatives as data, replace null with a case the compiler makes you handle, and read Option as a value rather than a pointer.',
    level: 'beginner', minutes: 80, language: 'rust', tags: ['Rust', 'Enums', 'Option', 'Match'],
    objectives: [
      'Define an enum whose variants carry different data.',
      'Use match, if let, and let-else to handle Option without unwrapping blindly.',
      'Explain why Option<&T> costs nothing at runtime.'
    ],
    sections: [
      p('A null value is a value that pretends to be every type. It travels through code that was not written to expect it, and the failure appears far from the decision that produced it. Rust removes the pretending: absence is a variant of `Option<T>`, and the compiler will not let you use the value until you have handled both cases.'),
      p('An enum is a sum type: a value is exactly one variant. Variants may carry data, and each variant may carry a different shape. This is how Rust models alternatives that belong to one concept instead of scattering them across unrelated structs.'),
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
    let shapes = [
        Shape::Circle(2.0),
        Shape::Rectangle { width: 3.0, height: 4.0 },
        Shape::Point,
    ];
    for shape in &shapes {
        println!("{:.2}", area(shape));
    }
}`, 'Each variant is a constructor. Matching destructures the variant and proves the other cases are handled.'),
      p('Variants are values, not subclasses. `Shape::Circle(2.0)` is a `Shape`; it does not have a radius field that exists on every shape. `match` is the only safe way to get at the payload, and that is the point: the data exists only when the variant guarantees it.'),
      note('Under the hood: a tag plus the largest variant', 'An enum is usually a small integer tag plus enough space for the largest variant. `Option<T>` is the same pattern: `Some(value)` or `None`. The optimizer can sometimes remove the tag entirely when one bit pattern of `T` is unused, which is why `Option<&T>`, `Option<Box<T>>`, and `Option<NonZeroU32>` are the same size as their payload. `Option<u32>` is typically eight bytes: four for the number and four for the tag. “Zero-cost” is a layout fact, not a slogan.', 'note'),
      p('`Option<T>` is an enum from the standard library: `Some(value)` or `None`. There is no implicit null and no truthiness conversion. You can match it, use `if let` for one case, `while let` for a loop that ends when the value disappears, `let ... else` for an early exit, or `?` to propagate `None` to a caller that returns `Option`.'),
      rust(String.raw`fn find_user(id: u32) -> Option<&'static str> {
    match id {
        1 => Some("Ada"),
        _ => None,
    }
}

fn main() {
    if let Some(name) = find_user(1) {
        println!("found {}", name);
    }

    match find_user(9) {
        Some(name) => println!("found {}", name),
        None => println!("missing"),
    }

    println!("{}", find_user(9).unwrap_or("guest"));
}`, 'Three ways to consume the same Option: if let, match, and a fallback that keeps the value.'),
      rust(String.raw`fn first_char(text: &str) -> Option<char> {
    let Some(first) = text.chars().next() else {
        return None;
    };
    Some(first)
}

fn main() {
    println!("{:?}", first_char("rust"));
    println!("{:?}", first_char(""));
}`, 'let-else unwraps the success case and gives the failure case a body that must diverge.'),
      p('`unwrap` is a decision to panic. It is honest in a prototype or in a test where the value is structurally guaranteed, and dishonest in a library that cannot know whether its caller passed valid data. `expect` adds the reason to the panic message. Prefer `?`, `match`, `unwrap_or`, `unwrap_or_else`, or `ok_or` when the caller has a chance to recover.'),
      quiz('Why is Option<&T> typically the same size as &T?', ['Option always stores a pointer', 'The compiler uses a niche: a null pointer is not a valid reference', '&T is copied into a global', 'Option is a macro'], 1, 'The unused null bit pattern of a reference represents None, so no separate tag is needed.'),
      retrieval('Why is Option<T> safer than a sentinel value such as -1 or an empty string, and what does the compiler force you to do at the point of use?', 'A sentinel borrows one value from the domain and quietly means “missing”, so every consumer must remember to check for it. `Option<T>` makes missing a separate variant: the value is either present with a valid `T` or absent, and the type system forces a match, `if let`, `?`, or an explicit fallback before the payload can be used.', 'Think about what happens when a new caller forgets the convention.'),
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
}`, 'rustc: error[E0004]: non-exhaustive patterns: `Light::Blue` not covered.'),
      p('This error is a feature. Adding `Blue` to the enum turned every incomplete decision into a compile error, at the exact place where the new case needs a decision. In a language with nullable enums or open string constants, the same change would compile and fail later, in production.'),
      note('From another language: None is not null', 'JavaScript has `null` and `undefined`, Python has `None`, Ruby has `nil`, and Go has zero values plus a separate `ok` boolean. Those values are compatible with every type, so the compiler cannot tell whether you checked. Rust’s `Option` is a real enum, and `?` is not an exception: it is early return with a value the caller must still handle. Coming from TypeScript, `Option<T>` is closer to `T | undefined` with the check enforced everywhere.', 'note'),
      drill([
        'Add a `Triangle { base, height }` variant and let the compiler list every match that must change.',
        'Rewrite the `find_user` match as `if let`, then as `let-else` inside a function returning `Option`.',
        'Replace `unwrap_or("guest")` with `ok_or("missing")?` inside a function that returns `Result<&str, &str>`.'
      ]),
      mission([
        '10 minutes: run the Shape example and add one variant with its own payload shape.',
        '15 minutes: write a function that returns Option and call it three ways: match, if let, and a fallback.',
        '15 minutes: answer the retrieval prompt from memory and complete the drill without notes.',
        '25 minutes: solve the reverse-Polish evaluator. Use an enum or a match to make every operator case visible.',
        '15 minutes: write a short rule for when you will use unwrap, and one situation where it would be a bug.'
      ]),
      quiz('What does `?` do in a function returning Option<T>?', ['Panics on None', 'Returns None to the caller and continues only on Some', 'Converts None to zero', 'Ignores the missing value'], 1, '? is early-return propagation; it works for Option and Result, and the function’s return type must match.'),
      bookMap('chapters 6.1–6.2')
    ],
    checkpoint: checkpoint(
      'Match the value Some(7), print "found 7" for the Some case, and print "missing" for None.',
      'let found = Some(7);\n// Match found and print the right line.',
      'found 7',
      ['Use `Some(value)` in the pattern.', 'Print the value inside the arm with println!.'],
      'let found = Some(7);\nmatch found {\n    Some(value) => println!("found {}", value),\n    None => println!("missing"),\n}'
    ),
    problem: 'rsm-rpn'
  },
  {
    id: 'rsm-08-patterns',
    title: 'Mission 08 · Patterns that prove every case',
    summary: 'Use destructuring, guards, ranges, and bindings to make the shape of your data visible in the shape of your code.',
    level: 'beginner', minutes: 80, language: 'rust', tags: ['Rust', 'Patterns', 'Match', 'Guards'],
    objectives: [
      'Destructure tuples, structs, and enum variants in one step.',
      'Use ranges, or-patterns, guards, and @ bindings without hiding a case.',
      'Explain the difference between a refutable and an irrefutable pattern.'
    ],
    sections: [
      p('Construction builds a value; a pattern takes one apart. Patterns appear in more places than most beginners expect: `let`, `match`, `if let`, `while let`, `for`, function parameters, and closure parameters. Learning to read them is learning to read Rust.'),
      rust(String.raw`struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let point = Point { x: 3, y: -2 };
    let Point { x, y } = point;
    println!("{x},{y}");

    let (left, right) = (1, 2);
    println!("{left}{right}");
}`, 'A pattern mirrors the shape of the value: named fields, tuple positions, or both.'),
      p('A `match` arm has a pattern, an optional guard, and a body. Arms are tried top to bottom, and the first match wins. That order is part of the program: a broad range above a specific literal makes the literal unreachable. The compiler warns about some unreachable arms, but it cannot know your intent, so order the specific cases first.'),
      rust(String.raw`fn classify(value: i32) -> &'static str {
    match value {
        0 => "zero",
        1 | 2 | 3 => "small",
        n @ 4..=9 => {
            println!("mid: {n}");
            "medium"
        }
        n if n < 0 => "negative",
        _ => "large",
    }
}

fn main() {
    for value in [-5, 0, 2, 7, 42].iter().copied() {
        println!("{}", classify(value));
    }
}`, 'Range patterns, or-patterns, @ bindings, and guards can be combined, but their order still decides the result.'),
      p('`n @ 4..=9` both tests the range and binds the matching value to `n`. Without `@`, you could write the range and then bind with `n`, but the binding would cover every value. A guard such as `if n < 0` adds a condition that the compiler does not use for exhaustiveness, so a guarded arm never counts as covering a case; you still need a fallback.'),
      note('Under the hood: matches become decisions, not chains of ifs', 'The compiler lowers a match into a decision tree, sometimes a jump table, and sometimes a sequence of comparisons. It checks exhaustiveness by reasoning about the constructors of the type, which is why an enum match can be proven complete while a match on an integer needs a `_` arm. Match ergonomics automatically borrow through references in many patterns: matching `&Some(value)` can bind `value` as `&T` without an explicit `&`.', 'note'),
      p('Patterns are either irrefutable or refutable. An irrefutable pattern always matches: `let (a, b) = pair;` is fine because every pair has two elements. A refutable pattern can fail: `Some(value)` does not match `None`. `let` requires irrefutable patterns because there is no branch to take when the match fails. `match` and `if let` are designed for refutable patterns.'),
      rust(String.raw`fn main() {
    let values = [Some(1), None, Some(3)];
    for value in values.iter() {
        if let Some(number) = value {
            println!("{number}");
        }
    }

    let mut stack = vec![1, 2, 3];
    while let Some(top) = stack.pop() {
        println!("{top}");
    }
}`, 'if let handles one case; while let repeats until the pattern stops matching.'),
      quiz('What does `_` do in a pattern?', ['Binds the value to a variable named underscore', 'Matches any value without binding it', 'Matches only zero', 'Makes the arm optional'], 1, '_ is a wildcard: it matches without binding, so it does not move or borrow the value.'),
      retrieval('What makes a pattern refutable, and why does let reject a refutable pattern?', 'A refutable pattern can fail to match some values, such as `Some(x)` against `None`. A `let` binding has no failure branch: if the pattern does not match, there is nowhere to go. Rust therefore requires an irrefutable pattern in `let` and offers `let ... else`, `if let`, or `match` when the pattern can fail.', 'Ask what the program should do when the shape is different.'),
      broken(String.raw`fn main() {
    let Some(value) = Some(5);
    println!("{}", value);
}`, 'rustc: error[E0005]: refutable pattern in local binding; pattern `None` not covered.'),
      p('The repair is not to force the pattern. Decide what the missing case means. If it is a bug, `let Some(value) = Some(5) else { panic!("expected a value") };` documents that. If it is normal input, use `if let`, `match`, or `?` so the caller sees the absence.'),
      note('From another language: destructuring is familiar, exhaustiveness is not', 'JavaScript has object and array destructuring; Python has tuple unpacking and structural pattern matching; Ruby has multiple assignment and `case/in`. Rust’s difference is that `match` must cover every constructor of the type, and bindings move values unless the type is `Copy`. That is why a match can consume an enum: each arm takes ownership of the payload it binds.', 'note'),
      drill([
        'Add a `(0, 0)` arm before `(0, _)` in a tuple match and observe which arm becomes unreachable.',
        'Rewrite `classify` so the negative guard comes first, then explain why the compiler still demands a fallback.',
        'Destructure a nested tuple `((1, 2), 3)` in a single let binding.'
      ]),
      mission([
        '10 minutes: run the Point and classify examples; add one value to the loop and predict its arm before running.',
        '15 minutes: write a match on a tuple of two booleans that names all four cases explicitly.',
        '15 minutes: answer the retrieval prompt from memory, then explain the E0005 error to an imaginary reader.',
        '25 minutes: solve FizzBuzz with a match on `(n % 3, n % 5)` and no if-else chain.',
        '15 minutes: list three places patterns appear besides match, with one example each.'
      ]),
      quiz('Why does a guarded arm not make a match exhaustive?', ['Guards run after the match', 'The compiler does not evaluate arbitrary guard conditions when proving coverage', 'Guards only work with ranges', 'A guard always returns false'], 1, 'Exhaustiveness is proven from patterns; a guard is a runtime condition the compiler will not assume is true.'),
      bookMap('chapter 6.3 and chapter 18.1')
    ],
    checkpoint: checkpoint(
      'Use a match with inclusive ranges to label score 87: 90..=100 is A, 80..=89 is B, 70..=79 is C, anything else is F. Print the label.',
      'let score = 87;\n// Match score and print the letter.',
      'B',
      ['Use `90..=100`, `80..=89`, `70..=79`, and `_`.', 'The match arm should evaluate to the label.'],
      'let score = 87;\nlet label = match score {\n    90..=100 => "A",\n    80..=89 => "B",\n    70..=79 => "C",\n    _ => "F",\n};\nprintln!("{}", label);'
    ),
    problem: 'rsm-fizzbuzz'
  },
  {
    id: 'rsm-09-modules',
    title: 'Mission 09 · Modules, paths, and the price of pub',
    summary: 'Build a module tree, choose what the world may depend on, and use re-exports to keep the public surface small.',
    level: 'beginner', minutes: 80, language: 'rust', tags: ['Rust', 'Modules', 'Visibility', 'API'],
    objectives: [
      'Declare nested modules and call items through a path.',
      'Choose between private, pub(crate), and pub visibility.',
      'Use pub use to present one deliberate public API.'
    ],
    sections: [
      p('Privacy is not secrecy. It is a promise about what other code is allowed to depend on. A private function can be renamed, split, or deleted without breaking a caller; a public function is a contract. Rust makes that promise per item and per module, and the compiler enforces it before the program ever runs.'),
      rust(String.raw`mod math {
    pub fn add(a: i32, b: i32) -> i32 {
        a + b
    }

    fn helper() -> i32 {
        1
    }

    pub fn add_one(value: i32) -> i32 {
        value + helper()
    }
}

fn main() {
    println!("{}", math::add(3, 4));
    println!("{}", math::add_one(9));
}`, 'Only the pub items are visible outside math; helper stays an implementation detail.'),
      p('A module is a namespace and a visibility boundary. The crate root is the outermost module. `mod` declares a child module; by default the child and everything in it are private to the parent. Items inside the module can see their ancestors’ private items, which is why a parent can share a helper with its children without exposing it to the world.'),
      rust(String.raw`mod store {
    pub mod cart {
        pub fn count() -> i32 {
            2
        }

        pub fn describe() -> String {
            format!("{} items at {}% tax", count(), super::tax::rate())
        }
    }

    mod tax {
        pub fn rate() -> i32 {
            7
        }
    }
}

fn main() {
    println!("{}", store::cart::count());
    println!("{}", store::cart::describe());
}`, 'super reaches the parent module; tax is private to store but visible to its child cart.'),
      p('`pub(crate)` is the most useful visibility level in application code: visible anywhere in this crate, invisible to downstream users. A library usually exposes a small `pub` surface and keeps everything else `pub(crate)` or private. `use` creates a path alias in the current scope; it does not change visibility and it has no runtime cost.'),
      rust(String.raw`mod text {
    pub fn slug(input: &str) -> String {
        input.trim().to_lowercase().replace(' ', "-")
    }
}

use text::slug;

fn main() {
    println!("{}", slug("  Rust Mastery  "));
}`, 'use brings a path into scope so the call site can be short without making the module flat.'),
      p('A re-export is a deliberate facade: `pub use text::slug;` makes `slug` available at the parent path even though it is implemented in a child module. This lets you reorganise the inside of a crate without changing the outside. It is also how many crates present a tidy root API while keeping deep modules for internals.'),
      note('Under the hood: modules disappear', 'Modules, `use` statements, and most visibility checks exist only at compile time. They do not allocate, dispatch, or cost anything at runtime. Name resolution builds a path through the module tree; the compiler checks that every item on the path is visible from the current module. A `pub use` is an alias in that tree, not a copy of the function.', 'note'),
      quiz('What does pub(crate) expose?', ['Only the current function', 'The whole crate, but not downstream users', 'Only the parent module', 'Nothing outside the standard library'], 1, 'pub(crate) is visible anywhere in the crate and stays private to external crates.'),
      retrieval('What can a child module see that a sibling cannot, and why does that make privacy a refactoring tool?', 'A child module can see private items of its ancestors, because privacy is “visible in the declaring module and its descendants”. A sibling module cannot see another sibling’s private items. That means a parent can keep a helper private to its own subtree, change it freely, and still let its children use it, while unrelated modules cannot depend on the implementation detail.', 'Draw the module tree and ask which module “owns” the name.'),
      broken(String.raw`mod payments {
    fn charge() {}
}

fn main() {
    payments::charge();
}`, 'rustc: error[E0603]: function `charge` is private.'),
      p('The error names the item and points at its definition. The repair is a decision, not a mechanical fix: make `charge` public if it is genuinely part of the contract, add a public wrapper that enforces an invariant, or move the call inside the module. Reaching for `pub` to silence the error is how a crate loses its ability to change.'),
      note('From another language: files are not the module tree', 'JavaScript modules are files with exports; Python modules are files and packages; Ruby modules are mixins and namespaces. Rust lets you declare a whole tree inside one file or split it across files, and the tree is explicit: `mod foo;` looks for `foo.rs` or `foo/mod.rs`. Visibility is per item, and `pub use` lets the public API live at a different path from the implementation.', 'note'),
      drill([
        'Move `helper` into a nested `mod internal` and make `add_one` call it through the new path.',
        'Change `tax` to `pub(crate) mod tax` and explain what becomes legal outside `store`.',
        'Add `pub use cart::count;` to `store` and call `store::count()` from main.'
      ]),
      mission([
        '10 minutes: run the math example and make `helper` public, then private again; note the error.',
        '15 minutes: build a three-module tree for a small domain (parse, model, report) with one public entry point.',
        '15 minutes: answer the retrieval prompt from memory and complete the drill.',
        '25 minutes: solve the slug problem by putting the implementation in a module and exposing one function.',
        '15 minutes: write the public API of your module tree as a list of signatures, then mark what stays private.'
      ]),
      quiz('What is the difference between use and pub use?', ['use is faster at runtime', 'use brings a path into scope; pub use also re-exports it to other modules', 'pub use only works in main', 'There is no difference'], 1, 'pub use changes the public path; use only changes what the current scope can name.'),
      bookMap('chapters 7.1–7.4')
    ],
    checkpoint: checkpoint(
      'Define a module `math` with a public `add` function and print math::add(3, 4).',
      'mod math {\n    // Add a public add function.\n}\n// Print math::add(3, 4).',
      '7',
      ['The function must be marked `pub`.', 'Call it with the full path `math::add`.'],
      'mod math {\n    pub fn add(a: i32, b: i32) -> i32 {\n        a + b\n    }\n}\n\nprintln!("{}", math::add(3, 4));'
    ),
    problem: 'rsm-slugify'
  },
  {
    id: 'rsm-10-collections',
    title: 'Mission 10 · Collections: choose the shape of the answer',
    summary: 'Pick a Vec, String, HashMap, BTreeMap, or HashSet from the access pattern, not from habit, and handle UTF-8 without slicing a character in half.',
    level: 'beginner', minutes: 80, language: 'rust', tags: ['Rust', 'Vec', 'String', 'HashMap'],
    objectives: [
      'Grow a Vec and choose between indexing and get.',
      'Explain why a String cannot be indexed by an integer.',
      'Use the HashMap entry API and BTreeMap ordering deliberately.'
    ],
    sections: [
      p('A collection is a decision about how you will ask questions later. A `Vec` answers “what is at position i?” and preserves order. A `HashMap` answers “what is the value for this key?”. A `BTreeMap` answers the same question while keeping keys sorted. A `HashSet` answers “have I seen this?”. Choosing the shape after you know the queries is most of the design work.'),
      rust(String.raw`fn main() {
    let mut values = Vec::with_capacity(3);
    values.push(10);
    values.push(20);
    values.push(30);

    println!("len={}", values.len());
    println!("{:?}", values.get(1));
    println!("{:?}", values.get(9));

    for value in &values {
        print!("{value} ");
    }
    println!();
}`, 'get returns Option<&T>; indexing panics on a bad position, get lets you decide.'),
      p('A `Vec<T>` owns a contiguous heap buffer and tracks three numbers: a pointer, a length, and a capacity. When the length would exceed the capacity, the vector allocates a larger buffer, moves every element, and frees the old one. That move invalidates outstanding references, which is why the borrow checker will not let you hold `&values[0]` across a `push`.'),
      note('Under the hood: amortized growth and three words', 'A Vec is typically three machine words: pointer, length, capacity. Growth doubles the capacity in the common case, so a sequence of `push` calls costs O(1) amortized even though one call occasionally copies everything. `with_capacity` avoids the early reallocations when you know the final size. `shrink_to_fit` gives memory back, at the cost of a possible copy. None of this is visible in the type; it is the reason the type is cheap to move and expensive to grow.', 'note'),
      p('A `String` is a growable, UTF-8 encoded byte buffer. It is not a `Vec<char>` and it cannot be indexed by an integer, because a character may occupy one to four bytes. `len()` counts bytes; `chars().count()` counts Unicode scalar values. Slicing with a range is allowed only on character boundaries, and a bad boundary panics at runtime.'),
      rust(String.raw`fn main() {
    let mut text = String::from("Rust");
    text.push_str(" Mastery");

    println!("{}", text);
    println!("bytes={} chars={}", text.len(), text.chars().count());

    let first = text.chars().next().unwrap();
    println!("{first}");

    let word = &text[0..4];
    println!("{word}");
}`, 'Use chars() when the unit is a character; use a byte slice only when you know the boundary.'),
      p('For lookups, `HashMap<K, V>` gives average O(1) access and no ordering. `BTreeMap<K, V>` gives O(log n) access and sorted iteration, which is what you want for a report. `HashSet<T>` is a map with no values. `VecDeque<T>` is the queue when you need to push and pop at both ends.'),
      rust(String.raw`use std::collections::{BTreeMap, HashMap};

fn main() {
    let words = ["rust", "go", "rust", "ruby", "rust"];
    let mut counts = HashMap::new();
    for word in words {
        *counts.entry(word).or_insert(0) += 1;
    }
    println!("rust={}", counts["rust"]);

    let mut ordered = BTreeMap::new();
    for (word, count) in &counts {
        ordered.insert(word, count);
    }
    for (word, count) in &ordered {
        println!("{word}: {count}");
    }
}`, 'The entry API counts in one lookup; BTreeMap turns the same data into a stable report.'),
      p('The `entry` API is more than a convenience. `counts.entry(word).or_insert(0)` performs one lookup and returns a mutable slot, whether the key was present or not. The naive alternative, `if let Some(count) = counts.get_mut(word) { ... } else { counts.insert(...) }`, is two lookups and a branch that is easy to get wrong.'),
      quiz('Which collection is the natural fit for a report that must print keys in alphabetical order?', ['Vec, because it preserves insertion order', 'HashMap, because lookup is O(1)', 'BTreeMap, because iteration is sorted', 'HashSet, because duplicates are removed'], 2, 'BTreeMap keeps keys ordered, so iteration is deterministic and sorted.'),
      retrieval('Why does Rust refuse word[0] on a String, and what are the two correct questions to ask instead?', 'A `String` is UTF-8 bytes, so an integer index would name a byte, not a character, and a character can span several bytes. The two questions are: do I want a character (use `chars().nth(i)` or an iterator) or do I want a byte range (use `as_bytes()` and a valid boundary)? Slicing is allowed only when the range lands on character boundaries.', 'Think about what the number would mean if a character takes three bytes.'),
      broken(String.raw`fn main() {
    let word = String::from("rust");
    let first = word[0];
    println!("{}", first);
}`, 'rustc: error[E0277]: the type `str` cannot be indexed by `{integer}`.'),
      p('The error points at the real rule: string indices are ranges of `usize` that must land on character boundaries. Even `&word[0..2]` can panic if the second byte is inside a multi-byte character. Use `chars()` for characters, `bytes()` for bytes, and `get(..)` when a range might be invalid and you want an Option instead of a panic.'),
      note('From another language: arrays are not all the same', 'JavaScript arrays are objects with numeric keys and can be sparse; Python lists and dicts are separate types; Ruby has Array and Hash; Go has slices and maps. A Rust `Vec` is a contiguous, bounds-checked buffer with an explicit length, and a `String` is always valid UTF-8. There is no negative indexing and no implicit conversion from a character to a byte offset. The extra friction is the price of not having a whole class of encoding and out-of-bounds bugs.', 'note'),
      drill([
        'Replace `values.get(1)` with `values[1]`, then with `values[99]`, and explain the difference in failure mode.',
        'Count the characters and bytes of a word containing é, then slice only at a valid boundary.',
        'Build a BTreeMap report of word counts and print it without sorting the map.'
      ]),
      mission([
        '10 minutes: run the Vec and String examples; add a value that forces a reallocation and print len only.',
        '15 minutes: write a function that returns the character at an index as Option<char>, with no panic.',
        '15 minutes: answer the retrieval prompt from memory and complete the drill.',
        '25 minutes: solve the top-k frequent words problem with a HashMap and deterministic tie-breaking.',
        '15 minutes: write down which collection you would choose for a queue, a set, a sorted report, and an index-addressed list, and why.'
      ]),
      quiz('What happens when you index a Vec at an out-of-range position?', ['It returns None', 'It panics', 'It wraps to the start', 'It grows the vector'], 1, 'The Index trait panics on an invalid position; get returns Option instead.'),
      bookMap('chapters 8.1–8.3')
    ],
    checkpoint: checkpoint(
      'Count the words ["rust", "go", "rust"] in a HashMap and print rust=2.',
      'use std::collections::HashMap;\nlet words = ["rust", "go", "rust"];\n// Count the words and print rust=<count>.',
      'rust=2',
      ['Use `entry(word).or_insert(0)`.', 'Increment through the mutable reference with `*`.'],
      'use std::collections::HashMap;\nlet words = ["rust", "go", "rust"];\nlet mut counts = HashMap::new();\nfor word in words {\n    *counts.entry(word).or_insert(0) += 1;\n}\nprintln!("rust={}", counts["rust"]);'
    ),
    problem: 'rsm-top-k'
  }
];
