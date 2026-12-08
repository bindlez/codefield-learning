import {
  p, rust, broken, note, quiz, retrieval, drill, mission, bookMap, checkpoint, lab
} from './shared.js';

export const tutorials = [
  {
    id: 'rsd-21-macros',
    title: 'Seminar 21 · Macros generate code, not magic',
    summary: 'Read macro_rules as a syntax-directed code generator, use fragments and repetition with confidence, and know when a function or generic is the better tool.',
    level: 'advanced',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Macros', 'macro_rules', 'Hygiene', 'Metaprogramming'],
    objectives: [
      'Explain when a macro expands and why it sees syntax rather than runtime values.',
      'Write macro_rules patterns with expression fragments, repetition, and recursion.',
      'Use hygiene and fragment specifiers to avoid accidental capture.',
      'Decide between a macro, a generic function, and a trait when all three could work.'
    ],
    sections: [
      p("A macro is a program that runs earlier than the program you think you are writing. It receives tokens, matches them against patterns, and produces new tokens that the compiler then type-checks. That timing is the whole story: a macro can accept syntax that a function cannot, generate repeated code without a loop, and create new items. It cannot inspect a runtime value, and it cannot make an invalid program valid."),
      p("`macro_rules!` is the declarative form. Each rule has a pattern on the left and a transcription on the right. The pattern is matched against the call site, and the transcription is inserted in place of the call. `$name:expr` captures one expression; `$name:ident` captures one identifier; `$name:ty` captures a type; `$name:tt` captures one token tree. The fragment matters because it decides how much syntax the macro swallows and how the captured piece may be used later."),
      rust(String.raw`macro_rules! make_pair {
    ($left:expr, $right:expr) => {
        ($left, $right)
    };
}

fn main() {
    let pair = make_pair!(3 + 4, 5 * 6);
    println!("{} {}", pair.0, pair.1);
}`, "The macro does not evaluate 3 + 4. It captures the expression, then places it inside a tuple; evaluation happens in the generated code."),
      p("Repetition is where macros start to earn their keep. `$( ... ),*` means repeat the enclosed pattern zero or more times, separated by commas. The same syntax on the transcription side repeats the body for every captured element. A recursive macro can process one item and delegate the rest, which is how many small macros avoid writing a rule for every possible arity."),
      rust(String.raw`macro_rules! sum_all {
    () => { 0 };
    ($head:expr $(, $tail:expr)*) => {
        $head + sum_all!($($tail),*)
    };
}

fn main() {
    let total = sum_all!(1, 2, 3, 4);
    println!("{}", total);
}`, "The first rule is the base case. The second consumes one expression and recursively expands the rest; the repetition syntax keeps the generated expression balanced."),
      p("A macro is not a textual find-and-replace. The compiler tracks the syntax context of every identifier, which is macro hygiene. An identifier introduced inside the macro is distinct from an identifier with the same spelling at the call site, so a local named `value` cannot accidentally capture the macro's internal `value`."),
      rust(String.raw`macro_rules! double {
    ($value:expr) => {{
        let result = $value * 2;
        result
    }};
}

fn main() {
    let result = 100;
    let doubled = double!(21);
    println!("{} {}", result, doubled);
}`, "The macro's `result` and the caller's `result` are different bindings. Hygiene prevents the expansion from silently changing the caller's variable."),
      broken(String.raw`macro_rules! one {
    ($value:expr) => { $value };
}

fn main() {
    let value = one!(1, 2);
    println!("{}", value);
}`, "The macro accepts exactly one expression, but the call supplies two. The diagnostic is a macro matching error (`no rules expected the token ','`), not a type error, because expansion fails before type checking begins."),
      note("Under the hood: expansion is a compiler phase", "Macro expansion happens before name resolution and type checking. The compiler parses the invocation, matches rules in order, substitutes captured fragments, and then parses the result as ordinary Rust. `cargo expand` (or `rustc -Zunpretty=expanded` on nightly) shows the generated code. A macro can therefore generate items, impls, and even other macros; it cannot inspect a value that only exists at runtime. Expansion errors are reported at the invocation site, which is why macro diagnostics can feel disconnected from the code you wrote.", "note"),
      p("Use a macro when the problem is syntactic. Repeating a field list across a struct and an impl, building a domain-specific literal, or accepting a variable number of typed arguments are macro-shaped problems. Use a generic function when the problem is about types and the body is ordinary code. Use a trait when the behavior must be implemented by many types. A macro that could have been a function is usually a liability: it is harder to debug, harder for an IDE to analyze, and it can produce worse error messages."),
      p("The ecosystem has two macro families. Declarative `macro_rules!` macros live in your crate and are ideal for small syntax conveniences. Procedural macros are separate crates that receive a token stream and return a token stream; they power `#[derive(...)]`, attribute macros, and function-like macros that need to inspect or generate complex code. Procedural macros are powerful, but they add a compile-time dependency and a second crate to maintain. Start declarative, and move to procedural only when the syntax cannot be expressed with pattern matching."),
      note("From another language: macros are not preprocessor text", "C and C++ macros are token substitution with textual hazards; a macro parameter can be evaluated twice or captured by a name. Rust macros are parsed token trees with hygiene and explicit fragment types. Lisp macros are closer in spirit because they receive code as data, but Rust's macro system is deliberately restricted so that type checking still happens after expansion. Python decorators and Ruby metaprogramming change objects or classes at runtime; Rust macros change the program before it exists.", "note"),
      quiz("When does a macro_rules macro run?", ["At runtime, when the generated function is called", "During compilation, before type checking", "When the crate is linked", "Only in debug builds"], 1, "Expansion is a compile-time phase that produces tokens for the ordinary parser and type checker."),
      quiz("Which fragment should capture a single expression such as `3 + 4`?", ["$value:ident", "$value:tt", "$value:expr", "$value:item"], 2, "The expr fragment captures a complete expression and allows it to be used where an expression is expected."),
      quiz("Why is a generic function often better than a macro for repeated behavior?", ["Generics run faster in every case", "Generics are type-checked, documented, and produce clearer errors", "Macros cannot call functions", "Macros are deprecated"], 1, "A generic function participates in type checking and tooling; a macro only generates syntax and can fail in less obvious ways."),
      retrieval("Explain the difference between a macro, a generic function, and a trait, and give one problem that genuinely needs a macro.", "A macro transforms syntax before type checking and can accept forms a function cannot, such as a variable number of arguments or a new item declaration. A generic function is ordinary type-checked code parameterized over types, and a trait names behavior implemented by types. A macro is justified when the input is syntax itself, such as a `vec!`-style literal or a derive that generates an impl; if the input is a value and the output is a value, a function is usually clearer."),
      drill([
        "Add a `make_triple!` macro that captures three expressions and returns a tuple.",
        "Change `sum_all!` to use `;` as the separator instead of `,`, then update the call site.",
        "Rewrite `double!` as a generic function and compare the call-site syntax and the diagnostic when you pass a string."
      ]),
      lab(
        "Book Lab · A macro with a fragment",
        "Define `square!` so that `square!(5)` expands to `5 * 5`, then print the result. The answer is 25.",
        "// Define square!, then print square!(5).\n",
        "25",
        ["Use `($value:expr) => { $value * $value };`.", "A macro invocation needs the exclamation mark."],
        "macro_rules! square {\n    ($value:expr) => {\n        $value * $value\n    };\n}\n\nprintln!(\"{}\", square!(5));",
        "The macro captures a syntax fragment and expands it in place. Hygiene keeps the expansion from capturing names at the call site, and the fragment type decides how much syntax is accepted."
      ),
      mission([
        "Minutes 0-15: type both macro examples, run them, then use `cargo expand` or a small test to inspect the generated code.",
        "Minutes 15-35: write `sum_all!` from memory, add a base case, and test the empty invocation.",
        "Minutes 35-55: deliberately break a macro call and read the expansion error; then complete the Book Lab.",
        "Minutes 55-80: solve the macro assertion problem without using `assert!` inside the public function; write the macro first.",
        "Minutes 80-110: answer the retrieval prompt, then write a short decision rule for macro versus function. Apply it to two helpers in your own code."
      ]),
      bookMap("chapter 19.5, the macros section of the advanced features chapter", "The Book introduces declarative macros and procedural macros; this seminar adds the expansion model and a decision procedure.")
    ],
    checkpoint: checkpoint(
      "Define `max!` as a macro that takes two expressions and evaluates to the larger one, then print max!(3, 7).",
      "// Define max!, then print max!(3, 7).\n",
      "7",
      ["Use `$left:expr` and `$right:expr`.", "An if expression can produce the value: `if $left > $right { $left } else { $right }`."],
      "macro_rules! max {\n    ($left:expr, $right:expr) => {\n        if $left > $right { $left } else { $right }\n    };\n}\n\nprintln!(\"{}\", max!(3, 7));"
    ),
    problem: 'rsd-21-macro-assert'
  },
  {
    id: 'rsd-22-advanced-traits',
    title: 'Seminar 22 · Advanced traits are API contracts',
    summary: 'Use associated types, GATs, operator traits, sealed traits, and dispatch deliberately, so generic code stays expressive without becoming unreadable.',
    level: 'advanced',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Traits', 'GATs', 'Operators', 'Dispatch'],
    objectives: [
      'Choose between an associated type and a generic parameter at the trait boundary.',
      'Use a generic associated type to express a borrow tied to the receiver.',
      'Implement an operator trait without hiding a non-obvious contract.',
      'Recognise object safety and use static or dynamic dispatch on purpose.'
    ],
    sections: [
      p("A basic trait answers one question: what can this type do? An advanced trait answers a harder one: what does the caller need to know about the result? Associated types, generic associated types, associated constants, operator traits, and sealed traits are all ways of putting more of that answer into the signature. The payoff is a contract the compiler can check; the cost is a more demanding public API."),
      p("Start with an associated type when a trait has exactly one natural output for each implementation. `Iterator::Item` is the canonical example: a `Vec<i32>` iterator yields `i32`, not some arbitrary type chosen by the caller. A generic parameter would force every use site to name that output even when it is obvious, and it would allow multiple implementations for one type."),
      rust(String.raw`trait First {
    type Item;
    fn first(&self) -> Option<&Self::Item>;
}

impl First for Vec<i32> {
    type Item = i32;

    fn first(&self) -> Option<&i32> {
        self.as_slice().first()
    }
}

fn main() {
    let values = vec![10, 20, 30];
    println!("{:?}", values.first());
}`, "The associated type says every Vec<i32> has one First::Item. The method can then return a reference without a type parameter at every call site."),
      p("A generic associated type, or GAT, lets the associated type itself be parameterized by a lifetime. That is how a lending iterator can return a borrow tied to the receiver: the value exists only as long as the call borrows from `self`. GATs are the right tool for traits that produce references, not for traits that merely produce owned values."),
      rust(String.raw`trait Lender {
    type Item<'a> where Self: 'a;
    fn lend<'a>(&'a self) -> Self::Item<'a>;
}

struct Words(Vec<String>);

impl Lender for Words {
    type Item<'a> = &'a str;

    fn lend<'a>(&'a self) -> &'a str {
        self.0[0].as_str()
    }
}

fn main() {
    let words = Words(vec![String::from("borrow")]);
    println!("{}", words.lend());
}`, "The lifetime on Item says the returned &str cannot outlive the borrow of Words. That is the relationship a plain associated type cannot express."),
      p("Operator traits are ordinary traits with special syntax. Implementing `Add` for a type lets `a + b` call `add`; implementing `Index` lets `values[i]` call `index`. These are not decoration. `+` should behave like addition: if it opens a network connection or mutates global state, the operator is lying. Implement operators for local semantic types, not as a shortcut for every method with two arguments."),
      rust(String.raw`use std::ops::Add;

#[derive(Debug, Copy, Clone)]
struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;

    fn add(self, other: Point) -> Point {
        Point {
            x: self.x + other.x,
            y: self.y + other.y,
        }
    }
}

fn main() {
    let sum = Point { x: 2, y: 3 } + Point { x: 4, y: 5 };
    println!("{} {}", sum.x, sum.y);
}`, "The Output associated type names what + returns. Taking self by value is a deliberate choice; a type that is cheap to copy can add without borrowing."),
      p("A sealed trait is a public trait that downstream crates cannot implement. The pattern is a private supertrait: `pub trait Close: private::Sealed`. Callers can use the trait as a bound, but only your crate can add implementations. That gives you the freedom to add variants or methods later without breaking downstream implementations. Use it when the set of implementors is part of your design, not when you merely want to discourage imitation."),
      p("Object safety decides whether a trait can be used behind `dyn Trait`. A trait is object-safe when its methods do not return `Self`, do not have generic parameters, and do not require `Self: Sized` in a way that prevents a vtable. `Clone` is the classic counterexample: it returns `Self`, so `dyn Clone` is not a legal type. When you need cloning through a trait object, write a `clone_box` method that returns `Box<dyn Trait>` and implement it for each concrete type."),
      broken(String.raw`fn duplicate(value: &dyn Clone) -> Box<dyn Clone> {
    Box::new(value.clone())
}

fn main() {
    let value = String::from("rust");
    let copy = duplicate(&value);
    println!("{}", copy.len());
}`, "error[E0038]: the trait `Clone` cannot be made into an object. Clone::clone returns Self, so a vtable cannot know the concrete return type. The help suggests using a Sized bound or a different design."),
      note("Under the hood: vtables versus monomorphization", "A generic function is monomorphized: the compiler generates a specialized copy for each concrete type, so calls are direct and can inline. A `dyn Trait` value is a fat pointer: one pointer to the data and one to a vtable of function pointers. The call is indirect, and the concrete type is erased. Static dispatch favors speed and inlining; dynamic dispatch favors binary size and runtime extensibility. Neither is automatically better; the boundary should be chosen from the extension point the program actually needs.", "note"),
      p("Dispatch is an API decision, not an optimization afterthought. `impl Trait` in argument position accepts any one concrete type and monomorphizes; `&dyn Trait` accepts different concrete types at runtime. Returning `impl Trait` hides the concrete type and promises only the trait. Returning `Box<dyn Trait>` erases it and lets the caller store values of different types together. Choose based on whether the set of types is known at compile time and whether the caller needs to name it."),
      note("Design review: associated type or generic parameter?", "Use an associated type when each implementation has exactly one natural output: Iterator::Item, Add::Output, First::Item. Use a generic parameter when the caller legitimately chooses the output type or when one type needs multiple implementations: `From<T>` can be implemented for many T on the same target. If a caller would have to write a turbofish at every use site to disambiguate, the parameter probably wants to be an associated type.", "note"),
      quiz("What does an associated type express that a generic parameter often cannot?", ["A runtime value", "Exactly one natural output per implementation", "A heap allocation", "A lifetime that outlives the program"], 1, "The associated type is part of the implementation; callers do not choose it independently for each call."),
      quiz("Why is Clone not object-safe?", ["It has no methods", "clone returns Self, so a vtable cannot know the concrete return type", "It requires Copy", "It is not in the standard library"], 1, "Object safety requires a fixed return type; Self is erased behind dyn Trait."),
      quiz("What is the main runtime cost of dyn Trait compared with a generic bound?", ["A garbage collector pause", "An indirect call through a vtable", "A heap allocation for every method call", "A thread spawn"], 1, "The vtable call is indirect and prevents some inlining; the data itself does not necessarily allocate."),
      retrieval("Explain the difference between an associated type and a generic parameter on a trait, and say which one you would use for a trait that converts a value into a caller-chosen type.", "An associated type is chosen by the implementation and is the same for every use of that implementation; a generic parameter is chosen at the use site and allows multiple implementations with different type arguments. A conversion into a caller-chosen type is generic, which is why `From<T>` is parameterized by T. An iterator's item is associated because each iterator has one natural item type.", "Ask who chooses the type: the implementation or the caller."),
      drill([
        "Add a second implementation of First for `[String; 2]` and notice that the associated type changes with the implementation.",
        "Implement `Index<usize>` for a small Pair struct and print the second element with `pair[1]`.",
        "Make a trait with a generic method and try to store it in a Box<dyn Trait>; read the object-safety error and explain it."
      ]),
      lab(
        "Book Lab · Operator traits are contracts",
        "Implement Add for Point so that adding (2, 3) and (4, 5) prints 6 8.",
        "use std::ops::Add;\n\n#[derive(Debug, Copy, Clone)]\nstruct Point { x: i32, y: i32 }\n// Implement Add for Point, then print the sum of (2, 3) and (4, 5).\n",
        "6 8",
        ["Set `type Output = Point`.", "Take self and other by value and return a new Point."],
        "use std::ops::Add;\n\n#[derive(Debug, Copy, Clone)]\nstruct Point { x: i32, y: i32 }\n\nimpl Add for Point {\n    type Output = Point;\n    fn add(self, other: Point) -> Point {\n        Point { x: self.x + other.x, y: self.y + other.y }\n    }\n}\n\nlet sum = Point { x: 2, y: 3 } + Point { x: 4, y: 5 };\nprintln!(\"{} {}\", sum.x, sum.y);",
        "Operator traits are ordinary traits that the language gives special syntax. The Output associated type is the contract; if + returns something surprising, the operator is the wrong tool."
      ),
      mission([
        "Minutes 0-15: run the First and Lender examples, then add a method that returns a borrowed item from a struct.",
        "Minutes 15-35: implement Add for a local Point and Index for a local Pair; predict the call syntax before compiling.",
        "Minutes 35-55: reproduce the dyn Clone error, then replace it with a clone_box method and a Box<dyn Shape> collection.",
        "Minutes 55-85: solve the matrix-ops problem using an Add impl; test mismatched dimensions before deciding whether to reject or pad.",
        "Minutes 85-120: answer the retrieval prompt, then write a table comparing associated types, generic parameters, impl Trait, and dyn Trait for your own API."
      ]),
      bookMap("chapter 19.2 and 19.3, advanced traits and advanced types", "The Book covers associated types, operator overloading, and object safety; this seminar adds GATs and a dispatch decision table.")
    ],
    checkpoint: checkpoint(
      "Implement Index<usize> for Pair { left: 10, right: 20 } and print pair[1].",
      "use std::ops::Index;\nstruct Pair { left: i32, right: i32 }\n// Implement Index<usize>, then print pair[1].\n",
      "20",
      ["Set `type Output = i32`.", "The index method returns a reference: match 0 to &self.left and everything else to &self.right."],
      "use std::ops::Index;\nstruct Pair { left: i32, right: i32 }\n\nimpl Index<usize> for Pair {\n    type Output = i32;\n    fn index(&self, index: usize) -> &i32 {\n        if index == 0 { &self.left } else { &self.right }\n    }\n}\n\nlet pair = Pair { left: 10, right: 20 };\nprintln!(\"{}\", pair[1]);"
    ),
    problem: 'rsd-22-matrix-ops'
  },
  {
    id: 'rsd-23-api-design',
    title: 'Seminar 23 · Make illegal states unrepresentable',
    summary: 'Design types that carry their invariants: newtypes, phantom data, typestate builders, enums over booleans, and errors that tell the caller what to do.',
    level: 'advanced',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'API design', 'Newtypes', 'Typestate', 'PhantomData'],
    objectives: [
      'Use a newtype to give a primitive a domain meaning and a checked constructor.',
      'Express a protocol as typestate so invalid call orders do not compile.',
      'Choose an enum over a pair of booleans and a typed error over a string.',
      'Keep a public API semver-friendly by hiding representation details.'
    ],
    sections: [
      p("Every public type is a promise about which values can exist. A `String` named `email` promises nothing; an `Email` with a private field and a `parse` constructor can promise that every value contains an `@` and a non-empty domain. The compiler cannot enforce a comment, but it can enforce a constructor. Designing with types means moving invariants out of documentation and into the only place a caller cannot bypass."),
      p("A newtype is a single-field wrapper that gives a primitive a new identity. It costs nothing at runtime in the common case, prevents accidental mixing of values with the same representation, and gives you one place to validate. The field should usually be private, with a constructor that returns `Result` or `Option`; a public tuple field is an invitation to bypass the check."),
      rust(String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
struct Meters(f64);

#[derive(Debug, Clone, Copy, PartialEq)]
struct Seconds(f64);

fn speed(distance: Meters, time: Seconds) -> f64 {
    distance.0 / time.0
}

fn main() {
    let distance = Meters(100.0);
    let time = Seconds(9.58);
    println!("{:.2}", speed(distance, time));
}`, "Meters and Seconds have the same representation, but the compiler will not let you pass one where the other is expected. The names document the unit at every call site."),
      p("A typestate builder encodes a protocol in the type parameter. `Builder<NoHost>` has no `build` method; calling `.host(...)` returns `Builder<HasHost>`, which does. The invalid call order is not a runtime error and not a documentation warning; it is a method that does not exist. This is useful for request builders, state machines, and APIs where a missing step would be a serious bug."),
      rust(String.raw`use std::marker::PhantomData;

struct NoHost;
struct HasHost;

struct RequestBuilder<State> {
    host: Option<String>,
    path: String,
    state: PhantomData<State>,
}

impl RequestBuilder<NoHost> {
    fn new(path: &str) -> Self {
        Self { host: None, path: path.to_string(), state: PhantomData }
    }

    fn host(self, host: &str) -> RequestBuilder<HasHost> {
        RequestBuilder {
            host: Some(host.to_string()),
            path: self.path,
            state: PhantomData,
        }
    }
}

impl RequestBuilder<HasHost> {
    fn build(self) -> String {
        format!("{}{}", self.host.unwrap_or_default(), self.path)
    }
}

fn main() {
    let request = RequestBuilder::new("/v1/health").host("https://api.example").build();
    println!("{}", request);
}`, "PhantomData carries the state at the type level without storing a value. The only way to obtain a HasHost builder is to call host, so build cannot be reached too early."),
      p("A phantom type parameter is a type-level marker that does not own data. It is zero-sized, but it changes the type and therefore the methods available. Use it when the state matters to the API but has no runtime representation: units, permissions, protocol phases, or ownership markers. Do not use it to encode a value that can change at runtime; a normal field is clearer."),
      broken(String.raw`use std::marker::PhantomData;

struct NoHost;
struct Builder<State> { state: PhantomData<State> }

impl Builder<NoHost> {
    fn new() -> Self { Self { state: PhantomData } }
}

fn main() {
    let builder = Builder::new();
    let request = builder.build();
    println!("{}", request);
}`, "error[E0599]: no method named `build` found for struct `Builder<NoHost>`. The method exists only on the HasHost state, so the protocol violation is a compile error rather than a runtime check."),
      p("Prefer an enum to a set of booleans when the combinations are not independent. `{ loading: bool, error: bool, data: Option<T> }` permits the impossible state `loading && error && data.is_some()`. `enum State<T> { Loading, Ready(T), Failed(String) }` permits exactly one. The enum also forces every consumer to handle every case, which is how a new state becomes a compile-time checklist instead of a production surprise."),
      p("Errors are part of the API. A `Result<T, String>` tells the caller that something failed but not what they can do about it. A typed error with variants for validation, not-found, and conflict lets the caller match and recover, while `Display` gives the human message. If the caller should never branch on the reason, an opaque error type is honest; if they should, expose the variants. Do not make every error public just because it exists."),
      note("Under the hood: zero-sized markers and niche layout", "`PhantomData<T>` is a zero-sized type; it changes variance and drop-check behaviour but occupies no bytes. A newtype over `u64` usually has the same size and alignment as `u64`, and the compiler can optimize it away entirely. `Option<NonZeroU64>` is the same size as `u64` because zero is an unused niche. These are layout facts, not guarantees you should depend on unless the standard library documents them; measure with `size_of` when it matters.", "note"),
      note("Design review: semver is a type-level promise", "Adding a variant to a public enum is a breaking change for exhaustive matches; adding a method to a public trait is breaking for downstream implementors; changing a private field is not breaking at all. That asymmetry is why newtypes and sealed traits matter. Keep representation private, expose constructors with validation, and treat every public enum as a commitment about future variants.", "note"),
      quiz("What does a newtype primarily add over the wrapped primitive?", ["A heap allocation", "A distinct type with one place to enforce an invariant", "Faster arithmetic", "Automatic serialization"], 1, "The wrapper gives the value a domain identity and a constructor boundary; the representation may be identical."),
      quiz("Why does Builder<NoHost> fail to compile when you call build?", ["build panics at runtime", "The method is implemented only for Builder<HasHost>", "PhantomData is private", "Rust cannot infer the state"], 1, "Typestate moves the protocol into method availability, so an invalid order has no method to call."),
      quiz("Why is an enum usually better than three independent booleans for a request state?", ["It uses less memory in every case", "It makes invalid combinations unrepresentable", "It avoids pattern matching", "It allows inheritance"], 1, "A sum type has exactly one variant, while independent booleans can express combinations that make no sense."),
      retrieval("Explain how a private-field newtype and a typestate builder each prevent an invalid state, and give one API where each is appropriate.", "A newtype with a private field forces every caller through a constructor that validates the value, so an invalid Email or Meters cannot be constructed outside the module. A typestate builder makes methods available only after the required steps, so an incomplete request cannot call build. Use a newtype for a validated scalar; use typestate for a multi-step protocol with an order."),
      drill([
        "Add a checked `Email::parse` that rejects strings without an @ and a non-empty domain; test three invalid inputs.",
        "Add a `path` setter to the typestate builder before host and make the invalid order fail to compile.",
        "Replace a pair of booleans in a small struct with an enum and rewrite every use site."
      ]),
      lab(
        "Book Lab · A unit that cannot be confused",
        "Define Celsius and Fahrenheit newtypes. Convert 100 degrees Celsius to Fahrenheit and print 212.",
        "#[derive(Debug, Clone, Copy)]\nstruct Celsius(f64);\n#[derive(Debug, Clone, Copy)]\nstruct Fahrenheit(f64);\n// Convert 100 C to F and print the result.\n",
        "212",
        ["F = C * 9 / 5 + 32.", "Construct Fahrenheit with the computed value."],
        "#[derive(Debug, Clone, Copy)]\nstruct Celsius(f64);\n#[derive(Debug, Clone, Copy)]\nstruct Fahrenheit(f64);\n\nlet celsius = Celsius(100.0);\nlet fahrenheit = Fahrenheit(celsius.0 * 9.0 / 5.0 + 32.0);\nprintln!(\"{}\", fahrenheit.0);",
        "The newtypes make the conversion direction explicit. A function taking Fahrenheit cannot accidentally receive a Celsius value, even though both wrap an f64."
      ),
      mission([
        "Minutes 0-15: implement the newtypes and typestate builder, then remove the host call and read the compile error.",
        "Minutes 15-35: add a checked constructor for a domain value and test empty, malformed, and valid input.",
        "Minutes 35-55: replace a boolean state pair in a small program with an enum; count how many match arms the compiler demands.",
        "Minutes 55-85: solve the build-request problem with a typestate builder and validate the host and path before returning.",
        "Minutes 85-110: answer the retrieval prompt, then write the public API of a module as signatures and mark every invariant a caller could violate."
      ]),
      bookMap("chapters 5, 6, 10, and 17, read as a design sequence", "The Book teaches structs, enums, generics, and trait objects separately; this seminar combines them into an API-design method.")
    ],
    checkpoint: checkpoint(
      "Define a private-field UserId(u32) newtype with a `new` constructor and a `value` method, then print UserId::new(7).value().",
      "// Define UserId, then print the value for 7.\n",
      "7",
      ["Keep the field private.", "The constructor can be a const fn or a normal associated function."],
      "struct UserId(u32);\n\nimpl UserId {\n    fn new(value: u32) -> Self { Self(value) }\n    fn value(&self) -> u32 { self.0 }\n}\n\nprintln!(\"{}\", UserId::new(7).value());"
    ),
    problem: 'rsd-23-typestate-builder'
  },
  {
    id: 'rsd-24-performance',
    title: 'Seminar 24 · Performance is a measurement, not a vibe',
    summary: 'Profile before optimizing, reason about allocations and cache locality, and use iterators and release settings without trading clarity for imaginary speed.',
    level: 'advanced',
    minutes: 110,
    language: 'rust',
    tags: ['Rust', 'Performance', 'Allocation', 'Iterators', 'Benchmarking'],
    objectives: [
      'Measure a baseline before changing code, and separate compile-time from runtime costs.',
      'Reduce allocations with capacity planning, borrowing, and in-place algorithms.',
      'Explain how layout and access order affect cache behaviour.',
      'Recognise when an iterator is clearer and at least as fast as a manual loop.'
    ],
    sections: [
      p("Performance work starts with a question, not a rewrite. The question is: which operation is too slow for the user, on which input, and how do I know? A benchmark without a baseline is a number without a meaning. A profile without a workload is a story about the compiler. Measure the current program on a representative input, write the number down, make one change, and measure again. If the change does not move the number, revert it."),
      p("The first cost to examine is allocation. Every `String::from`, `to_string`, `Vec::new` that grows, and `Box::new` may call the allocator. Allocation is not slow in isolation, but it is a function call into shared state, it can move data, and it fragments the heap. Borrowing a `&str` instead of cloning a `String`, reserving capacity before a known number of pushes, and reusing a buffer across iterations often remove more time than a clever algorithm."),
      rust(String.raw`fn main() {
    let mut values = Vec::with_capacity(5);
    for number in 1..=5 {
        values.push(number);
    }
    println!("len={} capacity={}", values.len(), values.capacity());
}`, "with_capacity reserves storage for five elements before the loop. The vector does not reallocate as it grows to that size."),
      p("The second cost is memory layout. A `Vec<Point>` stores every Point contiguously, so iterating it reads sequential cache lines. A `Vec<Box<Point>>` stores pointers contiguously but the points themselves wherever the allocator put them; every access is an extra indirection and a likely cache miss. The same data can be fast or slow depending on whether it is hot and contiguous. Do not chase this before measuring, but do notice when a hot loop walks a graph of pointers instead of a slice."),
      rust(String.raw`fn main() {
    let mut values = vec![5, 1, 4, 2, 3];
    values.sort_unstable();
    let total: i32 = values.iter().sum();
    println!("{:?} {}", values, total);
}`, "sort_unstable does not preserve equal elements, which is often the right trade when order among equal keys is irrelevant. A slice iterator is contiguous and bounds-check-free in the loop."),
      p("Iterators are not a slower abstraction in Rust. Adapters such as `map` and `filter` are lazy, and the compiler typically fuses the chain into one loop with no intermediate collection. A manual index loop can be equally fast, but it often includes a bounds check the iterator can prove unnecessary. Write the clearer version first; inspect the assembly or benchmark only when the hot path matters."),
      p("Bounds checks are another measurable cost. Indexing a slice checks `index < len` on every access; iterating with `for value in &values` carries the length once and removes the per-element check. `get_unchecked` removes the check but moves the proof into an unsafe block, which is rarely worth it. The compiler often eliminates checks it can prove redundant, so do not replace clear indexing with unsafe code on the assumption that the check is the bottleneck."),
      broken(String.raw`fn main() {
    let mut values = vec![1, 2, 3];
    let first = &values[0];
    values.push(4);
    println!("{}", first);
}`, "error[E0502]: cannot borrow `values` as mutable because it is also borrowed as immutable. The push may reallocate, invalidating the reference. This is both a correctness rule and a performance fact: growing a vector moves its elements."),
      note("Under the hood: profiles and code generation", "The debug profile compiles fast, keeps overflow checks, and disables most optimization. The release profile enables optimization, disables debug assertions and overflow checks by default, and may inline across functions. `lto = \"thin\"` or `\"fat\"` can improve cross-crate inlining at the cost of build time. `codegen-units = 1` gives the optimizer a larger view and can improve runtime at the cost of parallelism. `panic = \"abort\"` removes unwinding machinery but changes behaviour. Every one of these is a trade, not a free win.", "note"),
      p("A benchmark needs a stable workload and a way to prevent the optimizer from deleting the work. In a small program, `std::hint::black_box` hides a value from the optimizer. In a real project, use a benchmarking crate such as Criterion, which warms up, runs many samples, and reports a distribution rather than one number. Measure in release mode, pin the CPU if you need stable numbers, and separate setup from the measured loop."),
      rust(String.raw`use std::hint::black_box;
use std::time::Instant;

fn main() {
    let values: Vec<i32> = (1..=1000).collect();
    let start = Instant::now();
    let mut total = 0;
    for _ in 0..1000 {
        total += black_box(&values).iter().sum::<i32>();
    }
    let elapsed = start.elapsed();
    println!("total={} elapsed_ms={}", total, elapsed.as_millis());
}`, "black_box prevents the optimizer from proving the loop has no observable effect. The elapsed time is illustrative, not a benchmark; use warmups and many samples for a real measurement."),
      note("From another language: no JIT, no garbage collector", "Rust compiles ahead of time to native code. There is no JIT warmup and no garbage collector pause, but there is also no runtime profile feedback to guide optimization. The optimizer sees one crate at a time unless you enable LTO. In JavaScript or Java, the runtime can optimize a hot loop after observing it; in Rust, the release build decides once. That makes benchmark methodology and profile-guided optimization more valuable, not less.", "note"),
      quiz("What is the first step of a performance investigation?", ["Rewrite the hot loop with unsafe", "Measure a baseline on a representative workload", "Enable every release flag", "Replace all Vecs with arrays"], 1, "Without a baseline and a workload, you cannot tell whether a change helped or hurt."),
      quiz("Why can a slice iterator be faster than manual indexing?", ["It uses the heap", "It carries the length once and can eliminate repeated bounds checks", "It bypasses the type system", "It runs on another thread"], 1, "The iterator has the slice length and can prove accesses are in bounds; indexing may check each time."),
      quiz("What does Vec::with_capacity change?", ["The element type", "The number of allocations needed before the vector grows beyond that capacity", "The length", "The drop order"], 1, "It reserves storage up front; the length remains zero until elements are pushed."),
      retrieval("Describe a measurement-first performance loop for a Rust function that processes a large Vec. Include the baseline, one likely allocation fix, and how you would verify the change.", "Measure the current function on a representative input in release mode, recording time and allocations. Reserve capacity or borrow slices to remove avoidable allocations, then rerun the same workload and compare. Keep the change only if the number improves without hurting clarity or correctness; profile again to find the next bottleneck rather than stacking speculative optimizations."),
      drill([
        "Run the capacity example and print the capacity before and after each push; explain every growth.",
        "Replace a `Vec<String>` built from borrowed words with a `Vec<&str>` and measure both in release mode.",
        "Sort a large vector with sort and sort_unstable, time both, and explain when the stability difference matters."
      ]),
      lab(
        "Book Lab · Deduplicate in place",
        "Remove adjacent duplicates from the sorted vector [1, 1, 2, 2, 3] in place, then print the resulting length. The answer is 3.",
        "let mut values = vec![1, 1, 2, 2, 3];\n// Deduplicate in place, then print the new length.\n",
        "3",
        ["Use a write index that starts at 1.", "Compare each value with the last kept value, then truncate."],
        "let mut values = vec![1, 1, 2, 2, 3];\nif !values.is_empty() {\n    let mut write = 1;\n    for read in 1..values.len() {\n        if values[read] != values[write - 1] {\n            values[write] = values[read];\n            write += 1;\n        }\n    }\n    values.truncate(write);\n}\nprintln!(\"{}\", values.len());",
        "The two-pointer pass keeps one write index and one read index. It never allocates and runs in O(n) time, which is the cache-friendly shape to look for in a hot path."
      ),
      mission([
        "Minutes 0-15: build the capacity example in debug and release; record whether overflow checks and optimization change the result.",
        "Minutes 15-35: write a baseline for a function that builds a Vec<String>, then replace clones with borrows and measure.",
        "Minutes 35-55: read the E0502 error, explain why push invalidates a reference, and fix it without unsafe.",
        "Minutes 55-85: solve the deduplicate-sorted problem with an in-place two-pointer pass and test empty, single, and all-equal inputs.",
        "Minutes 85-110: answer the retrieval prompt, then write a benchmark plan for one function you actually use, including input size and success criterion."
      ]),
      bookMap("chapter 13, iterators and performance, plus the release-profile material in appendix C")
    ],
    checkpoint: checkpoint(
      "Create a Vec with capacity 8, extend it with 1 through 5, and print whether its capacity is at least 8.",
      "// Build the vector and print true or false.\n",
      "true",
      ["Use `Vec::with_capacity(8)`.", "`extend(1..=5)` adds five elements without exceeding the reservation."],
      "let mut values = Vec::with_capacity(8);\nvalues.extend(1..=5);\nprintln!(\"{}\", values.capacity() >= 8);"
    ),
    problem: 'rsd-24-cache-friendly'
  },
  {
    id: 'rsd-25-lexer',
    title: 'Seminar 25 · A lexer turns text into evidence',
    summary: 'Build a real token stream with spans, handle whitespace and multi-character tokens, and see how recursive descent and Pratt parsing consume it.',
    level: 'advanced',
    minutes: 120,
    language: 'rust',
    tags: ['Rust', 'Parser', 'Lexer', 'Spans', 'Recursive descent'],
    objectives: [
      'Design a token type that separates syntax kind from source location.',
      'Write a lexer state machine that handles whitespace, numbers, identifiers, and operators.',
      'Explain why spans belong in the token stream rather than in a later error message.',
      'Trace a recursive-descent expression parser and recognise the Pratt alternative.'
    ],
    sections: [
      p("A compiler does not read characters one at a time and decide what the program means. It first turns the source into tokens: the smallest units that carry meaning. A number, an identifier, a keyword, an operator, and a parenthesis are different kinds. The lexer's job is to make that structure explicit and to remember where each token came from. Once tokens exist, the parser can reason about grammar instead of bytes."),
      p("A token has a kind, a piece of text or value, and a span. The span is the byte range in the original source, usually paired with a line and column for humans. Keeping the span on every token is what lets a later type error point at the exact expression that caused it. A parser that throws away locations produces diagnostics that say \"invalid expression\" without saying where."),
      rust(String.raw`#[derive(Debug, Clone, PartialEq)]
enum TokenKind {
    Number(i64),
    Ident(String),
    Plus,
    Star,
    LeftParen,
    RightParen,
}

#[derive(Debug, Clone, PartialEq)]
struct Token {
    kind: TokenKind,
    start: usize,
    end: usize,
}

fn main() {
    let token = Token { kind: TokenKind::Number(42), start: 0, end: 2 };
    println!("{:?} {}..{}", token.kind, token.start, token.end);
}`, "The kind carries the meaning; the span carries the evidence. The parser can match on kind and still report exactly where a token lives."),
      p("A hand-written lexer is a small state machine over bytes or characters. Skip whitespace, then inspect the next character: a digit starts a number, a letter or underscore starts an identifier, and a punctuation character maps to a fixed token. Numbers consume every following digit; identifiers consume letters, digits, and underscores. Multi-character operators require lookahead: `=` followed by `=` is a different token from `=` alone."),
      rust(String.raw`#[derive(Debug, PartialEq)]
enum Token {
    Number(i64),
    Ident(String),
    Plus,
    Star,
    Unknown(char),
}

fn lex(source: &str) -> Vec<Token> {
    let mut tokens = Vec::new();
    let mut chars = source.chars().peekable();
    while let Some(character) = chars.next() {
        if character.is_whitespace() {
            continue;
        }
        if character.is_ascii_digit() {
            let mut value = character.to_digit(10).unwrap() as i64;
            while let Some(next) = chars.peek().copied().filter(|next| next.is_ascii_digit()) {
                chars.next();
                value = value * 10 + next.to_digit(10).unwrap() as i64;
            }
            tokens.push(Token::Number(value));
        } else if character.is_alphabetic() || character == '_' {
            let mut name = String::from(character);
            while let Some(next) = chars.peek().copied().filter(|next| next.is_alphanumeric() || *next == '_') {
                chars.next();
                name.push(next);
            }
            tokens.push(Token::Ident(name));
        } else {
            tokens.push(match character {
                '+' => Token::Plus,
                '*' => Token::Star,
                other => Token::Unknown(other),
            });
        }
    }
    tokens
}

fn main() {
    println!("{:?}", lex("12 + count * 3"));
}`, "The lexer uses one character of lookahead through Peekable. It consumes a whole number or identifier before emitting a token, so the parser never has to reassemble digits."),
      p("Unicode changes the unit of iteration. A Rust `char` is a Unicode scalar value, but a `String` is UTF-8 bytes; `chars()` handles the decoding for you. If identifiers may contain non-ASCII letters, use `char::is_alphabetic` rather than byte comparisons. If the language is ASCII-only, say so and reject the rest with a span. Either way, never slice a `String` at an arbitrary byte index; use char boundaries or track byte offsets from `char_indices`."),
      broken(String.raw`fn first_word() -> &'static str {
    let text = String::from("borrow");
    &text[..3]
}

fn main() {
    println!("{}", first_word());
}`, "error[E0515]: cannot return reference to local variable `text`. The slice borrows a String that is dropped at the end of the function. A lexer that returns borrowed tokens must keep the source alive for the token stream's lifetime, or own the token text."),
      p("Spans turn a token stream into a diagnostic system. Store `start` and `end` as byte offsets; convert to line and column only when rendering. A span can cover one token, a whole expression, or the gap between two tokens for a \"missing semicolon\" error. The parser should carry the span of the construct it is building, not just the span of the last token it consumed."),
      note("Under the hood: lexing is linear, parsing is structural", "A lexer scans each character once, so its cost is O(n) in the source length. A recursive-descent parser consumes the token stream with one lookahead token and a function per grammar rule. A Pratt parser attaches a binding power to each operator and handles precedence with a loop; it is smaller than a separate precedence-climbing function for every level. Neither approach needs a parser generator, and both produce better errors when written by hand.", "note"),
      p("A recursive-descent expression parser has one function per precedence level. `parse_expr` handles addition and subtraction, calling `parse_term` for each side. `parse_term` handles multiplication and division, calling `parse_factor` for numbers and parenthesised expressions. The call stack encodes precedence: a term is built before it becomes an operand of a sum. A Pratt parser encodes the same information as a table of binding powers and a loop, which scales more gracefully to many operators."),
      rust(String.raw`struct Parser<'a> {
    bytes: &'a [u8],
    position: usize,
}

impl<'a> Parser<'a> {
    fn new(source: &'a str) -> Self {
        Self { bytes: source.as_bytes(), position: 0 }
    }

    fn skip_space(&mut self) {
        while self.position < self.bytes.len() && self.bytes[self.position].is_ascii_whitespace() {
            self.position += 1;
        }
    }

    fn number(&mut self) -> i64 {
        self.skip_space();
        let start = self.position;
        while self.position < self.bytes.len() && self.bytes[self.position].is_ascii_digit() {
            self.position += 1;
        }
        std::str::from_utf8(&self.bytes[start..self.position])
            .unwrap()
            .parse()
            .unwrap()
    }

    fn expr(&mut self) -> i64 {
        let mut value = self.number();
        loop {
            self.skip_space();
            match self.bytes.get(self.position) {
                Some(b'+') => {
                    self.position += 1;
                    value += self.number();
                }
                Some(b'*') => {
                    self.position += 1;
                    value *= self.number();
                }
                _ => break,
            }
        }
        value
    }
}

fn main() {
    let mut parser = Parser::new("2 + 3 * 4");
    println!("{}", parser.expr());
}`, "This miniature parser evaluates left-to-right, so it is not yet precedence-correct. It shows the shape: one cursor, one lookahead, and a loop that consumes operators until the expression ends."),
      note("From another language: regex is not a parser", "A regular expression can recognize a token or a simple format, but it cannot balance parentheses or respect operator precedence without becoming a parser in disguise. JavaScript's lexers are often generated or hand-written state machines; Python's tokenizer is hand-written. Rust's ecosystem offers parser combinators such as nom and parser generators such as lalrpop, but a hand-written lexer plus recursive descent is the best way to learn what those tools generate.", "note"),
      quiz("Why does a token carry a span?", ["To make the token larger", "To preserve source location for later diagnostics", "To sort tokens by line", "To avoid ownership"], 1, "Spans let the parser and type checker point at the exact source range that caused an error."),
      quiz("What does a lexer do with `12 + count`?", ["Evaluates it to 12", "Emits number, plus, identifier tokens", "Builds an AST", "Checks types"], 1, "The lexer classifies syntax; evaluation and type checking happen later."),
      quiz("Why can `&text[..3]` in a function returning &'static str not compile?", ["Slicing is unsafe", "It returns a reference to a local String that is dropped", "3 is not a valid index", "Strings are not UTF-8"], 1, "The returned reference would outlive the owner, so the compiler rejects it with E0515."),
      retrieval("Describe the lexer-parser pipeline for a small expression language, including what the token owns, what the span records, and how precedence is represented in a recursive-descent parser.", "The lexer scans the source once and emits tokens, each with a kind, a value or text, and a byte span. The parser consumes the token stream with one lookahead and calls one function per precedence level; a sum calls a term for each operand, and a term calls a factor, so multiplication binds tighter by construction. Spans travel with the AST so later errors can point back to the source."),
      drill([
        "Add `-` and `/` tokens and extend the lexer, then test `8 - 2 / 2`.",
        "Record line and column for each token and print the span of the first identifier.",
        "Fix the miniature parser to respect multiplication precedence, then add parentheses."
      ]),
      lab(
        "Book Lab · Count tokens",
        "Lex the source `12 + x` and print the number of tokens. The answer is 3.",
        "let source = \"12 + x\";\n// Count the tokens produced by a lexer for numbers, identifiers, and +.\n",
        "3",
        ["Skip whitespace.", "A number and an identifier each consume more than one character."],
        "let source = \"12 + x\";\nlet mut count = 0;\nlet mut chars = source.chars().peekable();\nwhile let Some(character) = chars.next() {\n    if character.is_whitespace() { continue; }\n    if character.is_ascii_digit() {\n        while chars.peek().is_some_and(|next| next.is_ascii_digit()) { chars.next(); }\n        count += 1;\n    } else if character.is_alphabetic() {\n        while chars.peek().is_some_and(|next| next.is_alphanumeric()) { chars.next(); }\n        count += 1;\n    } else {\n        count += 1;\n    }\n}\nprintln!(\"{}\", count);",
        "A lexer groups characters into meaningful units. Whitespace is skipped, while a run of digits or letters becomes one token."
      ),
      mission([
        "Minutes 0-20: build the token type and lexer, then add a `-` token and a test for `8 - 2`.",
        "Minutes 20-45: add byte spans and print the span of every token in a short expression.",
        "Minutes 45-70: fix the parser to respect multiplication precedence and add parentheses.",
        "Minutes 70-95: solve the tokenize problem; decide whether to return token text or a tagged string and keep the output deterministic.",
        "Minutes 95-120: answer the retrieval prompt, then sketch a Pratt parser table for +, *, and parentheses and explain where precedence lives."
      ]),
      bookMap("chapter 19.5", "The Book covers macros and their limits but does not build a lexer or parser; this seminar adds that pipeline before the capstones.")
    ],
    checkpoint: checkpoint(
      "Lex the source `7*8` and print one token per line as num:7, *, num:8.",
      "let source = \"7*8\";\n// Print num:7, then *, then num:8.\n",
      "num:7\n*\nnum:8",
      ["Iterate over characters.", "A digit starts a number; * is a single-character token."],
      "let source = \"7*8\";\nfor character in source.chars() {\n    if character.is_ascii_digit() {\n        println!(\"num:{}\", character);\n    } else {\n        println!(\"{}\", character);\n    }\n}"
    ),
    problem: 'rsd-25-tokenize'
  }
];
