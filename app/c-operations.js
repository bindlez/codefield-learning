// C has no methods: every entry is a complete call with the receiver as the
// value argument. Placeholders such as dest, other and n are intentionally
// left for the caller to replace.
const reference = 'https://en.cppreference.com/w/c';

const stringOperations = [
  ['strlen', 'strlen($)', 'Counts bytes before the terminating null byte.', `${reference}/string/byte/strlen`],
  ['sizeof', 'sizeof($)', 'Yields the size of the array object in bytes.', `${reference}/language/sizeof`],
  ['puts', 'puts($)', 'Writes the string and a newline to stdout.', `${reference}/io/fputs`],
  ['printf', 'printf("%s\\n", $)', 'Writes a formatted string to stdout.', `${reference}/io/printf`],
  ['sprintf', 'sprintf(buffer, "%s", $)', 'Formats the string into a writable buffer.', `${reference}/io/sprintf`],
  ['snprintf', 'snprintf(buffer, sizeof buffer, "%s", $)', 'Formats at most the buffer size, preventing overflow.', `${reference}/io/snprintf`],
  ['fputs', 'fputs($, stdout)', 'Writes the string to a stream without adding a newline.', `${reference}/io/fputs`],
  ['fprintf', 'fprintf(stderr, "%s\\n", $)', 'Writes a formatted string to a stream.', `${reference}/io/fprintf`],
  ['strcmp', 'strcmp($, other)', 'Compares two strings byte by byte.', `${reference}/string/byte/strcmp`],
  ['strncmp', 'strncmp($, other, n)', 'Compares up to n bytes of two strings.', `${reference}/string/byte/strncmp`],
  ['strcpy', 'strcpy(dest, $)', 'Copies the string, including its null byte, into dest.', `${reference}/string/byte/strcpy`],
  ['strncpy', 'strncpy(dest, $, n)', 'Copies at most n bytes into dest.', `${reference}/string/byte/strncpy`],
  ['strcat', 'strcat(dest, $)', 'Appends the string to the destination.', `${reference}/string/byte/strcat`],
  ['strncat', 'strncat(dest, $, n)', 'Appends at most n bytes to the destination.', `${reference}/string/byte/strncat`],
  ['strchr', 'strchr($, \'c\')', 'Finds the first occurrence of a character.', `${reference}/string/byte/strchr`],
  ['strrchr', 'strrchr($, \'c\')', 'Finds the last occurrence of a character.', `${reference}/string/byte/strrchr`],
  ['strstr', 'strstr($, "sub")', 'Finds the first occurrence of a substring.', `${reference}/string/byte/strstr`],
  ['strtok', 'strtok($, ",")', 'Splits the string into tokens using a delimiter set.', `${reference}/string/byte/strtok`],
  ['strspn', 'strspn($, "chars")', 'Counts leading bytes contained in the accepted set.', `${reference}/string/byte/strspn`],
  ['strcspn', 'strcspn($, "chars")', 'Counts leading bytes not contained in the rejected set.', `${reference}/string/byte/strcspn`],
  ['strpbrk', 'strpbrk($, "chars")', 'Finds the first byte from a set of characters.', `${reference}/string/byte/strpbrk`],
  ['strdup', 'strdup($)', 'Allocates and returns a copy of the string.', `${reference}/string/byte/strdup`],
  ['strndup', 'strndup($, n)', 'Allocates a copy of at most n bytes.', `${reference}/string/byte/strndup`],
  ['memcpy', 'memcpy(dest, $, n)', 'Copies n bytes into dest; the regions must not overlap.', `${reference}/string/byte/memcpy`],
  ['memmove', 'memmove(dest, $, n)', 'Copies n bytes and permits overlapping regions.', `${reference}/string/byte/memmove`],
  ['memcmp', 'memcmp($, other, n)', 'Compares n bytes of two memory regions.', `${reference}/string/byte/memcmp`],
  ['memchr', 'memchr($, \'c\', n)', 'Finds a byte in the first n bytes.', `${reference}/string/byte/memchr`],
  ['memset', 'memset($, 0, n)', 'Fills n bytes with the given value.', `${reference}/string/byte/memset`],
  ['atoi', 'atoi($)', 'Parses a decimal integer from the start of the string.', `${reference}/string/byte/atoi`],
  ['atol', 'atol($)', 'Parses a long integer from the start of the string.', `${reference}/string/byte/atoi`],
  ['atof', 'atof($)', 'Parses a floating-point number from the string.', `${reference}/string/byte/atof`],
  ['strtol', 'strtol($, NULL, 10)', 'Parses a long integer and reports where parsing stopped.', `${reference}/string/byte/strtol`],
  ['strtod', 'strtod($, NULL)', 'Parses a double and reports where parsing stopped.', `${reference}/string/byte/strtod`],
  ['toupper', 'toupper($[0])', 'Converts the first character to uppercase.', `${reference}/string/byte/toupper`],
  ['tolower', 'tolower($[0])', 'Converts the first character to lowercase.', `${reference}/string/byte/tolower`]
];

