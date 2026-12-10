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
  if (language === 'python') return !(value === false || value === null || value === undefined || value === 0 || value === '' || (Array.isArray(value) && value.length === 0) || (value && typeof value === 'object' && Object.keys(value).length === 0));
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

// Resolve a language's method name to one canonical operation. A method only
// exists here if it is implemented here; anything else is left unknown.
const ops = entries => new Map(entries);
const METHOD_MAP = {
  javascript: {
    string: ops([['touppercase', 'upper'], ['tolowercase', 'lower'], ['trim', 'strip'], ['trimstart', 'lstrip'], ['trimend', 'rstrip'], ['split', 'split'], ['slice', 'slice'], ['includes', 'includes'], ['startswith', 'startsWith'], ['endswith', 'endsWith'], ['indexof', 'indexOf'], ['at', 'at'], ['tostring', 'toString']]),
    array: ops([['join', 'join'], ['reverse', 'reverse'], ['sort', 'sort'], ['slice', 'slice'], ['map', 'map'], ['filter', 'filter'], ['reduce', 'reduce'], ['find', 'find'], ['some', 'some'], ['every', 'every'], ['includes', 'includes'], ['indexof', 'indexOf'], ['concat', 'concat'], ['flatmap', 'flatMap'], ['at', 'at']]),
    object: new Map(), number: new Map()
  },
  python: {
    string: ops([['upper', 'upper'], ['lower', 'lower'], ['capitalize', 'capitalize'], ['title', 'title'], ['strip', 'strip'], ['lstrip', 'lstrip'], ['rstrip', 'rstrip'], ['split', 'split'], ['splitlines', 'lines'], ['join', 'join'], ['startswith', 'startsWith'], ['endswith', 'endsWith'], ['index', 'indexOf'], ['find', 'indexOf'], ['slice', 'slice']]),
    array: ops([['count', 'count'], ['index', 'indexOf']]),
    object: ops([['keys', 'keys'], ['values', 'values'], ['items', 'entries']]), number: new Map()
  },
  ruby: {
    string: ops([['upcase', 'upper'], ['downcase', 'lower'], ['capitalize', 'capitalize'], ['swapcase', 'swapcase'], ['title', 'title'], ['strip', 'strip'], ['lstrip', 'lstrip'], ['rstrip', 'rstrip'], ['chomp', 'chomp'], ['split', 'split'], ['lines', 'lines'], ['chars', 'chars'], ['include?', 'includes'], ['start_with?', 'startsWith'], ['end_with?', 'endsWith'], ['index', 'indexOf'], ['slice', 'slice'], ['reverse', 'reverse'], ['to_i', 'toInt'], ['to_f', 'toFloat'], ['to_s', 'toString'], ['bytes', 'bytes'], ['length', 'length'], ['size', 'length'], ['empty?', 'empty']]),
    array: ops([['length', 'length'], ['size', 'length'], ['count', 'count'], ['first', 'first'], ['last', 'last'], ['at', 'at'], ['join', 'join'], ['reverse', 'reverse'], ['sort', 'sort'], ['uniq', 'uniq'], ['compact', 'compact'], ['flatten', 'flatten'], ['sum', 'sum'], ['min', 'min'], ['max', 'max'], ['include?', 'includes'], ['index', 'indexOf'], ['map', 'map'], ['collect', 'map'], ['filter', 'filter'], ['select', 'filter'], ['reject', 'reject'], ['each', 'each'], ['flat_map', 'flatMap'], ['reduce', 'reduce'], ['inject', 'reduce'], ['find', 'find'], ['detect', 'find'], ['some', 'some'], ['any?', 'some'], ['every', 'every'], ['all?', 'every'], ['none?', 'none'], ['slice', 'slice'], ['take', 'take'], ['drop', 'drop'], ['concat', 'concat'], ['to_a', 'toArray'], ['empty?', 'empty']]),
    object: ops([['keys', 'keys'], ['values', 'values'], ['entries', 'entries'], ['to_a', 'entries'], ['to_h', 'toObject'], ['length', 'length'], ['size', 'length'], ['empty?', 'empty'], ['include?', 'includes'], ['key?', 'includes'], ['has_key?', 'includes']]),
    number: ops([['abs', 'abs'], ['round', 'round'], ['floor', 'floor'], ['ceil', 'ceil'], ['even?', 'even'], ['odd?', 'odd'], ['positive?', 'positive'], ['negative?', 'negative'], ['zero?', 'zero'], ['to_i', 'toInt'], ['to_f', 'toFloat'], ['to_s', 'toString']])
  }
};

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
  const escapes = { n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'", '`': '`', b: '\b', f: '\f', v: '\v', 0: '\0' };
  let out = '';
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i];
    if (ch !== '\\') { out += ch; continue; }
    const next = body[++i];
    if (next === undefined) fail();
    if (next === 'x' && ['python', 'javascript', 'ruby'].includes(language)) {
      const hex = body.slice(i + 1, i + 3);
      if (!/^[0-9a-fA-F]{2}$/.test(hex)) fail();
      out += String.fromCharCode(parseInt(hex, 16)); i += 2; continue;
    }
    if (next === 'u' && ['python', 'javascript', 'ruby'].includes(language)) {
      if (language === 'ruby' && body[i + 1] === '{') {
        const close = body.indexOf('}', i + 2);
        const hex = close < 0 ? '' : body.slice(i + 2, close);
        if (!/^[0-9a-fA-F]{1,6}$/.test(hex)) fail();
        out += String.fromCodePoint(parseInt(hex, 16)); i = close; continue;
      }
      const hex = body.slice(i + 1, i + 5);
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail();
      out += String.fromCharCode(parseInt(hex, 16)); i += 4; continue;
    }
    if (language === 'python' && !(next in escapes)) { out += '\\' + next; continue; }
    out += escapes[next] ?? next;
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
      if (this.match('||') || this.matchWord('or')) {
        const right = this.andExpression();
        left = this.truthyValue(left) ? left : right;
      } else break;
    }
    return left;
  }

  truthyValue(value) { return truthy(value, this.language); }

  andExpression() {
    let left = this.equality();
    for (;;) {
      this.spend();
      this.skip();
      if (this.match('&&') || this.matchWord('and')) {
        const right = this.equality();
        left = this.truthyValue(left) ? right : left;
      } else break;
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
      else if (this.match('==')) left = this.equal(left, this.comparison());
      else if (this.match('!=')) left = !this.equal(left, this.comparison());
      else break;
    }
    return left;
  }

  equal(a, b) {
    if (this.language === 'javascript') {
      if (a === b) return true;
      if (typeof a === 'boolean') return this.equal(a ? 1 : 0, b);
      if (typeof b === 'boolean') return this.equal(a, b ? 1 : 0);
      if (a === null || b === null || a === undefined || b === undefined) return false;
      if (typeof a === 'object' || typeof b === 'object') fail();
      if (typeof a === 'number' && typeof b === 'string') return a === Number(b);
      if (typeof a === 'string' && typeof b === 'number') return Number(a) === b;
      return false;
    }
    return same(a, b);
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

  strictEqual(a, b) { return a === b; }

  compare(a, b, op) {
    if (typeof a === 'number' && typeof b === 'number') return op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : a >= b;
    if (typeof a === 'string' && typeof b === 'string') return op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : a >= b;
    fail();
  }

  includes(needle, haystack) {
    if (this.language === 'ruby') fail();
    if (this.language === 'javascript') {
      if (Array.isArray(haystack)) {
        const key = String(needle);
        if (/^(?:0|[1-9]\d*)$/.test(key)) return Number(key) < haystack.length;
        return key === 'length' || Object.hasOwn(haystack, key);
      }
      if (haystack && typeof haystack === 'object') return Object.hasOwn(haystack, String(needle));
      fail();
    }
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
        if (this.peek() === '(') {
          const args = this.arguments();
          this.skip();
          // Ruby block methods can carry an argument before the block, such as
          // reduce(0) { |sum, n| ... }. The block is the callback argument, so
          // it goes first in the evaluator's [callback, initial] contract.
          if (this.language === 'ruby' && this.peek() === '{') {
            const block = this.callback();
            if (!block) fail();
            value = this.method(value, name, [block, ...args]);
          } else value = this.method(value, name, args);
        } else if (this.language === 'ruby' && this.peek() === '{') {
          // Ruby lets a block follow a parenless call: nums.select { |n| ... }
          const block = this.callback();
          if (!block) fail();
          value = this.method(value, name, [block]);
        } else value = this.property(value, name);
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
    if (this.language === 'ruby' && ch === ':' && identifierStart(this.peek(1))) fail();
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
    if (name === 'Math' && this.language === 'javascript') return { __namespace: 'Math' };
    if (this.bindings.has(name)) return this.bindings.get(name);
    if (name === 'Infinity') fail();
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
    const first = args[0];
    if (this.language === 'python') {
      if (name === 'len' && args.length === 1) return this.length(first);
      if (name === 'abs' && args.length === 1 && typeof first === 'number') return Math.abs(first);
      if (name === 'round' && args.length >= 1 && typeof first === 'number') return this.round(first, args[1]);
      if (name === 'sum' && args.length === 1 && Array.isArray(first)) return this.arraySum(first);
      if (name === 'sorted' && args.length === 1) return this.sortArray(first, []);
      if (name === 'min' && args.length) return this.minMax(args, 'min');
      if (name === 'max' && args.length) return this.minMax(args, 'max');
      if (name === 'str' && args.length === 1) return this.toString(first);
      if (name === 'int' && args.length === 1) return this.toInteger(first);
      if (name === 'float' && args.length === 1) return this.toFloat(first);
      if (name === 'bool' && args.length === 1) return truthy(first, 'python');
      if (name === 'list' && args.length <= 1) return args.length ? this.toArray(first) : [];
      fail();
    }
    if (this.language === 'ruby') {
      if (name === 'Integer' && args.length === 1) return this.toInteger(first);
      if (name === 'Float' && args.length === 1) return this.toFloat(first);
      if (name === 'Array' && args.length === 1) return this.toArray(first);
      fail();
    }
    if (name === 'Number' && args.length === 1) return this.toFloat(first);
    if (name === 'String' && args.length === 1) return this.toString(first);
    if (name === 'Boolean' && args.length === 1) return truthy(first, 'javascript');
    fail();
  }

  property(value, name) {
    if (value && value.__namespace === 'Math') fail();
    if (this.language === 'javascript') {
      if (typeof value === 'string' && name === 'length') return value.length;
      if (Array.isArray(value) && name === 'length') return value.length;
      if (value && typeof value === 'object' && !Array.isArray(value) && Object.hasOwn(value, name)) return value[name];
      fail();
    }
    if (this.language === 'ruby') {
      if ((value === null || value === undefined) && name === 'to_s') return '';
      if (value && typeof value === 'object' && !Array.isArray(value) && Object.hasOwn(value, name)) return value[name];
      return this.method(value, name, []);
    }
    fail();
  }

  method(value, name, args) {
    if (value && value.__namespace === 'Math') return this.math(name, args);
    const key = name.toLowerCase();
    const kind = typeof value === 'string' ? 'string' : Array.isArray(value) ? 'array' : value && typeof value === 'object' ? 'object' : typeof value === 'number' ? 'number' : '';
    const op = METHOD_MAP[this.language]?.[kind]?.get(key);
    if (!op) fail();
    if (kind === 'string') {
      if (op === 'bytes') return new TextEncoder().encode(value).length;
      return this.stringOp(value, op, args);
    }
    if (kind === 'array') return this.arrayOp(value, op, args, name);
    if (kind === 'object') return this.objectOp(value, op, args, name);
    return this.numberOp(value, op, args);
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
    if (typeof value === 'number') return String(value);
    if (typeof value === 'boolean') return this.language === 'python' ? (value ? 'True' : 'False') : this.language === 'ruby' ? (value ? 'true' : 'false') : String(value);
    if (value === null) return this.language === 'python' ? 'None' : this.language === 'ruby' ? '' : 'null';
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
    if (typeof value !== 'number' || !Number.isFinite(value)) fail();
    const places = precision === undefined ? 0 : Number(precision);
    if (!Number.isInteger(places) || places < 0 || places > 15) fail();
    if (places > 0) {
      const factor = 10 ** places;
      return this.round(value * factor, 0) / factor;
    }
    if (this.language === 'python') {
      const lower = Math.floor(value), upper = Math.ceil(value);
      if (value - lower === 0.5) return lower % 2 === 0 ? lower : upper;
      return Math.round(value);
    }
    if (this.language === 'ruby') return value < 0 ? -Math.floor(-value + 0.5) : Math.floor(value + 0.5);
    return Math.round(value);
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
      if (args.length === 0) return this.limitArray(value.trim() ? value.trim().split(/\s+/) : []);
      if (typeof args[0] !== 'string') fail();
      return this.limitArray(value.split(args[0]));
    }
    if (op === 'join') {
      if (args.length !== 1 || !Array.isArray(args[0])) fail();
      const parts = args[0];
      if (!parts.every(item => typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean' || item === null)) fail();
      const text = parts.map(item => item === null ? '' : String(item)).join(value);
      if (text.length > MAX_STRING) fail();
      return text;
    }
    if (op === 'lines') return this.limitArray(value.split(/\r?\n/));
    if (op === 'chars') { if (args.length) fail(); return this.limitArray([...value]); }
    if (op === 'includes') {
      if (args.length !== 1) fail();
      return value.includes(args[0]);
    }
    if (op === 'startsWith') { if (args.length !== 1) fail(); return value.startsWith(args[0]); }
    if (op === 'endsWith') { if (args.length !== 1) fail(); return value.endsWith(args[0]); }
    if (op === 'indexOf') { if (args.length !== 1) fail(); return value.indexOf(args[0]); }
    if (op === 'slice') return this.slice(value, args);
    if (op === 'reverse') return [...value].reverse().join('');
    if (op === 'at') {
      if (args.length !== 1) fail();
      const index = Number(args[0]);
      if (!Number.isInteger(index)) fail();
      const list = [...value], real = index < 0 ? list.length + index : index;
      if (real < 0 || real >= list.length) fail();
      return list[real];
    }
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
    if (op === 'at') {
      if (args.length !== 1) fail();
      const index = Number(args[0]);
      if (!Number.isInteger(index)) fail();
      const real = index < 0 ? list.length + index : index;
      if (real < 0 || real >= list.length) fail();
      return list[real];
    }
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
    if (op === 'includes') {
      if (args.length !== 1) fail();
      if (this.language === 'javascript') return list.some(item => item === args[0] || (Number.isNaN(item) && Number.isNaN(args[0])));
      return list.some(item => same(item, args[0]));
    }
    if (op === 'indexOf') {
      if (args.length !== 1) fail();
      if (this.language === 'javascript') return list.findIndex(item => item === args[0]);
      return list.findIndex(item => same(item, args[0]));
    }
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
    if (!values.length) fail();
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
    const callArgs = (item, index) => this.language === 'javascript' ? [item, index, list] : [item];
    if (mode === 'map') return this.limitArray(list.map((item, index) => this.runCallback(callback, callArgs(item, index))));
    if (mode === 'flatMap') {
      const mapped = list.map((item, index) => this.runCallback(callback, callArgs(item, index)));
      return this.limitArray(mapped.flat());
    }
    if (mode === 'filter') return this.limitArray(list.filter((item, index) => truthy(this.runCallback(callback, callArgs(item, index)), this.language)));
    if (mode === 'reject') return this.limitArray(list.filter((item, index) => !truthy(this.runCallback(callback, callArgs(item, index)), this.language)));
    if (mode === 'each') { for (let index = 0; index < list.length; index += 1) this.runCallback(callback, callArgs(list[index], index)); return list; }
    if (mode === 'find') {
      for (let index = 0; index < list.length; index += 1) if (truthy(this.runCallback(callback, callArgs(list[index], index)), this.language)) return list[index];
      return null;
    }
    if (mode === 'some') { for (let index = 0; index < list.length; index += 1) if (truthy(this.runCallback(callback, callArgs(list[index], index)), this.language)) return true; return false; }
    if (mode === 'every') { for (let index = 0; index < list.length; index += 1) if (!truthy(this.runCallback(callback, callArgs(list[index], index)), this.language)) return false; return true; }
    if (mode === 'none') { for (let index = 0; index < list.length; index += 1) if (truthy(this.runCallback(callback, callArgs(list[index], index)), this.language)) return false; return true; }
    if (mode === 'reduce') {
      if (!list.length && initial === undefined) fail();
      let acc = initial === undefined ? list[0] : initial;
      let start = initial === undefined ? 1 : 0;
      for (let i = start; i < list.length; i += 1) acc = this.runCallback(callback, this.language === 'javascript' ? [acc, list[i], i, list] : [acc, list[i]]);
      return acc;
    }
    fail();
  }

  runCallback(callback, args) {
    this.budget.calls += 1;
    if (this.budget.calls > MAX_BUDGET) fail();
    if (!callback || !callback.__callback) fail();
    const bindings = new Map(this.bindings);
    callback.params.forEach((name, index) => {
      if (args[index] !== undefined) bindings.set(name, args[index]);
      else bindings.delete(name);
    });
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
      const real = index < 0 ? list.length + index : index;
      if (real < 0 || real >= list.length) fail();
      return list[real];
    }
    if (value && typeof value === 'object') {
      const key = String(start);
      if (Object.hasOwn(value, key)) return value[key];
      if (this.language === 'ruby') return null;
      fail();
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

function scopeOf(bindings) {
  const scope = new Map();
  for (const [name, entry] of bindings) if (entry?.known) scope.set(name, entry.value);
  return scope;
}

const assignmentTarget = /\b([A-Za-z_$][\w$]*)\s*(?:\[[^\]]*\]|\.[A-Za-z_$][\w$]*)?\s*(?<![<>!+\-*/%])=(?!=|>)/g;
const compoundTarget = /\b([A-Za-z_$][\w$]*)\s*(?:\+=|-=|\*=|\/=|%=|<<=)\s*/g;
const MUTATORS = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'append', 'extend', 'insert', 'remove', 'clear', 'update', 'delete', 'delete_at', 'fill', 'concat', 'replace', 'sort!', 'reverse!', 'upcase!', 'downcase!', 'strip!', 'gsub!', 'sub!', 'map!', 'select!', 'reject!']);

