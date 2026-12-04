import { p, code, note, quiz, retrieval, mission, drill, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-19-objects',
    title: 'Objects with state',
    summary: 'Bundle data and behaviour into one value, keep the state private, and make the object pleasant to print.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Objects', 'Classes'],
    objectives: [
      'Define a class with initialize and instance variables.',
      'Expose readers instead of raw state.',
      'Give an object a useful to_s.'
    ],
    sections: [
      p('An object is a small package of state and behaviour. The class is the blueprint; each instance gets its own copy of the instance variables. A well-designed object hides the details that callers should not depend on and exposes a small vocabulary for the job.'),
      code(String.raw`class Book
  attr_reader :title, :pages

  def initialize(title, pages)
    @title = title
    @pages = pages
  end

  def long?
    pages > 300
  end

  def to_s
    "#{title}: #{pages}"
  end
end

book = Book.new("Dune", 412)
puts book
puts book.long?`, 'attr_reader creates reader methods. @title and @pages belong to this instance.'),
      p('Prefer the reader inside the class too. Calling pages rather than @pages gives the class one door to its own state, so a future change to how pages are computed does not have to be repeated everywhere. Keep writers rare; every writer is another place state can change.'),
      quiz('Where does an instance variable live?', ['In every object of the class', 'In the class only', 'On one object instance', 'In a local scope'], 2, 'Each object has its own instance variables. Class variables are shared, which is usually not what you want.'),
      retrieval('Explain the difference between a class and an instance, and why `attr_reader` is safer than exposing `@title` directly.', 'A class is the blueprint; an instance is one object built from it. `@title` is private state, while `attr_reader :title` defines a public method that returns it. The method gives the class a stable interface: it can later validate, format, or compute the value without every caller reaching into the variable.'),
      mission([
        'Create two books and print both.',
        'Call long? on a short book and a long book.',
        'Answer the retrieval prompt from memory.',
        'Solve the counter problem and test zero ticks.',
        'Write one sentence about which state should be readable and which should stay hidden.'
      ]),
      quiz('What does to_s affect?', ['The object’s class', 'How the object appears in string interpolation and puts', 'The object’s instance variables', 'Whether the object can be copied'], 1, 'to_s is the human-facing string representation used by interpolation and puts.'),
      note('Small surface, clear object', 'An object with three well-named public methods is easier to trust than one with fifteen. Start with readers, add behaviour, and only add a writer when another object genuinely needs it.', 'note'),
      note('Common mistake: attr_accessor by reflex', '`attr_accessor` creates both a reader and a writer. Most objects need only a reader. A public writer lets any caller change state without the object’s rules, which makes invariants impossible to protect. Start with `attr_reader`; add a deliberate method such as `update_pages` only when the change is part of the object’s job.', 'warn'),
      drill([
        'Create two Book objects and prove their instance variables are independent.',
        'Add a `short?` predicate and a `summary` method; keep every new method to one job.',
        'Change `to_s` to include the first letter of the title; predict the interpolation before running.',
        'Design a `Playlist` object with three readers and one behaviour; do not add a writer.'
      ]),
      bookMap('section 7.1')
    ],
    checkpoint: checkpoint(
      'Create a book with the title Dune and 412 pages, then print it using interpolation.',
      'class Book\n  # readers, initialize, to_s\nend\n\nbook = Book.new("Dune", 412)\n# print the book',
      'Dune: 412',
      ['Initialize should store @title and @pages.', 'Define to_s and interpolate the object.'],
      'class Book\n  attr_reader :title, :pages\n\n  def initialize(title, pages)\n    @title = title\n    @pages = pages\n  end\n\n  def to_s\n    "#{title}: #{pages}"\n  end\nend\n\nbook = Book.new("Dune", 412)\nputs "#{book}"'
    ),
    problem: 'rm-counter'
  },
  {
    id: 'rm-20-classes',
    title: 'Classes, inheritance, and composition',
    summary: 'Share behaviour with super and modules, then choose composition when inheritance would lie about the relationship.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Classes', 'Inheritance', 'Modules'],
    objectives: [
      'Subclass a class and call super.',
      'Mix in a module for shared behaviour.',
      'Choose composition over inheritance when the is-a claim is false.'
    ],
    sections: [
      p('Inheritance says one thing is a specialised kind of another. A Dog is an Animal; a Report is not a CSV writer. When the is-a sentence sounds false, composition is usually the honest design: give the object a collaborator instead of forcing it into a family tree.'),
      code(String.raw`class Animal
  def initialize(name)
    @name = name
  end

  def speak
    "..."
  end

  def to_s
    "#{@name}: #{speak}"
  end
end

class Dog < Animal
  def speak
    "Woof"
  end
end

class Cat < Animal
  def speak
    super + " meow"
  end
end

puts Dog.new("Rex")
puts Cat.new("Milo")`, 'The subclass overrides speak. super calls the parent version.'),
      p('A module shares behaviour without claiming a family relationship. Include it when several unrelated classes need the same method. Modules are also namespaces, which keeps helper classes from colliding in a large program.'),
      p('Ruby also lets you reopen a class and add a method to it. This is how the book adds a `palindrome?` method to `String`: the class is open, so the new behaviour is available on every string. Reopening a native class is powerful and easy to overuse. Add a method when it belongs to the type’s vocabulary, namespace it when it does not, and never silently replace an existing method.'),
      code(String.raw`class String
  def shout
    upcase + "!"
  end
end

puts "ruby".shout`, 'Reopening String adds shout to every string in the program. Keep the addition small and well named.'),
      quiz('What does super do in an overridden method?', ['Creates a new object', 'Calls the parent implementation', 'Skips the method', 'Raises an error'], 1, 'super calls the same method on the superclass, passing the original arguments unless you specify otherwise.'),
      retrieval('When would you choose a module mixin over inheritance? Give a concrete example.', 'Use a module when several classes share behaviour but are not specialised versions of one another. For example, `Greeting` can be included in `Person` and `Robot`; both can greet, but neither is a kind of the other. Inheritance is for a genuine is-a relationship, such as `Dog < Animal`.'),
      mission([
        'Run the animal example and add one more subclass.',
        'Call super with an explicit argument and observe the difference.',
        'Answer the retrieval prompt before revealing it.',
        'Solve the todo-report problem and test a done command for a missing item.',
        'Write one sentence about a class relationship that would be a lie if modelled with inheritance.'
      ]),
      quiz('Which keyword mixes a module into a class as instance methods?', ['extend', 'include', 'require', 'inherit'], 1, 'include adds the module’s instance methods to the class.'),
      note('Common mistake: inheritance for shared code alone', 'If the only reason for `class Report < CsvWriter` is to reuse `write`, the relationship is a lie: a report is not a kind of CSV writer. Extract a `CsvWriter` collaborator and give the report one. Use inheritance only when the is-a sentence is true and the subclass can stand in for the parent.', 'warn'),
      drill([
        'Add a `Bird < Animal` subclass and override `speak`; call `super` with an explicit string.',
        'Mix the same module into two unrelated classes and prove both respond to the method.',
        'Refactor one inheritance example into composition; name the collaborator and its one job.',
        'Write the is-a sentence for three class pairs and mark the ones that sound false.'
      ]),
      bookMap('sections 7.2–7.4')
    ],
    checkpoint: checkpoint(
      'Include the Greeting module in Person so the person can greet with Hello, Ada.',
      'module Greeting\n  # define greet using name\nend\n\nclass Person\n  # include Greeting and provide name\nend\n\nputs Person.new("Ada").greet',
      'Hello, Ada',
      ['The module method can call name.', 'attr_reader :name plus initialize are enough.'],
      'module Greeting\n  def greet\n    "Hello, #{name}"\n  end\nend\n\nclass Person\n  include Greeting\n  attr_reader :name\n\n  def initialize(name)\n    @name = name\n  end\nend\n\nputs Person.new("Ada").greet'
    ),
    problem: 'rm-todo-report'
  },
  {
    id: 'rm-21-modules-errors',
    title: 'Modules and exceptions',
    summary: 'Share behaviour without inheritance, raise at the boundary, and rescue only the error you can handle.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Modules', 'Errors'],
    objectives: [
      'Mix a module into a class.',
      'Raise a specific exception with a useful message.',
      'Rescue a known error and let unexpected errors surface.'
    ],
    sections: [
      p('A module can hold methods that several classes share. It can also act as a namespace for constants and classes. When you include a module, its instance methods become available on the including class. That is a narrow, useful form of code sharing.'),
      code(String.raw`module Greeting
  def greet
    "Hello, #{name}"
  end
end

class Person
  include Greeting
  attr_reader :name

  def initialize(name)
    @name = name
  end
end

puts Person.new("Ada").greet`, 'The class supplies name; the module supplies greet.'),
      p('An exception stops the current path and travels upward until something rescues it. Raise a specific class with a message that names the problem. Rescue the error you expect, close to the operation that can fail, and let everything else keep its stack trace. A blanket rescue hides bugs.'),
      code(String.raw`def half(number)
  raise ArgumentError, "number required" unless number.is_a?(Numeric)
  number / 2.0
end

begin
  puts half(10)
  puts half(nil)
rescue ArgumentError => error
  puts "Error: #{error.message}"
end`, 'The rescue names the error class and the variable that holds it.'),
      quiz('Which keyword starts handling an exception?', ['raise', 'rescue', 'ensure', 'catch'], 1, 'rescue handles an exception; ensure always runs.'),
      retrieval('Why is `rescue StandardError` by itself usually a bad idea in application code?', 'It catches almost every runtime error, including programming mistakes, and turns them into the same fallback path. The real bug is hidden, the stack trace is lost, and the program may continue with invalid state. Rescue the specific error you can recover from, and let unexpected errors surface.'),
      mission([
        'Run the greeting module and include it in a second class.',
        'Call half with a string and read the error message.',
        'Answer the retrieval prompt from memory.',
        'Solve the integer-parsing problem and test decimals and words.',
        'Write one sentence about where a rescue belongs relative to the failure.'
      ]),
      quiz('When does an ensure block run?', ['Only on success', 'Only on failure', 'Always, whether the block succeeds or raises', 'Never'], 2, 'ensure runs on the way out, which makes it useful for cleanup.'),
      note('Fail at the boundary', 'Validate input where it enters your code. A clear ArgumentError at the door is easier to debug than a NoMethodError deep in a calculation.', 'note'),
      note('Common mistake: rescuing everything', 'A bare `rescue` catches `StandardError`, including typos and nil errors you did not plan for. That turns a bug into a quiet fallback and throws away the stack trace. Rescue the narrow error you can actually recover from, and let the rest crash loudly.', 'warn'),
      drill([
        'Call `half(nil)` inside and outside a begin/rescue; compare the error and the stack trace.',
        'Add an `ensure` that prints `done` on both the success and failure paths.',
        'Write a method that raises `ArgumentError` for a blank name; test blank, whitespace, and valid input.',
        'Replace a blanket rescue with a specific one and write down which error remains unhandled.'
      ]),
      bookMap('section 7.5, plus the error-handling habits that make a module safe to use')
    ],
    checkpoint: checkpoint(
      'Write safe_divide so it returns nil for a zero divisor. Print nil, then 2.5.',
      'def safe_divide(a, b)\n  # rescue the specific division error\nend\n\np safe_divide(10, 0)\np safe_divide(10.0, 4)',
      'nil\n2.5',
      ['Rescue ZeroDivisionError.', 'Use a float dividend for the second call.'],
      'def safe_divide(a, b)\n  a / b\nrescue ZeroDivisionError\n  nil\nend\n\np safe_divide(10, 0)\np safe_divide(10.0, 4)'
    ),
    problem: 'rm-parse-integer'
  }
];
