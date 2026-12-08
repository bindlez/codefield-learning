import { p, go, broken, shell, file, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint, seminar } from './shared.js';

export const tutorials = [
  seminar({
    id: 'god-31-reflection',
    number: 31,
    title: 'Reflection is a runtime type inspection',
    summary: 'Use reflect to inspect types and tags, mutate only addressable values, and keep reflection behind a small, tested boundary.',
    tags: ['Reflection', 'Runtime types', 'Tags', 'Encoding'],
    objectives: [
      'Inspect a value’s type, kind, fields, and struct tags with reflect.',
      'Set a value only through an addressable pointer and check CanSet.',
      'Decide when reflection is justified and how to contain its complexity.'
    ],
    body: [
      p('Reflection lets a program inspect types and values at run time. `reflect.TypeOf(v)` returns a Type describing the dynamic type; `reflect.ValueOf(v)` returns a Value holding the data. `Kind` is the underlying representation (struct, slice, ptr, int), while `Type` is the named type. `NumField`, `Field`, and `Tag` expose struct metadata. This is how encoding/json, database/sql scanners, and validation libraries map between Go values and external formats. It is powerful, slow relative to direct code, and easy to get wrong.' ),
      p('A `reflect.Value` is not always settable. A value obtained from an interface or a non-pointer is read-only; `CanSet` reports whether assignment is allowed. To mutate, start from a pointer, call `Elem`, and verify the kind. `SetInt`, `SetString`, and `Set` require compatible types. A panic from reflection is a runtime failure, not a compile error, so validate kinds and types before setting. Keep the checks close to the operation and return an error rather than panicking in a library.' ),
      go(String.raw`package main

import (
    "fmt"
    "reflect"
)

type User struct {
    ID   int    ` + "`json:\"id\" db:\"user_id\"`" + `
    Name string ` + "`json:\"name\"`" + `
}

func main() {
    t := reflect.TypeOf(User{})
    fmt.Println(t.Name(), t.Kind(), t.NumField())
    field, _ := t.FieldByName("ID")
    fmt.Println(field.Tag.Get("json"), field.Tag.Get("db"))
}`, 'Type metadata includes the struct name, kind, field count, and tags. The tags are strings; parsing their syntax is the caller’s job.'),
      go(String.raw`package main

import (
    "fmt"
    "reflect"
)

func setInt(target any, value int) error {
    v := reflect.ValueOf(target)
    if v.Kind() != reflect.Pointer || v.IsNil() {
        return fmt.Errorf("target must be a non-nil pointer")
    }
    elem := v.Elem()
    if elem.Kind() != reflect.Int || !elem.CanSet() {
        return fmt.Errorf("target must point to a settable int")
    }
    elem.SetInt(int64(value))
    return nil
}

func main() {
    n := 0
    fmt.Println(setInt(&n, 7), n)
    fmt.Println(setInt(n, 8) != nil)
}`, 'The function checks pointer, nil, kind, and CanSet before writing. The failure is returned as an error, not a panic.'),
      p('Reflection has a cost: dynamic dispatch, allocation, and a lot of code that the compiler cannot type-check for you. Use it at the edges where the shape is genuinely dynamic: encoding, dependency injection, ORM mapping, or a generic validation framework. Do not use it to avoid designing an interface or a generic function. A reflective implementation should have a small surface, extensive tests, and a fast path for common concrete types where performance matters.' ),
      p('Struct tags are metadata, not behavior. A tag is a raw string with a conventional `key:"value"` syntax; `StructTag.Get` parses it, and malformed tags are silently ignored or return empty. Define the tag key in one place, document it, and validate it in tests. A tag rename is a wire-format change if an encoder uses it. Do not put secrets or executable instructions in tags. Tags are visible in the binary and in documentation tools.' ),
      p('Reflection and interfaces solve different problems. An interface provides dynamic dispatch over a fixed method set, checked at compile time. Reflection inspects arbitrary types and fields at run time, with no compile-time guarantee. Prefer an interface when the behavior is known; prefer reflection when the shape is data-driven. If you need both, define a small interface for the common path and fall back to reflection only for types that do not implement it. That keeps the hot path fast and the dynamic path contained.' ),
      p('A reflective mapper should build its field index once per type, not call FieldByName on every value. Resolve the type to a plan: field index, wire name, offset or setter, and a validation rule. Cache that plan by reflect.Type. Then the hot path iterates a slice instead of searching names and reparsing tags. This is how encoders and ORMs keep reflection tolerable. Cache invalidation is trivial because a type is immutable for the life of the process, but the cache must be concurrency-safe.' ),
      go(String.raw`package main

import (
    "fmt"
    "reflect"
)

type User struct {
    ID   int    ` + "`json:\"id\"`" + `
    Name string ` + "`json:\"name\"`" + `
}

func fieldIndex(t reflect.Type) map[string]int {
    plan := make(map[string]int, t.NumField())
    for i := 0; i < t.NumField(); i++ {
        field := t.Field(i)
        name := field.Tag.Get("json")
        if name == "" {
            name = field.Name
        }
        plan[name] = i
    }
    return plan
}

func main() {
    plan := fieldIndex(reflect.TypeOf(User{}))
    fmt.Println(plan["id"], plan["name"])
}`, 'The plan maps a wire name to a field index once. A real encoder would cache this map by type and reuse it for every value.'),
      p('Embedded fields complicate the plan. Promotion is not textual flattening; an ambiguous name at the same depth is not promoted, and a shallower field wins over a deeper one. `reflect.VisibleFields` returns the fields visible through embedding, but you still have to handle conflicts and tags. Do not invent a different rule from encoding/json unless you can explain why. If the mapping is central to the application, write contract tests with embedded and conflicting structs, not just flat ones.' ),
      quiz('Why cache a field plan by reflect.Type?', ['Types change at run time', 'Field lookup and tag parsing are repeated work that can be done once per immutable type', 'It makes reflection type-safe', 'It avoids the garbage collector'], 1, 'A type is stable for the process lifetime, so a resolved plan can be reused safely and guarded by a mutex or sync.Map.'),
      broken(String.raw`package main

import (
    "fmt"
    "reflect"
)

func main() {
    t := reflect.TypeOf()
    fmt.Println(t)
}`, 'compile error: not enough arguments in call to reflect.TypeOf. It needs a value whose dynamic type you want to inspect.'),
      note('Reflection can see unexported fields but not set them', '`reflect` can read the type and value of an unexported field in some cases, but `CanSet` is false and `Interface()` panics for values obtained from unexported fields. Do not use reflection to bypass encapsulation; it is fragile and may be restricted by future runtime checks. If a package needs to expose data, provide an exported method or a DTO. Reflection is for legitimate generic machinery, not for reaching into another package’s private state.', 'warn'),
      quiz('What is the difference between Type and Kind?', ['They are the same', 'Type is the named type; Kind is the underlying representation', 'Kind is only for structs', 'Type is only for pointers'], 1, 'A named type `User` has Kind struct but Type User; aliases and defined types share a kind.'),
      quiz('When can a reflect.Value be set?', ['Always', 'When it is addressable and CanSet reports true', 'When it is an interface', 'Only for strings'], 1, 'Settability requires an addressable value, usually obtained through a non-nil pointer’s Elem.'),
      quiz('When is reflection the right tool?', ['To replace every interface', 'For data-driven encoding or mapping at a boundary', 'For ordinary business logic', 'To improve compile-time safety'], 1, 'Reflection fits dynamic shapes at boundaries; direct code or interfaces are better for known behavior.'),
      lab(
        'Deep Lab · Read a struct tag',
        'Print the `json` tag of a field named Name in a struct with tag `json:"name"`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Print the 'json' tag of a field named Name in a struct with tag 'json:\"name\"'.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'name',
        ['Use field.Tag.Get("json").', 'Print the returned string.'],
        'package main\n\nimport (\n    "fmt"\n    "reflect"\n)\n\ntype User struct {\n    Name string `json:"name"`\n}\n\nfunc main() {\n    field, _ := reflect.TypeOf(User{}).FieldByName("Name")\n    fmt.Println(field.Tag.Get("json"))\n}',
        'Tags are metadata attached to struct fields. Reflection reads them; the encoder decides what they mean.'
      )
    ],
    underHood: 'A reflect.Type is an interface over runtime type metadata. A reflect.Value holds a type pointer, a data pointer, and flags for addressability and read-only status. Interface values and reflect.Values can allocate when the concrete value does not fit in a word. Method calls through reflection use the same itab lookup as interfaces, plus argument packing. The compiler cannot inline or devirtualize a reflective call, which is why hot paths avoid it.',
    compare: 'Java reflection exposes classes, fields, and methods with annotations; Python’s getattr/setattr is dynamic by default; Rust has limited runtime reflection via Any and derives. Go’s reflect is deliberately explicit and tag-oriented, with no runtime code generation. It is enough for encoders and mappers, but not a general metaprogramming system.',
    retrieval: {
      prompt: 'A reflective setter panics with “reflect: reflect.Value.SetInt using unaddressable value.” What are the two likely causes and the fix?',
      answer: 'The value was obtained from a non-pointer (so it is not addressable), or the code called Elem on something that is not a pointer. The fix is to accept a non-nil pointer, call ValueOf(ptr).Elem(), verify CanSet, and only then call SetInt. A value from an interface or a struct field copied by value is not settable.',
      hint: 'Settability starts with a pointer and ends with CanSet.'
    },
    drill: [
      'Print the type, kind, and field count of a struct.',
      'Read two tags from one field and print them.',
      'Write a setter that rejects a non-pointer and a wrong kind.',
      'Benchmark a reflective field read against a direct read.'
    ],
    agenda: [
      'Minutes 0–20: run the type metadata example and inspect each result.',
      'Minutes 20–45: build a safe setter with CanSet checks.',
      'Minutes 45–70: parse a struct tag and validate its syntax.',
      'Minutes 70–95: solve tag-name and handle a missing tag.',
      'Minutes 95–120: answer the retrieval prompt and decide whether one reflective helper should be an interface.'
    ],
    book: 'chapter 12.1–12.3 and the reflect package documentation',
    checkpoint: checkpoint(
      'Print the kind of an int value using reflect.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Print the kind of an int value using reflect.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'int',
      ['TypeOf returns a Type.', 'Kind reports the underlying representation.'],
      'package main\n\nimport (\n    "fmt"\n    "reflect"\n)\n\nfunc main() {\n    fmt.Println(reflect.TypeOf(1).Kind())\n}'
    ),
    problem: 'god-tag-name'
  }),

  seminar({
    id: 'god-32-unsafe',
    number: 32,
    title: 'Unsafe is a promise you cannot break',
    summary: 'Understand unsafe.Pointer, Sizeof, Alignof, and the rules that keep a program valid, and use unsafe only when a measured need justifies the risk.',
    tags: ['Unsafe', 'Memory layout', 'Pointers', 'Performance'],
    objectives: [
      'Explain the valid conversions between pointers, unsafe.Pointer, and uintptr.',
      'Measure struct size and field offsets with unsafe.Sizeof and Offsetof.',
      'Decide when unsafe is justified and how to isolate it behind a safe API.'
    ],
    body: [
      p('The `unsafe` package lets a program step outside Go’s type safety. `unsafe.Pointer` is a pointer that can convert to and from any pointer type. `uintptr` is an integer large enough to hold a pointer, but it is not a pointer and does not keep the object alive. `unsafe.Sizeof`, `Alignof`, and `Offsetof` report layout at compile time. These tools are necessary for some low-level libraries, FFI, and performance-sensitive code. They are also a way to create memory corruption, crashes, and code that breaks when the runtime changes.' ),
      p('The conversion rules matter. A pointer to T can convert to unsafe.Pointer and back to a pointer to the same T. It can convert to uintptr, but converting back is valid only in a single expression such as `(*T)(unsafe.Pointer(uintptr(p) + offset))`; storing the uintptr in a variable and converting later can lose the object to the garbage collector or observe a moved stack. The runtime does not track uintptr as a reference. “It works on my machine” is not a proof of validity.' ),
      go(String.raw`package main

import (
    "fmt"
    "unsafe"
)

type Example struct {
    A int32
    B int64
    C int32
}

func main() {
    var e Example
    fmt.Println(unsafe.Sizeof(e))
    fmt.Println(unsafe.Offsetof(e.A), unsafe.Offsetof(e.B), unsafe.Offsetof(e.C))
}`, 'The size includes alignment padding. On a 64-bit target, B is aligned to 8 bytes, so there is padding after A.'),
      p('Struct layout is implementation-defined but predictable for a given target: fields are laid out in declaration order with alignment padding. Reordering fields can reduce size, but changing exported field order can break unkeyed composite literals and reflection-based code. `unsafe.Sizeof` is a compile-time constant for a type; it does not evaluate its argument. Use it to document a binary layout or to check an FFI struct, not to micro-optimize a normal application struct without measurement.' ),
      p('Unsafe code must be isolated. Put it in a small package with a safe API, document the invariants, and test with the race detector and checkptr instrumentation. `go vet` and the compiler’s `-d=checkptr` can catch some invalid pointer conversions. Never expose unsafe.Pointer in a public API unless the caller is expected to uphold the same rules. A safe wrapper can validate lengths, lifetimes, and alignment once, so the rest of the program does not repeat the proof.' ),
      p('Most performance problems do not need unsafe. Slices, strings.Builder, buffers, and generics cover the common cases. A conversion that avoids a copy can matter in a hot path, but measure the allocation and the wall-clock cost first. A zero-copy string from a byte slice is invalid if the bytes are mutated later; the type system was protecting you. The performance gain is real only if the lifetime is provably correct. A use-after-free in Go is still a use-after-free.' ),
      go(String.raw`package main

import (
    "fmt"
    "unsafe"
)

func main() {
    var value int64 = 42
    pointer := unsafe.Pointer(&value)
    fmt.Println(*(*int64)(pointer))
    fmt.Println(unsafe.Alignof(value))
}`, 'A pointer can round-trip through unsafe.Pointer and back to its original type. The value remains a real int64 at a real address.'),
      p('Go 1.20 added `unsafe.String`, `unsafe.StringData`, `unsafe.Slice`, and `unsafe.SliceData` as the supported way to build string and slice views without pointer arithmetic. `unsafe.String(&bytes[0], len(bytes))` creates a string header over the bytes; it does not copy them. The string is valid only while the byte slice is not mutated and remains alive for the lifetime of the string. If the bytes come from a pooled buffer, the pool must not reuse them while the string exists. `strings.Clone` is the explicit copy when those conditions cannot be guaranteed.' ),
      go(String.raw`package main

import (
    "fmt"
    "unsafe"
)

func main() {
    bytes := []byte("gopher")
    view := unsafe.String(&bytes[0], len(bytes))
    fmt.Println(view)
    fmt.Println(len(view))
}`, 'The string and the byte slice share storage. This is a read-only view by contract: any write to bytes after this point would violate the string immutability that callers assume.'),
      p('Layout measurements are how unsafe earns its place in an FFI or binary protocol. Two structs with the same fields in different orders can have different sizes because alignment inserts padding. Reordering fields to reduce padding is safe only when the layout is not part of an external contract, and when unkeyed composite literals and reflection do not depend on the order. Measure with Sizeof and Offsetof on every target you ship; a size that is correct on amd64 is not a proof for 386 or arm64.' ),
      go(String.raw`package main

import (
    "fmt"
    "unsafe"
)

type Padded struct {
    A int8
    B int64
    C int8
}

type Packed struct {
    A int8
    C int8
    B int64
}

func main() {
    fmt.Println(unsafe.Sizeof(Padded{}))
    fmt.Println(unsafe.Sizeof(Packed{}))
}`, 'The same fields cost different bytes because of alignment. This is a layout fact, not a language guarantee that is portable across every target without measurement.'),
      p('Modern unsafe code should prefer the typed helpers over uintptr arithmetic, and should still be isolated behind a package with a narrow API. `unsafe.Add(pointer, offset)` is the supported pointer arithmetic form and keeps the result typed as unsafe.Pointer, but it does not add a bounds check. `unsafe.SliceData` returns the backing pointer for a slice, and `unsafe.StringData` returns the data pointer for a string. These helpers remove some casts, not the lifetime proof. A safe wrapper should document alignment, length, mutability, and the exact window in which the view is valid.' ),
      quiz('When is unsafe.String(&bytes[0], len(bytes)) valid?', ['Always, because strings are immutable', 'While bytes is not mutated and remains alive for the string lifetime', 'Only for ASCII', 'Only after calling strings.Clone'], 1, 'The view shares storage with the slice. Mutating or reusing that storage invalidates the string contract.'),
      broken(String.raw`package main

import (
    "fmt"
    "unsafe"
)

func main() {
    p := unsafe.Pointer(1)
    fmt.Println(p)
}`, 'compile error: cannot convert 1 (untyped int constant) to unsafe.Pointer. A pointer must come from a real address, not an arbitrary integer.'),
      note('uintptr is not a pointer', 'A `uintptr` does not keep its referent alive and is not updated if the stack moves. The only safe pattern is a single conversion expression that immediately converts back to unsafe.Pointer and then to a pointer type, with no function calls or assignments in between that could trigger a stack move. If you need to store an address, store a real pointer. This rule is subtle enough that most code should avoid uintptr entirely.', 'warn'),
      quiz('What does unsafe.Sizeof return?', ['A run-time byte count', 'A compile-time constant size in bytes', 'The number of fields', 'The alignment only'], 1, 'Sizeof is a compile-time constant for the type of its argument; it does not evaluate the expression.'),
      quiz('Why is storing a uintptr dangerous?', ['It is too small', 'It does not keep the object alive or track a moving stack', 'It cannot be printed', 'It is always zero'], 1, 'uintptr is an integer, not a reference; the garbage collector may free or move the object.'),
      quiz('When should unsafe be used?', ['For every performance-sensitive function', 'When a measured need requires layout or zero-copy control, isolated behind a safe API', 'To bypass type errors in application code', 'For JSON encoding'], 1, 'Unsafe is a last resort for low-level requirements, not a general optimization.'),
      lab(
        'Deep Lab · Measure a struct',
        'Print the size of a struct with an int32 and an int64 using unsafe.Sizeof.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Print the size of a struct with an int32 and an int64 using unsafe.Sizeof.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '16',
        ['On a 64-bit target, B aligns to 8 bytes, adding padding.', 'Pass a Pair value to unsafe.Sizeof.'],
        'package main\n\nimport (\n    "fmt"\n    "unsafe"\n)\n\ntype Pair struct {\n    A int32\n    B int64\n}\n\nfunc main() {\n    fmt.Println(unsafe.Sizeof(Pair{}))\n}',
        'The size is 16, not 12: four bytes of padding align the int64. Layout is a target-specific fact, which is why unsafe code needs target-aware tests.'
      )
    ],
    underHood: 'The Go runtime uses unsafe internally for slices, maps, interfaces, and the garbage collector. `unsafe.Pointer` is represented as a machine pointer; `uintptr` is an integer with no write barrier. Converting a pointer to uintptr and back can defeat the write barrier, which is why the rules are strict. Checkptr is a debugging mode that instruments conversions and reports suspicious pointer arithmetic. The race detector and checkptr add overhead and are not production features.',
    compare: 'C gives unrestricted pointer arithmetic and manual memory management; Rust isolates unsafe in blocks with explicit invariants; Java has no pointer arithmetic at all. Go exposes a small unsafe package with documented conversion rules, but no borrow checker. The burden of proof is on the programmer, and the failure modes are memory corruption rather than a compile error.',
    retrieval: {
      prompt: 'You need a zero-copy string view of a byte slice for a hot parser. State the lifetime rule that makes it safe, and the condition that makes it a bug.',
      answer: 'The view is safe only while the byte slice is not modified and remains alive for the entire lifetime of the string. If any code mutates the bytes, or the slice is reused from a pool while the string is still referenced, the string’s contents change or become invalid. The safe API should either copy or clearly document that the input must be immutable for the string’s lifetime. In most parsers, the copy is cheaper than the lifetime bug.',
      hint: 'Strings are immutable by contract; a view borrows that promise from bytes.'
    },
    drill: [
      'Print the size and alignment of int32, int64, and a struct containing both.',
      'Print field offsets and explain the padding.',
      'Read the unsafe.Pointer conversion rules and write one valid single-expression conversion.',
      'Run a test with -gcflags=all=-d=checkptr and inspect any reports.'
    ],
    agenda: [
      'Minutes 0–20: run the layout example and draw the bytes.',
      'Minutes 20–45: calculate padding for two field orders and verify with Sizeof.',
      'Minutes 45–70: inspect the pointer conversion rules and identify an invalid pattern.',
      'Minutes 70–95: solve byte-sum without unsafe, then discuss when a zero-copy variant would be valid.',
      'Minutes 95–120: answer the retrieval prompt and write a safe API boundary for one unsafe operation.'
    ],
    book: 'chapter 13 and the unsafe package documentation; read the Go 1.17 unsafe rules',
    checkpoint: checkpoint(
      'Print the size of an int64 using unsafe.Sizeof.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Print the size of an int64 using unsafe.Sizeof.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '8',
      ['int64 is eight bytes on the supported targets.', 'Pass the variable to Sizeof.'],
      'package main\n\nimport (\n    "fmt"\n    "unsafe"\n)\n\nfunc main() {\n    var n int64\n    fmt.Println(unsafe.Sizeof(n))\n}'
    ),
    problem: 'god-byte-sum'
  }),

  seminar({
    id: 'god-33-advanced-generics',
    number: 33,
    title: 'Type sets, generic data structures, and constraints as documentation',
    summary: 'Write reusable containers and algorithms with precise constraints, understand type-set unions, and avoid generics that make code harder to read.',
    tags: ['Generics', 'Type sets', 'Constraints', 'Data structures'],
    objectives: [
      'Define constraints that admit exactly the operations a generic body needs.',
      'Build a generic container with a safe zero value and a clear API.',
      'Recognize when a type parameter adds complexity without reuse.'
    ],
    body: [
      p('A constraint is an interface used in a type parameter list. It can contain methods, type terms, or both. A type term such as `~int` admits any type whose underlying type is int; a union `~int | ~float64` admits either. The compiler checks the generic body against the type set: if the body uses `+`, every type in the set must support it. An empty type set makes the function uncallable, which is usually a constraint bug. Constraints are documentation: a reader can see exactly which operations are promised.' ),
      p('Generic containers are useful when the container logic is independent of the element type: stacks, queues, sets, caches, and result types. Keep the zero value useful when possible. A `Stack[T]` with a nil slice is ready to push and reports zero length. Do not return the internal slice; expose a copy or an iterator. A generic container should not become a framework. If it needs a dozen methods and a complex policy, a concrete type with a small interface is often clearer.' ),
      go(String.raw`package main

import "fmt"

type Number interface{ ~int | ~float64 }

func Sum[T Number](values []T) T {
    var total T
    for _, value := range values {
        total += value
    }
    return total
}

type Count int

func main() {
    fmt.Println(Sum([]int{1, 2, 3}))
    fmt.Println(Sum([]Count{4, 5}))
}`, 'The tilde admits the defined type Count because its underlying type is int. The body needs only +, which the type set guarantees.'),
      go(String.raw`package main

import "fmt"

type Stack[T any] struct{ items []T }

func (s *Stack[T]) Push(value T) { s.items = append(s.items, value) }
func (s *Stack[T]) Pop() (T, bool) {
    var zero T
    if len(s.items) == 0 {
        return zero, false
    }
    last := len(s.items) - 1
    value := s.items[last]
    s.items = s.items[:last]
    return value, true
}

func main() {
    var s Stack[string]
    s.Push("go")
    s.Push("deep")
    value, ok := s.Pop()
    fmt.Println(value, ok, len(s.items))
}`, 'The zero Stack is empty and ready. Pop returns a zero value plus false rather than panicking on an empty stack.'),
      p('The `comparable` constraint is required for `==`, `!=`, and map keys. It is satisfied by booleans, numbers, strings, pointers, channels, interfaces, and structs/arrays of comparable types. It is not satisfied by slices, maps, or functions. If a generic function needs to compare values, make the constraint explicit; do not accept `any` and use reflection. `cmp.Ordered` is the standard constraint for ordered types and pairs with `cmp.Compare`, which handles NaN and mixed floats correctly.' ),
      p('Generics and interfaces are different tools. A type parameter is chosen at compile time and can enable operations on the underlying type. An interface is a run-time value with dynamic dispatch. Use generics for homogeneous containers and algorithms where the type is known at the call site. Use interfaces for heterogeneous behavior and substitution. A generic function that takes an interface constraint with methods can do both; the method set is the contract, and the type parameter adds static typing at the call site.' ),
      p('Do not over-generalize. A generic function used with exactly one type is a concrete function with extra syntax. A generic abstraction that hides a simple loop behind three type parameters is harder to read and slower to compile. Start concrete; extract a generic when the second or third use appears and the shape is stable. The standard library’s `slices` and `maps` packages are good models because each function is small, named after the operation, and constrained to exactly what it needs.' ),
      broken(String.raw`package main

import "fmt"

type Number interface{ int | float64 }

func main() {
    var n Number = 1
    fmt.Println(n)
}`, 'compile error: cannot use type Number outside a type constraint: interface contains type constraints. A type-set interface is a constraint, not a value type.'),
      note('Constraint unions are not sum types', '`~int | ~string` describes a set of types a type parameter may be instantiated with. It does not create a value that can hold either an int or a string at run time. A variable of type T has one concrete type per instantiation. If you need a value that can be one of several shapes at run time, use an interface or a tagged struct. Generics are compile-time polymorphism, not a discriminated union.', 'warn'),
      quiz('What does a type term with ~ mean?', ['The exact type only', 'Any type with that underlying type', 'A pointer to the type', 'A run-time conversion'], 1, 'The tilde admits defined types whose underlying type matches the term.'),
      quiz('Why use cmp.Ordered instead of a custom int|float64 union?', ['It is shorter', 'It covers all ordered types and pairs with cmp.Compare', 'It allows slices', 'It removes the need for a constraint'], 1, 'cmp.Ordered is the standard constraint for ordering and handles the full set of ordered types.'),
      quiz('When is a generic container a poor choice?', ['When the element type varies', 'When the container has one concrete use and no reuse', 'When the zero value is useful', 'When it exposes a small API'], 1, 'A generic wrapper around one type adds syntax and compile time without a reuse benefit.'),
      lab(
        'Deep Lab · A generic pair',
        'Write `Pair[A, B any]` with fields First and Second, create Pair[int, string]{1, "go"}, and print both fields.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Write 'Pair[A, B any]' with fields First and Second, create Pair[int, string]{1, \"go\"}, and print both fields.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '1 go',
        ['Use a composite literal with the two type arguments.', 'Print First and Second.'],
        'package main\n\nimport "fmt"\n\ntype Pair[A, B any] struct {\n    First  A\n    Second B\n}\n\nfunc main() {\n    pair := Pair[int, string]{First: 1, Second: "go"}\n    fmt.Println(pair.First, pair.Second)\n}',
        'The two type parameters are independent. The zero value has zero First and Second, which is useful for a simple record.'
      )
    ],
    underHood: 'The compiler instantiates generic functions for the types used, or uses a shape-based representation that shares code for types with the same layout. The implementation strategy is not specified. Constraint satisfaction is checked at compile time; a type set with methods and terms requires both. Generic code can increase binary size and compile time. The runtime does not carry type parameters, so reflection sees the instantiated type, not the generic declaration.',
    compare: 'Rust monomorphizes traits and supports associated types; C++ templates are instantiated with textual substitution and weaker constraints; Java erases type parameters and boxes primitives. Go checks a single generic body against an explicit type set and leaves code generation to the compiler. The model is closer to Rust’s safety than Java’s erasure, with a smaller feature set and no operator overloading.',
    retrieval: {
      prompt: 'You write `func Contains[T any](values []T, target T) bool` and the compiler rejects `values[i] == target`. What is the fix, and what does it say about the function’s contract?',
      answer: 'Change the constraint from `any` to `comparable`: `func Contains[T comparable](...)`. The body needs ==, so the constraint must promise it. The fix also documents the contract: the function only accepts types whose values can be compared, which excludes slices, maps, and functions. Accepting `any` was too broad for the operation.',
      hint: 'The constraint must admit every operation in the body.'
    },
    drill: [
      'Write a generic Sum with a tilde constraint and call it with a defined type.',
      'Write a generic Stack and test the empty Pop.',
      'Write Contains with comparable and test strings and structs.',
      'Try an empty type set and read the compiler error.'
    ],
    agenda: [
      'Minutes 0–20: run the Sum example with int and a defined type.',
      'Minutes 20–45: build a generic Stack and test its zero value.',
      'Minutes 45–70: write Contains and explain comparable.',
      'Minutes 70–95: solve iterator-sum and test empty, single, and many values.',
      'Minutes 95–120: answer the retrieval prompt and remove one unnecessary type parameter.'
    ],
    book: 'chapter 8 and the slices, maps, and cmp package documentation',
    checkpoint: checkpoint(
      'Write `First[T any](values []T) T` and print the first value of `[]int{4, 5}`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Write 'First[T any](values []T) T' and print the first value of '[]int{4, 5}'.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '4',
      ['Inference determines T from the slice.', 'Index the first element.'],
      'package main\n\nimport "fmt"\n\nfunc First[T any](values []T) T {\n    return values[0]\n}\n\nfunc main() {\n    fmt.Println(First([]int{4, 5}))\n}'
    ),
    problem: 'god-iterator-sum'
  }),

  seminar({
    id: 'god-34-performance',
    number: 34,
    title: 'Measure, then change one thing',
    summary: 'Use benchmarks, allocation counts, CPU and memory profiles, and escape analysis to find the real cost before optimizing.',
    tags: ['Performance', 'Benchmarks', 'Profiling', 'Allocations'],
    objectives: [
      'Write a benchmark that measures the operation and not its setup.',
      'Read allocation counts, CPU profiles, and escape analysis output.',
      'Optimize the dominant cost and verify the change with a measurement.'
    ],
    body: [
      p('Performance work starts with a question and a measurement. “This endpoint is slow” is a question; a profile is evidence. Go provides benchmarks (`testing.B`), allocation counts (`testing.AllocsPerRun`), CPU and memory profiles (`pprof`), execution traces, and compiler diagnostics (`-gcflags=-m`). The first step is to reproduce the workload and record a baseline. The second is to find the dominant cost, not the most interesting line of code. The third is to change one thing and measure again.' ),
      p('A benchmark must measure the operation, not setup. Use `b.ResetTimer()` after expensive setup, keep the result in a package-level sink so the compiler cannot eliminate the work, and report allocations with `b.ReportAllocs()`. `b.N` is chosen by the harness to produce a stable measurement. A benchmark that allocates a new input every iteration measures allocation plus work; that may be realistic, but say so. Compare benchmarks only when the workload and environment match.' ),
      go(String.raw`package main

import (
    "fmt"
    "strings"
    "testing"
)

func main() {
    result := testing.Benchmark(func(b *testing.B) {
        for i := 0; i < b.N; i++ {
            _ = strings.Join([]string{"go", "deep"}, "-")
        }
    })
    fmt.Println(result.N > 0)
}`, 'testing.Benchmark runs the same harness as go test -bench. The boolean confirms the benchmark executed; the timing is environment-dependent.'),
      p('CPU profiles show where time is spent, sampled by the runtime. Memory profiles show where allocations happen, not where memory is retained. A block profile shows goroutines waiting on synchronization; a mutex profile shows contention. Use `go tool pprof` to inspect the top functions and the call graph. A flat profile tells you the function itself; a cumulative profile includes callees. Start with the flat top and the cumulative path that explains the latency. A profile is a sample, not a verdict.' ),
      go(String.raw`package main

import (
    "fmt"
    "strings"
    "testing"
)

func main() {
    allocs := testing.AllocsPerRun(100, func() {
        var b strings.Builder
        for i := 0; i < 4; i++ {
            b.WriteString("go")
        }
        _ = b.String()
    })
    fmt.Println(allocs >= 1)
}`, 'AllocsPerRun reports the average allocation count. Builder still allocates its buffer once; the point is to compare implementations under the same measurement.'),
      p('Escape analysis explains why a value moved to the heap. `go build -gcflags=-m` prints decisions such as “moved to heap: x.” Returning a pointer, storing a pointer in an interface, capturing a variable in an escaping closure, or sending a pointer on a channel can force an allocation. Not every escape is avoidable or worth avoiding. A small allocation in a cold path is irrelevant; an allocation per item in a hot loop may dominate. Fix the allocation that the profile shows, not the one that looks clever.' ),
      p('Optimization has a budget. Faster code that is harder to read, less safe, or more memory-hungry may be a bad trade. Measure latency, throughput, allocations, and memory retention together. A change that reduces CPU but increases memory tenfold can be worse for a container with a tight limit. A change that helps the average but hurts p99 can be worse for users. Write down the goal before optimizing, and stop when the measurement meets it.' ),
      broken(String.raw`package main

import "testing"

func main() {
    result := testing.Benchmark(func(b *testing.B) {
        for i := 0; i < b.N(); i++ {
        }
    })
    _ = result
}`, 'compile error: b.N is not a function; it is an integer field. Use b.N directly in the loop condition.'),
      p('A single benchmark run is an anecdote. Use `-count=10` and `benchstat` to compare distributions rather than one ns/op number. Keep the machine quiet, pin GOMAXPROCS when concurrency is part of the question, and report the Go version and CPU with the result. `-benchmem` adds allocs/op and bytes/op, which often explain a latency change better than the wall-clock number. If a change is within the run-to-run noise, it is not evidence. The benchmark file should be reviewable: setup outside the timer, `b.ReportAllocs`, and a sink for the result.' ),
      shell(String.raw`go test -run '^$' -bench BenchmarkParse -benchmem -count=10 ./... > old.txt
# apply one change
go test -run '^$' -bench BenchmarkParse -benchmem -count=10 ./... > new.txt
benchstat old.txt new.txt`, 'Ten runs per side and a statistical comparison. The -run filter skips ordinary tests so only benchmarks execute.'),
      p('Profiles answer different questions. CPU profile: where time is spent on the sampled stacks. Heap profile: where allocations happened, with inuse_space versus alloc_space. Block and mutex profiles: where goroutines wait. Execution trace: scheduling, syscalls, and GC over a timeline. Use the smallest profile that answers the question, and capture it from a workload that resembles production. A profile from an idle process is a map of nothing.' ),
      note('Beware the dead-code elimination', 'If a benchmark computes a value and never uses it, the compiler may remove the computation. Assign the result to a package-level variable or a sink that escapes. The same applies to `testing.AllocsPerRun`: if the result is unused, the allocation may be optimized away. A benchmark that measures nothing is worse than no benchmark because it creates false confidence.', 'warn'),
      quiz('Why run a benchmark with -count=10 and compare with benchstat?', ['To make the benchmark slower', 'To separate a real change from run-to-run noise', 'To disable the garbage collector', 'To compile the benchmark'], 1, 'Repeated runs expose variance; benchstat compares distributions instead of trusting one number.'),
      quiz('What does b.ResetTimer do?', ['Resets the iteration count', 'Excludes setup from the measured time', 'Clears allocations', 'Restarts the process'], 1, 'ResetTimer starts a fresh measurement after expensive setup.'),
      quiz('What does a memory profile show?', ['Retained memory only', 'Where allocations happen', 'CPU time by function', 'Goroutine count'], 1, 'The memory profile samples allocation sites; retention requires a heap profile at a point in time.'),
      quiz('When should you stop optimizing?', ['When the code looks clever', 'When the measured goal is met and the trade-offs are acceptable', 'After one change', 'When the benchmark is green'], 1, 'Optimization is goal-directed; stop when the evidence says the goal is met and the cost is acceptable.'),
      lab(
        'Deep Lab · Count allocations',
        'Use testing.AllocsPerRun to run a function that appends to a preallocated slice and print whether the average is below 1.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Use testing.AllocsPerRun to run a function that appends to a preallocated slice and print whether the average is below 1.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'true',
        ['The slice is preallocated with capacity 4.', 'The append should not grow the backing array.'],
        'package main\n\nimport (\n    "fmt"\n    "testing"\n)\n\nfunc main() {\n    allocs := testing.AllocsPerRun(100, func() {\n        values := make([]int, 0, 4)\n        values = append(values, 1, 2, 3, 4)\n        _ = values\n    })\n    fmt.Println(allocs < 1)\n}',
        'Preallocation removes the growth allocation, but the slice header itself may still escape. Measure the whole operation, not just the append.'
      )
    ],
    underHood: 'The benchmark harness runs the function with increasing N until the measurement is stable enough, then reports ns/op and allocs/op. CPU profiling samples stacks at roughly 100 Hz; memory profiling samples allocations with a configurable rate. Escape analysis is a compile-time dataflow analysis; it is conservative and can change between compiler versions. `GODEBUG=gctrace=1` prints garbage-collection cycles and heap sizes for a quick sanity check.',
    compare: 'C and C++ use external profilers and manual allocators; Java uses JIT warmup and JFR; Rust uses criterion and cargo-flamegraph. Go’s tooling is built in and assumes a garbage-collected runtime, so allocation reduction is often the highest-leverage optimization. The workflow is the same everywhere: baseline, profile, change one variable, re-measure.',
    retrieval: {
      prompt: 'A benchmark reports 100 ns/op and 3 allocs/op, but production latency is 20 ms. Name three reasons the benchmark may not represent production.',
      answer: 'The benchmark may measure a warm, in-memory path while production waits on network or disk; the input size or distribution may differ; and the benchmark may exclude serialization, contention, or garbage-collection pressure. It may also run on a different CPU or with a different GOMAXPROCS. A benchmark is a controlled experiment, not a production trace. Use real workloads, profiles, and tail latency to close the gap.',
      hint: 'Workload, environment, and excluded work.'
    },
    drill: [
      'Write a benchmark for strings.Join and one for Builder; compare allocations.',
      'Run a CPU profile for a small program and inspect the top function.',
      'Use -gcflags=-m to find one escaping value.',
      'Change one allocation and re-run the benchmark to verify the effect.'
    ],
    agenda: [
      'Minutes 0–20: run the benchmark harness and explain b.N.',
      'Minutes 20–45: compare two implementations with AllocsPerRun.',
      'Minutes 45–70: read a CPU profile and identify the dominant function.',
      'Minutes 70–95: solve dedupe-sorted and measure the allocation profile.',
      'Minutes 95–120: answer the retrieval prompt and write a performance goal with a stopping condition.'
    ],
    book: 'chapter 13 and the testing, runtime/pprof, and runtime/trace documentation',
    checkpoint: checkpoint(
      'Run a benchmark function once with testing.Benchmark and print whether N is positive.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Run a benchmark function once with testing.Benchmark and print whether N is positive.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'true',
      ['testing.Benchmark runs the function.', 'result.N is the iteration count chosen by the harness.'],
      'package main\n\nimport (\n    "fmt"\n    "testing"\n)\n\nfunc main() {\n    result := testing.Benchmark(func(b *testing.B) {\n        for i := 0; i < b.N; i++ {\n        }\n    })\n    fmt.Println(result.N > 0)\n}'
    ),
    problem: 'god-dedupe-sorted'
  }),

  seminar({
    id: 'god-35-security',
    number: 35,
    title: 'Security is a set of boundaries',
    summary: 'Validate untrusted input, use constant-time comparison for secrets, avoid injection and path traversal, and keep secrets out of logs and binaries.',
    tags: ['Security', 'Validation', 'Cryptography', 'Injection'],
    objectives: [
      'Validate inputs at trust boundaries and fail closed on ambiguity.',
      'Use crypto/rand, constant-time comparison, and safe path handling.',
      'Recognize injection, traversal, and secret-leak risks in Go code.'
    ],
    body: [
      p('Security starts with a trust boundary. Data from a network, a file, a command-line flag, or another service is untrusted until validated. Validation means checking type, length, range, format, and allowed values against a policy. It is not the same as escaping for a particular sink. A value can be a valid email and still be dangerous in a shell command or a SQL query. Validate at the boundary, then encode for the sink. Fail closed: if validation is ambiguous, reject rather than guess.' ),
      p('Injection happens when data is interpreted as code. SQL injection is prevented by bound parameters, not by escaping quotes. Shell injection is prevented by avoiding a shell or passing arguments separately (`exec.Command(name, args...)` does not invoke a shell). HTML injection is prevented by contextual escaping (`html/template`, not `text/template`, for HTML). Path traversal is prevented by resolving the path and checking that it stays under the intended root, not by stripping `..` once. Each sink has its own encoding rules.' ),
      go(String.raw`package main

import (
    "crypto/subtle"
    "fmt"
)

func main() {
    provided := []byte("token-7")
    expected := []byte("token-7")
    equal := subtle.ConstantTimeCompare(provided, expected) == 1
    fmt.Println(equal)
}`, 'ConstantTimeCompare avoids leaking the matching prefix through timing. It returns 1 only for equal byte slices.'),
      go(String.raw`package main

import (
    "fmt"
    "path/filepath"
    "strings"
)

func safeJoin(root, name string) (string, error) {
    path := filepath.Join(root, name)
    relative, err := filepath.Rel(root, path)
    if err != nil || relative == ".." || strings.HasPrefix(relative, ".."+string(filepath.Separator)) {
        return "", fmt.Errorf("path escapes root")
    }
    return path, nil
}

func main() {
    path, err := safeJoin("/srv/data", "reports/day.txt")
    fmt.Println(path, err)
    _, err = safeJoin("/srv/data", "../secret")
    fmt.Println(err != nil)
}`, 'Join normalizes the path; Rel checks whether the result escaped the root. String prefix checks must include the separator to avoid matching a sibling directory.'),
      p('Use `crypto/rand` for tokens and keys, not `math/rand`. `math/rand` is deterministic and predictable; it is fine for simulations and tests, not for secrets. Use `crypto/subtle.ConstantTimeCompare` for comparing MACs, tokens, and password hashes. Password storage needs a slow, salted KDF such as Argon2id, scrypt, or bcrypt; hashing with SHA-256 is not enough. Do not invent cryptography. Use the standard library’s high-level constructions and a well-reviewed library for password hashing.' ),
      p('Secrets leak in logs, error messages, URLs, command-line arguments, and build artifacts. Do not log request bodies, authorization headers, cookies, or full connection strings. Redact at the logging layer, not at every call site. Do not put secrets in `-ldflags` values; they are embedded in the binary. Prefer environment variables or a secret manager, and never commit a `.env` file. A secret in a git history is compromised even if you delete it later; rotate it.' ),
      p('Defense in depth means more than one control. Validate input, use parameterized queries, apply least privilege to database users, set timeouts and size limits, and log security-relevant events without the secret values. A WAF or a framework filter can help, but it is not a substitute for correct code. Review the trust boundary for every new endpoint, file operation, and outbound request. The most expensive vulnerabilities are usually simple assumptions that were never written down.' ),
      broken(String.raw`package main

import (
    "crypto/subtle"
    "fmt"
)

func main() {
    equal := subtle.ConstantTimeCompare("token", "token")
    fmt.Println(equal)
}`, 'compile error: cannot use "token" (untyped string constant) as []byte value. Convert both operands to []byte; the function compares bytes, not strings.'),
      p('Secrets must come from a cryptographic source. `crypto/rand.Read` fills a byte slice from the operating system CSPRNG; `math/rand` is predictable and must never generate tokens, session IDs, password-reset codes, or keys. Encode random bytes with `base64.RawURLEncoding` when the token travels in a URL or header, and store only a hash of the token if the database is compromised. Give tokens an expiry, scope, and revocation path. A long random string is not a session protocol by itself.' ),
      go(String.raw`package main

import (
    "crypto/rand"
    "encoding/base64"
    "fmt"
)

func token() (string, error) {
    bytes := make([]byte, 16)
    if _, err := rand.Read(bytes); err != nil {
        return "", err
    }
    return base64.RawURLEncoding.EncodeToString(bytes), nil
}

func main() {
    value, err := token()
    fmt.Println(err)
    fmt.Println(len(value))
}`, 'Sixteen random bytes encode to a 22-character URL-safe token. The error is checked because a failing CSPRNG must not silently produce a weak secret.'),
      quiz('Which source is appropriate for a session token?', ['math/rand seeded with time', 'crypto/rand', 'A counter in the database', 'The current timestamp hashed once'], 1, 'crypto/rand is the operating system CSPRNG; predictable sources are unsuitable for secrets.'),
      note('Timing attacks are subtle', 'A normal string comparison can return as soon as it finds a mismatch, leaking information about the matching prefix through timing. Constant-time comparison always examines the same bytes in the same order. It is necessary for MACs, tokens, and other secret comparisons, but it does not make a hash function secure or a password KDF fast enough. Use it at the right layer and measure the actual threat model.', 'warn'),
      quiz('What prevents SQL injection?', ['Escaping quotes manually', 'Bound parameters and separate query text', 'A WAF only', 'Using a string builder'], 1, 'Parameter binding keeps data out of the SQL grammar; manual escaping is easy to get wrong.'),
      quiz('Why use crypto/rand for tokens?', ['It is faster', 'It is unpredictable and suitable for secrets', 'It produces shorter strings', 'It is deterministic'], 1, 'math/rand is predictable; crypto/rand is designed for cryptographic use.'),
      quiz('What is path traversal?', ['A slow filesystem read', 'Using ../ or absolute paths to escape an intended directory', 'A symlink to a missing file', 'A malformed URL'], 1, 'Traversal escapes the intended root; resolve and verify the final path stays inside it.'),
      lab(
        'Deep Lab · Constant-time equality',
        'Compare two equal byte slices with subtle.ConstantTimeCompare and print the boolean result.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Compare two equal byte slices with subtle.ConstantTimeCompare and print the boolean result.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'true',
        ['ConstantTimeCompare returns 1 for equal slices.', 'Compare the result with 1.'],
        'package main\n\nimport (\n    "crypto/subtle"\n    "fmt"\n)\n\nfunc main() {\n    equal := subtle.ConstantTimeCompare([]byte("go"), []byte("go")) == 1\n    fmt.Println(equal)\n}',
        'The comparison time depends on the length, not the position of the first mismatch. That property matters when the compared value is a secret.'
      )
    ],
    underHood: 'ConstantTimeCompare uses a bitwise accumulation over the bytes and returns 1 only if all bytes match and the lengths are equal. crypto/rand reads from the operating system’s CSPRNG. html/template escapes based on context (HTML text, attribute, URL, JavaScript) and is safer than string concatenation for HTML. filepath.Rel resolves lexical components but does not resolve symlinks; use filepath.EvalSymlinks when symlink escapes are in scope.',
    compare: 'OWASP provides cross-language guidance on injection, authentication, and secrets; Rust’s type system prevents some memory safety issues but not SQL injection; Java’s SecurityManager is deprecated. Go’s standard library gives safe primitives, but the application must choose them. Security is not a language feature; it is a set of boundary decisions and reviews.',
    retrieval: {
      prompt: 'A file download handler builds a path with `filepath.Join(root, r.URL.Query().Get("name"))`. Explain the vulnerability and the check that fixes it.',
      answer: 'An attacker can pass `../../etc/passwd` or an encoded traversal sequence, and Join normalizes it outside root. Resolve the path, compute `filepath.Rel(root, path)`, and reject if the relative path is `..` or starts with `..` plus a separator. Also reject absolute paths and consider symlinks with EvalSymlinks. The check must happen after normalization and before opening the file.',
      hint: 'Join is not a security boundary; Rel is the check.'
    },
    drill: [
      'Write a validator for an email or identifier with length and character limits.',
      'Build a shell command with exec.Command and separate arguments; explain why no shell is involved.',
      'Write safeJoin and test `..`, an absolute path, and a normal relative path.',
      'Find one place a secret could be logged and add redaction.'
    ],
    agenda: [
      'Minutes 0–20: run the constant-time and safe-path examples.',
      'Minutes 20–45: list the trust boundaries in a small HTTP service.',
      'Minutes 45–70: write validation plus sink-specific encoding for SQL and HTML.',
      'Minutes 70–95: solve constant-equal and test equal, unequal, and different-length inputs.',
      'Minutes 95–120: answer the retrieval prompt and review one log line for secret leakage.'
    ],
    book: 'chapter 13 and the crypto, html/template, and path/filepath documentation; read the OWASP Go guidance',
    checkpoint: checkpoint(
      'Compare []byte("a") with []byte("a") using subtle.ConstantTimeCompare and print true.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Compare []byte(\"a\") with []byte(\"a\") using subtle.ConstantTimeCompare and print true.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'true',
      ['Convert both strings to []byte.', 'Compare the return value with 1.'],
      'package main\n\nimport (\n    "crypto/subtle"\n    "fmt"\n)\n\nfunc main() {\n    fmt.Println(subtle.ConstantTimeCompare([]byte("a"), []byte("a")) == 1)\n}'
    ),
    problem: 'god-constant-equal'
  }),

  seminar({
    id: 'god-36-capstone',
    number: 36,
    title: 'Capstone: a service with seams',
    summary: 'Compose a repository, service, and HTTP handler; test each seam; and shut the process down without abandoning in-flight work.',
    tags: ['Capstone', 'Architecture', 'HTTP', 'Shutdown', 'Testing'],
    objectives: [
      'Wire a small service from a repository, a domain service, and an HTTP handler.',
      'Test the seams with in-memory fakes and httptest.',
      'Design a graceful shutdown that cancels work and releases resources.'
    ],
    body: [
      p('The capstone is not a new language feature; it is the composition of everything before it. A repository owns storage and returns domain values or domain errors. A service owns policy: validation, authorization, transactions, and orchestration. A handler owns transport: decoding, status codes, headers, and logging. The dependency arrows point inward: handler -> service -> repository interface, and the domain does not import net/http or database/sql. Each seam is testable on its own, and the whole can be exercised through a handler with a fake repository.' ),
      p('Start with the contract. Define the smallest interface the service needs, such as `Get(ctx, id) (User, error)`. Define domain errors for not found, conflict, and validation. Write the service against those, with a fake in tests. Then write the handler and map errors to status codes. Finally, wire the real repository in main. This order keeps the domain independent and makes failures easy to locate: a handler test failure is transport, a service test failure is policy, a repository integration failure is storage.' ),
      go(String.raw`package main

import (
    "context"
    "encoding/json"
    "errors"
    "fmt"
    "net/http"
    "net/http/httptest"
)

var ErrNotFound = errors.New("not found")

type User struct {
    ID   int    ` + "`json:\"id\"`" + `
    Name string ` + "`json:\"name\"`" + `
}

type Store interface{ Get(context.Context, int) (User, error) }

type MemoryStore map[int]User

func (m MemoryStore) Get(_ context.Context, id int) (User, error) {
    user, ok := m[id]
    if !ok {
        return User{}, ErrNotFound
    }
    return user, nil
}

type Service struct{ store Store }

func (s Service) Get(ctx context.Context, id int) (User, error) {
    return s.store.Get(ctx, id)
}

func handler(service Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        var id int
        fmt.Sscanf(r.URL.Query().Get("id"), "%d", &id)
        user, err := service.Get(r.Context(), id)
        if errors.Is(err, ErrNotFound) {
            http.Error(w, "not found", http.StatusNotFound)
            return
        }
        if err != nil {
            http.Error(w, "internal error", http.StatusInternalServerError)
            return
        }
        w.Header().Set("Content-Type", "application/json")
        json.NewEncoder(w).Encode(user)
    }
}

func main() {
    service := Service{store: MemoryStore{7: {ID: 7, Name: "ada"}}}
    recorder := httptest.NewRecorder()
    handler(service)(recorder, httptest.NewRequest(http.MethodGet, "/?id=7", nil))
    fmt.Println(recorder.Code, recorder.Body.String())
}`, 'Step 1 — the smallest seam: the handler depends on the service, the service depends on a small Store interface, and the in-memory store is a test seam. The next example grows this same seam with routes, validation, and a POST path.'),
      p('Graceful shutdown is part of the service contract. On SIGINT or SIGTERM, stop accepting new requests, let in-flight requests finish within a deadline, cancel background work, and close the database. `http.Server.Shutdown(ctx)` closes listeners and waits for active connections. The context passed to Shutdown should have its own timeout; if it expires, close the server forcefully. Do not call `os.Exit` from a signal handler before cleanup; coordinate through a channel or a context and let main return.' ),
      go(String.raw`package main

import (
    "context"
    "fmt"
    "net/http"
    "time"
)

func main() {
    server := &http.Server{Addr: "127.0.0.1:0", Handler: http.NewServeMux()}
    ctx, cancel := context.WithTimeout(context.Background(), time.Second)
    defer cancel()
    if err := server.Shutdown(ctx); err != nil {
        fmt.Println("shutdown:", err)
        return
    }
    fmt.Println("stopped")
}`, 'Shutdown on a server that was never started returns nil after closing listeners. In production it waits for in-flight requests up to the context deadline.'),
      p('The complete project lives in `examples/go-deep-capstone`: a runnable module with `go.mod`, a memory store, a service, an HTTP transport, handler tests, and a server with graceful shutdown. The snippets below are the reading path through that project, not a substitute for it. Run `go test ./...` in the project before changing anything, then keep the tests green as you add a SQL store or an authentication seam.' ),
      p('The capstone has a spine that runs through Stage 6. Seminar 31 supplies reflection for configuration and validation metadata. Seminar 32 supplies the unsafe boundary you must keep out of the domain. Seminar 33 supplies generic containers for pagination and caching. Seminar 34 supplies benchmarks and profiles that justify a change. Seminar 35 supplies the security boundary: validation, encoding, secrets, and path checks. Seminar 36 assembles those pieces into one service and refuses to let any seam leak into another. If a stage produced no artifact that survives into the capstone, that stage was a tour, not a build.' ),
      file('text', String.raw`cmd/server/main.go
internal/user/user.go        domain types and errors
internal/user/service.go     policy and validation
internal/user/store.go       Store interface and SQL implementation
internal/user/http.go        routes, decoding, status mapping
internal/user/http_test.go   handler tests with a fake store
internal/platform/config.go  environment parsing and validation
internal/platform/log.go     request IDs and structured logs
deploy/Dockerfile
Makefile`, 'A small layout with one dependency direction: http -> service -> Store. The domain package does not import net/http, database/sql, or the platform packages.'),
      go(String.raw`package main

import (
    "context"
    "encoding/json"
    "errors"
    "fmt"
    "net/http"
    "net/http/httptest"
    "strconv"
    "strings"
)

var (
    ErrNotFound = errors.New("not found")
    ErrInvalid  = errors.New("invalid")
)

type User struct {
    ID   int    ` + "`json:\"id\"`" + `
    Name string ` + "`json:\"name\"`" + `
}

type Store interface {
    Get(context.Context, int) (User, error)
    Create(context.Context, string) (User, error)
    List(context.Context) ([]User, error)
}

type MemoryStore struct {
    users map[int]User
    next  int
}

func NewMemoryStore() *MemoryStore {
    return &MemoryStore{users: map[int]User{}, next: 1}
}

func (m *MemoryStore) Get(_ context.Context, id int) (User, error) {
    user, ok := m.users[id]
    if !ok {
        return User{}, ErrNotFound
    }
    return user, nil
}

func (m *MemoryStore) Create(_ context.Context, name string) (User, error) {
    user := User{ID: m.next, Name: name}
    m.users[user.ID] = user
    m.next++
    return user, nil
}

func (m *MemoryStore) List(context.Context) ([]User, error) {
    users := make([]User, 0, len(m.users))
    for _, user := range m.users {
        users = append(users, user)
    }
    return users, nil
}

type Service struct{ store Store }

func (s Service) Create(ctx context.Context, name string) (User, error) {
    name = strings.TrimSpace(name)
    if name == "" {
        return User{}, ErrInvalid
    }
    return s.store.Create(ctx, name)
}

func (s Service) Get(ctx context.Context, id int) (User, error) {
    if id <= 0 {
        return User{}, ErrInvalid
    }
    return s.store.Get(ctx, id)
}

func handler(service Service) http.Handler {
    mux := http.NewServeMux()
    mux.HandleFunc("GET /users/{id}", func(w http.ResponseWriter, r *http.Request) {
        id, err := strconv.Atoi(r.PathValue("id"))
        if err != nil {
            http.Error(w, "invalid id", http.StatusBadRequest)
            return
        }
        user, err := service.Get(r.Context(), id)
        switch {
        case errors.Is(err, ErrNotFound):
            http.Error(w, "not found", http.StatusNotFound)
        case errors.Is(err, ErrInvalid):
            http.Error(w, "invalid id", http.StatusBadRequest)
        case err != nil:
            http.Error(w, "internal error", http.StatusInternalServerError)
        default:
            w.Header().Set("Content-Type", "application/json")
            json.NewEncoder(w).Encode(user)
        }
    })
    mux.HandleFunc("POST /users", func(w http.ResponseWriter, r *http.Request) {
        var input struct {
            Name string ` + "`json:\"name\"`" + `
        }
        if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
            http.Error(w, "invalid JSON", http.StatusBadRequest)
            return
        }
        user, err := service.Create(r.Context(), input.Name)
        if errors.Is(err, ErrInvalid) {
            http.Error(w, "name is required", http.StatusBadRequest)
            return
        }
        if err != nil {
            http.Error(w, "internal error", http.StatusInternalServerError)
            return
        }
        w.Header().Set("Content-Type", "application/json")
        w.WriteHeader(http.StatusCreated)
        json.NewEncoder(w).Encode(user)
    })
    return mux
}

func main() {
    service := Service{store: NewMemoryStore()}
    recorder := httptest.NewRecorder()
    request := httptest.NewRequest(http.MethodPost, "/users", strings.NewReader(` + "`" + `{"name":"ada"}` + "`" + `))
    handler(service).ServeHTTP(recorder, request)
    fmt.Println(recorder.Code, strings.TrimSpace(recorder.Body.String()))
}`, 'Step 2 — the same seam as a full service: method-aware routes, separated validation, domain error mapping, and a 201 response. The same Service works against a SQL store because the Store interface is the only dependency.'),
      file('go', String.raw`package main

import (
    "context"
    "net/http"
    "net/http/httptest"
    "strings"
    "testing"
)

type fakeStore struct {
    user User
    err  error
}

func (f fakeStore) Get(context.Context, int) (User, error) { return f.user, f.err }
func (f fakeStore) Create(context.Context, string) (User, error) { return f.user, f.err }
func (f fakeStore) List(context.Context) ([]User, error) { return nil, f.err }

func TestGetNotFound(t *testing.T) {
    recorder := httptest.NewRecorder()
    request := httptest.NewRequest(http.MethodGet, "/users/7", nil)
    handler(Service{store: fakeStore{err: ErrNotFound}}).ServeHTTP(recorder, request)
    if recorder.Code != http.StatusNotFound {
        t.Fatalf("got %d, want 404", recorder.Code)
    }
}

func TestCreateRejectsBlankName(t *testing.T) {
    body := strings.NewReader(` + "`" + `{"name":"   "}` + "`" + `)
    recorder := httptest.NewRecorder()
    request := httptest.NewRequest(http.MethodPost, "/users", body)
    handler(Service{store: fakeStore{}}).ServeHTTP(recorder, request)
    if recorder.Code != http.StatusBadRequest {
        t.Fatalf("got %d, want 400", recorder.Code)
    }
}`, 'Transport tests force the failure paths without a database. The fake store makes not-found and validation deterministic, and the assertions are about status codes rather than log text.', 'Go test'),
      p('Shutdown, observability, and tests are not appendix material; they are acceptance criteria for the capstone. A service that cannot drain, cannot explain a failed request, and cannot test a seam is a prototype. The finished artifact has a runbook that names the health signal, the drain deadline, the error taxonomy, and the one command that reproduces the build. That is the standard the whole course has been building toward.' ),
      p('Observability closes the loop. Give each request an ID, log the route, status, and duration, count requests and errors, and record a latency histogram. On shutdown, log the reason and whether the drain completed. A runbook should say what to check when the service is slow, erroring, or failing to start. The capstone is not “finished” when it compiles; it is finished when an operator can diagnose it and a new contributor can test it.' ),
      p('The final review is a set of questions. Can I replace the store without touching the handler? Can I test the service without a network? Does every goroutine have an owner and an exit? Are errors categorized and mapped once? Are secrets absent from logs? Is the build reproducible and versioned? Can I explain the transaction boundary? If the answer to any is no, that is the next seminar, not a reason to add another abstraction. Depth is the ability to answer the next question, not the number of layers.' ),
      broken(String.raw`package main

import "fmt"

type Reader interface{ Read() string }
type Writer interface{ Write(string) }

type Service struct{}

func (Service) Read() string { return "ok" }

func main() {
    var w Writer = Service{}
    fmt.Println(w)
}`, 'compile error: Service does not implement Writer (missing method Write). A type must satisfy the entire interface; implementing part of it is not enough.'),
      note('The capstone thread', 'Return to one small service you already understand and add the seams deliberately: a repository interface, a service with policy, a handler with status mapping, a fake for tests, structured logs, a graceful shutdown, and a reproducible build. Do not add a framework to avoid design. The goal is to be able to point at each boundary and say what it owns, what it promises, and how it fails. That is the difference between a demo and a system.', 'note'),
      quiz('Which layer should choose an HTTP status code?', ['Repository', 'Service', 'HTTP handler', 'Database driver'], 2, 'Transport status belongs to the handler; the domain exposes categories and errors.'),
      quiz('What does http.Server.Shutdown do?', ['Kills all connections immediately', 'Stops accepting new requests and waits for in-flight work until the context ends', 'Deletes the listener', 'Restarts the server'], 1, 'Shutdown closes listeners and waits for active connections, bounded by the context.'),
      quiz('Why test the service with a fake store?', ['To avoid all testing', 'To test policy without a database and control failure cases', 'To make the build faster', 'To satisfy the compiler'], 1, 'A fake isolates the seam and lets the test force not-found and error paths deterministically.'),
      lab(
        'Deep Lab · Map not found to 404',
        'Build a handler with a service whose Store returns ErrNotFound, call it with httptest, and print `404`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Build a handler with a service whose Store returns ErrNotFound, call it with httptest, and print '404'.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '404',
        ['The store returns ErrNotFound.', 'The handler maps it to http.StatusNotFound.'],
        'package main\n\nimport (\n    "context"\n    "errors"\n    "fmt"\n    "net/http"\n    "net/http/httptest"\n)\n\nvar ErrNotFound = errors.New("not found")\n\ntype User struct{ ID int }\ntype Store interface{ Get(context.Context, int) (User, error) }\ntype Missing struct{}\nfunc (Missing) Get(context.Context, int) (User, error) { return User{}, ErrNotFound }\n\ntype Service struct{ store Store }\nfunc (s Service) Get(ctx context.Context, id int) (User, error) { return s.store.Get(ctx, id) }\n\nfunc handler(s Service) http.HandlerFunc {\n    return func(w http.ResponseWriter, r *http.Request) {\n        _, err := s.Get(r.Context(), 7)\n        if errors.Is(err, ErrNotFound) {\n            w.WriteHeader(http.StatusNotFound)\n            return\n        }\n        w.WriteHeader(http.StatusOK)\n    }\n}\n\nfunc main() {\n    recorder := httptest.NewRecorder()\n    handler(Service{store: Missing{}})(recorder, httptest.NewRequest(http.MethodGet, "/", nil))\n    fmt.Println(recorder.Code)\n}',
        'The store owns absence, the service passes the category through, and the handler owns the status. Each seam has one job, which is what makes the whole testable.'
      )
    ],
    underHood: 'The HTTP server owns a listener, a connection pool, and per-request goroutines. Shutdown closes the listener and waits for active handlers; hijacked connections and long-lived streams need separate handling. A repository interface is a compile-time seam; the concrete store is chosen in main. Context cancellation flows from the request through the service to the driver. The process exits 0 on a clean shutdown and nonzero on a startup or fatal error.',
    compare: 'Rails and Django provide a full MVC stack with conventions for all three layers; Spring wires them with a container; Axum and Actix use typed extractors and explicit state. Go leaves composition to you: small interfaces, constructors, and main. The result is more wiring code and fewer magical conventions, with boundaries you can see and test.',
    retrieval: {
      prompt: 'A request is in flight when SIGTERM arrives. Describe the shutdown sequence and what happens if it exceeds the deadline.',
      answer: 'The signal handler cancels the process context and calls server.Shutdown with a drain deadline. Shutdown stops accepting new connections and waits for active handlers to return. Background workers observe the same context and stop. If the deadline expires, Shutdown returns an error; the process closes the server and exits nonzero. In-flight requests that cannot finish are terminated by process exit, so the drain deadline should match the service’s latency budget.',
      hint: 'Stop accepting, drain, cancel background work, then force close.'
    },
    drill: [
      'Draw the handler -> service -> repository dependency graph and mark the interfaces.',
      'Write a fake store that returns ErrNotFound and test the 404 mapping.',
      'Add request IDs and a duration log to the handler.',
      'Implement a shutdown with a drain deadline and a background worker cancellation.'
    ],
    agenda: [
      'Minutes 0–20: run the capstone handler and trace the request through each seam.',
      'Minutes 20–45: add a validation error and map it to 400.',
      'Minutes 45–70: write a fake store and test success and not-found.',
      'Minutes 70–95: solve route-status and test the mapping table.',
      'Minutes 95–120: answer the retrieval prompt and write a one-page runbook for the service.'
    ],
    book: 'chapters 1.7, 5.4, and 11.1; review the http.Server, context, and database/sql documentation',
    checkpoint: checkpoint(
      'Map an `ErrNotFound` from a service to status 404 in a handler and print the recorder code.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Map an 'ErrNotFound' from a service to status 404 in a handler and print the recorder code.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '404',
      ['Use errors.Is with the sentinel.', 'Write the status before any body.'],
      'package main\n\nimport (\n    "errors"\n    "fmt"\n    "net/http"\n    "net/http/httptest"\n)\n\nvar ErrNotFound = errors.New("not found")\n\nfunc handler(w http.ResponseWriter, r *http.Request) {\n    err := ErrNotFound\n    if errors.Is(err, ErrNotFound) {\n        w.WriteHeader(http.StatusNotFound)\n    }\n}\n\nfunc main() {\n    recorder := httptest.NewRecorder()\n    handler(recorder, httptest.NewRequest(http.MethodGet, "/", nil))\n    fmt.Println(recorder.Code)\n}'
    ),
    problem: 'god-route-status'
  })
];
