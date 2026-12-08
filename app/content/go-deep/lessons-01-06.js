import { p, go, broken, shell, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint, seminar, problem } from './shared.js';

export const tutorials = [
  seminar({
    id: 'god-01-toolchain',
    number: 1,
    title: 'The go command is the laboratory',
    summary: 'Read go.mod as a contract, use the build cache and build tags deliberately, and turn go env, go list, go vet, and go test into questions you can answer quickly.',
    tags: ['Toolchain', 'Modules', 'Build tags', 'Diagnostics'],
    objectives: [
      'Explain what go run, go build, go install, go test, go vet, and go list each produce.',
      'Read go.mod, go.sum, GOFLAGS, GOCACHE, and a build tag as parts of one build plan.',
      'Diagnose a package that builds for one platform but not another without guessing.'
    ],
    body: [
      p('The `go` command is not a single command with subcommands bolted on. It is a build planner: it reads a module graph, selects packages, chooses a target platform, computes a cache key, invokes the compiler and linker, and then may run the result. `go run` is the short path from source to a process; `go build` stops at an executable or archive; `go test` builds a separate test binary; `go vet` runs analyzers over the typed program; `go list` answers questions about the graph without compiling everything. When a build behaves strangely, ask which of those stages you are actually in.' ),
      p('A module is a tree of packages with one `go.mod` at its root. The module path is both an import prefix and an identity: if the module is `example.com/ledger`, the package in `internal/store` is imported as `example.com/ledger/internal/store`. `go.mod` records the module path, the Go language version, the direct requirements, and optional replacements. `go.sum` records checksums for module content. The language version is not the same as the installed toolchain; a `go 1.24` directive says which language semantics the module expects, while `toolchain go1.27.4` can request a newer toolchain without changing the language version.' ),
      p('The build cache is keyed by source content, compiler version, target, build tags, and flags, not by directory timestamps. That is why changing a build tag can rebuild a package even when no `.go` file was edited. `GOCACHE` points at the cache; `GOFLAGS` supplies defaults such as `-trimpath`; `GOOS` and `GOARCH` select a target. `go env -w` writes user defaults, while `GOFLAGS=-mod=readonly` in CI prevents a build from silently editing `go.mod`. Keep machine-specific paths out of a committed `go.env` and put the project contract in `go.mod` instead.' ),
      go(String.raw`package main

import (
    "fmt"
    "strings"
)

func main() {
    parts := []string{"example.com", "ledger", "internal", "store"}
    fmt.Println(strings.Join(parts, "/"))
    fmt.Println("go test ./...")
}`, 'A module path is just the stable import prefix. The package name inside the directory can differ, but callers import the path.'),
      p('Build tags are compile-time predicates. A file beginning with `//go:build linux && amd64` participates only when both conditions are true. The older `// +build` form is historical; new code should use `//go:build`. Tags are not configuration values and should not become a hidden feature-flag system. Use them for real platform differences: syscall wrappers, cgo alternatives, or test-only fixtures. The test tag is special: a file with `//go:build integration` is skipped unless `go test -tags=integration` is used, which keeps slow or destructive tests out of the default loop.' ),
      shell(`go env GOPATH GOMODCACHE GOCACHE GOOS GOARCH
go list -m all
go list -f '{{.ImportPath}} {{.GoFiles}}' ./...
go build -trimpath -o bin/ledger ./cmd/ledger
go test -run TestLedger -count=1 ./internal/...
go vet ./...
GOOS=linux GOARCH=arm64 go build ./cmd/ledger`, '`go list` is the inspection tool: it prints package metadata without running the program. `-trimpath` removes local absolute paths from the binary, which makes builds easier to reproduce.'),
      p('The standard project layout is a convention, not a compiler rule. `cmd/ledger/main.go` holds a small entry point; `internal/` holds packages that only this module may import; `pkg/` is optional and often unnecessary; tests live beside the code they test, with `_test.go`. `internal` is enforced by the Go tool, not by style. A library should expose a small root package and keep implementation packages under `internal/`. A binary should parse flags, configure dependencies, and call a `run` function; the `run` function should be testable without `os.Exit`.' ),
      go(String.raw`package main

import "fmt"

type store struct{ count int }

func (s *store) Add(n int) { s.count += n }

func main() {
    s := &store{}
    for _, n := range []int{2, 3, 5} {
        s.Add(n)
    }
    fmt.Println(s.count)
}`, 'A package is a compilation boundary. Unexported identifiers such as store and count are visible only inside that package; exported identifiers begin with an uppercase letter.'),
      broken(String.raw`package main

import "fmt"

func main() {
    fmt.Println("never reached")
}

func main() {}`, 'compile error: main is redeclared in this block. A package has exactly one entry point named main, and two declarations with the same name cannot coexist.'),
      note('Diagnose the environment before the code', 'Run `go env GOMOD`, `go env GOFLAGS`, and `go version` when a build differs between machines. `go env GOMOD` tells you whether you are inside a module at all. `go list -m` shows the selected module versions; `go mod graph` shows why a version was selected. A surprising compile error can be a toolchain mismatch, a build tag that excluded the file you expected, or a module cache with an old dependency. Check those facts before editing source.', 'warn'),
      quiz('Which command type-checks and runs tests but does not install a reusable binary?', ['go install', 'go test', 'go build -o /usr/local/bin/app', 'go mod download'], 1, 'go test compiles a test binary in the cache and runs it; it does not install the package into GOBIN.'),
      quiz('What does the go directive in go.mod control?', ['The installed compiler binary', 'The language semantics the module expects', 'The operating system target', 'The module checksum'], 1, 'The go directive sets the language version and default toolchain behavior; GOOS/GOARCH select the target and go.sum holds checksums.'),
      quiz('When should a build tag be used?', ['To hide unfinished features from users', 'To select platform-specific or integration-only files', 'To choose a database at runtime', 'To replace environment variables'], 1, 'Build tags are compile-time file selection. Runtime configuration belongs in flags, environment variables, or config files.'),
      lab(
        'Deep Lab · Name the build contract',
        'Print three lines: the import path `example.com/ledger/store`, the target `linux/amd64`, and the test command `go test ./...`.',
        'package main\n\nimport "fmt"\n\nfunc main() {\n    // Print the three contract lines.\n    fmt.Println("todo")\n}',
        'example.com/ledger/store\nlinux/amd64\ngo test ./...',
        ['Use one fmt.Println per line.', 'A slash-separated platform is just text here; GOOS and GOARCH are separate environment values.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("example.com/ledger/store")\n    fmt.Println("linux/amd64")\n    fmt.Println("go test ./...")\n}',
        'The module path, target pair, and test command are three independent parts of a build plan. Naming them separately prevents “it works on my machine” from becoming a single vague question.'
      )
    ],
    underHood: 'The go command keeps a content-addressed action cache. For each build action it hashes the compiler version, flags, environment values that affect output, source files, and imported package archives. A cache hit reuses the archive; a miss recompiles. `go build -x` prints the underlying compile and link commands, and `go build -work` keeps the temporary work directory so you can inspect generated files. `-trimpath` removes absolute source paths from the binary; `-buildvcs=false` avoids embedding VCS metadata when the repository state is unavailable.',
    compare: 'Cargo separates manifest resolution, compilation, and test execution but hides more of the linker; npm treats the package manager and runtime as separate ecosystems. Go deliberately combines module resolution, compilation, testing, vetting, and documentation in one command. The cost is a large command surface; the benefit is that a new contributor needs one tool and one module file to reproduce the build.',
    retrieval: {
      prompt: 'A file is present but `go build` behaves as if it does not exist. Name the three facts you check before changing the source.',
      answer: 'First, whether the file is excluded by a `//go:build` constraint for the current GOOS, GOARCH, or tags. Second, whether the package directory is actually included by the pattern you passed to the go command. Third, whether the module or workspace root is the one you think it is, using `go env GOMOD` and `go list`. A file can be present and still be outside the selected build.',
      hint: 'Think about compile-time selection, package patterns, and the module root.'
    },
    drill: [
      'Create a module, add a `cmd/tool` package, and run it with `go run ./cmd/tool` rather than from inside the directory.',
      'Add a file with `//go:build linux` and confirm `go list` excludes it on Windows while `GOOS=linux go list` includes it.',
      'Break an import path, run `go list`, and identify whether the failure is resolution or compilation.',
      'Run `go build -trimpath -x` and find the compile command for one package in the output.'
    ],
    agenda: [
      'Minutes 0–20: create a module and a command package; inspect go.mod, go.sum, and go env.',
      'Minutes 20–45: run build, run, test, vet, and list; write one sentence for each output.',
      'Minutes 45–70: add a build-tagged file and prove which target includes it.',
      'Minutes 70–95: solve the module-path problem and implement the printed contract.',
      'Minutes 95–120: answer the retrieval prompt from memory, then reproduce one cache miss with `-x`.'
    ],
    book: 'chapters 1 and 10, plus the go command documentation',
    checkpoint: checkpoint(
      'Print the words `module`, `build`, and `test`, each on its own line.',
      'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("module")\n    fmt.Println("build")\n}',
      'module\nbuild\ntest',
      ['One fmt.Println per word.', 'Add the missing third line.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("module")\n    fmt.Println("build")\n    fmt.Println("test")\n}'
    ),
    problem: 'god-module-path'
  }),

  seminar({
    id: 'god-02-values',
    number: 2,
    title: 'Values, zero values, and the width of a decision',
    summary: 'Choose numeric widths from the domain, understand constants and iota, and keep bytes, runes, strings, and floats from silently changing meaning at a boundary.',
    tags: ['Types', 'Integers', 'Floats', 'Runes', 'Constants'],
    objectives: [
      'Use Go zero values and composite literals without hiding uninitialized state.',
      'Choose integer widths and conversions from range, overflow, and wire-format requirements.',
      'Explain the difference between byte, rune, string length, and character count.'
    ],
    body: [
      p('Go gives every variable a zero value. An `int` is `0`, a `string` is `""`, a `bool` is `false`, a pointer is `nil`, and a struct is the zero value of each field. This is not a convenience detail; it is a design constraint. A zero value should be useful whenever possible. A `bytes.Buffer` is ready to use, a `sync.Mutex` is unlocked, and a `nil` slice can be appended to. A zero value that panics or silently means “unconfigured” pushes complexity onto every caller.' ),
      p('Numeric widths are a domain decision. `int` is machine-sized and the default for counts and indexes; `int64` is a wire and time.Duration width; `int32` often appears in APIs and rune values; `byte` is an alias for `uint8`. Unsigned types are not “safer”: subtracting below zero wraps to a huge value. Choose a width because the value has a range, a protocol, or an interoperability requirement. Convert at the boundary, validate before converting, and keep the rest of the program in one clear domain type.' ),
      go(String.raw`package main

import "fmt"

type Weekday int

const (
    Sunday Weekday = iota
    Monday
    Tuesday
)

func main() {
    var count int
    var label string
    var ready bool
    fmt.Printf("%d %q %t\n", count, label, ready)
    fmt.Println(Sunday, Monday, Tuesday)
    fmt.Println(float64(7) / 2)
}`, 'The zero values are 0, the empty string, and false. iota numbers the constants from zero; float64 division keeps the fractional part.'),
      p('Constants in Go are untyped until they are used, and they are evaluated with arbitrary precision. `const big = 1 << 40` is fine even on a 32-bit target until you force it into an `int`. A typed constant must fit its type at compile time. The compiler rejects both `var b byte = 300` and the constant conversion `byte(300)`: a constant conversion is checked for representability, not silently truncated. Truncation appears only when the value is non-constant, as in `byte(n)` for an `int` variable `n`. Conversions are not validations. At an input boundary use `strconv.Atoi`, `ParseInt`, or a range check first, then convert to the narrower type with a documented policy.' ),
      p('Strings are immutable byte sequences, conventionally UTF-8. `len(s)` counts bytes, `s[i]` returns a byte, and `for i, r := range s` decodes runes. A rune is an alias for `int32` and represents one Unicode code point. A grapheme cluster, such as an emoji with a skin-tone modifier, may contain several runes. Use `utf8.RuneCountInString` when you mean code points and `strings` or `unicode` packages when you mean user-visible text. Never slice a string at an arbitrary byte index unless you know the boundary is ASCII or have validated the rune boundary.' ),
      go(String.raw`package main

import (
    "fmt"
    "unicode/utf8"
)

func main() {
    text := "gö"
    fmt.Println(len(text), utf8.RuneCountInString(text))
    for i, r := range text {
        fmt.Println(i, string(r))
    }
    b := []byte(text)
    fmt.Println(b[0], b[1])
}`, 'g is one byte, ö is two bytes in UTF-8. The range index is a byte offset; the value is a rune.'),
      p('Floats are IEEE-754 values. `0.1 + 0.2` is not exactly `0.3`; compare with a tolerance or use integer units for money. `math.NaN()` is not equal to itself, so `x != x` detects it. `math.Inf` propagates through arithmetic. `float32` has roughly seven significant decimal digits; use it for storage or graphics only when that precision is acceptable. `strconv.FormatFloat` makes formatting explicit, and `math.Round` is not the same as formatting to two decimals. A price is usually an integer number of cents, not a float.' ),
      broken(String.raw`package main

import "fmt"

func main() {
    var small int8 = 200
    fmt.Println(small)
}`, 'compile error: cannot use 200 (untyped int constant) as int8 value in variable declaration (overflows). The literal is checked at compile time; a conversion would truncate instead of validating.'),
      note('Zero values are API decisions', 'A `bufio.Scanner` zero value is not usable because its buffer and reader are nil; it must be created with a constructor. A `http.Client` zero value is usable and means “use sensible defaults.” When designing a type, ask whether its zero value is valid. If not, provide a constructor and keep the fields unexported so callers cannot create an invalid value by accident. That is a stronger guarantee than a comment that says “call New first.”', 'note'),
      quiz('What is the zero value of a string?', ['nil', '""', '0', 'undefined'], 1, 'A string zero value is the empty string, not nil. A nil string is not a legal Go value.'),
      quiz('Why is `len("gö")` usually 3 while the text has 2 characters?', ['Go counts runes by default', 'len counts bytes in the UTF-8 encoding', 'ö is always two runes', 'Strings are UTF-16'], 1, 'len operates on bytes. ö is encoded as two UTF-8 bytes; use utf8.RuneCountInString for code points.'),
      quiz('Which operation reports an out-of-range value instead of truncating it?', ['byte(n) where n is an int variable', 'int32(n) where n is an int64 variable', 'strconv.ParseInt with a bit size', 'float64(n) / 2'], 2, 'ParseInt with a bit size can report an out-of-range error. A conversion only reinterprets bits and may truncate a non-constant value.'),
      lab(
        'Deep Lab · Make zero values visible',
        'Declare a bool, an int, and a string without assigning them, then print them on one line separated by `|` using `%v|%d|%q`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Declare a bool, an int, and a string without assigning them, then print them on one line separated by '|' using '%v|%d|%q'.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'false|0|""',
        ['Use fmt.Printf with the three verbs.', 'The values already exist; you only need to print them.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    var ok bool\n    var n int\n    var text string\n    fmt.Printf("%v|%d|%q\\n", ok, n, text)\n}',
        'A zero value is not “uninitialized”; it is the defined default. Good Go types make that default meaningful, and a constructor is required only when it cannot be.'
      )
    ],
    underHood: '`int` is 32 bits on a 32-bit target and 64 bits on a 64-bit target; `uintptr` is wide enough to hold a pointer but is not a pointer. Struct fields are aligned to their type, so field order can add padding; `unsafe.Sizeof` includes it. A string header is a pointer plus a length; a slice header adds capacity. Converting a string to `[]byte` copies, while `unsafe.String` and `unsafe.Slice` can create a view without copying — with lifetime rules that the compiler cannot fully check.',
    compare: 'Rust requires initialization before use and distinguishes `usize` indexes from integer widths at the type level. C lets you read uninitialized memory and leaves signed overflow undefined. Go chooses defined zero values and defined two’s-complement wrapping for unsigned arithmetic, but still requires you to choose widths and conversions. The zero-value rule removes a class of bugs; it does not remove the need to model ranges.',
    retrieval: {
      prompt: 'You receive an `int64` from JSON and need a non-negative `int32` index. State the checks and conversions in order, and say why a direct cast is wrong.',
      answer: 'First reject values below zero and above math.MaxInt32, and check that the value fits the target `int` if the index will be used as an `int`. Then convert to `int32` only after the range check. A direct cast can wrap or truncate: on a 64-bit machine it silently changes a large value, and on a 32-bit target the meaning of `int` itself changes. Validation belongs before conversion because conversions do not report failure.',
      hint: 'Range check first, convert second, and remember that int is platform-sized.'
    },
    drill: [
      'Print the size of int, int64, byte, rune, and string with unsafe.Sizeof or the language spec.',
      'Create a typed constant that overflows int8 and observe the compile error; then make the truncation explicit with a conversion.',
      'Range over a string containing an accented character and print both byte offsets and runes.',
      'Compute 0.1 + 0.2 and compare it with 0.3 using a tolerance; print both results.'
    ],
    agenda: [
      'Minutes 0–20: run the zero-value and iota examples; predict every printed value first.',
      'Minutes 20–45: write a small range validator for an int64 to int32 conversion.',
      'Minutes 45–70: inspect a UTF-8 string by bytes and runes; explain a slice boundary failure.',
      'Minutes 70–95: solve the clamp problem and document its overflow policy.',
      'Minutes 95–120: answer the retrieval prompt from memory and write three boundary tests.'
    ],
    book: 'chapters 2, 3, and 7, especially the sections on constants, strings, and conversions',
    checkpoint: checkpoint(
      'Declare `var n int`, `var word string`, and `var ok bool`; print them as `0 "" false` using `%d`, `%q`, and `%t`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Declare 'var n int', 'var word string', and 'var ok bool'; print them as '0 \"\" false' using '%d', '%q', and '%t'.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '0 "" false',
      ['The verbs are already in the correct order.', 'Do not assign the variables; print their zero values.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    var n int\n    var word string\n    var ok bool\n    fmt.Printf("%d %q %t\\n", n, word, ok)\n}'
    ),
    problem: 'god-clamp-byte'
  }),

  seminar({
    id: 'god-03-functions',
    number: 3,
    title: 'Functions, multiple results, and defer as a stack',
    summary: 'Treat signatures as protocols, use named results and multiple returns without abusing them, and understand exactly when deferred work runs and what recover can see.',
    tags: ['Functions', 'Defer', 'Panic', 'Closures', 'Errors'],
    objectives: [
      'Read a function signature as a caller contract, including result order and error conventions.',
      'Use defer, named results, variadics, and closures without hiding control flow.',
      'Decide when a panic is appropriate and when a returned error is required.'
    ],
    body: [
      p('A Go function signature is a protocol. Parameters are positional, results are positional, and the error convention is explicit: a function that can fail usually returns a value and an `error`, with the error last. Multiple results are not exceptions; they are ordinary values that the caller must handle. A named result gives the function a variable to assign and can be modified by a deferred function, which is occasionally elegant and often a source of surprise. Prefer explicit local variables and a clear final return unless the names genuinely document the result.' ),
      p('`defer` schedules a call for the moment the surrounding function returns, whether it returns normally or panics. Deferred calls run in last-in, first-out order. Their arguments are evaluated immediately, but the call happens later. That distinction matters: `defer file.Close()` captures the file value now; `defer func(){ fmt.Println(file.Name()) }()` evaluates the body later. Use defer for cleanup that must happen on every exit path: unlock, close, cancel, flush. Do not use defer inside a large loop to postpone cleanup until the function ends; wrap each iteration in a function or close explicitly.' ),
      go(String.raw`package main

import (
    "fmt"
    "strconv"
)

func parseCount(text string) (int, error) {
    n, err := strconv.Atoi(text)
    if err != nil {
        return 0, fmt.Errorf("parse count %q: %w", text, err)
    }
    return n, nil
}

func main() {
    n, err := parseCount("42")
    fmt.Println(n, err)
    _, err = parseCount("forty-two")
    fmt.Println(err)
}`, 'The error is the second result and wraps the original failure. Callers can inspect it without parsing the message.'),
      p('Variadic parameters collect zero or more arguments into a slice. `sum(values ...int)` can be called with `sum()`, `sum(1, 2)`, or `sum(existing...)`. The slice is a fresh view for the call, so appending inside does not change the caller’s slice header. A variadic function can be harder to read when the variadic part is not truly optional; if the caller always passes one value, use a normal parameter. The same rule applies to options: a small options struct is often clearer than five optional booleans.' ),
      go(String.raw`package main

import "fmt"

func total(values ...int) (sum int) {
    for _, value := range values {
        sum += value
    }
    return
}

func main() {
    fmt.Println(total(1, 2, 3))
    func() {
        defer fmt.Println("cleanup 1")
        defer fmt.Println("cleanup 2")
        fmt.Println("body")
    }()
}`, 'The named result starts at zero; the bare return returns it. Defers run in reverse order after the body: cleanup 2, then cleanup 1.'),
      p('A closure captures variables, not copies of their values. That is useful for middleware and callbacks, but it creates a lifetime relationship: the captured variable escapes to the heap if the closure outlives the stack frame. In a loop, the closure captures the loop variable, not a snapshot, unless you shadow it inside the iteration. Go 1.22 changed range-loop variable semantics so each iteration gets a fresh variable for `for range`; older code often contains an explicit `v := v` for this reason. Understand the version boundary instead of cargo-culting the shadow.' ),
      p('Panic is for programmer errors and unrecoverable invariants, not for expected input failures. A missing configuration file, a bad user request, or a downstream timeout should be an error. A nil pointer that indicates a broken constructor, an impossible enum value, or an out-of-range index from a bug may panic. `recover` only works in a deferred function directly in the panicking goroutine; it cannot rescue another goroutine. A library should not recover a panic and return it as an error unless the API explicitly promises that boundary. Let panics crash the process where possible.' ),
      broken(String.raw`package main

import "fmt"

func divide(a, b int) (int, error) {
    if b == 0 {
        return 0
    }
    return a / b, nil
}

func main() {
    fmt.Println(divide(6, 2))
}`, 'compile error: not enough return values. The function promises two results, but the zero-divisor branch returns one. Every path must satisfy the same signature.'),
      note('Deferred arguments are evaluated now', 'In `defer closeConn(conn, time.Now())`, the timestamp is captured when the defer statement executes, not when the function returns. This is useful for measuring duration (`start := time.Now(); defer func(){ log.Println(time.Since(start)) }()`) and dangerous when you intended to read a variable after later mutations. If the deferred function needs the final value, close over the variable and read it inside the deferred body.', 'note'),
      quiz('In what order do three deferred calls run?', ['First to last', 'Last to first', 'Alphabetically', 'Only on panic'], 1, 'Defers form a stack: the last defer registered is the first to run when the function returns.'),
      quiz('What does a named result variable allow?', ['It makes the function return early', 'A deferred function can modify the returned value', 'It removes the need for a return statement', 'It converts errors to panics'], 1, 'A named result is a local variable bound to the return slot; a deferred closure can observe and change it before the function completes.'),
      quiz('When is a panic preferable to an error?', ['When a file is missing', 'When an API request is malformed', 'When a programmer invariant is broken', 'When a network times out'], 2, 'Expected operational failures are errors. Panics are for states the program cannot continue past, such as a violated internal invariant.'),
      lab(
        'Deep Lab · Defer is a stack',
        'Print `body`, then defer `cleanup 2` and `cleanup 1` in the order that makes the deferred output appear as `cleanup 2` then `cleanup 1`.',
        'package main\n\nimport "fmt"\n\nfunc main() {\n    defer fmt.Println("cleanup 1")\n    // Add the body line and the second defer.\n}',
        'body\ncleanup 2\ncleanup 1',
        ['The last defer runs first.', 'Register cleanup 2 after cleanup 1, then print body.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    defer fmt.Println("cleanup 1")\n    defer fmt.Println("cleanup 2")\n    fmt.Println("body")\n}',
        'Deferred calls are registered during execution and run in reverse order at return. Cleanup code can be local to the resource without a finally block.'
      )
    ],
    underHood: 'A defer record stores the function value and arguments for later. Modern Go uses open-coded defers for many functions: the compiler emits inline cleanup paths rather than allocating a defer record on every call. A deferred closure that captures variables can force those variables to escape. Multiple return values are passed in registers or on the stack according to the ABI; they are not boxed into a tuple. The error convention costs nothing at runtime, but it makes failure visible in every signature.',
    compare: 'Java, Python, and Ruby use exceptions that unwind implicitly; Rust uses `Result` and the `?` operator; Go uses explicit multiple returns and `if err != nil`. Go makes the failure path visible at every call site, at the cost of repetition. `defer` is Go’s structured cleanup primitive, comparable to `try/finally` or RAII, but it is function-scoped rather than block-scoped and its call runs in reverse registration order.',
    retrieval: {
      prompt: 'Explain why `defer` inside a loop can leak resources until the function returns, and show the two repairs.',
      answer: 'A defer is attached to the surrounding function, not to the loop iteration. If a loop opens many files and defers each Close, every file stays open until the function exits, which can exhaust descriptors. The repairs are to move the work into a helper function per iteration so its defer runs at the end of that call, or to close the resource explicitly at the end of the iteration. Choose based on whether the cleanup must be guaranteed on early returns too.',
      hint: 'Scope of defer versus scope of one loop iteration.'
    },
    drill: [
      'Write a function with two results where one result is an error; call it with both success and failure inputs.',
      'Use three defers and predict their output before running.',
      'Capture a loop variable in a closure and show the difference between Go 1.21 and Go 1.22 range semantics.',
      'Write a function that recovers from a panic, logs it, and returns a normal error; explain why this boundary is unusual.'
    ],
    agenda: [
      'Minutes 0–20: run the multiple-return and defer examples; predict the order.',
      'Minutes 20–45: rewrite a function to use named results, then remove the names and compare readability.',
      'Minutes 45–70: build a closure that captures a loop variable; test it under the current language version.',
      'Minutes 70–95: solve the repeat-text problem with a clear boundary for non-positive counts.',
      'Minutes 95–120: answer the retrieval question and write a small table test for defer order.'
    ],
    book: 'chapters 5 and 7, plus the sections on defer, panic, and recover in Effective Go',
    checkpoint: checkpoint(
      'Write `total(values ...int) (sum int)` and print `total(2, 3, 5)`.',
      'package main\n\nimport "fmt"\n\nfunc total(values ...int) (sum int) {\n    // Add the values.\n    return\n}\n\nfunc main() {\n    fmt.Println(total(2, 3, 5))\n}',
      '10',
      ['Range over values and add each one to sum.', 'The named result is returned by the bare return.'],
      'package main\n\nimport "fmt"\n\nfunc total(values ...int) (sum int) {\n    for _, value := range values {\n        sum += value\n    }\n    return\n}\n\nfunc main() {\n    fmt.Println(total(2, 3, 5))\n}'
    ),
    problem: 'god-repeat-text'
  }),

  seminar({
    id: 'god-04-control',
    number: 4,
    title: 'Control flow without hidden state',
    summary: 'Use if, for, switch, range, labels, and early returns so the condition that ends a loop or selects a branch is visible at the point of decision.',
    tags: ['Control flow', 'Loops', 'Switch', 'Range', 'Labels'],
    objectives: [
      'Choose for, range, while-style for, and switch forms from the shape of the problem.',
      'Explain range semantics for slices, maps, strings, channels, and Go 1.22 loop variables.',
      'Use early returns and labels to keep nested control flow readable.'
    ],
    body: [
      p('Go has one loop keyword: `for`. The three-part form `for i := 0; i < n; i++` is the familiar counted loop. The condition-only form `for condition` is a while loop. The bare `for {}` is an infinite loop that must exit through break, return, or panic. `range` is the idiomatic form for a sequence: it obtains the iteration values, handles the stopping condition, and avoids an index that can drift out of sync. Choose the form that states the stopping rule most directly; the number of keywords is intentionally small.' ),
      p('`if` accepts a short initialization before the condition: `if err := work(); err != nil`. The variable is scoped to the if/else chain, which keeps it out of the surrounding function. `switch` without an expression is a clean multi-way if; cases do not fall through by default, and each case can initialize its own value. `switch value := x.(type)` is the type-switch form for interfaces. Prefer an early return for invalid input: it flattens the happy path and makes the remaining preconditions explicit.' ),
      go(String.raw`package main

import "fmt"

func label(score int) string {
    if score < 0 || score > 100 {
        return "invalid"
    }
    switch {
    case score >= 90:
        return "A"
    case score >= 80:
        return "B"
    default:
        return "C"
    }
}

func main() {
    for _, score := range []int{95, 82, 61, -1} {
        fmt.Println(score, label(score))
    }
}`, 'The switch has no expression; each case is a boolean condition. The early return removes the invalid range before the grading logic.'),
      p('`range` over a slice yields index and value. Over a map it yields key and value in an unspecified order; if order matters, collect the keys and sort them. Over a string it yields byte offsets and runes, not sequential character indexes. Over a channel it receives until the channel is closed. With no variables (`for range values`) it simply repeats the right number of times. Go 1.22 gives each range iteration its own variable, so a closure created inside the loop captures the current value rather than the final one.' ),
      go(String.raw`package main

import "fmt"

func main() {
outer:
    for i := 0; i < 3; i++ {
        for j := 0; j < 3; j++ {
            if i*j == 2 {
                fmt.Println(i, j)
                break outer
            }
        }
    }
    for i, r := range "go" {
        fmt.Println(i, string(r))
    }
}`, 'The label breaks both loops at once. The string range reports byte offsets: 0 for g and 1 for o because both are ASCII.'),
      p('Labels are not goto. A label on a loop gives `break` and `continue` a target; `goto` can jump within a function but cannot jump over variable declarations or into another block, and it is rare in idiomatic code. A boolean flag often makes the exit condition harder to see than a labelled break. Conversely, a label on a deeply nested loop can be less clear than extracting the search into a function that returns early. Make control flow visible, not clever.' ),
      p('Every branch should have a reason to exist. A switch with a default that returns a zero value can hide a missing case; a switch over an enum should either cover every variant or fail loudly. A loop that mutates its own index is harder to reason about than one that lets range do it. An early `continue` is usually clearer than wrapping the rest of the body in an else. These are not style preferences: they determine whether the reader can see all the paths that reach a return.' ),
      broken(String.raw`package main

import "fmt"

func main() {
    if 1 {
        fmt.Println("one")
    }
}`, 'compile error: non-boolean condition in if statement. Go does not treat 0 or 1 as truthy; a condition must be a bool.'),
      note('Range over a changing slice', 'The range expression is evaluated once. Appending inside the loop does not extend the iteration, and replacing an element does affect the value read later because the loop reads the underlying array through the slice. Mutating a map during range is allowed for deletion but adding entries may or may not be visited; do not rely on it. If the loop needs a stable snapshot, copy the keys or values first.', 'warn'),
      quiz('What does `for i, r := range "gö"` report for the second iteration?', ['i=1, r=ö', 'i=2, r=ö', 'i=1, r=byte 195', 'i=2, r=byte 182'], 0, 'The index is the byte offset where the rune begins: g occupies byte 0, so ö begins at byte 1. The second value is the rune, not a byte.'),
      quiz('What happens when a switch case has no fallthrough?', ['Execution continues into the next case', 'The switch exits after the matching case', 'The program panics', 'The default runs as well'], 1, 'Go cases do not fall through implicitly; use an explicit fallthrough when that rare behavior is intended.'),
      quiz('Why is a labelled break useful?', ['It skips the remainder of the current iteration', 'It exits an outer loop from inside a nested loop', 'It restarts the loop', 'It converts a loop into a function'], 1, 'A label gives break a specific outer loop target, making the exit visible without a flag.'),
      lab(
        'Deep Lab · Break the outer loop',
        'Search pairs from 0 to 2 and print the first pair whose product is 2 as `1 2`, then stop both loops.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Search pairs from 0 to 2 and print the first pair whose product is 2 as '1 2', then stop both loops.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '1 2',
        ['Use a label before the outer for.', 'When i*j == 2, print i and j, then break the label.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\nouter:\n    for i := 0; i < 3; i++ {\n        for j := 0; j < 3; j++ {\n            if i*j == 2 {\n                fmt.Println(i, j)\n                break outer\n            }\n        }\n    }\n}',
        'A labelled break makes a nested search exit intentional. The label is a name for the loop boundary, not a general jump.'
      )
    ],
    underHood: 'The range loop over a string uses UTF-8 decoding; invalid bytes produce U+FFFD and consume one byte. Over a slice, range is compiled to an index loop with a copied length; appending cannot change the iteration count. Go 1.22 changed loop variable allocation so closures get a fresh variable per iteration, which can add an allocation only when the address escapes. A type switch compiles to a sequence of dynamic type checks; the order of cases can affect which interface match wins.',
    compare: 'Python has `for ... in` and `while`; JavaScript has `for`, `for...of`, and `forEach`; Rust has `for` over iterators and `loop` with values. Go keeps one loop form and one switch form, relying on `range` and early returns for most traversal. The trade-off is less syntactic variety for more predictable control flow and fewer hidden iterator protocols.',
    retrieval: {
      prompt: 'You need to stop an outer loop when an inner search finds a value. Compare a labelled break, a boolean flag, and extracting a function; state when each is the clearest.',
      answer: 'A labelled break is clearest when the nested loops are short and the exit is genuinely local to the search. A boolean flag is acceptable when the outer loop has cleanup that must happen after the inner loop, but the flag becomes another piece of state to read. Extracting the search into a function with an early return is best when the search has a name and can be tested independently. The goal is to make the stopping condition visible without adding state that outlives the reason for it.',
      hint: 'Local exit, cleanup, and testability are the three pressures.'
    },
    drill: [
      'Write a counted for loop, a condition-only for loop, and a range loop that produce the same output.',
      'Range over a map and print keys; then collect and sort the keys to get a stable order.',
      'Use a type switch to describe an int, a string, and a bool held in an any.',
      'Replace a nested loop and flag with a labelled break, then with an extracted function.'
    ],
    agenda: [
      'Minutes 0–20: run the switch and range examples; predict the byte offsets.',
      'Minutes 20–45: rewrite a while-style loop as a range and explain what changed.',
      'Minutes 45–70: build a type switch over any values and handle the default honestly.',
      'Minutes 70–95: solve the fizz-count problem and test the boundaries 0, 3, 5, and 15.',
      'Minutes 95–120: answer the retrieval prompt and refactor one nested loop into a named search.'
    ],
    book: 'chapters 3.5 and 4.2, plus the Go 1.22 loop-variable change notes',
    checkpoint: checkpoint(
      'Print the numbers 0 through 4, but skip 2 using continue. Put each number on its own line.',
      'package main\n\nimport "fmt"\n\nfunc main() {\n    for i := 0; i < 5; i++ {\n        fmt.Println(i)\n    }\n}',
      '0\n1\n3\n4',
      ['Add a condition before the print.', 'Use continue when i is 2.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    for i := 0; i < 5; i++ {\n        if i == 2 {\n            continue\n        }\n        fmt.Println(i)\n    }\n}'
    ),
    problem: 'god-fizz-count'
  }),

  seminar({
    id: 'god-05-errors',
    number: 5,
    title: 'Errors are values with a contract',
    summary: 'Design sentinel, wrapped, and typed errors; use errors.Is and errors.As correctly; and keep panic, recover, and process boundaries from swallowing failure.',
    tags: ['Errors', 'Wrapping', 'Panic', 'Recover', 'Boundaries'],
    objectives: [
      'Choose between a sentinel error, a typed error, and an opaque wrapped error.',
      'Use errors.Is and errors.As without matching on message text.',
      'Decide where to log, wrap, join, or terminate on an error path.'
    ],
    body: [
      p('An error in Go is an interface value with an `Error() string` method. That small contract is the whole type system for failure: the message is for humans, while identity and structure are for programs. A sentinel error is a package-level value such as `ErrNotFound`; callers compare with `errors.Is`. A typed error carries fields, such as a field name or a retry delay; callers extract it with `errors.As`. A wrapped error adds context while preserving the chain, using `fmt.Errorf("load config: %w", err)`. The message should read from the outside in, and the chain should remain inspectable.' ),
      p('Do not use `err == ErrNotFound` once wrapping is possible. `errors.Is` walks the chain and also respects an `Is` method for custom matching. `errors.As` walks the chain looking for a target type, but the target must be a pointer to a type that implements error. `errors.Join` combines independent failures, which is useful for cleanup that encounters several problems. The one rule that prevents most error bugs: never branch on the text of an error message. Text is for people and may change; identity is the API.' ),
      go(String.raw`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

type ValidationError struct{ Field string }

func (e ValidationError) Error() string {
    return "invalid " + e.Field
}

func validate(field string) error {
    if field == "" {
        return fmt.Errorf("validate: %w", ValidationError{Field: "name"})
    }
    return nil
}

func main() {
    err := validate("")
    var invalid ValidationError
    fmt.Println(err)
    fmt.Println(errors.As(err, &invalid), invalid.Field)
    fmt.Println(errors.Is(fmt.Errorf("lookup: %w", ErrNotFound), ErrNotFound))
}`, 'errors.As extracts the typed error from the wrapped chain; errors.Is follows the chain to the sentinel. Neither one parses the message.'),
      p('Errors should carry the context the caller needs and no more. A repository can return `ErrNotFound`; a service can wrap it as `load account 42: not found`; an HTTP handler can map that identity to 404. If the repository returned a generic `fmt.Errorf("database says no")`, the handler would have to parse text or guess. Operational errors, programmer errors, and user errors are different categories: a user error should become a validation response, a programmer error should fail loudly, and an operational failure may be retried or surfaced. Name the category in the API, not just in the log line.' ),
      p('Panic is for broken invariants, not for expected failure. A nil pointer in a constructor that should never return nil is a panic; a missing file is an error. `recover` only works in a deferred function in the same goroutine, and recovering without a plan merely hides the stack. At a server boundary, a recover middleware can turn a panic into a 500 response and keep the process alive, but it must log the stack and must not pretend the request succeeded. In a library, let the panic escape unless the API promises otherwise.' ),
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
      p('At process boundaries, decide who logs. A common rule is: wrap while returning, log once where the error is handled, and never log and return the same error at every layer. If every layer logs, one failure becomes five noisy lines and the real cause is buried. If no layer logs, the process exits silently. A `main` function should log the final error and exit nonzero; an HTTP handler should map it to a response and let the server log the request. Use `log/slog` later for structured context, but keep the ownership rule now.' ),
      broken(String.raw`package main

import (
    "errors"
    "fmt"
)

func check() error {
    err := errors.New("bad input")
    if err != nil {
        return
    }
    return nil
}

func main() {
    fmt.Println(check())
}`, 'compile error: not enough return values. A bare return is only valid when every result is named. The function promises an error but the early path supplies none.'),
      note('Wrapping with %w versus %v', '`%w` records the original error in the chain and enables errors.Is/As. `%v` formats the error as text and loses identity. Wrap with `%w` when the caller may need to classify the failure; use `%v` only when the boundary intentionally collapses the cause into an opaque message. Wrapping the same error twice with different context is fine; wrapping it with `%w` and also copying its message into a new sentinel destroys the chain.', 'note'),
      quiz('Which call matches a wrapped sentinel correctly?', ['err == ErrNotFound', 'errors.Is(err, ErrNotFound)', 'strings.Contains(err.Error(), "not found")', 'err.(*NotFound)'], 1, 'errors.Is unwraps the chain and compares identity, including custom Is methods.'),
      quiz('When should you use errors.As?', ['To compare two error strings', 'To extract a typed error with fields', 'To join two errors', 'To panic on any error'], 1, 'errors.As finds a matching type in the error chain so the caller can read structured fields.'),
      quiz('What is the best rule for logging an error?', ['Log it at every layer', 'Log once where it is handled, and return it with context', 'Never log it', 'Convert every error to a panic'], 1, 'Logging once avoids duplicate noise; wrapping on the way up preserves context for the final handler.'),
      lab(
        'Deep Lab · Wrap, then classify',
        'Return a wrapped `ErrNotFound` from `lookup` and print the error, then print `true` from `errors.Is`.',
        'package main\n\nimport (\n    "errors"\n    "fmt"\n)\n\nvar ErrNotFound = errors.New("not found")\n\nfunc lookup() error {\n    // Return a wrapped ErrNotFound.\n    return nil\n}\n\nfunc main() {\n    err := lookup()\n    fmt.Println(err)\n    fmt.Println(errors.Is(err, ErrNotFound))\n}',
        'lookup: not found\ntrue',
        ['Use fmt.Errorf with %w.', 'Wrap ErrNotFound so errors.Is can find it.'],
        'package main\n\nimport (\n    "errors"\n    "fmt"\n)\n\nvar ErrNotFound = errors.New("not found")\n\nfunc lookup() error {\n    return fmt.Errorf("lookup: %w", ErrNotFound)\n}\n\nfunc main() {\n    err := lookup()\n    fmt.Println(err)\n    fmt.Println(errors.Is(err, ErrNotFound))\n}',
        'Wrapping adds context without losing identity. The caller can print a useful message and still classify the failure programmatically.'
      )
    ],
    underHood: 'An error is an interface value: a type word and a data word. Wrapping creates a small struct holding the message and the original error; errors.Is walks that chain, following Unwrap recursively until it finds a match or the chain ends. `errors.Join` returns an error whose `Unwrap() []error` exposes several causes. A nil error is a nil interface; a typed nil pointer stored in an error interface is not nil, which is why constructor functions should return a literal nil when there is no error.',
    compare: 'Java and Python exceptions unwind automatically and carry a type hierarchy; Rust uses `Result<T, E>` with `?` and no exceptions. Go chooses explicit return values, so every call site can decide policy. The cost is repetitive error handling; the benefit is that failure is part of the function signature and cannot be forgotten by a hidden jump.',
    retrieval: {
      prompt: 'A service returns `fmt.Errorf("load user: %w", ErrNotFound)`. The HTTP layer must return 404. Explain how to do it and why checking the message is a bug.',
      answer: 'Use `errors.Is(err, ErrNotFound)` in the HTTP layer. It follows the wrapped chain and identifies the sentinel even after context was added. Checking `err.Error() == "not found"` or searching for a substring is a bug because the message is a human-facing string: it can change, it can be localized, and two unrelated errors can share words. Identity belongs in the error chain; policy belongs in the layer that owns the response.',
      hint: 'The chain survives wrapping; text does not carry identity.'
    },
    drill: [
      'Define a sentinel error and return it from two functions, wrapped with different context.',
      'Define a typed error with a field and extract it with errors.As.',
      'Join two cleanup errors and use errors.Is to find one of them.',
      'Write a handler that maps ErrNotFound to 404 and a validation error to 400 without parsing messages.'
    ],
    agenda: [
      'Minutes 0–20: run the typed-error and wrapping examples; name every layer’s responsibility.',
      'Minutes 20–45: rewrite a message comparison as errors.Is and prove it still matches wrapped errors.',
      'Minutes 45–70: design a small error taxonomy for a user service: validation, not found, conflict, unavailable.',
      'Minutes 70–95: solve safe-index and classify its invalid cases.',
      'Minutes 95–120: answer the retrieval prompt and write table tests for the error mapping.'
    ],
    book: 'chapters 5.4 and 7.8, plus the errors package documentation',
    checkpoint: checkpoint(
      'Use a sentinel `ErrNotFound`, wrap it with the text `lookup: `, and print whether `errors.Is` finds it.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Use a sentinel 'ErrNotFound', wrap it with the text 'lookup: ', and print whether 'errors.Is' finds it.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'lookup: not found\ntrue',
      ['The wrapping is already correct.', 'Print the error first, then the boolean.'],
      'package main\n\nimport (\n    "errors"\n    "fmt"\n)\n\nvar ErrNotFound = errors.New("not found")\n\nfunc main() {\n    err := fmt.Errorf("lookup: %w", ErrNotFound)\n    fmt.Println(err)\n    fmt.Println(errors.Is(err, ErrNotFound))\n}'
    ),
    problem: 'god-safe-index'
  }),

  seminar({
    id: 'god-06-packages',
    number: 6,
    title: 'Packages are design boundaries',
    summary: 'Use exported and unexported identifiers, internal packages, init, and dependency direction to make a codebase understandable one import at a time.',
    tags: ['Packages', 'API design', 'Init', 'Internal', 'Modules'],
    objectives: [
      'Design a package API from exported names, invariants, and dependency direction.',
      'Explain package initialization order, import cycles, and the internal rule.',
      'Separate a small main package from testable application packages.'
    ],
    body: [
      p('A package is the smallest unit of compilation, testing, and API design. Exported identifiers begin with a capital letter and are visible to importers; unexported identifiers are private to the package. That is the entire visibility mechanism, which makes naming unusually important. A package named `store` should expose `Open`, `Close`, `Put`, and `Get` without stuttering: callers write `store.Open`, not `store.StoreOpen`. Keep the public surface small, and let the package name carry the noun.' ),
      p('Dependency direction is the architecture. A package should depend on abstractions it owns, not on the transport or storage package that happens to be convenient. The common shape is `cmd/app` → `internal/app` → domain packages; `internal/httpapi` and `internal/store` implement interfaces from the domain. If the domain imports the HTTP package, the dependency points outward and every test needs a server. If the HTTP package imports the domain, the domain remains pure and testable. Import cycles are not just a compiler annoyance; they usually reveal a missing package or a misplaced responsibility.' ),
      go(String.raw`package main

import "fmt"

type Ledger struct{ balance int }

func NewLedger() *Ledger { return &Ledger{} }

func (l *Ledger) Deposit(n int) {
    if n > 0 {
        l.balance += n
    }
}

func (l *Ledger) Balance() int { return l.balance }

func main() {
    ledger := NewLedger()
    ledger.Deposit(40)
    ledger.Deposit(-10)
    fmt.Println(ledger.Balance())
}`, 'Exported NewLedger, Deposit, and Balance form the package API. The balance field stays private so callers cannot bypass the deposit rule.'),
      p('`init` functions run after package-level variables are initialized and before `main`, in dependency order. They are useful for registering encoders or initializing a process-wide table, but they are hard to test and can hide I/O, flag parsing, or network calls. Prefer an explicit `Setup` or constructor called by `main`. A package that parses flags in `init` cannot be imported by a test without side effects. Multiple `init` functions in one package run in source-file order, which is a fragile dependency; do not encode required sequencing in that order.' ),
      p('The `internal` directory is enforced by the go command: an import path containing `internal` can only be imported by code rooted at the parent of `internal`. That makes it a real boundary, not a naming convention. `cmd/` holds binaries, `internal/` holds implementation, and a public root package holds the API. A module can also be split into multiple modules when independent release cadence or dependency isolation matters; a workspace (`go.work`) lets several modules be developed together without publishing replacements. Do not split prematurely: a package boundary has a maintenance cost.' ),
      go(String.raw`package main

import "fmt"

var state = load()

func load() string {
    fmt.Println("load state")
    return "ready"
}

func init() {
    fmt.Println("init: register")
}

func main() {
    fmt.Println("main:", state)
}`, 'Package-level initialization runs first, then init, then main. The output order is part of the program’s behavior, so keep side effects out of initialization when possible.'),
      p('Documentation is part of the package API. A package comment begins `Package store ...` and appears in `go doc`; exported declarations should have comments that explain why and how to use them, not just restate the name. `go doc ./...` is a quick review of the surface you are asking other people to learn. If the doc comment for `Open` needs three paragraphs of warnings, the API is probably carrying too many modes. A small interface, a constructor, and a clear invariant are worth more than a large set of exported fields.' ),
      broken(String.raw`package main

import "fmt"

func main() {
    fmt.Println("one")
}

func main() {
    fmt.Println("two")
}`, 'compile error: main is redeclared. A package can have only one function named main; the entry point is not selected by file or position.'),
      note('Import cycles are design feedback', 'If package A imports B and B imports A, the compiler rejects the cycle. Do not solve it by moving everything into one package. Find the concept that both packages need and move it into a third package, or invert one dependency with an interface. The cycle often means that a type is trying to be both a domain object and a transport object. Separating those roles usually resolves the cycle and improves tests at the same time.', 'note'),
      quiz('Which identifier is exported?', ['store', 'balance', 'Open', 'internal'], 2, 'An identifier is exported only when its first letter is uppercase. store, balance, and internal are package-private.'),
      quiz('What does an import cycle usually indicate?', ['A missing go.sum entry', 'A dependency direction or responsibility problem', 'A build tag conflict', 'A compiler bug'], 1, 'The compiler prevents cycles; the design fix is to separate the shared concept or invert a dependency.'),
      quiz('Why avoid flag parsing in init?', ['init runs before flags exist', 'It creates import side effects that tests cannot control', 'Flags cannot be parsed twice', 'init has no access to os.Args'], 1, 'init side effects run on import, so a test or library consumer cannot opt out. Parse flags in main or an explicit setup function.'),
      lab(
        'Deep Lab · Exported surface',
        'Create a type `ledger` with a private balance, an exported `NewLedger` constructor, and an exported `Balance` method. Print the balance after depositing 12.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Create a type 'ledger' with a private balance, an exported 'NewLedger' constructor, and an exported 'Balance' method. Print the balance after depositing 12.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '12',
        ['Call NewLedger, then Deposit(12), then Balance.', 'The field stays private; the methods are the API.'],
        'package main\n\nimport "fmt"\n\ntype ledger struct{ balance int }\n\nfunc NewLedger() *ledger { return &ledger{} }\n\nfunc (l *ledger) Deposit(n int) { l.balance += n }\n\nfunc (l *ledger) Balance() int { return l.balance }\n\nfunc main() {\n    l := NewLedger()\n    l.Deposit(12)\n    fmt.Println(l.Balance())\n}',
        'A small exported surface is a promise. Keep fields private when they carry an invariant, and make the constructor the only way to create a valid value.'
      )
    ],
    underHood: 'The go command builds an import graph and rejects cycles before compilation. Package initialization is a dependency-ordered traversal: initialized packages first, then their importers, with each package’s variables initialized in declaration order before its init functions. The linker can dead-code-eliminate unreachable functions, but init functions are roots. `internal` is enforced by import path, not filesystem permissions, so a module boundary is a tooling contract rather than a security sandbox.',
    compare: 'Java packages are mostly namespaces with separate visibility modifiers; npm packages are installed artifacts with their own version graph; Rust modules are nested inside a crate and privacy is relative to the module tree. Go packages are both import units and visibility boundaries, with one module graph above them. The small surface is deliberate: fewer exported names means fewer compatibility promises.',
    retrieval: {
      prompt: 'Your domain package imports the HTTP package so it can return a status code. Explain the dependency problem and two repairs.',
      answer: 'The domain is now coupled to a transport concern: tests need HTTP types, and another transport cannot reuse the domain. Repair one: return domain errors and let the HTTP layer map them to status codes. Repair two: define a small port interface in the domain for the behavior it needs and implement it in the outer layer. Both invert the dependency so the domain stays independent; the first is usually enough for errors, the second for side effects.',
      hint: 'Who owns the policy, and who owns the transport detail?'
    },
    drill: [
      'Create a package with one exported constructor and two unexported fields; write a test from outside the package.',
      'Add an `internal` package and try importing it from a sibling outside the allowed parent.',
      'Move flag parsing out of init into main and explain what became testable.',
      'Draw the dependency graph for cmd, httpapi, service, and store; find the direction that keeps domain pure.'
    ],
    agenda: [
      'Minutes 0–20: run the initialization example and list the exact output order.',
      'Minutes 20–45: design a package surface for a ledger with deposit, withdraw, and balance.',
      'Minutes 45–70: create an internal package and prove the import rule with the compiler.',
      'Minutes 70–95: solve the qualified-symbol problem and test exported/unexported cases.',
      'Minutes 95–120: answer the retrieval prompt and refactor one import cycle into a port.'
    ],
    book: 'chapters 10 and 11, plus the Go modules reference',
    checkpoint: checkpoint(
      'Print `store.Open` and `store.close` on separate lines to show the exported/unexported convention.',
      'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("store.Open")\n}',
      'store.Open\nstore.close',
      ['Add a second Println.', 'The lowercase name is intentionally unexported even though it is printed as text.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("store.Open")\n    fmt.Println("store.close")\n}'
    ),
    problem: 'god-qualified-symbol'
  })
];
