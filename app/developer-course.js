import {curriculum} from './curriculum.js';
import {lessonSolutions} from './lesson-solutions.js';
import {rustLessonSolutions} from './lesson-rust-solutions.js';
import {goLessonSolutions} from './lesson-go-solutions.js';
import {lessonLanguageNotes} from './lesson-language-notes.js';

const paths={
  python:{
    name:'Python',docs:'https://docs.python.org/3/tutorial/',starter:'# Build your solution here\n',
    labs:[
      ['Iterators and generators','A generator pauses at yield. Its caller decides when to request another item. This lets a pipeline process a file larger than memory.','def positives(rows):\n    for n in rows:\n        if n > 0:\n            yield n\n\nprint(sum(positives([-2, 3, 5])))','Write a generator that yields running totals for 2, -1, 4. Print each total on its own line. Consume it twice and explain the second result.','2\n1\n5'],
      ['Records and invariants','Use a dataclass to name fields. Validate assumptions at construction so every caller receives a usable record. Frozen records prevent accidental field reassignment.','from dataclasses import dataclass\n\n@dataclass(frozen=True)\nclass Sale:\n    units: int\n    cents: int\n\nsale = Sale(3, 125)\nprint(sale.units * sale.cents)','Implement an invoice with two lines costing 3 × 125 and 2 × 50 cents. Reject negative prices with ValueError. Print the invoice total in cents.','475'],
      ['Parsing and recovery','Split parsing from aggregation. Catch ValueError at the input boundary so a malformed row does not erase earlier work.','def parse(row):\n    name, qty = row.split(",")\n    return name, int(qty)\n\nprint(parse("tea,3"))','Parse tea,3 then bad then tea,2. Accumulate valid quantities by product. Print the tea total and invalid row count on separate lines.','5\n1'],
      ['Files and tests','A function that accepts an iterable of lines works with open files, strings split into lines, and in-memory streams. Context managers release files even when a test fails.','from io import StringIO\n\nwith StringIO("a\\nb\\n") as stream:\n    print(sum(1 for line in stream if line.strip()))','Implement count_nonempty(lines). Test empty input, whitespace and a final line without a newline using assert. Print tests passed after all assertions.','tests passed'],
      ['Concurrent I/O','Awaiting suspends a coroutine while another task runs. gather returns results in input order. Keep aggregation separate so it can be tested synchronously.','import asyncio\n\nasync def read(n):\n    await asyncio.sleep(0)\n    return n * 2\n\nasync def main():\n    print(await asyncio.gather(read(2), read(3)))\n\nasyncio.run(main())','Process three simulated reads concurrently. Return 2, 4 and 6 in input order and print their sum. Add a failure case and explain how the caller observes the exception.','12']
    ]},
  rust:{
    name:'Rust',docs:'https://doc.rust-lang.org/book/',starter:'fn main() {\n    // Build your solution here\n}\n',
    labs:[
      ['Ownership and borrowing','Moving a String transfers responsibility for freeing its buffer. Borrow &str when a helper only needs to read text. The caller can keep using its String afterward.','fn width(s: &str) -> usize { s.chars().count() }\nfn main() {\n    let word = String::from("café");\n    println!("{} {}", width(&word), word);\n}','Borrow a slice from a String and count its Unicode scalar values and UTF-8 bytes. For café print the counts separated by a space. Demonstrate that the owner remains usable.','4 5'],
      ['Enums and matching','Each enum variant can carry different data. An exhaustive match forces you to address new cases when the model changes.','enum Event { Add(i32), Reset }\nfn main() {\n    let mut n = 0;\n    for e in [Event::Add(3), Event::Reset] {\n        match e { Event::Add(v) => n += v, Event::Reset => n = 0 }\n    }\n    println!("{n}");\n}','Extend Event with Multiply. Replay Add(3), Multiply(4), Reset, Add(5). Print each resulting state on its own line.','3\n12\n0\n5'],
      ['Result and error boundaries','Parsing yields Result. Propagate failures with ? when the caller must decide policy. Count errors explicitly when invalid records should be skipped.','fn double(s: &str) -> Result<i32, std::num::ParseIntError> {\n    Ok(s.parse::<i32>()? * 2)\n}\nfn main() { println!("{:?}", double("7")); }','Parse ["4","x","-1"]. Use match to accumulate the sum and the error count. Print them separated by a space. Test the empty slice.','3 1'],
      ['Traits and reusable APIs','A trait bound describes what a caller must supply. Borrowing a slice lets the same function read both vectors and arrays without copying them.','fn first<T>(xs: &[T]) -> Option<&T> { xs.first() }\nfn main() { println!("{:?}", first(&[4,2])); }','Implement largest<T: Ord> returning Option<&T>. Test empty and repeated items. Print the largest of [4,9,9,2].','9'],
      ['Threads and channels','Move owned work into a thread. Dropping the last sender closes a channel, allowing the receiver to finish iteration. Joining reveals worker panics.','use std::{sync::mpsc, thread};\nfn main() {\n    let (tx, rx) = mpsc::channel();\n    let worker = thread::spawn(move || tx.send(7).unwrap());\n    println!("{}", rx.recv().unwrap());\n    worker.join().unwrap();\n}','Split [1,2,3,4] across two workers. Send partial sums and join both handles. Print the sum independent of arrival order.','10']
    ]},
  go:{
    name:'Go',docs:'https://go.dev/tour/',starter:'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println()\n}\n',
    labs:[
      ['Slices and backing arrays','Slicing shares storage. Assigning an element through a view changes the original. Copy into fresh storage when a caller needs isolation.','package main\nimport "fmt"\nfunc main(){ a:=[]int{1,2,3}; b:=a[1:]; b[0]=9; fmt.Println(a) }','Write a clone function. Change the first element of a clone of [1,2,3] to 9. Print the original and clone on separate lines.','[1 2 3]\n[9 2 3]'],
      ['Structs and receiver methods','A value receiver gets a copy. Use a pointer receiver to mutate the original record and keep validation near the state it protects.','package main\nimport "fmt"\ntype Stock struct { Count int }\nfunc (s *Stock) Add(n int){ s.Count += n }\nfunc main(){ var s Stock; s.Add(3); fmt.Println(s.Count) }','Implement Take(n int) bool. Begin with five items, take three, then attempt to take four. Print each success flag and the remaining count on separate lines.','true\nfalse\n2'],
      ['Interfaces and streams','An interface is satisfied by behavior. Accepting io.Reader lets the same parser handle a file, a request body or an in-memory fixture. Check scanner.Err after iteration.','package main\nimport ("fmt"; "bufio"; "strings")\nfunc main(){ s:=bufio.NewScanner(strings.NewReader("red\\nblue")); for s.Scan(){fmt.Println(s.Text())}; if err:=s.Err(); err!=nil {panic(err)} }','Write Count(io.Reader) (int,error) that counts nonempty lines. Pass a reader containing tea, a blank line and milk. Print 2. Test an empty reader.','2'],
      ['Errors and table tests','Return errors alongside results. Treat a failed conversion differently from a successful conversion to zero. A table of inputs and expected outcomes makes edge cases easy to extend.','package main\nimport ("fmt"; "strconv")\nfunc main(){ for _,s:=range []string{"0","x"} { n,err:=strconv.Atoi(s); fmt.Println(n,err==nil) } }','Build a table for "0", "-3" and "bad". Check both the value and whether an error occurred. Panic on a mismatch and print tests passed after all cases.','tests passed'],
      ['Goroutines and channel ownership','An unbuffered send waits for a receiver. Close an output channel from the sending side once all sends finish. A range loop then exits cleanly.','package main\nimport "fmt"\nfunc main(){ out:=make(chan int); go func(){ defer close(out); for _,v:=range []int{2,3}{out<-v*v} }(); for v:=range out{fmt.Println(v)} }','Build a producer and a square stage. Send 1, 2, 3 through them. Consume the output to closure and print the sum of squares. Test an empty input for deadlock.','14']
    ]}
};

