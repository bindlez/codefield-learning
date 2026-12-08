import { authoredProblem } from '../building-blocks.js';

export const problems = [
  authoredProblem({
    language: 'rust',
    id: 'rsd-16-path-report',
    title: 'Report the broken paths',
    statement: 'Each log line starts with a level and may have a path after it. Count the lines whose first word is ERROR and the number of distinct non-empty paths on those lines. Return "errors=N files=M".',
    difficulty: 'Medium',
    functionName: 'pathReport',
    params: [{ name: 'lines', type: 'string[]' }],
    returns: { type: 'string' },
    tags: ['Rust', 'I/O', 'BTreeSet', 'Parsing'],
    examples: [{ input: 'lines = ["ERROR /a", "INFO /b", "ERROR /a", "ERROR /c"]', output: '"errors=3 files=2"' }],
    hints: ['Use split_whitespace so leading spaces do not matter.', 'BTreeSet gives distinct paths and deterministic counting.'],
    starter: 'impl Solution {\n    pub fn path_report(lines: Vec<String>) -> String {\n        todo!()\n    }\n}',
    solution: String.raw`use std::collections::BTreeSet;

impl Solution {
    pub fn path_report(lines: Vec<String>) -> String {
        let mut errors = 0;
        let mut files = BTreeSet::new();
        for line in lines {
            let mut parts = line.split_whitespace();
            let level = parts.next().unwrap_or("");
            let path = parts.next().unwrap_or("");
            if level == "ERROR" {
                errors += 1;
                if !path.is_empty() {
                    files.insert(path.to_string());
                }
            }
        }
        format!("errors={} files={}", errors, files.len())
    }
}`,
    tests: [
      { args: [['ERROR /a', 'INFO /b', 'ERROR /a', 'ERROR /c']], expected: 'errors=3 files=2' },
      { args: [[]], expected: 'errors=0 files=0' },
      { args: [[' ERROR /x ', 'WARN /y', 'ERROR']], expected: 'errors=2 files=1' }
    ]
  }),

  authoredProblem({
    language: 'rust',
    id: 'rsd-17-thread-chunks',
    title: 'Chunk maxima',
    statement: 'Split the values into consecutive chunks of the given size and compute each chunk maximum in a bounded worker pool. Start at most one worker per available core, hand out chunk indices through an AtomicUsize, and return the maxima in chunk order. A size of zero or less returns an empty list.',
    difficulty: 'Medium',
    functionName: 'chunkMaxima',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'size', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Threads', 'Worker pool', 'Atomics'],
    examples: [{ input: 'values = [4, 1, 7, 3, 9], size = 2', output: '[4, 7, 9]' }],
    hints: ['Compute the chunk count first, then spawn no more workers than chunks or available cores.', 'Each worker claims the next chunk with an atomic fetch_add and writes its maximum into a shared results vector.'],
    starter: 'impl Solution {\n    pub fn chunk_maxima(values: Vec<i32>, size: i32) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};

impl Solution {
    pub fn chunk_maxima(values: Vec<i32>, size: i32) -> Vec<i32> {
        if size <= 0 {
            return Vec::new();
        }
        let chunk_size = size as usize;
        let chunk_count = (values.len() + chunk_size - 1) / chunk_size;
        if chunk_count == 0 {
            return Vec::new();
        }
        let workers = std::thread::available_parallelism()
            .map(|count| count.get())
            .unwrap_or(1)
            .min(chunk_count);
        let data = Arc::new(values);
        let next = Arc::new(AtomicUsize::new(0));
        let maxima = Arc::new(Mutex::new(vec![0; chunk_count]));
        let mut handles = Vec::with_capacity(workers);
        for _ in 0..workers {
            let data = Arc::clone(&data);
            let next = Arc::clone(&next);
            let maxima = Arc::clone(&maxima);
            handles.push(std::thread::spawn(move || loop {
                let chunk = next.fetch_add(1, Ordering::Relaxed);
                if chunk >= chunk_count {
                    break;
                }
                let start = chunk * chunk_size;
                let end = (start + chunk_size).min(data.len());
                let maximum = *data[start..end].iter().max().unwrap();
                maxima.lock().unwrap()[chunk] = maximum;
            }));
        }
        for handle in handles {
            handle.join().unwrap();
        }
        let result = maxima.lock().unwrap().clone();
        result
    }
}`,
    tests: [
      { args: [[4, 1, 7, 3, 9], 2], expected: [4, 7, 9] },
      { args: [[1, 2, 3], 5], expected: [3] },
      { args: [[], 2], expected: [] },
      { args: [[5, 2], 0], expected: [] }
    ]
  }),

  authoredProblem({
    language: 'rust',
    id: 'rsd-18-atomic-meter',
    title: 'Meter with operations',
    statement: 'A meter starts at zero and is stored in an AtomicI32. Apply operations in order: "add N" increases it, "sub N" decreases it, and "reset" returns it to zero. N must be a non-negative integer; ignore negative or malformed amounts. Clamp at zero after every operation using a compare-exchange loop. Return the final value.',
    difficulty: 'Medium',
    functionName: 'meterFinal',
    params: [{ name: 'operations', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Atomics', 'State machine', 'Parsing'],
    examples: [{ input: 'operations = ["add 5", "sub 2", "reset", "add 3"]', output: '3' }],
    hints: ['Split each operation once.', 'Use load and compare_exchange_weak in a loop; retry when another writer changed the value.'],
    starter: 'impl Solution {\n    pub fn meter_final(operations: Vec<String>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`use std::sync::atomic::{AtomicI32, Ordering};

impl Solution {
    pub fn meter_final(operations: Vec<String>) -> i32 {
        let value = AtomicI32::new(0);
        for operation in operations {
            let mut parts = operation.split_whitespace();
            let kind = parts.next().unwrap_or("");
            let amount = parts.next().and_then(|part| part.parse::<i32>().ok()).unwrap_or(0);
            match kind {
                "add" | "sub" => {
                    let amount = amount.max(0);
                    let delta = if kind == "add" { amount } else { -amount };
                    loop {
                        let current = value.load(Ordering::Relaxed);
                        let next = (current.saturating_add(delta)).max(0);
                        if value.compare_exchange_weak(current, next, Ordering::Relaxed, Ordering::Relaxed).is_ok() {
                            break;
                        }
                    }
                }
                "reset" => value.store(0, Ordering::Relaxed),
                _ => {}
            }
        }
        value.load(Ordering::Relaxed)
    }
}`,
    tests: [
      { args: [['add 5', 'sub 2', 'reset', 'add 3']], expected: 3 },
      { args: [['sub 10', 'add 4']], expected: 4 },
      { args: [[]], expected: 0 },
      { args: [['add nope', 'add 7', 'reset']], expected: 0 },
      { args: [['add 3', 'sub -5']], expected: 3 }
    ]
  }),

  authoredProblem({
    language: 'rust',
    id: 'rsd-19-async-retry',
    title: 'Retry attempts',
    statement: 'The results list records whether each attempt succeeded. Write an `async fn` that awaits one yield per attempt and returns the number of attempts through the first success. Drive it with a minimal blocking executor whose waker parks and wakes correctly. If every attempt fails, return the length of the list. An empty list returns zero.',
    difficulty: 'Medium',
    functionName: 'retryCount',
    params: [{ name: 'results', type: 'boolean[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'Async', 'Future', 'Waker', 'Executor'],
    examples: [{ input: 'results = [false, false, true]', output: '3' }],
    hints: ['An async fn returns a Future; `.await` yields at each yield point.', 'The waker should set a flag and notify a Condvar. The executor parks until that flag is set, then polls again.'],
    starter: 'impl Solution {\n    pub fn retry_count(results: Vec<bool>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Condvar, Mutex};
use std::task::{Context, Poll, Wake, Waker};

struct YieldOnce(bool);

impl Future for YieldOnce {
    type Output = ();

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<()> {
        if self.0 {
            Poll::Ready(())
        } else {
            self.0 = true;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

struct Parker {
    ready: Mutex<bool>,
    condvar: Condvar,
}

impl Wake for Parker {
    fn wake(self: Arc<Self>) {
        *self.ready.lock().unwrap() = true;
        self.condvar.notify_one();
    }

    fn wake_by_ref(self: &Arc<Self>) {
        *self.ready.lock().unwrap() = true;
        self.condvar.notify_one();
    }
}

fn block_on<F: Future>(future: F) -> F::Output {
    let parker = Arc::new(Parker { ready: Mutex::new(false), condvar: Condvar::new() });
    let waker = Waker::from(Arc::clone(&parker));
    let mut context = Context::from_waker(&waker);
    let mut future = Box::pin(future);
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut context) {
            return value;
        }
        let mut ready = parker.ready.lock().unwrap();
        while !*ready {
            ready = parker.condvar.wait(ready).unwrap();
        }
        *ready = false;
    }
}

async fn retry_count_async(results: Vec<bool>) -> i32 {
    for (index, success) in results.iter().enumerate() {
        YieldOnce(false).await;
        if *success {
            return index as i32 + 1;
        }
    }
    results.len() as i32
}

impl Solution {
    pub fn retry_count(results: Vec<bool>) -> i32 {
        block_on(retry_count_async(results))
    }
}`,
    tests: [
      { args: [[false, false, true]], expected: 3 },
      { args: [[true]], expected: 1 },
      { args: [[false, false]], expected: 2 },
      { args: [[]], expected: 0 }
    ]
  }),

  authoredProblem({
    language: 'rust',
    id: 'rsd-20-unsafe-slice',
    title: 'Guarded window',
    statement: 'Return the values from start through the requested length, clamped to the bounds of the list. A negative start is treated as zero. A non-positive length or an out-of-range start returns an empty list. Implement the slice with one small unsafe block after the bounds checks, and state the invariant that makes it sound.',
    difficulty: 'Medium',
    functionName: 'readWindow',
    params: [{ name: 'values', type: 'integer[]' }, { name: 'start', type: 'integer' }, { name: 'length', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Unsafe', 'Slices', 'Bounds'],
    examples: [{ input: 'values = [10, 20, 30, 40], start = 1, length = 2', output: '[20, 30]' }],
    hints: ['Clamp start before converting it to usize.', 'After proving start < end <= len, ptr.add(start) and from_raw_parts are sound.'],
    starter: 'impl Solution {\n    pub fn read_window(values: Vec<i32>, start: i32, length: i32) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn read_window(values: Vec<i32>, start: i32, length: i32) -> Vec<i32> {
        if length <= 0 || values.is_empty() {
            return Vec::new();
        }
        let start = start.max(0) as usize;
        if start >= values.len() {
            return Vec::new();
        }
        let end = (start + length as usize).min(values.len());
        // The checks above prove start < end <= values.len(), so the pointer
        // range points into the live allocation and is correctly aligned.
        let window = unsafe {
            std::slice::from_raw_parts(values.as_ptr().add(start), end - start)
        };
        window.to_vec()
    }
}`,
    tests: [
      { args: [[10, 20, 30, 40], 1, 2], expected: [20, 30] },
      { args: [[1, 2, 3], -2, 2], expected: [1, 2] },
      { args: [[1, 2, 3], 5, 2], expected: [] },
      { args: [[1, 2, 3], 1, 0], expected: [] }
    ]
  }),

  authoredProblem({
    language: 'rust',
    id: 'rsd-s4-channel-pipeline',
    title: 'Partition work across workers',
    statement: 'Assign jobs to workers in round-robin order and return each worker total. Start one thread per worker, give each thread its own mpsc receiver, and send every job through the matching channel. A worker count of zero or less returns an empty list.',
    difficulty: 'Medium',
    functionName: 'partitionWork',
    params: [{ name: 'jobs', type: 'integer[]' }, { name: 'workers', type: 'integer' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Channels', 'Threads', 'Worker pool'],
    examples: [{ input: 'jobs = [1, 2, 3, 4, 5], workers = 2', output: '[9, 6]' }],
    hints: ['Create one mpsc channel per worker and move its receiver into the thread.', 'Drop every sender before joining, or the workers will wait forever.'],
    starter: 'impl Solution {\n    pub fn partition_work(jobs: Vec<i32>, workers: i32) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`use std::sync::mpsc;

impl Solution {
    pub fn partition_work(jobs: Vec<i32>, workers: i32) -> Vec<i32> {
        if workers <= 0 {
            return Vec::new();
        }
        let count = workers as usize;
        let mut senders = Vec::with_capacity(count);
        let mut handles = Vec::with_capacity(count);
        for _ in 0..count {
            let (sender, receiver) = mpsc::channel::<i32>();
            senders.push(sender);
            handles.push(std::thread::spawn(move || {
                let mut total = 0;
                while let Ok(job) = receiver.recv() {
                    total += job;
                }
                total
            }));
        }
        for (index, job) in jobs.into_iter().enumerate() {
            senders[index % count].send(job).unwrap();
        }
        drop(senders);
        handles.into_iter().map(|handle| handle.join().unwrap()).collect()
    }
}`,
    tests: [
      { args: [[1, 2, 3, 4, 5], 2], expected: [9, 6] },
      { args: [[], 3], expected: [0, 0, 0] },
      { args: [[7], 0], expected: [] },
      { args: [[4, 8, 12], 3], expected: [4, 8, 12] }
    ]
  }),

  authoredProblem({
    language: 'rust',
    id: 'rsd-s4-ffi-layout',
    title: 'C layout size',
    statement: 'Given C field types in declaration order, compute the total size of a repr(C) struct. Each field is u8, u16, u32, or u64; unknown types count as u8. Each field starts at the next multiple of its alignment, and the total is rounded up to the largest alignment.',
    difficulty: 'Hard',
    functionName: 'layoutSize',
    params: [{ name: 'fields', type: 'string[]' }],
    returns: { type: 'integer' },
    tags: ['Rust', 'FFI', 'Layout', 'Alignment'],
    examples: [{ input: 'fields = ["u8", "u32", "u8"]', output: '12' }],
    hints: ['Track offset and the maximum alignment separately.', 'Round the final offset up to the maximum alignment.'],
    starter: 'impl Solution {\n    pub fn layout_size(fields: Vec<String>) -> i32 {\n        todo!()\n    }\n}',
    solution: String.raw`impl Solution {
    pub fn layout_size(fields: Vec<String>) -> i32 {
        fn round_up(value: i32, alignment: i32) -> i32 {
            (value + alignment - 1) / alignment * alignment
        }

        let mut offset = 0;
        let mut max_alignment = 1;
        for field in fields {
            let (size, alignment) = match field.as_str() {
                "u16" => (2, 2),
                "u32" => (4, 4),
                "u64" => (8, 8),
                _ => (1, 1),
            };
            offset = round_up(offset, alignment) + size;
            max_alignment = max_alignment.max(alignment);
        }
        round_up(offset, max_alignment)
    }
}`,
    tests: [
      { args: [['u8', 'u32', 'u8']], expected: 12 },
      { args: [[]], expected: 0 },
      { args: [['u64', 'u8']], expected: 16 },
      { args: [['u8', 'u16', 'u8']], expected: 6 }
    ]
  }),

  authoredProblem({
    language: 'rust',
    id: 'rsd-s4-perf-dedup',
    title: 'Dedup without sorting',
    statement: 'Remove duplicates while keeping the first occurrence of each value. The input may be unsorted. Return the values in their original order.',
    difficulty: 'Medium',
    functionName: 'dedupValues',
    params: [{ name: 'values', type: 'integer[]' }],
    returns: { type: 'integer[]' },
    tags: ['Rust', 'Performance', 'HashSet', 'Ordering'],
    examples: [{ input: 'values = [3, 1, 3, 2, 1]', output: '[3, 1, 2]' }],
    hints: ['A HashSet remembers what has been seen.', 'Push to the result only when insert returns true.'],
    starter: 'impl Solution {\n    pub fn dedup_values(values: Vec<i32>) -> Vec<i32> {\n        todo!()\n    }\n}',
    solution: String.raw`use std::collections::HashSet;

impl Solution {
    pub fn dedup_values(values: Vec<i32>) -> Vec<i32> {
        let mut seen = HashSet::new();
        let mut result = Vec::new();
        for value in values {
            if seen.insert(value) {
                result.push(value);
            }
        }
        result
    }
}`,
    tests: [
      { args: [[3, 1, 3, 2, 1]], expected: [3, 1, 2] },
      { args: [[]], expected: [] },
      { args: [[5, 5, 5]], expected: [5] },
      { args: [[-1, 0, -1, 2]], expected: [-1, 0, 2] }
    ]
  })
];
