import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedCompletion} from '../app/shared-completion.js';
import {goOperations} from '../app/go-explorer.js';
import {cOperations} from '../app/c-operations.js';
import {elixirOperations} from '../app/elixir-operations.js';
import {inferVariables} from '../src/inference.js';

const complete = (language, type, prefix = '') =>
  sharedCompletion(language, 'value.' + prefix, 6 + prefix.length, {receiver: 'value', chain: [], prefix}, {value: type});

const inserts = (language, type, prefix = '') => complete(language, type, prefix).map(item => item.insert);

test('Go strings expose common transforms, searches, conversions and module calls', () => {
  const items = inserts('go', 'string');
  for (const expected of [
    'len(value)',
    'strings.ToUpper(value)',
    'strings.ToLower(value)',
    'strings.TrimSpace(value)',
    'strings.TrimPrefix(value, "prefix")',
    'strings.Split(value, ",")',
    'strings.SplitN(value, ",", 2)',
    'strings.Fields(value)',
    'strings.Contains(value, "a")',
    'strings.ContainsRune(value, \'a\')',
    'strings.HasPrefix(value, "prefix")',
    'strings.HasSuffix(value, "suffix")',
    'strings.Index(value, "sub")',
    'strings.LastIndex(value, "sub")',
    'strings.Count(value, "sub")',
    'strings.EqualFold(value, "other")',
    'strings.ReplaceAll(value, "old", "new")',
    'strings.Replace(value, "old", "new", 1)',
    'strings.Repeat(value, 2)',
    'utf8.RuneCountInString(value)',
    'strconv.Quote(value)',
    'fmt.Println(value)',
    'fmt.Sprintf("%s", value)'
  ]) assert.ok(items.includes(expected), expected);
  assert.ok(items.every(insert => insert.includes('(')));
  assert.ok(!items.some(insert => insert === 'strlen(value)'));
  assert.ok(!items.includes('strconv.Atoi(value)'));
  assert.ok(!items.includes('utf8.DecodeRuneInString(value)'));
});

test('Go slices and maps use type-correct package calls', () => {
  const strings = inserts('go', '[]string');
  assert.ok(strings.includes('strings.Join(value, ", ")'));
  assert.ok(strings.includes('sort.Strings(value)'));
  assert.ok(strings.includes('slices.Sort(value)'));
  assert.ok(strings.includes('slices.Contains(value, value)'));
  assert.ok(strings.includes('slices.Insert(value, 0, value)'));
  assert.ok(strings.includes('slices.Equal(value, other)'));
  assert.ok(strings.includes('append(value, value)'));
  assert.ok(strings.includes('copy(dest, value)'));
  assert.ok(strings.includes('sort.Slice(value, func(i, j int) bool { return value[i] < value[j] })'));
  assert.ok(!strings.includes('sort.Ints(value)'));

  const ints = inserts('go', '[]int');
  assert.ok(ints.includes('sort.Ints(value)'));
  assert.ok(ints.includes('slices.SortFunc(value, func(a, b int) int { if a < b { return -1 }; if a > b { return 1 }; return 0 })'));
  assert.ok(ints.every(insert => !insert.includes('strings.')));
  const floats = inserts('go', '[]float64');
  assert.ok(floats.includes('sort.Float64s(value)'));
  assert.ok(!floats.includes('sort.Ints(value)'));
  const shortFloats = inserts('go', '[]float32');
  assert.ok(shortFloats.some(insert => insert.includes('func(a, b float32)')));
  assert.ok(!shortFloats.includes('sort.Float64s(value)'));
  const uints = inserts('go', '[]uint');
  assert.ok(uints.some(insert => insert.includes('func(a, b uint)')));
  assert.ok(!uints.includes('sort.Ints(value)'));
  const anySlice = inserts('go', '[]any');
  assert.ok(!anySlice.some(insert => insert.includes('slices.Sort(')));
  assert.ok(!anySlice.some(insert => insert.includes('slices.Max(')));
  assert.ok(!anySlice.some(insert => insert.includes('slices.BinarySearch(')));
  assert.ok(!anySlice.some(insert => insert.startsWith('sort.Slice(')));
  const interfaces = inserts('go', '[]interface{}');
  assert.ok(!interfaces.some(insert => insert.includes('slices.Sort(')));
  const complexes = inserts('go', '[]complex128');
  assert.ok(!complexes.some(insert => insert.includes('slices.Sort(')));
  const orderedStrings = inserts('go', '[]string');
  assert.ok(orderedStrings.includes('slices.Sort(value)'));

  const bools = inserts('go', '[]bool');
  assert.ok(bools.includes('slices.Contains(value, value)'));
  assert.ok(!bools.some(insert => insert.includes('slices.Sort(') || insert.includes('slices.Max(') || insert.includes('slices.Min(') || insert.includes('slices.BinarySearch(') || insert.includes('sort.Slice(')));

  const maps = inserts('go', 'map[string]int');
  for (const expected of [
    'len(value)',
    'delete(value, "key")',
    'clear(value)',
    'maps.Clone(value)',
    'maps.Equal(value, other)',
    'maps.Keys(value)',
    'maps.Values(value)',
    'maps.Copy(dest, value)',
    'maps.DeleteFunc(value, func(k string, v int) bool { return false })'
  ]) assert.ok(maps.includes(expected), expected);
  const intKeys = inserts('go', 'map[int]string');
  assert.ok(intKeys.includes('delete(value, 0)'));
  assert.ok(!intKeys.includes('delete(value, "key")'));
  const sliceValues = inserts('go', 'map[string][]int');
  assert.ok(sliceValues.includes('delete(value, "key")'));
  assert.ok(!sliceValues.some(insert => insert.includes('maps.Equal(')));
  assert.ok(sliceValues.some(insert => insert.includes('maps.DeleteFunc(value, func(k string, v []int)')));
});

