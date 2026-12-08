import { p, go, broken, runtimeTrap, shell, file, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint, seminar } from './shared.js';

export const tutorials = [
  seminar({
    id: 'god-25-io',
    number: 25,
    title: 'I/O is an interface, not a file',
    summary: 'Compose readers and writers, stream instead of buffering, handle short reads and errors, and close what you open.',
    tags: ['I/O', 'Readers', 'Writers', 'Streaming', 'bufio'],
    objectives: [
      'Compose io.Reader, io.Writer, and io.Closer into small pipelines.',
      'Use io.Copy, bufio.Scanner, and limited readers without buffering everything.',
      'Handle partial reads, EOF, and close errors deliberately.'
    ],
    body: [
      p('`io.Reader` is one method: `Read(p []byte) (n int, err error)`. It fills up to len(p) bytes and reports how many it wrote. A short read is normal; the caller must loop or use a helper such as `io.ReadAll`, `io.Copy`, or `bufio.Scanner`. `io.Writer` is the mirror: it consumes p and reports how many bytes it accepted. `io.Closer` releases a resource. These three interfaces compose because they are tiny. A function that accepts `io.Reader` can read from a file, a network connection, a string, or a test fixture without knowing which.' ),
      p('Prefer streaming to buffering. `io.Copy(dst, src)` moves data in chunks without loading the whole source; `io.ReadAll` is convenient but allocates the entire input. For line-oriented text, `bufio.Scanner` provides a `Scan`/`Text` loop with a maximum token size (64 KiB by default). For larger lines, use `bufio.Reader.ReadString` or a custom split function. Always check `scanner.Err()` after the loop: a scan can stop because of an I/O error, not only because the input ended.' ),
      go(String.raw`package main

import (
    "fmt"
    "io"
    "strings"
)

func main() {
    source := strings.NewReader("go deep")
    var target strings.Builder
    n, err := io.Copy(&target, source)
    fmt.Println(n, err)
    fmt.Println(target.String())
}`, 'io.Copy moves bytes in chunks and returns the count. strings.Builder is a Writer, so the same helper works for files and network connections.'),
      p('An `io.Reader` may return data and an error in the same call. Process the data before handling the error. `io.EOF` signals the end of input; it is not a failure in most contexts. A reader that returns `0, nil` repeatedly can spin a naive loop, so use the standard helpers or handle it explicitly. A writer may accept fewer bytes than requested; `io.Copy` and `bufio.Writer` handle that, but a custom loop must check n and err. Ignoring these details produces truncated files and mysterious protocol bugs.' ),
      go(String.raw`package main

import (
    "bufio"
    "fmt"
    "strings"
)

func main() {
    scanner := bufio.NewScanner(strings.NewReader("alpha\nbeta\n"))
    count := 0
    for scanner.Scan() {
        count++
        fmt.Println(scanner.Text())
    }
    if err := scanner.Err(); err != nil {
        fmt.Println("error:", err)
    }
    fmt.Println("lines:", count)
}`, 'Scan advances line by line. The final empty line is not returned; Err is checked after the loop.'),
      p('Close what you open, and decide what to do with the close error. For a read-only file, a close error is often ignorable; for a writable file, a close error can mean buffered data was not flushed, which is a real failure. The pattern is `defer func(){ if err := f.Close(); err != nil && resultErr == nil { resultErr = err } }()` in a function with a named error result, or an explicit close after the final write. Do not defer a close inside a long loop; wrap the per-iteration work in a function so the resource is released promptly.' ),
      p('Layering is the design tool. A file is a Reader; a gzip reader wraps another Reader; a bufio.Scanner wraps a Reader; a JSON decoder wraps a Reader. Each layer adds one behavior and can be tested independently. A function that takes a Reader and a Writer is easy to test with strings and bytes. A function that takes a filename is harder to test and couples the logic to the filesystem. Push file opening to the outermost layer and keep the core streaming logic pure.' ),
      p('The io package is a toolbox of small adapters. `io.ReadFull` insists on filling the buffer and reports `ErrUnexpectedEOF` when the stream ends early, which is exactly right for a fixed header. `io.LimitReader` caps how many bytes a decoder may consume, protecting memory and protocol framing. `io.MultiReader` concatenates streams, `io.TeeReader` copies what it reads into a second writer, and `io.NewSectionReader` exposes a bounded window over a larger ReaderAt. Learn the adapter that expresses the contract instead of writing another manual loop.' ),
      go(String.raw`package main

import (
    "errors"
    "fmt"
    "io"
    "strings"
)

func main() {
    buffer := make([]byte, 4)
    n, err := io.ReadFull(strings.NewReader("go"), buffer)
    fmt.Println(n, err)
    fmt.Println(errors.Is(err, io.ErrUnexpectedEOF))
}`, 'ReadFull fills the request or explains why it cannot. A short stream is an unexpected EOF, not a successful read of two bytes.'),
      go(String.raw`package main

import (
    "fmt"
    "io"
    "strings"
)

func main() {
    var copyOfStream strings.Builder
    reader := io.TeeReader(strings.NewReader("payload"), &copyOfStream)
    data, _ := io.ReadAll(reader)
    fmt.Println(string(data))
    fmt.Println(copyOfStream.String())
}`, 'TeeReader observes bytes as the consumer reads them. It is useful for checksums, logging, and debugging without a second read of the source.'),
      p('A buffered writer changes when errors appear. `bufio.Writer` holds bytes in memory and flushes them in chunks; a write may succeed into the buffer even though the underlying file later rejects the flush. Always call Flush and check its error before declaring success, especially before closing a writable file. A deferred Close without a Flush can lose the final buffer. The same reasoning applies to gzip.Writer and other layered writers: close the outer layer first, propagate its error, and only then close the resource beneath it.' ),
      quiz('Which helper should read a fixed-size protocol header and reject a short stream?', ['io.ReadAll', 'io.ReadFull', 'bufio.Scanner', 'fmt.Fscan'], 1, 'ReadFull fills the buffer or returns an error, including ErrUnexpectedEOF for a short stream.'),
      broken(String.raw`package main

import (
    "fmt"
    "io"
    "os"
)

func main() {
    n, err := io.Copy(os.Stdout, "not a reader")
    fmt.Println(n, err)
}`, 'compile error: cannot use "not a reader" (untyped string constant) as io.Reader value. Wrap it in strings.NewReader for an in-memory source.'),
      note('Scanner has a token limit', 'The default maximum token size for bufio.Scanner is 64 KiB. A long JSON line or a minified file can exceed it, and Scan returns false with ErrTooLong. Increase the buffer with Scanner.Buffer before scanning, or use bufio.Reader.ReadString for delimiters without a fixed token limit. Do not silently ignore scanner.Err(); the limit failure is exactly the kind of bug that only appears on production data.', 'warn'),
      quiz('What does a short read mean?', ['The input is corrupt', 'Fewer bytes than the buffer were available; the caller should continue', 'The reader is closed', 'The writer failed'], 1, 'A Reader may return fewer bytes than requested; helpers loop until EOF or an error.'),
      quiz('Why check scanner.Err after the loop?', ['Scan always returns nil', 'The loop can stop on an I/O error, not just EOF', 'It resets the scanner', 'It closes the file'], 1, 'Scan returns false at EOF or on error; Err distinguishes the two.'),
      quiz('When is io.ReadAll a poor choice?', ['For small configuration files', 'For untrusted or very large streams', 'For strings', 'For tests'], 1, 'ReadAll buffers the entire input; a large or unbounded stream can exhaust memory.'),
      lab(
        'Deep Lab · Count copied bytes',
        'Copy `"gopher"` from a strings.Reader to io.Discard and print the byte count.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Copy '\"gopher\"' from a strings.Reader to io.Discard and print the byte count.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '6',
        ['Use strings.NewReader("gopher").', 'io.Copy returns the number of bytes written.'],
        'package main\n\nimport (\n    "fmt"\n    "io"\n    "strings"\n)\n\nfunc main() {\n    n, _ := io.Copy(io.Discard, strings.NewReader("gopher"))\n    fmt.Println(n)\n}',
        'io.Discard accepts and discards bytes. Copy still reports the count, so it is useful for measuring a stream without storing it.'
      )
    ],
    underHood: 'A Reader is an interface value with a dynamic type; each Read call dispatches to the concrete implementation. `io.Copy` uses a 32 KiB buffer by default and checks for WriterTo/ReaderFrom optimizations. bufio.Scanner allocates a token buffer and grows it up to the configured maximum. Files, pipes, and sockets are file descriptors on Unix and handles on Windows; the runtime integrates them with the network poller where possible. EOF is a sentinel error compared with `==`, not a message.',
    compare: 'Java uses InputStream/OutputStream hierarchies with checked exceptions; Python uses file-like objects with read/write; Rust uses the Read/Write traits and explicit error handling. Go’s interfaces are tiny and structural, so any type with a Read method can be a source. The cost is that callers must handle short reads and errors explicitly.',
    retrieval: {
      prompt: 'You need to parse a 2 GB JSON-lines file without loading it into memory. Describe the layers you would compose and where errors are checked.',
      answer: 'Open the file, wrap it in a bufio.Scanner (or bufio.Reader for very long lines), and decode each line with json.Unmarshal or a json.Decoder. Check scanner.Err after the loop, check each decode error with the line number, and close the file with a deferred close that reports a close error. The layers are file -> buffered line reader -> per-line decoder; memory stays bounded by one line plus the decoded value.',
      hint: 'Stream line by line; never ReadAll the whole file.'
    },
    drill: [
      'Copy a string through io.Copy into a strings.Builder.',
      'Scan three lines and check Scanner.Err.',
      'Set a scanner buffer larger than 64 KiB and read a long line.',
      'Wrap a reader in a limited reader and observe EOF at the limit.'
    ],
    agenda: [
      'Minutes 0–20: run the io.Copy example and trace the chunking.',
      'Minutes 20–45: build a line scanner and handle an overlong token.',
      'Minutes 45–70: compose gzip or JSON around a Reader in a toy pipeline.',
      'Minutes 70–95: solve line-count and test an empty stream and no trailing newline.',
      'Minutes 95–120: answer the retrieval prompt and design a streaming import path.'
    ],
    book: 'chapter 7.6 and the io, bufio, and os package documentation',
    checkpoint: checkpoint(
      'Read `"go"` with a strings.Reader into a 2-byte buffer and print what was read.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Read '\"go\"' with a strings.Reader into a 2-byte buffer and print what was read.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '2 go',
      ['Read fills the buffer.', 'Print the count and the used prefix.'],
      'package main\n\nimport (\n    "fmt"\n    "strings"\n)\n\nfunc main() {\n    reader := strings.NewReader("go")\n    buffer := make([]byte, 2)\n    n, _ := reader.Read(buffer)\n    fmt.Println(n, string(buffer[:n]))\n}'
    ),
    problem: 'god-line-count'
  }),

  seminar({
    id: 'god-26-http',
    number: 26,
    title: 'HTTP is a boundary you can test',
    summary: 'Build handlers around explicit dependencies, test them with httptest, and treat requests, responses, and timeouts as contracts.',
    tags: ['HTTP', 'Handlers', 'httptest', 'Timeouts'],
    objectives: [
      'Write an http.Handler with explicit dependencies and status codes.',
      'Test handlers with httptest without opening a real port.',
      'Set client and server timeouts and handle request cancellation.'
    ],
    body: [
      p('An HTTP handler is a function from a request to a response. `http.HandlerFunc` adapts a function; `http.ServeMux` routes by path. Keep the handler thin: decode and validate input, call a service, map the result to a status and body, and log at the boundary. The service should not know about `http.ResponseWriter`. This separation makes the service testable and lets the same logic serve a CLI or a queue consumer. A handler that queries a database directly couples transport, policy, and storage in one function.' ),
      p('`httptest.NewRecorder` captures a response without a network. Call the handler with a request built by `httptest.NewRequest`, then assert the status code, content type, and body. This is a unit test of the HTTP contract. `httptest.NewServer` starts a real local server for client tests. Use the recorder for handlers and the server for client behavior, redirects, and middleware. Both are fast enough for the normal test loop; neither replaces a production-like integration test for TLS, proxies, or real databases.' ),
      go(String.raw`package main

import (
    "fmt"
    "net/http"
    "net/http/httptest"
)

func hello(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "text/plain")
    fmt.Fprintln(w, "hello")
}

func main() {
    request := httptest.NewRequest(http.MethodGet, "/hello", nil)
    recorder := httptest.NewRecorder()
    hello(recorder, request)
    fmt.Println(recorder.Code)
    fmt.Print(recorder.Body.String())
}`, 'The recorder captures the status and body exactly as a client would see them, without opening a port.'),
      p('Status codes are part of the contract. 200 for success, 201 for created, 204 for no content, 400 for malformed input, 401 for unauthenticated, 403 for unauthorized, 404 for missing, 409 for conflict, 422 for semantically invalid, 429 for rate limiting, and 500 for an unexpected server failure. Do not return 200 with an error string in the body; clients and proxies rely on status. Do not leak internal error text to clients. Set `Content-Type` explicitly, and write the status before the body. Once the body is written, the status cannot be changed.' ),
      go(String.raw`package main

import (
    "fmt"
    "io"
    "net/http"
    "net/http/httptest"
)

func main() {
    server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        fmt.Fprint(w, "pong")
    }))
    defer server.Close()

    response, err := server.Client().Get(server.URL)
    if err != nil {
        panic(err)
    }
    defer response.Body.Close()
    body, _ := io.ReadAll(response.Body)
    fmt.Println(response.StatusCode, string(body))
}`, 'httptest.NewServer gives the client a real URL and a real transport. Close the server and the response body.'),
      p('Timeouts are not optional. An `http.Server` with no read/write/idle timeouts can be held open by a slow client. Set `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, and `IdleTimeout` from the service’s latency budget. An `http.Client` with no timeout can hang forever; use a context deadline per request and a client timeout as a backstop. A timeout is a policy, and different endpoints may need different policies. Record the budget and test the cancellation path.' ),
      p('Middleware composes behavior around a handler: logging, recovery, authentication, request IDs, rate limiting. The shape is `func(next http.Handler) http.Handler`. Keep middleware order explicit, because it determines what sees what. A recovery middleware should log the stack and return 500; an auth middleware should reject before the handler runs; a request-ID middleware should put the ID in the context and response header. Middleware is not a place to hide business logic; it is a place for cross-cutting transport concerns.' ),
      broken(String.raw`package main

import (
    "fmt"
    "net/http"
)

func main() {
    http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
        w.Write("hello")
    })
}`, 'compile error: cannot use "hello" (untyped string constant) as []byte value in argument to w.Write. ResponseWriter.Write takes bytes; use fmt.Fprint for a string body.'),
      note('Never trust the request body size', 'Use `http.MaxBytesReader` or an `io.LimitReader` before decoding a request body. JSON decoding into a struct still allocates based on the input, and an unbounded body can exhaust memory. Set a limit appropriate to the endpoint, return 413 when it is exceeded, and close the body. The same rule applies to multipart forms and file uploads; a length header is a hint, not a guarantee.', 'warn'),
      quiz('What does httptest.NewRecorder capture?', ['A real network connection', 'The status, headers, and body written by a handler', 'Only the request', 'The server logs'], 1, 'The recorder implements ResponseWriter and records the response for assertions without a port.'),
      quiz('Which status is appropriate for malformed JSON?', ['200', '400', '404', '500'], 1, 'Malformed client input is a bad request. 500 is for unexpected server failures.'),
      quiz('Why set http.Server timeouts?', ['To make handlers faster', 'To bound slow or idle clients and protect resources', 'To enable TLS', 'To route requests'], 1, 'Timeouts prevent a client from holding connections and goroutines indefinitely.'),
      lab(
        'Deep Lab · A 201 handler',
        'Write a handler that sets status 201 and body `created`; call it with httptest and print the status and body.',
        'package main\n\nimport (\n    "fmt"\n    "net/http"\n    "net/http/httptest"\n)\n\nfunc create(w http.ResponseWriter, r *http.Request) {\n    // Status 201 and body "created".\n}\n\nfunc main() {\n    recorder := httptest.NewRecorder()\n    create(recorder, httptest.NewRequest(http.MethodPost, "/items", nil))\n    fmt.Println(recorder.Code)\n    fmt.Print(recorder.Body.String())\n}',
        '201\ncreated',
        ['Call w.WriteHeader(http.StatusCreated) before writing.', 'Use fmt.Fprint for the body.'],
        'package main\n\nimport (\n    "fmt"\n    "net/http"\n    "net/http/httptest"\n)\n\nfunc create(w http.ResponseWriter, r *http.Request) {\n    w.WriteHeader(http.StatusCreated)\n    fmt.Fprint(w, "created")\n}\n\nfunc main() {\n    recorder := httptest.NewRecorder()\n    create(recorder, httptest.NewRequest(http.MethodPost, "/items", nil))\n    fmt.Println(recorder.Code)\n    fmt.Print(recorder.Body.String())\n}',
        'The status is written before the body. NewRecorder shows the exact contract a client would receive.'
      )
    ],
    underHood: 'net/http parses requests into a Request with a body reader, headers, and a context. The server runs each connection in a goroutine and each request in the same goroutine by default. ResponseWriter buffers headers until the first body write or WriteHeader; after that, the status is fixed. The client reuses connections through a Transport with its own connection pool and timeouts. httptest.NewServer uses a real listener on the loopback interface and a real client.',
    compare: 'Express and Flask use middleware chains and mutable request/response objects; Axum and Actix use typed extractors and responses; Go uses the small Handler interface and explicit ResponseWriter. Go’s standard library is production-capable, but it leaves routing, validation, and serialization patterns to you. The explicitness makes the HTTP boundary easy to test and hard to hide.',
    retrieval: {
      prompt: 'A handler writes an error message and then calls WriteHeader(500). What does the client see, and how do you fix the code?',
      answer: 'The first write sends an implicit 200 status, so the later WriteHeader(500) is ignored and the client sees 200 with the error body. Write the status before any body bytes, or buffer the body and write it after deciding the status. The fix is to validate and choose the status first, then call WriteHeader, then write the body.',
      hint: 'The first body write commits the status line.'
    },
    drill: [
      'Test a handler with httptest.NewRecorder and assert status, content type, and body.',
      'Start an httptest server and call it with a client.',
      'Add a middleware that sets a request ID header.',
      'Set server timeouts and a client context deadline.'
    ],
    agenda: [
      'Minutes 0–20: run the recorder example and inspect the response fields.',
      'Minutes 20–45: build a JSON handler with validation and correct status codes.',
      'Minutes 45–70: test a client against httptest.NewServer and close resources.',
      'Minutes 70–95: solve status-class and map categories to codes.',
      'Minutes 95–120: answer the retrieval prompt and add one timeout to a server config.'
    ],
    book: 'chapter 1.7 and the net/http documentation; read “Writing Web Applications”',
    checkpoint: checkpoint(
      'Return status 204 with no body from a handler and print the recorder code.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Return status 204 with no body from a handler and print the recorder code.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '204',
      ['Use http.StatusNoContent.', 'No body is written.'],
      'package main\n\nimport (\n    "fmt"\n    "net/http"\n    "net/http/httptest"\n)\n\nfunc noContent(w http.ResponseWriter, r *http.Request) {\n    w.WriteHeader(http.StatusNoContent)\n}\n\nfunc main() {\n    recorder := httptest.NewRecorder()\n    noContent(recorder, httptest.NewRequest(http.MethodDelete, "/items/1", nil))\n    fmt.Println(recorder.Code)\n}'
    ),
    problem: 'god-status-class'
  }),

  seminar({
    id: 'god-27-sql',
    number: 27,
    title: 'SQL, scanning, and the shape of a transaction',
    summary: 'Use database/sql with context, bound parameters, explicit nulls, and transactions whose boundaries match the business invariant.',
    tags: ['SQL', 'database/sql', 'Transactions', 'Nulls'],
    objectives: [
      'Write parameterized queries and explain why string interpolation is unsafe.',
      'Scan rows into domain values, including NULL and numeric types.',
      'Choose transaction boundaries from the invariant, not the call stack.'
    ],
    body: [
      p('`database/sql` is a generic interface over drivers. `sql.Open` returns a pool, not a single connection; it does not connect until the first query. Use `db.QueryContext`, `ExecContext`, and `QueryRowContext` so cancellation and deadlines propagate. Always pass arguments separately from the SQL text: `WHERE id = ?` with `id` as an argument. The driver escapes the value. String concatenation is SQL injection, even when the value “looks numeric.” A placeholder is a value, not a table or column identifier; those must be chosen from an allowlist.' ),
      p('`Query` returns rows that must be closed. `QueryRow` returns at most one row and defers the error to `Scan`. Always check `rows.Err()` after the loop; a network failure can occur mid-iteration. `Scan` converts driver values into Go types, but NULL needs a nullable target: `sql.NullString`, `sql.NullInt64`, `sql.NullTime`, or a pointer. Scanning NULL into a plain string returns an error. Choose the representation based on whether absence is meaningful in the domain.' ),
      go(String.raw`package main

import "fmt"

func userQuery(id int) (string, []any) {
    return "SELECT id, name FROM users WHERE id = ?", []any{id}
}

func main() {
    query, args := userQuery(7)
    fmt.Println(query)
    fmt.Println(args[0])
}`, 'The value is passed separately. The driver sends it as data, not as SQL syntax.'),
      p('A transaction groups statements that must succeed or fail together. `BeginTx` with a context, `defer rollback` (ignored after commit), and commit explicitly. The boundary should match the invariant: transferring money debits and credits in one transaction; creating a user and sending a welcome email should not hold a transaction open across the email. Keep transactions short to reduce lock contention, and never do network I/O inside one unless the design truly requires it.' ),
      go(String.raw`package main

import (
    "database/sql"
    "fmt"
)

func scanName(rows *sql.Rows) (string, error) {
    var name sql.NullString
    if err := rows.Scan(&name); err != nil {
        return "", err
    }
    if !name.Valid {
        return "anonymous", nil
    }
    return name.String, nil
}

func main() {
    fmt.Println("scan with sql.NullString")
    fmt.Println(scanName != nil)
}`, 'A nullable column needs a nullable target. The domain can then decide whether NULL means “anonymous,” “unknown,” or an error.'),
      p('Connection pools have limits. `SetMaxOpenConns`, `SetMaxIdleConns`, and `SetConnMaxLifetime` are part of the production contract. Too many open connections can overwhelm a database; too few can queue requests. A long-lived transaction holds a connection and can starve the pool. Context cancellation should release the query, but the driver and database must cooperate. Monitor pool wait time and query latency, not just error rates. A connection leak looks like a latency problem before it looks like a failure.' ),
      p('Keep SQL close to the repository that owns it. The service should depend on a small interface, not on `*sql.DB`, so tests can use a fake and the storage layer can change. A repository method should accept a context and return domain values or domain errors. Do not leak `sql.ErrNoRows` through the entire application; translate it to `ErrNotFound` at the repository boundary. Do not return `*sql.Rows` to the service; that couples the caller to the driver and makes cleanup easy to miss.' ),
      p('Isolation is a business decision. Read committed is the common default; repeatable read and serializable reduce anomalies but increase contention and retries. `sql.TxOptions` can request an isolation level and mark a transaction read-only. A read-only transaction is a useful safety rail for reporting paths, and a serializable transaction must be prepared to fail with a serialization error, so the repository needs a bounded retry policy. Do not hide that policy inside a random loop with no backoff; name the retryable errors, cap attempts, and let the request context stop the retries.' ),
      go(String.raw`package main

import (
    "context"
    "database/sql"
    "fmt"
)

func inTx(ctx context.Context, db *sql.DB, work func(*sql.Tx) error) error {
    tx, err := db.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelSerializable})
    if err != nil {
        return err
    }
    defer tx.Rollback()
    if err := work(tx); err != nil {
        return err
    }
    return tx.Commit()
}

func main() {
    fmt.Println(inTx != nil)
    var tx *sql.Tx
    fmt.Println(tx == nil)
}`, 'The helper owns begin, rollback, and commit so every caller gets the same cleanup. The deferred rollback is a no-op after a successful commit.'),
      p('Optimistic concurrency is often a better fit than a long lock. Add a version column, read it with the row, and update with `WHERE id = ? AND version = ?` while setting `version = version + 1`. Check `RowsAffected`; zero means another writer won the race, which is a conflict rather than a silent overwrite. This turns a lost update into a detectable domain event. For high-contention rows, pessimistic locking may be simpler, but it must be bounded by the same context deadline and transaction discipline.' ),
      go(String.raw`package main

import "fmt"

func updateUser() (string, []any) {
    return "UPDATE users SET name = ?, version = version + 1 WHERE id = ? AND version = ?", []any{"ada", 7, 3}
}

func main() {
    query, args := updateUser()
    fmt.Println(query)
    fmt.Println(args...)
}`, 'The version predicate makes the update conditional. A zero row count is a conflict the caller can retry against fresh state, not a successful overwrite.'),
      p('Query shape matters as much as query text. An index on the predicate and sort columns can turn a table scan into a range scan; a function around a column usually prevents index use. Avoid N+1 queries by joining or batching, and paginate with a stable key rather than a large OFFSET. Read the query plan for the slow paths you actually measured, not every query in the codebase. A repository that is correct but unindexed is still a production incident waiting for traffic.' ),
      note('Transactions and context', 'The context passed to BeginTx controls the transaction. If it is canceled, the driver should roll back and release the connection. A transaction that outlives the request holds locks and a pooled connection for work nobody will read. Put the transaction inside the request lifetime, keep external calls outside it, and let the caller cancel.', 'warn'),
      quiz('What does a zero RowsAffected from a versioned UPDATE usually mean?', ['The database is down', 'Another writer changed the row or it no longer matches', 'The query returned too many rows', 'The transaction committed twice'], 1, 'The version predicate no longer matches, so the caller has a conflict to resolve rather than a silent overwrite.'),
      broken(String.raw`package main

import "fmt"

func main() {
    query := "SELECT * FROM users WHERE id = " + 7
    fmt.Println(query)
}`, 'compile error: invalid operation: "SELECT * FROM users WHERE id = " + 7 (mismatched types string and untyped int). Even if you convert the number, concatenation is the wrong pattern: use a placeholder and an argument.'),
      note('Placeholders are driver-specific', 'Most drivers use `?`, PostgreSQL uses `$1`, and some use named parameters. The database/sql API does not normalize them. Write queries for the driver you use, and keep the placeholder style consistent within a repository. Never build a placeholder list by concatenating untrusted text; generate the right number of placeholders for the argument count and pass the values separately.', 'warn'),
      quiz('Why are bound parameters safer than string concatenation?', ['They are faster to type', 'The driver sends values as data, not SQL syntax', 'They avoid transactions', 'They remove the need for a context'], 1, 'Parameter binding separates code from data, preventing injection and handling quoting.'),
      quiz('What should you scan a nullable column into?', ['A plain string', 'A sql.NullString or pointer', 'An int', 'A bool'], 1, 'NULL needs a nullable target; a plain string cannot represent absence.'),
      quiz('When should a transaction end?', ['After all network calls', 'At the boundary of the invariant it protects', 'Only at process shutdown', 'Before validating input'], 1, 'The transaction should cover exactly the writes that must be atomic, and no long external waits.'),
      lab(
        'Deep Lab · Build a placeholder',
        'Print `SELECT name FROM users WHERE id = ?` and the argument 7.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Print 'SELECT name FROM users WHERE id = ?' and the argument 7.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'SELECT name FROM users WHERE id = ?\n7',
        ['Use fmt.Println twice.', 'Do not interpolate 7 into the SQL string.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("SELECT name FROM users WHERE id = ?")\n    fmt.Println(7)\n}',
        'The query text and the value travel separately. The driver binds the value, so quoting and injection are handled at the protocol boundary.'
      )
    ],
    underHood: 'database/sql maintains a pool of driver connections. Each query checks out a connection, prepares or reuses a statement, executes, and returns the connection. Rows hold a connection until closed, which is why failing to close rows starves the pool. Context cancellation is passed to the driver; not every driver honors it immediately. Transactions pin a connection. Prepared statements can be cached per connection; the driver decides.',
    compare: 'ORM frameworks in Rails and Django hide SQL behind models and migrations; Java’s JDBC is a lower-level standard with explicit connections and result sets; Rust’s sqlx checks queries at compile time. Go’s database/sql is deliberately generic and explicit. It gives you a pool and parameter binding, but leaves query construction, scanning, and transaction policy to your repository layer.',
    retrieval: {
      prompt: 'A query returns rows and the loop stops early on a business condition. What must happen to the rows, and what happens if it does not?',
      answer: 'The rows must be closed, usually with `defer rows.Close()` immediately after the query. Closing releases the underlying connection back to the pool. If rows are not closed, the connection remains checked out; after enough leaks the pool is exhausted and every query blocks. Also check rows.Err after the loop to distinguish a clean stop from an iteration error.',
      hint: 'Rows hold a pooled connection until closed.'
    },
    drill: [
      'Write a parameterized query and print only the query and args.',
      'Scan a nullable string into sql.NullString and handle both cases.',
      'Outline a transaction that transfers value between two rows.',
      'List three pool settings and the failure each prevents.'
    ],
    agenda: [
      'Minutes 0–20: run the query/args example and explain binding.',
      'Minutes 20–45: design a repository interface with context and domain errors.',
      'Minutes 45–70: write transaction boundaries for a transfer and a signup.',
      'Minutes 70–95: solve sql-placeholders and test zero, one, and many arguments.',
      'Minutes 95–120: answer the retrieval prompt and audit one query for string interpolation.'
    ],
    book: 'chapter 10 and the database/sql documentation; the Book has no SQL chapter, so read the package docs alongside it',
    checkpoint: checkpoint(
      'Print a parameterized query and its single argument on separate lines.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Print a parameterized query and its single argument on separate lines.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'SELECT 1 WHERE 1 = ?\n1',
      ['Keep the placeholder in the SQL text.', 'Print the value separately.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("SELECT 1 WHERE 1 = ?")\n    fmt.Println(1)\n}'
    ),
    problem: 'god-sql-placeholders'
  }),

  seminar({
    id: 'god-28-cli',
    number: 28,
    title: 'Command-line tools with a contract',
    summary: 'Parse flags with a FlagSet, separate parsing from execution, return exit codes, and make output usable by both humans and scripts.',
    tags: ['CLI', 'Flags', 'Exit codes', 'Usage'],
    objectives: [
      'Build a testable command with flag.FlagSet and a run function.',
      'Choose exit codes and output streams from the caller’s needs.',
      'Validate arguments before doing side effects.'
    ],
    body: [
      p('A command-line tool has a small, unforgiving API: its flags, arguments, exit codes, stdin, stdout, and stderr. `flag.NewFlagSet` lets you define a command without touching the global flag set, so tests can parse their own arguments in parallel. Parse, validate, and only then execute. A `main` function should be a thin wrapper: call `run(args, stdin, stdout, stderr)`, map an error to an exit code, and return. That makes the command testable without spawning a process.' ),
      p('Exit code 0 means success. A nonzero code means failure, but the exact number is a contract with scripts. A common convention is 1 for a general failure and 2 for a usage error. Do not print an error and exit 0; automation will treat the failure as success. Write errors to stderr and normal output to stdout, so a caller can pipe stdout without capturing diagnostics. A `--help` flag should print usage to stdout and exit 0; a malformed invocation should print usage to stderr and exit 2.' ),
      go(String.raw`package main

import (
    "flag"
    "fmt"
    "io"
)

func run(args []string, out io.Writer) error {
    flags := flag.NewFlagSet("greet", flag.ContinueOnError)
    name := flags.String("name", "world", "name to greet")
    if err := flags.Parse(args); err != nil {
        return err
    }
    fmt.Fprintf(out, "hello, %s\n", *name)
    return nil
}

func main() {
    if err := run([]string{"-name=go"}, io.Discard); err != nil {
        panic(err)
    }
}`, 'The FlagSet is local to the command. run accepts its arguments and output, so a test can call it directly.'),
      p('Flags are strings, numbers, booleans, durations, and custom values. A boolean flag can be written `-verbose` or `-verbose=true`; a string flag needs `-name=value` or `-name value`. Positional arguments come after flags and are available from `flags.Args()`. Validate the count, reject unknown positional arguments, and check ranges before opening files or calling a network. A flag package parse error is a usage error, not a runtime error; map it to exit code 2 and show usage.' ),
      go(String.raw`package main

import (
    "fmt"
    "strconv"
)

func parseCount(text string) (int, error) {
    n, err := strconv.Atoi(text)
    if err != nil {
        return 0, fmt.Errorf("count must be an integer: %w", err)
    }
    if n < 1 {
        return 0, fmt.Errorf("count must be positive")
    }
    return n, nil
}

func main() {
    n, err := parseCount("3")
    fmt.Println(n, err)
    _, err = parseCount("zero")
    fmt.Println(err != nil)
}`, 'Parsing and validation are separate from execution. The error carries context and the original cause.'),
      p('Output has two audiences. Human output can be colorful and explanatory; machine output should be stable, documented, and optionally JSON. A `--json` flag is a common compromise, but do not switch formats based on whether stdout is a TTY without documenting it. A pipeline needs predictable bytes. Progress indicators belong on stderr so they do not corrupt piped data. A command that writes a file should print the path or a machine-readable result, not just “done.”' ),
      p('Configuration precedence should be explicit: flags override environment variables, which override config files, which override defaults. Document the order and test it. Do not read environment variables deep inside a library; pass configuration values from main. For secrets, prefer stdin or a secret manager over a command-line flag, because process arguments are visible to other users on many systems. A CLI is an interface; treat its compatibility with the same care as an HTTP API.' ),
      runtimeTrap(String.raw`package main

import "flag"

func main() {
    flag.String("name", "go", "first registration")
    flag.String("name", "rust", "second registration")
}`, 'runtime panic: flag redefined: name. A FlagSet owns one definition per name; reusing a name in the same set panics at registration, before parsing.'),
      note('Test run, not main', 'A `run(args []string, stdout, stderr io.Writer) error` function can be tested for flags, validation, output, and errors without a subprocess. `main` should only wire `os.Args`, `os.Stdin`, `os.Stdout`, `os.Stderr`, and `os.Exit`. This separation also makes the command usable as a library entry point and keeps global state out of the tests. If the command needs a context, pass it into run rather than creating it inside.', 'note'),
      quiz('Where should errors be written?', ['stdout', 'stderr', 'A log file only', 'The exit code only'], 1, 'stderr keeps diagnostics separate from machine-readable output on stdout.'),
      quiz('What should a usage error exit with?', ['0', '1 or 2, consistently documented', '255', 'The process should hang'], 1, 'A nonzero exit code signals failure; 2 is a common convention for usage errors.'),
      quiz('Why use flag.NewFlagSet instead of the global flag set?', ['It parses faster', 'It isolates a command’s flags for testing and reuse', 'It supports more types', 'It avoids validation'], 1, 'A local FlagSet avoids global state and lets tests parse their own arguments.'),
      lab(
        'Deep Lab · Parse a count',
        'Use a FlagSet to parse `-count=3`, print the value, and print `ok` if parsing succeeds.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Use a FlagSet to parse '-count=3', print the value, and print 'ok' if parsing succeeds.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '3\nok',
        ['Call flags.Parse([]string{"-count=3"}).', 'Print *count and ok when the error is nil.'],
        'package main\n\nimport (\n    "flag"\n    "fmt"\n)\n\nfunc main() {\n    flags := flag.NewFlagSet("count", flag.ContinueOnError)\n    count := flags.Int("count", 1, "number of items")\n    if err := flags.Parse([]string{"-count=3"}); err != nil {\n        panic(err)\n    }\n    fmt.Println(*count)\n    fmt.Println("ok")\n}',
        'The FlagSet owns its definitions and parse state. The pointer returned by Int is valid after Parse, and the error tells you whether the invocation was well formed.'
      )
    ],
    underHood: 'flag parses arguments left to right until the first non-flag argument or `--`. It supports `-flag`, `--flag`, and `-flag=value`; boolean flags do not consume the next argument. A FlagSet can write usage to a chosen writer and return `flag.ErrHelp` for -h. `os.Exit` skips deferred functions, so do cleanup before exiting or return an error to main and exit there. Shells see only the exit status and the byte streams, not your intent.',
    compare: 'Python’s argparse, Rust’s clap, and Node’s commander offer richer help, subcommands, and completion. Go’s flag package is small and standard, with subcommands built by composing FlagSets. The trade-off is less free polish for a predictable, dependency-free core. Many production CLIs add a library for help and completion while keeping parsing explicit.',
    retrieval: {
      prompt: 'A script runs your CLI and checks `$?`. The command prints “invalid input” but exits 0. Explain the bug and the correct structure.',
      answer: 'Exit 0 tells the shell the command succeeded, so the script continues and may use invalid output. The command should write the diagnostic to stderr, return a non-zero exit code (1 for runtime failure, 2 for usage), and keep main as the only place that calls os.Exit. A run function should return an error; main maps it to the exit code after cleanup.',
      hint: 'The shell sees the status, not the message.'
    },
    drill: [
      'Write a run function with one string flag and one positional argument.',
      'Return a usage error for an unknown flag and map it to exit code 2.',
      'Add a --json flag and keep progress messages on stderr.',
      'Test run with a bytes.Buffer for stdout and stderr.'
    ],
    agenda: [
      'Minutes 0–20: run the greet command and inspect the flag parsing.',
      'Minutes 20–45: add validation and separate parsing from execution.',
      'Minutes 45–70: design exit codes and stdout/stderr policy.',
      'Minutes 70–95: solve flag-value and test defaults, explicit values, and bad input.',
      'Minutes 95–120: answer the retrieval prompt and refactor main into run.'
    ],
    book: 'chapter 1.2 and the flag package documentation',
    checkpoint: checkpoint(
      'Parse `-name=go` with a FlagSet and print the value.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Parse '-name=go' with a FlagSet and print the value.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'go',
      ['Define the flag before parsing.', 'Dereference the returned pointer after Parse.'],
      'package main\n\nimport (\n    "flag"\n    "fmt"\n)\n\nfunc main() {\n    flags := flag.NewFlagSet("hello", flag.ContinueOnError)\n    name := flags.String("name", "world", "name")\n    _ = flags.Parse([]string{"-name=go"})\n    fmt.Println(*name)\n}'
    ),
    problem: 'god-flag-value'
  }),

  seminar({
    id: 'god-29-observability',
    number: 29,
    title: 'Logs, metrics, and traces that answer questions',
    summary: 'Emit structured logs with stable fields, measure the four golden signals, and propagate trace context across boundaries.',
    tags: ['Observability', 'slog', 'Metrics', 'Tracing'],
    objectives: [
      'Emit structured logs with stable keys and no secrets.',
      'Choose metrics that reveal latency, traffic, errors, and saturation.',
      'Propagate request and trace identifiers through context and logs.'
    ],
    body: [
      p('Observability is the ability to answer new questions about a running system without shipping new code. Logs record discrete events; metrics aggregate numbers over time; traces follow one request across services. They are complementary. A log without a request ID is hard to correlate; a metric without labels cannot explain which endpoint regressed; a trace without spans cannot show where time went. Start with the questions you need to answer: “Is it slow?”, “For whom?”, “Which dependency?”, “Since when?” Then choose the signal.' ),
      p('Structured logging emits key-value pairs, not a sentence to be parsed later. `log/slog` provides levels, attributes, groups, and handlers. Use stable keys such as `request_id`, `user_id`, `route`, `status`, `duration_ms`, and `error`. Keep the message short and put details in attributes. Do not log secrets, tokens, passwords, full request bodies, or personal data. Log at boundaries, not at every function entry. A log line should be useful to an operator under pressure, not a transcript of the call stack.' ),
      go(String.raw`package main

import (
    "bytes"
    "log/slog"
    "os"
    "strings"
)

func main() {
    var buffer bytes.Buffer
    handler := slog.NewTextHandler(&buffer, &slog.HandlerOptions{
        ReplaceAttr: func(groups []string, attr slog.Attr) slog.Attr {
            if attr.Key == slog.TimeKey {
                return slog.Attr{}
            }
            return attr
        },
    })
    logger := slog.New(handler)
    logger.Info("request", "route", "/users", "status", 200, "request_id", "r-7")
    os.Stdout.WriteString(strings.TrimSpace(buffer.String()) + "\n")
}`, 'The handler writes stable key=value fields. Removing the time attribute makes the example deterministic; production logs should keep time.'),
      p('Metrics are cheap to aggregate and expensive to label carelessly. Counters only increase: requests, errors, bytes. Gauges go up and down: queue depth, connections, goroutines. Histograms record distributions: request duration, payload size. The four golden signals are latency, traffic, errors, and saturation. Label by route, status class, and dependency, not by user ID or request ID; high-cardinality labels explode storage. Measure at the boundary and keep the metric name stable across releases.' ),
      go(String.raw`package main

import (
    "fmt"
    "sync"
    "sync/atomic"
)

type Metrics struct {
    mu       sync.Mutex
    requests map[string]int
    errors   atomic.Int64
}

func (m *Metrics) Record(route string, failed bool) {
    m.mu.Lock()
    m.requests[route]++
    m.mu.Unlock()
    if failed {
        m.errors.Add(1)
    }
}

func main() {
    m := &Metrics{requests: map[string]int{}}
    m.Record("/users", false)
    m.Record("/users", true)
    fmt.Println(m.requests["/users"], m.errors.Load())
}`, 'A map guarded by a mutex stores per-route counts; an atomic counter tracks errors. The metric labels are bounded and known.'),
      p('A trace is a tree of spans. Each span has a name, a start and end time, attributes, and a parent. The trace ID is propagated across process boundaries in headers such as `traceparent`. In Go, `context` carries the active span. Instrument inbound and outbound calls, database queries, and expensive internal steps. Do not create a span for every tiny function; the value is in the boundaries. Sample intelligently: keep all errors and a fraction of successes, and make the sampling decision consistent across a trace.' ),
      p('Correlation is the payoff. Put the request ID and trace ID in the context at the edge, include them in every log line, and return the request ID to the client for support. Propagate the context to downstream calls. When an alert fires, an operator should be able to go from a metric spike to a trace to the logs for that request. If those three systems use different identifiers, the investigation becomes manual. Standardize the keys and the propagation format early.' ),
      broken(String.raw`package main

import "log/slog"

func main() {
    options := &slog.HandlerOptions{AddSource: "yes"}
    _ = slog.New(slog.NewTextHandler(nil, options))
}`, 'compile error: cannot use "yes" (untyped string constant) as bool value in struct literal. AddSource is a boolean.'),
      note('Logs are not metrics', 'Do not compute rates or percentiles by counting log lines in production. Logs are sampled, dropped, and expensive to query at high volume. Use a counter for a rate and a histogram for a percentile. Reserve logs for events you may need to inspect individually. Conversely, do not put high-cardinality detail in metrics; attach it to a trace or a log line keyed by request ID.', 'warn'),
      quiz('Which signal answers “how long is the 95th percentile?”', ['A log line', 'A histogram metric', 'A trace span name', 'A counter'], 1, 'Histograms record distributions, which can be aggregated into percentiles across instances.'),
      quiz('Why avoid user IDs as metric labels?', ['They are not strings', 'High cardinality explodes storage and query cost', 'They change too slowly', 'They cannot be logged'], 1, 'Every unique label combination creates a time series; user IDs are unbounded.'),
      quiz('What carries trace context across a service boundary?', ['A global variable', 'A propagated header and the request context', 'The log file', 'The exit code'], 1, 'Trace context travels in headers such as traceparent and is stored in the request context.'),
      lab(
        'Deep Lab · Structured fields',
        'Use slog with a TextHandler to log `msg=started request_id=r-7`, removing time, and print the line.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Use slog with a TextHandler to log 'msg=started request_id=r-7', removing time, and print the line.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'level=INFO msg=started request_id=r-7\n',
        ['Use ReplaceAttr to drop slog.TimeKey.', 'Log with logger.Info("started", "request_id", "r-7").'],
        'package main\n\nimport (\n    "bytes"\n    "fmt"\n    "log/slog"\n)\n\nfunc main() {\n    var buffer bytes.Buffer\n    handler := slog.NewTextHandler(&buffer, &slog.HandlerOptions{\n        ReplaceAttr: func(groups []string, attr slog.Attr) slog.Attr {\n            if attr.Key == slog.TimeKey {\n                return slog.Attr{}\n            }\n            return attr\n        },\n    })\n    slog.New(handler).Info("started", "request_id", "r-7")\n    fmt.Print(buffer.String())\n}',
        'Structured fields keep the message stable while the attributes carry variable data. An operator can filter by request_id without parsing a sentence.'
      )
    ],
    underHood: 'slog handlers format records and attributes; a Logger holds a handler and a context. Attributes are typed key-value pairs, and groups nest them. The default logger writes through the log package. OpenTelemetry provides vendor-neutral APIs for traces and metrics, but the concepts are independent of the library. Trace sampling and export are usually batched in the background; a blocked exporter can drop data, so monitor the telemetry pipeline itself.',
    compare: 'The ELK stack and Loki aggregate logs; Prometheus and OpenTelemetry metrics store time series; Jaeger and Tempo store traces. Go’s standard library gives you slog and httptrace, while OpenTelemetry provides the cross-language conventions. The important design work is the same everywhere: stable names, bounded cardinality, correlation IDs, and a sampling policy.',
    retrieval: {
      prompt: 'An alert says p99 latency doubled, but average latency is unchanged. Which signal do you inspect first, and what would you compare across traces?',
      answer: 'Inspect the latency histogram and its labels first: the tail moved while the average hid it. Then compare traces for slow requests against fast ones, looking at the slowest span, the dependency called, the route, and the status. Check whether the slowdown is concentrated in one route, one downstream, or one instance. Logs keyed by the same request ID can then show the specific failure or retry.',
      hint: 'A tail change is a distribution question; then find the shared span.'
    },
    drill: [
      'Emit a structured log with request_id and status; remove time for a deterministic test.',
      'Add a counter for requests and a histogram for duration.',
      'Propagate a request ID through context into a downstream call.',
      'Write one alert question and the signal that answers it.'
    ],
    agenda: [
      'Minutes 0–20: run the slog example and inspect the fields.',
      'Minutes 20–45: design a log schema with stable keys and redaction rules.',
      'Minutes 45–70: add request, error, and duration metrics with bounded labels.',
      'Minutes 70–95: solve log-level and test each level’s threshold.',
      'Minutes 95–120: answer the retrieval prompt and trace one request end to end on paper.'
    ],
    book: 'chapters 11 and 13 plus the log/slog, runtime/trace, and net/http/pprof documentation; the Book predates slog, so treat the docs as the primary source',
    checkpoint: checkpoint(
      'Log `msg=ready level=INFO` with slog to a buffer, remove time, and print it.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Log 'msg=ready level=INFO' with slog to a buffer, remove time, and print it.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'level=INFO msg=ready\n',
      ['The handler writes to the buffer.', 'Info logs at INFO level.'],
      'package main\n\nimport (\n    "bytes"\n    "fmt"\n    "log/slog"\n)\n\nfunc main() {\n    var buffer bytes.Buffer\n    handler := slog.NewTextHandler(&buffer, &slog.HandlerOptions{\n        ReplaceAttr: func(groups []string, attr slog.Attr) slog.Attr {\n            if attr.Key == slog.TimeKey { return slog.Attr{} }\n            return attr\n        },\n    })\n    slog.New(handler).Info("ready")\n    fmt.Print(buffer.String())\n}'
    ),
    problem: 'god-log-level'
  }),

  seminar({
    id: 'god-30-build',
    number: 30,
    title: 'Builds, tags, and the artifact',
    summary: 'Cross-compile, embed assets, set version metadata with ldflags, use build tags for real platform differences, and make the build reproducible.',
    tags: ['Build', 'Cross-compilation', 'ldflags', 'Embed', 'Reproducibility'],
    objectives: [
      'Produce a static artifact for a target platform with the right flags.',
      'Use go:embed and ldflags without turning the build into a mystery.',
      'Keep build tags for platform differences and reproducible paths in CI.'
    ],
    body: [
      p('`go build` produces an executable for the current GOOS and GOARCH. Set `GOOS` and `GOARCH` to cross-compile; Go’s standard library and pure-Go dependencies usually need no C toolchain. `CGO_ENABLED=0` produces a static binary for containers and scratch images. `-trimpath` removes local absolute paths, `-ldflags="-s -w"` strips symbol and debug tables (at the cost of some profiling detail), and `-o` chooses the output. A build is a pipeline: source -> compile -> link -> artifact. Record the exact command in CI.' ),
      p('`//go:embed` includes files in the binary at compile time. The directive must be attached to a variable of type string, []byte, or embed.FS; the files must be in the same package directory or a subdirectory. Embedding is ideal for templates, migrations, and small static assets. It is not a filesystem: the files are read-only and fixed at build time. For large assets or user uploads, use object storage. For development, a filesystem fallback can make iteration faster, but production should use the embedded copy consistently.' ),
      go(String.raw`package main

import (
    "fmt"
    "runtime"
)

func main() {
    fmt.Println(runtime.GOOS + "/" + runtime.GOARCH)
    fmt.Println("trimpath: reproducible source paths")
}`, 'The runtime target is available at run time. A cross-compiled binary reports the target it was built for, not the machine that built it.'),
      p('Version metadata is usually injected at link time: `-ldflags "-X main.version=1.2.3 -X main.commit=abc123"`. The variables must be strings in package main. This keeps the source tree free of generated version files and lets CI stamp the artifact. Do not put secrets in ldflags; anyone with the binary can read them. `debug.ReadBuildInfo` exposes module versions and VCS settings when built with them. A `--version` command should print the same values an operator sees in the deployment metadata.' ),
      go(String.raw`package main

import "fmt"

var (
    version = "dev"
    commit  = "none"
)

func main() {
    fmt.Println(version)
    fmt.Println(commit)
}`, 'Build with -ldflags "-X main.version=1.2.3 -X main.commit=abc" to replace the defaults. The source stays runnable without a build system.'),
      p('Build tags select files at compile time. Use them for genuine platform or integration differences: a Linux syscall wrapper, a Windows service hook, a cgo alternative, or an integration test. The modern syntax is `//go:build linux && amd64`; place it before the package clause and follow it with a blank line. Tags are not feature flags and should not encode runtime configuration. Too many tags make it impossible to know which code a given artifact contains; keep the matrix small and test each target you ship.' ),
      p('Reproducibility means the same source and toolchain produce the same artifact. Pin the Go version in `go.mod` or CI, avoid embedding timestamps, use `-trimpath`, and sort generated inputs. `go version -m binary` shows the module versions and build settings embedded in the binary. A reproducible build makes it possible to verify that the artifact running in production came from the reviewed commit. It does not require bit-for-bit reproducibility for every platform, but it does require knowing which inputs changed.' ),
      p('Embedding deserves its own design review. `//go:embed` can attach a single file, a glob, or a directory tree to `string`, `[]byte`, or `embed.FS`. An `embed.FS` is a read-only filesystem: open and read files through `io/fs` so the same code can use embedded assets in production and `os.DirFS` in development. Do not serve the root of an embedded tree directly without checking paths; `fs.Sub` gives you a rooted subtree and avoids exposing files you did not intend to publish. Embedded assets are versioned with the binary, so a template change requires a rebuild, and a large asset raises every binary size and startup memory cost.' ),
      file('go', String.raw`//go:build linux && amd64

package main

import (
    "embed"
    "io/fs"
)

//go:embed templates/*.html
var templates embed.FS

func assets() fs.FS {
    sub, err := fs.Sub(templates, "templates")
    if err != nil {
        panic(err)
    }
    return sub
}`, 'A build-tagged file and an embedded subtree. The build constraint selects the file for linux/amd64; fs.Sub roots the public view at templates instead of the whole package directory.', 'Go'),
      shell(String.raw`CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
  go build -trimpath -buildvcs=true \
  -ldflags="-s -w -X main.version=$VERSION -X main.commit=$COMMIT" \
  -o dist/server ./cmd/server

go version -m dist/server`, 'One explicit release command. Print the embedded module and VCS metadata after linking so the artifact can be audited without guessing which source produced it.'),
      go(String.raw`package main

import (
    "fmt"
    "runtime"
    "runtime/debug"
)

func main() {
    info, ok := debug.ReadBuildInfo()
    fmt.Println(runtime.GOOS, runtime.GOARCH, runtime.Version())
    fmt.Println(ok)
    if ok {
        fmt.Println(info.Main.Path)
        for _, setting := range info.Settings {
            if setting.Key == "vcs.revision" || setting.Key == "vcs.modified" {
                fmt.Println(setting.Key, setting.Value)
            }
        }
    }
}`, 'Build information is available at run time when the binary carries it. A --version command can print the same facts an operator sees in the deployment record.'),
      p('Treat the build as a supply-chain boundary. `-buildvcs=true` records the revision and whether the working tree was dirty; a dirty build should not be released as a version. `go mod verify` checks the module cache against go.sum, and `govulncheck` reports known vulnerabilities reachable from your code. Generate an SBOM or a dependency inventory from the module graph if your organization requires one. None of these tools replaces a pinned toolchain and a reviewed source commit, but together they make the artifact explainable.' ),
      quiz('Why can a build tag not replace a runtime feature flag?', ['Tags are evaluated after startup', 'Tags select files at compile time, so excluded code is absent from the artifact', 'Tags only work on Linux', 'Tags disable the linker'], 1, 'A build tag changes which source files exist for that build. A runtime flag must be present in every build that may need it.'),
      broken(String.raw`package main

import "fmt"

var version =

func main() {
    fmt.Println(version)
}`, 'compile error: syntax error: unexpected newline, expected expression. A link-time variable still needs a valid Go initializer, even if CI overrides it.'),
      note('Do not hide the build command', 'A Makefile, GoReleaser config, or CI YAML is useful, but the underlying `go build` invocation should be discoverable and documented. If a release depends on five environment variables, a specific linker flag, and a generated file, a new maintainer cannot reproduce it from the README. Put the command in one script, make it fail on error, and print the version and target it produced.', 'note'),
      quiz('What does CGO_ENABLED=0 usually produce?', ['A dynamically linked binary', 'A static binary with no C runtime dependency', 'A Windows-only binary', 'A test binary'], 1, 'Disabling cgo avoids the C runtime and usually yields a portable static binary for pure-Go code.'),
      quiz('When is go:embed appropriate?', ['For user uploads', 'For small read-only assets fixed at build time', 'For a database', 'For secrets'], 1, 'Embedded files are compiled into the binary and cannot change at run time.'),
      quiz('Why use -trimpath?', ['To make the binary smaller', 'To remove local absolute paths for reproducible builds', 'To enable cgo', 'To strip all symbols'], 1, 'Trimpath replaces local paths so builds from different directories can match.')
      ,
      lab(
        'Deep Lab · Stamp a version',
        'Declare `version = "dev"` and print it, so a build can override it with -X main.version.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Declare 'version = \"dev\"' and print it, so a build can override it with -X main.version.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'dev',
        ['Print the package variable.', 'The value is a string so ldflags can replace it.'],
        'package main\n\nimport "fmt"\n\nvar version = "dev"\n\nfunc main() {\n    fmt.Println(version)\n}',
        'The default keeps the program runnable; the linker flag lets a release artifact carry its real version without a generated source file.'
      )
    ],
    underHood: 'The linker combines compiled package archives and resolves symbol addresses. `-X` rewrites a string variable in the symbol table; it works only for string variables with an initializer. `-s` omits the symbol table and debug information, `-w` omits DWARF; both make debugging harder. `go:embed` is implemented by the compiler, which packages the bytes into the binary. Build tags are evaluated before compilation, so excluded files are not parsed for type errors.',
    compare: 'C and C++ rely on external build systems and linkers; Rust uses cargo profiles and target triples; Java packages bytecode and a JVM. Go’s build is a single command with environment-based target selection and linker flags. The simplicity is real, but production artifacts still need version stamping, reproducible paths, and a documented target matrix.',
    retrieval: {
      prompt: 'A container image runs a Go binary built with CGO_ENABLED=1 on a different Linux distribution and fails with a missing shared library. Explain the cause and the two build changes you would try.',
      answer: 'The binary is dynamically linked against a C library that is not present in the runtime image. Build with CGO_ENABLED=0 to produce a static binary when the dependencies are pure Go, or build inside the same base image as the runtime so the shared library versions match. A scratch or distroless image pairs well with a static binary; a dynamically linked one needs the matching libc.',
      hint: 'Dynamic linking versus static linking, and matching the runtime image.'
    },
    drill: [
      'Cross-compile for linux/amd64 and inspect the file type.',
      'Embed a small text file and print its contents from the binary.',
      'Set version with -ldflags -X and print it.',
      'Build with and without -trimpath and compare embedded paths.'
    ],
    agenda: [
      'Minutes 0–20: build the version example and run it.',
      'Minutes 20–45: cross-compile for linux/amd64 and record the command.',
      'Minutes 45–70: embed a template and read it through embed.FS.',
      'Minutes 70–95: solve platform-tag and print the target-specific label.',
      'Minutes 95–120: answer the retrieval prompt and write a reproducible build script.'
    ],
    book: 'chapter 10.7 and the go command build documentation',
    checkpoint: checkpoint(
      'Print `linux/amd64` as a literal build target line.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Print 'linux/amd64' as a literal build target line.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'linux/amd64',
      ['The target is a string in this exercise.', 'Use fmt.Println.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("linux/amd64")\n}'
    ),
    problem: 'god-platform-tag'
  })
];
