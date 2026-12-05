// Live typing values.
//
// This module never executes learner code. It evaluates a deliberately small,
// side-effect-free subset of expressions (literals, arithmetic, indexing and a
// whitelist of pure methods) so the value panels can update on every keystroke
// instead of waiting for a run. Anything it cannot prove is left unknown; the
// run pipeline remains the source of truth.
const MAX_TEXT = 100000;
const MAX_EXPRESSION = 4000;
const MAX_ITEMS = 200;
const MAX_STRING = 4000;
const MAX_BUDGET = 40000;

class Unknown extends Error {}
const fail = () => { throw new Unknown(); };
const ok = value => ({ known: true, value });

function truthy(value, language) {
  if (language === 'ruby') return value !== false && value !== null && value !== undefined;
  return Boolean(value);
}

function displayNumber(value) {
  if (!Number.isFinite(value)) fail();
  return value;
}

function same(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, index) => same(item, b[index]));
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length === kb.length && ka.every(key => Object.hasOwn(b, key) && same(a[key], b[key]));
  }
  return false;
}

const stringMethods = new Map([
  ['touppercase', 'upper'], ['upcase', 'upper'], ['upper', 'upper'], ['to_upper', 'upper'],
  ['tolowercase', 'lower'], ['downcase', 'lower'], ['lower', 'lower'], ['to_lower', 'lower'],
  ['capitalize', 'capitalize'], ['swapcase', 'swapcase'], ['title', 'title'],
  ['trim', 'strip'], ['strip', 'strip'], ['trimstart', 'lstrip'], ['lstrip', 'lstrip'],
  ['trimend', 'rstrip'], ['rstrip', 'rstrip'], ['chomp', 'chomp'],
  ['split', 'split'], ['splitlines', 'lines'], ['lines', 'lines'], ['join', 'join'],
  ['tostring', 'toString'], ['to_s', 'toString'], ['to_str', 'toString'], ['chars', 'chars'], ['to_a', 'chars'],
  ['touppercase!', 'upper'], ['downcase!', 'lower']
]);

const arrayMethods = new Map([
  ['length', 'length'], ['size', 'length'], ['count', 'count'],
  ['first', 'first'], ['last', 'last'], ['at', 'at'],
  ['join', 'join'], ['reverse', 'reverse'], ['sort', 'sort'], ['sorted', 'sort'],
  ['uniq', 'uniq'], ['unique', 'uniq'], ['compact', 'compact'], ['flatten', 'flatten'],
  ['sum', 'sum'], ['min', 'min'], ['max', 'max'],
  ['includes', 'includes'], ['include?', 'includes'], ['contains', 'includes'],
  ['indexof', 'indexOf'], ['find_index', 'indexOf'], ['index', 'indexOf'],
  ['map', 'map'], ['collect', 'map'], ['filter', 'filter'], ['select', 'filter'],
  ['reject', 'reject'], ['each', 'each'], ['flat_map', 'flatMap'],
  ['reduce', 'reduce'], ['inject', 'reduce'], ['fold', 'reduce'],
  ['find', 'find'], ['detect', 'find'], ['some', 'some'], ['any?', 'some'], ['any', 'some'],
  ['every', 'every'], ['all?', 'every'], ['all', 'every'], ['none?', 'none'],
  ['slice', 'slice'], ['take', 'take'], ['drop', 'drop'], ['concat', 'concat'],
  ['keys', 'keys'], ['values', 'values'], ['entries', 'entries'], ['items', 'entries'],
  ['to_a', 'toArray'], ['toarray', 'toArray'], ['to_h', 'toObject'], ['toobject', 'toObject'],
  ['empty?', 'empty'], ['isempty', 'empty'], ['is_empty', 'empty'],
  ['starts_with?', 'startsWith'], ['start_with?', 'startsWith'], ['startswith', 'startsWith'],
  ['ends_with?', 'endsWith'], ['end_with?', 'endsWith'], ['endswith', 'endsWith'],
  ['even?', 'even'], ['odd?', 'odd'], ['positive?', 'positive'], ['negative?', 'negative'],
  ['zero?', 'zero'], ['abs', 'abs'], ['round', 'round'], ['floor', 'floor'], ['ceil', 'ceil'],
  ['to_i', 'toInt'], ['to_f', 'toFloat'], ['to_s', 'toString']
]);

const mutators = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'sort!', 'reverse!', 'append',
  'extend', 'insert', 'clear', 'update', 'delete', 'delete_at', 'concat!', 'fill', 'remove', 'popitem',
  'setdefault', 'reverse_each', 'each!']);

function identifierStart(ch) { return Boolean(ch) && /[A-Za-z_$]/.test(ch); }
function identifierPart(ch) { return Boolean(ch) && /[A-Za-z0-9_$]/.test(ch); }
function digit(ch) { return Boolean(ch) && /[0-9]/.test(ch); }

// Remove a trailing comment without touching quoted text.
function stripComment(line, language) {
  let quote = '', escaped = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (language === 'python' || language === 'ruby') {
      if (ch === '#') return line.slice(0, i);
    } else if (ch === '/' && line[i + 1] === '/') return line.slice(0, i);
  }
  return line;
}

function stringValue(raw, language) {
  const quote = raw[0], body = raw.slice(1, -1);
  if (quote === '`' && body.includes('${')) fail();
  if (body.includes('#{')) fail();
  let out = '';
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch !== '\\') { out += ch; continue; }
    const next = body[++i];
    if (next === undefined) fail();
    if (language === 'ruby' && !['\\', "'", '"', 'n', 't', 'r'].includes(next)) { out += '\\' + next; continue; }
    out += ({ n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'", '`': '`', b: '\b', f: '\f', v: '\v', 0: '\0' })[next] ?? next;
  }
  return out;
}