test('Go numbers only receive applicable conversions', () => {
  const ints = inserts('go', 'int');
  assert.ok(ints.includes('strconv.Itoa(value)'));
  assert.ok(ints.includes('strconv.FormatInt(int64(value), 10)'));
  assert.ok(ints.includes('fmt.Printf("%d\\n", value)'));
  assert.ok(!ints.includes('strconv.FormatUint(uint64(value), 10)'));

  const uints = inserts('go', 'uint64');
  assert.ok(uints.includes('strconv.FormatUint(uint64(value), 10)'));
  assert.ok(!uints.includes('strconv.Itoa(value)'));

  const floats = inserts('go', 'float64');
  assert.ok(floats.includes('math.Abs(value)'));
  assert.ok(floats.includes('strconv.FormatFloat(value, \'f\', 2, 64)'));
  assert.ok(!floats.includes('strconv.Itoa(value)'));

  const shortFloat = inserts('go', 'float32');
  assert.ok(shortFloat.includes('math.Abs(float64(value))'));
  assert.ok(shortFloat.includes('strconv.FormatFloat(float64(value), \'f\', 2, 64)'));
});

test('Go byte slices and modules are call-shaped', () => {
  const bytes = inserts('go', '[]byte');
  assert.ok(bytes.includes('bytes.Clone(value)'));
  for (const expected of [
    'len(value)',
    'append(value, \'a\')',
    'bytes.Equal(value, other)',
    'bytes.Contains(value, []byte("sub"))',
    'bytes.Split(value, []byte(","))',
    'string(value)'
  ]) assert.ok(bytes.includes(expected), expected);

  const mod = sharedCompletion('go', 'strings.To', 10, {receiver: 'strings', chain: [], prefix: 'To'});
  const upper = mod.find(item => item.label === 'ToUpper');
  assert.equal(upper.insert, 'ToUpper()');
  assert.equal(upper.cursorOffset, 8);
  const maps = sharedCompletion('go', 'maps.Ke', 7, {receiver: 'maps', chain: [], prefix: 'Ke'});
  assert.equal(maps.find(item => item.label === 'Keys')?.insert, 'Keys()');
});

