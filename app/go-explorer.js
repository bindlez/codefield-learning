// Go package functions take a value as an argument. Each example is explicit
// about additional arguments and whether the result must be assigned.
const catalog={
  string:[
    ['Length','len($)','Counts bytes in the string.','https://pkg.go.dev/builtin#len','length'],
    ['Uppercase','strings.ToUpper($)','Returns an uppercase copy.','https://pkg.go.dev/strings#ToUpper','upper'],
    ['Lowercase','strings.ToLower($)','Returns a lowercase copy.','https://pkg.go.dev/strings#ToLower','lower'],
    ['Trim whitespace','strings.TrimSpace($)','Returns a copy without surrounding whitespace.','https://pkg.go.dev/strings#TrimSpace','trim'],
    ['Trim cutset','strings.Trim($, " \\t\\n")','Removes leading and trailing bytes in the cutset.','https://pkg.go.dev/strings#Trim'],
    ['Trim left','strings.TrimLeft($, " \\t\\n")','Removes leading bytes in the cutset.','https://pkg.go.dev/strings#TrimLeft'],
    ['Trim right','strings.TrimRight($, " \\t\\n")','Removes trailing bytes in the cutset.','https://pkg.go.dev/strings#TrimRight'],
    ['Trim prefix','strings.TrimPrefix($, "prefix")','Removes one leading prefix when present.','https://pkg.go.dev/strings#TrimPrefix'],
    ['Trim suffix','strings.TrimSuffix($, "suffix")','Removes one trailing suffix when present.','https://pkg.go.dev/strings#TrimSuffix'],
    ['Split','strings.Split($, ",")','Splits around commas into a slice.','https://pkg.go.dev/strings#Split','split'],
    ['Split into limit','strings.SplitN($, ",", 2)','Splits into at most the requested number of pieces.','https://pkg.go.dev/strings#SplitN'],
    ['Split after','strings.SplitAfter($, ",")','Splits while keeping the separator at each piece end.','https://pkg.go.dev/strings#SplitAfter'],
    ['Split after limit','strings.SplitAfterN($, ",", 2)','Splits after a separator into at most the requested pieces.','https://pkg.go.dev/strings#SplitAfterN'],
    ['Fields','strings.Fields($)','Splits text around whitespace.','https://pkg.go.dev/strings#Fields','fields'],
    ['Contains','strings.Contains($, "a")','Checks whether the string contains a substring.','https://pkg.go.dev/strings#Contains','contains'],
    ['Contains rune','strings.ContainsRune($, \'a\')','Checks whether the string contains a rune.','https://pkg.go.dev/strings#ContainsRune'],
    ['Has prefix','strings.HasPrefix($, "prefix")','Checks whether the string begins with a prefix.','https://pkg.go.dev/strings#HasPrefix'],
    ['Has suffix','strings.HasSuffix($, "suffix")','Checks whether the string ends with a suffix.','https://pkg.go.dev/strings#HasSuffix'],
    ['Index of','strings.Index($, "sub")','Returns the first byte index of a substring, or -1.','https://pkg.go.dev/strings#Index'],
    ['Index byte','strings.IndexByte($, \'a\')','Returns the first byte index of a character, or -1.','https://pkg.go.dev/strings#IndexByte'],
    ['Index rune','strings.IndexRune($, \'a\')','Returns the first index of a rune, or -1.','https://pkg.go.dev/strings#IndexRune'],
    ['Last index of','strings.LastIndex($, "sub")','Returns the last byte index of a substring, or -1.','https://pkg.go.dev/strings#LastIndex'],
    ['Last index byte','strings.LastIndexByte($, \'a\')','Returns the last byte index of a character, or -1.','https://pkg.go.dev/strings#LastIndexByte'],
    ['Count occurrences','strings.Count($, "sub")','Counts non-overlapping occurrences of a substring.','https://pkg.go.dev/strings#Count'],
    ['Compare','strings.Compare($, other)','Compares two strings lexicographically.','https://pkg.go.dev/strings#Compare'],
    ['Equal ignoring case','strings.EqualFold($, "other")','Compares strings under Unicode case folding.','https://pkg.go.dev/strings#EqualFold'],
    ['Replace all','strings.ReplaceAll($, "old", "new")','Replaces every occurrence of a substring.','https://pkg.go.dev/strings#ReplaceAll'],
    ['Replace first','strings.Replace($, "old", "new", 1)','Replaces a limited number of occurrences.','https://pkg.go.dev/strings#Replace'],
    ['Repeat','strings.Repeat($, 2)','Repeats the string a number of times.','https://pkg.go.dev/strings#Repeat'],
    ['To title','strings.ToTitle($)','Maps letters to their Unicode title case.','https://pkg.go.dev/strings#ToTitle'],
    ['To valid UTF-8','strings.ToValidUTF8($, "")','Replaces invalid UTF-8 bytes with a replacement.','https://pkg.go.dev/strings#ToValidUTF8'],
    ['Clone','strings.Clone($)','Returns a fresh copy of the string data.','https://pkg.go.dev/strings#Clone'],
    ['Rune count','utf8.RuneCountInString($)','Counts Unicode code points, not bytes.','https://pkg.go.dev/unicode/utf8#RuneCountInString'],
    ['Valid UTF-8','utf8.ValidString($)','Reports whether the string is valid UTF-8.','https://pkg.go.dev/unicode/utf8#ValidString'],
    ['Quote','strconv.Quote($)','Returns a double-quoted Go string literal.','https://pkg.go.dev/strconv#Quote'],
    ['Unquote','strconv.Unquote($)','Interprets a quoted Go string literal.','https://pkg.go.dev/strconv#Unquote'],
    ['Println','fmt.Println($)','Writes the string and a newline to standard output.','https://pkg.go.dev/fmt#Println'],
    ['Printf','fmt.Printf("%s\\n", $)','Writes a formatted string to standard output.','https://pkg.go.dev/fmt#Printf'],
    ['Sprintf','fmt.Sprintf("%s", $)','Formats the string without printing it.','https://pkg.go.dev/fmt#Sprintf'],
    ['New reader','strings.NewReader($)','Creates an io.Reader over the string.','https://pkg.go.dev/strings#NewReader']
  ],
  slice:[
    ['Length','len($)','Counts elements.','https://pkg.go.dev/builtin#len','length'],
    ['Capacity','cap($)','Reports the available capacity of the slice.','https://pkg.go.dev/builtin#cap'],
    ['Clone','slices.Clone($)','Creates a shallow copy of the slice.','https://pkg.go.dev/slices#Clone','clone'],
    ['Reverse in place','slices.Reverse($)','Reverses the slice in place and returns no value.','https://pkg.go.dev/slices#Reverse','reverse'],
    ['First element','$[0]','Reads the first element. The slice must contain an element.','https://go.dev/ref/spec#Index_expressions'],
    ['Sort','slices.Sort($)','Sorts an ordered slice in place.','https://pkg.go.dev/slices#Sort'],
    ['Sort with less','sort.Slice($, func(i, j int) bool { return $[i] < $[j] })','Sorts in place with a custom less function.','https://pkg.go.dev/sort#Slice'],
    ['Contains','slices.Contains($, value)','Reports whether a value is present.','https://pkg.go.dev/slices#Contains'],
    ['Index of','slices.Index($, value)','Returns the index of a value, or -1.','https://pkg.go.dev/slices#Index'],
    ['Insert at','slices.Insert($, 0, value)','Returns a slice with a value inserted.','https://pkg.go.dev/slices#Insert'],
    ['Delete range','slices.Delete($, 0, 1)','Returns a slice with a range removed.','https://pkg.go.dev/slices#Delete'],
    ['Compact adjacent','slices.Compact($)','Removes consecutive duplicate elements.','https://pkg.go.dev/slices#Compact'],
    ['Equal another','slices.Equal($, other)','Compares two slices element by element.','https://pkg.go.dev/slices#Equal'],
    ['Maximum','slices.Max($)','Returns the largest element.','https://pkg.go.dev/slices#Max'],
    ['Minimum','slices.Min($)','Returns the smallest element.','https://pkg.go.dev/slices#Min'],
    ['Binary search','slices.BinarySearch($, value)','Searches a sorted slice.','https://pkg.go.dev/slices#BinarySearch'],
    ['Append','append($, value)','Returns a slice with a value appended.','https://pkg.go.dev/builtin#append'],
    ['Copy to','copy(dest, $)','Copies elements into a destination slice.','https://pkg.go.dev/builtin#copy'],
    ['Concat another','slices.Concat($, other)','Returns the concatenation of two slices.','https://pkg.go.dev/slices#Concat'],
    ['Grow capacity','slices.Grow($, 10)','Increases capacity without changing length.','https://pkg.go.dev/slices#Grow'],
    ['Clip capacity','slices.Clip($)','Drops unused capacity.','https://pkg.go.dev/slices#Clip'],
    ['Println','fmt.Println($)','Prints the slice and a newline.','https://pkg.go.dev/fmt#Println']
  ],
  map:[
    ['Length','len($)','Counts key-value entries.','https://pkg.go.dev/builtin#len','length'],
    ['Clone','maps.Clone($)','Creates a shallow copy of the map.','https://pkg.go.dev/maps#Clone'],
    ['Clear','clear($)','Removes all entries from the existing map.','https://pkg.go.dev/builtin#clear'],
    ['Keys as sequence','maps.Keys($)','Returns an iterator over the map keys.','https://pkg.go.dev/maps#Keys'],
    ['Values as sequence','maps.Values($)','Returns an iterator over the map values.','https://pkg.go.dev/maps#Values'],
    ['Copy into','maps.Copy(dest, $)','Copies entries into a destination map.','https://pkg.go.dev/maps#Copy'],
    ['Println','fmt.Println($)','Prints the map and a newline.','https://pkg.go.dev/fmt#Println']
  ],
  bytes:[
    ['Length','len($)','Counts bytes in the slice.','https://pkg.go.dev/builtin#len','length'],
    ['Capacity','cap($)','Reports the byte slice capacity.','https://pkg.go.dev/builtin#cap'],
    ['Append','append($, \'a\')','Returns a byte slice with one byte appended.','https://pkg.go.dev/builtin#append'],
    ['Clone','bytes.Clone($)','Returns a copy of the byte slice.','https://pkg.go.dev/bytes#Clone'],
    ['Equal another','bytes.Equal($, other)','Compares two byte slices.','https://pkg.go.dev/bytes#Equal'],
    ['Contains','bytes.Contains($, []byte("sub"))','Reports whether a byte slice contains a subsequence.','https://pkg.go.dev/bytes#Contains'],
    ['Index of','bytes.Index($, []byte("sub"))','Returns the first index of a subsequence, or -1.','https://pkg.go.dev/bytes#Index'],
    ['Split','bytes.Split($, []byte(","))','Splits the byte slice around a separator.','https://pkg.go.dev/bytes#Split'],
    ['Uppercase','bytes.ToUpper($)','Returns an uppercase byte slice.','https://pkg.go.dev/bytes#ToUpper'],
    ['Lowercase','bytes.ToLower($)','Returns a lowercase byte slice.','https://pkg.go.dev/bytes#ToLower'],
    ['String conversion','string($)','Converts the byte slice to a string.','https://go.dev/ref/spec#Conversions'],
    ['New reader','bytes.NewReader($)','Creates a reader over the byte slice.','https://pkg.go.dev/bytes#NewReader'],
    ['Println','fmt.Println($)','Prints the byte slice and a newline.','https://pkg.go.dev/fmt#Println']
  ],
  number:[
    ['Double','$ * 2','Multiplies the value by two.','https://go.dev/ref/spec#Arithmetic_operators','double'],
    ['Compare','$ > 0','Checks whether the value is positive.','https://go.dev/ref/spec#Comparison_operators','positive'],
    ['Println','fmt.Println($)','Prints the number and a newline.','https://pkg.go.dev/fmt#Println'],
    ['Sprintf','fmt.Sprintf("%v", $)','Formats the number without printing it.','https://pkg.go.dev/fmt#Sprintf'],
    ['Min with zero','min($, 0)','Returns the smaller of the value and zero.','https://pkg.go.dev/builtin#min'],
    ['Max with zero','max($, 0)','Returns the larger of the value and zero.','https://pkg.go.dev/builtin#max']
  ]
};

