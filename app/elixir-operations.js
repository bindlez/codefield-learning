// Elixir module functions take the receiver as the first argument. Every
// snippet below is a complete call so it can replace `value.` in the editor.
const ref = 'https://hexdocs.pm/elixir';

const stringOperations = [
  ['length', 'String.length($)', 'Counts the string’s graphemes.', `${ref}/String.html#length/1`],
  ['upcase', 'String.upcase($)', 'Returns an uppercase copy.', `${ref}/String.html#upcase/1`],
  ['downcase', 'String.downcase($)', 'Returns a lowercase copy.', `${ref}/String.html#downcase/1`],
  ['capitalize', 'String.capitalize($)', 'Capitalizes the first grapheme and lowercases the rest.', `${ref}/String.html#capitalize/1`],
  ['trim', 'String.trim($)', 'Removes leading and trailing whitespace.', `${ref}/String.html#trim/1`],
  ['trim_leading', 'String.trim_leading($)', 'Removes leading whitespace.', `${ref}/String.html#trim_leading/1`],
  ['trim_trailing', 'String.trim_trailing($)', 'Removes trailing whitespace.', `${ref}/String.html#trim_trailing/1`],
  ['split', 'String.split($, " ")', 'Splits the string around a separator.', `${ref}/String.html#split/2`],
  ['replace', 'String.replace($, "old", "new")', 'Replaces every matching substring.', `${ref}/String.html#replace/3`],
  ['replace_prefix', 'String.replace_prefix($, "pre", "")', 'Replaces a leading prefix when present.', `${ref}/String.html#replace_prefix/3`],
  ['replace_suffix', 'String.replace_suffix($, "suf", "")', 'Replaces a trailing suffix when present.', `${ref}/String.html#replace_suffix/3`],
  ['replace_leading', 'String.replace_leading($, "pre", "")', 'Replaces a leading substring when present.', `${ref}/String.html#replace_leading/3`],
  ['replace_trailing', 'String.replace_trailing($, "suf", "")', 'Replaces a trailing substring when present.', `${ref}/String.html#replace_trailing/3`],
  ['starts_with?', 'String.starts_with?($, "pre")', 'Tests whether the string begins with a prefix.', `${ref}/String.html#starts_with?/2`],
  ['ends_with?', 'String.ends_with?($, "suf")', 'Tests whether the string ends with a suffix.', `${ref}/String.html#ends_with?/2`],
  ['contains?', 'String.contains?($, "sub")', 'Tests whether the string contains a substring.', `${ref}/String.html#contains?/2`],
  ['graphemes', 'String.graphemes($)', 'Splits the string into graphemes.', `${ref}/String.html#graphemes/1`],
  ['codepoints', 'String.codepoints($)', 'Splits the string into Unicode code points.', `${ref}/String.html#codepoints/1`],
  ['reverse', 'String.reverse($)', 'Reverses the string’s graphemes.', `${ref}/String.html#reverse/1`],
  ['slice', 'String.slice($, 0..0)', 'Extracts a range of graphemes.', `${ref}/String.html#slice/2`],
  ['at', 'String.at($, 0)', 'Returns the grapheme at a position.', `${ref}/String.html#at/2`],
  ['first', 'String.first($)', 'Returns the first grapheme.', `${ref}/String.html#first/1`],
  ['last', 'String.last($)', 'Returns the last grapheme.', `${ref}/String.html#last/1`],
  ['duplicate', 'String.duplicate($, 2)', 'Repeats the string a number of times.', `${ref}/String.html#duplicate/2`],
  ['pad_leading', 'String.pad_leading($, 3)', 'Pads on the left to a minimum length.', `${ref}/String.html#pad_leading/2`],
  ['pad_trailing', 'String.pad_trailing($, 3)', 'Pads on the right to a minimum length.', `${ref}/String.html#pad_trailing/2`],
  ['to_integer', 'String.to_integer($)', 'Parses a base-10 integer.', `${ref}/String.html#to_integer/1`],
  ['parse_integer', 'Integer.parse($)', 'Parses an integer from the start of the string.', `${ref}/Integer.html#parse/2`],
  ['parse_float', 'Float.parse($)', 'Parses a float from the start of the string.', `${ref}/Float.html#parse/1`],
  ['to_float', 'String.to_float($)', 'Parses a floating-point number.', `${ref}/String.html#to_float/1`],
  ['to_charlist', 'String.to_charlist($)', 'Converts the string to a charlist.', `${ref}/String.html#to_charlist/1`],
  ['to_atom', 'String.to_atom($)', 'Converts the string to an atom.', `${ref}/String.html#to_atom/1`],
  ['to_existing_atom', 'String.to_existing_atom($)', 'Converts to an atom that already exists.', `${ref}/String.html#to_existing_atom/1`],
  ['valid?', 'String.valid?($)', 'Tests whether the binary contains valid UTF-8.', `${ref}/String.html#valid?/1`],
  ['printable?', 'String.printable?($)', 'Tests whether every grapheme is printable.', `${ref}/String.html#printable?/1`],
  ['normalize', 'String.normalize($, :nfc)', 'Normalizes Unicode to the requested form.', `${ref}/String.html#normalize/2`],
  ['next_grapheme', 'String.next_grapheme($)', 'Returns the next grapheme and the remainder.', `${ref}/String.html#next_grapheme/1`],
  ['jaro_distance', 'String.jaro_distance($, "other")', 'Measures similarity between two strings.', `${ref}/String.html#jaro_distance/2`],
  ['myers_difference', 'String.myers_difference($, "other")', 'Describes the edits between two strings.', `${ref}/String.html#myers_difference/2`]
];

