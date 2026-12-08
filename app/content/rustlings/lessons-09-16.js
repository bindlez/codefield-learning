import { p, rust, broken, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rlm-09-errors-conversions',
    title: 'Mission 09 · Errors are data, conversions are contracts',
    summary: 'Treat failure as a value that a caller can inspect, propagate, or translate. Use Result, ?, custom errors, and From/TryFrom to make every boundary explicit.',
    level: 'beginner',
    minutes: 60,
    language: 'rust',
    tags: ['Rust', 'Result', 'Errors', 'From', 'TryFrom', 'APIs'],
    objectives: [
      'Explain the difference between a recoverable Result and an unrecoverable panic.',
      'Propagate an error with ? and describe the From conversion it performs.',
      'Design a small custom error and a validated TryFrom conversion at a boundary.'
    ],
    sections: [
      p('A `Result<T, E>` is an enum with two variants. `Ok(T)` means the operation produced a value; `Err(E)` means it produced a reason it could not. That is the whole model. Unlike an exception, the error is part of the return type, so a caller cannot accidentally ignore it without writing `let _ =` or calling a method that explicitly discards it. The type signature tells the truth about the operation: this function may fail, and here is the kind of failure it reports.'),
      p('Use a panic for a bug or an unrecoverable invariant, not for ordinary input. A missing configuration file, a malformed port, or a failed parse is expected at a program boundary and should travel back to a caller that can choose a policy. `unwrap` and `expect` are assertions that the value is present; they are appropriate in tests, examples, and genuinely impossible branches. In production code, every `unwrap` is a claim that needs a reason. The question is not “how do I avoid all unwraps?” but “who is allowed to decide what happens when this fails?”'),
      p('The `?` operator is a compact early return. In a function returning `Result<T, E>`, `value?` evaluates to the success value or returns `Err(From::from(error))` immediately. That `From` detail is why a function can use `?` on a `ParseIntError` while returning a custom `ConfigError`: implementing `From<ParseIntError> for ConfigError` teaches the `?` operator how to translate. Without that conversion, the compiler rejects the question mark with E0277 and tells you exactly which `From` implementation is missing.'),
      p('Design errors at the boundary where the caller can act. A library function often benefits from a small enum whose variants name distinct recovery paths. An application `main` may prefer `Box<dyn Error>` because it only needs to print and exit. A conversion has its own vocabulary: `From` is infallible and gives you `Into` for free; `TryFrom` is fallible and returns a `Result`. Prefer `TryFrom` over a constructor that silently clamps or a cast that silently truncates. The type system can then prove that an invalid value never entered the rest of the program.'),
      rust(String.raw`fn parse_port(text: &str) -> Result<u16, std::num::ParseIntError> {
    let value: u16 = text.trim().parse()?;
    Ok(value)
}

fn main() {
    for text in ["8080", "70000"] {
        match parse_port(text) {
            Ok(port) => println!("ok {port}"),
            Err(error) => println!("bad {error}"),
        }
    }
}`, '`?` returns the ParseIntError unchanged because the function already returns that concrete error type. 70000 overflows u16, so the second call reports an error instead of wrapping.'),
      rust(String.raw`#[derive(Debug)]
enum ConfigError {
    Missing,
    BadPort(std::num::ParseIntError),
}

impl From<std::num::ParseIntError> for ConfigError {
    fn from(error: std::num::ParseIntError) -> Self {
        Self::BadPort(error)
    }
}

fn port(text: Option<&str>) -> Result<u16, ConfigError> {
    let text = text.ok_or(ConfigError::Missing)?;
    let value: u16 = text.parse()?;
    Ok(value)
}

fn main() {
    println!("{:?}", port(Some("8080")));
    println!("{:?}", port(None));
}`, 'Two different failures now share one error type. `ok_or` converts absence into ConfigError::Missing, while `?` uses the From impl to convert a parse failure.'),
      broken(String.raw`fn double(text: &str) -> Result<i32, ()> {
    let value: i32 = text.parse()?;
    Ok(value * 2)
}

fn main() {
    println!("{:?}", double("21"));
}`, 'E0271 (often reported as E0277): the `?` operator cannot convert ParseIntError into (). The function must return ParseIntError, wrap it in a custom error with From, or map it explicitly.'),
      note('Under the hood: ? is a match with a conversion', '`value?` is approximately `match value { Ok(value) => value, Err(error) => return Err(From::from(error)) }`. The conversion happens only on the error path, and it is chosen by the function’s declared error type. `Box<dyn Error>` works in application code because the standard library provides a blanket conversion from any error implementing Error into the boxed trait object. That flexibility costs one allocation and erases the concrete type, which is why libraries usually keep a named error and binaries erase it at the top.'),
      drill([
        'Write a function returning `Result<u16, ParseIntError>` and call it with a valid and an overflowing value.',
        'Add a custom `ConfigError` enum and implement `From<ParseIntError>`; use `?` without `map_err`.',
        'Replace one `unwrap` in a small program with a `match` that prints a useful message and continues.',
        'Implement `TryFrom<i32>` for a `Score` newtype that accepts only 0 through 100, then test both edges.'
      ]),
      lab(
        'Lab · Return the tuple, not the Result',
        'Finish parse_pair so it returns Ok((left, right)). The program prints 8x9 when the pair parses.',
        String.raw`fn parse_pair(text: &str) -> Result<(u32, u32), std::num::ParseIntError> {
    let (left, right) = text.split_once('x').unwrap();
    let left = left.parse()?;
    let right = right.parse()?;
    (left, right)
}

let pair = parse_pair("8x9").unwrap();
println!("{}x{}", pair.0, pair.1);`,
        '8x9',
        ['The function promises a Result, not a bare tuple.', 'Wrap the tuple in Ok(...) as the final expression.', 'The ? operators already handle the parse failures.'],
        String.raw`fn parse_pair(text: &str) -> Result<(u32, u32), std::num::ParseIntError> {
    let (left, right) = text.split_once('x').unwrap();
    let left = left.parse()?;
    let right = right.parse()?;
    Ok((left, right))
}

let pair = parse_pair("8x9").unwrap();
println!("{}x{}", pair.0, pair.1);`,
        'A function returning Result must wrap its success value. The two question marks only propagate errors; the final Ok is what makes the success path type-check.'
      ),
      lab(
        'Lab · Validate a score',
        'Make Score::try_from reject values outside 0 through 100. The program prints "87 true" only when 140 is rejected.',
        String.raw`#[derive(Debug)]
struct Score(i32);

impl TryFrom<i32> for Score {
    type Error = String;
    fn try_from(value: i32) -> Result<Self, Self::Error> {
        Ok(Self(value))
    }
}

let valid = Score::try_from(87).unwrap();
let invalid = Score::try_from(140).is_err();
println!("{} {}", valid.0, invalid);`,
        '87 true',
        ['A TryFrom implementation must decide when to return Err.', 'The valid range is inclusive: 0..=100.', 'Return Err(String::from("score out of range")) for anything else.'],
        String.raw`#[derive(Debug)]
struct Score(i32);

impl TryFrom<i32> for Score {
    type Error = String;
    fn try_from(value: i32) -> Result<Self, Self::Error> {
        if (0..=100).contains(&value) {
            Ok(Self(value))
        } else {
            Err(String::from("score out of range"))
        }
    }
}

let valid = Score::try_from(87).unwrap();
let invalid = Score::try_from(140).is_err();
println!("{} {}", valid.0, invalid);`,
        'TryFrom is the type-level place for a fallible conversion. Once Score exists, downstream code can assume the invariant instead of rechecking the range everywhere.'
      ),
      quiz('A function returns Result<i32, String> and uses `?` on a `parse::<i32>()`. What must exist for this to compile?', ['A From<ParseIntError> for String implementation', 'A Display implementation for i32', 'A clone of the input string', 'A panic handler'], 0, 'The ? operator converts the error with From::from. Without From<ParseIntError> for String, the error types do not match.'),
      quiz('When is Box<dyn Error> usually the right choice?', ['Inside every library function', 'At an application boundary that only prints or exits', 'When the error must be matched by variant', 'When no allocation is allowed'], 1, 'A boxed trait object erases the concrete error type and allocates, which is acceptable at a top-level boundary but unhelpful when callers need to match variants.'),
      retrieval('Explain why `?` can return a ParseIntError from a function declared to return ConfigError, and what the compiler asks you to add when it cannot.', 'The ? operator translates the error with From::from into the function’s declared error type. If no From<ParseIntError> for ConfigError exists, the compiler reports E0277 and suggests implementing that conversion (or using map_err). The success value passes through unchanged; only the error path is converted.', 'Trace the error path separately from the success path.'),
      mission([
        'Minutes 0-10: run both correct examples and change 8080 to a value that overflows u16.',
        'Minutes 10-25: write a function that parses two integers and uses ? for both; call it with one bad input.',
        'Minutes 25-40: implement the Score TryFrom lab and add a second invalid boundary value.',
        'Minutes 40-50: answer the retrieval prompt from memory, then solve the safe-divide problem.',
        'Minutes 50-60: explain in one sentence why a library error should not usually be Box<dyn Error>.'
      ]),
      bookMap('chapter 9', 'Chapter 9 covers recoverable errors, propagation, and custom error types.'),
    ],
    checkpoint: checkpoint(
      'Make double use ? instead of assigning a Result to an i32. The program should print 42.',
      String.raw`fn double(text: &str) -> Result<i32, std::num::ParseIntError> {
    let value: i32 = text.parse();
    Ok(value * 2)
}

match double("21") {
    Ok(value) => println!("{value}"),
    Err(error) => println!("error: {error}"),
}`,
      '42',
      ['parse returns Result, not i32.', 'Use ? to return the parse error early.', 'The Ok branch should multiply by two.'],
      String.raw`fn double(text: &str) -> Result<i32, std::num::ParseIntError> {
    let value: i32 = text.parse()?;
    Ok(value * 2)
}

match double("21") {
    Ok(value) => println!("{value}"),
    Err(error) => println!("error: {error}"),
}`
    ),
    problem: 'rlb-safe-divide'
  },
  {
    id: 'rlm-10-generics-traits',
    title: 'Mission 10 · Generic over the details, bound the behaviour',
    summary: 'Write one implementation for a family of types, and use traits to state exactly what the implementation requires. Learn when generics compile to specialized code and when a trait object is the better boundary.',
    level: 'beginner',
    minutes: 60,
    language: 'rust',
    tags: ['Rust', 'Generics', 'Traits', 'Bounds', 'Dispatch'],
    objectives: [
      'Write a generic function whose bounds state the operations it actually uses.',
      'Define a trait, implement it for a concrete type, and use it as a bound.',
      'Choose between static dispatch with generics and dynamic dispatch with dyn Trait.'
    ],
    sections: [
      p('A generic function is a promise about a family of types. `fn largest<T: PartialOrd + Copy>(values: &[T]) -> Option<T>` says: give me any type that can be compared and copied, and I can find the largest value. The bounds are not decoration; they are the exact vocabulary the body is allowed to use. If the body calls `clone`, the bound needs `Clone`. If it prints with `{}`, the bound needs `Display`. The compiler refuses to let the body assume more than the signature promised, which is why a missing bound feels like the compiler is being difficult and is actually the compiler keeping the API honest.'),
      p('A trait names behaviour. It can declare required methods, provide default methods in terms of the required ones, and associate types or constants with an implementation. Implementing a trait for a type is a separate block from the type definition, which means you can add behaviour without editing the data and can implement your trait for a foreign type when coherence allows it. The orphan rule prevents two crates from both defining the same trait implementation for the same type, keeping trait resolution unambiguous across the ecosystem.'),
      p('Generics are monomorphized: the compiler produces a specialized version of the function for each concrete type used. That specialization is the performance story—there is no runtime lookup for `T`—and also the code-size story. A generic function used with twenty types can produce twenty copies. Trait objects take the other route: `&dyn Area` or `Box<dyn Area>` stores a pointer to the value and a pointer to its vtable, so one compiled function serves every implementation, at the cost of indirection and dynamic dispatch. Choose static dispatch by default and reach for `dyn` when the set of types is open at runtime or when code size matters more than a predictable call.'),
      p('Do not confuse a trait with a base class. A type can implement many traits, traits can have supertraits, and a generic function can require several bounds at once. Blanket implementations such as `impl<T: Display> ToString for T` create behaviour for every matching type, which is powerful and should be used carefully. The practical design question is: what is the smallest set of operations this algorithm needs? Put those in bounds, not the concrete type that happened to inspire the function.'),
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
    println!("{:?}", largest(&[3, 9, 2]));
    println!("{:?}", largest::<i32>(&[]));
}`, 'The same function works for any ordered, copyable type. Returning Option handles the empty slice without inventing a sentinel value.'),
      rust(String.raw`trait Area {
    fn area(&self) -> f64;
}

struct Circle {
    radius: f64,
}

impl Area for Circle {
    fn area(&self) -> f64 {
        3.0 * self.radius * self.radius
    }
}

fn describe<T: Area>(shape: &T) -> String {
    format!("{:.2}", shape.area())
}

fn main() {
    println!("{}", describe(&Circle { radius: 2.0 }));
}`, 'describe only needs the Area behaviour. It does not know or care that the concrete type is Circle, and it pays no dispatch cost for that abstraction.'),
      broken(String.raw`fn largest<T: PartialOrd>(values: &[T]) -> T {
    if values.is_empty() {
        return 0;
    }
    let mut best = &values[0];
    for value in &values[1..] {
        if value > best {
            best = value;
        }
    }
    *best
}

fn main() {
    println!("{:?}", largest(&[3, 9, 2]));
}`, 'E0308: expected type parameter T, found integer 0. A generic function cannot invent a value of an unknown type. Return Option<T> when absence is possible.'),
      note('Under the hood: monomorphization and vtables', 'For each concrete `T`, the compiler instantiates a separate copy of a generic function and optimizes it with the concrete layout. `dyn Trait` instead stores a data pointer plus a vtable pointer; method calls load the function address from the vtable. The vtable is built once per concrete type, and the trait object is fat: two words on a 64-bit target. Neither approach is universally faster. Static dispatch enables inlining; dynamic dispatch reduces code duplication and permits heterogeneous collections such as `Vec<Box<dyn Area>>`.'),
      drill([
        'Write `largest<T: PartialOrd + Copy>` and call it with integers and with chars.',
        'Remove the Copy bound and observe which operations stop compiling; then borrow instead of copying.',
        'Implement Area for a Rectangle and store both shapes in a `Vec<Box<dyn Area>>`.',
        'Add a default method to a trait and override it for only one implementor.'
      ]),
      lab(
        'Lab · A total generic maximum',
        'Fix max_of so it returns None for an empty slice instead of panicking. The program prints "9 true".',
        String.raw`fn max_of<T: PartialOrd + Copy>(values: &[T]) -> Option<T> {
    let mut best = values[0];
    for &value in &values[1..] {
        if value > best {
            best = value;
        }
    }
    Some(best)
}

let best = max_of(&[3, 9, 2]).unwrap();
let empty = max_of::<i32>(&[]);
println!("{} {}", best, empty.is_none());`,
        '9 true',
        ['Indexing values[0] assumes at least one element.', 'Start from values.first() and return None with ? when it is absent.', 'The rest of the loop can iterate over every element.'],
        String.raw`fn max_of<T: PartialOrd + Copy>(values: &[T]) -> Option<T> {
    let mut best = *values.first()?;
    for &value in values {
        if value > best {
            best = value;
        }
    }
    Some(best)
}

let best = max_of(&[3, 9, 2]).unwrap();
let empty = max_of::<i32>(&[]);
println!("{} {}", best, empty.is_none());`,
        'A generic function still has to respect every input. Option makes emptiness part of the contract instead of a panic that only appears at runtime.'
      ),
      lab(
        'Lab · Give the trait a unit',
        'Temperature should describe itself as degrees Celsius. The program should print 21C.',
        String.raw`trait Label {
    fn label(&self) -> String;
}

struct Temperature(i32);

impl Label for Temperature {
    fn label(&self) -> String {
        format!("{}", self.0)
    }
}

println!("{}", Temperature(21).label());`,
        '21C',
        ['The trait method is the only place that formats a Temperature.', 'Append a literal C after the number.', 'format! can interpolate self.0 and then add text.'],
        String.raw`trait Label {
    fn label(&self) -> String;
}

struct Temperature(i32);

impl Label for Temperature {
    fn label(&self) -> String {
        format!("{}C", self.0)
    }
}

println!("{}", Temperature(21).label());`,
        'A trait method is a place to put the shared behaviour. The caller learns one method name and does not need to know how each implementor formats itself.'
      ),
      quiz('What does monomorphization mean for a generic function?', ['It runs at runtime through a vtable', 'The compiler generates a specialized copy per concrete type', 'It boxes every argument', 'It erases all type information'], 1, 'Generic code is instantiated for each concrete type, which enables inlining but can increase code size.'),
      quiz('Which bound is required if a generic body calls `value.clone()`?', ['Copy', 'Clone', 'Display', 'Default'], 1, 'The body may only use operations promised by the bounds; clone requires Clone.'),
      retrieval('You have a function that accepts a slice and returns the largest item. Why is Option<T> a better return type than a sentinel value, and what bound does the comparison require?', 'An empty slice has no largest item, and a sentinel would have to be a valid T, which may not exist for an arbitrary type. Option<T> represents absence without inventing a value. Comparing elements requires PartialOrd; copying them out requires Copy, or the function can return a reference tied to the input lifetime.', 'Think about the empty input before thinking about the loop.'),
      mission([
        'Minutes 0-10: run the largest example, then remove Copy and read the first error.',
        'Minutes 10-25: write a generic first_or that returns a fallback for an empty slice.',
        'Minutes 25-40: implement the two labs; for each, say which bound the body actually uses.',
        'Minutes 40-50: solve the top-k problem and decide whether sorting or a heap is clearer.',
        'Minutes 50-60: answer the retrieval prompt and name one case where dyn Trait is the better boundary.'
      ]),
      bookMap('chapter 10', 'Sections 10.1–10.2 cover generic functions, traits, and trait bounds.'),
    ],
    checkpoint: checkpoint(
      'Fix first_or so it returns the first value when one exists. The program should print 7.',
      String.raw`fn first_or<T: Copy>(values: &[T], fallback: T) -> T {
    fallback
}

println!("{}", first_or(&[7, 8], 0));`,
      '7',
      ['values.first() returns Option<&T>.', 'copied() turns Option<&T> into Option<T>.', 'unwrap_or supplies the fallback only for None.'],
      String.raw`fn first_or<T: Copy>(values: &[T], fallback: T) -> T {
    values.first().copied().unwrap_or(fallback)
}

println!("{}", first_or(&[7, 8], 0));`
    ),
    problem: 'rlb-top-k'
  },
  {
    id: 'rlm-11-lifetimes',
    title: 'Mission 11 · Lifetimes are relationships',
    summary: 'Read a lifetime as a proof that a reference remains valid, not as a duration you set with a timer. Use elision, annotate only when the relationship is ambiguous, and let borrowed structs stay borrowed.',
    level: 'beginner',
    minutes: 55,
    language: 'rust',
    tags: ['Rust', 'Lifetimes', 'Borrowing', 'Elision', 'Structs'],
    objectives: [
      'State the three lifetime elision rules and apply them to function signatures.',
      'Return a reference that is tied to the correct input.',
      'Store a borrowed slice in a struct with an explicit lifetime parameter.'
    ],
    sections: [
      p('A lifetime parameter is a relationship between references. `fn first_word(text: &str) -> &str` does not mean “this reference lives for some number of seconds.” It means the returned reference is valid for no longer than the input it points into. The compiler can infer that relationship because there is one input reference and one output reference; the elision rules fill in the same lifetime on both sides. Once you read lifetimes as “this borrow is valid while that borrow is valid,” the annotation syntax becomes a way to name a proof rather than a mysterious extra type.'),
      p('Elision has three practical rules. Each input reference gets its own distinct lifetime. If there is exactly one input lifetime, it is assigned to every output reference. If there is a `&self` or `&mut self` receiver, its lifetime is assigned to every output reference. When two input references could both feed the output, the compiler refuses to guess: `fn longest(left: &str, right: &str) -> &str` needs an explicit `\'a` because the result may borrow from either argument. The annotation does not extend any value’s life; it tells the compiler which input the output is allowed to depend on.'),
      p('A struct that holds a reference needs a lifetime parameter because the struct cannot outlive the data it points at. `struct Excerpt<\'a> { text: &\'a str }` reads as: an Excerpt is valid only while the borrowed text is valid. An `impl` block must repeat the parameter: `impl<\'a> Excerpt<\'a>`. This is not extra ceremony for its own sake; it lets the compiler reject an Excerpt that escapes the String it borrows from. The alternative is to store an owned String, which trades the borrow for an allocation and removes the lifetime.'),
      p('`\'static` means the reference can live for the entire program, not that every value must. String literals are `\'static` because they are embedded in the binary. A `Box::leak` also produces a `\'static` reference, but leaking memory to satisfy a lifetime is usually a design smell. Most functions should be generic over a lifetime rather than require `\'static`. Return owned data when the result must outlive its source; return a borrowed slice when the caller still owns the source and a view is the honest shape of the result.'),
      rust(String.raw`fn first_word(text: &str) -> &str {
    text.split_whitespace().next().unwrap_or("")
}

fn main() {
    let sentence = String::from("borrow the relationship");
    let word = first_word(&sentence);
    println!("{word}");
}`, 'One input reference and one output reference: elision makes both the same lifetime. The returned slice points into sentence, so sentence must stay alive while word is used.'),
      rust(String.raw`struct Excerpt<'a> {
    text: &'a str,
}

impl<'a> Excerpt<'a> {
    fn first_line(&self) -> &str {
        self.text.lines().next().unwrap_or("")
    }
}

fn main() {
    let source = String::from("Rust\nborrowed");
    let excerpt = Excerpt { text: &source };
    println!("{}", excerpt.first_line());
}`, 'The struct borrows source. It cannot outlive source, and the compiler enforces that without copying the text.'),
      broken(String.raw`fn greeting(prefix: &str) -> &str {
    let text = format!("{prefix} hello");
    text.as_str()
}

fn main() {
    println!("{}", greeting("say"));
}`, 'E0515: cannot return value referencing local variable `text`. The String is dropped at the end of greeting, so the returned slice would point at freed memory. Return String, or return a slice borrowed from an input that outlives the call.'),
      note('Under the hood: lifetimes are erased', 'Lifetimes exist in the type system and the borrow checker, but they have no runtime representation. A reference is a pointer; a lifetime is a proof obligation about that pointer. The compiler checks the obligation using a liveness analysis over MIR, then erases the lifetime before code generation. This is why adding a lifetime annotation cannot make a dangling pointer safe: it only lets you express the relationship the compiler must prove. `\'static` is a particular lifetime that outlives every other; it is not a garbage collector and it does not keep anything alive.'),
      drill([
        'Write first_word and call it; then change the signature to two input references and add the lifetime annotation the compiler requests.',
        'Create an Excerpt from a String, print it, then try to use the Excerpt after dropping the String and read E0597.',
        'Store a `&str` in a struct without a lifetime parameter on purpose; read E0106 and add the parameter.',
        'Return an owned String from one function and a borrowed slice from another; explain which caller can keep the result longer.'
      ]),
      lab(
        'Lab · Return the slice, not a temporary',
        'Fix first_word so it returns a view into the input. The program should print hello.',
        String.raw`fn first_word(text: &str) -> &str {
    let word = text.split_whitespace().next().unwrap_or("");
    word.to_string().as_str()
}

println!("{}", first_word("hello borrowed world"));`,
        'hello',
        ['to_string creates a temporary String that is dropped at the end of the expression.', 'The split_whitespace result already borrows from text.', 'Return word directly.'],
        String.raw`fn first_word(text: &str) -> &str {
    let word = text.split_whitespace().next().unwrap_or("");
    word
}

println!("{}", first_word("hello borrowed world"));`,
        'A borrowed slice must point at data that outlives the function. Returning `word` keeps the pointer into the caller’s string; allocating a temporary makes the pointer dangle.'
      ),
      lab(
        'Lab · A borrowed excerpt',
        'Give Excerpt the lifetime it needs. The program should print Rust without copying the source text.',
        String.raw`struct Excerpt {
    text: &str,
}

impl Excerpt {
    fn first_line(&self) -> &str {
        self.text.lines().next().unwrap_or("")
    }
}

let source = String::from("Rust\nborrowed");
let excerpt = Excerpt { text: &source };
println!("{}", excerpt.first_line());`,
        'Rust',
        ['A struct field that is a reference needs a lifetime parameter.', 'The impl block must mention the same parameter.', 'The compiler only needs to know that text lives at least as long as the Excerpt.'],
        String.raw`struct Excerpt<'a> {
    text: &'a str,
}

impl<'a> Excerpt<'a> {
    fn first_line(&self) -> &str {
        self.text.lines().next().unwrap_or("")
    }
}

let source = String::from("Rust\nborrowed");
let excerpt = Excerpt { text: &source };
println!("{}", excerpt.first_line());`,
        'The lifetime parameter is the struct’s way of saying “I borrow this text.” It prevents the Excerpt from being used after the source String is dropped.'
      ),
      quiz('How many input lifetimes does `fn longest(left: &str, right: &str) -> &str` have before elision?', ['One shared lifetime', 'Two distinct lifetimes', 'None', 'One static lifetime'], 1, 'Each input reference gets its own lifetime. Because the output could borrow from either input, elision cannot choose and an explicit annotation is required.'),
      quiz('What does `\'static` actually promise?', ['The value is immortal', 'The reference can be valid for the entire program if needed', 'The value is heap allocated', 'The compiler will never free it'], 1, 'It is a lifetime bound, not a memory-management strategy. String literals satisfy it; an ordinary local String does not.'),
      retrieval('Why does returning a reference to a local String fail, and what are the two honest repairs?', 'The local String is dropped when the function returns, so a reference to its buffer would dangle. Return an owned String, or accept a reference from the caller and return a slice tied to that input with an explicit lifetime relationship. The first allocates; the second borrows, and both communicate who owns the data.', 'Ask what owns the bytes after the function returns.'),
      mission([
        'Minutes 0-10: run both correct examples and identify which value each returned reference borrows from.',
        'Minutes 10-25: write longest with two inputs and add the lifetime annotation; test equal and unequal words.',
        'Minutes 25-35: complete the borrowed excerpt lab, then try to use the excerpt after dropping source.',
        'Minutes 35-45: solve the borrowed first-word problem and explain why the helper can borrow while the judged wrapper returns String.',
        'Minutes 45-55: answer the retrieval prompt and state why a lifetime annotation cannot extend a value’s life.'
      ]),
      bookMap('chapter 10.3', 'Section 10.3 covers lifetime annotations, elision, and borrowed structs.'),
    ],
    checkpoint: checkpoint(
      'Fix longest so it returns the longer of the two words. The program should print hello.',
      String.raw`fn longest<'a>(left: &'a str, right: &'a str) -> &'a str {
    left
}

println!("{}", longest("hi", "hello"));`,
      'hello',
      ['Both inputs share the same lifetime parameter.', 'Compare the byte lengths.', 'Return whichever reference is longer; both are valid for \'a.'],
      String.raw`fn longest<'a>(left: &'a str, right: &'a str) -> &'a str {
    if left.len() >= right.len() {
        left
    } else {
        right
    }
}

println!("{}", longest("hi", "hello"));`
    ),
    problem: 'rlb-first-word'
  },
  {
    id: 'rlm-12-tests-clippy',
    title: 'Mission 12 · Evidence, lints, and idiomatic repairs',
    summary: 'Turn a claim about behaviour into an executable test, and treat a lint as a smaller, clearer version of the same logic. Learn the test harness, assertion design, and the clippy habits that prevent whole classes of bugs.',
    level: 'beginner',
    minutes: 55,
    language: 'rust',
    tags: ['Rust', 'Testing', 'Clippy', 'Assertions', 'Idioms'],
    objectives: [
      'Write a unit test module that exercises a function through its public behaviour.',
      'Choose assertions that fail for the intended reason, including panic tests.',
      'Recognize common clippy repairs such as is_empty, iterator sums, and needless indexing.'
    ],
    sections: [
      p('A test is a small, repeatable experiment. It names a behaviour, supplies a concrete input, and asserts the result. The value is not the green checkmark; the value is the failure message you get when the behaviour changes. A test that only calls a function without asserting anything is not evidence. A test whose assertion is `assert!(true)` cannot fail. The first design question is therefore not “what code should I write?” but “what observation would prove this code wrong?” Write that observation down in the most direct form the language allows.'),
      p('Unit tests live next to the code they describe, usually in a `#[cfg(test)] mod tests` block. The module is compiled only for tests, so it costs nothing in a release binary. `#[test]` marks a function that the harness calls. `assert!`, `assert_eq!`, and `assert_ne!` panic on failure and print the values involved; `assert_eq!` is usually better than a bare `assert!(left == right)` because the failure message shows both sides. `#[should_panic]` asserts that a panic occurs, optionally matching an expected substring. A test returning `Result<(), E>` may use `?` and fails when the error is returned.'),
      p('Test the contract at its boundaries: the empty input, the single element, the maximum, the malformed value, and the case that used to be a bug. Add a regression test for every real failure you fix. Tests are not a substitute for types: if an invalid state can be made unrepresentable, prefer the type. Tests are also not a substitute for reading the code; they are a second, independent description of what you believe. Keep each test focused enough that its name and its assertion tell you what broke without opening a debugger.'),
      p('Clippy is a collection of lints about idiom, correctness, and performance. A lint such as `len() > 0` → `!is_empty()` is not cosmetic: it points at a condition that is always true or a method that expresses intent more precisely. `needless_range_loop` often reveals that an index is unnecessary and an iterator would be safer. `redundant_clone` exposes an ownership decision that can be removed. Not every lint is worth obeying, but each one is a question. Fix the code when the lint reveals a simpler truth; allow the lint locally with a comment when the alternative is genuinely clearer.'),
      rust(String.raw`fn clamp(value: i32, min: i32, max: i32) -> i32 {
    value.max(min).min(max)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clamps_both_ends() {
        assert_eq!(clamp(12, 0, 10), 10);
        assert_eq!(clamp(-2, 0, 10), 0);
        assert_eq!(clamp(5, 0, 10), 5);
    }
}

fn main() {
    println!("{}", clamp(12, 0, 10));
}`, 'The test module can see the parent scope through `use super::*`. Each assertion names one boundary; a failure identifies which end broke.'),
      rust(String.raw`fn total(values: &[i32]) -> i32 {
    values.iter().sum()
}

fn main() {
    let values = [3, 4, 5];
    println!("{}", total(&values));
}`, 'The iterator sum is shorter than a manual index loop and cannot go out of bounds. This is the kind of repair clippy’s needless_range_loop points toward.'),
      broken(String.raw`fn double(value: i32) -> i32 {
    value * 2
}

fn main() {
    assert_eq!(double("2"), 4);
}`, 'E0308: a test assertion is ordinary type-checked code. A string literal is not an i32; parse it before asserting. The compiler catches the mistake before the test ever runs.'),
      note('Under the hood: a separate test binary', '`cargo test` builds a test harness crate with a generated main that discovers `#[test]` functions, runs them (in parallel by default), captures their output, and reports failures. `#[cfg(test)]` removes the module from non-test builds. Each integration test file under tests/ becomes its own crate that links your library as an external dependency. `cargo test --release` changes optimization and can expose timing or overflow differences; `cargo test -- --nocapture` shows output from passing tests. Clippy runs as a separate compiler driver and can inspect code that never runs.'),
      drill([
        'Write a test for a function that returns the larger of two integers; include an equal case.',
        'Add `#[should_panic(expected = "out of range")]` to a test and make the function panic with that message.',
        'Run the same test module after changing one expected value; read the assertion output before fixing it.',
        'Take a manual index loop and rewrite it with iterators, then run clippy mentally: what would the lint say?'
      ]),
      lab(
        'Lab · Repair the assertions',
        'The clamp function is correct, but the first assertion expects the wrong result. Fix the assertion so the program prints ok.',
        String.raw`fn clamp(value: i32, min: i32, max: i32) -> i32 {
    value.max(min).min(max)
}

assert_eq!(clamp(12, 0, 10), 12);
assert_eq!(clamp(-2, 0, 10), 0);
assert_eq!(clamp(5, 0, 10), 5);
println!("ok");`,
        'ok',
        ['clamp has three boundaries: above max, below min, and inside.', 'The upper bound for this call is 10.', 'The failing assertion should expect 10, not 12.'],
        String.raw`fn clamp(value: i32, min: i32, max: i32) -> i32 {
    value.max(min).min(max)
}

assert_eq!(clamp(12, 0, 10), 10);
assert_eq!(clamp(-2, 0, 10), 0);
assert_eq!(clamp(5, 0, 10), 5);
println!("ok");`,
        'An assertion is a claim about a specific boundary. When the claim and the implementation disagree, decide which one expresses the intended contract before changing either.'
      ),
      lab(
        'Lab · Restore the empty branch',
        'The condition len() >= 0 is always true, so this program indexes an empty vector and panics. Make it print empty.',
        String.raw`let values: Vec<i32> = vec![];
if values.len() >= 0 {
    println!("{}", values[0]);
} else {
    println!("empty");
}`,
        'empty',
        ['A length cannot be negative, so the condition has no useful false branch.', 'Check emptiness directly with is_empty().', 'Only index after proving the vector has an element.'],
        String.raw`let values: Vec<i32> = vec![];
if values.is_empty() {
    println!("empty");
} else {
    println!("{}", values[0]);
}`,
        'Idiomatic code often removes a whole class of bug. is_empty expresses the question you actually mean, and the branch order keeps the indexing on the proven path.'
      ),
      quiz('What does #[cfg(test)] do to a module?', ['Runs it in release builds', 'Compiles it only for test builds', 'Makes every function public', 'Disables assertions'], 1, 'The module is omitted from normal builds but included in the test harness build.'),
      quiz('Why is assert_eq! usually better than assert!(left == right)?', ['It is faster', 'It prints both values on failure', 'It cannot panic', 'It works only with strings'], 1, 'The equality macro includes the left and right values in the failure message, which shortens debugging.'),
      retrieval('You are fixing a bug in a parser. What two tests should you add before and after the change, and why should one of them fail first?', 'Add a test for the reported failing input (the regression) and a nearby boundary or valid case that must keep working. Run the regression before the fix to prove the test can fail; a test that passes both before and after does not demonstrate the bug. After the fix, both should pass, and the regression remains as executable evidence.', 'A test that never failed has not proved it can detect the bug.'),
      mission([
        'Minutes 0-10: run the clamp test module and change one expected value to see the assertion output.',
        'Minutes 10-25: write three tests for a small function, including an empty or boundary input.',
        'Minutes 25-40: fix both labs and explain which lint or assertion clue led to each repair.',
        'Minutes 40-50: solve the median problem, then add one boundary case to the model tests mentally.',
        'Minutes 50-55: answer the retrieval prompt and name one lint you would allow with a comment.'
      ]),
      bookMap('chapter 11 and appendix D', 'Chapter 11 covers tests; appendix D covers useful development tools including clippy.'),
    ],
    checkpoint: checkpoint(
      'The sum helper is correct, but the assertion expects 7. Fix the expectation so the program prints tests pass.',
      String.raw`fn sum(values: &[i32]) -> i32 {
    values.iter().sum()
}

assert_eq!(sum(&[1, 2, 3]), 7);
println!("tests pass");`,
      'tests pass',
      ['Add the three values by hand before trusting either number.', 'The correct total is 6.', 'The assertion should describe the contract, not the bug.'],
      String.raw`fn sum(values: &[i32]) -> i32 {
    values.iter().sum()
}

assert_eq!(sum(&[1, 2, 3]), 6);
println!("tests pass");`
    ),
    problem: 'rlb-test-median'
  },
  {
    id: 'rlm-13-iterators',
    title: 'Mission 13 · Iterator pipelines',
    summary: 'Build transformations as lazy adapter chains and choose the consumer that produces the result. Learn ownership at the iterator boundary, Result-aware collection, and when a pipeline is clearer than a loop.',
    level: 'intermediate',
    minutes: 60,
    language: 'rust',
    tags: ['Rust', 'Iterators', 'Closures', 'Collect', 'Result'],
    objectives: [
      'Distinguish lazy adapters from consuming operations and predict when work happens.',
      'Choose iter, iter_mut, or into_iter from the ownership the pipeline needs.',
      'Use collect with Result to stop at the first error, and use filter_map for intentional skips.'
    ],
    sections: [
      p('An iterator is a state machine that produces a sequence of items. Adapters such as `map`, `filter`, `take`, and `zip` wrap one iterator in another and do no work when constructed. They are lazy descriptions. A consumer such as `sum`, `collect`, `count`, `find`, or `for` drives the state machine and requests items. This split is the core mental model: adapters are a plan, consumers execute it. A pipeline with no consumer compiles with a warning and produces nothing, which is exactly what laziness means. Once you can see where the driving happens, iterator chains become easier to debug than loops, not harder.'),
      p('Ownership is decided at the start of the chain. `values.iter()` yields shared references, so the vector remains usable after the pipeline. `values.iter_mut()` yields mutable references and requires a mutable binding, allowing in-place edits. `values.into_iter()` consumes the collection and yields owned values, which is the right choice when the result should own each element or when the collection is no longer needed. Inside `map`, the closure receives the item type the iterator yields. If the item is `&String`, calling `to_uppercase()` produces a new String without moving the original; if the iterator yields `String`, the closure owns it and can move it into the result.'),
      p('`collect` is generic over the target container, so the destination type must be known. `let squares: Vec<i32> = ...collect();` or turbofish `collect::<Vec<_>>()` supplies it. Collecting into a `Result<Vec<T>, E>` stops at the first `Err` and returns it; this is the iterator equivalent of `?` across a whole sequence. Collecting into `Option<Vec<T>>` behaves the same for `None`. `filter_map` is for cases where a missing item is not an error: return `Some(value)` to keep it or `None` to skip it. The distinction between “this input is invalid” and “this input is irrelevant” should be visible in the type.'),
      p('Iterators are not automatically faster than loops, but they remove index bookkeeping and make the intent local. The standard library specializes many chains, and the compiler can inline closures. A manual index loop that pushes into a vector may allocate the same way `collect` does, while `with_capacity` can avoid reallocation when the length is known. Use a loop when the body needs complex control flow, early exits with multiple conditions, or mutation of several collections at once. Use an iterator when the operation is a sequence of transformations and one final reduction. The best style is the one whose shape matches the data flow.'),
      rust(String.raw`fn main() {
    let values = vec![1, 2, 3, 4, 5];
    let squares_of_evens: Vec<i32> = values
        .iter()
        .filter(|value| **value % 2 == 0)
        .map(|value| value * value)
        .collect();
    println!("{squares_of_evens:?}");
    println!("{values:?}");
}`, 'filter yields references, so the closure sees &&i32 and the map closure sees &i32. iter borrows the vector, which is why values is still printable afterward.'),
      rust(String.raw`fn main() {
    let inputs = ["1", "x", "3"];
    let parsed: Result<Vec<i32>, _> = inputs
        .iter()
        .map(|text| text.parse::<i32>())
        .collect();
    match parsed {
        Ok(values) => println!("{values:?}"),
        Err(_) => println!("invalid"),
    }
}`, 'Collecting into Result short-circuits at the first parse failure. The pipeline does not need a manual loop or a mutable error flag.'),
      broken(String.raw`fn main() {
    let values = vec![1, 2, 3];
    let doubled: Vec<i32> = values.into_iter().map(|value| value * 2).collect();
    println!("{values:?}");
}`, 'E0382: borrow of moved value: `values`. into_iter consumes the vector, so the later print cannot use it. Use iter() and dereference, or print before the pipeline.'),
      note('Under the hood: adapters are zero-sized descriptions', 'Most adapters are small structs holding the previous iterator and a closure. `map` stores a closure; `filter` stores a predicate; neither loops until a consumer calls `next`. The chain is a nested state machine, and each `next` call threads through the layers. The optimizer often inlines the whole chain, which is why iterator code can match a hand-written loop. `collect` uses size hints to reserve capacity when it can. Lazy does not mean free: a closure that allocates still allocates, and a chain with several passes still performs each pass.'),
      drill([
        'Take a vector and produce a Vec of squares with iter, map, and collect; then print the original to prove it was borrowed.',
        'Rewrite a manual index loop that sums only odd values as filter plus sum.',
        'Collect `["1", "x", "3"]` into `Result<Vec<i32>, _>` and inspect which input stops the pipeline.',
        'Use filter_map to parse only the valid values and count them; explain why this is not the same as collecting a Result.'
      ]),
      lab(
        'Lab · Filter, then square',
        'Turn the loop into an iterator pipeline that keeps even values and squares them. The program should print [4, 16].',
        String.raw`let values = vec![1, 2, 3, 4, 5];
let mut output = Vec::new();
for value in values {
    if value % 2 == 0 {
        output.push(value);
    }
}
println!("{output:?}");`,
        '[4, 16]',
        ['A filter keeps only even values.', 'A map transforms each remaining value.', 'Collect the result into a Vec<i32>.'],
        String.raw`let values = vec![1, 2, 3, 4, 5];
let output: Vec<i32> = values
    .iter()
    .filter(|value| **value % 2 == 0)
    .map(|value| value * value)
    .collect();
println!("{output:?}");`,
        'The pipeline preserves the order of the input and borrows values. Each stage describes one transformation, so the loop bookkeeping disappears.'
      ),
      lab(
        'Lab · Count the valid inputs',
        'The program should count how many of the inputs parse successfully. It should print 2, not panic on x.',
        String.raw`let inputs = ["1", "x", "3"];
let mut total = 0;
for input in inputs {
    total += input.parse::<i32>().unwrap();
}
println!("{total}");`,
        '2',
        ['Parsing returns a Result that can fail.', 'filter_map turns each item into Some(value) or None.', 'Count the remaining items with count().'],
        String.raw`let inputs = ["1", "x", "3"];
let valid = inputs
    .iter()
    .filter_map(|input| input.parse::<i32>().ok())
    .count();
println!("{valid}");`,
        'filter_map expresses “skip the irrelevant inputs” without panicking. If the invalid input were an error instead, collecting into Result would be the honest choice.'
      ),
      quiz('When does a map adapter actually execute its closure?', ['When map is called', 'When a consumer requests an item', 'When the program starts', 'When collect allocates its first byte'], 1, 'Adapters are lazy; the consumer drives next and therefore drives the closures.'),
      quiz('What does collect::<Result<Vec<i32>, _>>() do with a failing parse?', ['Skips the failure and keeps going', 'Returns the first error and stops collecting', 'Puts a zero in the vector', 'Panics'], 1, 'The Result collection short-circuits on the first Err, preserving the error type.'),
      retrieval('Explain the difference between `iter`, `iter_mut`, and `into_iter`, and which one a pipeline should use if it must return owned Strings.', 'iter yields shared references and leaves the collection usable. iter_mut yields exclusive references and allows mutation. into_iter consumes the collection and yields owned values. A pipeline that must return owned Strings should use into_iter when the source is no longer needed, or clone explicitly while borrowing if it is. The choice is an ownership decision at the start of the chain, not a detail inside map.', 'Name who owns the collection after the pipeline finishes.'),
      mission([
        'Minutes 0-10: run both correct examples and add a print after the borrowed pipeline to prove the vector survives.',
        'Minutes 10-25: rewrite one loop from an earlier mission as adapters plus a consumer.',
        'Minutes 25-40: complete both labs and explain why filter_map is not a Result collection.',
        'Minutes 40-50: solve the even-squares problem with one iterator pipeline and no output buffer mutation.',
        'Minutes 50-60: answer the retrieval prompt and name one case where a loop is clearer than a chain.'
      ]),
      bookMap('chapter 13', 'Chapter 13 covers closures, iterators, and the performance of iterator chains.'),
    ],
    checkpoint: checkpoint(
      'Make the pipeline sum the squares of odd values. The program should print 35.',
      String.raw`let total: i32 = [1, 2, 3, 4, 5]
    .iter()
    .filter(|value| **value % 2 == 0)
    .map(|value| value * value)
    .sum();
println!("{total}");`,
      '35',
      ['Odd values have remainder 1 when divided by 2.', 'The filter predicate receives a reference to the item.', 'Squares are 1, 9, and 25.'],
      String.raw`let total: i32 = [1, 2, 3, 4, 5]
    .iter()
    .filter(|value| **value % 2 == 1)
    .map(|value| value * value)
    .sum();
println!("{total}");`
    ),
    problem: 'rlb-even-squares'
  },
  {
    id: 'rlm-14-smart-pointers',
    title: 'Mission 14 · Smart pointers and shared state',
    summary: 'Choose Box, Rc, RefCell, and Cow from the ownership problem rather than from the type name. Learn indirection, shared ownership, runtime borrow checks, and the cost of each escape hatch.',
    level: 'intermediate',
    minutes: 60,
    language: 'rust',
    tags: ['Rust', 'Box', 'Rc', 'RefCell', 'Cow', 'Ownership'],
    objectives: [
      'Use Box to give a recursive type a finite size and to move large values behind a pointer.',
      'Explain when Rc is appropriate, how Rc::clone differs from a deep clone, and why RefCell adds runtime checks.',
      'Choose Cow or an owned value when a borrow cannot outlive its source.'
    ],
    sections: [
      p('A smart pointer is a value that owns another value and adds behaviour on top of the pointer. `Box<T>` owns a heap allocation, gives the pointee a stable address, and makes a recursive type finite: an enum variant that contains `Box<Tree>` stores a pointer instead of another Tree inline. `Rc<T>` adds shared ownership with a reference count, so several owners can keep the same allocation alive; the count is not atomic, so Rc is for single-threaded sharing. `Arc<T>` is the thread-safe counterpart. The pointer type is a statement about who may own the value and what the program is allowed to do with it.'),
      p('Ownership and mutability are separate decisions. Rc lets you share ownership but does not let you mutate through a shared Rc. If shared mutation is genuinely required, `Rc<RefCell<T>>` combines shared ownership with a runtime borrow checker: `borrow()` returns a shared guard, `borrow_mut()` returns an exclusive guard, and trying to hold both at once panics. That panic is the trade: the compiler could not prove exclusivity, so the program checks at runtime. Reach for RefCell when the borrowing pattern is dynamic or interior mutability is required by an API; do not use it to silence a borrow error you have not understood.'),
      p('A deep clone of a String copies its bytes. `Rc::clone` copies only the pointer and increments the count, which is O(1) and leaves both handles pointing at the same allocation. The `Rc` name is easy to misread: `value.clone()` on an `Rc<T>` is a shallow handle clone, not a clone of T. If you need a separate T, call `(*value).clone()` or `Rc::try_unwrap` when there is exactly one owner. Strong counts, weak counts, and cycles matter: two Rc values pointing at each other keep the count above zero forever. Weak references break cycles when the relationship is not ownership.'),
      p('`Cow<\'a, str>` means clone-on-write: it holds either a borrowed `&str` or an owned String, and `to_mut()` clones only when mutation is requested. It is useful when most inputs can be returned unchanged and only some need allocation. The lifetime parameter is the price: a Cow cannot outlive the borrowed data it may contain. When the result must be independent of the input, return an owned String and skip the complexity. Smart pointers are tools for specific ownership shapes, not a hierarchy of sophistication.'),
      rust(String.raw`enum Tree {
    Leaf(i32),
    Node(Box<Tree>, Box<Tree>),
}

fn total(tree: &Tree) -> i32 {
    match tree {
        Tree::Leaf(value) => *value,
        Tree::Node(left, right) => total(left) + total(right),
    }
}

fn main() {
    let tree = Tree::Node(
        Box::new(Tree::Leaf(2)),
        Box::new(Tree::Leaf(4)),
    );
    println!("{}", total(&tree));
}`, 'Without Box, Node would contain two Trees inline and the type would have infinite size. Box breaks the recursion by storing a pointer.'),
      rust(String.raw`use std::cell::RefCell;
use std::rc::Rc;

fn main() {
    let value = Rc::new(RefCell::new(1));
    let shared = Rc::clone(&value);
    *shared.borrow_mut() += 1;
    println!("{} {}", value.borrow(), Rc::strong_count(&value));
}`, 'Rc shares ownership; RefCell allows mutation through a shared handle. The runtime guard enforces the same exclusivity rule the compiler enforces for &mut.'),
      broken(String.raw`enum List {
    Cons(i32, List),
    Nil,
}

fn main() {
    let list = List::Cons(1, List::Nil);
    println!("{}", matches!(list, List::Cons(_, _)));
}`, 'E0072: recursive type List has infinite size. A Cons stores another List directly, so the compiler cannot compute a finite layout. Use Box<List> in the recursive field.'),
      note('Under the hood: counts, guards, and heap layout', 'Box is a single non-null pointer with ownership; dereferencing is a load. Rc stores strong and weak counts next to the value in a heap allocation; cloning increments the strong count, dropping decrements it, and the value is freed when both counts reach zero. RefCell stores a borrow flag and panics when a mutable borrow overlaps any other borrow. Arc uses atomic counters, which are correct across threads but more expensive than Rc’s plain counters. Cow stores an enum of borrowed and owned variants and clones only on to_mut.'),
      drill([
        'Build a recursive Tree with and without Box; read E0072 before adding the indirection.',
        'Clone an Rc and print Rc::strong_count before and after the clone; then drop the clone and print again.',
        'Create an Rc<RefCell<Vec<i32>>>, push through one handle, and read through another.',
        'Write a function returning Cow<str> that borrows a trimmed input when no change is needed and allocates only when it must.'
      ]),
      lab(
        'Lab · Give the tree a finite size',
        'The recursive Tree does not compile. Add the indirection it needs while keeping the total correct. The program should print 6.',
        String.raw`enum Tree {
    Leaf(i32),
    Node(Tree, Tree),
}

fn total(tree: &Tree) -> i32 {
    match tree {
        Tree::Leaf(value) => *value,
        Tree::Node(left, right) => total(left) + total(right),
    }
}

let tree = Tree::Node(Tree::Leaf(2), Tree::Leaf(4));
println!("{}", total(&tree));`,
        '6',
        ['A recursive enum variant cannot contain itself by value.', 'Box<Tree> stores a pointer and gives the enum a finite size.', 'Construct the children with Box::new.'],
        String.raw`enum Tree {
    Leaf(i32),
    Node(Box<Tree>, Box<Tree>),
}

fn total(tree: &Tree) -> i32 {
    match tree {
        Tree::Leaf(value) => *value,
        Tree::Node(left, right) => total(left) + total(right),
    }
}

let tree = Tree::Node(Box::new(Tree::Leaf(2)), Box::new(Tree::Leaf(4)));
println!("{}", total(&tree));`,
        'Box is indirection with ownership. It makes recursive data possible because the recursive field is pointer-sized, and the allocation lives until the Box is dropped.'
      ),
      lab(
        'Lab · Share a mutable counter',
        'The program needs shared ownership and mutation through a clone. Make it print 1.',
        String.raw`use std::rc::Rc;

let count = Rc::new(0);
let shared = Rc::clone(&count);
*shared += 1;
println!("{}", count);`,
        '1',
        ['Rc<i32> allows shared ownership, not mutation.', 'Wrap the integer in RefCell to get interior mutability.', 'borrow_mut() gives a mutable guard; dereference it to add one.'],
        String.raw`use std::cell::RefCell;
use std::rc::Rc;

let count = Rc::new(RefCell::new(0));
let shared = Rc::clone(&count);
*shared.borrow_mut() += 1;
println!("{}", count.borrow());`,
        'Rc answers “who owns this?” and RefCell answers “who may borrow it now?” Combining them is a deliberate runtime trade, not a default.'
      ),
      quiz('Why does a recursive enum need Box or another indirection?', ['To make it thread-safe', 'To give the recursive field a finite size', 'To clone it faster', 'To allow pattern matching'], 1, 'A value cannot contain itself by value; a pointer-sized field breaks the infinite layout.'),
      quiz('What is the difference between Rc::clone and cloning the inner value?', ['Rc::clone copies the pointer and increments the count', 'Rc::clone deep-copies the allocation', 'They are identical', 'Rc::clone requires a mutable borrow'], 0, 'Rc::clone is a shallow handle clone, O(1), while cloning the inner value duplicates its data.'),
      retrieval('You need two parts of a single-threaded program to share a Vec and both may push to it. Which combination of smart pointers expresses that, and what runtime failure must you accept?', 'Use Rc<RefCell<Vec<T>>>: Rc provides shared ownership of one allocation, and RefCell permits mutation through shared handles with runtime borrow checking. The cost is that overlapping borrows panic instead of being rejected at compile time, and Rc is not thread-safe. If the sharing crosses threads, replace Rc with Arc and use Mutex or another synchronization primitive.', 'Separate ownership from mutability before choosing the types.'),
      mission([
        'Minutes 0-10: run the recursive tree and the Rc<RefCell> example; change one value and predict the count.',
        'Minutes 10-25: add a third leaf to the tree and verify the total by hand.',
        'Minutes 25-40: complete both labs and explain what each pointer type contributed.',
        'Minutes 40-50: solve the shared-total problem and say where each RefCell borrow ends.',
        'Minutes 50-60: answer the retrieval prompt and name one place where Cow would avoid an allocation.'
      ]),
      bookMap('chapters 15 and 16.3', 'Chapter 15 covers Box, Rc, RefCell, and interior mutability; 16.3 covers shared-state concurrency with Arc and Mutex.'),
    ],
    checkpoint: checkpoint(
      'Make the program print 2 by sharing ownership of the same Rc. Do not deep-clone the integer.',
      String.raw`use std::rc::Rc;

let value = Rc::new(5);
let shared = value;
println!("{}", Rc::strong_count(&value));`,
      '2',
      ['Assigning an Rc moves it unless you clone the handle.', 'Rc::clone is the shallow clone that increments the strong count.', 'The original binding must remain usable for the final count.'],
      String.raw`use std::rc::Rc;

let value = Rc::new(5);
let shared = Rc::clone(&value);
println!("{}", Rc::strong_count(&value));`
    ),
    problem: 'rlb-shared-total'
  },
  {
    id: 'rlm-15-threads-macros',
    title: 'Mission 15 · Threads, channels, and macros',
    summary: 'Move owned work into threads, join it, and send values through channels without sharing unsafely. Then write a declarative macro that expands to ordinary Rust and know when a function is the better tool.',
    level: 'intermediate',
    minutes: 60,
    language: 'rust',
    tags: ['Rust', 'Threads', 'Channels', 'Macros', 'Concurrency'],
    objectives: [
      'Spawn threads with move closures, join handles, and reason about ownership across thread boundaries.',
      'Use mpsc channels for message passing and Arc<Mutex<T>> for shared mutable state.',
      'Write a small macro_rules macro and explain why a function would be insufficient at that call site.'
    ],
    sections: [
      p('A thread is an independent stack of execution. `thread::spawn` takes a closure and returns a `JoinHandle<T>`; the handle’s `join` waits for the thread to finish and returns the closure’s result. Spawning often requires a `move` closure because the thread may outlive the function that created it; without the move, the closure would borrow a local that could be dropped first. The compiler enforces this with E0373. Moving a value into a thread transfers ownership, so the main thread can no longer use that value unless it cloned an Rc/Arc handle or sent a copy.'),
      p('Message passing avoids shared mutable state. `mpsc::channel` creates a transmitter and a receiver; `send` moves a value into the channel, and `recv` blocks until a value arrives or every sender is dropped. Cloning the transmitter lets several producers feed one consumer. The receiver is not Sync, so it is usually owned by one thread. When the last sender goes out of scope, the channel closes and iteration over the receiver ends. This shutdown rule is a feature: the receiver does not need a separate “done” flag if the senders’ lifetimes are designed correctly.'),
      p('Shared state uses `Arc<Mutex<T>>` in the simplest cross-thread case. Arc is the atomic reference count that can cross threads; Mutex ensures only one thread accesses T at a time. `lock()` returns a guard that releases the mutex when dropped, including during unwinding. Keep the guard’s scope as short as possible: holding a lock while doing I/O or calling arbitrary code serializes the whole program and invites deadlocks. If threads only need to send results, channels are usually simpler than a shared Mutex. Reach for shared state when many threads must observe and update the same structure, not merely report a result.'),
      p('A declarative macro matches syntax and expands to Rust. `macro_rules!` patterns can bind expressions, types, identifiers, or token trees, and repetition such as `$( $item:expr ),*` builds a sequence. Macros are appropriate when the call site needs syntax a function cannot accept, when you are generating repeated implementations, or when a literal must be embedded in a way that preserves type information. A function is usually better: it has a type signature, participates in name resolution, can be documented normally, and produces better errors. Macros are compile-time code generation, not runtime magic, and they are harder to debug.'),
      rust(String.raw`use std::thread;

fn main() {
    let first = thread::spawn(|| 20);
    let second = thread::spawn(|| 22);
    let total = first.join().unwrap() + second.join().unwrap();
    println!("{total}");
}`, 'Each closure returns an integer. join waits for the thread and unwraps its result; the two sums are combined on the main thread.'),
      rust(String.raw`use std::sync::mpsc;
use std::thread;

fn main() {
    let (sender, receiver) = mpsc::channel();
    thread::spawn(move || {
        sender.send(7).unwrap();
    });
    println!("{}", receiver.recv().unwrap());
}`, 'The transmitter moves into the worker. When the worker ends, the sender is dropped, but the value was already sent and recv returns it.'),
      broken(String.raw`use std::thread;

fn main() {
    let name = String::from("rust");
    let worker = thread::spawn(|| println!("{name}"));
    worker.join().unwrap();
}`, 'E0373: closure may outlive the current function, but it borrows name. Add move so the closure owns the String; otherwise the thread could outlive the binding.'),
      note('Under the hood: stacks, channels, and expansion', 'Each spawned thread gets its own stack and is scheduled by the operating system. The closure and its captured values are moved into a heap-allocated context for the new thread. An mpsc channel is a queue with a sender count; recv blocks on an internal condition variable, and dropping the last sender wakes the receiver with a disconnect. Arc’s count is atomic, so cloning and dropping are safe across threads but more expensive than Rc’s non-atomic count. A macro expands before type checking: macro_rules matches token trees, then the generated tokens are parsed as ordinary Rust. Hygiene prevents most accidental name capture, but not all; keep expansions small and readable.'),
      drill([
        'Spawn two threads that return different integers, join both, and print their sum.',
        'Create an mpsc channel, send three values from one worker, and receive them in a loop until the channel closes.',
        'Wrap a counter in Arc<Mutex<i32>> and increment it from two threads; compare with sending partial sums through a channel.',
        'Write a macro that builds a pair from two expressions; then write the same operation as a function and compare the call sites.'
      ]),
      lab(
        'Lab · Join both workers',
        'The second worker is spawned but never joined. Make the program print 42.',
        String.raw`use std::thread;

let first = thread::spawn(|| 20);
let second = thread::spawn(|| 22);
println!("{}", first.join().unwrap());`,
        '42',
        ['Each handle owns the result of one thread.', 'join returns a Result; unwrap gets the integer.', 'Add the two joined values before printing.'],
        String.raw`use std::thread;

let first = thread::spawn(|| 20);
let second = thread::spawn(|| 22);
let total = first.join().unwrap() + second.join().unwrap();
println!("{total}");`,
        'Spawning is not the same as waiting. A JoinHandle is the proof that the thread exists; joining is how its result becomes available to the parent.'
      ),
      lab(
        'Lab · A pair macro',
        'The macro expands to a sum, but the call site destructures a tuple. Make the program print 3 4.',
        String.raw`macro_rules! pair {
    ($left:expr, $right:expr) => {
        $left + $right
    };
}

let (left, right) = pair!(3, 4);
println!("{left} {right}");`,
        '3 4',
        ['A tuple expression is written with parentheses and a comma.', 'The macro should preserve both expressions, not combine them.', 'The expansion must match the pattern on the left of the let.'],
        String.raw`macro_rules! pair {
    ($left:expr, $right:expr) => {
        ($left, $right)
    };
}

let (left, right) = pair!(3, 4);
println!("{left} {right}");`,
        'A macro returns syntax, and that syntax has to fit the call site. Returning a tuple instead of a sum makes the destructuring pattern valid.'
      ),
      quiz('Why does a thread closure often need the move keyword?', ['Threads cannot borrow values', 'The closure may outlive the function whose locals it captures', 'move makes the closure faster', 'It prevents panics'], 1, 'The thread may run after the creating function returns, so captured values must be owned rather than borrowed.'),
      quiz('When does iteration over an mpsc receiver end?', ['When the queue is empty', 'When every sender is dropped', 'When the receiver calls close', 'After ten seconds'], 1, 'The channel closes when the last sender is dropped, which lets a receiver loop terminate without a separate signal.'),
      retrieval('You need two worker threads to add their partial sums to one total. Compare a channel solution with an Arc<Mutex<i32>> solution and state one advantage of each.', 'A channel lets each worker own its partial sum and send it to the main thread; the main thread joins or receives and adds, so no lock is shared and the data flow is explicit. Arc<Mutex<i32>> lets both workers update one shared counter directly, which is convenient when many updates target the same structure but serializes those updates and risks lock contention or deadlock. Channels are usually better for reporting results; shared state is better for genuinely shared mutable data.', 'Ask whether the threads need to see the same value while running or only report a result.'),
      mission([
        'Minutes 0-10: run the thread and channel examples; add a second send and receive.',
        'Minutes 10-25: write a worker that sums a chunk and sends the result; join the sender first, then receive.',
        'Minutes 25-40: complete both labs and explain why the move keyword or tuple expansion was required.',
        'Minutes 40-50: solve the parallel-sum problem and check that the result does not depend on join order.',
        'Minutes 50-60: answer the retrieval prompt and name one task where a macro is genuinely better than a function.'
      ]),
      bookMap('chapters 16 and 20.5', 'Chapter 16 covers threads, channels, and shared state; 20.5 covers macro_rules.'),
    ],
    checkpoint: checkpoint(
      'The closure does not compile because it borrows the Arc. Make both threads increment the counter. The program should print 20.',
      String.raw`use std::sync::{Arc, Mutex};
use std::thread;

let counter = Arc::new(Mutex::new(0));
let mut handles = Vec::new();
for _ in 0..2 {
    let shared = Arc::clone(&counter);
    handles.push(thread::spawn(|| {
        *shared.lock().unwrap() += 10;
    }));
}
for handle in handles {
    handle.join().unwrap();
}
println!("{}", counter.lock().unwrap());`,
      '20',
      ['The spawned closure may outlive the loop iteration.', 'Add move so shared is owned by the closure.', 'Each worker adds 10 through the mutex guard.'],
      String.raw`use std::sync::{Arc, Mutex};
use std::thread;

let counter = Arc::new(Mutex::new(0));
let mut handles = Vec::new();
for _ in 0..2 {
    let shared = Arc::clone(&counter);
    handles.push(thread::spawn(move || {
        *shared.lock().unwrap() += 10;
    }));
}
for handle in handles {
    handle.join().unwrap();
}
println!("{}", counter.lock().unwrap());`
    ),
    problem: 'rlb-parallel-sum'
  },
  {
    id: 'rlm-16-capstone',
    title: 'Mission 16 · Capstone: a compiler-guided report',
    summary: 'Build a small report pipeline that parses records, rejects malformed input, aggregates with a map, and emits deterministic output. Use errors, ownership, iterators, and tests as one design rather than separate topics.',
    level: 'intermediate',
    minutes: 75,
    language: 'rust',
    tags: ['Rust', 'Capstone', 'Parsing', 'BTreeMap', 'Errors', 'Tests'],
    objectives: [
      'Design a small internal API whose error type names the ways parsing can fail.',
      'Aggregate records with a BTreeMap and produce output that is stable regardless of input order.',
      'Explain where ownership, borrowing, and allocation change as data crosses each boundary.'
    ],
    sections: [
      p('A capstone is where separate rules stop being separate. The report tool reads lines of the form `name:amount`, rejects malformed lines, sums amounts per name, and prints a deterministic result. Each requirement touches a different part of Rust: parsing returns a Result, the optional colon is an Option, the map owns its keys, the iterator pipeline consumes the map, and formatting allocates the output String. The design question is not “which syntax do I remember?” but “what should each boundary own, and what should it refuse to accept?”'),
      p('Start with the smallest internal contract. `parse_record(line: &str) -> Result<(&str, i32), RecordError>` borrows the name from the input and returns a small error enum for the two realistic failures: no colon and an invalid amount. The caller can decide whether a malformed line is fatal, skipped, or counted. If the whole report should fail on the first bad line, collect into `Result`; if malformed lines are noise, use `filter_map` or an explicit `continue`. Making that policy visible is more important than choosing the shortest implementation. A library should not silently discard errors the caller might care about.'),
      p('Aggregate with a `BTreeMap<String, i32>` when output order is part of the contract. A HashMap is faster on average but iteration order is not guaranteed; sorting afterward restores determinism at the cost of an extra pass. The entry API expresses “insert a default, then mutate” in one lookup. Choosing `or_insert(0)` and adding avoids the classic bug of overwriting the first amount with the second. Own the key by converting `&str` to String because the map outlives the line buffer; borrow the amount only long enough to parse it. Every allocation in the map is justified by the lifetime of the data.'),
      p('Test the pipeline at three levels. A parser test checks a valid record and each error variant. An aggregation test feeds several lines and asserts the exact formatted output. An integration-style test exercises the whole `run(lines) -> Result<String, ReportError>` function, including the decision to skip malformed records. The tests are the specification of the boundary: they make it hard to accidentally change duplicate handling or output order. Once those tests pass, the implementation can be refactored—HashMap plus sort, BTreeMap, or a streaming writer—without changing the contract. That is the difference between code that happens to work and a system that can be maintained.'),
      rust(String.raw`#[derive(Debug)]
enum RecordError {
    MissingColon,
    BadAmount,
}

fn parse_record(line: &str) -> Result<(&str, i32), RecordError> {
    let (name, amount) = line.split_once(':').ok_or(RecordError::MissingColon)?;
    let amount = amount.parse().map_err(|_| RecordError::BadAmount)?;
    Ok((name, amount))
}

fn main() {
    println!("{:?}", parse_record("ada:7"));
    println!("{:?}", parse_record("bad"));
}`, 'The parser borrows the name from the input and returns a small error enum. The caller can choose whether to skip or propagate; the parser does not decide policy.'),
      rust(String.raw`use std::collections::BTreeMap;

fn report(lines: &[&str]) -> String {
    let mut totals = BTreeMap::new();
    for line in lines {
        if let Some((name, amount)) = line.split_once(':') {
            if let Ok(amount) = amount.parse::<i32>() {
                *totals.entry(name.to_string()).or_insert(0) += amount;
            }
        }
    }
    totals
        .into_iter()
        .map(|(name, total)| format!("{name}={total}"))
        .collect::<Vec<_>>()
        .join(";")
}

fn main() {
    println!("{}", report(&["ada:2", "rust:3", "ada:5"]));
}`, 'The entry API accumulates instead of overwriting. BTreeMap makes the final order deterministic, and join builds the output once.'),
      broken(String.raw`fn main() {
    let value: i32 = "not a number".parse()?;
    println!("{value}");
}`, 'E0277: the `?` operator cannot be used in a function returning (). main is a function like any other; return Result from it, or handle the error with match/unwrap.'),
      note('Under the hood: boundaries, allocation, and determinism', 'A parsing boundary is where untrusted text becomes typed data. Returning borrowed names avoids allocation until the map needs an owned key. BTreeMap stores keys in sorted order and has O(log n) lookup; HashMap has O(1) average lookup but nondeterministic iteration. The formatted output allocates once for each entry and once for the final join. If the report were large, a streaming writer could avoid the intermediate Vec, but the contract would still need to define ordering. Determinism is a design property, not a formatting accident.'),
      drill([
        'Write parse_record and call it with a valid line, a missing colon, and a non-numeric amount.',
        'Change the aggregation from BTreeMap to HashMap plus sort; verify the output is identical.',
        'Add a test that feeds duplicate names and asserts that amounts are summed, not replaced.',
        'Refactor run to return Result and decide whether one malformed line should fail the whole report or be skipped.'
      ]),
      lab(
        'Lab · Parse one record safely',
        'parse_record should return an error for a missing colon or a bad amount instead of panicking. The program should print ada 7 true.',
        String.raw`fn parse_record(line: &str) -> Result<(&str, i32), String> {
    let (name, amount) = line.split_once(':').unwrap();
    let amount = amount.parse::<i32>().unwrap();
    Ok((name, amount))
}

let ok = parse_record("ada:7").unwrap();
let bad = parse_record("bad").is_err();
println!("{} {} {}", ok.0, ok.1, bad);`,
        'ada 7 true',
        ['split_once returns Option<(&str, &str)>.', 'ok_or turns None into an error you choose.', 'map_err converts ParseIntError into your String error.'],
        String.raw`fn parse_record(line: &str) -> Result<(&str, i32), String> {
    let (name, amount) = line
        .split_once(':')
        .ok_or_else(|| String::from("missing colon"))?;
    let amount = amount
        .parse::<i32>()
        .map_err(|_| String::from("bad amount"))?;
    Ok((name, amount))
}

let ok = parse_record("ada:7").unwrap();
let bad = parse_record("bad").is_err();
println!("{} {} {}", ok.0, ok.1, bad);`,
        'The parser now turns each failure into a value. The caller can skip, report, or propagate without the parser panicking on ordinary input.'
      ),
      lab(
        'Lab · Accumulate the report',
        'The report currently overwrites ada’s first amount. Make it sum duplicates and print ada=7;rust=3.',
        String.raw`use std::collections::BTreeMap;

let lines = ["ada:2", "rust:3", "ada:5", "bad"];
let mut totals = BTreeMap::new();
for line in lines {
    if let Some((name, amount)) = line.split_once(':') {
        if let Ok(amount) = amount.parse::<i32>() {
            totals.insert(name.to_string(), amount);
        }
    }
}
let report = totals
    .into_iter()
    .map(|(name, total)| format!("{name}={total}"))
    .collect::<Vec<_>>()
    .join(";");
println!("{report}");`,
        'ada=7;rust=3',
        ['insert replaces an existing value.', 'entry gives you a mutable slot for the key.', 'Start the slot at zero and add the parsed amount.'],
        String.raw`use std::collections::BTreeMap;

let lines = ["ada:2", "rust:3", "ada:5", "bad"];
let mut totals = BTreeMap::new();
for line in lines {
    if let Some((name, amount)) = line.split_once(':') {
        if let Ok(amount) = amount.parse::<i32>() {
            *totals.entry(name.to_string()).or_insert(0) += amount;
        }
    }
}
let report = totals
    .into_iter()
    .map(|(name, total)| format!("{name}={total}"))
    .collect::<Vec<_>>()
    .join(";");
println!("{report}");`,
        'Accumulation is not insertion. The entry API makes the default and the update one operation, so duplicate names add instead of replacing.'
      ),
      quiz('Why does the parser return a borrowed &str for the name rather than an owned String?', ['Borrowing is always faster', 'The caller may not need to keep the name after parsing', 'String cannot be returned from a function', 'It makes the error type smaller'], 1, 'The parser does not decide storage policy. It can borrow while the input lives; the map converts to String only when it needs to outlive the line.'),
      quiz('Why is BTreeMap a good fit for the report?', ['It has O(1) lookup', 'Its iteration order is sorted and deterministic', 'It allows duplicate keys', 'It never allocates'], 1, 'Sorted iteration makes the output stable without a separate sort pass. HashMap would need sorting afterward.'),
      retrieval('Design the signature and error policy for a report function that reads lines. What should it own, what should it borrow, and when should one bad line stop the whole report?', 'A useful shape is `fn report(lines: &[String]) -> Result<String, ReportError>`, borrowing the input and owning the formatted output. The parser can return a small error enum; report decides whether a line error is fatal. If partial results are useful, skip malformed lines and document that policy; if data integrity matters, return the first error. Either way, duplicate handling and output ordering belong in the contract and in tests.', 'Decide the policy before choosing filter_map or collect::<Result<...>>.'),
      mission([
        'Minutes 0-15: write parse_record and exercise all three outcomes in a match.',
        'Minutes 15-35: build the aggregation with BTreeMap and entry, then verify duplicate names.',
        'Minutes 35-55: complete both labs and add one test for empty input and one for malformed input.',
        'Minutes 55-70: solve the capstone-report problem and check that output order is stable.',
        'Minutes 70-75: answer the retrieval prompt and state the one policy decision you would document first.'
      ]),
      bookMap('chapters 8, 9, and 13', 'This capstone combines collections (8), error handling (9), and iterators (13).'),
    ],
    checkpoint: checkpoint(
      'The accumulator starts each key at the current amount and never adds. Make it print 10.',
      String.raw`use std::collections::BTreeMap;

let lines = ["x:4", "x:6"];
let mut totals = BTreeMap::new();
for line in lines {
    let (name, amount) = line.split_once(':').unwrap();
    let amount = amount.parse::<i32>().unwrap();
    totals.insert(name, amount);
}
println!("{}", totals["x"]);`,
      '10',
      ['insert replaces the previous value for a key.', 'entry returns a slot you can mutate.', 'Use or_insert(0) and add the amount to the slot.'],
      String.raw`use std::collections::BTreeMap;

let lines = ["x:4", "x:6"];
let mut totals = BTreeMap::new();
for line in lines {
    let (name, amount) = line.split_once(':').unwrap();
    let amount = amount.parse::<i32>().unwrap();
    *totals.entry(name).or_insert(0) += amount;
}
println!("{}", totals["x"]);`
    ),
    problem: 'rlb-capstone-report'
  }
];
