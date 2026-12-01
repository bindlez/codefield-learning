export function prefixOperations(language, type, receiver) {
  const text = /^(String|str|CppString|CppStringLiteral|&str)$/i.test(type);
  const array = /^(Array|Vec|CppVector|List|\[\])/.test(type);
  const map = /^(Hash|Map|Dictionary|map\[)/.test(type);
  const number = /^(Integer|Float|Number|int|i32|i64|f64|double|Int32)$/i.test(type);
  const entries = {
    c: [...(text ? [['strlen','strlen($)'],['puts','puts($)']] : []),...(type==='int' ? [['abs','abs($)']] : []),['sizeof','sizeof($)']],
    python: [
      ...(text || array || map ? [['len','len($)'],['sorted','sorted($)'],['list','list($)'],['tuple','tuple($)'],['enumerate','enumerate($)']] : []),
      ...(number ? [['abs','abs($)'],['round','round($)'],['str','str($)']] : [])
    ],
    javascript: [
      ['String','String($)'],
      ...(text ? [['parseInt','parseInt($)'],['Number','Number($)']] : []),
      ...(array ? [['from','Array.from($)']] : []),
      ...(map ? [['keys','Object.keys($)'],['values','Object.values($)'],['entries','Object.entries($)']] : []),
      ...(number ? [['abs','Math.abs($)'],['round','Math.round($)']] : [])
    ],
    ruby: [['puts','puts($)'],['String','String($)']],
    cpp: [...(text || array ? [['size','std::size($)']] : []),...(number ? [['abs','std::abs($)']] : [])],
    rust: [['Some','Some($)'],['Ok','Ok($)']],
    java: [...(number ? [['abs','Math.abs($)']] : []),['valueOf','String.valueOf($)']],
    csharp: [...(number ? [['Abs','Math.Abs($)']] : []),['ToString','Convert.ToString($)']],
    crystal: [['puts','puts($)'],['print','print($)']],
    elixir: [
      ...(text ? [['length','String.length($)'],['upcase','String.upcase($)'],['downcase','String.downcase($)'],['graphemes','String.graphemes($)']] : []),
      ...(array ? [['length','length($)'],['count','Enum.count($)'],['reverse','Enum.reverse($)'],['sort','Enum.sort($)']] : []),
      ...(map ? [['map_size','map_size($)'],['keys','Map.keys($)'],['values','Map.values($)']] : []),
      ...(number ? [['abs','abs($)']] : [])
    ]
  };
  return (entries[language] || []).map(([label,pattern])=>({label,code:pattern.replace('$',()=>receiver)}));
}