test('Elixir strings, lists, maps and sets expose their modules', () => {
  const strings = inserts('elixir', 'String');
  for (const expected of [
    'String.length(value)',
    'String.upcase(value)',
    'String.capitalize(value)',
    'String.trim(value)',
    'String.split(value, " ")',
    'String.replace(value, "old", "new")',
    'String.replace_prefix(value, "pre", "")',
    'String.starts_with?(value, "pre")',
    'String.ends_with?(value, "suf")',
    'String.contains?(value, "sub")',
    'String.graphemes(value)',
    'String.codepoints(value)',
    'String.reverse(value)',
    'String.slice(value, 0..0)',
    'String.at(value, 0)',
    'String.duplicate(value, 2)',
    'String.pad_leading(value, 3)',
    'String.to_integer(value)',
    'String.to_float(value)',
    'String.to_charlist(value)',
    'String.valid?(value)',
    'String.normalize(value, :nfc)'
  ]) assert.ok(strings.includes(expected), expected);

  const ranges = inserts('elixir', 'Range');
  assert.ok(ranges.includes('Enum.map(value, fn x -> x end)'));
  assert.ok(ranges.includes('Enum.sum(value)'));
  assert.ok(ranges.includes('Enum.to_list(value)'));
  assert.ok(!ranges.includes('length(value)'));
  assert.ok(!ranges.some(insert => insert.includes('List.insert_at(')));
  const enumItems = sharedCompletion('elixir', 'Enum.to', 7, {receiver: 'Enum', chain: [], prefix: 'to'});
  assert.equal(enumItems.find(item => item.label === 'to_list')?.insert, 'to_list()');

  const lists = inserts('elixir', 'List');
  for (const expected of [
    'length(value)',
    'Enum.count(value)',
    'Enum.empty?(value)',
    'Enum.at(value, 0)',
    'List.first(value)',
    'List.last(value)',
    'Enum.map(value, fn x -> x end)',
    'Enum.filter(value, fn x -> true end)',
    'Enum.reject(value, fn x -> false end)',
    'Enum.reduce(value, 0, fn x, acc -> acc + x end)',
    'Enum.sort(value)',
    'Enum.uniq(value)',
    'Enum.join(value, ", ")',
    'Enum.frequencies(value)',
    'List.insert_at(value, 0, value)',
    'List.delete(value, value)',
    'List.flatten(value)',
    'List.to_tuple(value)'
  ]) assert.ok(lists.includes(expected), expected);

  const maps = inserts('elixir', 'Map');
  for (const expected of [
    'Map.get(value, :key)',
    'Map.put(value, :key, value)',
    'Map.delete(value, :key)',
    'Map.has_key?(value, :key)',
    'Map.fetch(value, :key)',
    'Map.fetch!(value, :key)',
    'Map.keys(value)',
    'Map.values(value)',
    'Map.merge(value, %{})',
    'Map.take(value, [:key])',
    'Map.drop(value, [:key])',
    'Map.to_list(value)',
    'Map.new(value)',
    'map_size(value)'
  ]) assert.ok(maps.includes(expected), expected);

  const sets = inserts('elixir', 'MapSet');
  for (const expected of [
    'MapSet.put(value, value)',
    'MapSet.delete(value, value)',
    'MapSet.member?(value, value)',
    'MapSet.union(value, other)',
    'MapSet.intersection(value, other)',
    'MapSet.difference(value, other)',
    'MapSet.subset?(value, other)',
    'MapSet.to_list(value)'
  ]) assert.ok(sets.includes(expected), expected);
});

test('Elixir numbers, tuples and module completion use complete calls', () => {
  const integers = inserts('elixir', 'Integer');
  for (const expected of ['Integer.to_string(value)', 'Integer.digits(value)', 'Integer.gcd(value, 1)', 'Integer.pow(value, 2)', 'abs(value)', 'div(value, 2)', 'rem(value, 2)']) assert.ok(integers.includes(expected), expected);
  assert.ok(!integers.includes('Integer.parse(value)'));
  assert.ok(!integers.includes('Integer.undigits(value)'));
  const floats = inserts('elixir', 'Float');
  for (const expected of ['Float.round(value, 2)', 'Float.floor(value)', 'Float.ceil(value)', 'Float.to_string(value)', 'Float.trunc(value)']) assert.ok(floats.includes(expected), expected);
  assert.ok(!floats.includes('Float.parse(value)'));
  const strings = inserts('elixir', 'String');
  assert.ok(strings.includes('Integer.parse(value)'));
  assert.ok(strings.includes('Float.parse(value)'));
  const lists = inserts('elixir', 'List');
  assert.ok(lists.includes('Integer.undigits(value)'));
  const tuples = inserts('elixir', 'Tuple');
  for (const expected of ['elem(value, 0)', 'put_elem(value, 0, value)', 'tuple_size(value)', 'Tuple.to_list(value)']) assert.ok(tuples.includes(expected), expected);

  const enumModule = sharedCompletion('elixir', 'Enum.freq', 9, {receiver: 'Enum', chain: [], prefix: 'freq'});
  const frequencies = enumModule.find(item => item.label === 'frequencies');
  assert.equal(frequencies.insert, 'frequencies()');
  assert.equal(frequencies.cursorOffset, 12);
  const mapModule = sharedCompletion('elixir', 'Map.ge', 6, {receiver: 'Map', chain: [], prefix: 'ge'});
  assert.equal(mapModule.find(item => item.label === 'get')?.insert, 'get()');
});

