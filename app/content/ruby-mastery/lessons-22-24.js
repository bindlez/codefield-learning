import { p, code, shell, note, quiz, retrieval, mission, drill, bookMap, checkpoint } from './shared.js';

export const tutorials = [
  {
    id: 'rm-22-files',
    title: 'Files without fear',
    summary: 'Read and write small files, stream large ones, and let a block close the resource for you.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Files', 'IO'],
    objectives: [
      'Write and read a file with one call.',
      'Stream a file one line at a time.',
      'Use File.open with a block so cleanup is automatic.'
    ],
    sections: [
      p('Files are how a program survives a restart. For a small note or configuration, File.write and File.read handle the whole thing. For a file that might be large, stream it one line at a time. The block form of File.open closes the handle even when the block raises, which is why it is the default habit.'),
      code(String.raw`File.write("notes.txt", "Ada,3\nGrace,5\n")

text = File.read("notes.txt")
puts text

File.open("notes.txt", "r") do |file|
  file.each_line do |line|
    puts line.strip
  end
end`, 'Run this in a local terminal. The browser sandbox has no writable project folder.', { runnable: false }),
      p('A path is data. Keep it relative inside a project, pass an absolute path only at the edge, and never put a secret in a filename. When a file is missing, decide whether that is an error or a normal empty state. File.exist? can answer the question before you read; rescue can handle the race.'),
      code(String.raw`rows = ["Ada,3", "Grace,5"]
total = rows.sum { |row| row.split(",").last.to_i }
puts total`, 'The parse is the same whether the rows came from a file, a request, or a test.'),
      quiz('Which form guarantees a file handle is closed after the block?', ['File.read', 'File.open with a block', 'File.write', 'File.exist?'], 1, 'File.open with a block closes the handle when the block exits, including on error.'),
      retrieval('When would you stream a file line by line instead of calling File.read? What does streaming protect?', 'Stream when the file may be large, when you only need one pass, or when the first useful line should be processed before the whole file arrives. File.read keeps the entire contents in memory; each_line keeps only the current line, so memory stays bounded.'),
      mission([
        'Run the file example locally and inspect the file with a text editor.',
        'Rewrite the parse to use each_line and a running total.',
        'Answer the retrieval prompt from memory.',
        'Solve the log-filter problem and test a malformed row.',
        'Write one sentence about the failure you want when a required file is missing.'
      ]),
      quiz('What does File.read return?', ['A File object', 'The whole file contents as a string', 'An array of lines only', 'nil always'], 1, 'File.read returns the contents as one string. split or each_line can then shape it.'),
      note('Common mistake: reading a growing file into memory', '`File.read` is perfect for a small config and dangerous for a log that may be gigabytes. `each_line` keeps only the current line in memory. If the first useful line should appear before the file ends, streaming is also the only interface that feels alive.', 'warn'),
      drill([
        'Write a file with three lines, read it, and print each line with its number.',
        'Rewrite the reader to stream with `File.foreach` and keep a running total.',
        'Delete the file and call the reader; decide whether missing means empty, nil, or an error.',
        'Write a parser that skips malformed rows and reports how many it skipped.'
      ]),
      bookMap('section 9.1, reading from files')
    ],
    checkpoint: checkpoint(
      'Each row is name,amount. Print the total amount.',
      'rows = ["Ada,3", "Grace,5"]\n# parse the last field of each row and total it',
      '8',
      ['split each row and take the last field.', 'Convert with to_i before adding.'],
      'rows = ["Ada,3", "Grace,5"]\ntotal = rows.sum { |row| row.split(",").last.to_i }\nputs total'
    ),
    problem: 'rm-filter-logs'
  },
  {
    id: 'rm-23-gems',
    title: 'Gems, Bundler, and the lock file',
    summary: 'Use the standard library first, add a gem deliberately, and make installs reproducible.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Gems', 'Bundler'],
    objectives: [
      'Install and require a gem for an experiment.',
      'Read a Gemfile and explain the pessimistic operator.',
      'Run a project with bundle exec and commit the lock file.'
    ],
    sections: [
      p('Ruby’s standard library is generous. Reach for it before adding a dependency. When a gem earns its place, install it for a quick experiment or declare it in a Gemfile for a project. A dependency is code you did not write, so it deserves a reason and a maintenance plan.'),
      shell(String.raw`gem install colorize
ruby -r colorize -e 'puts "hello".red'`, 'A one-off experiment can use gem install. A project should use Bundler.'),
      p('Bundler resolves the gems in a Gemfile and records the exact versions in Gemfile.lock. Commit the lock file so every machine and every deploy gets the same set. The ~> operator allows patch updates inside a named minor version, which is a useful default for libraries that follow semantic versioning.'),
      code(String.raw`source "https://rubygems.org"

gem "rails", "~> 8.0"
gem "pg", "~> 1.5"
gem "puma", "~> 6.4"`, 'This is Gemfile syntax, not executable Ruby. Run bundle install to resolve it.', { runnable: false, language: 'ruby' }),
      quiz('Which command runs a project command with the gems from Gemfile.lock?', ['ruby', 'gem run', 'bundle exec', 'bundle new'], 2, 'bundle exec selects the locked versions before running the command.'),
      retrieval('Why commit Gemfile.lock? What can go wrong when a project ignores it?', 'The lock file records the exact resolved versions, including transitive dependencies. Committing it makes installs reproducible across machines and deploys. Without it, two installs can resolve different patch versions and produce a bug that only appears on one machine.'),
      mission([
        'Read a real Gemfile and identify the direct dependencies.',
        'Explain what ~> 8.0 allows and what it forbids.',
        'Answer the retrieval prompt before revealing it.',
        'Solve the Gemfile-parsing problem and test a commented gem line.',
        'Write one sentence about the last dependency you added and why it earned its place.'
      ]),
      quiz('What does bundle install write?', ['A new Gemfile', 'Gemfile.lock', 'A Ruby file', 'A database'], 1, 'Bundler writes the resolved dependency graph to Gemfile.lock.'),
      note('Dependencies are a budget', 'Every gem adds install time, upgrade work, and a security surface. Prefer the standard library, read the gem’s documentation, and pin deliberately.', 'note'),
      note('Common mistake: installing without locking', '`gem install` puts a version on your machine; it does not make the project reproducible. A Gemfile plus Gemfile.lock records the exact graph, and `bundle exec` runs against it. Two developers without a lock file can run different patch versions of the same dependency and see different bugs.', 'warn'),
      drill([
        'Read a Gemfile and list direct versus transitive dependencies.',
        'Explain what `~> 1.5` allows, what it forbids, and why `>=` is a weaker default.',
        'Add a test-only gem group and write the command that installs without production gems.',
        'Break a version constraint on purpose and read Bundler’s resolution error.'
      ]),
      bookMap('section 8.1 and the Bundler workflow')
    ],
    checkpoint: checkpoint(
      'From these gem lines, print the names in alphabetical order on one line.',
      'gems = ["rails 8.0", "pg 1.5", "puma 6.4"]\n# take the first field, sort, join with a comma and space',
      'pg, puma, rails',
      ['split each line and take the first field.', 'sort the names before joining.'],
      'gems = ["rails 8.0", "pg 1.5", "puma 6.4"]\nputs gems.map { |line| line.split.first }.sort.join(", ")'
    ),
    problem: 'rm-gem-names'
  },
  {
    id: 'rm-24-testing',
    title: 'Testing and the stage-three boss fight',
    summary: 'Turn a claim into an executable check, test the boundary, and prove an object’s behaviour instead of its internals.',
    level: 'intermediate', minutes: 80, language: 'ruby', tags: ['Ruby', 'Testing', 'TDD', 'Boss fight'],
    objectives: [
      'Write a failing assertion and make it pass.',
      'Test a boundary and an invalid input.',
      'Explain why tests are executable documentation.'
    ],
    sections: [
      p('A test is a small program that states what should happen. If the claim is wrong, the test fails loudly. Start with the smallest assertion that would catch the bug you are about to fix. A test that passes before the code exists is not proving much; a test that fails for the right reason is a useful specification.'),
      code(String.raw`def slug(text)
  text.downcase.strip.gsub(/[^a-z0-9]+/, "-").gsub(/^-|-$/, "")
end

def assert_equal(expected, actual)
  return if expected == actual
  raise "expected #{expected.inspect}, got #{actual.inspect}"
end

assert_equal("ruby-on-rails", slug("Ruby on Rails"))
assert_equal("", slug("!!!"))
puts "2 examples pass"`, 'The tiny assertion helper makes the idea visible. Minitest gives you the same idea with better reporting.'),
      p('Test behaviour through the public interface. A test that reaches into an instance variable is coupled to the implementation and will break when the object is improved. For a class, assert what a caller can observe: the return value, the changed state exposed by a reader, or the exception.'),
      code(String.raw`require "minitest/autorun"

class CalculatorTest < Minitest::Test
  def test_adds_two_numbers
    assert_equal 4, 2 + 2
  end

  def test_rejects_a_non_number
    assert_raises(ArgumentError) { Integer("two") }
  end
end`, 'Run with ruby calculator_test.rb. The test method name is the documentation.', { runnable: false }),
      quiz('What should a test do when the code is wrong?', ['Print a warning', 'Fail', 'Return nil', 'Skip the assertion'], 1, 'A failing test is the signal. A test that cannot fail is not protecting anything.'),
      retrieval('Why is a boundary test more valuable than a second happy-path example? What boundaries should you check for a numeric function?', 'A boundary is where one rule becomes another, and that is where implementations usually disagree with the specification. For a numeric function, check zero, negative values, the exact threshold, one step below it, empty input, and a non-numeric value if the interface accepts one. A second happy-path example often exercises the same branch.'),
      mission([
        'Run the slug assertions, then break the slug method and watch the test fail.',
        'Add one boundary assertion and one invalid-input assertion.',
        'Answer the retrieval prompt from memory.',
        'Solve the average-temperature problem and test an empty list.',
        'Boss fight: explain why each test exists, not just what it asserts.'
      ]),
      quiz('Which assertion checks that a block raises a specific error?', ['assert_equal', 'assert_raises', 'assert_nil', 'refute'], 1, 'assert_raises checks the exception class raised by the block.'),
      note('Boss fight · stage 3', 'You can model state, share behaviour, fail deliberately, read a file, manage a dependency, and prove a claim with a test. Pick one problem and write the smallest test that would have caught a mistake in your first attempt. That test is the real deliverable.', 'warn'),
      note('Common mistake: asserting the implementation', 'A test that checks an instance variable or a private method breaks when the object is improved, even if behaviour is unchanged. Assert what a caller can observe: the return value, a public reader, or the raised exception. Tests should survive refactoring; that is how they earn their maintenance cost.', 'warn'),
      drill([
        'Write the smallest failing test for a slug method, then make it pass with one change.',
        'Add a boundary test for an empty string and an invalid input test for a non-string.',
        'Change a public method’s internals without changing behaviour; confirm the tests still pass.',
        'Write a test whose name states the rule, not the method name.'
      ]),
      bookMap('sections 8.2–8.5 and a stage-three review')
    ],
    checkpoint: checkpoint(
      'Run the assertion. The slug method should turn "Ruby on Rails" into "ruby-on-rails". Print 1 example passes.',
      'def slug(text)\n  # normalize the text\nend\n\ndef assert_equal(expected, actual)\n  raise "expected #{expected}, got #{actual}" unless expected == actual\nend\n\nassert_equal("ruby-on-rails", slug("Ruby on Rails"))\nputs "1 example passes"',
      '1 example passes',
      ['downcase, strip, replace runs of non-letters with hyphens, then trim the edges.'],
      'def slug(text)\n  text.downcase.strip.gsub(/[^a-z0-9]+/, "-").gsub(/^-|-$/, "")\nend\n\ndef assert_equal(expected, actual)\n  raise "expected #{expected}, got #{actual}" unless expected == actual\nend\n\nassert_equal("ruby-on-rails", slug("Ruby on Rails"))\nputs "1 example passes"'
    ),
    problem: 'rm-temperature-average'
  }
];