function assignedNames(text) {
  const names = new Set();
  for (const match of text.matchAll(assignmentTarget)) names.add(match[1]);
  for (const match of text.matchAll(compoundTarget)) names.add(match[1]);
  return names;
}

function mutatingNames(text, language) {
  const names = new Set();
  for (const match of text.matchAll(/\b([A-Za-z_$][\w$]*)\s*(<<|\.([A-Za-z_][\w$]*[!?]?))/g)) {
    const suffix = match[2] === '<<' ? '<<' : match[3].toLowerCase();
    if (suffix === '<<') { if (language === 'ruby') names.add(match[1]); continue; }
    if (MUTATORS.has(suffix)) names.add(match[1]);
    else if (['sort', 'reverse'].includes(suffix) && language !== 'ruby') names.add(match[1]);
  }
  return names;
}

function updatedNames(text) {
  const names = new Set();
  for (const match of text.matchAll(/\b([A-Za-z_$][\w$]*)\s*(?:\+\+|--|\|\|=|&&=|\?\?=)/g)) names.add(match[1]);
  return names;
}

// A bare call we do not understand may mutate its arguments. Console/output
// calls and the pure helpers we implement are exempt; everything else is
// treated as a possible mutation of the identifiers passed to it.
const PURE_CALLS = new Set(['print', 'puts', 'p', 'printf', 'warn', 'len', 'str', 'int', 'float', 'bool', 'list', 'sum', 'sorted', 'min', 'max', 'abs', 'round', 'range', 'Integer', 'Float', 'Array', 'Number', 'String', 'Boolean', 'type', 'isinstance']);
function callMutatedNames(text) {
  const names = new Set();
  const assign = text.match(/^\s*Object\.assign\s*\(\s*([A-Za-z_$][\w$]*)/);
  if (assign) names.add(assign[1]);
  const call = text.match(/^\s*([A-Za-z_$][\w$]*)\s*\(([\s\S]*)\)\s*;?\s*$/);
  if (!call || PURE_CALLS.has(call[1]) || call[1] === 'Object') return names;
  for (const arg of call[2].split(',')) {
    const id = arg.trim().match(/^([A-Za-z_$][\w$]*)$/);
    if (id) names.add(id[1]);
  }
  return names;
}

function incompleteRhs(text) {
  let depth = 0, quote = '', escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
  }
  if (depth > 0) return true;
  return /(?:[+\-*/%.,?:&|]|\b(?:and|or|not|in))\s*$/.test(text.trim()) || /[=!<>]\s*$/.test(text.trim());
}

