# expr-capstone

The shared project for Stage 6 of **Rust: The Deep Path**.

The five capstone seminars build one expression tool rather than five unrelated
mini-projects:

| Module | Seminar | Responsibility |
| --- | --- | --- |
| `src/expr.rs` | 26 | `Expr` AST, recursive-descent parser, evaluator, parse columns |
| `src/service.rs` | 28–29 | request/response protocol and `/health` / `/evaluate` routing |
| `src/resilience.rs` | 29 | token bucket, deadline, and bounded retry policy |
| `src/cli.rs` | 30 | `--help`, `--version`, `--json`, stdout/stderr, exit codes |
| `src/main.rs` | 30 | the process edge only |

The parser and service are synchronous and testable without a runtime or a
socket. The service's `limit` is the same failure budget the resilience seminar
describes: `/health` and routing errors are free, while an accepted
`POST /evaluate` consumes the budget. The CLI reuses the same expression core
instead of carrying a second parser.

```text
cargo test
cargo run -- "2 + 3 * 4"
cargo run -- --json "2 + 3 * 4"
cargo run -- --help
```

`src/service.rs` is intentionally transport-free. A real HTTP or Tokio adapter
belongs in a separate binary or module that converts bytes into `Request` and a
`Response` back into bytes. That adapter can change without changing the
protocol tests.