test('Elixir map and collection results are inferred for the explorer', () => {
  const source = 'word = "hello"\nnums = [1, 2]\ncounts = %{a: 1}\nseen = MapSet.new([1])\nparts = String.split(word, " ")\ngrouped = Enum.frequencies(nums)\ntuple = List.to_tuple(nums)\n';
  const vars = inferVariables(source, source.length, 'elixir');
  assert.equal(vars.get('word'), 'String');
  assert.equal(vars.get('nums'), 'Array');
  assert.equal(vars.get('counts'), 'Map');
  assert.equal(vars.get('seen'), 'MapSet');
  assert.equal(vars.get('parts'), 'List');
  assert.equal(vars.get('grouped'), 'Map');
  assert.equal(vars.get('tuple'), 'Tuple');
});

test('C string functions are complete calls with receiver in the value slot', () => {
  const items = complete('c', 'String');
  for (const expected of [
    'strlen(value)',
    'sizeof(value)',
    'puts(value)',
    'printf("%s\\n", value)',
    'sprintf(buffer, "%s", value)',
    'snprintf(buffer, sizeof buffer, "%s", value)',
    'fputs(value, stdout)',
    'strcmp(value, other)',
    'strncmp(value, other, n)',
    'strcpy(dest, value)',
    'strncpy(dest, value, n)',
    'strcat(dest, value)',
    'strncat(dest, value, n)',
    'strchr(value, \'c\')',
    'strrchr(value, \'c\')',
    'strstr(value, "sub")',
    'strtok(value, ",")',
    'strspn(value, "chars")',
    'strcspn(value, "chars")',
    'strpbrk(value, "chars")',
    'strdup(value)',
    'strndup(value, n)',
    'memcpy(dest, value, n)',
    'memmove(dest, value, n)',
    'memcmp(value, other, n)',
    'memchr(value, \'c\', n)',
    'memset(value, 0, n)',
    'atoi(value)',
    'atol(value)',
    'atof(value)',
    'strtol(value, NULL, 10)',
    'strtod(value, NULL)',
    'toupper(value[0])',
    'tolower(value[0])'
  ]) assert.ok(items.some(item => item.insert === expected), expected);
  assert.ok(items.every(item => item.insert.includes('(')));
  assert.ok(items.every(item => item.label === item.label.toLowerCase()));
  assert.equal(items.length, cOperations('String', 'value').length);
});