function nextLineContinues(lines, index, language) {
  for (let i = index + 1; i < lines.length; i += 1) {
    const text = stripComment(lines[i], language).trim();
    if (!text) continue;
    return /^(?:[.?:+\-*/%&|]|&&|\|\|)/.test(text);
  }
  return false;
}

// A binding assigned in a control body may or may not happen, so it is unknown
// from the moment the header is reached. Scanning the block up front also makes
// later lines such as `next = total + 1` unknown instead of confidently wrong.
function braceBlockNames(lines, start, language) {
  const names = assignedNames(stripComment(lines[start], language));
  let depth = 0;
  for (let i = start; i < lines.length; i += 1) {
    const clean = stripComment(lines[i], language);
    const delta = braceDelta(clean);
    if (i === start) {
      depth += delta;
      if (depth <= 0) return names;
      continue;
    }
    for (const name of assignedNames(clean)) names.add(name);
    for (const name of mutatingNames(clean, language)) names.add(name);
    for (const name of updatedNames(clean)) names.add(name);
    depth += delta;
    if (depth <= 0) break;
  }
  return names;
}

function pythonBlockNames(lines, start, language) {
  const header = stripComment(lines[start], language);
  const indent = header.match(/^\s*/)[0].length;
  const colon = header.lastIndexOf(':');
  const names = assignedNames(colon >= 0 ? header.slice(colon + 1) : '');
  for (let i = start + 1; i < lines.length; i += 1) {
    const clean = stripComment(lines[i], language);
    if (!clean.trim()) continue;
    if (clean.match(/^\s*/)[0].length <= indent) break;
    for (const name of assignedNames(clean)) names.add(name);
    for (const name of mutatingNames(clean, language)) names.add(name);
    for (const name of updatedNames(clean)) names.add(name);
  }
  return names;
}