class Reader {
  constructor(text, options = {}) {
    this.text = String(text);
    this.i = 0;
    this.language = options.language || 'ruby';
    this.bindings = options.bindings instanceof Map ? new Map(options.bindings) : new Map(Object.entries(options.bindings || {}));
    this.budget = options.budget || { n: 0, calls: 0 };
    this.namespaces = options.namespaces || null;
    if (this.text.length > MAX_EXPRESSION) fail();
  }

  spend(n = 1) {
    this.budget.n += n;
    if (this.budget.n > MAX_BUDGET) fail();
  }

  skip() {
    while (this.i < this.text.length && /\s/.test(this.text[this.i])) this.i += 1;
  }

  finishValue() {
    this.skip();
    return this.i >= this.text.length;
  }

  peek(offset = 0) { return this.text[this.i + offset]; }

  match(text) {
    if (this.text.startsWith(text, this.i)) { this.i += text.length; return true; }
    return false;
  }

  matchWord(word) {
    if (!this.text.startsWith(word, this.i)) return false;
    const before = this.text[this.i - 1], after = this.text[this.i + word.length];
    if (identifierPart(before) || identifierPart(after)) return false;
    this.i += word.length;
    return true;
  }

  expect(text) { if (!this.match(text)) fail(); }

  parse() {
    const value = this.expression();
    if (!this.finishValue()) fail();
    return value;
  }

  expression() { return this.orExpression(); }

  orExpression() {
    let left = this.andExpression();
    for (;;) {
      this.spend();
      this.skip();
      if (this.match('||') || this.matchWord('or')) left = this.truthyValue(left) ? left : this.andExpression();
      else break;
    }
    return left;
  }

  truthyValue(value) { return truthy(value, this.language); }

  andExpression() {
    let left = this.equality();
    for (;;) {
      this.spend();
      this.skip();
      if (this.match('&&') || this.matchWord('and')) left = this.truthyValue(left) ? this.equality() : left;
      else break;
    }
    return left;
  }

  equality() {
    let left = this.comparison();
    for (;;) {
      this.spend();
      this.skip();
      if (this.match('===')) left = this.strictEqual(left, this.comparison());
      else if (this.match('!==')) left = !this.strictEqual(left, this.comparison());
      else if (this.match('==')) left = same(left, this.comparison());
      else if (this.match('!=')) left = !same(left, this.comparison());
      else break;
    }
    return left;
  }

  comparison() {
    let left = this.additive();
    for (;;) {
      this.spend();
      this.skip();
      if (this.match('<=')) left = this.compare(left, this.additive(), '<=');
      else if (this.match('>=')) left = this.compare(left, this.additive(), '>=');
      else if (this.match('<')) left = this.compare(left, this.additive(), '<');
      else if (this.match('>')) left = this.compare(left, this.additive(), '>');
      else if (this.matchWord('in')) left = this.includes(left, this.additive());
      else if (this.matchWord('not')) {
        if (!this.matchWord('in')) fail();
        left = !this.includes(left, this.additive());
      } else break;
    }
    return left;
  }

  strictEqual(a, b) {
    if (Array.isArray(a) || (a && typeof a === 'object') || Array.isArray(b) || (b && typeof b === 'object')) {
      if (Array.isArray(a) || Array.isArray(b)) fail();
      return a === b;
    }
    return a === b;
  }

  compare(a, b, op) {
    if (typeof a === 'number' && typeof b === 'number') return op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : a >= b;
    if (typeof a === 'string' && typeof b === 'string') return op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : a >= b;
    fail();
  }

  includes(needle, haystack) {
    if (typeof haystack === 'string') return haystack.includes(String(needle));
    if (Array.isArray(haystack)) return haystack.some(item => same(item, needle));
    if (haystack && typeof haystack === 'object') return Object.hasOwn(haystack, String(needle));
    fail();
  }

  additive() {
    let left = this.multiplicative();
    for (;;) {
      this.spend();
      this.skip();
      if (this.match('+')) left = this.add(left, this.multiplicative());
      else if (this.peek() === '-' && this.peek(1) !== '>') { this.i += 1; left = this.subtract(left, this.multiplicative()); }
      else break;
    }
    return left;
  }

  multiplicative() {
    let left = this.unary();
    for (;;) {
      this.spend();
      this.skip();
      if (this.match('*') && !this.match('*')) left = this.multiply(left, this.unary());
      else if (this.match('**')) left = this.power(left, this.unary());
      else if (this.match('/')) left = this.divide(left, this.unary());
      else if (this.match('%')) left = this.modulo(left, this.unary());
      else break;
    }
    return left;
  }

  unary() {
    this.skip();
    if (this.match('!')) return !truthy(this.unary(), this.language);
    if (this.peek() === '-' && this.peek(1) !== '>') { this.i += 1; return this.negate(this.unary()); }
    if (this.match('+')) return this.unary();
    return this.postfix(this.primary());
  }

  numeric(value) { if (typeof value !== 'number' || !Number.isFinite(value)) fail(); return value; }

  add(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return displayNumber(a + b);
    if (typeof a === 'string' && typeof b === 'string') {
      if (a.length + b.length > MAX_STRING) fail();
      return a + b;
    }
    if (this.language === 'ruby' && Array.isArray(a) && Array.isArray(b)) return this.limitArray([...a, ...b]);
    if (this.language === 'python' && Array.isArray(a) && Array.isArray(b)) return this.limitArray([...a, ...b]);
    fail();
  }

  subtract(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return displayNumber(a - b);
    fail();
  }

  multiply(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return displayNumber(a * b);
    if (typeof a === 'string' && typeof b === 'number' && this.language !== 'javascript' && Number.isInteger(b) && b >= 0) {
      if (a.length * b > MAX_STRING) fail();
      return a.repeat(b);
    }
    fail();
  }

