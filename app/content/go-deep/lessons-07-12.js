import { p, go, broken, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint, seminar, problem } from './shared.js';

export const tutorials = [
  seminar({
    id: 'god-07-arrays-slices',
    number: 7,
    title: 'Arrays copy, slices share',
    summary: 'Read a slice as a pointer, length, and capacity; predict append aliasing; and choose arrays, slices, and full slice expressions from ownership rather than habit.',
    tags: ['Arrays', 'Slices', 'Append', 'Capacity', 'Aliasing'],
    objectives: [
      'Explain the value semantics of arrays and the header semantics of slices.',
      'Predict when append reuses an array and when it allocates a new one.',
      'Use full slice expressions, copy, and three-index slicing to control ownership.'
    ],
    body: [
      p('An array has a fixed length that is part of its type. `[3]int` and `[4]int` are different types, and assigning an array copies every element. A slice is a descriptor: a pointer to an underlying array, a length, and a capacity. Assigning a slice copies the descriptor, not the elements, so two slices can share the same backing array. That single distinction explains most slice surprises. If you want independent data, copy; if you want a view, slice; if you want a fixed-size value, use an array.' ),
      p('The length is the number of elements you can read and write through the slice. The capacity is the number of elements from the slice’s start to the end of the underlying array. `append` writes into spare capacity if it can, then returns a slice with a larger length. If capacity is exhausted, it allocates a new array, copies the old elements, and returns a slice pointing at the new array. The caller must always use the returned slice: the original header is not modified by append, even when the backing array is reused.' ),
      go(String.raw`package main

import "fmt"

func main() {
    a := [3]int{1, 2, 3}
    b := a
    b[0] = 9
    fmt.Println(a, b)

    s := []int{1, 2, 3}
    t := s
    t[0] = 9
    fmt.Println(s, t)
}`, 'Arrays are copied on assignment; slices share their backing array. The slice assignment copies only the header.'),
      p('Aliasing becomes visible when two appends share capacity. If `base` has length 2 and capacity 3, `append(base, 3)` writes into the third slot and returns a length-3 slice. A second `append(base, 4)` writes to the same third slot, overwriting the first result. Both returned slices now observe 4. A full slice expression `base[:2:2]` sets the capacity to 2, forcing the next append to allocate. Use it at API boundaries when the caller must not scribble into your spare capacity.' ),
      go(String.raw`package main

import "fmt"

func main() {
    base := make([]int, 2, 3)
    base[0], base[1] = 1, 2
    a := append(base, 3)
    b := append(base, 4)
    fmt.Println(a, b)

    c := append(base[:2:2], 5)
    d := append(base[:2:2], 6)
    fmt.Println(c, d)
}`, 'The first two appends share the spare slot, so both print [1 2 4]. The full slice expression caps capacity at 2, forcing separate allocations.'),
      p('`copy(dst, src)` copies the minimum length and returns the number copied. It does not allocate and does not resize. `slices.Clone` returns a shallow copy with the same length and capacity at least the length. `slices.Equal` compares element by element. For a nil slice, `len` is 0 and `append` works; a nil slice is a valid empty slice for reading and appending. A nil map is different: reads return the zero value, but writes panic. Know which nil values are usable.' ),
      p('Slice growth is an implementation detail, not a contract. Older Go versions roughly doubled capacity for small slices and grew by 25% for large ones; newer versions use a size-class-aware policy. Do not write code that depends on a particular capacity after append. If you need a capacity guarantee, allocate it yourself with `make([]T, 0, n)` or use `slices.Grow`. Preallocating is a performance decision based on a known lower bound, not a semantic requirement.' ),
      broken(String.raw`package main

import "fmt"

func main() {
    values := [3]int{1, 2, 3}
    fmt.Println(values[3])
}`, 'compile error: invalid argument: index 3 out of bounds [0:3]. A constant index into an array is checked at compile time. The same index into a slice is a runtime bounds check because the slice header is not a compile-time constant.'),
      note('The three-index slice', '`s[low:high:max]` sets the new length to `high-low` and the new capacity to `max-low`. The `max` bound may not exceed the original capacity. Use it to hand out a view that cannot append into your backing array: `s[:len(s):len(s)]`. It does not prevent writes through existing elements; it only prevents append from claiming spare capacity. Copy if you need isolation from writes too.', 'note'),
      quiz('What does assigning a slice copy?', ['Every element', 'The pointer, length, and capacity header', 'Only the length', 'Nothing; slices are references only'], 1, 'The elements live in the backing array. Assignment copies the descriptor, so both slices share the array.'),
      quiz('When does append allocate a new backing array?', ['Always', 'When the slice is nil', 'When the new length exceeds capacity', 'When the element type is a struct'], 2, 'Append reuses spare capacity until the new length would exceed it; then it grows and copies.'),
      quiz('What does `s[:2:2]` change compared with `s[:2]`?', ['The length', 'The capacity', 'The element values', 'The pointer to the first element'], 1, 'Both have length 2; the three-index form caps capacity at 2, preventing append from using the rest of the array.'),
      lab(
        'Deep Lab · Delete without leaking capacity',
        'Remove the element at index 1 from `[]int{1, 2, 3, 4}` and print the result.',
        'package main\n\nimport "fmt"\n\nfunc main() {\n    values := []int{1, 2, 3, 4}\n    // Remove index 1, preserving order.\n    fmt.Println(values)\n}',
        '[1 3 4]',
        ['Use append(values[:1], values[2:]...).', 'The result should have length 3 and preserve order.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    values := []int{1, 2, 3, 4}\n    values = append(values[:1], values[2:]...)\n    fmt.Println(values)\n}',
        'Deleting by append shifts the tail left and reuses the backing array. If the removed element is a pointer, clear it first so the array does not retain the object.'
      )
    ],
    underHood: 'A slice header is three machine words: data pointer, length, and capacity. Passing a slice by value copies those words, which is why mutations are visible but appends are not. `make([]T, 0, n)` allocates an array of at least n elements. The runtime grows slices using size classes; `slices.Grow` can request capacity explicitly. A nil slice has a nil data pointer and zero length and capacity; it is not the same as an empty but allocated slice when comparing with reflect.DeepEqual, though `len` and `range` treat both as empty.',
    compare: 'Rust’s `Vec<T>` owns its buffer and moves on assignment; a slice is a borrowed view with a lifetime. Java arrays are reference types with a fixed length; copying requires clone or arraycopy. Go’s slice is a small value that can alias without a lifetime annotation, which is flexible but shifts the ownership reasoning to the programmer. Arrays are the value-typed building block; slices are the ergonomic view.',
    retrieval: {
      prompt: 'Two functions receive the same slice. One appends and returns the new slice; the other appends but ignores the return. Explain what each caller observes and how a full slice expression changes the outcome.',
      answer: 'A slice header is passed by value. The function that appends reuses spare capacity if possible, so the element write may be visible through the original header, but the original length does not change. If the function ignores the returned slice, the caller keeps the old length and cannot see the appended element, even though the backing array may contain it. If capacity is exhausted, append allocates a new array and the caller sees nothing. A full slice expression at the boundary caps capacity, forcing append to allocate and preventing writes into the caller’s spare slots.',
      hint: 'Separate the header from the backing array, and ask what length the caller still has.'
    },
    drill: [
      'Assign an array to another variable, mutate one, and print both.',
      'Append to a slice with spare capacity twice and print both returned slices.',
      'Repeat with `s[:len(s):len(s)]` and compare the outputs.',
      'Use copy to clone a slice, mutate the clone, and prove the original is unchanged.'
    ],
    agenda: [
      'Minutes 0–20: run the array/slice example and draw the headers and backing array.',
      'Minutes 20–45: reproduce the append aliasing example; predict before running.',
      'Minutes 45–70: use a full slice expression at a function boundary and explain the allocation.',
      'Minutes 70–95: solve the compact-zeros problem in place and state its capacity policy.',
      'Minutes 95–120: answer the retrieval prompt and write a test that catches aliasing.'
    ],
    book: 'chapters 4.1–4.2, plus the slices package documentation',
    checkpoint: checkpoint(
      'Create a slice with length 2 and capacity 5, append one value, and print `len` and `cap`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Create a slice with length 2 and capacity 5, append one value, and print 'len' and 'cap'.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '3 5',
      ['The initial length is 2; append adds one.', 'Capacity does not change because the spare capacity was sufficient.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    values := make([]int, 2, 5)\n    values = append(values, 7)\n    fmt.Println(len(values), cap(values))\n}'
    ),
    problem: 'god-compact-zeros'
  }),

  seminar({
    id: 'god-08-maps',
    number: 8,
    title: 'Maps: lookup, presence, and the cost of randomness',
    summary: 'Use the comma-ok idiom, distinguish nil from empty maps, sort keys when order matters, and reason about hashing, buckets, and iteration order.',
    tags: ['Maps', 'Hashing', 'Comma-ok', 'Iteration', 'Nil'],
    objectives: [
      'Use maps for lookup and counting while preserving the difference between zero and absent.',
      'Explain nil map behavior and when to allocate.',
      'Produce deterministic output from inherently unordered iteration.'
    ],
    body: [
      p('A map is a hash table from comparable keys to values. The zero value is nil. Reading from a nil map is valid and returns the value type’s zero value. Writing to a nil map panics. That asymmetry is deliberate: reads have a natural empty answer, writes do not. Use `make(map[K]V)` or a composite literal before inserting. A nil map can still be ranged over and has length zero, so a nil map is a valid empty input in many APIs.' ),
      p('The comma-ok form distinguishes absence from a stored zero value: `value, ok := m[key]`. Without `ok`, a missing key and a key mapped to the zero value look the same. That is fine for counting (`counts[word]++` starts at zero) but wrong when zero is meaningful, such as a configured timeout of 0. `delete` removes a key; deleting a missing key is a no-op. The `len` builtin returns the number of live keys, not the number of buckets.' ),
      go(String.raw`package main

import "fmt"

func main() {
    counts := map[string]int{"go": 2}
    counts["rust"]++
    value, ok := counts["go"]
    fmt.Println(value, ok)
    delete(counts, "rust")
    _, ok = counts["rust"]
    fmt.Println(len(counts), ok)
}`, 'The missing “rust” key starts at zero for ++, then delete removes it. The second lookup reports absence with ok=false.'),
      p('Map iteration order is intentionally unspecified and can differ between iterations. This is not a bug; it prevents programs from depending on hash-table layout and makes the randomness explicit. When output must be stable, collect the keys, sort them, and range over the keys. `slices.Sort` works for ordered key types; for custom keys, provide a comparison. If you need insertion order, a map is the wrong data structure: keep a slice of keys alongside it or use an ordered structure.' ),
      go(String.raw`package main

import (
    "fmt"
    "slices"
)

func main() {
    ages := map[string]int{"ada": 36, "grace": 85, "alan": 41}
    keys := make([]string, 0, len(ages))
    for key := range ages {
        keys = append(keys, key)
    }
    slices.Sort(keys)
    for _, key := range keys {
        fmt.Println(key, ages[key])
    }
}`, 'The map has no stable order. Sorting the collected keys makes the output deterministic without changing the map.'),
      p('Map keys must be comparable with `==`: booleans, numbers, strings, pointers, channels, interfaces, and structs or arrays whose elements are comparable. Slices, maps, and functions cannot be keys. A struct key is compared field by field, so a struct containing a slice cannot be a key. For composite keys, consider a string encoding or a nested map, but measure before optimizing: a string key allocates, while a struct key may be larger to hash. The choice is a data-shape decision, not a micro-optimization.' ),
      p('Concurrent writes to a map are a data race and can crash the process; concurrent reads are safe only if no goroutine writes. Go does not lock maps for you. Use a mutex around all access, a `sync.Map` only for specific read-mostly workloads, or partition the map by goroutine and merge results. We will return to this in the concurrency stage. For now, treat a map as single-owner unless you have added explicit synchronization.' ),
      broken(String.raw`package main

import "fmt"

func main() {
    counts := map[string]int{}
    counts[1] = 1
    fmt.Println(counts)
}`, 'compile error: cannot use 1 (untyped int constant) as string value in map index. A map key has one static type. Inserting into a nil map is a separate, runtime-only panic: reads are safe, writes need an allocation.'),
      note('Preallocate when the size is known', '`make(map[K]V, n)` gives the runtime a size hint and can reduce rehashing. It does not cap the map; it can still grow. The hint is most useful when loading thousands of rows from a query or file. For small maps, the hint is noise. More important than the hint is avoiding repeated allocation in a hot loop: create the map once outside the loop and clear it with `clear(m)` when reusing it.', 'note'),
      quiz('What happens when you read a missing key from a map?', ['It panics', 'It returns the value type’s zero value', 'It returns nil', 'It inserts the key'], 1, 'A missing read returns the zero value; use comma-ok to tell absence from a stored zero.'),
      quiz('Why is map iteration order random?', ['To make sorting faster', 'To prevent dependence on internal hash layout', 'Because Go uses a linked list', 'Because keys are pointers'], 1, 'The runtime randomizes iteration to make the lack of ordering explicit and to discourage fragile code.'),
      quiz('Which type cannot be a map key?', ['A struct of two ints', 'A string', 'A slice of ints', 'A pointer'], 2, 'Keys must be comparable with ==. Slices are not comparable (except to nil), so they cannot be map keys.'),
      lab(
        'Deep Lab · Count words deterministically',
        'Count the words in `[]string{"go", "rust", "go"}` and print `go 2` then `rust 1` in sorted key order.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Count the words in '[]string{\"go\", \"rust\", \"go\"}' and print 'go 2' then 'rust 1' in sorted key order.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'go 2\nrust 1',
        ['Increment counts for each word.', 'Collect keys, slices.Sort them, then print key and count.'],
        'package main\n\nimport (\n    "fmt"\n    "slices"\n)\n\nfunc main() {\n    words := []string{"go", "rust", "go"}\n    counts := map[string]int{}\n    for _, word := range words {\n        counts[word]++\n    }\n    keys := make([]string, 0, len(counts))\n    for key := range counts {\n        keys = append(keys, key)\n    }\n    slices.Sort(keys)\n    for _, key := range keys {\n        fmt.Println(key, counts[key])\n    }\n}',
        'The count is inherently unordered, but the report is not. Sorting the keys separates the data structure from the presentation contract.'
      )
    ],
    underHood: 'A Go map is a bucket array with a random hash seed. Each bucket holds several key/value slots and overflow buckets. The runtime grows the table when the load factor is too high, rehashing entries incrementally. Iteration starts at a random bucket and offset, which is why order differs even without mutations. Small maps may use a specialized Swiss-table representation in recent Go versions; the language contract is the same. Map assignment is not addressable: you cannot take the address of `m[k]`, because a growth can move the entry.',
    compare: 'Python dicts preserve insertion order and are used as general records; JavaScript objects have string keys and separate Map types; Rust’s HashMap is generic over a hasher and does not preserve order. Go maps are deliberately unordered and use a runtime-selected hash, trading predictable iteration for resistance to hash-flooding and simpler semantics.',
    retrieval: {
      prompt: 'You need to distinguish “timeout unset” from “timeout set to zero.” Show the data shape and the lookup you would write, and explain why a plain map lookup fails.',
      answer: 'Use `map[string]time.Duration` plus the comma-ok form: `timeout, ok := config["timeout"]`; if !ok, no timeout was configured, even if the value is zero. A plain lookup returns 0 both for an absent key and for a key explicitly set to 0, so the two states collapse. If zero is a meaningful configured value, the presence bit must be stored separately, either through comma-ok at read time or an explicit `*time.Duration`/optional struct.',
      hint: 'A zero value and an absent key are not the same fact.'
    },
    drill: [
      'Write a word count and print one entry with comma-ok, then a missing entry.',
      'Delete a key and show that a second delete is safe.',
      'Collect map keys, sort them, and print a stable report.',
      'Build a struct key and try a slice key to see the compiler’s rule.'
    ],
    agenda: [
      'Minutes 0–20: run the comma-ok example and explain each printed value.',
      'Minutes 20–45: reproduce nil-map read versus write behavior.',
      'Minutes 45–70: sort map keys and compare two runs to see the raw order differ.',
      'Minutes 70–95: solve first-unique with a map and one pass, then test duplicates.',
      'Minutes 95–120: answer the retrieval prompt and write a concurrent-access hazard note.'
    ],
    book: 'chapter 4.3, plus the maps package documentation',
    checkpoint: checkpoint(
      'Look up `"go"` in an empty map and print the value and `ok` as `0 false`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Look up '\"go\"' in an empty map and print the value and 'ok' as '0 false'.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '0 false',
      ['The map is empty, so the value is the int zero value.', 'Print value and ok with fmt.Println.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    counts := map[string]int{}\n    value, ok := counts["go"]\n    fmt.Println(value, ok)\n}'
    ),
    problem: 'god-first-unique'
  }),

  seminar({
    id: 'god-09-strings',
    number: 9,
    title: 'Strings, runes, and builders',
    summary: 'Treat strings as immutable UTF-8 bytes, use the strings and unicode packages for intent, and build text without quadratic concatenation.',
    tags: ['Strings', 'UTF-8', 'Runes', 'Builders', 'Unicode'],
    objectives: [
      'Choose between byte operations, rune operations, and grapheme-aware reasoning.',
      'Use strings.Builder, strings.Cut, and the strings package instead of hand-written parsing.',
      'Recognize invalid UTF-8 and avoid slicing through a rune boundary.'
    ],
    body: [
      p('A Go string is an immutable sequence of bytes, usually UTF-8. It has a pointer and a length, and it can contain arbitrary bytes, including invalid UTF-8. That flexibility is useful for protocols and dangerous for text. `len(s)` is bytes, `s[i]` is a byte, and slicing works on byte offsets. `for range` decodes UTF-8 and yields rune boundaries, but it does not normalize or segment grapheme clusters. Decide which layer you mean: bytes for storage and protocols, code points for character-level rules, grapheme clusters for user-perceived text.' ),
      p('The `strings` package is the first place to look: `Contains`, `HasPrefix`, `Cut`, `Split`, `Fields`, `ReplaceAll`, `TrimSpace`, `EqualFold`. `strings.Cut` is often clearer and faster than `SplitN` when you need the part before and after a separator. `strings.Fields` splits on Unicode whitespace and drops empty fields. `strings.TrimSpace` removes leading and trailing whitespace. These functions encode intent and handle edge cases that hand-rolled index loops often miss.' ),
      go(String.raw`package main

import (
    "fmt"
    "strings"
)

func main() {
    line := "key = value"
    before, after, found := strings.Cut(line, "=")
    fmt.Printf("%q %q %t\n", strings.TrimSpace(before), strings.TrimSpace(after), found)

    words := strings.Fields("  go   makes   text  ")
    fmt.Println(len(words), words[1])
}`, 'Cut returns the text on both sides and a found flag. Fields collapses runs of whitespace and drops leading and trailing space.'),
      p('Concatenating with `+` in a loop creates a new string each time and copies the accumulated bytes, which is quadratic in the total length. `strings.Builder` appends into a byte buffer and converts to a string once. It is not safe for concurrent use; a builder is a single-writer tool. `bytes.Buffer` is the analogous type for byte-oriented I/O and implements io.Reader and io.Writer. For a fixed set of parts, `strings.Join` is simpler and allocates once. Measure before optimizing, but recognize the quadratic shape by sight.' ),
      go(String.raw`package main

import (
    "fmt"
    "strings"
)

func main() {
    var b strings.Builder
    for i := 0; i < 3; i++ {
        fmt.Fprintf(&b, "item-%d;", i)
    }
    fmt.Println(b.String())
    fmt.Println(strings.ReplaceAll("go go", "go", "rust"))
}`, 'The builder accumulates into one buffer. ReplaceAll returns a new string; the original is unchanged because strings are immutable.'),
      p('Unicode is more than runes. A rune is a code point; a user-perceived character may be a grapheme cluster made of a base rune plus combining marks, variation selectors, or zero-width joiners. `len([]rune(s))` counts code points, not graphemes. Case conversion can change length and meaning: `strings.ToUpper("ß")` keeps the single rune because Go applies simple one-to-one case mapping, while full case conversion would expand it to `SS`. Locale-sensitive casing is also not the same as Unicode default casing. For identifiers and protocol tokens, stick to ASCII and validate. For display text, use a library that implements Unicode segmentation rather than inventing one.' ),
      p('Invalid UTF-8 is representable. Decoding with `range` substitutes U+FFFD for each invalid byte, while `utf8.ValidString` lets you reject it up front. JSON encoding replaces invalid bytes with the replacement character, which can silently change data. If a protocol promises UTF-8, validate at the boundary: `if !utf8.ValidString(s) { return fmt.Errorf("invalid UTF-8") }`. Do not slice a string at an arbitrary byte offset and assume the result is valid; use rune boundaries or operate on `[]rune`.' ),
      go(String.raw`package main

import (
    "fmt"
    "unicode/utf8"
)

func main() {
    text := "é"
    broken := text[:1]
    fmt.Println(utf8.ValidString(broken))
}`, 'This prints false: the first byte of a two-byte rune is not a valid UTF-8 string on its own. Slicing at a byte boundary split the encoding.'),
      broken(String.raw`package main

func main() {
    text := "é"
    text[0] = 'e'
}`, 'compile error: cannot assign to text[0] (neither addressable nor a map index expression). Strings are immutable; use a new string or a byte slice to change text.'),
      note('Builder reuse and copying', 'A `strings.Builder` must not be copied after first use; copying the struct copies the buffer pointer and internal state. Pass `*strings.Builder`, not the value. Call `Reset` to reuse it, and `Grow(n)` when you know the final size. `String()` returns a view of the builder’s buffer in current Go implementations; do not mutate the builder after retaining that string if you need the value to remain stable. Treat the returned string as immutable, as the language requires.', 'warn'),
      quiz('What does `len("é")` return?', ['1', '2', '3', 'It depends on the locale'], 1, 'é is encoded as two UTF-8 bytes. len counts bytes, not characters.'),
      quiz('Why is repeated string concatenation in a loop expensive?', ['Strings are immutable, so each + copies the accumulated text', 'The compiler cannot allocate strings', 'It always triggers a garbage collection', 'It changes the string encoding'], 0, 'Each concatenation creates a new string and copies the previous content, leading to quadratic copying.'),
      quiz('When is strings.Builder the right tool?', ['When multiple goroutines append concurrently', 'When building a string in one goroutine from many pieces', 'When you need a mutable string indexed by rune', 'When you need to compare strings'], 1, 'Builder is a single-writer accumulation buffer. Concurrent writes need synchronization.'),
      lab(
        'Deep Lab · Reverse by rune',
        'Reverse the string `"gö"` by runes and print `ög`.',
        'package main\n\nimport "fmt"\n\nfunc main() {\n    text := "gö"\n    runes := []rune(text)\n    // Reverse runes in place and print.\n    fmt.Println(string(runes))\n}',
        'ög',
        ['Swap runes from both ends until the indexes meet.', 'Convert back to string only after reversing.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    text := "gö"\n    runes := []rune(text)\n    for i, j := 0, len(runes)-1; i < j; i, j = i+1, j-1 {\n        runes[i], runes[j] = runes[j], runes[i]\n    }\n    fmt.Println(string(runes))\n}',
        'Converting to []rune gives code-point elements, so the reversal does not split a multi-byte encoding. Grapheme clusters would need a segmentation library.'
      )
    ],
    underHood: 'A string header is a data pointer and a length; strings are immutable, so substrings can share the original backing bytes. That means a small substring can keep a large buffer alive. `strings.Clone` makes a copy when retention matters. `strings.Builder` uses a byte slice with a copy check to prevent accidental copying; `String()` can avoid an allocation by viewing the buffer. UTF-8 uses one to four bytes per code point; invalid sequences are detected during decoding, not at string creation.',
    compare: 'Java strings are UTF-16 and immutable; Python 3 strings are sequences of code points with an internal representation that can use one, two, or four bytes; Rust strings are UTF-8 and expose bytes and chars separately, with grapheme handling in a crate. Go chooses UTF-8 bytes with explicit rune iteration. The model is simple, but it makes byte-versus-code-point bugs a normal part of review.',
    retrieval: {
      prompt: 'A user reports that truncating a title to 20 “characters” sometimes produces garbled output. Explain the likely bug and a safe truncation policy.',
      answer: 'The code probably slices the string at 20 bytes. A multi-byte rune can be split, producing invalid UTF-8. A safe policy is to iterate runes, count code points, and stop at the boundary; if the requirement is user-perceived characters, use grapheme segmentation instead. Also decide whether to add an ellipsis and whether the limit counts the ellipsis. Validate the result with utf8.ValidString in tests.',
      hint: 'Byte index versus rune boundary versus grapheme cluster.'
    },
    drill: [
      'Print the bytes and runes of a string containing an accented letter.',
      'Use Cut to split a key-value line and TrimSpace both halves.',
      'Build a comma-separated list with strings.Builder and with strings.Join; compare allocations.',
      'Slice a multi-byte string at every byte offset and report which results are valid UTF-8.'
    ],
    agenda: [
      'Minutes 0–20: run the Cut/Fields example; inspect the bytes of the output.',
      'Minutes 20–45: build a string in a loop with + and with Builder; reason about the copy counts.',
      'Minutes 45–70: explore rune boundaries and invalid UTF-8 with utf8.ValidString.',
      'Minutes 70–95: solve rune-length and test ASCII, accented, and emoji inputs.',
      'Minutes 95–120: answer the retrieval prompt and write a truncation helper with boundary tests.'
    ],
    book: 'chapter 3.5, plus the strings, unicode/utf8, and bytes package documentation',
    checkpoint: checkpoint(
      'Use strings.Fields on `"  go   deep  "` and print the number of fields.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Use strings.Fields on '\" go deep \"' and print the number of fields.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '2',
      ['Fields splits on runs of whitespace.', 'The empty leading and trailing spaces do not create fields.'],
      'package main\n\nimport (\n    "fmt"\n    "strings"\n)\n\nfunc main() {\n    fields := strings.Fields("  go   deep  ")\n    fmt.Println(len(fields))\n}'
    ),
    problem: 'god-rune-length'
  }),

  seminar({
    id: 'god-10-structs',
    number: 10,
    title: 'Structs, methods, and the value boundary',
    summary: 'Design structs around invariants, choose value or pointer receivers deliberately, use embedding for composition, and keep zero values useful.',
    tags: ['Structs', 'Methods', 'Embedding', 'Receivers', 'Layout'],
    objectives: [
      'Design a struct with a constructor, private fields, and a valid zero value.',
      'Choose value or pointer receivers from mutation, copying cost, and method sets.',
      'Use embedding to compose behavior without pretending it is inheritance.'
    ],
    body: [
      p('A struct groups fields into one value. Field order affects memory layout and padding, but the public API should be designed around meaning, not byte offsets. Keep fields private when they carry invariants: a `balance` that must never go negative, a `state` that must follow a transition table, a `mutex` that must not be copied. Exported fields are promises that callers can set any value at any time. A constructor can validate inputs and return a typed error; it cannot stop a caller from mutating an exported field later.' ),
      p('Methods are functions with a receiver. A value receiver receives a copy; a pointer receiver receives the address and can mutate the original. The choice is not only about mutation. A pointer receiver avoids copying a large struct; a value receiver makes the method safe on a value that should not change. The method set of `T` includes value-receiver methods; the method set of `*T` includes both. That difference determines whether `T` or `*T` satisfies an interface. Be consistent within a type: if one method needs a pointer receiver, use pointers for the rest unless there is a strong reason not to.' ),
      go(String.raw`package main

import "fmt"

type Counter struct{ n int }

func (c Counter) Peek() int { return c.n }

func (c *Counter) Add(n int) { c.n += n }

func main() {
    c := Counter{}
    c.Add(3)
    copyOfC := c
    copyOfC.Add(4)
    fmt.Println(c.Peek(), copyOfC.Peek())
}`, 'Add mutates through the pointer. Copying the struct copies n, so the second Add changes only the copy.'),
      p('Embedding promotes fields and methods: `type User struct { Base; Name string }` lets callers write `u.ID` and call `u.Describe()` if Base provides it. This is composition, not inheritance. The outer type does not become a subtype, and an embedded pointer can be nil. Embedding is useful for small, cohesive behavior: a `sync.Mutex`, a `Base` with audit fields, a `Validator`. It becomes harmful when it exposes a large API by accident or creates ambiguous method names. Prefer a named field when the relationship is “has a” rather than “is a.”' ),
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
}`, 'The ID field and Describe method are promoted through embedding. User is not a subtype of Base; it contains one.'),
      p('Struct comparability follows its fields. A struct is comparable with `==` only if every field is comparable; slices, maps, and functions make it non-comparable. That matters for map keys, switch cases, and tests. `reflect.DeepEqual` compares contents but has different semantics for nil versus empty slices and can be slow. Prefer explicit field comparisons or a generated equality function for important types. A struct containing a mutex must not be copied after use; `go vet` can catch some copies, but the design should make the constraint obvious.' ),
      p('Zero values and constructors are a pair. If the zero value is valid, document it and test it. If it is not, make the zero value fail loudly or keep the type unexported and provide a constructor. A `bytes.Buffer` zero value is ready; a `http.Server` zero value has useful defaults; a `sql.DB` zero value is not usable and must come from `sql.Open`. There is no single rule, but there must be a deliberate answer. “Call New” in a comment is weaker than a type that cannot be constructed wrongly.' ),
      broken(String.raw`package main

import "fmt"

type Point struct {
    X int
    Y int
}

func main() {
    p := Point{X: 1, X: 2}
    fmt.Println(p)
}`, 'compile error: duplicate field name X in struct literal. Each field can be set at most once in a composite literal.'),
      note('Do not copy a struct with a mutex', '`sync.Mutex` must not be copied after first use. If a struct embeds or contains a mutex, pass it by pointer and keep it behind a constructor. `go vet` reports some copies, but it cannot see every path. The same rule applies to `sync.WaitGroup`, `strings.Builder`, and any type with a `noCopy` marker. A copied lock does not protect the original data.', 'warn'),
      quiz('What does a value receiver receive?', ['A pointer to the original', 'A copy of the value', 'A reference counted handle', 'The zero value'], 1, 'A value receiver operates on a copy. Mutations are not visible to the caller unless a field is itself a reference type.'),
      quiz('What is embedding in Go?', ['Inheritance with virtual dispatch', 'Composition that promotes fields and methods', 'A way to import packages', 'A compiler optimization'], 1, 'Embedding places a value inside a struct and promotes its API; it does not create a subtype relationship.'),
      quiz('When is a struct not comparable with ==?', ['When it has a string field', 'When it has a slice field', 'When it has an int field', 'When it has a pointer field'], 1, 'Comparable fields make a struct comparable. Slices, maps, and functions are not comparable, so a struct containing one is not comparable.'),
      lab(
        'Deep Lab · Value versus pointer',
        'Create a Counter, add 2 through a pointer receiver, copy it, add 3 to the copy, and print both counts as `2 5`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Create a Counter, add 2 through a pointer receiver, copy it, add 3 to the copy, and print both counts as '2 5'.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '2 5',
        ['Call Add(2) on the original.', 'Assign the struct to a new variable, then call Add(3) on the copy.'],
        'package main\n\nimport "fmt"\n\ntype Counter struct{ n int }\n\nfunc (c *Counter) Add(n int) { c.n += n }\n\nfunc (c Counter) Value() int { return c.n }\n\nfunc main() {\n    c := Counter{}\n    c.Add(2)\n    copyOfC := c\n    copyOfC.Add(3)\n    fmt.Println(c.Value(), copyOfC.Value())\n}',
        'The copy has its own n. Pointer receivers mutate the value they point at; value receivers and struct assignment copy the fields.'
      )
    ],
    underHood: 'Fields are laid out in declaration order with alignment padding. Reordering fields can shrink a struct, but do it only with measurement and a comment; exported field order can affect composite literals without field names and reflection-based encoders. A method call on a value receiver copies the receiver; the compiler may optimize the copy away if it can prove no mutation escapes. The method set rule is a compile-time interface-satisfaction rule, not a runtime dispatch detail.',
    compare: 'Java classes combine state and behavior with inheritance and reference semantics; Rust structs are separate from impl blocks and ownership is explicit; Python objects are dictionaries with dynamic attributes. Go structs are value types with methods and composition by embedding. The absence of inheritance is a feature: behavior is assembled from small pieces and interfaces, not inherited from a fragile base class.',
    retrieval: {
      prompt: 'A type has one method with a pointer receiver. Explain why a value of that type does not satisfy an interface requiring that method, and give two repairs.',
      answer: 'The method set of T contains only value-receiver methods. A pointer-receiver method belongs to *T, so T does not implement the interface. Repair one: pass *T instead of T to the interface. Repair two: change the receiver to a value receiver if mutation is not required. A third possibility is to change the interface to require *T, but that spreads pointer semantics to every implementation; choose based on whether the method mutates.',
      hint: 'Method sets are tied to the receiver form.'
    },
    drill: [
      'Write a struct with a constructor that rejects an empty name.',
      'Add one value and one pointer method; inspect the method set with a compile-time interface assertion.',
      'Embed a small struct and show method promotion; then use a named field and compare readability.',
      'Print unsafe.Sizeof for two field orders and explain the padding.'
    ],
    agenda: [
      'Minutes 0–20: run the receiver example; draw the original and the copy.',
      'Minutes 20–45: design a validated struct with private fields and a constructor.',
      'Minutes 45–70: embed a type, call a promoted method, and explain why it is not inheritance.',
      'Minutes 70–95: solve rect-area and test zero, negative, and large dimensions.',
      'Minutes 95–120: answer the retrieval prompt and inspect one struct’s method set with go doc.'
    ],
    book: 'chapters 4.4 and 6.1–6.3, plus the struct layout discussion in the spec',
    checkpoint: checkpoint(
      'Create `Counter{n: 4}` and call a pointer method `Add(1)`; print the new value.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Create 'Counter{n: 4}' and call a pointer method 'Add(1)'; print the new value.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '5',
      ['Add mutates through the pointer receiver.', 'The field n is accessible inside package main.'],
      'package main\n\nimport "fmt"\n\ntype Counter struct{ n int }\n\nfunc (c *Counter) Add(n int) { c.n += n }\n\nfunc main() {\n    c := Counter{n: 4}\n    c.Add(1)\n    fmt.Println(c.n)\n}'
    ),
    problem: 'god-rect-area'
  }),

  seminar({
    id: 'god-11-interfaces',
    number: 11,
    title: 'Interfaces are small contracts',
    summary: 'Define interfaces at the consumer, satisfy them implicitly, handle typed nil correctly, and keep dynamic dispatch from becoming a hidden dependency.',
    tags: ['Interfaces', 'Methods', 'Dynamic dispatch', 'Nil', 'API design'],
    objectives: [
      'Write a small interface from the behavior a caller needs.',
      'Explain implicit satisfaction and the method-set rules for T and *T.',
      'Diagnose typed-nil interface bugs and interface pollution.'
    ],
    body: [
      p('An interface is a set of method signatures. Any type that has those methods satisfies it; there is no `implements` declaration. This is structural typing, and it is most useful when the interface is small. The standard library’s `io.Reader`, `io.Writer`, `fmt.Stringer`, and `error` are one or two methods each. A large interface is hard to implement, hard to fake in tests, and hard to evolve. Define the interface where it is consumed, not where it is implemented, so the consumer asks only for what it uses.' ),
      p('The method set rule matters. A value of type `T` has the methods declared with a value receiver. A value of type `*T` has both value and pointer receiver methods. If a method mutates, use a pointer receiver and pass `*T` to the interface. If a method only reads, a value receiver lets both `T` and `*T` satisfy the interface. Interface satisfaction is checked at compile time; the dynamic type is stored in the interface value at run time. A nil interface is not the same as an interface holding a nil pointer.' ),
      go(String.raw`package main

import "fmt"

type Shape interface{ Area() int }

type Rect struct{ W, H int }
func (r Rect) Area() int { return r.W * r.H }

type Square struct{ Side int }
func (s Square) Area() int { return s.Side * s.Side }

func total(shapes ...Shape) int {
    sum := 0
    for _, shape := range shapes {
        sum += shape.Area()
    }
    return sum
}

func main() {
    fmt.Println(total(Rect{2, 3}, Square{4}))
}`, 'Rect and Square satisfy Shape implicitly. The total function depends only on Area, not on either concrete type.'),
      p('A type assertion `v, ok := i.(T)` extracts a concrete type. A type switch `switch v := i.(type)` selects among several. Use comma-ok when a failed assertion is expected; a one-result assertion panics on failure. Assertions are appropriate at a boundary where you deliberately need a concrete capability, such as checking for `io.Closer` before closing. They are a smell when they appear in the middle of domain logic: that usually means the interface is too broad or the caller should have received the concrete type.' ),
      go(String.raw`package main

import "fmt"

type Shape interface{ Area() int }
type Rect struct{ W, H int }
func (r Rect) Area() int { return r.W * r.H }

func main() {
    var s Shape
    fmt.Println(s == nil)

    var r *Rect
    s = r
    fmt.Println(s == nil)
}`, 'The first interface is nil. The second holds a typed nil *Rect, so the interface itself is not nil even though the pointer is.'),
      p('The typed-nil trap is common in constructors: a function returns `*T` and an error, the caller assigns the pointer to an interface, and the interface becomes non-nil even when the pointer is nil. The method call may then panic on a nil receiver, or a check `if err != nil` may behave unexpectedly. Return a literal `nil` interface when there is no value, or return a concrete type and let the caller decide. Do not wrap a nil pointer in an interface and expect it to compare equal to nil.' ),
      p('Interfaces have a runtime cost: an interface value carries a type descriptor and a data pointer, and a dynamic call goes through an itab. That cost is usually small compared with the design benefit, but an interface in a tight numeric loop can matter. More importantly, interfaces hide concrete behavior from the compiler and the reader. Use them at boundaries where multiple implementations or test doubles are real, not as a default for every type. “Accept interfaces, return structs” is a useful default because it keeps the concrete API visible to callers.' ),
      broken(String.raw`package main

import "fmt"

type Incrementer interface{ Inc() }

type Counter struct{ n int }

func (c *Counter) Inc() { c.n++ }

func main() {
    var i Incrementer = Counter{}
    fmt.Println(i)
}`, 'compile error: Counter does not implement Incrementer (method Inc has pointer receiver). The method belongs to *Counter, not Counter.'),
      note('Keep interfaces consumer-owned', 'If package `httpapi` needs to fetch a user, define `type userGetter interface { GetUser(id int) (User, error) }` in `httpapi`, not in the storage package. The storage package returns a concrete `*Store`; `httpapi` accepts the small interface it needs. This keeps the dependency arrow pointing inward and makes the handler testable with a tiny fake. A producer-owned interface forces every consumer to accept the producer’s full surface.', 'note'),
      quiz('How does a type satisfy an interface?', ['By declaring implements', 'By having all the methods in the interface', 'By embedding the interface', 'By registering with the runtime'], 1, 'Satisfaction is implicit and structural: the method set must contain every method in the interface.'),
      quiz('What is the value of an interface holding a nil *T?', ['nil', 'A non-nil interface with a nil dynamic value', 'A compile error', 'The zero value of T'], 1, 'The interface has a dynamic type (*T) and a nil data pointer, so the interface itself is not nil.'),
      quiz('Where should an interface usually be defined?', ['In the package that implements it', 'In the package that consumes it', 'In a global types package', 'In main'], 1, 'Consumer-owned interfaces ask only for the behavior the consumer needs and keep dependencies pointed inward.'),
      lab(
        'Deep Lab · Two shapes, one contract',
        'Define a Shape interface with Area() int, implement it for a 2×3 Rect and a 4×4 Square, and print the total area.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Define a Shape interface with Area() int, implement it for a 2×3 Rect and a 4×4 Square, and print the total area.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '22',
        ['Give Square an Area method with a value receiver.', 'Sum the two areas and print the integer.'],
        'package main\n\nimport "fmt"\n\ntype Shape interface{ Area() int }\n\ntype Rect struct{ W, H int }\n\nfunc (r Rect) Area() int { return r.W * r.H }\n\ntype Square struct{ Side int }\n\nfunc (s Square) Area() int { return s.Side * s.Side }\n\nfunc main() {\n    shapes := []Shape{Rect{2, 3}, Square{4}}\n    total := 0\n    for _, shape := range shapes {\n        total += shape.Area()\n    }\n    fmt.Println(total)\n}',
        'The slice of Shape holds two different concrete types. The loop calls the same method through the interface, and each dynamic type supplies its own implementation.'
      )
    ],
    underHood: 'An interface value is two words: a pointer to type metadata (including the itab for non-empty interfaces) and a data pointer. An empty interface (`any`) holds only a type pointer and data pointer. A dynamic call looks up the method in the itab and jumps; the compiler can devirtualize some calls when the concrete type is provable. Converting a concrete value to an interface may allocate if the value does not fit in a word. A nil interface has both words nil; a typed nil has a type word and a nil data word.',
    compare: 'Java requires an explicit `implements` clause and supports default methods; Rust traits are implemented explicitly and can have associated types and generics; Python relies on duck typing at run time. Go’s implicit interfaces are checked at compile time and keep implementations decoupled from consumers, but the method set must match exactly and the interface’s runtime representation is invisible in the source.',
    retrieval: {
      prompt: 'A function returns `*Store, error`. The caller assigns the result to a `StoreReader` interface and checks `if reader == nil`. Explain why the check can fail and how to fix the API.',
      answer: 'If the function returns a nil *Store and a nil error, assigning that nil pointer to the interface produces a non-nil interface with a dynamic type of *Store and a nil data pointer. The check `reader == nil` is false. Fix the API by returning a nil interface when there is no store, or by returning the concrete pointer and letting the caller check that pointer before converting. Never encode absence as a typed nil inside an interface.',
      hint: 'The interface has a type word even when the data word is nil.'
    },
    drill: [
      'Define a one-method interface and implement it for two types.',
      'Use a type switch to print the dynamic type of several interface values.',
      'Create a typed nil, assign it to an interface, and print the comparison result.',
      'Move an interface from the producer package to the consumer and shrink its method set.'
    ],
    agenda: [
      'Minutes 0–20: run the Shape example; identify the dynamic type at each call.',
      'Minutes 20–45: reproduce the typed-nil behavior and write a safe constructor.',
      'Minutes 45–70: build a consumer-owned interface for a handler and a fake.',
      'Minutes 70–95: solve shape-area and test both concrete types through the interface.',
      'Minutes 95–120: answer the retrieval prompt and review one interface for unnecessary methods.'
    ],
    book: 'chapters 6.1–6.4, plus the interfaces section of Effective Go',
    checkpoint: checkpoint(
      'Define `type Stringer interface{ String() string }`, implement it on a `Name` type, and print the result.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Define 'type Stringer interface{ String() string }', implement it on a 'Name' type, and print the result.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'name:go',
      ['The method is already implemented.', 'Call String through the interface.'],
      'package main\n\nimport "fmt"\n\ntype Stringer interface{ String() string }\n\ntype Name struct{ Value string }\n\nfunc (n Name) String() string { return "name:" + n.Value }\n\nfunc main() {\n    var s Stringer = Name{Value: "go"}\n    fmt.Println(s.String())\n}'
    ),
    problem: 'god-shape-area'
  }),

  seminar({
    id: 'god-12-generics',
    number: 12,
    title: 'Type parameters without type erasure',
    summary: 'Write generic functions with constraints, understand comparable and tilde terms, and know when a type parameter is clearer than an interface.',
    tags: ['Generics', 'Constraints', 'Type inference', 'Comparable', 'Type sets'],
    objectives: [
      'Write a generic function with a type parameter and an interface constraint.',
      'Use comparable, ordered constraints, and tilde terms correctly.',
      'Decide between generics, interfaces, and concrete code.'
    ],
    body: [
      p('Generics let a function or type be parameterized by a type. The type parameter is written in square brackets: `func Max[T int | float64](a, b T) T`. The constraint is a type set: T must be one of the listed types, or satisfy an interface. Constraints are checked at compile time, and the function body can use only operations that every type in the set supports. This is not Java erasure and not C++ templates: the compiler type-checks the generic body once, and the implementation strategy may specialize or share code depending on the shape of the types.' ),
      p('The `comparable` constraint permits `==` and `!=`. It is required for map keys and for generic search functions that compare values. The `cmp.Ordered` constraint from the `cmp` package covers ordered types and pairs with `cmp.Compare`. The tilde term `~int` means “any type whose underlying type is int,” which includes a defined type such as `type Count int`. Without the tilde, only the exact predeclared type is allowed. Use tilde when you mean the representation; omit it when you mean the exact type.' ),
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

func main() {
    fmt.Println(Sum([]int{1, 2, 3}))
    fmt.Println(Sum([]float64{1.5, 2.5}))
}`, 'The Number constraint admits int and float64, including defined types with those underlying types. The body uses +, which both support.'),
      p('Generic type inference lets callers omit explicit type arguments when the compiler can infer them from the arguments. `Max(1, 2)` infers T=int; `Max[int](1, 2)` is explicit. Inference works from arguments and from assignment context, but not from the result alone. If a function takes no T-typed argument, the caller must supply the type. Keep signatures simple enough that inference works; a generic API that always requires explicit brackets is usually not earning its complexity.' ),
      go(String.raw`package main

import "fmt"

func Map[T, U any](values []T, transform func(T) U) []U {
    result := make([]U, 0, len(values))
    for _, value := range values {
        result = append(result, transform(value))
    }
    return result
}

func main() {
    doubled := Map([]int{1, 2, 3}, func(n int) int { return n * 2 })
    labels := Map([]int{1, 2}, func(n int) string { return fmt.Sprint("n=", n) })
    fmt.Println(doubled)
    fmt.Println(labels)
}`, 'Map has two type parameters and infers both from the slice and the function. The output slice is allocated with a known length.'),
      p('Generics are not a replacement for interfaces. Use a type parameter when the same algorithm works for multiple types and the operation is expressible in a constraint. Use an interface when the behavior is dynamic or when implementations need to be swapped at run time. Use concrete code when there is only one type; a generic wrapper around one type adds indirection and compile time for no benefit. The standard library’s `slices`, `maps`, and `cmp` packages are good models: small, focused generic functions with clear constraints.' ),
      p('Generic types have their own design questions. `type Stack[T any] struct { items []T }` is straightforward. A generic type with a method that introduces another type parameter cannot have methods with type parameters in Go; methods may use the receiver’s parameters but cannot add new ones. If an operation needs a second type parameter, make it a free function. Keep generic types small and avoid exposing their internal slices; a `Stack[T]` that returns its underlying slice lets callers mutate the stack’s state.' ),
      broken(String.raw`package main

import "fmt"

func Add[T any](a, b T) T {
    return a + b
}

func main() {
    fmt.Println(Add(1, 2))
}`, 'compile error: invalid operation: operator + not defined on a (variable of type T constrained by any). The constraint must permit +, for example a union of numeric types.'),
      note('Zero values in generic code', 'A type parameter’s zero value is the zero value of its instantiated type. `var zero T` is valid for `any` and is the right way to return “no value” without a type assertion. You cannot compare a T to nil unless the constraint permits nil, and you cannot assume a zero value is meaningful for every type. A generic `First` function that returns `(T, bool)` avoids pretending an empty input has a value; a sentinel zero would be ambiguous for numeric types.', 'note'),
      quiz('What does the constraint `~int` admit?', ['Only int', 'Int and any type whose underlying type is int', 'Any integer type', 'Only pointer types'], 1, 'The tilde admits defined types with the same underlying type. `int8` and `int64` are different underlying types.'),
      quiz('When is a generic function a poor choice?', ['When the same algorithm serves several types', 'When there is only one concrete type and no reuse', 'When the constraint is comparable', 'When type inference works'], 1, 'A generic wrapper around a single type adds complexity without reuse; concrete code is clearer.'),
      quiz('What can a method on a generic type add?', ['A new type parameter for the method', 'Only the receiver’s type parameters', 'A new constraint at run time', 'Nothing; generic types cannot have methods'], 1, 'Methods may use the receiver’s type parameters but cannot introduce additional ones.'),
      lab(
        'Deep Lab · A generic maximum',
        'Write `Max[T cmp.Ordered](a, b T) T` and print the larger of 3 and 9, then of "go" and "rust".',
        'package main\n\nimport (\n    "cmp"\n    "fmt"\n)\n\nfunc Max[T cmp.Ordered](a, b T) T {\n    // Return the larger value.\n    return a\n}\n\nfunc main() {\n    fmt.Println(Max(3, 9))\n    fmt.Println(Max("go", "rust"))\n}',
        '9\nrust',
        ['Use cmp.Compare and compare the result with 0.', 'The same function works for ints and strings because both are ordered.'],
        'package main\n\nimport (\n    "cmp"\n    "fmt"\n)\n\nfunc Max[T cmp.Ordered](a, b T) T {\n    if cmp.Compare(a, b) > 0 {\n        return a\n    }\n    return b\n}\n\nfunc main() {\n    fmt.Println(Max(3, 9))\n    fmt.Println(Max("go", "rust"))\n}',
        'The constraint describes exactly the operations the body needs. Max is type-safe for every ordered type and needs no reflection or interface assertions.'
      )
    ],
    underHood: 'The compiler type-checks a generic function against its constraint, then generates code per instantiation or uses a shape-based representation. The implementation strategy is not part of the language contract. Constraint type sets are interfaces with type terms; a type set can be empty, which makes the function uncallable. Generic code can improve safety and remove duplication, but it can also increase compile time and binary size. Measure before generics become a performance argument.',
    compare: 'Rust monomorphizes generic functions and uses traits with associated types; Java erases generic types and uses boxed values; C++ templates instantiate at compile time with a weaker type system. Go’s constraints are explicit type sets checked at compile time, with implementation details left to the compiler. The result is closer to Rust in safety than Java, but with a smaller feature surface and no operator overloading.',
    retrieval: {
      prompt: 'You need a function that sums a slice of a named type `type Cents int`. Explain why `func Sum[T int]([]T) T` fails and how to fix it.',
      answer: 'A defined type `Cents` has underlying type int but is not the predeclared type int, so it does not satisfy the exact term `int`. Change the constraint to `~int`, which admits any type whose underlying type is int, or use a numeric interface that includes `~int`. The function body can then use + because the type set guarantees it. If the function must reject other integer widths, enumerate the allowed terms explicitly.',
      hint: 'Exact type term versus underlying-type term.'
    },
    drill: [
      'Write a generic Contains with a comparable constraint.',
      'Write a generic Sum with a tilde numeric constraint and call it with a defined type.',
      'Write a generic Map and infer both type parameters from arguments.',
      'Try to add a new type parameter to a method on a generic type and read the compiler error.'
    ],
    agenda: [
      'Minutes 0–20: run the Sum example with int and float64.',
      'Minutes 20–45: write Max with cmp.Ordered and test strings and ints.',
      'Minutes 45–70: explore exact terms versus tilde terms with a defined Count type.',
      'Minutes 70–95: solve max-of and test ties, negatives, and defined numeric types.',
      'Minutes 95–120: answer the retrieval prompt and decide whether one existing interface should become a generic.'
    ],
    book: 'chapter 8, plus the Go generics proposal and the slices/maps/cmp packages',
    checkpoint: checkpoint(
      'Write `First[T any](values []T) T` and print the first value of `[]string{"go", "rust"}`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Write 'First[T any](values []T) T' and print the first value of '[]string{\"go\", \"rust\"}'.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'go',
      ['Inference determines T from the argument.', 'The function can index because the slice type is known for every T.'],
      'package main\n\nimport "fmt"\n\nfunc First[T any](values []T) T {\n    return values[0]\n}\n\nfunc main() {\n    fmt.Println(First([]string{"go", "rust"}))\n}'
    ),
    problem: 'god-max-of'
  })
];
