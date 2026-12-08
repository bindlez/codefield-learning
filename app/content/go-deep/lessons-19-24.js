import { p, go, broken, runtimeTrap, note, quiz, retrieval, drill, mission, bookMap, lab, checkpoint, seminar } from './shared.js';

export const tutorials = [
  seminar({
    id: 'god-19-goroutines',
    number: 19,
    title: 'Goroutines are cheap, not free',
    summary: 'Start work concurrently, wait for it correctly, and treat every goroutine as an owner of a lifetime that must end.',
    tags: ['Goroutines', 'WaitGroup', 'Scheduling', 'Lifecycle'],
    objectives: [
      'Start goroutines and wait for completion without racing the main function.',
      'Explain why goroutine leaks happen and how to give every goroutine an exit.',
      'Use indexed results and synchronization instead of unsynchronized shared writes.'
    ],
    body: [
      p('A goroutine is a function running concurrently with the rest of the program. The `go` statement starts it and returns immediately; the caller does not receive a handle, a future, or an error. That simplicity is the point, and it is also the trap: once started, a goroutine has its own lifetime. If `main` returns, the program exits and every goroutine dies with it. If a goroutine blocks forever on a channel nobody reads, it leaks memory and whatever it references. Every goroutine needs a clear owner and a clear exit.' ),
      p('`sync.WaitGroup` is the basic join primitive. `Add(n)` before starting the goroutines, `Done()` when each finishes, and `Wait()` in the owner. Never call `Add` concurrently with `Wait` when the counter could be zero; the usual pattern is to add before the `go` statement. A `defer wg.Done()` at the top of the goroutine ensures the count is released even on an early return. A WaitGroup is not a semaphore and does not propagate errors; pair it with a results slice or an error channel when the work can fail.' ),
      go(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    const workers = 3
    results := make([]int, workers)
    var wg sync.WaitGroup
    for i := 0; i < workers; i++ {
        wg.Add(1)
        go func(index int) {
            defer wg.Done()
            results[index] = index * index
        }(i)
    }
    wg.Wait()
    fmt.Println(results)
}`, 'Each goroutine writes a distinct index, so no lock is needed. Passing i as a parameter makes the intended value explicit.'),
      p('Starting a goroutine inside a loop is safe in Go 1.22 and later because each iteration gets a fresh variable for `for range`. The older bug was capturing the loop variable and seeing the final value in every goroutine. Passing the value as a parameter remains the clearest style, especially when the closure also captures other state. Do not rely on the language version implicitly; make the capture obvious. A reader should be able to tell which value each goroutine receives without knowing the release notes.' ),
      go(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var wg sync.WaitGroup
    total := 0
    var mu sync.Mutex
    for i := 1; i <= 3; i++ {
        wg.Add(1)
        go func(n int) {
            defer wg.Done()
            mu.Lock()
            total += n
            mu.Unlock()
        }(i)
    }
    wg.Wait()
    fmt.Println(total)
}`, 'The mutex protects the shared total. Without it, the three writes are a data race and the result is undefined.'),
      p('The Go scheduler multiplexes many goroutines onto a smaller number of operating-system threads. A goroutine starts with a small stack that grows as needed, so creating thousands is normal; creating millions without a bound is still a denial-of-service risk. Blocking operations such as channel sends, network reads, and sleeps park the goroutine and let the scheduler run others. A tight CPU loop without preemption points can delay other goroutines, though modern Go has asynchronous preemption. Concurrency is not parallelism: parallelism requires multiple cores and enough runnable work.' ),
      p('A goroutine leak is a lifetime bug. Common shapes: a sender blocks forever because the receiver returned early; a worker waits on a context that is never canceled; a producer ranges over a channel that is never closed; a `select` waits on a signal that no one sends. The repair is ownership: the goroutine that creates a child should define how it stops it, usually with a context or a done channel, and should wait for it to stop before returning. `runtime.NumGoroutine()` can reveal a leak in a test, but the design should make the exit path obvious.' ),
      runtimeTrap(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var wg sync.WaitGroup
    wg.Done()
    wg.Wait()
    fmt.Println("done")
}`, 'runtime panic: sync: negative WaitGroup counter. Done before Add decrements below zero; the counter must be incremented before the goroutine is started.'),
      p('A buffered channel can act as a counting semaphore without a third-party package. Fill it with one token per allowed concurrent operation, acquire by sending, release by receiving, and the buffer size is the concurrency limit. This is useful when work arrives dynamically and a fixed worker pool would need its own queue. The semaphore does not wait for the goroutines; pair it with a WaitGroup or a result channel that the caller drains before returning. If acquisition can block, select on the semaphore and a done channel so shutdown does not deadlock.' ),
      go(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    semaphore := make(chan struct{}, 2)
    var workers sync.WaitGroup
    for i := 1; i <= 4; i++ {
        workers.Add(1)
        go func(id int) {
            defer workers.Done()
            semaphore <- struct{}{}
            defer func() { <-semaphore }()
            fmt.Println("worker", id)
        }(i)
    }
    workers.Wait()
    fmt.Println("done")
}`, 'At most two workers hold a semaphore token at once. The WaitGroup makes main wait for every worker, not just the semaphore.'),
      quiz('What does a buffered channel used as a semaphore control?', ['The number of values sent', 'The number of concurrent holders', 'The lifetime of the goroutines', 'The order of completion'], 1, 'The buffer capacity is the concurrency limit; a send acquires a slot and a receive releases it.'),
      note('Do not start a goroutine you cannot stop', 'Before writing `go work()`, answer three questions: who waits for it, how does it learn to stop, and what happens to its error? If the answer is “nobody,” you have created a leak or a silent failure. A request-scoped goroutine should receive the request context. A background worker should receive a process context canceled at shutdown. A fire-and-forget goroutine is acceptable only when it is genuinely bounded and its failure is irrelevant, which is rarer than it sounds.', 'warn'),
      quiz('What does the go statement return?', ['A future', 'An error', 'Nothing', 'A channel'], 2, 'The go statement starts a goroutine and returns immediately; there is no handle or result.'),
      quiz('Why call wg.Add before starting the goroutine?', ['To make the goroutine faster', 'To ensure the counter is set before Wait can observe zero', 'To avoid a data race on the function', 'To allocate a stack'], 1, 'Adding before the goroutine starts prevents Wait from returning before the work is registered.'),
      quiz('What is a goroutine leak?', ['A goroutine that uses too much CPU', 'A goroutine that blocks forever because its exit path is missing', 'A goroutine that panics', 'A goroutine scheduled on the wrong core'], 1, 'A leaked goroutine remains blocked and retains its stack and referenced objects.'),
      lab(
        'Deep Lab · Handoff through a channel',
        'Start one goroutine that sends 7 on a channel; receive it in main and print it.',
        'package main\n\nimport "fmt"\n\nfunc main() {\n    values := make(chan int)\n    go func() {\n        // Send 7.\n    }()\n    fmt.Println(<-values)\n}',
        '7',
        ['Send on the channel inside the goroutine.', 'The receive in main unblocks the send.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    values := make(chan int)\n    go func() {\n        values <- 7\n    }()\n    fmt.Println(<-values)\n}',
        'The channel is both the handoff and the synchronization. Main cannot receive before the goroutine sends, and the send completes when main receives.'
      )
    ],
    underHood: 'The Go runtime maintains a queue of runnable goroutines per processor (P) and schedules them onto OS threads (M). A goroutine’s stack starts small and grows by copying; pointers into the stack are adjusted. Channel operations and system calls park goroutines and let the scheduler run others. `GOMAXPROCS` controls the number of Ps, not the number of goroutines. The race detector instruments memory accesses and reports conflicting unsynchronized reads and writes, but only for executions it observes.',
    compare: 'Java threads are OS-backed and relatively expensive; Python threads are limited by the GIL for CPU work; Rust’s threads are OS threads with ownership-checked shared state. Go’s goroutines are runtime-scheduled and cheap enough for per-request or per-item concurrency, but the language does not prevent leaks or races. The discipline is architectural, not enforced by the type system.',
    retrieval: {
      prompt: 'A function starts a goroutine that sends on an unbuffered channel and returns without receiving. Explain the leak and two ways to fix the API.',
      answer: 'The sender blocks forever because no receiver is ready, so the goroutine and its stack leak. Repair one: make the channel buffered with capacity one so the send can complete and the goroutine can exit. Repair two: pass a context or done channel and select on it so the sender can abandon the send when the caller leaves. Buffering hides the timing problem; cancellation expresses the lifetime contract.',
      hint: 'Who is supposed to receive, and what happens when they leave?'
    },
    drill: [
      'Start three goroutines that write distinct indexes and wait with a WaitGroup.',
      'Remove the mutex from a shared counter and run with -race.',
      'Create a goroutine that blocks on a channel and observe the leak with runtime.NumGoroutine.',
      'Fix the leak with a buffered channel and then with a done channel.'
    ],
    agenda: [
      'Minutes 0–20: run the indexed-results example and trace the WaitGroup count.',
      'Minutes 20–45: reproduce a shared-counter race and fix it with a mutex.',
      'Minutes 45–70: build a leaking sender, then repair it two ways.',
      'Minutes 70–95: solve worker-chunks and test zero, one, and many items.',
      'Minutes 95–120: answer the retrieval prompt and review one goroutine for an exit path.'
    ],
    book: 'chapter 8.1 and the Go memory model; read the scheduler design document',
    checkpoint: checkpoint(
      'Start a goroutine that sends 5, receive it, and print the value.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Start a goroutine that sends 5, receive it, and print the value.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '5',
      ['The goroutine sends on the unbuffered channel.', 'Main receives and prints the value.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    ch := make(chan int)\n    go func() { ch <- 5 }()\n    fmt.Println(<-ch)\n}'
    ),
    problem: 'god-worker-chunks'
  }),

  seminar({
    id: 'god-20-channels',
    number: 20,
    title: 'Channels carry ownership',
    summary: 'Use buffered and unbuffered channels for handoff, close only from the sender, and design shutdown so receivers never block forever.',
    tags: ['Channels', 'Buffering', 'Close', 'Range'],
    objectives: [
      'Choose buffered or unbuffered channels from the synchronization the design needs.',
      'Close channels from the sender and range safely over a closed channel.',
      'Recognize deadlocks, send-on-closed panics, and orphaned receivers.'
    ],
    body: [
      p('A channel is a typed queue with synchronization built in. An unbuffered channel is a rendezvous: the sender blocks until a receiver is ready. A buffered channel decouples the two up to its capacity; sends block only when the buffer is full, and receives block only when it is empty. The buffer size is a design decision, not a performance dial. A buffer of one can turn a synchronous handoff into a non-blocking “leave a message” operation; a large buffer can hide backpressure until memory becomes the problem.' ),
      p('Close signals that no more values will be sent. Receivers can range over a channel and exit when it closes; a receive from a closed channel returns the zero value immediately, with `ok == false`. Only the sender should close, and only when it is the sole sender or has coordinated the senders. Sending on a closed channel panics. Closing a channel twice panics. A nil channel blocks forever on send and receive, which can be useful in a select to disable a case, but is a bug in ordinary code.' ),
      go(String.raw`package main

import "fmt"

func main() {
    values := make(chan int, 3)
    for i := 1; i <= 3; i++ {
        values <- i
    }
    close(values)
    for value := range values {
        fmt.Println(value)
    }
}`, 'The buffer lets the sends complete before the receive loop starts. Closing after the last send lets range terminate.'),
      p('Channel direction is part of the type. `chan int` is bidirectional; `<-chan int` is receive-only; `chan<- int` is send-only. A function that only consumes should accept `<-chan T`; a function that only produces should return `<-chan T` or accept `chan<- T`. Direction prevents accidental sends and documents ownership. A producer can return a receive-only channel and keep the send side private, ensuring callers cannot close it out from under the producer.' ),
      go(String.raw`package main

import "fmt"

func produce() <-chan int {
    values := make(chan int)
    go func() {
        defer close(values)
        for i := 1; i <= 3; i++ {
            values <- i
        }
    }()
    return values
}

func main() {
    total := 0
    for value := range produce() {
        total += value
    }
    fmt.Println(total)
}`, 'The producer owns the send side and closes it. The caller receives a read-only view and cannot send or close.'),
      p('Deadlock is a cycle of waits. A single goroutine sending on an unbuffered channel with no receiver blocks forever; two goroutines each waiting for the other’s send form a cycle. The runtime detects when all goroutines are asleep and reports “all goroutines are asleep - deadlock!” It cannot detect a partial deadlock where one unrelated goroutine keeps running. Design shutdown so every sender has a receiver and every receiver has a close or cancellation path. A `select` with a done channel is often the cleanest exit.' ),
      p('Do not use channels as a universal replacement for mutexes. A counter shared by several goroutines is simpler with a mutex or atomic; a channel adds a goroutine, a buffer, and a shutdown protocol. Use channels for ownership transfer, pipelines, and signaling; use mutexes for protecting a data structure. The Go proverb “share memory by communicating” is guidance about ownership, not a ban on locks. The right tool is the one that makes the invariant obvious.' ),
      p('A worker pool is the canonical fan-out/fan-in shape. One goroutine owns the jobs channel and closes it after producing; several workers range over jobs and send results; one goroutine waits for the workers and closes results. The consumer ranges over results without knowing the worker count. The WaitGroup is not protecting shared state; it is counting workers so exactly one goroutine can close the result channel after the last send. Get that ownership wrong and the consumer either hangs or panics on a send after close.' ),
      go(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    jobs := make(chan int)
    results := make(chan int)
    var workers sync.WaitGroup

    for i := 0; i < 3; i++ {
        workers.Add(1)
        go func() {
            defer workers.Done()
            for job := range jobs {
                results <- job * job
            }
        }()
    }

    go func() {
        workers.Wait()
        close(results)
    }()

    go func() {
        for i := 1; i <= 4; i++ {
            jobs <- i
        }
        close(jobs)
    }()

    total := 0
    for result := range results {
        total += result
    }
    fmt.Println(total)
}`, 'Three workers consume jobs, the waiter closes results only after every worker returns, and the consumer ranges to completion. The result is 1+4+9+16 = 30.'),
      p('Bounded concurrency is a resource decision. A pool of three is not automatically better than three ad-hoc goroutines; the point is that the number is chosen and enforced. If jobs arrive from a network, a bounded queue plus a fixed pool applies backpressure instead of spawning one goroutine per request. If a worker sends a result to a consumer that has already left, the worker blocks forever unless the send selects on a done channel. A pool without a cancellation path is a leak with extra structure.' ),
      quiz('Who should close the results channel in a fan-in?', ['The consumer', 'A goroutine that waits for every producer to finish', 'Each worker', 'The jobs producer'], 1, 'Exactly one party must close after the last send. Waiting for all workers and then closing is the standard fan-in pattern.'),
      broken(String.raw`package main

import "fmt"

func main() {
    values := make(chan int)
    values <- "seven"
    fmt.Println(<-values)
}`, 'compile error: cannot use "seven" (untyped string constant) as int value in send. A channel carries one element type.'),
      note('Buffer size is not a magic number', 'A buffer of one is useful for a single in-flight handoff or a non-blocking signal. A buffer of the number of workers can reduce contention when each worker sends exactly one result. A very large buffer usually means you are hiding a throughput mismatch rather than solving it. Measure queue length and blocking time; if the producer is much faster than the consumer, add backpressure or scale the consumer, not another zero.', 'note'),
      quiz('When should a channel be closed?', ['Whenever the receiver is done', 'By the sender when no more values will be sent', 'Before every receive', 'Only at program exit'], 1, 'Closing is a sender-side signal. Receivers can range or check ok; they should not close a channel they do not own.'),
      quiz('What does receiving from a closed channel return?', ['It blocks forever', 'The zero value and false for ok', 'A panic', 'The last value again'], 1, 'A closed channel is always ready to receive; the value is the element zero and ok is false.'),
      quiz('What is an unbuffered channel useful for?', ['Decoupling producer and consumer completely', 'A rendezvous that synchronizes sender and receiver', 'Storing many values', 'Avoiding goroutines'], 1, 'An unbuffered send completes only when a receiver is ready, making it a synchronization point.'),
      lab(
        'Deep Lab · Produce, close, sum',
        'Send 1 and 2 on a buffered channel, close it, range over it, and print the sum.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Send 1 and 2 on a buffered channel, close it, range over it, and print the sum.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '3',
        ['Send both values before closing.', 'Range over the channel and add each value.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    values := make(chan int, 2)\n    values <- 1\n    values <- 2\n    close(values)\n    total := 0\n    for value := range values {\n        total += value\n    }\n    fmt.Println(total)\n}',
        'The buffer allows both sends before the receive loop. Closing marks the end of the stream, so range terminates without a separate count.'
      )
    ],
    underHood: 'A channel is a runtime structure with a lock, a ring buffer, and queues of waiting senders and receivers. An unbuffered send hands the value directly to a waiting receiver or parks the sender. A buffered send copies into the buffer and wakes a receiver if one is waiting. Closing marks the channel and wakes all waiters; receivers drain the buffer first. A nil channel has no structure and blocks forever, which is why a nil case in select is simply disabled.',
    compare: 'Rust’s channels are typed and ownership-aware, with `mpsc` for multiple producers and one consumer; Java’s BlockingQueue offers richer buffer policies; Erlang processes communicate by message passing with mailboxes. Go’s channels are first-class values with direction types and a simple close protocol. The model is small, but close ownership and shutdown remain the programmer’s responsibility.',
    retrieval: {
      prompt: 'A producer closes a channel while two other goroutines are still sending on it. Explain the failure and the ownership rule that prevents it.',
      answer: 'The next send panics with “send on closed channel.” Only the sender may close, and with multiple senders no single sender can safely close until all sends are finished. The producer should coordinate the senders with a WaitGroup and close only after every sender has completed, or use a separate done channel for cancellation. The receiver should never close a channel it does not own.',
      hint: 'Close is a statement by the party that controls future sends.'
    },
    drill: [
      'Send three values on a buffered channel, close, and range.',
      'Use a receive-only parameter in a consumer function.',
      'Reproduce a send-on-closed panic in a controlled example.',
      'Replace a channel-based counter with a mutex and compare the code.'
    ],
    agenda: [
      'Minutes 0–20: run the buffered example and trace the buffer state.',
      'Minutes 20–45: write a producer that returns a receive-only channel and closes it.',
      'Minutes 45–70: reproduce a deadlock and a send-on-closed panic; explain both.',
      'Minutes 70–95: solve channel-sum and test empty and buffered inputs.',
      'Minutes 95–120: answer the retrieval prompt and design a shutdown protocol for a pipeline.'
    ],
    book: 'chapter 8.4 and the channel section of Effective Go',
    checkpoint: checkpoint(
      'Create a buffered channel of int with capacity 1, send 9, close it, and range to print 9.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Create a buffered channel of int with capacity 1, send 9, close it, and range to print 9.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '9',
      ['The buffer holds one value.', 'Close after sending so range terminates.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    ch := make(chan int, 1)\n    ch <- 9\n    close(ch)\n    for value := range ch {\n        fmt.Println(value)\n    }\n}'
    ),
    problem: 'god-channel-sum'
  }),

  seminar({
    id: 'god-21-select',
    number: 21,
    title: 'Select, cancellation, and the fairness of waiting',
    summary: 'Wait on several channel operations, use default for non-blocking checks, and make shutdown deterministic with done channels and contexts.',
    tags: ['Select', 'Cancellation', 'Timeouts', 'Fairness'],
    objectives: [
      'Use select to wait on multiple channel operations without polling.',
      'Choose between default, done channels, and context cancellation.',
      'Explain select fairness and avoid time-based flakiness in tests.'
    ],
    body: [
      p('`select` waits until one of several channel operations can proceed. A send case is ready when the channel has buffer space or a receiver; a receive case is ready when a value is available or the channel is closed. If several cases are ready, the runtime chooses one pseudo-randomly, so a select is not a priority order. A `default` case runs immediately when no other case is ready, which turns select into a non-blocking check. Without default, select blocks until something happens.' ),
      p('The common shutdown pattern is a done channel: close it to broadcast cancellation to every goroutine selecting on it. A closed channel is always ready to receive, so every waiter wakes. A context is a richer version of the same idea with deadlines, values, and propagation. Use context for request-scoped cancellation and deadlines; use a plain done channel for a local, one-shot signal. Do not send a value to a done channel to cancel; close it so all waiters see the signal.' ),
      go(String.raw`package main

import "fmt"

func main() {
    ready := make(chan int, 1)
    ready <- 7
    select {
    case value := <-ready:
        fmt.Println("received", value)
    default:
        fmt.Println("nothing ready")
    }

    empty := make(chan int)
    select {
    case value := <-empty:
        fmt.Println(value)
    default:
        fmt.Println("empty")
    }
}`, 'The first select takes the ready value. The second channel is empty, so default runs immediately instead of blocking.'),
      p('A timeout is a select case on a timer. `time.After` returns a channel that fires once; `context.WithTimeout` combines a deadline with cancellation and is usually better for request-scoped work because it propagates to callees. A timeout is not a guarantee that the work stopped; it only stops the waiter. If the operation has side effects, pass the context down so it can observe cancellation. A goroutine that keeps working after the waiter timed out is a leak or a duplicate write waiting to happen.' ),
      go(String.raw`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    cancel()
    select {
    case <-ctx.Done():
        fmt.Println(ctx.Err())
    case value := <-make(chan int):
        fmt.Println(value)
    }
}`, 'A canceled context closes Done, so the select takes that case immediately. Err reports context canceled.'),
      p('A timer in a loop is a common source of leaks and missed ticks. `time.After(d)` allocates a timer that cannot be stopped; placing it inside a long-running loop creates a new timer on every iteration, and before Go 1.23 the channel was not collected until it fired. Prefer `time.NewTimer` with `Stop`, or `time.NewTicker` with `defer ticker.Stop()` for a repeating signal. Select on the ticker, the work channel, and a done channel so the loop has one exit. A ticker delivers at most one pending tick; if the consumer falls behind, ticks are dropped rather than queued.' ),
      go(String.raw`package main

import (
    "fmt"
    "time"
)

func main() {
    ticker := time.NewTicker(10 * time.Millisecond)
    defer ticker.Stop()
    deadline := time.After(35 * time.Millisecond)
    ticks := 0
    for {
        select {
        case <-ticker.C:
            ticks++
        case <-deadline:
            fmt.Println(ticks)
            return
        }
    }
}`, 'A ticker supplies repeated events and a timer supplies the deadline. The loop has two exits, and Stop releases the ticker when main returns.'),
      p('Select fairness matters for tests. If two channels are ready, either case can win; a test that assumes a particular winner is flaky. Make one channel ready and the other empty to force a branch, or use a deterministic signal such as a closed done channel. For load balancing, do not rely on select to distribute work evenly; use a queue or a worker pool. Select is a control-flow primitive, not a scheduler policy.' ),
      p('A select with no cases (`select {}`) blocks forever. A select with only a default is a no-op that can spin the CPU if placed in a loop. A nil channel case is never ready, which can disable a branch: `var ch chan int; select { case <-ch: ...; case <-done: ... }` waits only on done. These are useful in state machines, but they are also easy to misread. Prefer explicit booleans or separate functions when the cases change dynamically.' ),
      runtimeTrap(String.raw`package main

import "fmt"

func main() {
    values := make(chan int)
    close(values)
    values <- 1
    fmt.Println(<-values)
}`, 'runtime panic: send on closed channel. Closing means “no more sends”; a select cannot make a closed channel writable.'),
      note('Prefer cancellation over timeouts in libraries', 'A library function should accept a context and let the caller choose the deadline. Hard-coding a timeout inside a library makes it impossible to use for a slower batch job and hides the policy from the caller. At an application boundary, choose a deadline from the request’s service-level objective, pass it down, and handle `context.DeadlineExceeded` distinctly from `context.Canceled`. A timeout is a policy; cancellation is a mechanism.', 'note'),
      quiz('What happens when several select cases are ready?', ['The first case always wins', 'One is chosen pseudo-randomly', 'All ready cases run', 'The program panics'], 1, 'Select chooses among ready cases pseudo-randomly to avoid starvation and priority assumptions.'),
      quiz('What does a default case do?', ['Waits forever', 'Runs immediately when no other case is ready', 'Cancels the select', 'Closes the channels'], 1, 'Default makes select non-blocking; it runs when no communication can proceed.'),
      quiz('Why close a done channel instead of sending one value?', ['Closing is faster', 'Closing wakes every receiver, broadcasting cancellation', 'Sending panics', 'Closing preserves the value'], 1, 'A closed channel is ready for every receiver, so all waiters observe the signal.'),
      lab(
        'Deep Lab · Non-blocking check',
        'Select on an empty int channel with a default that prints `empty`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Select on an empty int channel with a default that prints 'empty'.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'empty',
        ['The channel has no sender.', 'Default runs because the receive is not ready.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    ch := make(chan int)\n    select {\n    case value := <-ch:\n        fmt.Println(value)\n    default:\n        fmt.Println("empty")\n    }\n}'
    )
    ],
    underHood: 'The runtime maintains wait queues for senders and receivers. A select builds a list of cases, checks readiness, and if none are ready, parks the goroutine on every case’s queue. When one case becomes ready, the goroutine is woken and the other queue entries are removed. The random choice among ready cases uses a fast pseudorandom source. A closed channel is always ready, so a select on a closed done channel never blocks.',
    compare: 'Rust’s `select!` macro combines futures and supports biased or fair modes; JavaScript’s `Promise.race` resolves the first settled promise but does not cancel the others; Erlang’s `receive` scans a mailbox with pattern matching. Go’s select is a low-level channel operation with no built-in priority. Fairness is intentionally unspecified, which keeps the runtime simple and forces designs not to depend on ordering.',
    retrieval: {
      prompt: 'You need to wait for a result or a cancellation, but not forever. Write the shape of the select and explain what happens to the losing case.',
      answer: 'Use `select { case result := <-results: ...; case <-ctx.Done(): return ctx.Err() }`. If the context is canceled first, the result case remains registered but the goroutine returns; the producer must also observe the same context or it may block forever trying to send. The losing case is not canceled automatically. Cancellation must be propagated to the work, not just to the waiter.',
      hint: 'The select stops waiting; it does not stop the producer.'
    },
    drill: [
      'Write a non-blocking receive with default.',
      'Write a done-channel shutdown and close it from another goroutine.',
      'Use context.WithTimeout around a blocking operation and check the error.',
      'Create two ready channels and observe different select winners across runs.'
    ],
    agenda: [
      'Minutes 0–20: run the ready/default example and explain each branch.',
      'Minutes 20–45: build a done-channel broadcast with two waiters.',
      'Minutes 45–70: replace a polling loop with select and a context.',
      'Minutes 70–95: solve select-first and test ready, empty, and closed cases.',
      'Minutes 95–120: answer the retrieval prompt and remove one time-based flaky test.'
    ],
    book: 'chapter 8.7 and the context package documentation',
    checkpoint: checkpoint(
      'Cancel a context, then select on Done and print its error.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Cancel a context, then select on Done and print its error.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'context canceled',
      ['cancel closes Done.', 'ctx.Err reports why the context ended.'],
      'package main\n\nimport (\n    "context"\n    "fmt"\n)\n\nfunc main() {\n    ctx, cancel := context.WithCancel(context.Background())\n    cancel()\n    <-ctx.Done()\n    fmt.Println(ctx.Err())\n}'
    ),
    problem: 'god-select-first'
  }),

  seminar({
    id: 'god-22-sync',
    number: 22,
    title: 'Mutexes, atomics, and the cost of sharing',
    summary: 'Protect shared state with the smallest correct primitive, avoid copying locks, and know when atomic operations are enough.',
    tags: ['Mutex', 'RWMutex', 'Atomics', 'Data races'],
    objectives: [
      'Protect a shared invariant with a mutex and a clear critical section.',
      'Choose between Mutex, RWMutex, and atomic operations.',
      'Detect and reason about data races without relying on timing.'
    ],
    body: [
      p('A data race occurs when two goroutines access the same memory concurrently, at least one access is a write, and there is no synchronization. The result is undefined: the program may print a stale value, a torn value, or appear to work for months. The race detector (`go test -race`, `go run -race`) instruments memory accesses and reports conflicting pairs. It only sees races that occur during the run, so a clean run is evidence, not proof. Design synchronization into the ownership model rather than chasing symptoms.' ),
      p('`sync.Mutex` protects a critical section. Lock before reading or writing the shared invariant, unlock with `defer` when the section can return early, and keep the section small. A mutex protects data, not a function; every access to the protected fields must take the same lock. A common bug is to lock in the writer and forget the reader. Another is to copy a struct containing a mutex, which creates two independent locks guarding the same conceptual data. Keep the mutex unexported and the fields private.' ),
      go(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var mu sync.Mutex
    total := 0
    var wg sync.WaitGroup
    for i := 0; i < 100; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            mu.Lock()
            total++
            mu.Unlock()
        }()
    }
    wg.Wait()
    fmt.Println(total)
}`, 'Every increment is inside the same critical section, so all 100 updates are visible and no increment is lost.'),
      p('`sync.RWMutex` allows multiple readers or one writer. It helps when reads dominate and the critical section is long enough that contention matters. It is not automatically faster: it has more bookkeeping, and a writer can starve under a steady stream of readers (Go’s implementation blocks new readers once a writer is waiting, which reduces but does not eliminate the trade-off). Start with Mutex; measure before adding RWMutex. A short read of a map may be cheaper under a plain mutex than under an RWMutex.' ),
      go(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var once sync.Once
    var wg sync.WaitGroup
    for i := 0; i < 3; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            once.Do(func() {
                fmt.Println("initialized")
            })
        }()
    }
    wg.Wait()
}`, 'sync.Once guarantees the function runs exactly once, even when several goroutines call Do concurrently. The other callers wait for it to finish.'),
      p('Atomics are for simple, independent operations on a single word: counters, flags, and pointer swaps. `sync/atomic` provides typed functions such as `AddInt64`, `LoadInt64`, `CompareAndSwapInt64`, and `atomic.Pointer[T]`. An atomic does not protect a multi-field invariant. If two fields must change together, a mutex is the correct tool. Atomic operations are also not a memory barrier for unrelated data in the way beginners expect; the Go memory model defines their synchronization semantics, and complex lock-free designs need proof, not intuition.' ),
      p('Channels and mutexes solve different shapes. A channel transfers ownership of a value from one goroutine to another; a mutex lets several goroutines share a value under a protocol. A cache is usually a map plus a mutex; a pipeline is usually channels. A counter can be an atomic. Mixing all three in one type is a sign that the ownership model is unclear. Pick the primitive that matches the invariant, document the protocol, and keep the critical section visible.' ),
      runtimeTrap(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var mu sync.Mutex
    mu.Unlock()
    fmt.Println("unlocked")
}`, 'runtime panic: sync: unlock of unlocked mutex. A mutex is not a lock that can be released by a different owner; the unlock must match a successful lock in the same goroutine.'),
      note('Never copy a lock', 'A `sync.Mutex` must not be copied after first use. Copying a struct that contains a mutex creates a second lock that does not exclude the first. Pass such a struct by pointer, keep it behind a constructor, and run `go vet` to catch obvious copies. The same applies to `sync.WaitGroup`, `sync.Once`, and `strings.Builder`. A `noCopy` marker helps tooling, but the design should make the address stable.', 'warn'),
      quiz('What is a data race?', ['Two goroutines reading the same value', 'Concurrent access with a write and no synchronization', 'A goroutine that runs too long', 'A deadlock between two channels'], 1, 'A race requires concurrent access, at least one write, and no synchronization ordering the accesses.'),
      quiz('When is an atomic sufficient?', ['When several fields must change together', 'When updating one independent counter or flag', 'When protecting a map', 'When closing a channel'], 1, 'Atomics work for a single word or a single independent value. Multi-field invariants need a lock.'),
      quiz('Why is RWMutex not always faster than Mutex?', ['It forbids writes', 'It has more bookkeeping and contention trade-offs', 'It cannot be used with goroutines', 'It allocates on every read'], 1, 'RWMutex adds reader/writer accounting; for short critical sections a plain mutex may be cheaper.'),
      lab(
        'Deep Lab · Atomic counter',
        'Use sync/atomic to add 2 from three goroutines, wait, and print 6.',
        'package main\n\nimport (\n    "fmt"\n    "sync"\n    "sync/atomic"\n)\n\nfunc main() {\n    var total int64\n    var wg sync.WaitGroup\n    for i := 0; i < 3; i++ {\n        wg.Add(1)\n        go func() {\n            defer wg.Done()\n            // Add 2 atomically.\n        }()\n    }\n    wg.Wait()\n    fmt.Println(atomic.LoadInt64(&total))\n}',
        '6',
        ['Use atomic.AddInt64(&total, 2).', 'Wait before loading the final value.'],
        'package main\n\nimport (\n    "fmt"\n    "sync"\n    "sync/atomic"\n)\n\nfunc main() {\n    var total int64\n    var wg sync.WaitGroup\n    for i := 0; i < 3; i++ {\n        wg.Add(1)\n        go func() {\n            defer wg.Done()\n            atomic.AddInt64(&total, 2)\n        }()\n    }\n    wg.Wait()\n    fmt.Println(atomic.LoadInt64(&total))\n}',
        'The atomic add is a single indivisible operation, so no increment is lost. For a multi-field total, a mutex would be required instead.'
      )
    ],
    underHood: 'A Mutex has a fast path using an atomic compare-and-swap and a slow path that parks the goroutine. Uncontended locks are cheap; contended locks involve the scheduler. RWMutex tracks reader count and a waiting writer. Atomics compile to CPU atomic instructions with memory ordering appropriate to the architecture. The race detector uses shadow memory and happens-before tracking; it reports a pair of conflicting accesses and the stacks that produced them.',
    compare: 'Java’s synchronized and java.util.concurrent provide reentrant locks and concurrent collections; Rust’s Mutex<T> ties the lock to the data it protects; C++ offers atomics with explicit memory ordering. Go’s Mutex is not tied to the data and is not reentrant, so the programmer must maintain the association. Atomics are available but low-level; channels offer a higher-level ownership transfer.',
    retrieval: {
      prompt: 'A struct has two int fields that must always sum to 100. A goroutine updates both under a mutex, but readers read each field without the lock. Explain the race and the repair.',
      answer: 'Each field write races with the unsynchronized reads, and a reader can observe one field updated and the other not, breaking the invariant. Every access to either field must use the same mutex, including reads. The repair is to lock around the pair of reads, or expose a method that returns both values under one lock. Atomics on each field would not preserve the pair invariant.',
      hint: 'The invariant spans two words; one lock must cover both.'
    },
    drill: [
      'Run a shared counter without a lock under -race and read the report.',
      'Fix it with a Mutex and keep the critical section minimal.',
      'Replace the Mutex with an atomic and explain what changed.',
      'Copy a struct containing a Mutex and observe go vet’s warning.'
    ],
    agenda: [
      'Minutes 0–20: run the mutex counter and trace the critical section.',
      'Minutes 20–45: create a race, run -race, and map the report to the code.',
      'Minutes 45–70: use sync.Once for initialization and explain the wait.',
      'Minutes 70–95: solve transfer and choose the smallest correct primitive.',
      'Minutes 95–120: answer the retrieval prompt and review one type for copied locks.'
    ],
    book: 'chapter 9.2–9.4, plus the sync and sync/atomic documentation',
    checkpoint: checkpoint(
      'Use a mutex to add 3 to a shared counter from one goroutine, wait, and print 3.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Use a mutex to add 3 to a shared counter from one goroutine, wait, and print 3.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '3',
      ['Lock before the write.', 'Unlock after it, and wait before printing.'],
      'package main\n\nimport (\n    "fmt"\n    "sync"\n)\n\nfunc main() {\n    var mu sync.Mutex\n    total := 0\n    var wg sync.WaitGroup\n    wg.Add(1)\n    go func() {\n        defer wg.Done()\n        mu.Lock()\n        total += 3\n        mu.Unlock()\n    }()\n    wg.Wait()\n    fmt.Println(total)\n}'
    ),
    problem: 'god-transfer'
  }),

  seminar({
    id: 'god-23-context',
    number: 23,
    title: 'Context is a request lifetime, not a bag of values',
    summary: 'Propagate cancellation and deadlines through call chains, use values sparingly, and never store a context in a struct.',
    tags: ['Context', 'Cancellation', 'Deadlines', 'Propagation'],
    objectives: [
      'Pass context as the first parameter and honor cancellation in blocking work.',
      'Use deadlines and values without turning context into global state.',
      'Distinguish cancellation from deadline exceeded and propagate both.'
    ],
    body: [
      p('A context carries a deadline, a cancellation signal, and a small set of request-scoped values across API boundaries. It is created at the edge of a request and passed down through every function that may block. The convention is `func Do(ctx context.Context, ...)`: context first, named ctx, never stored in a struct. A context is a tree; canceling a parent cancels all its children. The `Done` channel closes when the context is canceled or its deadline passes, and `Err` explains why.' ),
      p('Always call the cancel function returned by `WithCancel`, `WithTimeout`, or `WithDeadline`, even if the operation succeeds. The cancel releases resources associated with the context. Use `defer cancel()` in the function that creates it. If the context is passed in from a caller, do not cancel it yourself; the caller owns its lifetime. A server should derive a request context and cancel it when the handler returns. A client should derive a context from the caller’s context so cancellation propagates outward.' ),
      go(String.raw`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    cancel()
    fmt.Println(ctx.Err())

    child, childCancel := context.WithCancel(ctx)
    defer childCancel()
    fmt.Println(child.Err())
}`, 'Canceling the parent cancels the child. Err reports context canceled for both.'),
      p('A deadline is a cancellation with a reason. `context.WithTimeout(parent, 2*time.Second)` creates a child that is canceled automatically at the deadline. `ctx.Err()` returns `context.DeadlineExceeded` for the timeout and `context.Canceled` for an explicit cancel. Handle them differently: a canceled request may be the client going away, while a deadline may indicate a slow dependency. Do not treat every context error as a 500; map cancellation to a client-visible 499-style response or no response, and deadline to a timeout status.' ),
      go(String.raw`package main

import (
    "context"
    "fmt"
)

type key struct{}

func main() {
    ctx := context.WithValue(context.Background(), key{}, "request-7")
    value, ok := ctx.Value(key{}).(string)
    fmt.Println(value, ok)
}`, 'A private key type prevents collisions with other packages. The value is request-scoped data, not a configuration channel.'),
      p('Context values are for request-scoped metadata that crosses API boundaries: a request ID, a trace span, an authenticated principal. They are not for optional parameters, database handles, loggers, or configuration. A value should be immutable, small, and safe to share. Use an unexported key type to avoid collisions; a string key from another package can be overwritten. Do not use context to avoid passing a dependency explicitly. If a function needs a store, pass the store; if it needs a request ID, context is reasonable.' ),
      p('Honoring cancellation requires checking it in long-running work. A loop should select on `ctx.Done()` or check `ctx.Err()` at safe boundaries. A blocking call should receive the context if the API supports it. A goroutine started by a request should receive the request context and stop when it is canceled. Ignoring the context and finishing the work anyway defeats the purpose: the caller has already given up, and the work may be wasted or cause a duplicate side effect.' ),
      p('Cancellation has a reason, and the reason can be richer than a sentinel. `context.WithCancelCause` records a cause that `context.Cause(ctx)` returns, while `ctx.Err()` remains `context.Canceled`. That lets a handler report “shutdown” or “superseded by a newer request” without losing the standard cancellation contract. `context.AfterFunc` registers a function to run when a context is done and returns a stop function; it is useful for cleanup that must happen even when the caller never reaches the normal exit path. Both APIs keep context as a lifetime signal rather than a general event bus.' ),
      go(String.raw`package main

import (
    "context"
    "errors"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancelCause(context.Background())
    cancel(errors.New("superseded"))
    fmt.Println(ctx.Err())
    fmt.Println(context.Cause(ctx))
}`, 'Err reports the standard cancellation value; Cause preserves the application reason. The two answer different questions.'),
      go(String.raw`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    done := make(chan struct{})
    stop := context.AfterFunc(ctx, func() { close(done) })
    cancel()
    <-done
    fmt.Println(stop())
}`, 'AfterFunc runs the cleanup when the context ends. stop returns false when the function has already run, which makes shutdown coordination explicit.'),
      p('A server has two different stopping tools. `Shutdown` stops accepting new connections and waits for active handlers, bounded by the context you pass. `Close` immediately closes listeners and connections, including active ones. Use Shutdown for a normal deploy or SIGTERM, and Close only for a hard deadline or a test cleanup. `http.Server.BaseContext` supplies the parent context for every request, which is where a process-wide cancellation signal can enter. Background workers should receive a context derived from the same root, not from an individual request, so they drain or stop in the same lifecycle.' ),
      quiz('What does context.Cause add to ctx.Err()?', ['A stack trace', 'The application-specific reason passed to WithCancelCause', 'A new deadline', 'A copy of the parent context'], 1, 'Err remains Canceled; Cause returns the first non-nil cause recorded for the cancellation.'),
      broken(String.raw`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel()
    defer cancel()
    fmt.Println(ctx)
}`, 'compile error: not enough arguments in call to context.WithCancel. It needs a parent context; Background or TODO is the root.'),
      note('Never store a context in a struct', 'A context describes one call’s lifetime. Storing it in a long-lived struct makes the lifetime ambiguous and encourages using a canceled context after the request ends. Pass it to each method that needs it. The same rule applies to `context.Context` fields in configuration objects and clients: keep the context at the call site, not in the object. A constructor may accept a context for one-time setup, but it should not retain it.', 'warn'),
      quiz('Where should context be placed in a function signature?', ['Last parameter', 'First parameter, named ctx', 'Inside a struct', 'As a global variable'], 1, 'Context is conventionally the first parameter so it is visible at every call site and can be threaded through the chain.'),
      quiz('What does context.DeadlineExceeded mean?', ['The caller canceled explicitly', 'The deadline passed', 'The context has no value', 'The goroutine panicked'], 1, 'DeadlineExceeded is the error for an expired deadline; Canceled is an explicit cancellation.'),
      quiz('When is context.WithValue appropriate?', ['For database connections', 'For request-scoped metadata with a private key', 'For optional function arguments', 'For global configuration'], 1, 'Values are for small request-scoped metadata, not dependencies or configuration.'),
      lab(
        'Deep Lab · Cancel and observe',
        'Create a cancelable context, cancel it, wait for Done, and print its error.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Create a cancelable context, cancel it, wait for Done, and print its error.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        'context canceled',
        ['Call cancel before reading Err.', 'ctx.Err() is available after Done is closed.'],
        'package main\n\nimport (\n    "context"\n    "fmt"\n)\n\nfunc main() {\n    ctx, cancel := context.WithCancel(context.Background())\n    cancel()\n    <-ctx.Done()\n    fmt.Println(ctx.Err())\n}',
        'Cancellation closes Done and records the reason. Every child context derived from this one is canceled too.'
      )
    ],
    underHood: 'A context is an immutable node in a tree. Cancel creates a child with a done channel and a list of children; canceling walks the tree and closes each done channel once. WithTimeout uses a timer that calls cancel. Value lookup walks up the parent chain until it finds the key. A context with no deadline or cancellation is never done. The `Done` channel may be nil for Background and TODO, which is why selecting on it in a loop requires care.',
    compare: 'Java uses thread interruption and executor shutdown; Rust’s tokio uses cancellation tokens and dropping futures; Python’s asyncio uses tasks and cancellation. Go’s context is explicit and passed through every call, which makes propagation visible but verbose. The discipline is strict: first parameter, no struct storage, always cancel.',
    retrieval: {
      prompt: 'A handler creates a context with a 2-second timeout, calls a database query, and returns when the query finishes in 500 ms. What must it do with the cancel function, and why?',
      answer: 'It must call cancel (usually `defer cancel()`) even though the query succeeded. The cancel releases the timer and any child-context resources immediately instead of waiting for the deadline. Not calling it leaks resources until the deadline and can keep the context tree alive. The defer should be placed immediately after WithTimeout, before the query.',
      hint: 'The timer and child registration outlive a successful call unless canceled.'
    },
    drill: [
      'Create a child context and cancel the parent; observe the child’s Err.',
      'Use WithTimeout around a channel receive and handle DeadlineExceeded.',
      'Store a request ID under a private key and retrieve it with a type assertion.',
      'Remove a context field from a struct and pass it as a parameter instead.'
    ],
    agenda: [
      'Minutes 0–20: run the parent/child cancellation example.',
      'Minutes 20–45: build a timeout around a blocking receive and compare error values.',
      'Minutes 45–70: use a private context key for a request ID.',
      'Minutes 70–95: solve deadline-class and test canceled, expired, and live contexts.',
      'Minutes 95–120: answer the retrieval prompt and audit one API for context misuse.'
    ],
    book: 'chapter 8.9 and the context package documentation; read “Go Concurrency Patterns: Context”',
    checkpoint: checkpoint(
      'Create a cancelable context, cancel it, and print `context canceled`.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Create a cancelable context, cancel it, and print 'context canceled'.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      'context canceled',
      ['cancel records the cancellation reason.', 'Err returns it immediately after cancel.'],
      'package main\n\nimport (\n    "context"\n    "fmt"\n)\n\nfunc main() {\n    ctx, cancel := context.WithCancel(context.Background())\n    cancel()\n    fmt.Println(ctx.Err())\n}'
    ),
    problem: 'god-deadline-class'
  }),

  seminar({
    id: 'god-24-concurrency-patterns',
    number: 24,
    title: 'Pipelines, fan-out, and bounded work',
    summary: 'Compose stages with channels, bound concurrency, propagate errors and cancellation, and shut a pipeline down without leaks.',
    tags: ['Pipelines', 'Worker pools', 'Fan-in', 'Backpressure'],
    objectives: [
      'Build a pipeline whose stages own their channels and close them on completion.',
      'Bound concurrency with a worker pool and preserve result ordering when needed.',
      'Propagate cancellation and errors through a multi-stage design.'
    ],
    body: [
      p('A pipeline is a sequence of stages connected by channels. Each stage receives values, transforms them, and sends results. The producer owns the input channel and closes it; each stage owns its output channel and closes it when its input is exhausted. A stage should not close a channel it does not own. This ownership rule makes shutdown compositional: closing the source eventually closes every downstream channel, and a range loop terminates naturally. Cancellation adds a done channel or context so a stage can stop early without draining everything.' ),
      p('Fan-out runs several workers on the same input; fan-in merges several outputs into one. Fan-out increases throughput when the work is CPU-heavy or I/O-bound and the input can be partitioned. Fan-in needs a WaitGroup to close the merged channel after all producers finish. Preserve ordering only if the contract requires it; otherwise let results arrive as they finish. If ordering matters, attach an index and reorder at the end, or use one worker. Concurrency should be a performance decision, not an assumption about correctness.' ),
      go(String.raw`package main

import "fmt"

func generate(limit int) <-chan int {
    out := make(chan int)
    go func() {
        defer close(out)
        for i := 1; i <= limit; i++ {
            out <- i
        }
    }()
    return out
}

func square(in <-chan int) <-chan int {
    out := make(chan int)
    go func() {
        defer close(out)
        for value := range in {
            out <- value * value
        }
    }()
    return out
}

func main() {
    total := 0
    for value := range square(generate(4)) {
        total += value
    }
    fmt.Println(total)
}`, 'Each stage owns its output and closes it. The final range terminates when square closes its channel.'),
      p('A worker pool bounds the number of goroutines doing expensive work. Create a fixed number of workers, feed them from a jobs channel, and collect results on a results channel. Close jobs when no more work will be sent; workers exit when jobs is closed; a WaitGroup closes results after the last worker exits. This is fan-out plus fan-in. The pool size should come from a measured resource budget (CPU cores, database connections, memory), not from “more is faster.” An unbounded pool is a denial-of-service waiting to happen.' ),
      go(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    jobs := make(chan int)
    results := make(chan int)
    var workers sync.WaitGroup

    for i := 0; i < 3; i++ {
        workers.Add(1)
        go func() {
            defer workers.Done()
            for job := range jobs {
                results <- job * 2
            }
        }()
    }

    go func() {
        for i := 1; i <= 4; i++ {
            jobs <- i
        }
        close(jobs)
    }()

    go func() {
        workers.Wait()
        close(results)
    }()

    total := 0
    for value := range results {
        total += value
    }
    fmt.Println(total)
}`, 'Three workers consume jobs; a separate goroutine closes results after all workers exit. The total is 2+4+6+8 = 20.'),
      p('Backpressure is the signal that a consumer is slower than a producer. An unbuffered channel applies it immediately: the producer blocks until the consumer is ready. A buffered channel absorbs bursts but eventually fills. If the producer must never block, it needs a bounded queue with a drop policy, which is a different product decision. Do not solve backpressure by making the buffer enormous; that converts a latency problem into a memory problem. Measure queue depth and time spent blocked.' ),
      p('Errors in a pipeline need a plan. A stage can send a result struct containing value and error, send errors on a separate channel, or cancel the whole pipeline and return the first error. The first is easiest to reason about for per-item failures; the second keeps the value channel clean; the third is appropriate when any failure invalidates the whole batch. Whichever you choose, ensure every channel has an owner that closes it and every goroutine has an exit. A pipeline that leaks one goroutine per request is worse than a slower synchronous version.' ),
      broken(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var wg sync.WaitGroup
    wg.Wait(1)
    fmt.Println("done")
}`, 'compile error: too many arguments in call to wg.Wait. Wait takes no arguments; Add and Done manage the count.'),
      note('Close the source, not every stage', 'If each stage closes its own output when its input closes, closing the source is enough to shut the whole pipeline down. Do not have a downstream stage close an upstream channel. If a stage returns early because of cancellation, it must still arrange for its input to be drained or for the producer to be canceled; otherwise the producer can block forever on a send nobody will receive.', 'note'),
      quiz('Who should close a pipeline stage’s output channel?', ['The consumer', 'The stage that owns and writes it', 'The first stage only', 'A global cleanup goroutine'], 1, 'The writer owns the channel and closes it when it will write no more; consumers range and exit.'),
      quiz('Why bound a worker pool?', ['To make channels faster', 'To limit resource use and avoid unbounded concurrency', 'To preserve order automatically', 'To avoid using a WaitGroup'], 1, 'A fixed pool caps concurrent work; unbounded goroutines can exhaust CPU, memory, or connections.'),
      quiz('What is backpressure?', ['A channel buffer overflow', 'A signal that the consumer is slower than the producer', 'A deadlock in select', 'A runtime panic'], 1, 'Blocking or queue limits tell the producer to slow down; ignoring it turns latency into memory growth.'),
      lab(
        'Deep Lab · Fan in two channels',
        'Send 1 on one channel and 2 on another, then select/receive both and print their sum.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Send 1 on one channel and 2 on another, then select/receive both and print their sum.\n    fmt.Println(\"TODO: finish the lab\")\n}",
        '3',
        ['Receive from a and b separately.', 'Add the two values.'],
        'package main\n\nimport "fmt"\n\nfunc main() {\n    a := make(chan int, 1)\n    b := make(chan int, 1)\n    a <- 1\n    b <- 2\n    fmt.Println(<-a + <-b)\n}',
        'Two independent sources can be merged by receiving from each and combining. A real fan-in uses a goroutine per source and a WaitGroup to close the merged channel.'
      )
    ],
    underHood: 'Each channel send and receive is a synchronization point. A pipeline’s throughput is limited by its slowest stage and by the buffer between stages. The scheduler may run stages on different threads, so shared state must be synchronized even if the stages look sequential. A blocked send parks the goroutine, so a bounded pool can have many queued goroutines waiting for a turn. The race detector is essential when stages share a cache or a result slice.',
    compare: 'Unix pipes are byte streams with backpressure from the OS; Java’s ForkJoinPool and Rust’s rayon express data parallelism; Erlang builds supervision trees around processes. Go’s pipelines use typed channels and explicit ownership, which makes shutdown visible but manual. There is no built-in supervisor; you build the lifecycle with close, WaitGroup, and context.',
    retrieval: {
      prompt: 'A pipeline has a generator, three workers, and a collector. Where do you close jobs and results, and what breaks if you close results in the collector?',
      answer: 'The producer closes jobs after sending all work. A separate goroutine waits for all workers to finish and then closes results. If the collector closes results, a worker may still send on it and panic with send on closed channel. The collector should only receive until results is closed. Ownership follows the writer, and the WaitGroup is what makes the closing safe.',
      hint: 'Who writes the channel, and who knows when all writers are done?'
    },
    drill: [
      'Build a two-stage pipeline and close the source to terminate it.',
      'Add a worker pool with a fixed size and collect results.',
      'Introduce an error result and decide whether to cancel the batch.',
      'Run the worker pool under -race with a shared cache.'
    ],
    agenda: [
      'Minutes 0–20: run the generate/square pipeline and trace channel ownership.',
      'Minutes 20–45: add a worker pool and collect partial results.',
      'Minutes 45–70: add cancellation and verify no goroutine is left sending.',
      'Minutes 70–95: solve pipeline-sum and test an empty pipeline and a single stage.',
      'Minutes 95–120: answer the retrieval prompt and sketch a shutdown protocol for a real service.'
    ],
    book: 'chapter 8.5–8.8 and the Go blog series on concurrency patterns',
    checkpoint: checkpoint(
      'Make a source channel with 1 and 2, sum it in a range loop, and print 3.',"package main\n\nimport \"fmt\"\n\nfunc main() {\n    // TODO: Make a source channel with 1 and 2, sum it in a range loop, and print 3.\n    fmt.Println(\"TODO: finish the checkpoint\")\n}",
      '3',
      ['Close the channel after sending both values.', 'Range until the channel is drained.'],
      'package main\n\nimport "fmt"\n\nfunc main() {\n    ch := make(chan int, 2)\n    ch <- 1\n    ch <- 2\n    close(ch)\n    total := 0\n    for value := range ch {\n        total += value\n    }\n    fmt.Println(total)\n}'
    ),
    problem: 'god-pipeline-sum'
  })
];