  divide(a, b) {
    if (typeof a !== 'number' || typeof b !== 'number' || b === 0) fail();
    if (this.language === 'ruby' && Number.isInteger(a) && Number.isInteger(b)) return Math.floor(a / b);
    return displayNumber(a / b);
  }

  modulo(a, b) {
    if (typeof a !== 'number' || typeof b !== 'number' || b === 0) fail();
    const value = a % b;
    return displayNumber(this.language === 'ruby' || this.language === 'python' ? ((value % b) + b) % b : value);
  }

  power(a, b) {
    if (typeof a !== 'number' || typeof b !== 'number') fail();
    return displayNumber(a ** b);
  }

  negate(value) {
    if (typeof value === 'number') return -value;
    fail();
  }

  limitArray(value) {
    if (!Array.isArray(value) || value.length > MAX_ITEMS) fail();
    return value;
  }

  postfix(start) {
    let value = start;
    for (;;) {
      this.spend();
      this.skip();
      if (this.match('?.')) {
        const name = this.identifierName();
        if (value === null || value === undefined) return null;
        value = this.property(value, name);
      } else if (this.match('.') || (this.language === 'ruby' && this.match('&.'))) {
        const name = this.identifierName();
        this.skip();
        if (this.peek() === '(') value = this.method(value, name, this.arguments());
        else {
          // Ruby lets a block follow a parenless call: nums.select { |n| ... }
          let args = [];
          if (this.language === 'ruby' && this.peek() === '{') {
            const block = this.callback();
            if (!block) fail();
            args = [block];
          }
          value = this.method(value, name, args);
        }
      } else if (this.match('[')) {
        value = this.index(value);
      } else break;
    }
    return value;
  }

  identifierName() {
    this.skip();
    const start = this.i;
    if (!identifierStart(this.peek())) fail();
    this.i += 1;
    while (identifierPart(this.peek()) || (this.language === 'ruby' && (this.peek() === '?' || this.peek() === '!'))) this.i += 1;
    return this.text.slice(start, this.i);
  }

  primary() {
    this.skip();
    const ch = this.peek();
    if (ch === undefined) fail();
    if (ch === '(') {
      this.i += 1;
      const value = this.expression();
      this.expect(')');
      return value;
    }
    if (ch === '[') return this.array();
    if (ch === '{') return this.object();
    if (ch === '"' || ch === "'" || ch === '`') return this.string();
    if (this.language === 'ruby' && ch === ':' && identifierStart(this.peek(1))) {
      this.i += 1;
      return this.identifierName();
    }
    if (this.language === 'ruby' && ch === '%' && this.peek(1) === 'w') return this.words();
    if (digit(ch) || (ch === '.' && digit(this.peek(1)))) return this.number();
    if (identifierStart(ch)) return this.identifier();
    fail();
  }