const listOperations = [
  ['length', 'length($)', 'Counts the elements in the list.', `${ref}/Kernel.html#length/1`],
  ['count', 'Enum.count($)', 'Counts elements, optionally matching a predicate.', `${ref}/Enum.html#count/1`],
  ['empty?', 'Enum.empty?($)', 'Tests whether the enumerable has no elements.', `${ref}/Enum.html#empty?/1`],
  ['at', 'Enum.at($, 0)', 'Returns the element at an index.', `${ref}/Enum.html#at/2`],
  ['first', 'List.first($)', 'Returns the first element or nil.', `${ref}/List.html#first/1`],
  ['last', 'List.last($)', 'Returns the last element or nil.', `${ref}/List.html#last/1`],
  ['map', 'Enum.map($, fn x -> x end)', 'Builds a list from each element’s result.', `${ref}/Enum.html#map/2`],
  ['flat_map', 'Enum.flat_map($, fn x -> [x] end)', 'Maps and concatenates one level of results.', `${ref}/Enum.html#flat_map/2`],
  ['filter', 'Enum.filter($, fn x -> true end)', 'Keeps elements whose predicate is truthy.', `${ref}/Enum.html#filter/2`],
  ['reject', 'Enum.reject($, fn x -> false end)', 'Drops elements whose predicate is truthy.', `${ref}/Enum.html#reject/2`],
  ['find', 'Enum.find($, fn x -> true end)', 'Returns the first matching element.', `${ref}/Enum.html#find/2`],
  ['find_index', 'Enum.find_index($, fn x -> true end)', 'Returns the index of the first match.', `${ref}/Enum.html#find_index/2`],
  ['any?', 'Enum.any?($, fn x -> true end)', 'Tests whether any element matches.', `${ref}/Enum.html#any?/2`],
  ['all?', 'Enum.all?($, fn x -> true end)', 'Tests whether every element matches.', `${ref}/Enum.html#all?/2`],
  ['each', 'Enum.each($, fn x -> IO.puts(x) end)', 'Runs a side effect for every element.', `${ref}/Enum.html#each/2`],
  ['reduce', 'Enum.reduce($, 0, fn x, acc -> acc + x end)', 'Folds the enumerable into one value.', `${ref}/Enum.html#reduce/3`],
  ['sum', 'Enum.sum($)', 'Adds every number in the enumerable.', `${ref}/Enum.html#sum/1`],
  ['min', 'Enum.min($)', 'Returns the smallest element.', `${ref}/Enum.html#min/1`],
  ['max', 'Enum.max($)', 'Returns the largest element.', `${ref}/Enum.html#max/1`],
  ['min_by', 'Enum.min_by($, fn x -> x end)', 'Returns the element with the smallest key.', `${ref}/Enum.html#min_by/2`],
  ['max_by', 'Enum.max_by($, fn x -> x end)', 'Returns the element with the largest key.', `${ref}/Enum.html#max_by/2`],
  ['map_join', 'Enum.map_join($, ", ", fn x -> to_string(x) end)', 'Maps each element and joins the results.', `${ref}/Enum.html#map_join/3`],
  ['scan', 'Enum.scan($, 0, fn x, acc -> acc + x end)', 'Returns the accumulated values after each element.', `${ref}/Enum.html#scan/3`],
  ['sort', 'Enum.sort($)', 'Sorts the enumerable in ascending order.', `${ref}/Enum.html#sort/1`],
  ['sort_by', 'Enum.sort_by($, fn x -> x end)', 'Sorts by a computed key.', `${ref}/Enum.html#sort_by/2`],
  ['reverse', 'Enum.reverse($)', 'Reverses the enumerable.', `${ref}/Enum.html#reverse/1`],
  ['uniq', 'Enum.uniq($)', 'Removes duplicate elements.', `${ref}/Enum.html#uniq/1`],
  ['dedup', 'Enum.dedup($)', 'Removes adjacent duplicates.', `${ref}/Enum.html#dedup/1`],
  ['join', 'Enum.join($, ", ")', 'Joins elements into one string.', `${ref}/Enum.html#join/2`],
  ['take', 'Enum.take($, 3)', 'Takes the first n elements.', `${ref}/Enum.html#take/2`],
  ['drop', 'Enum.drop($, 3)', 'Drops the first n elements.', `${ref}/Enum.html#drop/2`],
  ['slice', 'Enum.slice($, 0, 2)', 'Extracts a range of elements.', `${ref}/Enum.html#slice/3`],
  ['member?', 'Enum.member?($, value)', 'Tests whether a value is present.', `${ref}/Enum.html#member?/2`],
  ['group_by', 'Enum.group_by($, fn x -> x end)', 'Groups elements by a computed key.', `${ref}/Enum.html#group_by/2`],
  ['frequencies', 'Enum.frequencies($)', 'Counts occurrences of each element.', `${ref}/Enum.html#frequencies/1`],
  ['chunk_every', 'Enum.chunk_every($, 2)', 'Splits elements into fixed-size chunks.', `${ref}/Enum.html#chunk_every/2`],
  ['zip', 'Enum.zip($, other)', 'Pairs elements from two enumerables.', `${ref}/Enum.html#zip/2`],
  ['with_index', 'Enum.with_index($)', 'Pairs each element with its index.', `${ref}/Enum.html#with_index/1`],
  ['into', 'Enum.into($, [])', 'Collects the enumerable into another collection.', `${ref}/Enum.html#into/2`],
  ['to_list', 'Enum.to_list($)', 'Materializes the enumerable into a list.', `${ref}/Enum.html#to_list/1`],
  ['concat', 'Enum.concat($, other)', 'Concatenates two enumerables.', `${ref}/Enum.html#concat/2`],
  ['insert_at', 'List.insert_at($, 0, value)', 'Inserts a value at an index.', `${ref}/List.html#insert_at/3`],
  ['delete', 'List.delete($, value)', 'Removes all occurrences of a value.', `${ref}/List.html#delete/2`],
  ['delete_at', 'List.delete_at($, 0)', 'Removes the element at an index.', `${ref}/List.html#delete_at/2`],
  ['replace_at', 'List.replace_at($, 0, value)', 'Replaces the element at an index.', `${ref}/List.html#replace_at/3`],
  ['update_at', 'List.update_at($, 0, fn x -> x end)', 'Updates the element at an index.', `${ref}/List.html#update_at/3`],
  ['flatten', 'List.flatten($)', 'Flattens nested lists.', `${ref}/List.html#flatten/1`],
  ['to_tuple', 'List.to_tuple($)', 'Converts the list to a tuple.', `${ref}/List.html#to_tuple/1`],
  ['undigits', 'Integer.undigits($)', 'Builds an integer from a list of digits.', `${ref}/Integer.html#undigits/2`],
  ['wrap', 'List.wrap($)', 'Wraps a non-list value in a list.', `${ref}/List.html#wrap/1`],
  ['starts_with?', 'List.starts_with?($, [])', 'Tests whether the list starts with another list.', `${ref}/List.html#starts_with?/2`],
  ['ends_with?', 'List.ends_with?($, [])', 'Tests whether the list ends with another list.', `${ref}/List.html#ends_with?/2`]
];

