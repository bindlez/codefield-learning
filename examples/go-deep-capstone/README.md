# Go: The Deep Path capstone

A small user service used by the final Stage 6 seminars. It is deliberately
plain Go: no framework, no external dependencies, and no database driver. The
point is to see every seam and test it without a network.

## Layout

```text
cmd/server/main.go           config, logging middleware, graceful shutdown
internal/user/user.go        domain type and sentinel errors
internal/user/store.go       Store interface and concurrency-safe memory store
internal/user/service.go     validation and policy
internal/user/http.go        routes, decoding, status mapping
internal/user/http_test.go   handler tests through the public seam
```

Dependency direction: `http -> service -> Store`. The domain package never
imports `net/http` or a storage driver.

## Run

```bash
go test ./...
go vet ./...
go run ./cmd/server
```

The server listens on `127.0.0.1:8080` unless `ADDR` is set.

```bash
curl -i -X POST 127.0.0.1:8080/users -d '{"name":"ada"}'
curl -i 127.0.0.1:8080/users/1
curl -i 127.0.0.1:8080/users/99
```

`SIGINT` or `SIGTERM` stops accepting new requests and drains active handlers
for up to ten seconds before the process exits.

## Seminar ladder

1. Start with `user.go` and `store.go`: define the domain error and the storage
   seam before writing a handler.
2. Read `service.go`: validation belongs to policy, not transport.
3. Read `http.go`: the handler owns decoding, status codes, and response shape.
4. Read `http_test.go`: every test crosses the handler seam, including 404,
   400, invalid JSON, and deterministic listing.
5. Read `main.go`: signals, a drain deadline, and per-request logging are part of
   the service contract, not an afterthought.

## Deliberate limits

- The memory store is for teaching and tests; a SQL store replaces it without
  touching the service.
- Authentication, authorization, persistence, and metrics are left as explicit
  extensions. The seams are visible so each can be added without rewriting the
  others.