export const goModules={
  strings:['Clone','Compare','Contains','ContainsRune','Count','Cut','EqualFold','Fields','HasPrefix','HasSuffix','Index','IndexByte','IndexRune','Join','LastIndex','LastIndexByte','NewReader','Repeat','Replace','ReplaceAll','Split','SplitAfter','SplitAfterN','SplitN','ToLower','ToTitle','ToUpper','ToValidUTF8','Trim','TrimLeft','TrimPrefix','TrimRight','TrimSpace','TrimSuffix'],
  strconv:['Atoi','FormatBool','FormatFloat','FormatInt','FormatUint','Itoa','ParseBool','ParseFloat','ParseInt','ParseUint','Quote','Unquote'],
  fmt:['Errorf','Print','Printf','Println','Sprint','Sprintf','Sprintln'],
  slices:['BinarySearch','Clip','Clone','Compact','Concat','Contains','Delete','DeleteFunc','Equal','Grow','Index','IndexFunc','Insert','Max','Min','Repeat','Reverse','Sort','SortFunc'],
  maps:['Clone','Copy','DeleteFunc','Equal','Keys','Values'],
  sort:['Float64s','Ints','Search','Slice','SliceStable','Strings'],
  utf8:['DecodeRuneInString','RuneCountInString','ValidString'],
  math:['Abs','Ceil','Floor','Max','Min','Mod','Pow','Round','Sqrt'],
  time:['Now','Since','Parse','Sleep'],
  os:['Args','Exit','Getenv','Setenv'],
  errors:['Is','New','Unwrap']
};