const rangeOperations = listOperations.filter(([, code]) => code.startsWith('Enum.'));

const mapOperations = [
  ['get', 'Map.get($, :key)', 'Reads a value, returning nil when the key is absent.', `${ref}/Map.html#get/3`],
  ['get_lazy', 'Map.get_lazy($, :key, fn -> nil end)', 'Computes a default only when the key is absent.', `${ref}/Map.html#get_lazy/3`],
  ['put', 'Map.put($, :key, value)', 'Returns a map with one key set.', `${ref}/Map.html#put/3`],
  ['put_new', 'Map.put_new($, :key, value)', 'Sets a key only when it is absent.', `${ref}/Map.html#put_new/3`],
  ['replace', 'Map.replace($, :key, value)', 'Replaces an existing key’s value.', `${ref}/Map.html#replace/3`],
  ['delete', 'Map.delete($, :key)', 'Returns a map without the key.', `${ref}/Map.html#delete/2`],
  ['has_key?', 'Map.has_key?($, :key)', 'Tests whether the map contains a key.', `${ref}/Map.html#has_key?/2`],
  ['fetch', 'Map.fetch($, :key)', 'Returns an ok or error tuple for a key.', `${ref}/Map.html#fetch/2`],
  ['fetch!', 'Map.fetch!($, :key)', 'Reads a key and raises when it is absent.', `${ref}/Map.html#fetch!/2`],
  ['keys', 'Map.keys($)', 'Returns all keys as a list.', `${ref}/Map.html#keys/1`],
  ['values', 'Map.values($)', 'Returns all values as a list.', `${ref}/Map.html#values/1`],
  ['merge', 'Map.merge($, %{})', 'Merges another map into this one.', `${ref}/Map.html#merge/2`],
  ['update', 'Map.update($, :key, 0, fn v -> v end)', 'Updates a key with a function.', `${ref}/Map.html#update/4`],
  ['take', 'Map.take($, [:key])', 'Keeps only the listed keys.', `${ref}/Map.html#take/2`],
  ['drop', 'Map.drop($, [:key])', 'Removes the listed keys.', `${ref}/Map.html#drop/2`],
  ['to_list', 'Map.to_list($)', 'Converts the map to a list of pairs.', `${ref}/Map.html#to_list/1`],
  ['pop', 'Map.pop($, :key)', 'Removes a key and returns its value and the map.', `${ref}/Map.html#pop/2`],
  ['split', 'Map.split($, [:key])', 'Splits the map into matching and remaining parts.', `${ref}/Map.html#split/2`],
  ['new', 'Map.new($)', 'Builds a map from an enumerable of pairs.', `${ref}/Map.html#new/1`],
  ['equal?', 'Map.equal?($, other)', 'Tests whether two maps have equal entries.', `${ref}/Map.html#equal?/2`],
  ['size', 'map_size($)', 'Counts the entries in the map.', `${ref}/Kernel.html#map_size/1`]
];