test('C arrays, characters and numbers stay type-specific', () => {
  const arrays = inserts('c', 'Array');
  for (const expected of [
    'sizeof(value)',
    'sizeof(value) / sizeof(value[0])',
    'printf("%p\\n", (void *)value)',
    'memcpy(dest, value, sizeof(value))',
    'memset(value, 0, sizeof(value))',
    'qsort(value, sizeof(value) / sizeof(value[0]), sizeof(value[0]), compare)',
    'bsearch(&key, value, sizeof(value) / sizeof(value[0]), sizeof(value[0]), compare)'
  ]) assert.ok(arrays.includes(expected), expected);
  assert.ok(arrays.every(insert => !insert.includes('strlen(')));

  const chars = inserts('c', 'Character');
  for (const expected of ['isalpha(value)', 'isdigit(value)', 'isspace(value)', 'isalnum(value)', 'isupper(value)', 'islower(value)', 'toupper(value)', 'tolower(value)', 'putchar(value)', 'printf("%c\\n", value)']) assert.ok(chars.includes(expected), expected);
  assert.ok(chars.every(insert => !insert.includes('strlen(')));

  const ints = inserts('c', 'int');
  for (const expected of ['abs(value)', 'printf("%d\\n", value)', 'snprintf(buffer, sizeof buffer, "%d", value)']) assert.ok(ints.includes(expected), expected);
  assert.ok(!ints.includes('fabs(value)'));

  const doubles = inserts('c', 'double');
  for (const expected of ['fabs(value)', 'sqrt(value)', 'pow(value, 2)', 'floor(value)', 'ceil(value)', 'round(value)', 'printf("%f\\n", value)']) assert.ok(doubles.includes(expected), expected);
  assert.ok(!doubles.includes('abs(value)'));
  const longs = inserts('c', 'long');
  assert.ok(longs.includes('labs(value)'));
  assert.ok(longs.includes('printf("%ld\\n", value)'));
  const longLongs = inserts('c', 'long long');
  assert.ok(longLongs.includes('llabs(value)'));
  assert.ok(longLongs.includes('printf("%lld\\n", value)'));
  assert.ok(!longLongs.includes('labs(value)'));
  const sizes = inserts('c', 'size_t');
  assert.ok(sizes.includes('printf("%zu\\n", value)'));
  const signedSizes = inserts('c', 'ssize_t');
  assert.ok(signedSizes.includes('printf("%zd\\n", value)'));
  assert.ok(!signedSizes.includes('printf("%d\\n", value)'));
  const uint32 = inserts('c', 'uint32_t');
  assert.ok(uint32.includes('printf("%u\\n", (unsigned)value)'));
  const unsignedInt = inserts('c', 'unsigned int');
  assert.ok(unsignedInt.includes('printf("%u\\n", value)'));
  const int64 = inserts('c', 'int64_t');
  assert.ok(int64.includes('printf("%lld\\n", (long long)value)'));
  assert.ok(int64.includes('llabs((long long)value)'));
  const longDouble = inserts('c', 'long double');
  assert.ok(longDouble.includes('fabsl(value)'));
  assert.ok(longDouble.includes('printf("%Lf\\n", value)'));
  const longInt = inserts('c', 'long int');
  assert.ok(longInt.includes('labs(value)'));
  assert.ok(longInt.includes('printf("%ld\\n", value)'));
  const shortInt = inserts('c', 'short int');
  assert.ok(shortInt.includes('abs(value)'));
  assert.ok(shortInt.includes('printf("%d\\n", value)'));
  const unsignedLongInt = inserts('c', 'unsigned long int');
  assert.ok(unsignedLongInt.includes('printf("%lu\\n", value)'));
  assert.ok(!unsignedLongInt.some(insert => insert.startsWith('abs(')));
  const unsignedChar = inserts('c', 'unsigned char');
  assert.ok(unsignedChar.includes('printf("%u\\n", (unsigned)value)'));
  const unsignedShort = inserts('c', 'unsigned short int');
  assert.ok(unsignedShort.includes('printf("%u\\n", (unsigned)value)'));
  const bools = inserts('c', 'bool');
  assert.ok(bools.includes('printf("%s\\n", value ? "true" : "false")'));
});

test('C and Go inference keeps collection operations reachable', () => {
  const c = inferVariables('char word[] = "hello";\nchar *copy = strdup(word);\nint nums[] = {1, 2};\nsize_t size = strlen(word);\n', 140, 'c');
  assert.equal(c.get('word'), 'String');
  assert.equal(c.get('copy'), 'String');
  assert.equal(c.get('nums'), 'Array');
  assert.equal(c.get('size'), 'size_t');

  const go = inferVariables('word := "a b"\nfields := strings.Fields(word)\nbytes := []byte(word)\ntext := string(bytes)\nnums := []int{1, 2}\ncounts := map[string]int{}\n', 160, 'go');
  assert.equal(go.get('fields'), '[]string');
  assert.equal(go.get('bytes'), '[]byte');
  assert.equal(go.get('text'), 'String');
  assert.equal(go.get('nums'), '[]int');
  assert.equal(go.get('counts'), 'map[string]int');

  const elixir = inferVariables('counts = %{a: 1}\nupdated = Map.put(counts, :b, 2)\nseen = MapSet.new([1])\nunion = MapSet.union(seen, MapSet.new([2]))\nnums = [1, 2]\ninserted = List.insert_at(nums, 0, 3)\npadded = String.pad_leading("x", 3)\nrange = 1..3\n', 220, 'elixir');
  assert.equal(elixir.get('updated'), 'Map');
  assert.equal(elixir.get('union'), 'MapSet');
  assert.equal(elixir.get('inserted'), 'List');
  assert.equal(elixir.get('padded'), 'String');
  assert.equal(elixir.get('range'), 'Range');

  const bytes = inferVariables('bs := []byte("hi")\nclone := bytes.Clone(bs)\n', 60, 'go');
  assert.equal(bytes.get('clone'), '[]byte');
  const dynamic = inferVariables('bs := []byte("hi")\nclone := slices.Clone(bs)\nm := map[string]int{}\ncloneMap := maps.Clone(m)\nnums := []int{1}\nmore := append(nums, 2)\n', 150, 'go');
  assert.equal(dynamic.get('clone'), '[]byte');
  assert.equal(dynamic.get('cloneMap'), 'map[string]int');
  assert.equal(dynamic.get('more'), '[]int');

  const cTypes = inferVariables('uint32_t n = 5;\nunsigned int count = 0;\nint64_t big = 1;\nlong long total = 2;\nlong double ratio = 1.5;\nstatic int cached = 0;\nlong int wide = 3;\nshort int small = 1;\nunsigned long int large = 4;\nunsigned char byte = 255;\n', 280, 'c');
  assert.equal(cTypes.get('n'), 'uint32_t');
  assert.equal(cTypes.get('count'), 'unsigned int');
  assert.equal(cTypes.get('big'), 'int64_t');
  assert.equal(cTypes.get('total'), 'long long');
  assert.equal(cTypes.get('ratio'), 'long double');
  assert.equal(cTypes.get('cached'), 'int');
  assert.equal(cTypes.get('wide'), 'long');
  assert.equal(cTypes.get('small'), 'short');
  assert.equal(cTypes.get('large'), 'unsigned long');
  assert.equal(cTypes.get('byte'), 'unsigned char');
});