function numberEntries(type){
  if(/^float/i.test(type)){
    const value=type==='float32'?'float64($)':'$';
    return [
      ['Absolute value','math.Abs('+value+')','Returns the absolute floating-point value.','https://pkg.go.dev/math#Abs'],
      ['Square root','math.Sqrt('+value+')','Returns the square root.','https://pkg.go.dev/math#Sqrt'],
      ['Power','math.Pow('+value+', 2)','Raises the value to a power.','https://pkg.go.dev/math#Pow'],
      ['Round','math.Round('+value+')','Rounds to the nearest whole number.','https://pkg.go.dev/math#Round'],
      ['Floor','math.Floor('+value+')','Rounds down.','https://pkg.go.dev/math#Floor'],
      ['Ceiling','math.Ceil('+value+')','Rounds up.','https://pkg.go.dev/math#Ceil'],
      ['Remainder','math.Mod('+value+', 2)','Returns the floating-point remainder.','https://pkg.go.dev/math#Mod'],
      ['Format float','strconv.FormatFloat('+value+', \'f\', 2, 64)','Formats with two decimal places.','https://pkg.go.dev/strconv#FormatFloat'],
      ['Printf','fmt.Printf("%f\\n", '+value+')','Prints with six decimal places.','https://pkg.go.dev/fmt#Printf']
    ];
  }
  if(/^uint/i.test(type)){
    return [
      ['Format unsigned','strconv.FormatUint(uint64($), 10)','Formats an unsigned integer in base 10.','https://pkg.go.dev/strconv#FormatUint'],
      ['Printf','fmt.Printf("%d\\n", $)','Prints the unsigned integer as decimal text.','https://pkg.go.dev/fmt#Printf']
    ];
  }
  return [
    ...(type==='int'?[['Format decimal','strconv.Itoa($)','Formats an int as a decimal string.','https://pkg.go.dev/strconv#Itoa']]:[]),
    ['Format int','strconv.FormatInt(int64($), 10)','Formats a signed integer in base 10.','https://pkg.go.dev/strconv#FormatInt'],
    ['Printf','fmt.Printf("%d\\n", $)','Prints the integer as decimal text.','https://pkg.go.dev/fmt#Printf']
  ];
}

