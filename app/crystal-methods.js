// Common Crystal methods; the language follows Ruby conventions but its own
// standard library, so this list stays separate from the Ruby runtime catalogue.
export const crystalMethods = {
  String: ['bytes', 'chars', 'downcase', 'each_char', 'empty?', 'ends_with?', 'gsub', 'includes?', 'index', 'lines', 'reverse', 'rindex', 'size', 'split', 'starts_with?', 'strip', 'sub', 'to_f', 'to_i', 'to_s', 'upcase'],
  Array: ['any?', 'each', 'each_with_index', 'empty?', 'first', 'includes?', 'join', 'last', 'map', 'max', 'min', 'pop', 'push', 'reverse', 'select', 'size', 'sort', 'sum', 'uniq'],
  Hash: ['delete', 'each', 'empty?', 'fetch', 'has_key?', 'key?', 'keys', 'merge', 'size', 'to_a', 'values'],
  Set: ['add', 'clear', 'delete', 'empty?', 'includes?', 'size', 'to_a', 'union'],
  Integer: ['abs', 'ceil', 'clamp', 'divmod', 'floor', 'round', 'succ', 'times', 'to_f', 'to_i', 'to_s'],
  Float: ['abs', 'ceil', 'clamp', 'floor', 'round', 'to_f', 'to_i', 'to_s']
};

export const crystalTypeAliases = {
  String: 'String',
  Array: 'Array',
  Hash: 'Hash',
  Set: 'Set',
  Int32: 'Integer',
  Int64: 'Integer',
  Integer: 'Integer',
  Float64: 'Float',
  Float: 'Float'
};