const mapSetOperations = [
  ['new', 'MapSet.new($)', 'Builds a set from an enumerable.', `${ref}/MapSet.html#new/1`],
  ['put', 'MapSet.put($, value)', 'Adds a value to the set.', `${ref}/MapSet.html#put/2`],
  ['delete', 'MapSet.delete($, value)', 'Removes a value from the set.', `${ref}/MapSet.html#delete/2`],
  ['member?', 'MapSet.member?($, value)', 'Tests whether the set contains a value.', `${ref}/MapSet.html#member?/2`],
  ['union', 'MapSet.union($, other)', 'Combines two sets.', `${ref}/MapSet.html#union/2`],
  ['intersection', 'MapSet.intersection($, other)', 'Keeps values present in both sets.', `${ref}/MapSet.html#intersection/2`],
  ['difference', 'MapSet.difference($, other)', 'Removes values found in another set.', `${ref}/MapSet.html#difference/2`],
  ['subset?', 'MapSet.subset?($, other)', 'Tests whether this set is a subset.', `${ref}/MapSet.html#subset?/2`],
  ['disjoint?', 'MapSet.disjoint?($, other)', 'Tests whether two sets share no values.', `${ref}/MapSet.html#disjoint?/2`],
  ['size', 'MapSet.size($)', 'Counts the values in the set.', `${ref}/MapSet.html#size/1`],
  ['to_list', 'MapSet.to_list($)', 'Converts the set to a list.', `${ref}/MapSet.html#to_list/1`],
  ['equal?', 'MapSet.equal?($, other)', 'Tests whether two sets contain the same values.', `${ref}/MapSet.html#equal?/2`]
];

const integerOperations = [
  ['to_string', 'Integer.to_string($)', 'Formats the integer as a string.', `${ref}/Integer.html#to_string/1`],
  ['digits', 'Integer.digits($)', 'Returns the decimal digits as a list.', `${ref}/Integer.html#digits/1`],
  ['floor_div', 'Integer.floor_div($, 2)', 'Performs floored integer division.', `${ref}/Integer.html#floor_div/2`],
  ['gcd', 'Integer.gcd($, 1)', 'Returns the greatest common divisor.', `${ref}/Integer.html#gcd/2`],
  ['lcm', 'Integer.lcm($, 1)', 'Returns the least common multiple.', `${ref}/Integer.html#lcm/2`],
  ['pow', 'Integer.pow($, 2)', 'Raises the integer to a power.', `${ref}/Integer.html#pow/2`],
  ['abs', 'abs($)', 'Returns the absolute value.', `${ref}/Kernel.html#abs/1`],
  ['div', 'div($, 2)', 'Performs integer division.', `${ref}/Kernel.html#div/2`],
  ['rem', 'rem($, 2)', 'Returns the integer remainder.', `${ref}/Kernel.html#rem/2`],
  ['max', 'max($, 0)', 'Returns the larger of two values.', `${ref}/Kernel.html#max/2`],
  ['min', 'min($, 0)', 'Returns the smaller of two values.', `${ref}/Kernel.html#min/2`]
];