const arrayOperations = [
  ['sizeof', 'sizeof($)', 'Yields the whole array size in bytes.', `${reference}/language/sizeof`],
  ['length', 'sizeof($) / sizeof($[0])', 'Computes the element count of an array.', `${reference}/language/sizeof`],
  ['printf', 'printf("%p\\n", (void *)$)', 'Prints the address of the first element.', `${reference}/io/printf`],
  ['memcpy', 'memcpy(dest, $, sizeof($))', 'Copies the whole array into dest.', `${reference}/string/byte/memcpy`],
  ['memmove', 'memmove(dest, $, sizeof($))', 'Copies the whole array, allowing overlap.', `${reference}/string/byte/memmove`],
  ['memset', 'memset($, 0, sizeof($))', 'Fills every byte of the array with zero.', `${reference}/string/byte/memset`],
  ['qsort', 'qsort($, sizeof($) / sizeof($[0]), sizeof($[0]), compare)', 'Sorts the array in place using a comparison function.', `${reference}/algorithm/qsort`],
  ['bsearch', 'bsearch(&key, $, sizeof($) / sizeof($[0]), sizeof($[0]), compare)', 'Searches a sorted array for key.', `${reference}/algorithm/bsearch`]
];

const characterOperations = [
  ['isalpha', 'isalpha($)', 'Tests whether the character is alphabetic.', `${reference}/string/byte/isalpha`],
  ['isdigit', 'isdigit($)', 'Tests whether the character is a decimal digit.', `${reference}/string/byte/isdigit`],
  ['isspace', 'isspace($)', 'Tests whether the character is whitespace.', `${reference}/string/byte/isspace`],
  ['isalnum', 'isalnum($)', 'Tests whether the character is alphabetic or numeric.', `${reference}/string/byte/isalnum`],
  ['isupper', 'isupper($)', 'Tests whether the character is uppercase.', `${reference}/string/byte/isupper`],
  ['islower', 'islower($)', 'Tests whether the character is lowercase.', `${reference}/string/byte/islower`],
  ['toupper', 'toupper($)', 'Converts the character to uppercase.', `${reference}/string/byte/toupper`],
  ['tolower', 'tolower($)', 'Converts the character to lowercase.', `${reference}/string/byte/tolower`],
  ['putchar', 'putchar($)', 'Writes one character to stdout.', `${reference}/io/putchar`],
  ['printf', 'printf("%c\\n", $)', 'Prints the character as text.', `${reference}/io/printf`]
];

