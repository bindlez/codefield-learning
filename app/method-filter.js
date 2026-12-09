// One method filter for both the reference rail and the peek panel.
// Runtime mirrors expose object plumbing and call operators. Those are useful
// when explicitly requested, but they are noise in a default suggestion list.
export const INTERNAL_METHODS = new Set(['initialize', 'object_id', '__id__', 'send', '__send__', 'public_send', 'method', 'methods', 'public_methods', 'private_methods', 'protected_methods', 'singleton_methods', 'instance_variables', 'instance_variable_get', 'instance_variable_set', 'instance_variable_defined?', 'remove_instance_variable', 'define_singleton_method', 'singleton_class', 'extend', 'respond_to?', 'to_enum', 'enum_for', 'freeze', 'frozen?', 'taint', 'untaint', 'trust', 'untrust']);

export const BUILTIN_NOISE = new Set(['puts', 'print', 'p', 'printf', 'gets', 'require', 'require_relative', 'load', 'raise', 'loop', 'sleep', 'rand', 'srand', 'format', 'sprintf', 'exit', 'abort', 'warn', 'caller', 'binding', 'block_given?', 'lambda', 'proc', 'catch', 'throw', 'at_exit', 'trap', 'open', 'select', 'syscall', 'test', 'fork', 'exec', 'spawn', 'String', 'Integer', 'Float', 'Array', 'Hash', 'Set', 'Object', 'Boolean', 'Number', 'List', 'Dictionary', 'Tuple', 'Range', 'Symbol', 'NilClass', 'TrueClass', 'FalseClass']);

export function visibleMethodName(name, includeOperators = false) {
  const label = String(name ?? '');
  if (includeOperators) return true;
  const base = label.replace(/\(.*$/, '');
  return /^[A-Za-z]/.test(base) && !base.startsWith('__') && !INTERNAL_METHODS.has(base) && !BUILTIN_NOISE.has(base);
}

export function showOperatorsNow(root = globalThis.document) {
  return Boolean(root?.querySelector?.('#show-operators')?.checked);
}