export function developerCourse(lang){
  const path=paths[lang];
  if(!path)return null;
  const solutions=lang==='go'?goLessonSolutions:lang==='rust'?rustLessonSolutions:null;
  const lessons=curriculum.lessons.map(lesson=>{
    const example=solutions?.[lesson.id] ?? lessonSolutions[lesson.id][lang];
    const note=lessonLanguageNotes[lesson.id]?.[lang] || lesson.summary;
    return {...lesson,language:lang,sections:[
      {type:'prose',html:note},
      {type:'code',code:example,caption:'Trace the example, then change one input and predict the result.'},
      {type:'prose',html:'Rebuild the example from the prompt below. Choose a second input that exercises a different path. Explain which values change and which conditions still hold.'}
    ],checkpoint:{...lesson.checkpoint,starter:path.starter,solution:example,hints:[note,'Compare your output line by line with the expected result.']}};
  });
  const labs=path.labs.map(([title,summary,code,prompt,value],i)=>({
    id:lang+'-lab-'+i,track:'engineering',title,summary,level:'advanced',minutes:45,language:lang,
    objectives:[prompt],sections:[{type:'code',code,caption:'Run the worked example, then open it in the notebook to experiment.'},{type:'prose',html:'<a href="'+path.docs+'">Official '+path.name+' guide</a>'}],
    checkpoint:{prompt,starter:path.starter,hints:[summary],expect:{kind:'output',value}}
  }));
  labs.push({id:lang+'-project',track:'engineering',title:'Capstone · build a transaction ledger',level:'advanced',minutes:150,language:lang,
    summary:'Deliver a small ledger that imports records, rejects invalid transactions, and produces an auditable report.',
    objectives:['Design the record and parser. Implement replay protection. Test and document the finished program.'],
    sections:[{type:'prose',html:'<h3>1. Define the contract</h3><p>Each row contains ID, account and signed integer cents. Start with t1,A,125 and t2,A,-25. Trace balances by hand. Decide how to represent an invalid row without losing its line number.</p><h3>2. Build the pipeline</h3><p>Parse one row at a time. Apply valid IDs only once. Reject missing fields and invalid amounts. Keep parsing, balance updates and report formatting independently testable.</p><h3>3. Exercise failure paths</h3><p>Replay t1 with different contents. Feed a truncated row and an empty batch. Verify that rejected records cannot mutate balances. Test two accounts with the same balance and use a deterministic ordering.</p><h3>4. Ship the tool</h3><p>Add a command-line entry point locally, document the input format and exit status, and time a generated batch of 100,000 rows. Record memory growth and explain which structures scale with unique IDs.</p>'}],
    checkpoint:{prompt:'For t1,A,125 then t2,A,-25 then duplicate t1,A,125 then bad, print the A balance, duplicate count and rejected count separated by spaces. Review the remaining milestones independently.',starter:path.starter,hints:['Track accepted IDs separately from account balances.'],expect:{kind:'output',value:'100 1 1'}}});
  return {lessons:[...lessons,...labs],tracks:[...curriculum.tracks,{id:'engineering',title:path.name+' engineering',lessonIds:labs.map(l=>l.id)}]};
}