export function goOperations(type,name){
  const text=String(type||'');
  const group=/^string$/i.test(text)?'string':/^\[\]byte$/.test(text)?'bytes':/^\[\]/.test(text)||text==='Array'?'slice':/^map\[/.test(text)?'map':/^(?:u?int\d*|float\d*)$/.test(text)?'number':null;
  if(!group)return [];
  let entries=[...catalog[group]];
  if(group==='slice'){
    if(/^\[\]string$/.test(text)){
      entries.push(
        ['Join','strings.Join($, ", ")','Joins string elements with a separator.','https://pkg.go.dev/strings#Join'],
        ['Sort strings','sort.Strings($)','Sorts a string slice in place.','https://pkg.go.dev/sort#Strings']
      );
    }else if(/^\[\]u?int\d*$/.test(text)){
      if(text==='[]int')entries.push(['Sort integers','sort.Ints($)','Sorts an int slice in place.','https://pkg.go.dev/sort#Ints']);
      const element=text.slice(2);
      entries.push(['Sort integers with comparator','slices.SortFunc($, func(a, b '+element+') int { if a < b { return -1 }; if a > b { return 1 }; return 0 })','Sorts integers with a three-way comparator.','https://pkg.go.dev/slices#SortFunc']);
    }else if(/^\[\]float(?:32|64)$/.test(text)){
      const element=text.slice(2);
      if(element==='float64')entries.push(['Sort floats','sort.Float64s($)','Sorts a float64 slice in place.','https://pkg.go.dev/sort#Float64s']);
      entries.push(['Sort floats with comparator','slices.SortFunc($, func(a, b '+element+') int { if a < b { return -1 }; if a > b { return 1 }; return 0 })','Sorts floating-point values with a three-way comparator.','https://pkg.go.dev/slices#SortFunc']);
    }
  }
  const ordered=/^\[\](?:string|byte|rune|u?int(?:8|16|32|64)?|uintptr|float(?:32|64))$/.test(text);
  if(group==='slice' && text!=='Array' && !ordered){
    entries=entries.filter(([label])=>!['Sort','Sort with less','Maximum','Minimum','Binary search'].includes(label));
  }
  if(group==='map'){
    const match=text.match(/^map\[([^\]]+)\](.+)$/);
    if(match){
      const [,key,value]=match;
      const keyLiteral=/^string$/.test(key)?'"key"':/^bool$/.test(key)?'false':/^(?:u?int|byte|rune|uintptr|float|double)/.test(key)?'0':'key';
      const comparable=!/^(?:\[\]|map\[|func\(|chan\s|interface\{|any$)/.test(value);
      entries.push(['Delete key','delete($, '+keyLiteral+')','Removes one key from the map.','https://pkg.go.dev/builtin#delete']);
      if(comparable)entries.push(['Equal another','maps.Equal($, other)','Compares two maps entry by entry.','https://pkg.go.dev/maps#Equal']);
      entries.push(['Delete matching','maps.DeleteFunc($, func(k '+key+', v '+value+') bool { return false })','Deletes entries for which the predicate is true.','https://pkg.go.dev/maps#DeleteFunc']);
    }
  }
  if(group==='number')entries.push(...numberEntries(text));
  return entries.map(([label,code,description,url,preview])=>({label,code:code.replaceAll('$',name),description,url,preview}));
}
export function goOperationPreview(source,name,kind){
  if(!kind || source.length>10000)return null;
  const lines=source.split('\n').filter(line=>line.trim() && !/^\s*\/\//.test(line));
  if(lines.length!==1)return null;
  const assignment=/^\s*([A-Za-z_]\w*)\s*:=\s*(.+?)\s*$/.exec(lines[0]);
  if(!assignment || assignment[1]!==name)return null;
  const literal=assignment[2];let value;
  if(/^"[\x20-\x21\x23-\x5b\x5d-\x7e]*"$/.test(literal))value=literal.slice(1,-1);
  else if(/^\d{1,8}$/.test(literal))value=Number(literal);
  else if(/^\[\]int\{(?:\s*\d+\s*,?)*\}$/.test(literal))value=literal.slice(6,-1).split(',').map(x=>x.trim()).filter(Boolean).map(Number);
  else return null;
  let after;
  if(kind==='length' && (typeof value==='string'||Array.isArray(value)))after=value.length;
  else if(kind==='upper' && typeof value==='string')after=value.toUpperCase();
  else if(kind==='lower' && typeof value==='string')after=value.toLowerCase();
  else if(kind==='trim' && typeof value==='string')after=value.trim();
  else if(kind==='split' && typeof value==='string')after=value.split(',');
  else if(kind==='contains' && typeof value==='string')after=value.includes('a');
  else if(kind==='fields' && typeof value==='string')after=value.trim()?value.trim().split(/\s+/):[];
  else if(kind==='clone' && Array.isArray(value))after=[...value];
  else if(kind==='reverse' && Array.isArray(value))after=[...value].reverse();
  else if(kind==='double' && typeof value==='number' && value*2<=2147483647)after=value*2;
  else if(kind==='positive' && typeof value==='number')after=value>0;
  if(after===undefined)return null;
  return {before:value,after,label:kind==='reverse'?'Predicted from literal · changes the slice':'Predicted from literal'};
}

export function nextGoOperations(value,expression){
  const type=typeof value==='string'?'string':Array.isArray(value)?'[]string':typeof value==='number'?'int':'';
  return goOperations(type,expression).filter(item=>item.preview && !['clone','reverse'].includes(item.preview));
}
export function applyGoOperation(value,kind){
  if(typeof value==='string' && /[^\x20-\x7e]/.test(value))return null;
  if(kind==='length' && (typeof value==='string'||Array.isArray(value)))return value.length;
  if(kind==='upper' && typeof value==='string')return value.toUpperCase();
  if(kind==='lower' && typeof value==='string')return value.toLowerCase();
  if(kind==='trim' && typeof value==='string')return value.trim();
  if(kind==='split' && typeof value==='string')return value.split(',');
  if(kind==='contains' && typeof value==='string')return value.includes('a');
  if(kind==='fields' && typeof value==='string')return value.trim()?value.trim().split(/\s+/):[];
  return null;
}

export function pythonLiteralPreview(source,name,method){
  const lines=source.split('\n').filter(line=>line.trim() && !/^\s*#/.test(line));
  if(lines.length!==1)return null;
  const assignment=/^\s*([A-Za-z_]\w*)\s*=\s*(.+?)\s*$/.exec(lines[0]);
  if(!assignment || assignment[1]!==name)return null;
  const value=assignment[2];
  if(!/^"[\x20-\x21\x23-\x5b\x5d-\x7e]*"$/.test(value))return null;
  const before=value.slice(1,-1);
  const after=({upper:()=>before.toUpperCase(),lower:()=>before.toLowerCase(),strip:()=>before.trim(),split:()=>before.trim()?before.trim().split(/\s+/):[]})[method]?.();
  return after===undefined?null:{before,after,label:'Predicted from literal'};
}
export function pythonNextOperations(value,expression){
  if(typeof value==='string')return [
    {label:'Uppercase',code:expression+'.upper()',preview:'upper'},
    {label:'Split words',code:expression+'.split()',preview:'fields'},
    {label:'Length',code:'len('+expression+')',preview:'length'}
  ];
  if(Array.isArray(value))return [{label:'Length',code:'len('+expression+')',preview:'length'}];
  return [];
}