test('Unknown receiver types still get receiver-filled calls', () => {
  const c = sharedCompletion('c', 'word.', 5, {receiver: 'word', chain: [], prefix: ''});
  assert.ok(c.every(item => item.insert.includes('(word)')));
  assert.ok(c.some(item => item.insert === 'strlen(word)'));
  const go = sharedCompletion('go', 'word.', 5, {receiver: 'word', chain: [], prefix: ''});
  assert.ok(go.every(item => item.insert.includes('(word)')));
  assert.ok(go.some(item => item.insert === 'strings.ToUpper(word)'));
  const elixir = sharedCompletion('elixir', 'word.', 5, {receiver: 'word', chain: [], prefix: ''});
  assert.ok(elixir.every(item => item.insert.includes('(word)')));
  assert.ok(elixir.some(item => item.insert === 'String.graphemes(word)'));
});

test('C direct function completion covers the standard library', async () => {
  const {functionSuggestions} = await import('../src/function-calls.js');
  for (const [source, expected] of [['str', ['strlen', 'strcmp', 'strcpy']], ['mem', ['memcpy', 'memset']], ['pri', ['printf']], ['qso', ['qsort']], ['ato', ['atoi', 'atol', 'atof']]]) {
    const labels = functionSuggestions('c', source, source.length).map(item => item.label);
    for (const label of expected) assert.ok(labels.includes(label), source + ' ' + label);
  }
  assert.ok(functionSuggestions('c', 'strlen(', 7).length === 0);
});

test('Expanded catalogues filter by prefix and avoid bare C suggestions', () => {
  assert.ok(inserts('c', 'String', 'str').includes('strlen(value)'));
  assert.ok(inserts('c', 'String', 'str').includes('strstr(value, "sub")'));
  assert.ok(!inserts('c', 'String', 'str').includes('puts(value)'));
  assert.ok(inserts('go', 'string', 'To').includes('strings.ToUpper(value)'));
  assert.ok(inserts('go', 'string', 'To').includes('strings.ToLower(value)'));
  assert.ok(!inserts('go', 'string', 'To').includes('strings.Split(value, ",")'));
  assert.ok(inserts('elixir', 'String', 'starts').includes('String.starts_with?(value, "pre")'));
  assert.ok(!inserts('elixir', 'String', 'starts').includes('String.upcase(value)'));
  for (const [language, type] of [['c', 'String'], ['c', 'Array'], ['c', 'int'], ['go', 'string'], ['go', '[]string'], ['go', 'map[string]int'], ['elixir', 'String'], ['elixir', 'List'], ['elixir', 'Map']]) {
    const items = complete(language, type);
    assert.equal(new Set(items.map(item => item.label)).size, items.length, `${language} ${type} duplicate labels`);
    assert.ok(items.every(item => item.insert.includes('(')), `${language} ${type} non-call suggestion`);
  }
});

test('Go operation metadata keeps existing previews and reports new operations', () => {
  const split = goOperations('String', 'word').find(item => item.label === 'Split');
  assert.equal(split.code, 'strings.Split(word, ",")');
  assert.equal(split.preview, 'split');
  assert.ok(goOperations('[]int', 'nums').every(item => !item.code.includes('strings.')));
  assert.ok(goOperations('map[string]int', 'm').some(item => item.code === 'maps.Keys(m)'));
  assert.ok(goOperations('[]float32', 'xs').some(item => item.code.includes('func(a, b float32)')));
  assert.ok(elixirOperations('Map', 'm').some(item => item.code === 'Map.get(m, :key)'));
});