function rubyOpens(line) {
  const text = line.trim();
  if (!text) return false;
  if (/^(?:if|unless|while|until|for|case|begin|def|class|module)\b/.test(text)) return !/\bend\b/.test(text);
  return /\bdo\b(?:\s*\|[^|]*\|)?\s*$/.test(text);
}

function rubyBlockNames(lines, start, language) {
  const header = stripComment(lines[start], language);
  const names = assignedNames(header);
  if (!rubyOpens(header)) return names;
  let depth = 1;
  for (let i = start + 1; i < lines.length; i += 1) {
    const clean = stripComment(lines[i], language);
    if (!clean.trim()) continue;
    if (/^\s*end\b/.test(clean)) { depth -= 1; if (depth <= 0) break; continue; }
    for (const name of assignedNames(clean)) names.add(name);
    for (const name of mutatingNames(clean, language)) names.add(name);
    for (const name of updatedNames(clean)) names.add(name);
    if (rubyOpens(clean)) depth += 1;
  }
  return names;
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
  const lines = text.split('\n');
  const mutatedRefs = [];
  let depth = 0, rubyDepth = 0;
  const pythonStack = [];
  for (let i = 0; i < lines.length; i += 1) {
    const clean = stripComment(lines[i], language).trimEnd();
    if (!clean.trim()) continue;
    const indent = clean.match(/^\s*/)[0].length;
    if (language === 'python') while (pythonStack.length && indent <= pythonStack.at(-1)) pythonStack.pop();
    const inPython = language === 'python' && pythonStack.length > 0;
    const rubyEnd = language === 'ruby' && /^\s*end\b/.test(clean);
    if (rubyEnd) rubyDepth = Math.max(0, rubyDepth - 1);
    const inRuby = language === 'ruby' && rubyDepth > 0;
    if (depth > 0 || inPython || inRuby) {
      if (depth > 0) depth += braceDelta(clean);
      else if (inPython && control.test(clean) && /:\s*(?:#.*)?$/.test(clean)) pythonStack.push(indent);
      else if (inRuby && !rubyEnd && rubyOpens(clean)) rubyDepth += 1;
      continue;
    }
    if (control.test(clean)) {
      const names = language === 'javascript' ? braceBlockNames(lines, i, language) : language === 'python' ? pythonBlockNames(lines, i, language) : rubyBlockNames(lines, i, language);
      for (const name of names) bindings.set(name, { known: false });
      if (language === 'javascript') depth += braceDelta(clean);
      if (language === 'python' && /:\s*(?:#.*)?$/.test(clean)) pythonStack.push(indent);
      if (language === 'ruby' && rubyOpens(clean)) rubyDepth += 1;
      continue;
    }
    for (const name of [...mutatingNames(clean, language), ...updatedNames(clean), ...callMutatedNames(clean)]) {
      const before = bindings.get(name);
      if (before?.known && before.value && typeof before.value === 'object') {
        mutatedRefs.push(before.value);
        // An alias shares the mutated object, so it is no longer trustworthy.
        for (const [other, entry] of bindings) if (other !== name && entry?.known && entry.value === before.value) bindings.set(other, { known: false });
      }
      bindings.set(name, { known: false });
    }
    const match = clean.match(declaration);
    if (!match) {
      for (const name of assignedNames(clean)) bindings.set(name, { known: false });
      depth += braceDelta(clean);
      continue;
    }
    const [, name, operator, rawRhs] = match;
    if (control.test(rawRhs)) { depth += braceDelta(clean); continue; }
    if (operator === '=' || operator === ':=') {
      if (incompleteRhs(rawRhs) || nextLineContinues(lines, i, language)) { bindings.set(name, { known: false }); depth += braceDelta(clean); continue; }
      const rhs = prepareRhs(rawRhs, language);
      const literalOnly = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|-?\d+(?:\.\d+)?|true|false|nil|None|null|\[[\s\S]*\]|\{[\s\S]*\})$/i.test(rhs)
        && !/[=!<>+\-*/%&|?]/.test(rhs.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, ''));
      const result = evaluateExpression(rhs, scopeOf(bindings), language);
      bindings.set(name, result.known
        ? { known: true, value: result.value, origin: literalOnly ? 'Assigned' : 'Typing preview' }
        : { known: false });
    } else {
      const current = bindings.get(name);
      const operand = current?.known ? evaluateExpression(rawRhs, scopeOf(bindings), language) : { known: false };
      if (!current?.known || !operand.known) { bindings.set(name, { known: false }); depth += braceDelta(clean); continue; }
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
  for (const variant of mutatedRefs) {
    for (const [name, entry] of bindings) if (entry?.known && entry.value === variant) bindings.set(name, { known: false });
  }
  bindingCache.set(cacheKey, new Map(bindings));
  if (bindingCache.size > 8) bindingCache.delete(bindingCache.keys().next().value);
  return new Map(bindings);
}

function lineOffset(source, lineIndex) {
  let offset = 0;
  const lines = source.split('\n');
  for (let index = 0; index < lineIndex && index < lines.length; index += 1) offset += lines[index].length + 1;
  return offset;
}

/**
 * Locate the Ruby block that contains the caret. Ruby blocks return the value
 * of their last expression, so a preview of `values.map do |n| n * 2 end` must
 * evaluate the whole block, not just the line under the cursor.
 */
function rubyBraceClose(source, open) {
  let depth = 0, quote = '', escaped = false;
  for (let index = open; index < source.length; index += 1) {
    const ch = source[index];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '#' && source[index - 1] !== '#') {
      const newline = source.indexOf('\n', index);
      if (newline < 0) break;
      index = newline;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  return -1;
}

function rubyStatements(text) {
  return String(text || '')
    .split('\n')
    .flatMap(line => stripComment(line, 'ruby').split(';'))
    .map(part => part.trim())
    .filter(Boolean);
}

// Ruby has two block forms. The do/end form is line-shaped; the brace form can
// be inline or span lines. Both return their last expression, so both feed the
// same current-value preview and block-scope sampler.
function rubyBraceBlockInfo(source, caret) {
  const at = Math.max(0, Math.min(caret, source.length));
  let open = source.lastIndexOf('{', at - 1);
  while (open >= 0) {
    const foundClose = rubyBraceClose(source, open);
    // A live value refresh often sees only the text before the caret, so an
    // otherwise-valid brace block may not have its closing `}` yet.
    const close = foundClose >= 0 ? foundClose : (open < at ? source.length : -1);
    if (close >= at) {
      const headerLine = source.slice(0, open).split('\n').length - 1;
      const lineStart = source.lastIndexOf('\n', open - 1) + 1;
      const headerText = source.slice(lineStart, open);
      const assignment = headerText.match(/^(.*?)\s*=\s*(.*)$/);
      const callExpression = (assignment ? assignment[2] : headerText).trim();
      // `reduce(0)` and `inject(0)` still put the block on a method call; the
      // initial argument belongs to the call, not to the block header.
      const methodMatch = callExpression.match(/^(.*?)\.([A-Za-z_]\w*[!?]?)(?:\s*\((.*)\))?\s*$/);
      if (methodMatch) {
        let bodyStart = open + 1;
        const rest = source.slice(bodyStart, close);
        const pipe = rest.match(/^\s*\|([^|]*)\|/);
        const params = (pipe?.[1] || '').split(',').map(name => name.trim().replace(/^[*&]+/, '')).filter(Boolean);
        if (pipe) bodyStart += pipe[0].length;
        const statements = rubyStatements(source.slice(bodyStart, close));
        const expressionLine = statements.at(-1);
        if (expressionLine) {
          return {
            headerLine,
            endLine: source.slice(0, close).split('\n').length - 1,
            header: source.slice(lineStart, source.indexOf('\n', open) < 0 ? source.length : source.indexOf('\n', open)),
            call: callExpression,
            collection: methodMatch[1].trim(),
            method: methodMatch[2],
            arguments: methodMatch[3] || '',
            params,
            body: expressionLine,
            statements,
            expression: `${callExpression} { |${params.join(', ')}| ${expressionLine} }`,
            offset: lineOffset(source, headerLine)
          };
        }
      }
    }
    open = source.lastIndexOf('{', open - 1);
  }
  return null;
}

function rubyBlockInfo(source, caret = source.length) {
  if (typeof source !== 'string') return null;
  const brace = rubyBraceBlockInfo(source, caret);
  if (brace) return brace;
  const lines = source.split('\n');
  const caretLine = Math.max(0, source.slice(0, Math.max(0, caret)).split('\n').length - 1);
  for (let headerLine = caretLine; headerLine >= 0; headerLine -= 1) {
    const header = lines[headerLine].match(/^\s*(.*?)\bdo\s*(?:\|([^|]*)\|)?\s*$/);
    if (!header) continue;
    let depth = 1;
    let endLine = -1;
    for (let index = headerLine + 1; index < lines.length; index += 1) {
      const clean = stripComment(lines[index], 'ruby').trim();
      if (/^end\b/.test(clean)) {
        depth -= 1;
        if (depth === 0) { endLine = index; break; }
      } else if (rubyOpens(clean)) depth += 1;
    }
    if (endLine < 0) endLine = Math.max(headerLine + 1, caretLine + 1);
    if (caretLine >= endLine && endLine <= headerLine + 1) continue;
    const body = lines.slice(headerLine + 1, endLine)
      .map(line => stripComment(line, 'ruby').trim())
      .filter(line => line && !/^end\b/.test(line));
    const expressionLine = body.at(-1) || '';
    if (!expressionLine) continue;
    const call = header[1].trim();
    const assignment = call.match(/^(.*?)\s*=\s*(.*)$/);
    const callExpression = (assignment ? assignment[2] : call).trim();
    const methodMatch = callExpression.match(/^(.*?)\.([A-Za-z_]\w*[!?]?)(?:\s*\((.*)\))?\s*$/);
    if (!methodMatch) continue;
    const params = (header[2] || '').split(',').map(name => name.trim().replace(/^[*&]+/, '')).filter(Boolean);
    if (!params.length) continue;
    return {
      headerLine,
      endLine,
      header: lines[headerLine],
      call: callExpression,
      collection: methodMatch[1].trim(),
      method: methodMatch[2],
      arguments: methodMatch[3] || '',
      params,
      body: expressionLine,
      statements: body,
      expression: `${callExpression} { |${params.join(', ')}| ${expressionLine} }`,
      offset: lineOffset(source, headerLine)
    };
  }
  return null;
}

export function rubyBlockBindings(source, caret = source.length, language = 'ruby', base = new Map()) {
  if (language !== 'ruby') return new Map(base);
  const info = rubyBlockInfo(source, caret);
  if (!info) return new Map(base);
  let bindings = new Map(base);
  // Nested Ruby blocks can reference the outer parameter (`row` below). Sample
  // the enclosing block first so the inner collection is not left unknown.
  if (info.offset > 0) {
    const outer = rubyBlockInfo(source, Math.max(0, info.offset - 1));
    if (outer) bindings = rubyBlockBindings(source, Math.max(0, info.offset - 1), language, bindings);
  }
  const scope = scopeOf(bindings);
  const collection = evaluateExpression(info.collection, scope, 'ruby');
  if (!collection.known || !Array.isArray(collection.value)) return bindings;
  const first = collection.value[0];
  const initial = info.arguments ? evaluateExpression(info.arguments, scope, 'ruby') : null;
  if (info.method === 'reduce' || info.method === 'inject') {
    // A reducer's first block parameter is the accumulator, not the first
    // collection item. With no explicit initial it starts at item zero and the
    // second parameter sees item one; with reduce(10) it starts at 10 and the
    // second parameter sees item zero.
    if (first !== undefined) {
      bindings.set(info.params[0], initial?.known
        ? {known: true, value: initial.value, origin: 'Block sample · initial accumulator'}
        : {known: true, value: first, origin: 'Block sample · first iteration'});
      const second = initial?.known ? first : collection.value[1];
      if (info.params[1] && second !== undefined) bindings.set(info.params[1], {known: true, value: second, origin: 'Block sample · first iteration'});
    }
  } else if (info.method === 'each_with_index' || info.method === 'each.with_index') {
    if (first !== undefined) bindings.set(info.params[0], {known: true, value: first, origin: 'Block sample · first iteration'});
    if (info.params[1]) bindings.set(info.params[1], {known: true, value: 0, origin: 'Block sample · first iteration'});
  } else if (info.method === 'each_with_object') {
    if (first !== undefined) bindings.set(info.params[0], {known: true, value: first, origin: 'Block sample · first iteration'});
    if (info.params[1]) bindings.set(info.params[1], {known: true, value: {}, origin: 'Block sample · first iteration'});
  } else if (first !== undefined) {
    bindings.set(info.params[0], {known: true, value: first, origin: 'Block sample · first iteration'});
  }
  // Local assignments inside the block are bindings too. `doubled = n * 2`
  // should light up `doubled.` methods even before the program is run.
  const localStatements = info.statements || [];
  for (const clean of localStatements) {
    const local = clean.match(declaration);
    if (!local || !['=', ':='].includes(local[2])) continue;
    const value = evaluateExpression(prepareRhs(local[3], 'ruby'), scopeOf(bindings), 'ruby');
    bindings.set(local[1], value.known
      ? {known: true, value: value.value, origin: 'Block sample · first iteration'}
      : {known: false});
  }
  return bindings;
}

export function evaluateLine(source, caret, language = 'ruby', observedValues = null) {
  if (typeof source !== 'string') return null;
  const prefix = source.slice(0, caret);
  const lineStart = prefix.lastIndexOf('\n') + 1;
  const line = prefix.slice(lineStart);
  const text = stripComment(line, language).trim();
  if (!text || text.length > MAX_EXPRESSION) return null;
  const bindings = liveBindings(source.slice(0, lineStart), language);
  if (observedValues) for (const [name, value] of Object.entries(observedValues)) bindings.set(name, { known: true, value });
  // Ruby blocks are expressions. When the caret is anywhere inside a complete
  // `do ... end` block, preview the block's return value before the local line.
  if (language === 'ruby') {
    const block = rubyBlockInfo(source, caret);
    if (block) {
      const blockBindings = new Map(bindings);
      for (const [name, entry] of rubyBlockBindings(source, caret, language, bindings)) blockBindings.set(name, entry);
      // Ruby locals written inside the block are visible to its final
      // expression. Evaluate those simple assignments in order against the
      // block sample, so `doubled = n * 2` feeds `doubled + 1` at any depth.
      const localStatements = block.statements || [];
      const substitutions = [];
      for (const clean of localStatements) {
        const local = clean.match(declaration);
        if (!local || !['=', ':='].includes(local[2])) continue;
        const localValue = evaluateExpression(prepareRhs(local[3], 'ruby'), scopeOf(blockBindings), 'ruby');
        blockBindings.set(local[1], localValue.known
          ? { known: true, value: localValue.value, origin: 'Block sample · first iteration' }
          : { known: false });
        if (localValue.known && local[3].length <= 200 && !/[;{}]/.test(local[3])) substitutions.push([local[1], local[3]]);
      }
      for (const [name, entry] of blockBindings) bindings.set(name, entry);
      // Inline a local back into the block expression so `map` can run it once
      // per item instead of reusing the first-iteration sample for every item.
      let resolvedExpression = block.expression;
      for (const [name, rhs] of substitutions) {
        resolvedExpression = resolvedExpression.replace(new RegExp(`\\b${name}\\b`, 'g'), `(${rhs})`);
      }
      let blockResult = evaluateExpression(resolvedExpression, scopeOf(blockBindings), 'ruby');
      if (!blockResult.known) blockResult = evaluateExpression(block.expression, scopeOf(blockBindings), 'ruby');
      if (blockResult.known) {
        return {available: true, assignment: false, expression: block.expression, value: blockResult.value, label: 'Typing preview · block result'};
      }
    }
  }
  if (control.test(text)) return null;
  if (/^(?:console\s*\.\s*log|puts|print|p|printf|fmt\s*\.\s*Print|System\s*\.\s*out|echo)\b/.test(text)) return null;
  if (language === 'ruby') {
    const sample = rubyBlockBindings(source, caret, language, bindings);
    for (const [name, entry] of sample) bindings.set(name, entry);
  }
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