function numberOperations(type) {
  const text = String(type).toLowerCase().replace(/\s+int$/, '').replace(/\s+/g, ' ');
  if (text === 'long double') {
    return [
      ['fabsl', 'fabsl($)', 'Returns the absolute long-double value.', `${reference}/numeric/math/fabs`],
      ['sqrtl', 'sqrtl($)', 'Returns the long-double square root.', `${reference}/numeric/math/sqrt`],
      ['printf', 'printf("%Lf\\n", $)', 'Prints the long-double value.', `${reference}/io/printf`]
    ];
  }
  if (text === 'double' || text === 'float') {
    return [
      ['fabs', 'fabs($)', 'Returns the absolute floating-point value.', `${reference}/numeric/math/fabs`],
      ['sqrt', 'sqrt($)', 'Returns the square root.', `${reference}/numeric/math/sqrt`],
      ['pow', 'pow($, 2)', 'Raises the value to a power.', `${reference}/numeric/math/pow`],
      ['floor', 'floor($)', 'Rounds down to a whole number.', `${reference}/numeric/math/floor`],
      ['ceil', 'ceil($)', 'Rounds up to a whole number.', `${reference}/numeric/math/ceil`],
      ['round', 'round($)', 'Rounds to the nearest whole number.', `${reference}/numeric/math/round`],
      ['printf', 'printf("%f\\n", $)', 'Prints the value with six decimal places.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%f", $)', 'Formats the value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'size_t') {
    return [
      ['printf', 'printf("%zu\\n", $)', 'Prints the unsigned size value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%zu", $)', 'Formats the size value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'int64_t') {
    return [
      ['llabs', 'llabs((long long)$)', 'Returns the absolute 64-bit value.', `${reference}/numeric/math/labs`],
      ['printf', 'printf("%lld\\n", (long long)$)', 'Prints the 64-bit signed value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%lld", (long long)$)', 'Formats the 64-bit value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'uint64_t') {
    return [
      ['printf', 'printf("%llu\\n", (unsigned long long)$)', 'Prints the 64-bit unsigned value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%llu", (unsigned long long)$)', 'Formats the 64-bit unsigned value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'int32_t' || text === 'int16_t' || text === 'int8_t') {
    return [
      ['abs', 'abs($)', 'Returns the absolute value.', `${reference}/numeric/math/abs`],
      ['printf', 'printf("%d\\n", $)', 'Prints the value as decimal text.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%d", $)', 'Formats the value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'uint32_t' || text === 'uint16_t' || text === 'uint8_t') {
    return [
      ['printf', 'printf("%u\\n", (unsigned)$)', 'Prints the unsigned value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%u", (unsigned)$)', 'Formats the unsigned value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'unsigned long long' || text === 'unsigned long') {
    const format=text.endsWith('long long')?'%llu':'%lu';
    return [
      ['printf', 'printf("'+format+'\\n", $)', 'Prints the unsigned value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "'+format+'", $)', 'Formats the unsigned value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'unsigned short' || text === 'unsigned char') {
    return [
      ['printf', 'printf("%u\\n", (unsigned)$)', 'Prints the unsigned value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%u", (unsigned)$)', 'Formats the unsigned value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'unsigned int' || text === 'unsigned' || text === 'uint') {
    return [
      ['printf', 'printf("%u\\n", $)', 'Prints the unsigned value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%u", $)', 'Formats the unsigned value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'signed long long') {
    return [
      ['llabs', 'llabs($)', 'Returns the absolute value.', `${reference}/numeric/math/labs`],
      ['printf', 'printf("%lld\\n", $)', 'Prints the signed value.', `${reference}/io/printf`]
    ];
  }
  if (text === 'signed long') {
    return [
      ['labs', 'labs($)', 'Returns the absolute value.', `${reference}/numeric/math/labs`],
      ['printf', 'printf("%ld\\n", $)', 'Prints the signed value.', `${reference}/io/printf`]
    ];
  }
  if (text === 'signed int' || text === 'signed' || text === 'signed short' || text === 'signed char') {
    return [
      ['abs', 'abs($)', 'Returns the absolute value.', `${reference}/numeric/math/abs`],
      ['printf', 'printf("%d\\n", $)', 'Prints the signed value.', `${reference}/io/printf`]
    ];
  }
  if (text === 'long') {
    return [
      ['labs', 'labs($)', 'Returns the absolute long value.', `${reference}/numeric/math/labs`],
      ['printf', 'printf("%ld\\n", $)', 'Prints the long value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%ld", $)', 'Formats the long value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'long long') {
    return [
      ['llabs', 'llabs($)', 'Returns the absolute long-long value.', `${reference}/numeric/math/labs`],
      ['printf', 'printf("%lld\\n", $)', 'Prints the long-long value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%lld", $)', 'Formats the long-long value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  if (text === 'ssize_t') {
    return [
      ['printf', 'printf("%zd\\n", $)', 'Prints the signed size value.', `${reference}/io/printf`],
      ['snprintf', 'snprintf(buffer, sizeof buffer, "%zd", $)', 'Formats the signed size value into a buffer.', `${reference}/io/snprintf`]
    ];
  }
  return [
    ['abs', 'abs($)', 'Returns the absolute integer value.', `${reference}/numeric/math/abs`],
    ['printf', 'printf("%d\\n", $)', 'Prints the integer as decimal text.', `${reference}/io/printf`],
    ['snprintf', 'snprintf(buffer, sizeof buffer, "%d", $)', 'Formats the integer into a buffer.', `${reference}/io/snprintf`]
  ];
}

const boolOperations = [
  ['printf', 'printf("%s\\n", $ ? "true" : "false")', 'Prints the boolean as text.', `${reference}/io/printf`]
];

export function cOperations(type, name) {
  const text = String(type || '');
  let entries;
  if (/^(?:String|char\s*\*|CString)$/i.test(text)) entries = stringOperations;
  else if (text === 'Array' || /\[\s*\d*\s*\]\s*$/.test(text)) entries = arrayOperations;
  else if (/^(?:Character|char)$/i.test(text)) entries = characterOperations;
  else if (/^(?:bool|_Bool|Boolean)$/i.test(text)) entries = boolOperations;
  else if (/^(?:u?int(?:8|16|32|64)?(?:_t)?|unsigned(?:\s+(?:char|short(?:\s+int)?|int|long(?:\s+(?:long(?:\s+int)?|int))?))?|signed(?:\s+(?:char|short(?:\s+int)?|int|long(?:\s+(?:long(?:\s+int)?|int))?))?|long(?:\s+(?:long(?:\s+int)?|double|int))?|short(?:\s+int)?|size_t|ssize_t|float|double)$/i.test(text)) entries = numberOperations(text);
  else return [];
  const receiver = name || 'value';
  const seen = new Set();
  return entries.filter(([label]) => !seen.has(label) && seen.add(label)).map(([label, code, description, url]) => ({
    label,
    code: code.replaceAll('$', receiver),
    description,
    url
  }));
}
