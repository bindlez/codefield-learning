import { p, go, broken, shell, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint, seminar } from './shared.js';

export const tutorials = [
  seminar({
    id: 'god-13-pointers',
    number: 13,
    title: 'Pointers, addresses, and escape',
    summary: 'Use pointers for mutation and identity, respect nil, and understand when a value escapes to the heap without turning every parameter into a pointer.',
    tags: ['Pointers', 'Memory', 'Escape analysis', 'Nil'],
    objectives: [
      'Choose between passing a value and passing a pointer from mutation and size.',
      'Use address-of, dereference, and nil checks without hiding ownership.',
      'Explain escape analysis and why a pointer can outlive its stack frame.'
    ],
    body: [
      p('A pointer holds an address. `&x` takes the address of an addressable value, and `*p` reads or writes the value at that address. Passing a pointer lets a function mutate the caller’s value and avoids copying a large struct. Passing a value gives the callee a copy, which is safer when the value is small and should not change. The choice is about semantics first and performance second: a pointer says “this function may change or retain this object,” while a value says “this is a snapshot.”' ),
      p('A nil pointer is a valid pointer value that points at nothing. Reading through it panics. Methods with pointer receivers can be called on nil if the method checks for it, but that is a specialized technique, not a default. A constructor that can fail should return an error rather than a nil pointer with a hidden contract. A pointer field in a struct often means “optional” or “shared”; document which, and decide who owns the pointee and who may mutate it.' ),
      go(String.raw`package main

import "fmt"

type Account struct{ balance int }

func (a *Account) Deposit(n int) { a.balance += n }
func (a Account) Balance() int  { return a.balance }

func main() {
    a := Account{}
    a.Deposit(10)
    copyOfA := a
    copyOfA.Deposit(5)
    fmt.Println(a.Balance(), copyOfA.Balance())
}`, 'Deposit mutates through the pointer. Copying the Account copies balance, so the second deposit changes only the copy.'),
      p('Escape analysis decides whether a value can live on the stack or must be allocated on the heap. Returning a pointer to a local value forces it to escape; storing a pointer in a global, sending it on a channel that outlives the frame, or capturing it in a closure that escapes can do the same. Escape is not a bug, but it is a cost. `go build -gcflags=-m` reports decisions such as “moved to heap.” Do not contort code to avoid every allocation; measure first, then remove the ones that matter.' ),
      go(String.raw`package main

import "fmt"

func addOne(n *int) { *n++ }

func main() {
    value := 41
    addOne(&value)
    fmt.Println(value)

    var missing *int
    fmt.Println(missing == nil)
}`, 'The address of value is passed explicitly. The nil pointer is comparable to nil; dereferencing it would panic.'),
      p('Go has no pointer arithmetic. You can convert a pointer to `unsafe.Pointer` and then to `uintptr` for low-level work, but the result is not a safe pointer and the garbage collector may move or free the object. The safe language gives you addresses, not array walking. A pointer to a struct field is valid and keeps the whole struct alive; a pointer into a slice element is valid only while that backing array is alive and not reallocated by append.' ),
      p('Pointer receivers and pointer parameters are not the same decision. A pointer receiver lets a method mutate its receiver and avoids copying it; it also changes the method set. A pointer parameter is a function-level choice about mutation and identity. Use the smallest mechanism that expresses the contract: a value for a small immutable input, a pointer for a large struct or an output parameter, and a slice for a sequence. Returning a pointer is often a sign that the value has identity beyond the call.' ),
      p('A pointer into a slice is a pointer into a backing array, and append can replace that array. If you take `&values[i]` and then append enough elements to force growth, the pointer still refers to the old array while `values` now refers to a new one. The old array remains alive because the pointer keeps it reachable, so the program does not crash; it silently observes a stale copy. The safe rule is to take interior pointers only for a window in which the slice cannot grow, or to store indices and re-read after any append.' ),
      go(String.raw`package main

import "fmt"

func appendThree(values *[]int) {
    *values = append(*values, 3)
}

func main() {
    values := []int{1, 2}
    appendThree(&values)
    fmt.Println(values)
}`, 'A pointer to a slice header lets the callee replace the header, including length and capacity. This is occasionally useful for append helpers, but it makes the mutation less obvious than returning the new slice.'),
      p('Loop variables are another addressability trap. Before Go 1.22, a range loop reused one variable, so taking its address in every iteration produced several pointers to the same storage. Go 1.22 and later create a new variable per iteration, which makes the natural closure and pointer patterns safe. If a module declares an older language version, the old behavior still applies. Read the `go` directive in go.mod before relying on per-iteration semantics, and prefer passing the value explicitly when a reader could be unsure.' ),
      go(String.raw`package main

import "fmt"

func main() {
    var pointers []*int
    for _, value := range []int{1, 2, 3} {
        pointers = append(pointers, &value)
    }
    for _, pointer := range pointers {
        fmt.Print(*pointer, " ")
    }
}`, 'With the Go 1.22 range semantics, each iteration has its own value, so the pointers print 1 2 3. An older language version would make every pointer refer to the final value.'),
      quiz('What happens to a pointer to a slice element after append grows the slice?', ['It is automatically updated to the new array', 'It keeps pointing at the old array and may observe a stale value', 'The program fails to compile', 'The garbage collector rejects the pointer'], 1, 'Append may allocate a new backing array. An existing element pointer remains tied to the old array, which stays alive but is no longer the slice storage.'),
      broken(String.raw`package main

import "fmt"

type Point struct{ X, Y int }

func main() {
    p := &Point{X: 1, Y: 2}
    fmt.Println(p->X)
}`, 'compile error: syntax error: unexpected -> at end of statement. Go uses p.X for field access through a pointer; there is no arrow operator.'),
      note('Nil is not empty', 'A nil pointer, a nil slice, a nil map, and a nil interface are different values. A nil slice can be appended to and ranged over; a nil map can be read but not written; a nil pointer must be checked before dereference; a nil interface has no dynamic type. Do not use one nil check as a proxy for another. When an API accepts several optional references, document which nil values are meaningful.', 'warn'),
      quiz('What does passing a pointer to a struct allow?', ['The callee to mutate the caller’s struct', 'The callee to resize the struct', 'The caller to avoid defining fields', 'Automatic nil checks'], 0, 'A pointer gives the callee the address of the caller’s value, so writes through it are visible to the caller.'),
      quiz('What happens when you dereference a nil pointer?', ['It returns the zero value', 'It panics', 'It allocates a value', 'It is a compile error'], 1, 'Dereferencing nil is a runtime panic. The compiler cannot generally prove the pointer is non-nil.'),
      quiz('Why can returning &local be safe?', ['The stack is never reused', 'Escape analysis moves the value to the heap', 'Go uses a garbage-collected stack for all values', 'The pointer is converted to a value'], 1, 'If a pointer outlives its frame, the compiler arranges for the value to escape to the heap so the pointer remains valid.'),
      lab(
        'Deep Lab · Mutate through a pointer',
        'Write `increment(n *int)` that adds one through the pointer, call it on 41, and print the result.',
        'package main\n\nimport "fmt"\n\nfunc increment(n *int) {\n    // Add one through the pointer.\n}\n\nfunc main() {\n    value := 41\n    increment(&value)\n    fmt.Println(value)\n}',
        '42',
        ['Dereference with *n.', '*n++ adds one to the pointed-to value.'],
        'package main\n\nimport "fmt"\n\nfunc increment(n *int) {\n    *n++\n}\n\nfunc main() {\n    value := 41\n    increment(&value)\n    fmt.Println(value)\n}',
        'The pointer is explicit at the call site, so the mutation is visible to the reader. A value parameter would have changed only a copy.'
      )
    ],
    underHood: 'A pointer is a machine word containing an address. The garbage collector traces pointers to keep objects alive; an interior pointer to a struct field keeps the whole allocation reachable. Stack frames can grow and move, so a pointer to a stack value is adjusted if the value does not escape. Escape analysis is conservative: an interface conversion, a closure, or a send on a channel may force an allocation even when a human can see a shorter lifetime.',
    compare: 'C exposes pointer arithmetic and manual allocation; Rust distinguishes `&T`, `&mut T`, `Box<T>`, and raw pointers in the type system; Java references are garbage-collected handles with no arithmetic. Go pointers are safe addresses with no arithmetic, and the compiler decides stack versus heap. The model is simpler than C or Rust, but it still requires ownership discipline.',
    retrieval: {
      prompt: 'A method has a pointer receiver and mutates a field. A caller invokes it on a struct stored in a map value. What happens, and why?',
      answer: 'The call does not compile, because map elements are not addressable, so Go cannot take the address needed for a pointer-receiver method call. Even if the map stored pointers, the method would mutate the pointed-to struct. The repair is to store `*T` values in the map, or retrieve the value, call the method, and write it back. This is a consequence of addressability, not a special map rule.',
      hint: 'Map elements are values, not stable addresses.'
    },
    drill: [
      'Write a function that swaps two ints through pointers.',
      'Write a method with a pointer receiver and call it on an addressable value.',
      'Store a struct in a map and try a pointer-receiver call; read the compiler error.',
      'Run `go build -gcflags=-m` on a function that returns a pointer and find the escape note.'
    ],
    agenda: [
      'Minutes 0–20: run the Account example and draw the original and the copy.',
      'Minutes 20–45: write swap and increment functions; test nil behavior.',
      'Minutes 45–70: inspect escape analysis output for a returned pointer.',
      'Minutes 70–95: solve swap-ends and test an empty slice, one element, and duplicates.',
      'Minutes 95–120: answer the retrieval prompt and document one pointer ownership rule.'
    ],
    book: 'chapters 2.3.2 and 7.5, plus the Go memory model',
    checkpoint: checkpoint(
      'Use a pointer to set a local `value` from 1 to 9, then print it.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Use a pointer to set a local 'value' from 1 to 9, then print it.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '9',
      ['p points at value.', 'Assigning through *p changes the original.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    value := 1\n    p := &value\n    *p = 9\n    fmt.Println(value)\n}'
    ),
    problem: 'god-swap-ends'
  }),

  seminar({
    id: 'god-14-composition',
    number: 14,
    title: 'Composition, embedding, and options',
    summary: 'Build behavior by combining small types, use embedding deliberately, and design constructors and functional options that keep invariants intact.',
    tags: ['Composition', 'Embedding', 'Options', 'API design'],
    objectives: [
      'Use embedding for genuine “is a” behavior and named fields for “has a.”',
      'Design a constructor with functional options and validation.',
      'Avoid fragile base types and accidental API exposure through embedding.'
    ],
    body: [
      p('Go has no inheritance. It composes behavior by embedding one type in another or by holding a value in a named field. Embedding promotes the inner type’s fields and methods to the outer type, which is convenient for small shared behavior: a `Base` with audit fields, a `sync.Mutex`, a `Validator`. It is not subtyping: a `User` that embeds `Base` is not a `Base`, and code that accepts `Base` will not accept `User`. Named fields make the relationship explicit and avoid collisions; embed only when the outer type truly is the inner behavior plus more.' ),
      p('Composition also happens through interfaces. A service can hold a `Store` interface, a `Clock` interface, and a `Logger` interface, each small and replaceable in tests. That is dependency injection without a framework. The service’s constructor accepts the interfaces, validates that none is nil, and stores them in unexported fields. The caller decides which concrete implementations to use. This keeps the service independent of a database driver, a real clock, or a logging backend.' ),
      go(String.raw`package main

import "fmt"

type Base struct{ ID int }

func (b Base) Describe() string { return fmt.Sprintf("id=%d", b.ID) }

type User struct {
    Base
    Name string
}

func main() {
    u := User{Base: Base{ID: 7}, Name: "ada"}
    fmt.Println(u.ID, u.Name, u.Describe())
}`, 'Embedding promotes ID and Describe. User contains a Base; it is not a subtype, and code expecting Base will not accept User.'),
      p('A constructor with many optional settings becomes unreadable when every setting is a positional parameter. Functional options solve that: define `type Option func(*Server) error`, provide `WithPort`, `WithTimeout`, and apply them in `NewServer`. Each option validates its own value. The zero-config constructor remains simple, and callers read like a list of intentions. The cost is a little indirection; the benefit is a stable signature as options grow. Avoid options for required parameters: those belong in the constructor arguments.' ),
      go(String.raw`package main

import "fmt"

type Server struct {
    port    int
    timeout int
}

type Option func(*Server) error

func WithPort(port int) Option {
    return func(s *Server) error {
        if port < 1 || port > 65535 {
            return fmt.Errorf("port %d out of range", port)
        }
        s.port = port
        return nil
    }
}

func NewServer(options ...Option) (*Server, error) {
    s := &Server{port: 8080, timeout: 30}
    for _, option := range options {
        if err := option(s); err != nil {
            return nil, err
        }
    }
    return s, nil
}

func main() {
    s, err := NewServer(WithPort(9090))
    fmt.Println(s.port, err)
    _, err = NewServer(WithPort(70000))
    fmt.Println(err)
}`, 'The default is valid before options run. A bad option fails the constructor instead of producing a half-configured server.'),
      p('Embedding a mutex is a common trap. `type Cache struct { sync.Mutex; items map[string]int }` promotes Lock and Unlock, which is convenient, but it also exposes locking as part of Cache’s public API and makes copying the struct dangerous. A named field `mu sync.Mutex` is often better: the cache can offer `Get` and `Set` that lock internally, and callers cannot forget or double-lock. Embed when the promoted API is exactly what you want to expose; use a named field when it is an implementation detail.' ),
      p('Method promotion can create ambiguity. If two embedded types both have `String`, the outer type has no promoted `String` and a call is a compile error unless you define one. That is a feature: the compiler forces you to resolve the conflict. It can also expose methods you did not intend to promise. Review the method set of an exported type with `go doc`; embedding a large dependency can accidentally make your type satisfy interfaces you never designed for.' ),
      broken(String.raw`package main

import "fmt"

type A struct{ Name string }
type B struct{ Name string }
type C struct {
    A
    B
}

func main() {
    c := C{A{Name: "a"}, B{Name: "b"}}
    fmt.Println(c.Name)
}`, 'compile error: ambiguous selector c.Name. Both embedded types promote Name, so the outer type must choose one explicitly with c.A.Name or c.B.Name.'),
      note('Accept interfaces, return structs', 'A constructor should usually return a concrete `*Server`, not an interface. The caller can then use every exported method, and the concrete type can grow without breaking an interface promise. Accept small interfaces for the dependencies you need. This keeps the dependency arrow pointing inward and gives tests a narrow surface to fake. Returning an interface is justified when multiple implementations are the point and the concrete type is an implementation detail.', 'note'),
      quiz('What does embedding provide?', ['Inheritance and subtype polymorphism', 'Field and method promotion through composition', 'Automatic interface implementation', 'Multiple inheritance'], 1, 'Embedding places a value inside a struct and promotes its API. It does not create a subtype relationship.'),
      quiz('When is a functional option appropriate?', ['For a required parameter', 'For an optional setting with validation', 'To replace every constructor', 'To hide a global variable'], 1, 'Options keep the constructor signature stable as optional settings grow, and each option can validate itself.'),
      quiz('Why might a named mutex field be better than embedding sync.Mutex?', ['It locks faster', 'It keeps locking as an implementation detail', 'It makes the struct comparable', 'It avoids allocations'], 1, 'A named field prevents callers from locking the outer type directly and makes the synchronization policy internal.'),
      lab(
        'Deep Lab · A validated option',
        'Write `WithName` that rejects an empty name and sets the name. Use it to build a `User` named Ada and print the name.',
        'package main\n\nimport "fmt"\n\ntype User struct{ name string }\n\ntype Option func(*User) error\n\nfunc WithName(name string) Option {\n    // Validate and set the name.\n    return func(u *User) error { return nil }\n}\n\nfunc NewUser(options ...Option) (*User, error) {\n    u := &User{}\n    for _, option := range options {\n        if err := option(u); err != nil {\n            return nil, err\n        }\n    }\n    return u, nil\n}\n\nfunc main() {\n    u, _ := NewUser(WithName("Ada"))\n    fmt.Println(u.name)\n}',
        'Ada',
        ['Return a closure that checks name == "".', 'Set u.name only when the value is valid.'],
        'package main\n\nimport "fmt"\n\ntype User struct{ name string }\n\ntype Option func(*User) error\n\nfunc WithName(name string) Option {\n    return func(u *User) error {\n        if name == "" {\n            return fmt.Errorf("name is required")\n        }\n        u.name = name\n        return nil\n    }\n}\n\nfunc NewUser(options ...Option) (*User, error) {\n    u := &User{}\n    for _, option := range options {\n        if err := option(u); err != nil {\n            return nil, err\n        }\n    }\n    return u, nil\n}\n\nfunc main() {\n    u, _ := NewUser(WithName("Ada"))\n    fmt.Println(u.name)\n}',
        'The option owns its validation, so every construction path gets the same rule. The constructor only decides when to apply options and how to fail.'
      )
    ],
    underHood: 'Embedding is a compiler-level field with an implicit name (the type name). Promotion is resolved at compile time; there is no vtable for the outer type. A promoted method call passes the embedded value or its address as the receiver. If the embedded field is a pointer, promotion dereferences it; a nil embedded pointer makes the promoted call panic. Interface composition through embedding (`type ReadWriter interface { Reader; Writer }`) is a union of method sets, not runtime inheritance.',
    compare: 'Java and C++ use class inheritance with virtual dispatch; Rust uses traits and composition with explicit `impl`; Python uses multiple inheritance and MRO. Go’s embedding is composition with syntactic promotion, and interfaces provide the polymorphism. The design pushes you toward small types and explicit dependencies rather than deep hierarchies.',
    retrieval: {
      prompt: 'You embed a `Logger` struct in a service to reuse its methods. A caller now calls `service.Log` directly and bypasses your redaction rule. Explain the design error and two repairs.',
      answer: 'Embedding promoted the entire Logger API, so the service accidentally promised direct logging. Repair one: use a named unexported field and expose only the methods the service owns. Repair two: wrap the logger in a small interface with a redacting method and keep the raw logger private. Both keep the redaction rule inside the service; the first is simpler if no substitution is needed.',
      hint: 'Promotion exposes the whole method set, not just the method you wanted.'
    },
    drill: [
      'Embed a small struct and call a promoted method; then shadow it with an outer method.',
      'Embed two types with the same method and resolve the ambiguity explicitly.',
      'Write a constructor with three functional options and one validation error.',
      'Replace an embedded mutex with a named field and add Get/Set methods.'
    ],
    agenda: [
      'Minutes 0–20: run the embedding example and inspect the promoted method set with go doc.',
      'Minutes 20–45: build a Server with functional options and test invalid input.',
      'Minutes 45–70: reproduce an ambiguous selector and resolve it.',
      'Minutes 70–95: solve describe-embedded and test the promoted and overridden methods.',
      'Minutes 95–120: answer the retrieval prompt and review one type for accidental API exposure.'
    ],
    book: 'chapters 6.3 and 7.10, plus the functional options article by Dave Cheney',
    checkpoint: checkpoint(
      'Embed a `Name` struct with a `Label()` method in a `User`, then print the promoted label.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Embed a 'Name' struct with a 'Label()' method in a 'User', then print the promoted label.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'name:ada',
      ['The Label method is promoted from Name.', 'Call it on the User value.'],
      'package main\n\nimport "fmt"\n\ntype Name struct{ Value string }\nfunc (n Name) Label() string { return "name:" + n.Value }\n\ntype User struct{ Name }\n\nfunc main() {\n    u := User{Name{Value: "ada"}}\n    fmt.Println(u.Label())\n}'
    ),
    problem: 'god-describe-embedded'
  }),

  seminar({
    id: 'god-15-error-architecture',
    number: 15,
    title: 'An error architecture, not an error string',
    summary: 'Separate failure categories, wrap at layer boundaries, map errors to transport responses, and keep logs from becoming the only observability.',
    tags: ['Errors', 'Architecture', 'Boundaries', 'Logging'],
    objectives: [
      'Design a small error taxonomy for a service and map it to transport status.',
      'Decide where to wrap, join, log, and terminate on an error path.',
      'Keep error identity stable while adding human-readable context.'
    ],
    body: [
      p('A production error architecture has three jobs: tell the caller what happened in a form it can act on, preserve enough context for an operator, and avoid leaking implementation detail across a boundary. That usually means a small set of categories at the domain edge, such as validation, not found, conflict, unavailable, and internal. Each category has an identity, a safe public message, and a mapping to a transport status. The original error stays in the chain for logs; the public response carries only what the caller needs.' ),
      p('Wrap at layer boundaries, not at every line. A repository might return `ErrNotFound`; a service wraps it with the operation and identifier; an HTTP handler maps the identity to 404. The service should not know HTTP status codes, and the handler should not parse database strings. A typed error can carry structured fields such as `Field`, `RetryAfter`, or `RequestID`. Use `errors.As` to extract those fields and `errors.Is` for sentinel categories. The message is for humans; the type and sentinel are the API.' ),
      go(String.raw`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

type ConflictError struct{ Key string }

func (e ConflictError) Error() string { return "conflict: " + e.Key }

func classify(err error) string {
    switch {
    case errors.Is(err, ErrNotFound):
        return "404"
    case errors.As(err, new(ConflictError)):
        return "409"
    default:
        return "500"
    }
}

func main() {
    notFound := fmt.Errorf("load user 7: %w", ErrNotFound)
    conflict := fmt.Errorf("create user: %w", ConflictError{Key: "ada"})
    fmt.Println(classify(notFound), classify(conflict), classify(errors.New("boom")))
}`, 'The classifier depends on error identity and type, not on message text. Each layer can add context without changing the category.'),
      p('Do not log and return the same error at every layer. That produces duplicate lines and buries the cause. Pick an owner: the outermost handler logs the final error once with request context, while inner layers add context and return. A library should not log at all unless logging is its explicit purpose. If a layer must log because it recovers or retries, it should log the attempt and then return a new error that says what happened, not the same error again.' ),
      p('`errors.Join` is useful when an operation has several independent failures, such as closing multiple resources during shutdown. It returns an error whose message lists each cause and whose `Unwrap() []error` exposes them to `errors.Is` and `errors.As`. Join is not a substitute for choosing a primary error; if one failure caused the others, return the cause and attach cleanup failures as context. A joined error should be rare enough that its message remains readable.' ),
      p('At a process boundary, decide whether an error is fatal. A configuration error at startup is fatal: log it and exit nonzero. A request validation error is not: return a response and keep serving. A panic is for a broken invariant; a recover middleware can convert it to a 500, but it must log the stack and must not mark the request successful. The goal is not to eliminate every crash; it is to ensure that expected failures are values and unexpected failures are visible.' ),
      go(String.raw`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func lookup(key string) (string, error) {
    if key == "" {
        return "", fmt.Errorf("lookup %q: %w", key, ErrNotFound)
    }
    return "value", nil
}

func main() {
    _, err := lookup("")
    fmt.Println(err)
    fmt.Println(errors.Is(err, ErrNotFound))
}`, 'The wrapped error prints the context and unwraps to the sentinel. The caller can decide policy without matching the text.'),

      broken(String.raw`package main

import (
    "errors"
    "fmt"
)

func main() {
    err := errors.New("boom")
    if errors.Is(err) {
        fmt.Println("matched")
    }
}`, 'compile error: not enough arguments in call to errors.Is. errors.Is needs the error and the target to compare against; it is not a one-argument predicate.'),
      note('Public messages versus internal causes', 'A public error message should be stable, safe, and useful to the caller: “invalid email,” “not found,” “try again later.” It should not contain SQL, file paths, tokens, or stack traces. The internal cause can contain those details and belongs in logs with access controls. Keep the two separate at the boundary instead of trying to sanitize one string for both audiences. A correlation ID lets an operator connect the public response to the detailed log without exposing the details.', 'warn'),
      quiz('Where should an HTTP status code be chosen?', ['In the repository', 'In the HTTP handler that owns the response', 'In the error message', 'In a global variable'], 1, 'The handler translates domain error categories into transport status. The repository should not know HTTP.'),
      quiz('What is the main risk of logging an error at every layer?', ['The error loses its type', 'Duplicate noise hides the cause', 'The process exits too early', 'errors.Is stops working'], 1, 'Repeated logging multiplies lines and makes the actual failure harder to find. Log once at the handling boundary.'),
      quiz('When is errors.Join appropriate?', ['When one failure caused another', 'When several independent cleanup failures should all be reported', 'When you want to hide the cause', 'When the error is nil'], 1, 'Join preserves multiple independent causes. If one failure is primary, return it and attach context instead.'),
      lab(
        'Deep Lab · Classify a wrapped error',
        'Return a wrapped `ErrNotFound` from `load` and print `404` when `errors.Is` matches, otherwise `500`.',
        'package main\n\nimport (\n    "errors"\n    "fmt"\n)\n\nvar ErrNotFound = errors.New("not found")\n\nfunc load() error {\n    // Return a wrapped ErrNotFound.\n    return nil\n}\n\nfunc main() {\n    err := load()\n    if errors.Is(err, ErrNotFound) {\n        fmt.Println("404")\n    } else {\n        fmt.Println("500")\n    }\n}',
        '404',
        ['Use fmt.Errorf with %w.', 'The wrapper can add context such as load:.'],
        'package main\n\nimport (\n    "errors"\n    "fmt"\n)\n\nvar ErrNotFound = errors.New("not found")\n\nfunc load() error {\n    return fmt.Errorf("load: %w", ErrNotFound)\n}\n\nfunc main() {\n    err := load()\n    if errors.Is(err, ErrNotFound) {\n        fmt.Println("404")\n    } else {\n        fmt.Println("500")\n    }\n}',
        'The domain returns an identity; the boundary chooses a status. Neither layer has to parse the message.'
      )
    ],
    underHood: 'Wrapping allocates a small error struct holding a message and the cause. `errors.Is` walks the Unwrap chain until it finds a match or a nil; it also invokes an `Is` method when present. `errors.As` walks the chain and assigns the first matching type to the target. A custom error type should usually be a value or a pointer consistently; mixing them makes As targets surprising. The `%w` verb is handled by fmt and records the cause; `%v` does not.',
    compare: 'Rust’s `thiserror` and `anyhow` split typed library errors from contextual application errors; Java uses checked exceptions and cause chaining; Python uses exception classes and `raise ... from`. Go’s errors are values with no hierarchy, so identity comes from sentinels, types, and the Unwrap chain. The architecture is explicit and testable, but it requires discipline about what each layer promises.',
    retrieval: {
      prompt: 'A handler receives `fmt.Errorf("load account: %w", ErrNotFound)` and must return 404. Show the check. Then explain why `strings.Contains(err.Error(), "not found")` is unsafe.',
      answer: 'Use `errors.Is(err, ErrNotFound)`. It walks the wrapped chain to the sentinel. A substring check depends on the human-readable message, which can change for clarity, localization, or additional context; another unrelated error can contain the same words; and a sanitized public message may not contain the sentinel text at all. Identity belongs in the chain, not in the prose.',
      hint: 'The chain survives wrapping; text does not carry identity.'
    },
    drill: [
      'Define three domain error categories and map each to a status.',
      'Wrap a sentinel at two layers and prove errors.Is still finds it.',
      'Define a typed error with a field and extract it with errors.As.',
      'Join two cleanup errors and print the combined message; check errors.Is for one of them.'
    ],
    agenda: [
      'Minutes 0–20: run the classifier and trace each error through the chain.',
      'Minutes 20–45: design a validation error with field-level details.',
      'Minutes 45–70: add a handler mapping and keep the domain free of HTTP imports.',
      'Minutes 70–95: solve classify-error and test wrapped, joined, and unknown errors.',
      'Minutes 95–120: answer the retrieval prompt and review one package for duplicate logging.'
    ],
    book: 'chapter 5.4 and the errors package documentation; read the Go blog posts on error handling',
    checkpoint: checkpoint(
      'Wrap `ErrNotFound` with the prefix `load: ` and print the wrapped message.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Wrap 'ErrNotFound' with the prefix 'load: ' and print the wrapped message.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'load: not found',
      ['Use fmt.Errorf and %w.', 'Print the resulting error.'],
      'package main\n\nimport (\n    "errors"\n    "fmt"\n)\n\nvar ErrNotFound = errors.New("not found")\n\nfunc main() {\n    err := fmt.Errorf("load: %w", ErrNotFound)\n    fmt.Println(err)\n}'
    ),
    problem: 'god-classify-error'
  }),

  seminar({
    id: 'god-16-testing',
    number: 16,
    title: 'Tests that explain the contract',
    summary: 'Write table-driven tests, test behavior at boundaries, use fuzzing and benchmarks deliberately, and keep tests fast enough to run on every change.',
    tags: ['Testing', 'Table tests', 'Fuzzing', 'Benchmarks'],
    objectives: [
      'Turn a function contract into table-driven cases with clear names.',
      'Choose between unit, integration, and end-to-end tests from the failure you need to catch.',
      'Use fuzzing and benchmarks as evidence, not decoration.'
    ],
    body: [
      p('A test is an executable claim about behavior. The claim should be specific enough to fail for the right reason. A table-driven test gives each case a name, an input, and an expected output; `t.Run` makes failures readable and allows subtests to run independently. Test the public contract, not the private implementation. If a refactor that preserves behavior breaks a test, the test was coupled to the wrong thing. If a test passes when the behavior is wrong, it was too weak.' ),
      p('Boundaries are where bugs live: empty input, one element, duplicates, zero, negatives, maximum values, invalid UTF-8, canceled contexts, and errors from dependencies. A useful table includes the ordinary case, the boundary, and the failure. Do not write ten cases that all exercise the same branch. Coverage is a map, not a score; a line can be covered without its result being checked. Assert the output and the error identity, not just that the call returned.' ),
      go(String.raw`package main

import "fmt"

func classify(n int) string {
    switch {
    case n < 0:
        return "negative"
    case n == 0:
        return "zero"
    default:
        return "positive"
    }
}

func main() {
    cases := []struct {
        name string
        in   int
        want string
    }{
        {"negative", -1, "negative"},
        {"zero", 0, "zero"},
        {"positive", 4, "positive"},
    }
    for _, tc := range cases {
        got := classify(tc.in)
        fmt.Println(tc.name, got == tc.want)
    }
}`, 'A table names each case and checks one behavior. In a real test, t.Run(tc.name, ...) would report the failing case by name.'),
      p('Unit tests isolate a function or a small type. Integration tests exercise a real boundary: a database, an HTTP handler with a recorder, a filesystem. End-to-end tests exercise the whole program and are the slowest and most brittle. Most of your tests should be unit tests, with a smaller layer of integration tests for wiring and contracts. Use `httptest` for handlers, `t.TempDir()` for files, and interfaces for external services. Do not mock what you can run cheaply in memory.' ),
      go(String.raw`package main

import "fmt"

type Store interface{ Get(key string) (string, bool) }

type MemoryStore map[string]string

func (m MemoryStore) Get(key string) (string, bool) {
    value, ok := m[key]
    return value, ok
}

type Service struct{ store Store }

func (s Service) Lookup(key string) (string, bool) {
    value, ok := s.store.Get(key)
    if !ok {
        return "", false
    }
    return "value:" + value, true
}

func main() {
    service := Service{store: MemoryStore{"go": "deep"}}
    value, ok := service.Lookup("go")
    fmt.Println(value, ok)
}`, 'A tiny in-memory fake tests the service without a database. The interface is owned by the consumer and contains only the method the service needs.'),
      p('Fuzzing explores inputs you would not write by hand. A fuzz target takes a string or byte slice, calls the function, and asserts an invariant: no panic, output is valid UTF-8, parsing then formatting round-trips. Go’s fuzzer mutates inputs and saves failing cases in `testdata/fuzz`. Fuzzing is not a replacement for example-based tests; it is a search for edge cases. Run it for a bounded time in CI, and keep the seed corpus small and meaningful.' ),
      p('Benchmarks answer “how expensive,” not “is it correct.” `testing.Benchmark` runs a function repeatedly and reports nanoseconds per operation and allocations. Use `b.ReportAllocs`, avoid work the compiler can optimize away, and compare only benchmarks with the same shape. A benchmark that includes setup in the timed loop measures setup, not the operation. For performance work, record a baseline, change one thing, and compare distributions rather than a single noisy run.' ),
      broken(String.raw`package main

import "fmt"

func TestClassify(t *testing.T) {
    got := classify(0)
    if got != "zero" {
        t.Fatalf("got %q", got)
    }
}

func main() {
    fmt.Println("tests live in _test.go files")
}`, 'compile error: undefined: testing.T. The testing package is not imported, and tests belong in a _test.go file where the test harness supplies *testing.T.'),
      note('Test names are documentation', 'A failure message should say what was expected, what happened, and for which input. `assert.Equal`-style helpers can hide which value was which; a direct comparison with `t.Fatalf("classify(%d) = %q, want %q", input, got, want)` is often clearer. Name subtests after the behavior, not the index. A test that cannot explain its failure costs more time than it saves.', 'note'),
      quiz('Why use t.Run with table-driven tests?', ['To run tests in parallel automatically', 'To name each case so failures identify the behavior', 'To avoid assertions', 'To compile the test faster'], 1, 'Subtests give each case a name and isolate failure reporting, and can optionally run in parallel.'),
      quiz('Which is an integration test?', ['A pure function with table cases', 'An HTTP handler exercised through httptest with its real router', 'A benchmark of string concatenation', 'A fuzz target for a parser'], 1, 'The handler and router are real components wired together; only the external boundary may be faked.'),
      quiz('What does a benchmark measure?', ['Correctness of the output', 'Cost per operation under a defined workload', 'Test coverage', 'The number of goroutines'], 1, 'A benchmark measures time and allocations for a workload; it does not prove correctness.'),
      lab(
        'Deep Lab · A table with a boundary',
        'Check `classify(0) == "zero"` and `classify(-1) == "negative"` and print two `true` lines.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Check 'classify(0) == \"zero\"' and 'classify(-1) == \"negative\"' and print two 'true' lines.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'true\ntrue',
        ['Call classify with 0 and -1.', 'Compare each result with the expected string and print the boolean.'],
        'package main\n\nimport "fmt"\n\nfunc classify(n int) string {\n    if n < 0 {\n        return "negative"\n    }\n    if n == 0 {\n        return "zero"\n    }\n    return "positive"\n}\n\nfunc main() {\n    fmt.Println(classify(0) == "zero")\n    fmt.Println(classify(-1) == "negative")\n}',
        'The zero case is a boundary: it is neither positive nor negative. A good table includes it explicitly rather than relying on the default branch.'
      )
    ],
    underHood: '`go test` compiles the package with its `_test.go` files into a test binary. Tests run in the order they appear within a file unless `t.Parallel` is used; packages may run in parallel. `-count=1` disables the test result cache. `-race` instruments memory accesses to detect data races, at a significant cost. Fuzzing runs the seed corpus first, then mutates; failures are minimized and written to testdata. Benchmarks use a timer that can be stopped and restarted around setup.',
    compare: 'JUnit and pytest rely on discovery, fixtures, and rich assertion libraries; Rust’s built-in test harness uses `#[test]` and `cargo test`; Go keeps tests in the same package with a minimal `testing` API. Go has no built-in mocking framework or assertion DSL, which keeps failures plain but pushes more of the reporting work into the test author’s hands.',
    retrieval: {
      prompt: 'You are testing a parser. Name four table cases you would include before writing the implementation, and one invariant a fuzz target could check.',
      answer: 'Cases: empty input, a single valid token, a token at the maximum allowed length, and malformed input that must return an error rather than panic. A fuzz invariant: for any input, the parser either returns an error or returns an AST that formats back to a string which parses again without error. The invariant catches panics and round-trip inconsistencies that example tables miss.',
      hint: 'Boundaries, error paths, and a property that should hold for every input.'
    },
    drill: [
      'Rewrite a set of if-based checks as a named table.',
      'Add a test for empty input and one for a dependency error.',
      'Write an httptest handler test that checks status and body.',
      'Run a fuzz target for 10 seconds and inspect the corpus.'
    ],
    agenda: [
      'Minutes 0–20: run the table example and name every branch it covers.',
      'Minutes 20–45: write a table test for a classifier, including boundaries.',
      'Minutes 45–70: test an HTTP handler with httptest and a fake store.',
      'Minutes 70–95: solve pass-rate and test empty, all-fail, and all-pass inputs.',
      'Minutes 95–120: answer the retrieval prompt and add one fuzz invariant.'
    ],
    book: 'chapters 11.1–11.3, plus the testing package documentation',
    checkpoint: checkpoint(
      'Check that `classify(0)` is `"zero"` and print the boolean.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Check that 'classify(0)' is '\"zero\"' and print the boolean.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'true',
      ['Call classify with 0.', 'Compare with the string and print the result.'],
      'package main\n\nimport "fmt"\n\nfunc classify(n int) string {\n    if n == 0 { return "zero" }\n    return "other"\n}\n\nfunc main() {\n    fmt.Println(classify(0) == "zero")\n}'
    ),
    problem: 'god-pass-rate'
  }),

  seminar({
    id: 'god-17-modules',
    number: 17,
    title: 'Modules, versions, and the dependency contract',
    summary: 'Read a module graph, choose versions deliberately, use replace and workspaces for local development, and keep a library’s compatibility surface small.',
    tags: ['Modules', 'Semver', 'Workspaces', 'Dependencies'],
    objectives: [
      'Explain go.mod, go.sum, minimal version selection, and semantic import versioning.',
      'Use replace and go.work without committing local-only paths.',
      'Decide when to split a module and how to keep compatibility promises.'
    ],
    body: [
      p('A module is a versioned collection of packages with a `go.mod` at its root. The module path is the import prefix; the version is a semantic version tag such as `v1.4.2`. Go uses minimal version selection: it chooses the lowest version that satisfies every requirement in the graph, not the newest. That makes builds reproducible and avoids surprise upgrades, but it also means a dependency’s requirements can raise a version globally. `go list -m all` shows the selected versions, and `go mod graph` shows who required what.' ),
      p('Semantic import versioning says that a module at v2 or higher must include the major version in its path: `example.com/lib/v2`. That lets v1 and v2 coexist in one build, because they are different import paths. A v0 module has no compatibility promise; a v1 module promises backward compatibility within the major version. Breaking changes require a new major path, not a new tag on the old path. This is a social contract enforced by the import path, not by the compiler.' ),
      go(String.raw`package main

import (
    "fmt"
    "strings"
)

func main() {
    module := "example.com/ledger/v2"
    parts := strings.Split(module, "/")
    fmt.Println(parts[len(parts)-1])
    fmt.Println(strings.HasSuffix(module, "/v2"))
}`, 'A major version suffix is part of the import path. v1 and v2 can be imported side by side because they are different paths.'),
      p('`go.sum` records checksums for module content. It is not a lockfile in the npm sense: it does not pin the selected version graph, but it verifies that the content you download matches what was reviewed. Commit it for applications and libraries. `GONOSUMDB`, `GONOPROXY`, and `GOPRIVATE` control checksum database and proxy behavior for private modules; prefer `GOPRIVATE` plus a proper proxy over disabling verification globally. A missing go.sum entry is a supply-chain question, not a formatting nuisance.' ),
      p('`replace` rewrites a module path or version to another location. It is useful for local development and for testing a fork, but it is not a publishing mechanism: a replace in your go.mod is not applied to consumers of your module. Do not commit a replace that points at `../local-checkout`; it breaks everyone else. A `go.work` file is better for multi-module local development because it is explicitly a workspace file and can be kept out of the published module. Use `go work sync` to reconcile requirements.' ),
      go(String.raw`package main

import "fmt"

func compatible(current, next string) bool {
    return current == next
}

func main() {
    fmt.Println(compatible("v1.9.0", "v1.10.0"))
    fmt.Println(compatible("v2.0.0", "v1.9.0"))
}`, 'This toy comparison illustrates the compatibility rule: v1 minors are compatible; a new major is a different contract and usually a different import path.'),
      p('Vendoring copies module source into `vendor/`. It makes a build independent of the network and the module proxy, at the cost of a larger repository and an explicit `go mod vendor` step after dependency changes. Use it when the build environment cannot reach a proxy or when review requires the exact dependency source. Do not use it to avoid understanding the module graph. `go mod verify` still checks the cache, and `go mod tidy` is what reconciles go.mod and go.sum with the imports actually used; run it deliberately, review the diff, and never let a tool silently add a dependency.' ),
      shell(String.raw`go work init ./app ./shared
go work use ./tools
go work sync
go mod tidy
go mod verify
go list -m all`, 'A workspace joins local modules for development without publishing replace directives. The last three commands reconcile and inspect the dependency graph.'),
      p('Split a module when it has an independent release cadence, a genuinely separate dependency set, or a boundary you want to version independently. Do not split because the directory tree looks large. Every module adds a version, a tag, a compatibility promise, and a dependency graph. A single module with `internal/` packages is often the right default. If a subpackage needs a heavy dependency that most consumers do not, that is a reason to split; if it is just organization, use packages.' ),
      broken(String.raw`package main

import "fmt"

func main() {
    fmt.Println("module example.com/ledger/v2")
    fmt.Println(undefinedModuleSymbol)
}`, 'compile error: undefined: undefinedModuleSymbol. A module path does not create symbols; imports and declarations do.'),
      note('Do not fight minimal version selection', 'If you need a newer version than the graph selects, require it explicitly with `go get example.com/lib@v1.5.0`. If a dependency requires a version you cannot use, `replace` or a fork may be a temporary fix, but the long-term answer is to upgrade or isolate the dependency. MVS is not “oldest is best”; it is “the lowest version that satisfies every stated requirement,” which keeps builds stable until someone deliberately raises a requirement.', 'note'),
      quiz('What version does Go select when two modules require different compatible versions?', ['The newest', 'The lowest version satisfying all requirements', 'The version in go.sum', 'A random compatible version'], 1, 'Minimal version selection picks the lowest version that satisfies the graph.'),
      quiz('Why does a v2 module need /v2 in its path?', ['To make the binary larger', 'To allow v1 and v2 to coexist', 'To enable semantic versioning checks', 'To avoid go.sum'], 1, 'The major suffix makes the import path unique, so both major versions can be in one build.'),
      quiz('What is a go.work file for?', ['Publishing a module', 'Developing several modules together locally', 'Replacing go.sum', 'Pinning a compiler version'], 1, 'A workspace lets local modules resolve each other without publishing or committing replace directives.'),
      lab(
        'Deep Lab · Read the major',
        'Given `example.com/ledger/v2`, print `v2` and `true` for the suffix check.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Given 'example.com/ledger/v2', print 'v2' and 'true' for the suffix check.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'v2\ntrue',
        ['Split the path on / and take the last part.', 'Use strings.HasSuffix(module, "/v2").'],
        'package main\n\nimport (\n    "fmt"\n    "strings"\n)\n\nfunc main() {\n    module := "example.com/ledger/v2"\n    parts := strings.Split(module, "/")\n    fmt.Println(parts[len(parts)-1])\n    fmt.Println(strings.HasSuffix(module, "/v2"))\n}',
        'The major version is visible in the import path, which is what lets two incompatible contracts coexist in one program.'
      )
    ],
    underHood: 'The module cache lives under `GOMODCACHE`, keyed by module path and version, with a download cache and extracted source. `go.sum` hashes the module zip and its go.mod. The go command verifies downloads against sum.golang.org unless the module matches GOPRIVATE or GONOSUMDB. `go mod tidy` adds missing requirements and removes unused ones but does not upgrade versions arbitrarily. A `vendor/` directory, when present, makes builds use checked-in source; it is a deployment choice, not a default.',
    compare: 'npm allows multiple versions of a package in one tree and installs the newest matching semver; Maven and Gradle resolve to a single version, often the highest; Cargo uses a lockfile and semver-compatible resolution. Go’s MVS chooses the lowest satisfying version and makes major versions distinct import paths. The model is conservative and reproducible, at the cost of explicit upgrades.',
    retrieval: {
      prompt: 'A dependency’s go.mod requires `example.com/lib v1.4.0`, your go.mod requires v1.2.0, and another dependency requires v1.6.0. Which version is selected, and how would you intentionally use v1.7.0?',
      answer: 'MVS selects v1.6.0, the lowest version that satisfies all requirements. To use v1.7.0, add an explicit requirement with `go get example.com/lib@v1.7.0` or edit go.mod, then run `go mod tidy`. The selected version is recorded in the module graph, not in go.sum alone; go.sum verifies content for whichever versions are downloaded.',
      hint: 'Minimal version selection satisfies the maximum lower bound.'
    },
    drill: [
      'Create two local modules and connect them with a replace; then move the replace into go.work.',
      'Run `go list -m all` and `go mod graph`; find one indirect requirement.',
      'Add a v2 module path and import it alongside v1 in a toy example.',
      'Run `go mod tidy` after deleting an import and inspect the diff.'
    ],
    agenda: [
      'Minutes 0–20: inspect a go.mod and map each directive to its purpose.',
      'Minutes 20–45: create a local dependency and resolve it with replace, then with go.work.',
      'Minutes 45–70: trace MVS with two conflicting compatible requirements.',
      'Minutes 70–95: solve canonical-import and normalize version suffixes.',
      'Minutes 95–120: answer the retrieval prompt and write a dependency upgrade policy.'
    ],
    book: 'chapter 10 and the Go modules reference; read the semantic import versioning proposal',
    checkpoint: checkpoint(
      'Print the last path element of `example.com/ledger/v2` using strings.Split.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Print the last path element of 'example.com/ledger/v2' using strings.Split.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'v2',
      ['Split on the slash.', 'Index the final element with len(parts)-1.'],
      'package main\n\nimport (\n    "fmt"\n    "strings"\n)\n\nfunc main() {\n    parts := strings.Split("example.com/ledger/v2", "/")\n    fmt.Println(parts[len(parts)-1])\n}'
    ),
    problem: 'god-canonical-import'
  }),

  seminar({
    id: 'god-18-encoding',
    number: 18,
    title: 'Encoding at the boundary',
    summary: 'Use JSON tags and streaming decoders, validate before trusting, and keep wire formats from leaking into domain types.',
    tags: ['JSON', 'Encoding', 'Validation', 'Streaming'],
    objectives: [
      'Map a wire format to a domain type with explicit tags and validation.',
      'Choose between Unmarshal, Decoder, and streaming for different payload sizes.',
      'Handle unknown fields, nulls, numbers, and versioning without silent data loss.'
    ],
    body: [
      p('Encoding is a boundary, not a formatting detail. A JSON payload is untrusted bytes from another system; the domain type is a validated value your program can rely on. Keep the two separate when their shapes diverge, and use a small DTO at the edge to decode, validate, and translate. Tags such as `json:"name"` define the wire name; `json:"-"` excludes a field; `omitempty` omits zero values on marshal. A tag is a compatibility promise: renaming it breaks clients even if the Go field is unchanged.' ),
      p('`json.Unmarshal` reads the whole payload into memory. `json.NewDecoder(r).Decode(&v)` streams from a reader and is the right default for HTTP bodies and large files. A decoder can enforce a size limit with `http.MaxBytesReader` or an `io.LimitReader`. It can reject unknown fields with `DisallowUnknownFields`, which is useful for strict configuration and dangerous for forward-compatible APIs. Decide explicitly whether unknown fields are an error, ignored, or preserved.' ),
      go(String.raw`package main

import (
    "encoding/json"
    "fmt"
)

type User struct {
    ID    int    ` + "`json:\"id\"`" + `
    Name  string ` + "`json:\"name\"`" + `
    Email string ` + "`json:\"email,omitempty\"`" + `
}

func main() {
    data := []byte(` + "`" + `{"id":7,"name":"ada"}` + "`" + `)
    var user User
    if err := json.Unmarshal(data, &user); err != nil {
        panic(err)
    }
    fmt.Println(user.ID, user.Name, user.Email)

    encoded, _ := json.Marshal(user)
    fmt.Println(string(encoded))
}`, 'The tags define the wire names. The missing email stays empty and is omitted on marshal because of omitempty.'),
      p('JSON numbers decode into `float64` when the target is `any`, which loses precision for large integers. Decode into a typed struct or use `json.Decoder.UseNumber` when the exact representation matters. A null into a non-pointer field leaves the zero value; a null into a pointer sets it to nil. That distinction can encode “absent” versus “explicitly zero,” but only if the type preserves it. Do not use `omitempty` on a field where zero is a meaningful value unless the wire contract says so.' ),
      go(String.raw`package main

import (
    "encoding/json"
    "fmt"
    "strings"
)

type Event struct {
    Type string          ` + "`json:\"type\"`" + `
    Data json.RawMessage ` + "`json:\"data\"`" + `
}

func main() {
    decoder := json.NewDecoder(strings.NewReader(` + "`" + `{"type":"created","data":{"id":7}}` + "`" + `))
    decoder.DisallowUnknownFields()
    var event Event
    if err := decoder.Decode(&event); err != nil {
        panic(err)
    }
    fmt.Println(event.Type, string(event.Data))
}`, 'RawMessage defers decoding of the payload until the event type is known. DisallowUnknownFields makes the envelope strict.'),
      p('Versioning a wire format is easier when the envelope carries a version and the payload is decoded lazily. Add fields, do not repurpose them; keep old readers working during a rollout. A boolean that once meant “enabled” cannot later mean “disabled” without a new field. For breaking changes, introduce a new endpoint or a new version key. Test round-trips and old payloads explicitly. A JSON schema or contract test catches drift earlier than a production incident.' ),
      p('Other encodings follow the same boundary rule. `encoding/xml` uses struct tags and is stricter about structure; `encoding/csv` needs explicit header and quoting policy; protobuf and MessagePack have their own schemas and compatibility rules. The common mistake is to decode directly into a domain entity with database tags, JSON tags, and validation all on one struct. That couples the wire format, storage format, and business rules, so a change to one becomes a migration for all three. Use separate types when the shapes differ.' ),
      go(String.raw`package main

import (
    "encoding/json"
    "fmt"
)

type User struct {
    name string ` + "`json:\"name\"`" + `
}

func main() {
    var user User
    err := json.Unmarshal([]byte(` + "`" + `{"name":"ada"}` + "`" + `), &user)
    fmt.Println(err, user.name)
}`, 'This compiles and runs, but prints `<nil> ` — the unexported field is invisible to encoding/json, so the value is silently discarded. Exported fields are required for the default codec.'),
      broken(String.raw`package main

import "encoding/json"

func main() {
    var data []byte
    json.Marshal(data, nil)
}`, 'compile error: too many arguments in call to json.Marshal. Marshal takes exactly one value; check the signature before guessing.'),

      note('Unknown fields are a policy decision', 'Strict decoding catches typos in configuration and contract drift in internal APIs. Lenient decoding lets older services ignore fields added by newer producers, which is essential for rolling upgrades. There is no universal right answer. Choose per boundary: strict for config and admin input, lenient for public APIs where clients may send extra data, and explicit versioning when the meaning changes. Document the choice next to the decoder.', 'warn'),
      quiz('Which decoder should you use for a large HTTP request body?', ['json.Unmarshal after io.ReadAll', 'json.NewDecoder on the body', 'fmt.Scan', 'A regexp'], 1, 'A streaming decoder avoids buffering the whole payload and can stop at the first invalid value.'),
      quiz('What happens when JSON has a field not present in the struct?', ['It always errors', 'It is ignored unless DisallowUnknownFields is set', 'It is stored in a map', 'It overwrites the next field'], 1, 'The default decoder ignores unknown fields; DisallowUnknownFields makes them an error.'),
      quiz('Why can decoding a large integer into any lose precision?', ['JSON only supports floats', 'The default number type is float64', 'Go integers are 32-bit', 'The decoder rounds all values'], 1, 'Without UseNumber or a typed target, numbers become float64 and lose integer precision beyond 2^53.'),
      lab(
        'Deep Lab · Round-trip a tagged struct',
        'Decode `{"id":7,"name":"ada"}` into a User with json tags, then print the ID and name.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Decode '{\"id\":7,\"name\":\"ada\"}' into a User with json tags, then print the ID and name.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '7 ada',
        ['Use json.Unmarshal with a []byte payload.', 'Print user.ID and user.Name.'],
        'package main\n\nimport (\n    "encoding/json"\n    "fmt"\n)\n\ntype User struct {\n    ID   int    `json:"id"`\n    Name string `json:"name"`\n}\n\nfunc main() {\n    var user User\n    if err := json.Unmarshal([]byte(`{"id":7,"name":"ada"}`), &user); err != nil {\n        panic(err)\n    }\n    fmt.Println(user.ID, user.Name)\n}',
        'The tags connect wire names to Go fields. Without them, the codec falls back to case-insensitive field names, which is convenient but not a stable contract.'
      )
    ],
    underHood: 'encoding/json reflects over exported fields, caches type metadata, and calls MarshalJSON/UnmarshalJSON when a type implements them. A decoder buffers tokens and can stream arrays and objects; it does not load the entire input unless you ask it to. Struct tags are read at run time by reflection, so a malformed tag is silently ignored; tests are the safety net. HTML escaping is on by default for strings, which is why `<` appears as `\\u003c` in marshaled output.',
    compare: 'Python’s json module maps to dicts and lists dynamically; Rust’s serde derives encoders at compile time and makes unknown-field policy explicit; Java’s Jackson uses annotations and a runtime mapper. Go’s encoding/json is reflection-based and simple, with tags as the contract. It is slower than generated codecs but predictable, and it keeps the standard library dependency-free.',
    retrieval: {
      prompt: 'A JSON API adds a new optional field. Your service uses DisallowUnknownFields. What happens during a rolling deploy, and how do you fix the policy?',
      answer: 'The old service rejects payloads containing the new field, so requests fail even though the field is optional. During a rolling upgrade, strict decoding is the wrong policy at that boundary. Remove DisallowUnknownFields for the public payload, or gate strictness by endpoint/version and add the field to the struct first. Keep strict decoding for configuration where unknown keys usually indicate a typo.',
      hint: 'Old readers and new writers coexist during a rollout.'
    },
    drill: [
      'Add JSON tags to a struct and round-trip it.',
      'Decode a payload with an unknown field under both policies.',
      'Use json.RawMessage to defer decoding an event payload.',
      'Decode a large integer into any and into json.Number; compare the results.'
    ],
    agenda: [
      'Minutes 0–20: run the tagged struct example; inspect the marshaled bytes.',
      'Minutes 20–45: compare Unmarshal with Decoder and add a body size limit.',
      'Minutes 45–70: design an event envelope with RawMessage and a version field.',
      'Minutes 70–95: solve json-kind and handle null, number, and missing fields.',
      'Minutes 95–120: answer the retrieval prompt and write a wire-compatibility test.'
    ],
    book: 'chapter 4.5 and the encoding/json documentation',
    checkpoint: checkpoint(
      'Marshal a struct with `Name string` tagged `json:"name"` and print the JSON.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Marshal a struct with 'Name string' tagged 'json:\"name\"' and print the JSON.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '{"name":"ada"}',
      ['json.Marshal returns bytes and an error.', 'Convert the bytes to a string to print them.'],
      'package main\n\nimport (\n    "encoding/json"\n    "fmt"\n)\n\ntype User struct {\n    Name string `json:"name"`\n}\n\nfunc main() {\n    data, _ := json.Marshal(User{Name: "ada"})\n    fmt.Println(string(data))\n}'
    ),
    problem: 'god-json-kind'
  })
];
