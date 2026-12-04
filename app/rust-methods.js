// Curated suggestions for common Rust types. String inherits the str methods
// through Deref and Vec inherits slice methods; both are included here so a
// suggestion never disappears just because the receiver is an owned value.
const strMethods = ['as_bytes', 'bytes', 'char_indices', 'chars', 'contains', 'ends_with', 'find', 'is_ascii', 'is_char_boundary', 'is_empty', 'len', 'lines', 'match_indices', 'matches', 'parse', 'repeat', 'replace', 'replacen', 'rfind', 'rmatches', 'rposition', 'rsplit', 'rsplit_once', 'rsplitn', 'split', 'split_ascii_whitespace', 'split_at', 'split_inclusive', 'split_once', 'split_terminator', 'split_whitespace', 'splitn', 'starts_with', 'strip_prefix', 'strip_suffix', 'to_ascii_lowercase', 'to_ascii_uppercase', 'to_lowercase', 'to_owned', 'to_string', 'to_uppercase', 'trim', 'trim_end', 'trim_end_matches', 'trim_matches', 'trim_start', 'trim_start_matches'];
const stringOnly = ['as_mut_str', 'as_str', 'capacity', 'clear', 'clone', 'drain', 'insert', 'insert_str', 'into_bytes', 'pop', 'push', 'push_str', 'remove', 'reserve', 'reserve_exact', 'shrink_to_fit', 'split_off', 'truncate'];
const sliceMethods = ['binary_search', 'binary_search_by', 'chunks', 'chunks_exact', 'concat', 'contains', 'ends_with', 'first', 'get', 'is_empty', 'iter', 'iter_mut', 'join', 'last', 'len', 'repeat', 'rposition', 'sort', 'sort_by', 'sort_by_key', 'sort_unstable', 'split', 'split_at', 'split_first', 'split_last', 'starts_with', 'to_vec', 'windows'];
const vecOnly = ['append', 'as_mut_slice', 'as_slice', 'capacity', 'clear', 'dedup', 'dedup_by', 'drain', 'extend', 'extend_from_slice', 'insert', 'into_iter', 'pop', 'push', 'remove', 'reserve', 'resize', 'retain', 'set_len', 'shrink_to_fit', 'sort_by_key', 'split_off', 'swap', 'swap_remove', 'truncate'];
const integerMethods = ['abs', 'checked_add', 'checked_div', 'checked_mul', 'checked_sub', 'clamp', 'count_ones', 'count_zeros', 'div_euclid', 'is_negative', 'leading_zeros', 'max', 'min', 'pow', 'rem_euclid', 'saturating_add', 'saturating_mul', 'saturating_sub', 'to_string', 'trailing_zeros', 'wrapping_add', 'wrapping_sub'];
const unsignedMethods = integerMethods.filter(name => name !== 'abs' && name !== 'is_negative');
const floatMethods = ['abs', 'ceil', 'clamp', 'exp', 'floor', 'fract', 'is_finite', 'is_infinite', 'is_nan', 'ln', 'log10', 'max', 'min', 'powf', 'powi', 'round', 'sqrt', 'to_string', 'trunc'];

export const rustMethods = {
  '&str': strMethods,
  str: strMethods,
  String: [...new Set([...strMethods, ...stringOnly])].sort(),
  Vec: [...new Set([...sliceMethods, ...vecOnly])].sort(),
  Array: sliceMethods,
  Iterator: ['all', 'any', 'chain', 'cloned', 'collect', 'count', 'cycle', 'enumerate', 'filter', 'filter_map', 'find', 'find_map', 'flat_map', 'flatten', 'fold', 'for_each', 'inspect', 'last', 'map', 'map_while', 'max', 'max_by', 'max_by_key', 'min', 'min_by', 'min_by_key', 'next', 'nth', 'partition', 'peekable', 'position', 'product', 'reduce', 'rev', 'scan', 'size_hint', 'skip', 'skip_while', 'step_by', 'sum', 'take', 'take_while', 'try_fold', 'zip'],
  Option: ['and', 'and_then', 'as_deref', 'as_mut', 'as_ref', 'cloned', 'copied', 'expect', 'filter', 'flatten', 'get_or_insert', 'insert', 'is_none', 'is_some', 'is_some_and', 'iter', 'map', 'map_or', 'map_or_else', 'ok_or', 'ok_or_else', 'or', 'or_else', 'replace', 'take', 'transpose', 'unwrap', 'unwrap_or', 'unwrap_or_default', 'unwrap_or_else', 'xor', 'zip'],
  Result: ['and', 'and_then', 'as_deref', 'as_mut', 'as_ref', 'err', 'expect', 'expect_err', 'is_err', 'is_err_and', 'is_ok', 'is_ok_and', 'iter', 'map', 'map_err', 'map_or', 'map_or_else', 'ok', 'or', 'or_else', 'unwrap', 'unwrap_err', 'unwrap_or', 'unwrap_or_default', 'unwrap_or_else'],
  HashMap: ['capacity', 'clear', 'contains_key', 'drain', 'entry', 'extend', 'get', 'get_key_value', 'get_mut', 'hasher', 'insert', 'into_keys', 'into_values', 'is_empty', 'iter', 'iter_mut', 'keys', 'len', 'remove', 'remove_entry', 'reserve', 'retain', 'shrink_to_fit', 'try_reserve', 'values', 'values_mut'],
  HashSet: ['capacity', 'clear', 'contains', 'difference', 'drain', 'get', 'insert', 'intersection', 'is_disjoint', 'is_empty', 'is_subset', 'is_superset', 'iter', 'len', 'remove', 'replace', 'reserve', 'retain', 'symmetric_difference', 'take', 'union'],
  char: ['is_alphabetic', 'is_alphanumeric', 'is_ascii', 'is_ascii_alphabetic', 'is_ascii_digit', 'is_control', 'is_digit', 'is_lowercase', 'is_numeric', 'is_uppercase', 'is_whitespace', 'to_ascii_lowercase', 'to_ascii_uppercase', 'to_digit', 'to_lowercase', 'to_string', 'to_uppercase'],
  usize: unsignedMethods,
  u32: unsignedMethods,
  i32: integerMethods,
  i64: integerMethods,
  f64: floatMethods,
  bool: ['then', 'then_some', 'to_string']
};
