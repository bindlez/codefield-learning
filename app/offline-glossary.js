// Shared plain-language answers for common terms that are smaller than a
// lesson. Keeping one copy means the sync coach and the retrieval tutor cannot
// drift apart on what a tuple or a pointer is.

const ENTRIES = [
  {
    test: /\bstack traces?\b/i,
    title: 'Stack trace',
    text: 'A stack trace is the list of active calls at the moment a program fails or pauses, usually printed from the innermost frame outward. Read the top frame first: it names the function and line where the failure was raised, and the frames below show how execution arrived there.'
  },
  {
    test: /\bbinary(?: search)? trees?\b/i,
    title: 'Binary tree',
    text: 'A binary tree is a tree in which each node has at most two children, usually called left and right. A binary search tree adds the ordering rule that everything in the left subtree is smaller and everything in the right subtree is larger, which makes search, insert and delete proportional to the tree height.'
  },
  {
    test: /\bloops?\b/i,
    title: 'Loop',
    text: 'A loop repeats a body while a condition holds or once per item in a collection. Before changing it, write down what is true before the first pass and what the loop guarantees when it ends.'
  },
  {
    test: /\bclosures?\b/i,
    title: 'Closure',
    text: 'A closure is a function that keeps access to variables from the scope where it was created, even after that outer scope has returned. The important question is which value it captures, not just that it captures something.'
  },
  {
    test: /\blinked lists?\b/i,
    title: 'Linked list',
    text: 'A linked list stores each item in a node with a value and a pointer or reference to the next node. Insertion and removal at a known node are cheap; finding the kth item is linear because nodes are not indexed. A doubly linked list also stores the previous node.'
  },
  {
    test: /\bqueues?\b/i,
    title: 'Queue',
    text: 'A queue is a first-in, first-out collection: the item added earliest is removed first. Enqueue adds at the back, dequeue removes from the front, and a circular buffer or linked nodes are common implementations. Breadth-first search uses one to visit nodes level by level.'
  },
  {
    test: /\bstacks?\b/i,
    exclude: /\b(?:call stack|stack trace)\b/i,
    title: 'Stack',
    text: 'A stack is a last-in, first-out collection: the item added most recently is removed first. Push adds to the top, pop removes from the top, and the call stack uses the same discipline to return from function calls.'
  },
  {
    test: /\bpointers?\b/i,
    exclude: /\btwo pointers?\b/i,
    title: 'Pointer',
    text: 'A pointer is a value that stores the address of another value. Reading through it is dereferencing; the important questions are whether it is valid, who owns the memory, and how long that address stays valid. C and C++ make the address explicit; Rust expresses the same idea through references and smart pointers with ownership rules.'
  },
  {
    test: /\bvariables?\b/i,
    title: 'Variable',
    text: 'A variable is a name for a value the program can read or update later. Its useful information is its type, its current value and the scope where that name is visible.'
  },
  {
    test: /\bbig[-\s]*o\b/i,
    title: 'Big O',
    text: 'Big O describes how work grows as the input grows. A single pass is usually linear; nested passes over the same collection often become quadratic. It is a shape of growth, not a stopwatch measurement.'
  },
  {
    test: /\btuples?\b/i,
    title: 'Tuple',
    text: 'A tuple is a fixed-size group of values, usually with a known position or type for each slot. Use one when the values belong together but do not form a mutable collection you will keep adding to.'
  }
];

export function glossaryEntry(question) {
  const text = String(question || '');
  return ENTRIES.find(entry => entry.test.test(text) && !(entry.exclude && entry.exclude.test(text))) || null;
}

export function glossaryAnswer(question) {
  const entry = glossaryEntry(question);
  return entry ? `### ${entry.title}\n\n${entry.text}` : '';
}
