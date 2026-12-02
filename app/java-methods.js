// Common Java methods for the learning reference. Arrays expose `length` as a
// field, so it is listed here without a call and treated like a member.
export const javaMethods = {
  String: ['charAt', 'chars', 'codePointAt', 'compareTo', 'compareToIgnoreCase', 'concat', 'contains', 'contentEquals', 'endsWith', 'equals', 'equalsIgnoreCase', 'formatted', 'getBytes', 'hashCode', 'indexOf', 'indent', 'intern', 'isBlank', 'isEmpty', 'lastIndexOf', 'length', 'lines', 'matches', 'repeat', 'replace', 'replaceAll', 'replaceFirst', 'split', 'startsWith', 'strip', 'stripLeading', 'stripTrailing', 'substring', 'toCharArray', 'toLowerCase', 'toString', 'toUpperCase', 'trim'],
  Array: ['clone', 'equals', 'getClass', 'hashCode', 'length', 'toString'],
  List: ['add', 'addAll', 'clear', 'contains', 'containsAll', 'get', 'indexOf', 'isEmpty', 'iterator', 'lastIndexOf', 'remove', 'removeAll', 'removeIf', 'replaceAll', 'retainAll', 'set', 'size', 'sort', 'subList', 'toArray'],
  Map: ['clear', 'computeIfAbsent', 'containsKey', 'containsValue', 'entrySet', 'forEach', 'get', 'getOrDefault', 'isEmpty', 'keySet', 'merge', 'put', 'putAll', 'putIfAbsent', 'remove', 'replace', 'size', 'values'],
  Set: ['add', 'addAll', 'clear', 'contains', 'containsAll', 'isEmpty', 'iterator', 'remove', 'removeAll', 'retainAll', 'size', 'stream', 'toArray'],
  Integer: ['compare', 'compareTo', 'doubleValue', 'equals', 'hashCode', 'intValue', 'parseInt', 'toString', 'valueOf'],
  Double: ['compare', 'compareTo', 'doubleValue', 'equals', 'hashCode', 'intValue', 'isNaN', 'parseDouble', 'toString', 'valueOf'],
  Boolean: ['compare', 'equals', 'hashCode', 'parseBoolean', 'toString', 'valueOf'],
  Object: ['equals', 'getClass', 'hashCode', 'toString']
};

// Java spellings and the catalogue names they map to.
export const javaTypeAliases = {
  String: 'String',
  int: 'Integer',
  Integer: 'Integer',
  long: 'Integer',
  Long: 'Integer',
  double: 'Double',
  Double: 'Double',
  float: 'Double',
  boolean: 'Boolean',
  Boolean: 'Boolean',
  List: 'List',
  ArrayList: 'List',
  LinkedList: 'List',
  Map: 'Map',
  HashMap: 'Map',
  Set: 'Set',
  HashSet: 'Set',
  Object: 'Object',
  Array: 'Array'
};