const floatOperations = [
  ['round', 'Float.round($, 2)', 'Rounds to a number of decimal places.', `${ref}/Float.html#round/2`],
  ['floor', 'Float.floor($)', 'Rounds down to a whole number.', `${ref}/Float.html#floor/1`],
  ['ceil', 'Float.ceil($)', 'Rounds up to a whole number.', `${ref}/Float.html#ceil/1`],
  ['trunc', 'Float.trunc($)', 'Drops the fractional part.', `${ref}/Float.html#trunc/1`],
  ['to_string', 'Float.to_string($)', 'Formats the float as a string.', `${ref}/Float.html#to_string/1`],
  ['ratio', 'Float.ratio($)', 'Returns the exact rational representation.', `${ref}/Float.html#ratio/1`],
  ['abs', 'abs($)', 'Returns the absolute value.', `${ref}/Kernel.html#abs/1`]
];

const booleanOperations = [
  ['to_string', 'to_string($)', 'Formats the boolean as text.', `${ref}/Kernel.html#to_string/1`],
  ['inspect', 'IO.inspect($)', 'Prints the value and returns it unchanged.', `${ref}/IO.html#inspect/1`]
];

const tupleOperations = [
  ['elem', 'elem($, 0)', 'Reads an element by index.', `${ref}/Kernel.html#elem/2`],
  ['put_elem', 'put_elem($, 0, value)', 'Returns a tuple with one element replaced.', `${ref}/Kernel.html#put_elem/3`],
  ['tuple_size', 'tuple_size($)', 'Counts the elements in the tuple.', `${ref}/Kernel.html#tuple_size/1`],
  ['to_list', 'Tuple.to_list($)', 'Converts the tuple to a list.', `${ref}/Tuple.html#to_list/1`]
];

const groups = {
  string: stringOperations,
  list: listOperations,
  range: rangeOperations,
  map: mapOperations,
  set: mapSetOperations,
  integer: integerOperations,
  float: floatOperations,
  boolean: booleanOperations,
  tuple: tupleOperations
};

const membersFor = prefix => [...stringOperations, ...listOperations, ...mapOperations, ...mapSetOperations, ...integerOperations, ...floatOperations]
  .filter(([, code]) => code.startsWith(prefix))
  .map(([label]) => label);

export const elixirModuleMembers = {
  String: membersFor('String.'),
  Enum: membersFor('Enum.'),
  List: membersFor('List.'),
  Map: membersFor('Map.'),
  MapSet: membersFor('MapSet.'),
  Range: ['disjoint?', 'member?', 'new', 'shift', 'size', 'split', 'step', 'to_list'],
  Integer: membersFor('Integer.'),
  Float: membersFor('Float.'),
  IO: ['inspect', 'puts', 'write', 'gets', 'read'],
  File: ['read', 'read!', 'write', 'write!', 'exists?', 'ls', 'ls!', 'mkdir', 'mkdir!', 'rm', 'rm!'],
  Path: ['join', 'expand', 'basename', 'dirname', 'extname', 'rootname'],
  Kernel: ['abs', 'div', 'elem', 'inspect', 'is_list', 'length', 'max', 'min', 'rem', 'round', 'to_string', 'trunc', 'tuple_size']
};

export function elixirOperations(type, name) {
  const text = String(type || '');
  let group = null;
  if (/^(?:String|Binary)$/i.test(text)) group = 'string';
  else if (/^(?:Array|List)$/i.test(text)) group = 'list';
  else if (/^(?:Range|Stream)$/i.test(text)) group = 'range';
  else if (/^(?:Map|Hash|Dictionary)$/i.test(text)) group = 'map';
  else if (/^MapSet$/i.test(text)) group = 'set';
  else if (/^(?:Integer|Number)$/i.test(text)) group = 'integer';
  else if (/^Float$/i.test(text)) group = 'float';
  else if (/^Boolean$/i.test(text)) group = 'boolean';
  else if (/^Tuple$/i.test(text)) group = 'tuple';
  if (!group) return [];
  const receiver = name || 'value';
  const seen = new Set();
  return groups[group].filter(([label]) => !seen.has(label) && seen.add(label)).map(([label, code, description, url]) => ({
    label,
    code: code.replaceAll('$', receiver),
    description,
    url
  }));
}
