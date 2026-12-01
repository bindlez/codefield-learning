const textCalls = {
  ruby: ['$.upcase', '$.length'],
  python: ['$.upper()', 'len($)'],
  go: ['strings.ToUpper($)', 'len($)'],
  javascript: ['$.toUpperCase()', '$.length'],
  rust: ['$.to_uppercase()', '$.len()'],
  cpp: [null, '$.size()'],
  java: ['$.toUpperCase(java.util.Locale.ROOT)', '$.length()'],
  csharp: ['$.ToUpperInvariant()', '$.Length'],
  crystal: ['$.upcase', '$.size'],
  elixir: ['String.upcase($)', 'String.length($)']
};

export function textOperations(language, receiver) {
  const calls=textCalls[language];
  if(!calls)return [];
  return calls.flatMap((call,index)=>call?[{
    label:index?'Text length':'Uppercase text',
    code:call.replace('$',()=>receiver),
    previewMethod:index?'length':'upper',
    description:index?'Measure the text using this language’s length operation.':'Return an uppercase copy of the text.'
  }]:[]);
}
