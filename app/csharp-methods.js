// Common C# members. Properties are listed separately so they are suggested
// without parentheses. This is a curated learning reference, not the BCL.
export const csharpMethods = {
  String: ['Clone', 'CompareTo', 'Contains', 'CopyTo', 'EndsWith', 'Equals', 'GetHashCode', 'GetType', 'IndexOf', 'IndexOfAny', 'Insert', 'IsNormalized', 'LastIndexOf', 'Normalize', 'PadLeft', 'PadRight', 'Remove', 'Replace', 'Split', 'StartsWith', 'Substring', 'ToCharArray', 'ToLower', 'ToLowerInvariant', 'ToString', 'ToUpper', 'ToUpperInvariant', 'Trim', 'TrimEnd', 'TrimStart'],
  Array: ['BinarySearch', 'Clone', 'Contains', 'Copy', 'CopyTo', 'GetLength', 'GetValue', 'IndexOf', 'Reverse', 'SetValue', 'Sort'],
  List: ['Add', 'AddRange', 'BinarySearch', 'Clear', 'Contains', 'ConvertAll', 'CopyTo', 'Exists', 'Find', 'FindAll', 'FindIndex', 'FindLast', 'ForEach', 'GetRange', 'IndexOf', 'Insert', 'InsertRange', 'LastIndexOf', 'Remove', 'RemoveAll', 'RemoveAt', 'RemoveRange', 'Reverse', 'Sort', 'ToArray', 'TrimExcess'],
  Dictionary: ['Add', 'Clear', 'ContainsKey', 'ContainsValue', 'GetValueOrDefault', 'Remove', 'TryAdd', 'TryGetValue'],
  Set: ['Add', 'Clear', 'Contains', 'ExceptWith', 'IntersectWith', 'IsProperSubsetOf', 'IsSubsetOf', 'IsSupersetOf', 'Overlaps', 'Remove', 'SymmetricExceptWith', 'UnionWith'],
  Enumerable: ['Aggregate', 'All', 'Any', 'Average', 'Count', 'Distinct', 'First', 'FirstOrDefault', 'GroupBy', 'Last', 'LastOrDefault', 'Max', 'Min', 'OrderBy', 'OrderByDescending', 'Select', 'SelectMany', 'Skip', 'Sum', 'Take', 'ToArray', 'ToList', 'Where'],
  Integer: ['CompareTo', 'Equals', 'GetHashCode', 'GetType', 'ToString', 'TryParse'],
  Double: ['CompareTo', 'Equals', 'GetHashCode', 'GetType', 'IsInfinity', 'IsNaN', 'ToString', 'TryParse'],
  Boolean: ['CompareTo', 'Equals', 'GetHashCode', 'ToString', 'TryParse'],
  Object: ['Equals', 'GetHashCode', 'GetType', 'ToString']
};

export const csharpProperties = {
  String: ['Length', 'Chars'],
  Array: ['Length', 'LongLength', 'Rank'],
  List: ['Count', 'Capacity'],
  Dictionary: ['Count', 'Keys', 'Values'],
  Set: ['Count']
};

// C# spellings learners write and the catalogue names they map to.
export const csharpTypeAliases = {
  string: 'String',
  String: 'String',
  int: 'Integer',
  Int32: 'Integer',
  long: 'Integer',
  double: 'Double',
  Double: 'Double',
  float: 'Double',
  bool: 'Boolean',
  Boolean: 'Boolean',
  List: 'List',
  IList: 'List',
  Dictionary: 'Dictionary',
  IDictionary: 'Dictionary',
  HashSet: 'Set',
  IEnumerable: 'Enumerable',
  Enumerable: 'Enumerable',
  Object: 'Object',
  object: 'Object',
  Array: 'Array'
};