  string() {
    const quote = this.peek();
    let i = this.i + 1, escaped = false;
    for (; i < this.text.length; i += 1) {
      const ch = this.text[i];
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === quote) {
        const raw = this.text.slice(this.i, i + 1);
        this.i = i + 1;
        const value = stringValue(raw, this.language);
        if (value.length > MAX_STRING) fail();
        return value;
      }
    }
    fail();
  }

  words() {
    this.i += 2;
    const open = this.peek(), close = open === '[' ? ']' : open === '(' ? ')' : open === '{' ? '}' : '';
    if (!close) fail();
    this.i += 1;
    const start = this.i;
    const end = this.text.indexOf(close, start);
    if (end < 0) fail();
    this.i = end + 1;
    const words = this.text.slice(start, end).trim().split(/\s+/).filter(Boolean);
    if (words.length > MAX_ITEMS) fail();
    return words;
  }

  number() {
    const start = this.i;
    while (digit(this.peek()) || this.peek() === '_') this.i += 1;
    if (this.peek() === '.' && digit(this.peek(1))) {
      this.i += 1;
      while (digit(this.peek()) || this.peek() === '_') this.i += 1;
    }
    if (this.peek() === 'e' || this.peek() === 'E') {
      this.i += 1;
      if (this.peek() === '+' || this.peek() === '-') this.i += 1;
      while (digit(this.peek())) this.i += 1;
    }
    const value = Number(this.text.slice(start, this.i).replace(/_/g, ''));
    if (!Number.isFinite(value)) fail();
    return value;
  }

  array() {
    this.expect('[');
    const values = [];
    for (;;) {
      this.skip();
      if (this.match(']')) return this.limitArray(values);
      if (this.match('...') || (this.language === 'ruby' && this.match('*'))) {
        const spread = this.expression();
        if (!Array.isArray(spread)) fail();
        values.push(...spread);
      } else {
        values.push(this.expression());
      }
      if (values.length > MAX_ITEMS) fail();
      this.skip();
      if (this.match(',')) continue;
      this.expect(']');
      return this.limitArray(values);
    }
  }

  object() {
    this.expect('{');
    const value = {};
    for (;;) {
      this.skip();
      if (this.match('}')) return value;
      let key;
      if (this.peek() === '"' || this.peek() === "'") key = this.string();
      else if (digit(this.peek())) key = String(this.number());
      else if (this.peek() === ':' && identifierStart(this.peek(1))) { this.i += 1; key = this.identifierName(); }
      else if (identifierStart(this.peek())) key = this.identifierName();
      else fail();
      this.skip();
      if (this.match('=>')) { /* Ruby hash rocket */ }
      else this.expect(':');
      value[key] = this.expression();
      if (Object.keys(value).length > MAX_ITEMS) fail();
      this.skip();
      if (this.match(',')) continue;
      this.expect('}');
      return value;
    }
  }

  identifier() {
    const start = this.i;
    const name = this.identifierName();
    if (name === 'true' || name === 'True') return true;
    if (name === 'false' || name === 'False') return false;
    if (name === 'null' || name === 'nil' || name === 'None' || name === 'none') return null;
    if (name === 'undefined') fail();
    this.skip();
    if (this.peek() === '(') {
      const args = this.arguments();
      return this.call(name, args);
    }
    if (name === 'Math' && this.language === 'javascript') {
      this.skip();
      this.expect('.');
      return { __namespace: 'Math' };
    }
    if (this.bindings.has(name)) return this.bindings.get(name);
    if (name === 'Infinity') return Number.POSITIVE_INFINITY;
    fail();
  }

  arguments() {
    this.expect('(');
    const args = [];
    this.skip();
    if (this.match(')')) return args;
    for (;;) {
      this.skip();
      const callback = this.callback();
      args.push(callback ?? this.expression());
      this.skip();
      if (this.match(',')) continue;
      this.expect(')');
      return args;
    }
  }

  callback() {
    const saved = this.i;
    try {
      if (this.language === 'ruby') return this.rubyBlock();
      if (this.language === 'python') return this.lambda();
      return this.arrow();
    } catch (error) {
      if (error instanceof Unknown) { this.i = saved; return null; }
      throw error;
    }
  }

  arrow() {
    this.skip();
    const start = this.i;
    const params = [];
    if (this.match('(')) {
      this.skip();
      if (!this.match(')')) {
        for (;;) {
          params.push(this.identifierName());
          this.skip();
          if (this.match(',')) { this.skip(); continue; }
          this.expect(')');
          break;
        }
      }
    } else {
      params.push(this.identifierName());
    }
    this.skip();
    if (!this.match('=>')) { this.i = start; fail(); }
    this.skip();
    if (this.peek() === '{') {
      const open = this.i;
      const close = this.matching(open, '{', '}');
      if (close < 0) fail();
      const body = this.text.slice(open + 1, close).trim();
      const single = body.match(/^return\s+([\s\S]*?);?\s*$/);
      if (!single || /[;{}]/.test(single[1])) fail();
      this.i = close + 1;
      return { __callback: true, params, body: single[1] };
    }
    const bodyStart = this.i;
    const end = this.expressionEnd(bodyStart);
    if (end <= bodyStart) fail();
    this.i = end;
    return { __callback: true, params, body: this.text.slice(bodyStart, end) };
  }

  lambda() {
    this.skip();
    if (!this.matchWord('lambda')) fail();
    const params = [];
    this.skip();
    for (;;) {
      this.skip();
      if (this.match(':')) break;
      params.push(this.identifierName());
      this.skip();
      if (this.match(',')) continue;
      this.expect(':');
      break;
    }
    const bodyStart = this.i;
    const end = this.expressionEnd(bodyStart);
    if (end <= bodyStart) fail();
    this.i = end;
    return { __callback: true, params, body: this.text.slice(bodyStart, end) };
  }

  rubyBlock() {
    this.skip();
    const open = this.i;
    if (!this.match('{')) fail();
    this.skip();
    if (!this.match('|')) fail();
    const params = [];
    for (;;) {
      this.skip();
      if (this.match('|')) break;
      params.push(this.identifierName());
      this.skip();
      if (this.match(',')) continue;
      this.expect('|');
      break;
    }
    const close = this.matching(open, '{', '}');
    if (close < 0) fail();
    const body = this.text.slice(this.i, close).trim();
    if (!body || /[;{}]/.test(body)) fail();
    this.i = close + 1;
    return { __callback: true, params, body };
  }

  matching(open, opener, closer) {
    let depth = 0, quote = '', escaped = false;
    for (let i = open; i < this.text.length; i += 1) {
      const ch = this.text[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
      if (ch === opener) depth += 1;
      else if (ch === closer && --depth === 0) return i;
    }
    return -1;
  }

  expressionEnd(start) {
    let depth = 0, quote = '', escaped = false;
    for (let i = start; i < this.text.length; i += 1) {
      const ch = this.text[i];
      if (quote) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
      if (ch === '(' || ch === '[' || ch === '{') depth += 1;
      else if (ch === ')' || ch === ']' || ch === '}') {
        if (depth === 0) return i;
        depth -= 1;
      } else if (ch === ',' && depth === 0) return i;
    }
    return this.text.length;
  }

  call(name, args) {
    const language = this.language;
    const method = name.toLowerCase();
    const first = args[0];
    if (method === 'len' && language === 'python' && args.length === 1) return this.length(first);
    if (method === 'abs' && args.length === 1 && typeof first === 'number') return Math.abs(first);
    if (method === 'round' && args.length >= 1 && typeof first === 'number') return this.round(first, args[1]);
    if (method === 'sum' && args.length === 1 && Array.isArray(first)) return this.arraySum(first);
    if (method === 'sorted' && language === 'python' && args.length === 1) return this.sortArray(first, []);
    if (method === 'min' && args.length) return this.minMax(args, 'min');
    if (method === 'max' && args.length) return this.minMax(args, 'max');
    if (method === 'str' && language === 'python' && args.length === 1) return this.toString(first);
    if (method === 'int' && args.length === 1) return this.toInteger(first);
    if (method === 'float' && args.length === 1) return this.toFloat(first);
    if (method === 'integer' && language === 'ruby' && args.length === 1) return this.toInteger(first);
    if (method === 'float' && language === 'ruby' && args.length === 1) return this.toFloat(first);
    if (method === 'number' && language === 'javascript' && args.length === 1) return this.toFloat(first);
    if (method === 'string' && language === 'javascript' && args.length === 1) return this.toString(first);
    if (method === 'boolean' && language === 'javascript' && args.length === 1) return Boolean(first);
    if (method === 'bool' && language === 'python' && args.length === 1) return Boolean(first);
    if (method === 'list' && language === 'python' && args.length <= 1) return args.length ? this.toArray(first) : [];
    if (method === 'reverse' && language === 'python' && args.length === 1) return this.reverse(args[0]);
    if (method === 'sorted' && args.length === 1) return this.sortArray(first, []);
    if (method === 'abs' && args.length === 1) return Math.abs(first);
    fail();
  }

  property(value, name) {
    if (value && value.__namespace === 'Math') fail();
    if (typeof value === 'string' && name === 'length') return [...value].length;
    if (Array.isArray(value) && name === 'length') return value.length;
    if (value && typeof value === 'object' && !Array.isArray(value) && Object.hasOwn(value, name)) return value[name];
    const lower = name.toLowerCase();
    if (typeof value === 'string') {
      const op = stringMethods.get(lower);
      if (op) return this.stringOp(value, op, []);
    }
    if (Array.isArray(value)) {
      const op = arrayMethods.get(lower);
      if (op && !['sort', 'reverse'].includes(op)) return this.arrayOp(value, op, [], name);
    }
    if (typeof value === 'number') {
      const op = arrayMethods.get(lower) || stringMethods.get(lower);
      if (!op) fail();
      if (['even', 'odd', 'positive', 'negative', 'zero', 'abs', 'round', 'floor', 'ceil', 'toString'].includes(op)) return this.numberOp(value, op, []);
    }
    fail();
  }

  method(value, name, args) {
    if (value && value.__namespace === 'Math') return this.math(name, args);
    if (typeof value === 'string') {
      const op = stringMethods.get(name.toLowerCase());
      if (op) return this.stringOp(value, op, args);
      if (name === 'bytes') return new TextEncoder().encode(value).length;
      fail();
    }
    if (Array.isArray(value)) {
      const op = arrayMethods.get(name.toLowerCase());
      if (op) {
        if (mutators.has(name)) fail();
        return this.arrayOp(value, op, args, name);
      }
      fail();
    }
    if (value && typeof value === 'object') {
      const op = arrayMethods.get(name.toLowerCase()) || stringMethods.get(name.toLowerCase());
      if (op) return this.objectOp(value, op, args, name);
      fail();
    }
    if (typeof value === 'number') {
      const op = arrayMethods.get(name.toLowerCase()) || stringMethods.get(name.toLowerCase());
      if (op) return this.numberOp(value, op, args);
    }
    fail();
  }

  math(name, args) {
    if (name === 'abs' && args.length === 1) return Math.abs(args[0]);
    if (name === 'floor' && args.length === 1) return Math.floor(args[0]);
    if (name === 'ceil' && args.length === 1) return Math.ceil(args[0]);
    if (name === 'round' && args.length === 1) return Math.round(args[0]);
    if (name === 'sqrt' && args.length === 1 && args[0] >= 0) return Math.sqrt(args[0]);
    if (name === 'min' && args.length > 1) return Math.min(...args);
    if (name === 'max' && args.length > 1) return Math.max(...args);
    if (name === 'pow' && args.length === 2) return Math.pow(args[0], args[1]);
    fail();
  }

  length(value) {
    if (typeof value === 'string') return [...value].length;
    if (Array.isArray(value)) return value.length;
    if (value && typeof value === 'object') return Object.keys(value).length;
    fail();
  }

  toString(value) {
    if (typeof value === 'string') return value;
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (value === null) return this.language === 'javascript' ? 'null' : '';
    fail();
  }

  toInteger(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
    if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) return Number(value.trim());
    fail();
  }

  toFloat(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value.trim())) return Number(value.trim());
    fail();
  }

  toArray(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') return [...value];
    fail();
  }

  round(value, precision) {
    if (typeof value !== 'number') fail();
    if (precision === undefined) return Math.round(value);
    const factor = 10 ** Number(precision);
    return Math.round(value * factor) / factor;
  }

  numberOp(value, op, args) {
    if (typeof value !== 'number') fail();
    if (op === 'abs') return Math.abs(value);
    if (op === 'round') return this.round(value, args[0]);
    if (op === 'floor') return Math.floor(value);
    if (op === 'ceil') return Math.ceil(value);
    if (op === 'even') return Number.isInteger(value) && value % 2 === 0;
    if (op === 'odd') return Number.isInteger(value) && Math.abs(value % 2) === 1;
    if (op === 'positive') return value > 0;
    if (op === 'negative') return value < 0;
    if (op === 'zero') return value === 0;
    if (op === 'toString') return String(value);
    if (op === 'toInt') return Math.trunc(value);
    if (op === 'toFloat') return value;
    fail();
  }

  stringOp(value, op, args) {
    if (op === 'upper') return value.toUpperCase().slice(0, MAX_STRING);
    if (op === 'lower') return value.toLowerCase().slice(0, MAX_STRING);
    if (op === 'capitalize') return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
    if (op === 'swapcase') return [...value].map(ch => ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()).join('');
    if (op === 'title') return value.replace(/\w\S*/g, word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
    if (op === 'strip') return value.replace(/^[ \t\r\n\f\v]+|[ \t\r\n\f\v]+$/g, '');
    if (op === 'lstrip') return value.replace(/^[ \t\r\n\f\v]+/, '');
    if (op === 'rstrip') return value.replace(/[ \t\r\n\f\v]+$/, '');
    if (op === 'chomp') return value.replace(/\r?\n$/, '');
    if (op === 'length') return [...value].length;
    if (op === 'empty') return value.length === 0;
    if (op === 'toString') return value;
    if (op === 'toInt') return this.toInteger(value);
    if (op === 'toFloat') return this.toFloat(value);
    if (op === 'even' || op === 'odd' || op === 'positive' || op === 'negative' || op === 'zero') fail();
    if (op === 'split') {
      if (args.length === 0) return value.trim() ? value.trim().split(/\s+/) : [];
      if (typeof args[0] !== 'string') fail();
      return value.split(args[0]);
    }
    if (op === 'join') {
      if (args.length !== 1 || !Array.isArray(args[0])) fail();
      const parts = args[0];
      if (!parts.every(item => typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean' || item === null)) fail();
      const text = parts.map(item => item === null ? '' : String(item)).join(value);
      if (text.length > MAX_STRING) fail();
      return text;
    }
    if (op === 'lines') return value.split(/\r?\n/);
    if (op === 'chars') { if (args.length) fail(); return [...value]; }
    if (op === 'includes') {
      if (args.length !== 1) fail();
      return value.includes(args[0]);
    }
    if (op === 'startsWith') { if (args.length !== 1) fail(); return value.startsWith(args[0]); }
    if (op === 'endsWith') { if (args.length !== 1) fail(); return value.endsWith(args[0]); }
    if (op === 'indexOf') { if (args.length !== 1) fail(); return value.indexOf(args[0]); }
    if (op === 'slice') return this.slice(value, args);
    if (op === 'reverse') return [...value].reverse().join('');
    if (op === 'at') { if (args.length !== 1) fail(); const index = Number(args[0]); return [...value].at(index) ?? null; }
    if (op === 'take') { if (args.length !== 1) fail(); return [...value].slice(0, Math.max(0, Number(args[0]))); }
    fail();
  }

  slice(value, args) {
    if (args.length > 2) fail();
    const list = typeof value === 'string' ? [...value] : value;
    if (!Array.isArray(list)) fail();
    const start = Number(args[0] ?? 0), end = args.length > 1 && args[1] !== null ? Number(args[1]) : undefined;
    if (!Number.isFinite(start) || (end !== undefined && !Number.isFinite(end))) fail();
    const result = list.slice(start, end);
    return typeof value === 'string' ? result.join('') : this.limitArray(result);
  }

  arrayOp(value, op, args, name = '') {
    const list = value;
    if (op === 'length') { if (args.length) fail(); return list.length; }
    if (op === 'count') {
      if (args.length === 0) return list.length;
      if (args.length === 1) return list.filter(item => same(item, args[0])).length;
      fail();
    }
    if (op === 'first') { if (args.length) fail(); return list[0] ?? null; }
    if (op === 'last') { if (args.length) fail(); return list.at(-1) ?? null; }
    if (op === 'at') { if (args.length !== 1) fail(); return list.at(Number(args[0])) ?? null; }
    if (op === 'join') {
      const separator = args.length ? args[0] : (this.language === 'ruby' ? '' : ',');
      if (typeof separator !== 'string') fail();
      if (!list.every(item => typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean' || item === null)) fail();
      const parts = list.map(item => item === null ? '' : String(item));
      const text = parts.join(separator);
      if (text.length > MAX_STRING) fail();
      return text;
    }
    if (op === 'reverse') { if (args.length) fail(); return this.limitArray([...list].reverse()); }
    if (op === 'sort') return this.sortArray(list, args);
    if (op === 'uniq') {
      if (args.length) fail();
      const seen = [];
      for (const item of list) if (!seen.some(existing => same(existing, item))) seen.push(item);
      return this.limitArray(seen);
    }
    if (op === 'compact') { if (args.length) fail(); return this.limitArray(list.filter(item => item !== null && item !== undefined)); }
    if (op === 'flatten') {
      if (args.length > 1) fail();
      const depth = args.length ? Number(args[0]) : Infinity;
      if (!Number.isFinite(depth) && depth !== Infinity) fail();
      const flat = list.flat(Number.isInteger(depth) ? depth : Infinity);
      return this.limitArray(flat);
    }
    if (op === 'sum') {
      if (args.length) fail();
      return this.arraySum(list);
    }
    if (op === 'min' || op === 'max') {
      if (args.length) fail();
      if (!list.length) return null;
      if (!list.every(item => typeof item === 'number' || typeof item === 'string')) fail();
      return op === 'min' ? list.reduce((a, b) => (a < b ? a : b)) : list.reduce((a, b) => (a > b ? a : b));
    }
    if (op === 'includes') { if (args.length !== 1) fail(); return list.some(item => same(item, args[0])); }
    if (op === 'indexOf') { if (args.length !== 1) fail(); return list.findIndex(item => same(item, args[0])); }
    if (op === 'take') { if (args.length !== 1) fail(); return this.limitArray(list.slice(0, Math.max(0, Number(args[0])))); }
    if (op === 'drop') { if (args.length !== 1) fail(); return this.limitArray(list.slice(Math.max(0, Number(args[0])))); }
    if (op === 'concat') { if (args.length !== 1 || !Array.isArray(args[0])) fail(); return this.limitArray([...list, ...args[0]]); }
    if (op === 'slice') return this.slice(list, args);
    if (op === 'map') return this.iterate(list, args, 'map');
    if (op === 'filter') return this.iterate(list, args, 'filter');
    if (op === 'reject') return this.iterate(list, args, 'reject');
    if (op === 'each') return this.iterate(list, args, 'each');
    if (op === 'flatMap') return this.iterate(list, args, 'flatMap');
    if (op === 'find') return this.iterate(list, args, 'find');
    if (op === 'some') return this.iterate(list, args, 'some');
    if (op === 'every') return this.iterate(list, args, 'every');
    if (op === 'none') return this.iterate(list, args, 'none');
    if (op === 'reduce') return this.iterate(list, args, 'reduce');
    if (op === 'even') { if (list.length !== 1) fail(); return this.numberOp(Number(list[0]), 'even', []); }
    if (op === 'odd') { if (list.length !== 1) fail(); return this.numberOp(Number(list[0]), 'odd', []); }
    if (op === 'keys' || op === 'values' || op === 'entries') fail();
    if (op === 'empty') { if (args.length) fail(); return list.length === 0; }
    fail();
  }

  objectOp(value, op, args, name = '') {
    if (op === 'keys') { if (args.length) fail(); return Object.keys(value); }
    if (op === 'values') { if (args.length) fail(); return Object.values(value); }
    if (op === 'entries') { if (args.length) fail(); return Object.entries(value).map(([key, item]) => [key, item]); }
    if (op === 'length') { if (args.length) fail(); return Object.keys(value).length; }
    if (op === 'empty') { if (args.length) fail(); return Object.keys(value).length === 0; }
    if (op === 'includes' || op === 'hasOwnProperty') { if (args.length !== 1) fail(); return Object.hasOwn(value, String(args[0])); }
    if (op === 'toArray') { if (args.length) fail(); return Object.values(value); }
    if (op === 'toObject') { if (args.length) fail(); return value; }
    fail();
  }

  arraySum(list) {
    if (!list.every(item => typeof item === 'number' && Number.isFinite(item))) fail();
    return displayNumber(list.reduce((a, b) => a + b, 0));
  }

  minMax(args, op) {
    const values = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
    if (!values.length) return null;
    if (!values.every(item => typeof item === 'number')) fail();
    return op === 'min' ? Math.min(...values) : Math.max(...values);
  }

  sortArray(list, args) {
    let values;
    if (args.length === 0) {
      values = [...list];
      if (this.language === 'javascript') values.sort();
      else values.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    } else {
      const comparator = args[0];
      if (!comparator?.__callback || comparator.params.length < 2) fail();
      values = [...list];
      values.sort((a, b) => {
        const result = this.runCallback(comparator, [a, b]);
        if (typeof result !== 'number') fail();
        return result;
      });
    }
    return this.limitArray(values);
  }

  iterate(list, args, mode) {
    const callback = args[0];
    if (!callback?.__callback || callback.params.length < 1) fail();
    if (list.length > MAX_ITEMS) fail();
    const initial = args.length > 1 ? args[1] : undefined;
    if (mode === 'map') return this.limitArray(list.map(item => this.runCallback(callback, [item])));
    if (mode === 'flatMap') {
      const mapped = list.map(item => this.runCallback(callback, [item]));
      return this.limitArray(mapped.flat());
    }
    if (mode === 'filter') return this.limitArray(list.filter(item => truthy(this.runCallback(callback, [item]), this.language)));
    if (mode === 'reject') return this.limitArray(list.filter(item => !truthy(this.runCallback(callback, [item]), this.language)));
    if (mode === 'each') { for (const item of list) this.runCallback(callback, [item]); return list; }
    if (mode === 'find') {
      for (const item of list) if (truthy(this.runCallback(callback, [item]), this.language)) return item;
      return null;
    }
    if (mode === 'some') { for (const item of list) if (truthy(this.runCallback(callback, [item]), this.language)) return true; return false; }
    if (mode === 'every') { for (const item of list) if (!truthy(this.runCallback(callback, [item]), this.language)) return false; return true; }
    if (mode === 'none') { for (const item of list) if (truthy(this.runCallback(callback, [item]), this.language)) return false; return true; }
    if (mode === 'reduce') {
      if (!list.length && initial === undefined) fail();
      let acc = initial === undefined ? list[0] : initial;
      let start = initial === undefined ? 1 : 0;
      if (callback.params.length >= 2) for (let i = start; i < list.length; i += 1) acc = this.runCallback(callback, [acc, list[i]]);
      else for (let i = start; i < list.length; i += 1) acc = this.runCallback(callback, [acc, list[i]]);
      return acc;
    }
    fail();
  }

  runCallback(callback, args) {
    this.budget.calls += 1;
    if (this.budget.calls > MAX_BUDGET) fail();
    if (!callback || !callback.__callback) fail();
    const bindings = new Map(this.bindings);
    callback.params.forEach((name, index) => bindings.set(name, args[index]));
    const reader = new Reader(callback.body, { language: this.language, bindings, budget: this.budget });
    return reader.parse();
  }

  index(value) {
    this.skip();
    let start, end, sliced = false;
    if (this.peek() === ':') sliced = true;
    else start = this.expression();
    this.skip();
    if (this.match(':')) {
      sliced = true;
      this.skip();
      if (this.peek() !== ']') end = this.expression();
    }
    this.expect(']');
    if (sliced) {
      if (typeof value === 'string' || Array.isArray(value)) {
        const list = typeof value === 'string' ? [...value] : value;
        const result = list.slice(start === undefined ? 0 : Number(start), end === undefined ? undefined : Number(end));
        return typeof value === 'string' ? result.join('') : this.limitArray(result);
      }
      fail();
    }
    if (Array.isArray(value) || typeof value === 'string') {
      const list = typeof value === 'string' ? [...value] : value;
      const index = Number(start);
      if (!Number.isInteger(index)) fail();
      if (index < 0 && this.language === 'javascript') fail();
      const item = list.at(index);
      return item === undefined ? null : item;
    }
    if (value && typeof value === 'object') {
      const key = String(start);
      return Object.hasOwn(value, key) ? value[key] : null;
    }
    fail();
  }
}

export function evaluateExpression(text, bindings, language = 'ruby') {
  if (typeof text !== 'string') return { known: false };
  const expression = text.trim();
  if (!expression || expression.length > MAX_EXPRESSION) return { known: false };
  try {
    const reader = new Reader(expression, { language, bindings });
    const value = reader.parse();
    return ok(value);
  } catch (error) {
    if (error instanceof Unknown) return { known: false };
    return { known: false };
  }
}

// Legacy binding names still used by the panels.
const declaration = /^\s*(?:(?:let|const|var|auto|final|int|long|short|byte|double|float|bool|boolean|string|String|char|object|dynamic|vector\s*<[^>]+>|int\s*\[\s*\]|double\s*\[\s*\]|string\s*\[\s*\]|const\s+char)\s+)?(?:mut\s+)?(?:\*\s*)?([A-Za-z_$][\w$]*)\s*(?:\[\s*\])?\s*(?::\s*[^=]+)?(?:\s+[A-Za-z_$][\w$<>\[\].]*)?\s*(=(?!=|>)|:=|\+=|-=|\*=|\/=)\s*(.+?)\s*;?\s*$/;
const control = /^\s*(?:if|unless|elsif|else|while|until|for|foreach|case|when|switch|match|loop|begin|rescue|ensure|def|class|module|enum|struct|impl|fn|function|return|break|next|yield|import|from|package|use|require)\b/;

function braceDelta(line) {
  let depth = 0, quote = '', escaped = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
  }
  return depth;
}

function prepareRhs(rhs, language) {
  let text = rhs;
  if (language === 'rust') text = text.replace(/^vec!\[/, '[');
  if (['go', 'cpp', 'c', 'csharp', 'java'].includes(language)) {
    const typed = text.match(/^(?:\[\][A-Za-z_][\w.]*|new\s+[A-Za-z_][\w.]*(?:\[\s*\])?|[A-Za-z_][\w.]*\[\s*\])\s*\{([\s\S]*)\}$/);
    if (typed) text = '[' + typed[1] + ']';
    else if (/^\{[\s\S]*\}$/.test(text)) text = '[' + text.slice(1, -1) + ']';
  }
  return text;
}

function isMutatorLine(line) {
  const match = line.match(/^\s*([A-Za-z_$][\w$]*)\s*(?:<<|\.(?:push|pop|shift|unshift|splice|sort!?|reverse!?|append|extend|insert|clear|update|delete|delete_at|remove|fill|popitem|add|discard)\b)/);
  return match ? match[1] : null;
}

function scopeOf(bindings) {
  const scope = new Map();
  for (const [name, entry] of bindings) if (entry?.known) scope.set(name, entry.value);
  return scope;
}

// The panels ask for the same program several times per keystroke (map, strip,
// preview). Cache the last few results; callers get a copy because observations
// are layered onto the map afterwards.
const bindingCache = new Map();
export function liveBindings(source, language = 'ruby') {
  if (typeof source !== 'string') return new Map();
  const cacheKey = language + '\u0000' + source;
  const cached = bindingCache.get(cacheKey);
  if (cached) { bindingCache.delete(cacheKey); bindingCache.set(cacheKey, cached); return new Map(cached); }
  const bindings = new Map();
  const text = source.slice(-MAX_TEXT);
  let depth = 0;
  for (const raw of text.split('\n')) {
    const clean = stripComment(raw, language).trimEnd();
    if (!clean.trim()) continue;
    if (depth > 0) { depth += braceDelta(clean); continue; }
    if (control.test(clean)) { depth += braceDelta(clean); continue; }
    const mutator = isMutatorLine(clean);
    if (mutator && bindings.has(mutator)) {
      bindings.set(mutator, { known: false });
      depth += braceDelta(clean);
      continue;
    }
    const match = clean.match(declaration);
    if (!match) { depth += braceDelta(clean); continue; }
    const [, name, operator, rawRhs] = match;
    if (control.test(rawRhs)) { depth += braceDelta(clean); continue; }
    if (operator === '=' || operator === ':=') {
      const rhs = prepareRhs(rawRhs, language);
      const literalOnly = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|-?\d+(?:\.\d+)?|true|false|nil|None|null|\[[\s\S]*\]|\{[\s\S]*\})$/i.test(rhs);
      const result = evaluateExpression(rhs, scopeOf(bindings), language);
      bindings.set(name, result.known
        ? { known: true, value: result.value, origin: literalOnly ? 'Assigned' : 'Typing preview' }
        : { known: false });
    } else {
      const current = bindings.get(name);
      if (!current?.known) { bindings.set(name, { known: false }); depth += braceDelta(clean); continue; }
      const operand = evaluateExpression(rawRhs, scopeOf(bindings), language);
      if (!operand.known) { bindings.set(name, { known: false }); depth += braceDelta(clean); continue; }
      const reader = new Reader('x', { language });
      let value;
      try {
        if (operator === '+=') value = reader.add(current.value, operand.value);
        else if (operator === '-=') value = reader.subtract(current.value, operand.value);
        else if (operator === '*=') value = reader.multiply(current.value, operand.value);
        else value = reader.divide(current.value, operand.value);
      } catch { value = undefined; }
      bindings.set(name, value === undefined ? { known: false } : { known: true, value, origin: 'Typing preview' });
    }
    depth += braceDelta(clean);
  }
  bindingCache.set(cacheKey, new Map(bindings));
  if (bindingCache.size > 8) bindingCache.delete(bindingCache.keys().next().value);
  return new Map(bindings);
}

export function evaluateLine(source, caret, language = 'ruby', observedValues = null) {
  if (typeof source !== 'string') return null;
  const prefix = source.slice(0, caret);
  const lineStart = prefix.lastIndexOf('\n') + 1;
  const line = prefix.slice(lineStart);
  const text = stripComment(line, language).trim();
  if (!text || text.length > MAX_EXPRESSION) return null;
  if (control.test(text)) return null;
  if (/^(?:console\s*\.\s*log|puts|print|p|printf|fmt\s*\.\s*Print|System\s*\.\s*out|echo)\b/.test(text)) return null;
  const bindings = liveBindings(source.slice(0, lineStart), language);
  if (observedValues) for (const [name, value] of Object.entries(observedValues)) bindings.set(name, { known: true, value });
  const match = text.match(declaration);
  let expression = text;
  if (match) {
    const rhs = match[3];
    if (match[2] !== '=' && match[2] !== ':=') return null;
    expression = prepareRhs(rhs, language);
    const result = evaluateExpression(expression, scopeOf(bindings), language);
    if (!result.known) return null;
    return { available: true, assignment: true, expression: text, value: result.value, label: 'Typing preview' };
  }
  const result = evaluateExpression(expression, scopeOf(bindings), language);
  if (!result.known) return null;
  return { available: true, assignment: false, expression: text, value: result.value, label: 'Typing preview' };
}
